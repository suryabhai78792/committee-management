
import bcrypt from 'bcryptjs';
import {asRole} from '../universal-auth/roles.js';
import mongoose from 'mongoose';
import {deviceAuth} from '../universal-auth/device.js';
import {policy} from '../universal-auth/core.js';
import { randomUUID } from 'node:crypto';
import { User, Session } from '../models/index.js';
import {
  disconnectRevokedSession
} from '../socket/sessionDisconnect.js';

const publicUser = u => ({
  id: u._id,
  name: u.name,
  photo:u.photo,
  email: u.email,
  verified:!!u.emailVerifiedAt,
  username: u.username,
  globalId:u.globalId,
  role: u.role,
  mobile: u.mobile,
  address:u.address,
  committee: u.committee || null
});


export const device=deviceAuth({Session,publicUser,key:()=>process.env.JWT_SECRET,
  async saveGlobalPin(req,s,hash,prior){
    const result=await mongoose.connection.transaction(async tx=>{
      const current=await Session.findOneAndUpdate({_id:s._id,revokedAt:null,generation:s.generation,
        rotation:s.rotation,locked:{$ne:true},expiresAt:{$gt:new Date()}},
        {$set:{pinSet:true,enroll:false,failures:0,activeUntil:s.expiresAt},$unset:{pinHash:1},
          $inc:{generation:1,rotation:1}},{new:true,session:tx});
      if(!current)return null;
      const owner=await User.updateOne({_id:s.user,globalPinHash:prior??null},
        {$set:{globalPinHash:hash}},{session:tx});
      if(!owner.matchedCount)throw Object.assign(Error('PIN changed'),{status:409});
      const others={user:s.user,_id:{$ne:s._id},revokedAt:null,pinSet:true};
      const ids=prior&&prior!==hash?await Session.find(others).distinct('sessionId').session(tx):[];
      if(ids.length)await Session.updateMany(others,{$set:{revokedAt:new Date()}},{session:tx});
      return {current,ids};
    });
    for(const id of result?.ids||[])await disconnectRevokedSession(req.app.get('io'),id,'pin_changed');
    return result?.current;
  },
  disconnect:(req,id)=>req.app.get('io')?.in('session:'+id).disconnectSockets(true),
  async account(id,password,role){
    const u=await User.findById(id,password?'+password +sharedLogin +accountRef +globalPinHash':'+sharedLogin +accountRef +globalPinHash');
    if(!u||u.accountRef||(!u.active&&!(u.sharedLogin&&await User.exists({accountRef:id,active:true,role:'Member'}))))return null;
    return asRole(u,role,User);
  }});
// LOGIN
export async function login(req, res) {
  const {
    username,
    password,
    role,
    deviceId,
    deviceName
  } = req.body;

  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password ||
    !['Admin', 'Member'].includes(role)
  ) {
    return res.status(400).json({
      message: 'Enter username, password and role'
    });
  }

  const loginName = username.trim().toLowerCase();

  const user = await User.findOne(/@(?:spiriti|spriti)\.com$/.test(loginName)?{$or:[
    {globalId:loginName},{username:loginName,globalId:{$exists:false}},{email:loginName,globalId:{$exists:false}}
  ]}:{
    $or: [
      { username: loginName },
      ...(mongoose.isObjectIdOrHexString(loginName)?[{_id:loginName}]:[]),
      { email: loginName }
    ]
  }).select('+password +sharedLogin +accountRef');

  if (
    !user ||
    user.accountRef ||
    (user.reviewRegistration&&loginName!==user.globalId)||
    (!user.active && !(user.sharedLogin && await User.exists({accountRef:user._id,active:true,role:'Member'}))) ||
    !await asRole(user,role,User) ||
    !(await bcrypt.compare(password, user.password))
  ) {
    return res.status(401).json({
      message: 'Invalid login details or selected role'
    });
  }

  const sessionId = randomUUID();

  const currentDeviceId =
    typeof deviceId === 'string' && deviceId.trim()
      ? deviceId.trim().slice(0, 128)
      : randomUUID();

  const expiresAt = new Date(Date.now()+policy.idle);

  const sessionData = {
    selectedRole:role,
    absoluteUntil:new Date(Date.now()+policy.absolute),rotation:0,generation:0,enroll:true,
    user: user._id,
    sessionId,
    deviceId: currentDeviceId,

    deviceName:
      typeof deviceName === 'string'
        ? deviceName.trim().slice(0, 150)
        : '',

    userAgent: String(
      req.headers['user-agent'] || ''
    ).slice(0, 500),

    loginAt: new Date(),
    lastSeenAt: new Date(),
    expiresAt,
    revokedAt: null
  };

  {
    // Serialize session creation with password changes on the same User document.
    // On transaction retry the password checked by bcrypt must still be current.
    const accepted = await mongoose.connection.transaction(async session => {
      const result = await User.updateOne({
        _id: user._id, role:user.role, active: user.active, password: user.password
      }, { $inc: { __v: 1 } }, { session, timestamps: false });
      if (!result.matchedCount) return false;
      await Session.create([sessionData], { session });
      return true;
    });
    if (!accepted) {
      return res.status(401).json({ message: 'Invalid login details or selected role' });
    }
  }

  const selected=await asRole(user,role,User);
  if(!selected)return res.sendStatus(403);
  return device.issue(res,selected,sessionData);
}

