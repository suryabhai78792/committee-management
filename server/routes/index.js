import { authorized, selectCommittee, memberships } from '../utils/helpers.js';
import { Committee,Session } from '../models/index.js';
import {androidAuthority} from '../universal-auth/androidEnrollment.js';
import {verifySessionToken} from '../middleware/auth.js';
import { Router } from 'express';
import {pageSync} from '../middleware/pageSync.js';
import {grantHandler} from '../universal-auth/offline.js';
import { login, me, logout, listSessions, revokeSession,device } from '../controllers/authController.js';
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
import {parseStart} from '../controllers/committeeDates.js';
import {inbox,sent,change} from '../controllers/memberships.js';
import * as security from '../controllers/accountSecurity.js';
import {identity} from '../controllers/identity.js';
import {tickets} from '../controllers/support.js';
import * as sharing from '../controllers/sharing.js';
import {period} from '../controllers/accounting.js';
import {createRealCommittee,realCapacity} from '../controllers/committeeQuota.js';

const router = Router();
import {roles} from '../controllers/authController.js';
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);

router.post('/auth/login', loginLimit, asyncRoute(login));
const securityLimit=rateLimit({windowMs:60000,limit:30,standardHeaders:true,legacyHeaders:false});
router.use(['/auth/forgot','/auth/forgot-id','/auth/complete','/auth/verify-email','/auth/onboard'],
  (req,res,next)=>req.app.locals.reviewV3?res.status(403).json({message:'Email verification and recovery are deferred in Review.'}):next());
router.post('/auth/availability',securityLimit,asyncRoute(security.availability));
router.post('/auth/signup',rateLimit({windowMs:900000,limit:8}),asyncRoute(security.signup));
router.post('/auth/renew',securityLimit,asyncRoute(device.renew));
router.post('/auth/pin',securityLimit,protect,asyncRoute(device.pin));
router.post('/auth/pulse',protect,asyncRoute(device.pulse));
router.post('/auth/forgot',securityLimit,asyncRoute(security.forgot));
router.post('/auth/forgot-id',securityLimit,asyncRoute(security.forgotId));
router.post('/auth/complete',securityLimit,asyncRoute(security.complete));
router.post('/auth/change-password',securityLimit,protect,asyncRoute(security.passwordChange));
router.post('/auth/claim',loginLimit,protect,asyncRoute(security.claim));
router.post('/auth/verify-email',securityLimit,protect,asyncRoute(security.verification));
router.post('/auth/logout', protect, asyncRoute(logout));
router.get('/auth/me', protect, asyncRoute(me));
router.get('/auth/roles',protect,asyncRoute(roles));
const otpLimit=rateLimit({windowMs:60000,limit:30,keyGenerator:req=>String(req.auth.id),standardHeaders:true,legacyHeaders:false});
const sendLimit=rateLimit({windowMs:600000,limit:8,keyGenerator:req=>String(req.auth.id),standardHeaders:true,legacyHeaders:false});
router.get('/account/invitations',protect,otpLimit,sharing.inbox('list'));
for(const action of ['reveal','reject','accept'])
  router.post('/account/invitations/'+action,protect,otpLimit,sharing.inbox(action));
router.post('/auth/onboard',securityLimit,protect,asyncRoute(security.onboarding));
for(const action of ['lookup','send','cancel','status','link'])
  router.post('/members/'+action,protect,allow('Admin'),otpLimit,...(action==='send'?[sendLimit]:[]),scoped,sharing.admin(action));
router.post('/auth/roles',securityLimit,protect,asyncRoute(roles));
router.get('/auth/sessions', protect, asyncRoute(listSessions));
router.delete('/auth/sessions/:sessionId', protect, asyncRoute(revokeSession));
router.get('/committees', protect, asyncRoute(async (req,res) => {
  const rows=req.user.role==='Member'?await memberships(req.user):null;
  const committees = await Committee.find(rows?{_id:{$in:rows.map(m=>m.committee)}}:authorized(req.user))
    .select('_id name createdAt dueDay').sort({createdAt:-1,_id:-1}).lean();
  if(rows)for(const c of committees)c.membershipId=rows.find(m=>String(m.committee)===String(c._id))._id;
  const [quota,initial]=await Promise.all([
    req.user.role==='Admin'?realCapacity(req.user._id,committees.length,req.app.locals.committeeLimitProvider):undefined,
    req.query.initial==='1'&&committees.length?selectCommittee(req.user,String(committees[0]._id)):undefined
  ]);
  res.set('Cache-Control','private, no-store').json({committees,quota,initial:initial?.committee});
}));

