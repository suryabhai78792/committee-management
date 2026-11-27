import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const publicUser = u => ({ id: u._id, name: u.name, email: u.email, username: u.username, role: u.role, mobile: u.mobile });

export async function login(req, res) {
  const { username, password, role } = req.body;
  if (!username || !password || !['Admin', 'Member'].includes(role)) return res.status(400).json({ message: 'Enter username, password and role' });
  const user = await User.findOne({ $or: [{ username: String(username).toLowerCase() }, { email: String(username).toLowerCase() }] }).select('+password');
  if (!user || !user.active || user.role !== role || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid login details or selected role' });
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.json({ token, user: publicUser(user) });
}
export async function me(req, res) { res.json({ user: publicUser(req.user) }); }
export async function logout(req, res) { res.json({ message: 'Signed out' }); }
