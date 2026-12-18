
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Session } from '../models/index.js';

export async function verifySessionToken(token) {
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

  if (!session) {
    throw new Error('Session expired or revoked');
  }

  const user = await User.findById(payload.id);

  if (!user || !user.active) {
    throw new Error('Account is unavailable');
  }

  if (user.role !== payload.role) {
    throw new Error('Account permissions changed');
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

    const auth = await verifySessionToken(token);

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