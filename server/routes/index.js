import { Router } from 'express';
import { login, me, logout } from '../controllers/authController.js';
import * as c from '../controllers/appController.js';
import { protect, allow } from '../middleware/auth.js';
import rateLimit from 'express-rate-limit';

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);

router.post('/auth/login', loginLimit, asyncRoute(login));
router.post('/auth/logout', protect, asyncRoute(logout));
router.get('/auth/me', protect, asyncRoute(me));
router.get('/committee', protect, asyncRoute(c.committeeInfo));
router.put('/committee', protect, allow('Admin'), asyncRoute(c.updateCommittee));
router.get('/members', protect, allow('Admin'), asyncRoute(c.listMembers));
router.post('/members', protect, allow('Admin'), asyncRoute(c.addMember));
// Member अपनी Profile देख सकेगा
router.get('/members/me', protect, asyncRoute(c.memberDetails));
router.get('/members/:id', protect, asyncRoute(c.memberDetails));
router.put('/members/:id', protect, allow('Admin'), asyncRoute(c.updateMember));
router.delete('/members/:id', protect, allow('Admin'), asyncRoute(c.deleteMember));
router.get('/deposits', protect, asyncRoute(c.getDeposits));
router.post('/deposits', protect, allow('Admin'), asyncRoute(c.saveDeposit));
router.delete('/deposits/:id', protect, allow('Admin'), asyncRoute(c.removeDeposit));
router.post('/loans', protect, allow('Admin'), asyncRoute(c.addLoan));
router.get('/loans', protect, asyncRoute(c.listLoans));
router.post('/loans/:id/repay', protect, allow('Admin'), asyncRoute(c.repayLoan));
router.post('/interest', protect, allow('Admin'), asyncRoute(c.addInterest));
router.get('/summary', protect, asyncRoute(c.summary));
router.post('/messages', protect, asyncRoute(c.sendMessage));
router.get('/messages', protect, asyncRoute(c.getMessages));
router.get('/notifications', protect, asyncRoute(c.getNotifications));
router.patch('/notifications/:id/read', protect, asyncRoute(c.readNotification));
router.get('/history', protect, asyncRoute(c.history));
router.get('/downloads/records', protect, asyncRoute(c.downloadRecords));
export default router;
