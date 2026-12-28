
import jwt from 'jsonwebtoken';
import {asRole} from '../universal-auth/roles.js';
import {usable} from '../universal-auth/core.js';
import mongoose from 'mongoose';
import { User, Session } from '../models/index.js';
import {selectCommittee} from '../utils/helpers.js';

export async function verifySessionToken(token,committeeId,enrollment=false) {
  if (!token) {
    throw new Error('Please sign in');
  }

  const payload = jwt.verify(
    token,
    process.env.JWT_SECRET,
    { algorithms: ['HS256'] }
  );

  if (
    !payload.id ||
    !payload.sid ||
    !mongoose.isValidObjectId(payload.id)
  ) {
    throw new Error('Please sign in again');
  }

  const session = await Session.findOne({
    sessionId: payload.sid,
    user: payload.id,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });

  if (!session || !usable(session,payload) || ((session.enroll||!session.pinSet)&&!enrollment)) {
    throw new Error('Session expired or revoked');
  }

  let user = await User.findById(payload.id,'+sharedLogin +accountRef');

  if (!user || user.accountRef || (!user.active && !(user.sharedLogin &&
      await User.exists({accountRef:user._id,role:'Member',active:true})))) {
    throw new Error('Account is unavailable');
  }

  user=await asRole(user,session.selectedRole,User);
  if (!user||user.role !== payload.role) {
    throw new Error('Account permissions changed');
  }

  if(committeeId && user.role==='Member' && user.sharedLogin){
    const scope=await selectCommittee(user,committeeId);
    if(!scope.committee)throw Error('Committee unavailable');
    user=scope.member||user;
  }
  return {
    user,
    session,
    payload
  };
}

export async function protect(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7).trim()
      : null;

    const auth = await verifySessionToken(token,undefined,['/auth/pin','/auth/logout'].includes(req.path));

    req.user = auth.user;
    req.session = auth.session;
    req.auth = auth.payload;

    next();

  } catch (error) {
    return res.status(401).json({
      message: 'Invalid, expired or revoked session'
    });
  }
}

export const allow = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      message: 'Access denied'
    });
  }

  next();
};