router.post('/committees', protect, allow('Admin'), asyncRoute(async (req,res) => {
  const {name} = req.body || {};
  const {duration,startDate}=req.body||{};
  const date=parseStart(startDate);
  if(typeof name!=='string'||!name.trim()||![1,2,3].includes(duration)||!date||
      Object.keys(req.body).some(k=>!['name','duration','startDate','dueDay'].includes(k))||
      ('dueDay' in req.body && req.body.dueDay!==date.dueDay))
    return res.status(400).json({message:'Enter a name, duration and a valid start date today or later (5, 10, 15, 20 or 25 IST).'});
  const {startedAt,dueDay}=date;
  const {created,quota,denied,occupied,unavailable}=await createRealCommittee(req.user._id,{name:name.trim(),duration,startedAt,dueDay,
    openingCash:0,liabilities:0,financeRevision:0,electorateVersion:0,policies:[{from:period(startedAt),rate:2,daily:10}]},req.app.locals.committeeLimitProvider);
  if(denied)return res.status(403).json({message:'Admin access required'});
  if(occupied)return res.status(409).json({message:'This recurring day is occupied.'});
  if(unavailable)return res.status(503).json({message:'Subscription capacity unavailable.'});
  if(!created)return res.status(409).json({code:'COMMITTEE_LIMIT',message:'Committee limit reached',quota});
  res.status(201).json({committee:{_id:created._id,name:created.name},quota});
}));

async function scoped(req,res,next) {
  try {
    const {committee,status,member} = await selectCommittee(req.user,req.get('X-Committee-Id'));
    if (status) return res.status(status).json({message:status===409?'Select a committee':'Committee unavailable'});
    if(member){
      req.accountId=req.user._id;
      req.user=member;
    }
    req.user.selectedCommittee = committee;
    c.changes(req,res,committee);
      pageSync(req,res,next);
  } catch (error) { next(error); }
}

router.get('/committee', protect, scoped, asyncRoute(c.committeeInfo));
for(const path of ['/auth/offline-challenge','/auth/offline-grant']){
  router.post(path,securityLimit,protect,scoped,asyncRoute((req,res)=>grantHandler({
    challenge:path.endsWith('challenge'),
    authority:androidAuthority({Session,trust:req.app.locals.androidTrust}),
    reviewUntil:Date.parse(process.env.REVIEW_UNTIL||''),
    async revalidate(scope){
      try{
        const {user}=await verifySessionToken(req.get('authorization').slice(7).trim());
        const {committee,member}=await selectCommittee(user,scope.committee);
        return String(committee?._id)===scope.committee&&String(member?._id||user._id)===scope.member&&user.role===scope.role;
      }catch{return false}
    }
  })(req,res)));
}
router.get('/support',protect,scoped,allow('Admin','Member'),asyncRoute(tickets));
router.post('/support',securityLimit,protect,scoped,allow('Admin','Member'),asyncRoute(tickets));
router.get('/identity',protect,scoped,allow('Admin','Member'),asyncRoute(identity));
router.post('/identity',protect,scoped,allow('Admin','Member'),asyncRoute(identity));
router.get('/membership',protect,allow('Member'),asyncRoute(inbox));
router.get('/membership/sent',protect,scoped,allow('Admin'),asyncRoute(sent));
for(const action of ['reject'])
  router.post('/membership/'+action,protect,allow('Member'),asyncRoute(change(action)));
for(const action of ['cancel'])
  router.post('/membership/'+action,protect,scoped,allow('Admin'),asyncRoute(change(action)));
router.get('/committee/name-requests',protect,scoped,allow('Admin','Member'),asyncRoute(names));
router.post('/committee/name-requests',protect,scoped,allow('Admin'),asyncRoute(names));
router.post('/committee/name-requests/:id/approve',protect,scoped,allow('Member'),asyncRoute(names));
router.put('/committee', protect, scoped, allow('Admin'), asyncRoute(c.updateCommittee));
router.get('/members', protect, scoped, allow('Admin'), asyncRoute(c.listMembers));
const inviteLimit=rateLimit({windowMs:60000,limit:20,keyGenerator:req=>String(req.user._id),standardHeaders:true,legacyHeaders:false});
router.post('/members', protect, scoped, allow('Admin'), inviteLimit,(_req,res)=>res.sendStatus(410));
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
