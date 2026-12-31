import mongoose from 'mongoose';
import {recordFinanceEvent} from './financeEvents.js';
import {randomUUID,createHash} from 'node:crypto';
import {Committee,User,FinancialOperation} from '../models/index.js';
import {Request,Vote,Event,Attempt} from '../models/financialCorrection.js';
import {decimal} from './money.js';
import {period,requireRule} from './accounting.js';
import {source,post} from './correctionPosting.js';

// Legacy collections are read-only. Their votes cannot authorize V2 writes.
const legacy=name=>mongoose.models[name]||mongoose.model(name,new mongoose.Schema({
    committee:mongoose.Schema.Types.ObjectId,deposit:mongoose.Schema.Types.ObjectId,requester:mongoose.Schema.Types.ObjectId,
    requestId:String,state:String
},{strict:false}));
const Old=legacy('DepositReview'),OldEvent=legacy('CorrectionEvent');
const scope=req=>req.user.selectedCommittee._id;
const id=req=>String(req.user._id);
const active={active:true,role:'Member'};
const uuid=s=>typeof s==='string'&&/^[\w-]{16,80}$/.test(s);
const roster=async(committee,session)=>User.find({committee,...active}).session(session??null).distinct('_id');
export const electorateOf=ids=>{
    const electorate=[...new Set(ids.map(String))].sort();
    return {electorate,required:Math.ceil(electorate.length/2)};
};
export function evaluate(row,ids,now=new Date()){
    const {electorate,required}=electorateOf(ids);
    const count=electorate.filter(i=>row.approvals.includes(i)).length;
    const rejected=electorate.filter(i=>row.rejections.includes(i)).length;
    const state=row.period!==period(now)?'EXPIRED':required>0&&count>=required?'APPROVED':'PENDING';
    return {electorate,required,count,rejected,state};
}
function recalculate(row,ids){
    const {electorate,required,state}=evaluate(row,ids);
    row.set({electorate,required,state,active:state!=='EXPIRED'});
}
async function finish(row,actor,action,previous,session,operationId,reason,role){
    row.updatedAt=new Date();
    row.revision++;
    await row.save({session});
    const _id=row._id+':'+row.revision;
    const outbox={resource:row.state==='APPLIED'?'correctionPosted':'corrections',eventId:_id,
        committeeId:String(row.committee),state:row.state};
    await Event.create([{_id,committee:row.committee,requestId:row._id,actor,
        role:role||(['approve','reject'].includes(action)?'Member':'Admin'),action,previous,operationId,
        reason:reason||row.reason,revision:row.revision,at:row.updatedAt,record:row.toObject(),outbox}],{session});
    const {count,rejected}=evaluate(row,row.electorate);
    return {id:row._id,state:row.state,revision:row.revision,adjustment:row.adjustment,
        count,rejected,required:row.required,eligible:row.electorate.length,financialPosted:row.state==='APPLIED'};
}
export async function refreshElectorate(committee,actor,session){
    const ids=await roster(committee,session);
    for(const row of await Request.find({committee,active:true}).session(session)){
        const previous=row.state;
        recalculate(row,ids);
        await finish(row,actor,row.active?'membership-changed':'expired',previous,session);
    }
}
function present(r,req,ids){
    const admin=req.user.role==='Admin',actor=id(req);
    const result=evaluate(r,r.active?ids:r.electorate);
    const {electorate,required,count,rejected}=result;
    const state=r.active?result.state:r.state;
    const open=r.active&&state!=='EXPIRED';
    return {_id:r._id,memberName:r.memberName,receipt:r.receipt,targetType:r.targetType,category:r.category,
        state,reason:r.reason,proposal:r.proposal,original:r.original,delta:r.delta,required,count,rejected,
        eligible:electorate.length,revision:r.revision,createdAt:r.createdAt,updatedAt:r.updatedAt,
        adjustment:r.adjustment,canVote:open&&state==='PENDING'&&!admin&&electorate.includes(actor)&&
            !r.approvals.includes(actor)&&!r.rejections.includes(actor),
        canCancel:open&&admin&&String(r.requester)===actor,canApply:open&&admin&&state==='APPROVED',
        notice:open&&(!required||electorate.length-rejected<required)?'Insufficient eligible votes. Posting blocked.':null,
        ...(admin?{requester:r.requester,targetId:r.targetId,member:r.member}:{})};
}
function validateInput(b,preview=false){
    const fields=['category','targetType','targetId','sourceRevision','proposedAmount'];
    if(!preview)fields.push('reason','operationId');
    requireRule(Object.keys(b).length===fields.length&&fields.every(k=>Object.hasOwn(b,k))&&
        typeof b.targetId==='string'&&mongoose.isObjectIdOrHexString(b.targetId)&&
        Number.isSafeInteger(b.sourceRevision)&&b.sourceRevision>=0&&typeof b.proposedAmount==='string'&&
        (preview||typeof b.reason==='string'&&b.reason.trim()&&b.reason.length<=500),'Invalid correction input',400);
}
async function create(req,c,session){
    const b=req.body,committee=c._id;
    validateInput(b);
    const {info}=await source(c,b,session);
    if(b.targetType==='DEPOSIT')requireRule(!await Old.exists({committee,deposit:b.targetId,
        state:{$nin:['APPLIED','CANCELLED']}}).session(session),'Unresolved legacy request');
    const prior=await Request.findOne({committee,targetType:b.targetType,targetId:b.targetId,active:true}).session(session);
    if(prior){
        requireRule(prior.period!==period(new Date()),'Request already open');
        const previous=prior.state;
        prior.set({state:'EXPIRED',active:false});
        await finish(prior,req.user._id,'expired',previous,session,b.operationId);
    }
    const row=new Request({...info,_id:randomUUID(),committee,requester:req.user._id,
        reason:b.reason.trim(),revision:0,createdAt:new Date()});
    recalculate(row,await roster(committee,session));
    requireRule(row.required>0,'NO_ELIGIBLE_MEMBERS');
    return finish(row,req.user._id,'submitted',null,session,b.operationId);
}
async function verifyVotes(row,session){
    const votes=await Vote.find({committee:row.committee,requestId:row._id}).session(session).lean();
    const byMember=new Map(votes.map(v=>[String(v.member),v.action]));
    requireRule(votes.length===byMember.size&&votes.length===row.approvals.length+row.rejections.length&&
        row.approvals.every(member=>byMember.get(member)==='approve')&&
        row.rejections.every(member=>byMember.get(member)==='reject'),'Vote evidence mismatch');
}
async function decide(req,c,session,action){
    const b=req.body,actor=req.user._id,committee=c._id;
    requireRule(uuid(req.params.id)&&Number.isSafeInteger(b.revision)&&Object.keys(b).length===3&&
        (action==='apply'?b.confirm===true:action==='cancel'?typeof b.reason==='string'&&b.reason.trim()&&b.reason.length<=500:
        ['approve','reject'].includes(action)&&b.action===action),'Invalid decision',400);
    const row=await Request.findOne({_id:req.params.id,committee}).session(session);
    requireRule(row,'Request unavailable',404);
    requireRule(row.active&&row.revision===b.revision,'STALE_REVISION');
    const previous=row.state;
    const ids=await roster(committee,session);
    recalculate(row,ids);
    requireRule(row.active,'PERIOD_EXPIRED');
    if(action==='cancel'){
        requireRule(String(row.requester)===id(req),'Only requester may cancel',403);
        row.set({active:false,state:'CANCELLED'});
    }else if(action==='apply'){
        requireRule(previous==='APPROVED'&&row.state==='APPROVED'&&row.required>0,'APPROVAL_INSUFFICIENT');
        await verifyVotes(row,session);
        await post(row,c,actor,b.operationId,session);
        row.set({active:false,state:'APPLIED',adjustment:row._id});
    }else{
        requireRule(row.state==='PENDING'&&row.electorate.includes(id(req)),'Voting unavailable',403);
        requireRule(!row.approvals.includes(id(req))&&!row.rejections.includes(id(req)),'DUPLICATE_VOTE');
        await source(c,{...row.toObject(),proposedAmount:row.proposal},session,true);
        await Vote.create([{_id:row._id+':'+actor,committee,requestId:row._id,member:actor,
            action,at:new Date(),operationId:b.operationId}],{session});
        row[action==='approve'?'approvals':'rejections'].push(id(req));
        recalculate(row,ids);
    }
    requireRule(row.period===period(new Date()),'PERIOD_EXPIRED');
    return finish(row,actor,action,previous,session,b.operationId,b.reason);
}

