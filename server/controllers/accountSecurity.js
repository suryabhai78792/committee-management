import mongoose from 'mongoose';
import {globalId,mobileKey} from '../universal-auth/identity.js';
import bcrypt from 'bcryptjs';
import {User,Session,ActivityLog,Committee,Notification} from '../models/index.js';
import {authService,passwordOK} from '../universal-auth/core.js';
import {mailbox} from '../universal-auth/mail.js';
import {reserveMember} from './memberCapacity.js';
import {refreshElectorate} from './corrections.js';
import {disconnectRevokedSession} from '../socket/sessionDisconnect.js';
import {cents} from './money.js';

export const Ticket=mongoose.models.SecurityTicket||mongoose.model('SecurityTicket',new mongoose.Schema({
    _id:String,account:String,purpose:String,to:String,digest:String,realm:String,sent:Date,
    context:mongoose.Schema.Types.Mixed,expires:{type:Date,expires:0}
}));
const mail=req=>mailbox({Ticket,provider:req.app.locals.authMail,
    realm:mongoose.connection.name==='fixture'&&mongoose.connection.host==='127.0.0.1'&&
        /^test[a-f0-9]{32}$/.test(mongoose.connection.getClient().options.replicaSet)?'synthetic':'real'});
const validEmail=s=>typeof s==='string'&&s.length<=254&&!s.endsWith('@spiriti.com')&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const normalize=s=>typeof s==='string'?s.trim().toLowerCase():'';
const transaction=fn=>mongoose.connection.transaction(fn);
const audit=async(action,actor,session)=>ActivityLog.create([{action,actor}],{session});
const service=authService({transaction,passwords:{compare:bcrypt.compare,hash:s=>bcrypt.hash(s,12)},audit,
    accounts:{
        password:async id=>(await User.findById(id,'+password')).password,
        replace:async(id,prior,password,session)=>(await User.updateOne({_id:id,password:prior},{$set:{password}},{session})).matchedCount
    },sessions:{async revoke(id,session){
        const q={user:id,revokedAt:null};
        const ids=await Session.find(q).distinct('sessionId').session(session);
        await Session.updateMany(q,{$set:{revokedAt:new Date()}},{session});
        await Ticket.deleteMany({account:String(id)},{session});
        return ids;
    }}});
