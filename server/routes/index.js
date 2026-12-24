import { authorized, selectCommittee } from '../utils/helpers.js';
import { Committee } from '../models/index.js';
import { Router } from 'express';
import { login, me, logout, listSessions, revokeSession } from '../controllers/authController.js';
import * as c from '../controllers/appController.js';
import { protect, allow } from '../middleware/auth.js';
import rateLimit from 'express-rate-limit';
import {summary} from '../controllers/finance.js';
import {names} from '../controllers/nameRequests.js';
import {expenseHistory} from '../controllers/expenses.js';
import {write,status} from '../controllers/financialWrites.js';
import {overview} from '../controllers/ledger.js';
import * as bulletin from '../controllers/bulletins.js';
import {changeCorrection,history as correctionHistory,preview,operationStatus} from '../controllers/corrections.js';
import {period} from '../controllers/accounting.js';
import {createRealCommittee,realCapacity} from '../controllers/committeeQuota.js';

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);

router.post('/auth/login', loginLimit, asyncRoute(login));
router.post('/auth/logout', protect, asyncRoute(logout));
router.get('/auth/me', protect, asyncRoute(me));
router.get('/auth/sessions', protect, asyncRoute(listSessions));
router.delete('/auth/sessions/:sessionId', protect, asyncRoute(revokeSession));
router.get('/committees', protect, asyncRoute(async (req,res) => {
  const committees = await Committee.find(authorized(req.user)).select('_id name').sort({_id:1});
  res.set('Cache-Control','private, no-store').json({committees,
    quota:req.user.role==='Admin'?realCapacity(committees.length):undefined});
}));

router.post('/committees', protect, allow('Admin'), asyncRoute(async (req,res) => {
  const {name} = req.body || {};
  const {duration,dueDay=5}=req.body||{};
  if (typeof name !== 'string' || !name.trim() || ![1,2,3].includes(duration) ||
      !Number.isInteger(dueDay) || dueDay<5 || dueDay>28 ||
      Object.keys(req.body).some(k=>!['name','duration','dueDay'].includes(k)))
    return res.status(400).json({message:'Select duration and a due day from 5 to 28'});
  const startedAt=new Date();
  const {created,quota,denied}=await createRealCommittee(req.user._id,{name:name.trim(),duration,startedAt,dueDay,
    openingCash:0,liabilities:0,financeRevision:0,electorateVersion:0,policies:[{from:period(startedAt),rate:2,daily:10}]});
  if(denied)return res.status(403).json({message:'Admin access required'});
  if(!created)return res.status(409).json({code:'COMMITTEE_LIMIT',message:'Committee limit reached',quota});
  res.status(201).json({committee:{_id:created._id,name:created.name},quota});
}));

async function scoped(req,res,next) {
  try {
    const {committee,status} = await selectCommittee(req.user,req.get('X-Committee-Id'));
    if (status) return res.status(status).json({message:status===409?'Select a committee':'Committee unavailable'});
    req.user.selectedCommittee = committee;
    c.changes(req,res,committee);
    next();
  } catch (error) { next(error); }
}