function failure(e){
    if(e.financialStatus)return [e.financialStatus,e.message];
    if(e instanceof RangeError)return [400,'Invalid monetary precision'];
    if(e.code===11000)return [409,'Duplicate correction operation'];
    return [503,'Confirmation unavailable. Check status before retrying.'];
}
const operationKey=(req,key)=>['correction-v2',scope(req),id(req),key].join(':');
export async function operationStatus(req,res){
    const key=req.params.key;
    const record=uuid(key)&&await FinancialOperation.findById(operationKey(req,key)).lean();
    res.set('Cache-Control','private, no-store').status(record?200:404).json(record?.result||{confirmed:false});
}
export async function preview(req,res){
    try{
        validateInput(req.body,true);
        const view=await mongoose.connection.transaction(async session=>{
            const c=await Committee.findOne({_id:scope(req),admin:req.user._id}).session(session).lean();
            requireRule(c,'Committee unavailable',403);
            const {info,cash}=await source(c,req.body,session);
            const {electorate,required}=electorateOf(await roster(c._id,session));
            return {original:info.original,proposal:info.proposal,delta:info.delta,available:decimal(cash),
                eligible:electorate.length,required};
        },{readConcern:{level:'snapshot'}});
        res.json(view);
    }catch(e){const [code,message]=failure(e);res.status(code).json({message})}
}
export const changeCorrection=kind=>async(req,res)=>{
    const b=req.body||{},op=b.operationId,committee=scope(req),actor=req.user._id;
    const vote=kind==='decision';
    const action=vote?b.action:kind;
    if(!uuid(op)||vote&&!['approve','reject'].includes(action))return res.status(400).json({message:'Invalid operation'});
    const _id=operationKey(req,op);
    const digest=createHash('sha256').update(JSON.stringify([kind,req.params.id,
        Object.keys(b).sort().map(k=>[k,b[k]])])).digest('hex');
    const attempt={actor,committee,role:req.user.role,requestId:req.params.id,action,operationId:op,digest,
        revision:Number.isSafeInteger(b.revision)?b.revision:undefined};
    const audit=(result,reason)=>Attempt.create({...attempt,_id:randomUUID(),at:new Date(),result,reason});
    function reply(record){
        const r=record.result;
        const eventId=r.id+':'+r.revision;
        res.locals.correctionHint={eventId,committeeId:String(committee),resource:r.financialPosted?'correctionPosted':'corrections'};
        res.locals.notifyCommitted?.();
        res.setHeader('X-Change-Id',eventId);
        return res.status(record.code).json(r);
    }
    try{
        await audit('STARTED');
        const saved=await mongoose.connection.transaction(async session=>{
            const c=await Committee.findOneAndUpdate({_id:committee,...(vote?{}:{admin:actor})},
                {$inc:{financeRevision:1}},{new:true,session}).lean();
            requireRule(c&&await User.exists({_id:actor,active:true,role:vote?'Member':'Admin',
                ...(vote?{committee}:{})}).session(session),'Access revoked',403);
            const prior=await FinancialOperation.findById(_id).session(session).lean();
            if(prior){
                requireRule(prior.digest===digest,'OPERATION_CONFLICT');
                return prior;
            }
            const start=period(new Date());
            if(kind!=='create'){
                const expired=await Request.findOne({_id:req.params.id,committee,active:true,period:{$lt:start}}).session(session);
                if(expired){
                    const previous=expired.state;
                    expired.set({active:false,state:'EXPIRED'});
                    await finish(expired,actor,'expired',previous,session,op,'IST accounting month ended',req.user.role);
                    return {expired:true};
                }
            }
            const result=kind==='create'?await create(req,c,session):await decide(req,c,session,action);
            await recordFinanceEvent(committee,session,result.financialPosted?'correctionPosted':'corrections');
            const record={_id,digest,code:kind==='create'?201:200,result};
            await FinancialOperation.create([record],{session});
            requireRule(period(new Date())===start,'PERIOD_EXPIRED');
            return record;
        },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
        requireRule(!saved.expired,'PERIOD_EXPIRED');
        return reply(saved);
    }catch(e){
        const [code,message]=failure(e);
        if(code===503||e.code===11000){
            const prior=await FinancialOperation.findById(_id).lean();
            if(prior?.digest===digest)return reply(prior);
        }
        await audit(code===503?'UNCONFIRMED':'BLOCKED',message);
        return res.status(code).json({message});
    }
};
export async function correctionNotices(req){
    const committee=scope(req);
    const ids=await roster(committee);
    const rows=await Request.find({committee,active:true,period:period(new Date())}).sort({createdAt:1}).lean();
    return rows.map(r=>present(r,req,ids)).filter(item=>req.user.role==='Admin'||item.state==='PENDING')
        .map(item=>({...item,id:item._id,kind:'correction',title:(item.targetType==='EXPENSE'?'Expense':'Deposit')+' correction · '+item.state,
            body:item.reason,source:'P01',priority:1,action:item.canVote?'vote':'review'}));
}
export async function history(req,res){
    const committee=scope(req),admin=req.user.role==='Admin',actor=id(req);
    const ids=await roster(committee);
    const list=await Request.find({committee,...(admin?{}:{$or:[{active:true},{member:req.user._id},
        {approvals:actor},{rejections:actor}]})}).lean();
    const rows=list.map(r=>present(r,req,ids));
    const filter={committee,...(admin?{}:{requester:req.user._id})};
    if(admin){
        const events=await Event.find({committee},'-record').sort({revision:1}).lean();
        const map=new Map(rows.map(r=>[r._id,r]));
        for(const e of events){
            const row=map.get(e.requestId);
            if(row)(row.audit??=[]).push({id:e._id,action:e.action,actor:e.actor,at:e.at,reason:e.reason});
        }
    }
    const old=new Map();
    for(const e of await OldEvent.find(filter).sort({revision:1}).lean())old.set(e.requestId,e.record);
    for(const r of await Old.find(filter).lean())old.set(r.requestId||String(r._id),r);
    for(const [key,r] of old)rows.push({_id:key,state:r.state||'LEGACY',memberName:r.memberName,
        receipt:r.receipt,proposal:r.proposal,reason:r.reason,createdAt:r.createdAt,notice:'Historical request · read only'});
    res.set('Cache-Control','private, no-store').json({rows:rows.sort((a,b)=>b.createdAt-a.createdAt)});
}
