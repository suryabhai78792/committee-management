import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User, Committee } from '../models/index.js';

await connectDB();
const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
if (!SEED_ADMIN_NAME || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) throw new Error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD');
let admin = await User.findOne({ email: SEED_ADMIN_EMAIL.toLowerCase() });
if (!admin) admin = await User.create({ name: SEED_ADMIN_NAME, email: SEED_ADMIN_EMAIL, username: SEED_ADMIN_EMAIL.split('@')[0], password: await bcrypt.hash(SEED_ADMIN_PASSWORD, 12), role: 'Admin' });
await Committee.findOneAndUpdate({ admin: admin._id }, { $setOnInsert: { name: process.env.COMMITTEE_NAME || 'My Committee', admin: admin._id } }, { upsert: true, new: true });
console.log(`Admin ready: ${admin.email}`);
process.exit(0);