router.get('/committee', protect, scoped, asyncRoute(c.committeeInfo));
router.get('/committee/name-requests',protect,scoped,allow('Admin','Member'),asyncRoute(names));
router.post('/committee/name-requests',protect,scoped,allow('Admin'),asyncRoute(names));
router.post('/committee/name-requests/:id/approve',protect,scoped,allow('Member'),asyncRoute(names));
router.put('/committee', protect, scoped, allow('Admin'), asyncRoute(c.updateCommittee));
router.get('/members', protect, scoped, allow('Admin'), asyncRoute(c.listMembers));
router.post('/members', protect, scoped, allow('Admin'), asyncRoute(c.addMember));
// Member अपनी Profile देख सकेगा
router.get('/members/me', protect, scoped, asyncRoute(c.memberDetails));
router.get('/members/:id', protect, scoped, asyncRoute(c.memberDetails));
router.put('/members/:id', protect, scoped, allow('Admin'), asyncRoute(c.updateMember));
router.delete('/members/:id', protect, scoped, allow('Admin'), asyncRoute(c.deleteMember));
router.get('/deposits', protect, scoped, asyncRoute(c.getDeposits));
router.post('/deposits', protect, scoped, allow('Admin'), asyncRoute(write('deposit')));
router.delete('/deposits/:id', protect, scoped, allow('Admin'), asyncRoute(c.removeDeposit));
router.post('/loans', protect, scoped, allow('Admin'), asyncRoute(write('loan')));
router.get('/loans', protect, scoped, asyncRoute(c.listLoans));
router.get('/loans/overview',protect,scoped,asyncRoute(overview));
router.post('/loans/request',protect,scoped,allow('Admin'),asyncRoute(write('request')));
router.post('/loans/vote',protect,scoped,allow('Member'),asyncRoute(write('vote')));
router.post('/committee/settle',protect,scoped,allow('Admin'),asyncRoute(write('settle')));
router.post('/assessments',protect,scoped,allow('Admin'),asyncRoute(write('assess')));
router.post(['/loans/:id/repay','/interest'],protect,scoped,allow('Admin'),(_req,res)=>res.status(409).json({message:'Use Add Deposit Record'}));
router.get('/operations/:key', protect, scoped, allow('Admin'), asyncRoute(status));
router.get('/loans/vote/operations/:key', protect, scoped, allow('Member'), asyncRoute(status));
router.get('/summary', protect, scoped, asyncRoute(summary));
router.post('/committee/expenses',protect,scoped,allow('Admin'),asyncRoute(write('expense')));
router.get('/committee/expenses',protect,scoped,asyncRoute(expenseHistory));
router.post('/messages', protect, scoped, asyncRoute(c.sendMessage));
router.post('/messages/actions', protect, scoped, asyncRoute(c.changeMessages));
router.post('/messages/sync', protect, scoped, asyncRoute(c.syncMessages));
router.post('/messages/receipts', protect, scoped, asyncRoute(c.receipts));
router.post('/messages/:id/info', protect, scoped, asyncRoute(c.messageInfo));
router.get('/messages', protect, scoped, asyncRoute(c.getMessages));
router.get('/notifications', protect, scoped, asyncRoute(c.getNotifications));
router.get('/bulletins',protect,scoped,allow('Member','Admin'),asyncRoute(bulletin.feed));
router.post('/bulletins/committee',protect,scoped,allow('Admin'),asyncRoute(bulletin.sendNotice));
router.post('/bulletins/read',protect,scoped,allow('Member','Admin'),asyncRoute(bulletin.acknowledge));
const correctionLimit=rateLimit({windowMs:60000,limit:60,keyGenerator:req=>String(req.user._id),standardHeaders:true,legacyHeaders:false});
router.get('/corrections',protect,scoped,allow('Member','Admin'),asyncRoute(correctionHistory));
router.get('/corrections/operations/:key',protect,scoped,allow('Member','Admin'),asyncRoute(operationStatus));
router.post('/corrections/preview',protect,scoped,allow('Admin'),correctionLimit,asyncRoute(preview));
router.post('/corrections',protect,scoped,allow('Admin'),correctionLimit,asyncRoute(changeCorrection('create')));
router.post('/corrections/:id/decision',protect,scoped,allow('Member'),correctionLimit,asyncRoute(changeCorrection('decision')));
router.post('/corrections/:id/apply',protect,scoped,allow('Admin'),correctionLimit,asyncRoute(changeCorrection('apply')));
router.post('/corrections/:id/cancel',protect,scoped,allow('Admin'),correctionLimit,asyncRoute(changeCorrection('cancel')));
router.patch('/notifications/:id/read', protect, scoped, asyncRoute(c.readNotification));
router.get('/history', protect, scoped, asyncRoute(c.history));
router.get('/downloads/records', protect, scoped, asyncRoute(c.downloadRecords));
export default router;