export async function roles(req,res){
  const account=await User.findById(req.auth.id,'+sharedLogin +accountRef');
  const available=[];
  for(const role of ['Admin','Member']){
    if(await asRole(account,role,User))available.push(role);
  }
  if(req.method==='GET')return res.set('Cache-Control','no-store').json({roles:available});
  const role=req.body?.role;
  if(!available.includes(role)||role===req.user.role)return res.sendStatus(403);
  const selected=await asRole(account,role,User);
  if(!selected)return res.sendStatus(403);
  const session=await Session.findOneAndUpdate({_id:req.session._id,user:account._id,
    generation:req.session.generation,rotation:req.session.rotation,revokedAt:null,locked:{$ne:true},
    activeUntil:{$gt:new Date()},expiresAt:{$gt:new Date()},absoluteUntil:{$gt:new Date()}},
    {$set:{selectedRole:role},$inc:{generation:1,rotation:1}},{new:true});
  if(!session)return res.sendStatus(409);
  req.app.get('io')?.in('session:'+session.sessionId).disconnectSockets(true);
  return device.issue(res,selected,session);
}


// CURRENT USER
export async function me(req, res) {
  return res.json({
    user: publicUser(req.user),
    sessionId: req.session.sessionId,
    expiresAt: req.session.expiresAt
  });
}


// LOGOUT CURRENT SESSION
export async function logout(req, res) {
  res.clearCookie('ua_refresh',{path:'/api/auth'});
  await Session.updateOne(
    {
      _id: req.session._id,
      user: req.user._id,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date()
      }
    }
  );

  const io = req.app.get('io');

  if (io) {

    await disconnectRevokedSession(

      io,

      req.session.sessionId,

      'logout'

    );

  }

  return res.json({
    message: 'Signed out successfully'
  });
}


// LIST ACTIVE SESSIONS
export async function listSessions(req, res) {
  const sessions = await Session.find({
    user: req.user._id,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  })
    .select(
      'sessionId deviceId deviceName userAgent loginAt lastSeenAt expiresAt'
    )
    .sort({ loginAt: -1 })
    .lean();

  return res.json({
    sessions: sessions.map(session => ({
      ...session,
      current:
        session.sessionId === req.session.sessionId
    }))
  });
}


// REMOTE LOGOUT
export async function revokeSession(req, res) {
  const { sessionId } = req.params;

  const session = await Session.findOneAndUpdate(
    {
      sessionId,
      user: req.user._id,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date()
      }
    },
    {
      new: true
    }
  );

  if (!session) {
    return res.status(404).json({
      message: 'Session not found'
    });
  }

  const io = req.app.get('io');

  if (io) {

    await disconnectRevokedSession(

      io,

      session.sessionId,

      'remote_logout'

    );

  }

  return res.json({
    message: 'Session revoked successfully'
  });
}
