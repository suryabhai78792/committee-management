import mongoose from 'mongoose';
import {randomUUID,createHash} from 'node:crypto';
import {User,Committee,Notification,ActivityLog,Session} from '../models/index.js';
import {mobileKey} from '../universal-auth/identity.js';
import {usable} from '../universal-auth/core.js';
import {Challenge,otpEngine,live,close,secretFields} from '../universal-auth/inAppOtp.js';
import {reserveMember} from './memberCapacity.js';
import {refreshElectorate} from './corrections.js';
import {cents,decimal} from './money.js';

const domain={software:'myCommittee',purpose:'membership'};
const deny=()=>{throw Object.assign(Error('Unavailable'),{denied:true})};
const refused={http:409,body:{message:'Request unavailable, expired or no longer authorized.'}};
const audit=(r,event,tx)=>ActivityLog.create([{actor:r.actor,committee:r.scope,
    action:'membership.'+event,details:{request:r.request}}],{session:tx});
const subject=u=>JSON.stringify([u.globalId,u.identityVersion,+u.emailVerifiedAt]);
const consentFlow={software:'myCommittee',purpose:'authenticated-membership-v3'};
const fingerprint=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex');
async function target(mobile,tx,review=false){
    if(!mobile)deny();
    const pattern=new RegExp('^ *\\+?[ ()-]*'+mobile.split('').join('[ ()-]*')+'[ ()-]*$');
    const rows=await User.find({accountRef:{$exists:false},mobile:pattern},'name globalId emailVerifiedAt active mobile identityVersion')
        .limit(2).session(tx);
    const u=rows[0];
    return rows.length===1&&u.active&&u.globalId&&(review||u.emailVerifiedAt)&&mobileKey(u.mobile)===mobile?u:null;
}
function handler(work){
    return async(req,res)=>{
        res.set('Cache-Control','private, no-store');
        try{
            const b=req.body||{};
            for(const k of Object.keys(domain))if(k in b&&b[k]!==domain[k])deny();
            const review=req.app.locals.reviewV3===true;
            if(review&&('code' in b||'otp' in b))deny();
            const otp=review?null:otpEngine([process.env.INAPP_OTP_HASH_KEY,process.env.INAPP_OTP_DELIVERY_KEY]);
            const result=await mongoose.connection.transaction(async tx=>{
                const s=await Session.findOneAndUpdate({_id:req.session._id,user:req.auth.id,revokedAt:null,
                    expiresAt:{$gt:new Date()},pinSet:true,enroll:{$ne:true}},{$inc:{__v:1}},{new:true,session:tx});
                if(!s||!usable(s,req.auth)||(s.selectedRole&&s.selectedRole!==req.auth.role))deny();
                return work(req,tx,otp,b);
            },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
            return res.status(result.http||200).json(result.body);
        }catch(e){
            if(e.denied||e.capacityDenied||e.code===11000)return res.status(409).json(refused.body);
            return res.status(503).json({message:'Membership verification temporarily unavailable.'});
        }
    };
}
export const admin=action=>handler(async(req,tx,otp,b)=>{
    const c=req.user.selectedCommittee;
    const context={...(otp?domain:consentFlow),actor:String(req.auth.id),scope:String(c._id)};
    if(req.auth.role!=='Admin'||!await Committee.exists({_id:c._id,admin:req.auth.id}).session(tx)||
        !await User.exists({_id:req.auth.id,active:true,role:'Admin'}).session(tx))deny();
    const mobile=mobileKey(b.mobile),user=await target(mobile,tx,!otp);
    if(action==='lookup'){
        await audit({...context,request:randomUUID()},'lookup',tx);
        return {body:{lookup:'accepted'}};
    }
    let amount;
    try{amount=cents(b.monthlyInstallment)}catch{deny()}
    if(amount<=0n)deny();
    const terms=decimal(amount);
    const key=otp?otp.mac('mobile',mobile):fingerprint('contact',user?.id||context.actor,mobile);
    const slot=otp?otp.mac('slot',context,key):fingerprint(context,key);
    const r=await Challenge.findOne({...context,_id:slot}).select(secretFields).session(tx);
    if(action==='send'){
        if(!otp&&live(r)&&r.terms===terms&&r.subject===(user?subject(user):''))
            return {http:202,body:{request:r.request,expires:r.expires,status:'pending'}};
        if(r&&Date.now()- +r.issued<60000)return {http:429,body:{message:'Wait one minute before resending.'}};
        const item=r||new Challenge({_id:slot}),now=Date.now();
        // Unknown or ambiguous numbers get the same opaque receipt, never a recipient.
        item.set({...context,request:randomUUID(),target:key,recipient:user?String(user._id):'',
            subject:user?subject(user):'',terms,issued:new Date(now),expires:new Date(now+300000),
            purge:new Date(now+360000),status:'pending',attempts:0,consent:undefined,verifiedAt:undefined});
        if(otp)otp.seal(item);
        await item.save({session:tx});
        await audit(item,r?'resend':'requested',tx);
        return {http:202,body:{request:item.request,expires:item.expires,status:'pending'}};
    }
    if(!r||r.request!==b.request)deny();
    const finish=async status=>{
        close(r,status);
        await r.save({session:tx});
        await audit(r,status,tx);
        return {body:{status}};
    };
    if(!otp&&action==='status'&&r.status==='accepted'&&user&&String(user._id)===r.recipient&&subject(user)===r.subject)
        return {body:{status:'accepted',profile:{globalId:user.globalId,name:user.name}}};
    if(!live(r)){
        if(action==='status')return {body:{status:r.status==='pending'?'expired':r.status}};
        deny();
    }
    if(action==='cancel')return finish('cancelled');
    if(terms!==r.terms||b.globalId!==undefined||b.accountRef!==undefined||b.committee!==undefined){
        await finish('cancelled');return refused;
    }
    const eligible=user&&String(user._id)===r.recipient&&subject(user)===r.subject&&r.actor!==r.recipient;
    if(action==='status')return {body:{status:'pending',...(eligible&&r.consent?{profile:{name:user.name,globalId:user.globalId}}:{})}};
    if(!otp||action!=='link')deny();
    if(!eligible||!otp.verify(r,b.code)){
        r.attempts++;
        if(r.attempts>=3)close(r,'locked');
        await r.save({session:tx});
        await audit(r,'denied',tx);
        return refused;
    }
    await join(req,c,user,terms,r,tx);
    await finish('verified');
    return {http:201,body:{linked:true,status:'verified'}};
});

async function join(req,c,user,terms,r,tx){
    const account=await User.findOneAndUpdate({_id:user._id,active:true,globalId:user.globalId},
        {$set:{sharedLogin:true},$inc:{__v:1}},{session:tx,new:true});
    if(!account)deny();
    await reserveMember(c,req.app.locals.committeeLimitProvider,tx);
    if(await User.exists({role:'Member',committee:c._id,$or:[{_id:user._id},{accountRef:user._id}]}).session(tx))deny();
    const [member]=await User.create([{accountRef:user._id,role:'Member',committee:c._id,name:user.name,
        username:'membership-'+randomUUID(),password:'disabled',monthlyInstallment:Number(terms)}],{session:tx});
    await refreshElectorate(c._id,member._id,tx);
    await Notification.create([{user:member._id,committee:c._id,type:'system',title:'Membership added',body:c.name}],{session:tx});
    await ActivityLog.create([{actor:c.admin,committee:c._id,action:'membership.linked',details:{member:member._id}}],{session:tx});
    if(!live(r))deny();
}

export const inbox=action=>handler(async(req,tx,otp,b)=>{
    const recipient=String(req.auth.id);
    const account=await User.findById(recipient).session(tx);
    const mobile=mobileKey(account?.mobile);
    if(!mobile||String((await target(mobile,tx,!otp))?._id)!==recipient)return action==='list'?{body:{items:[]}}:deny();
    if(action!=='list'&&typeof b.request!=='string')deny();
    const flow=otp?domain:consentFlow;
    const key=otp?otp.mac('mobile',mobile):fingerprint('contact',recipient,mobile);
    if(!otp&&action==='accept'&&await Challenge.exists({...flow,recipient,request:b.request,status:'accepted'}).session(tx))
        return {body:{status:'accepted'}};
    const rows=await Challenge.find({...flow,recipient,status:'pending',expires:{$gt:new Date()},
        target:key,subject:subject(account),...(action==='list'?{}:{request:b.request})})
        .select(secretFields).sort({issued:-1}).limit(25).session(tx);
    const items=[];
    for(const r of rows){
        if(!live(r)||r.actor===recipient)continue;
        const c=await Committee.findOne({_id:r.scope,admin:r.actor},'name admin').session(tx);
        const owner=await User.findOne({_id:r.actor,active:true,role:'Admin'},'name globalId').session(tx);
        if(!c||!owner)continue;
        if(action==='list'){
            items.push({direct:!otp,request:r.request,committee:c.name,admin:owner.name,adminId:owner.globalId||owner.id,
                amount:r.terms,expires:r.expires,consented:!!r.consent});
            continue;
        }
        if(action==='reject'){
            close(r,'rejected');
            await r.save({session:tx});
            await audit(r,'rejected',tx);
            return {body:{status:'rejected'}};
        }
        if(!otp&&action==='accept'&&b.consent===true){
            if(b.amount!==r.terms||b.committee!==c.name||b.adminId!==(owner.globalId||owner.id)||
                b.admin!==owner.name)deny();
            r.consent=new Date();
            await join(req,c,account,r.terms,r,tx);
            close(r,'accepted');
            await r.save({session:tx});
            await audit(r,'accepted',tx);
            return {body:{status:'accepted'}};
        }
        if(!otp||action!=='reveal'||b.consent!==true)deny();
        r.consent=new Date();
        const code=otp.reveal(r);
        await r.save({session:tx});
        await audit(r,'consented',tx);
        return {body:{code,expires:r.expires}};
    }
    if(action!=='list')deny();
    return {body:{items}};
});