const close=async(req,ids)=>Promise.all(ids.map(id=>disconnectRevokedSession(req.app.get('io'),id,'password_reset')));
const ack=res=>res.status(202).json({message:'If eligible, a link will be sent.'});
const reject=res=>res.status(400).json({message:'Request unavailable or expired.'});
const fail=()=>{throw Object.assign(Error('Invalid request'),{invalid:true})};
async function current(u,password){
    return typeof password==='string' && bcrypt.compare(password,await servicePassword(u._id));
}
const servicePassword=async id=>(await User.findById(id,'+password')).password;
export async function passwordChange(req,res){
    const {currentPassword,password,confirm}=req.body||{};
    if(typeof currentPassword!=='string')return reject(res);
    const ids=await service.changePassword(req.user._id,currentPassword,password,confirm);
    if(!ids)return reject(res);
    await close(req,ids);
    if(req.user.emailVerifiedAt&&mail(req).ready())await req.app.locals.authMail.deliver({to:req.user.email,purpose:'security'}).catch(()=>{});
    res.json({signIn:true});
}
export async function forgotId(req,res){
    const email=normalize(req.body?.email);
    if(validEmail(email)&&mail(req).ready()){
        const u=await User.findOne({email,emailVerifiedAt:{$type:'date'},accountRef:{$exists:false}});
        if(u?.globalId)await mail(req).send({account:String(u._id),purpose:'identify',to:email});
    }
    return ack(res);
}
export async function forgot(req,res){
    const email=normalize(req.body?.email);
    if(validEmail(email)&&mail(req).ready()){
        const u=await User.findOne({email,emailVerifiedAt:{$type:'date'},accountRef:{$exists:false}});
        if(u)await mail(req).send({account:String(u._id),purpose:'reset',to:email});
    }
    return ack(res);
}
export async function verification(req,res){
    const u=req.user,email=normalize(req.body?.email);
    if(!mail(req).ready())return res.sendStatus(503);
    if(!await current(u,req.body?.currentPassword))return reject(res);
    if(!validEmail(email))return reject(res);
    if(u.email&&!u.emailVerifiedAt&&email!==u.email)return reject(res);
    // A legacy unverified address is never a recovery credential.
    if(u.emailVerifiedAt && u.email===email)return reject(res);
    const old=!!u.emailVerifiedAt;
    await mail(req).send({account:String(u._id),to:old?u.email:email,purpose:old?'old':'verify',
        context:{prior:u.email||'',next:email}});
    return ack(res);
}
export async function onboarding(req,res){
    const user=req.user,email=normalize(req.body?.email),login=globalId(req.body?.globalId);
    if(!mail(req).ready())return res.sendStatus(503);
    if(!login||!validEmail(email)||user.globalId||!user.active||user.accountRef||
        (user.email&&user.email!==email)||!await current(user,req.body?.currentPassword))return reject(res);
    if(await User.exists({$or:[{globalId:login},{username:login},{email:login}]}))
        return res.status(409).json({message:'User ID unavailable'});
    if(!await User.exists({_id:{$ne:user._id},$or:[{email},{username:email}]}))
        await mail(req).send({account:String(user._id),purpose:'onboard',to:email,context:{login}});
    return ack(res);
}
export async function invite(req,res){
    const b=req.body||{},email=normalize(b.email),c=req.user.selectedCommittee;
    if(['password','confirmPassword','mpin','pin'].some(key=>key in b))return res.sendStatus(403);
    const login=globalId(b.globalId||b.username);
    if(!login||!mobileKey(b.mobile))return reject(res);
    if(await User.exists({$or:[{globalId:login},{username:login},{email:login}]}))
        return res.status(409).json({message:'User ID unavailable'});
    if(!mail(req).ready())return res.sendStatus(503);
    if(!validEmail(email)||!['name','address','mobile'].every(k=>typeof b[k]==='string'&&b[k].trim()&&b[k].length<=160))return reject(res);
    try{cents(b.monthlyInstallment)}catch{return reject(res)}
    if(!await User.exists({$or:[{email},{username:email}]})){
        const prior=await Ticket.findOne({to:email,purpose:'invite','context.committee':String(c._id)});
        const id=prior?.account||String(new mongoose.Types.ObjectId());
        await mail(req).send({account:id,purpose:'invite',to:email,context:{
            committee:String(c._id),admin:String(req.user._id),name:b.name.trim(),address:b.address.trim(),
            globalId:login,mobile:mobileKey(b.mobile),monthlyInstallment:Number(b.monthlyInstallment)}});
    }
    return ack(res);
}
export async function complete(req,res){
    const {purpose,token,password,confirm}=req.body||{};
    if(!['onboard','identify','verify','old','next','reset','invite'].includes(purpose))return reject(res);
    const changing=['reset','invite'].includes(purpose);
    if(changing&&!passwordOK(password,confirm))return reject(res);
    const hash=changing?await bcrypt.hash(password,12):null;
    try{
        const result=await transaction(async tx=>{
            const row=await mail(req).consume(purpose,token,tx);
            if(!row)fail();
            const {account:id,context:x,to}=row;
            if(purpose==='invite'){
                const c=await Committee.findOne({_id:x.committee,admin:x.admin}).session(tx);
                if(!c||await User.exists({$or:[{email:to},{username:to},
                    ...(x.globalId?[{username:x.globalId},{email:x.globalId},{globalId:x.globalId}]:[])]}).session(tx))fail();
                await reserveMember(c,req.app.locals.committeeLimitProvider,tx);
                await User.create([{_id:id,role:'Member',name:x.name,address:x.address,mobile:x.mobile,
                    monthlyInstallment:x.monthlyInstallment,committee:c._id,username:id,globalId:x.globalId,email:to,
                    password:hash,emailVerifiedAt:new Date(),requirePin:true}],{session:tx});
                await refreshElectorate(c._id,c.admin,tx);
                await Notification.create([{committee:c._id,user:id,type:'system',title:'Membership added',body:c.name}],{session:tx});
                await ActivityLog.create([{actor:c.admin,committee:c._id,action:'member.activated',details:{member:id}}],{session:tx});
                return {ids:[],id,globalId:x.globalId};
            }
            const u=await User.findOne({_id:id,accountRef:{$exists:false}}).session(tx);
            if(!u)fail();
            if(purpose==='onboard'){
                if(!u.active||u.globalId||(u.email&&u.email!==to)||globalId(x.login)!==x.login||
                    await User.exists({_id:{$ne:u._id},$or:[{username:x.login},{email:x.login},
                        {globalId:x.login},{email:to},{username:to}]}).session(tx))fail();
                const assigned=await User.updateOne({_id:u._id,globalId:{$exists:false},accountRef:{$exists:false}},
                    {$set:{globalId:x.login,email:to,emailVerifiedAt:new Date()}},{session:tx,overwriteImmutable:true,runValidators:true});
                if(!assigned.matchedCount)fail();
                return {ids:await service.revoke(id,tx,'account.onboard'),id,globalId:x.login};
            }
            if(purpose==='identify'){
                if(!u.emailVerifiedAt||u.email!==to||!u.globalId)fail();
                return {recipient:to,globalId:u.globalId};
            }
            if(purpose==='reset'){
                if(!u.emailVerifiedAt||u.email!==to)fail();
                u.password=hash;
                if(u.globalId)u.set('globalPinHash',undefined);
            }else{
                if((u.email||'')!==x.prior)fail();
                if(purpose==='old'){
                    if(!u.emailVerifiedAt||to!==u.email)fail();
                    return {next:{account:id,purpose:'next',to:x.next,context:x}};
                }
                if((purpose==='verify'&&u.emailVerifiedAt)||to!==x.next||
                    await User.exists({_id:{$ne:u._id},$or:[{username:to},{email:to}]}).session(tx))fail();
                u.email=to;u.emailVerifiedAt=new Date();
            }
            await u.save({session:tx});
            return {ids:await service.revoke(id,tx,'account.'+purpose)};
        });
        if(result.next){if(!await mail(req).send(result.next))return reject(res);return ack(res)}
        if(result.recipient){
            await req.app.locals.authMail.deliver({to:result.recipient,purpose:'identifier',globalId:result.globalId});
            return res.json({message:'Check your registered email for your User ID.'});
        }
        await close(req,result.ids);
        res.json({signIn:true,id:result.id,globalId:result.globalId});
    }catch(e){
        if(e.capacityDenied)return res.status(409).json({message:'Member capacity unavailable'});
        if(e.invalid||e.code===11000)return reject(res);
        throw e;
    }
}
