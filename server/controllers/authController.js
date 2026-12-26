
import bcrypt from 'bcryptjs';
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
  role: u.role,
  mobile: u.mobile,
  committee: u.committee || null
});


export const device=deviceAuth({Session,publicUser,key:()=>process.env.JWT_SECRET,
  disconnect:(req,id)=>req.app.get('io')?.in('session:'+id).disconnectSockets(true),
  async account(id,password){
    const u=await User.findById(id,password?'+password +sharedLogin +accountRef':'+sharedLogin +accountRef');
    if(!u||u.accountRef||(!u.active&&!(u.sharedLogin&&await User.exists({accountRef:id,active:true,role:'Member'}))))return null;
    return u;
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

  const user = await User.findOne({
    $or: [
      { username: loginName },
      ...(mongoose.isObjectIdOrHexString(loginName)?[{_id:loginName}]:[]),
      { email: loginName }
    ]
  }).select('+password +sharedLogin +accountRef');

  if (
    !user ||
    user.accountRef ||
    (!user.active && !(user.sharedLogin && await User.exists({accountRef:user._id,active:true,role:'Member'}))) ||
    user.role !== role ||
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
        _id: user._id, role, active: user.active, password: user.password
      }, { $inc: { __v: 1 } }, { session, timestamps: false });
      if (!result.matchedCount) return false;
      await Session.create([sessionData], { session });
      return true;
    });
    if (!accepted) {
      return res.status(401).json({ message: 'Invalid login details or selected role' });
    }
  }

  return device.issue(res,user,sessionData);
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
