import mongoose from 'mongoose';
import {claimIdentity} from '../universal-auth/v3Migration.js';
import {signupId,globalId,mobileKey} from '../universal-auth/identity.js';
import bcrypt from 'bcryptjs';
import {User,Session,ActivityLog} from '../models/index.js';
import {authService,passwordOK} from '../universal-auth/core.js';
import {mailbox} from '../universal-auth/mail.js';
import {disconnectRevokedSession} from '../socket/sessionDisconnect.js';

export const Ticket=mongoose.models.SecurityTicket||mongoose.model('SecurityTicket',new mongoose.Schema({
    _id:String,account:String,purpose:String,to:String,digest:String,realm:String,sent:Date,
    context:mongoose.Schema.Types.Mixed,expires:{type:Date,expires:0}
}));
const mail=req=>mailbox({Ticket,provider:req.app.locals.authMail,
    realm:mongoose.connection.name==='fixture'&&mongoose.connection.host==='127.0.0.1'&&
        /^test[a-f0-9]{32}$/.test(mongoose.connection.getClient().options.replicaSet)?'synthetic':'real'});
const validEmail=s=>typeof s==='string'&&s.length<=254&&!/@(?:spiriti|spriti)\.com$/.test(s)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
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
export async function claim(req,res){
    if(!req.app.locals.reviewV3)return res.sendStatus(403);
    const {globalId:requested,currentPassword}=req.body||{};
    const id=req.auth.id;
    const prior=await servicePassword(id);
    if(typeof currentPassword!=='string'||!await bcrypt.compare(currentPassword,prior))return reject(res);
    try{
        const ids=await transaction(async tx=>{
            const live=await Session.exists({_id:req.session._id,user:id,revokedAt:null,locked:{$ne:true},
                generation:req.session.generation,expiresAt:{$gt:new Date()}}).session(tx);
            if(!live)fail();
            const result=await claimIdentity(User,tx,id,requested,prior);
            if(result==='conflict')fail();
            return result==='claimed'?service.revoke(id,tx,'account.claim'):[];
        });
        await close(req,ids);
        return res.json({signIn:true});
    }catch(error){
        if(error.invalid||error.code===11000)return reject(res);
        throw error;
    }
}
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
const occupied=id=>({$or:[{globalId:id},{username:id},{email:id}]});
export async function availability(req,res){
    const id=signupId(req.body?.globalId);
    res.set('Cache-Control','no-store').json({available:!!id&&!await User.exists(occupied(id))});
}
export async function signup(req,res){
    const b=req.body||{},email=normalize(b.email),login=signupId(b.globalId);
    const mobile=mobileKey(b.mobile);
    if(!login||!validEmail(email)||!mobile||!b.mobile.trim().startsWith('+')||mobile.startsWith('0')||
        !passwordOK(b.password,b.confirm)||!['name','address'].every(k=>typeof b[k]==='string'&&b[k].trim()&&b[k].length<=160))return reject(res);
    if(!req.app.locals.reviewV3&&!mail(req).ready())return res.status(503).json({message:'Email verification unavailable.'});
    if(await User.exists(occupied(login)))return res.status(409).json({message:'User ID not available'});
    const hash=await bcrypt.hash(b.password,12);
    if(req.app.locals.reviewV3){
        // Registration is local to the gated review service. Neither contact grants authority.
        if(await User.exists(occupied(email)))return reject(res);
        try{
            await User.create({username:login,globalId:login,mobile,email,name:b.name.trim(),address:b.address.trim(),
                password:hash,role:'Member',requirePin:true,sharedLogin:true,reviewRegistration:true});
        }catch(error){
            if(error.code===11000)return reject(res);
            throw error;
        }
        return res.status(201).json({message:'Account created. Sign in as Member with your Global User ID. Contacts are unverified.'});
    }
    if(!await User.exists(occupied(email))){
        const prior=await Ticket.findOne({to:email,purpose:'signup'});
        await mail(req).send({account:prior?.account||String(new mongoose.Types.ObjectId()),purpose:'signup',to:email,
            context:{login,hash,mobile,name:b.name.trim(),address:b.address.trim()}});
    }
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
export async function complete(req,res){
    const {purpose,token,password,confirm}=req.body||{};
    if(!['signup','onboard','identify','verify','old','next','reset'].includes(purpose))return reject(res);
    const changing=purpose==='reset';
    if(changing&&!passwordOK(password,confirm))return reject(res);
    const hash=changing?await bcrypt.hash(password,12):null;
    try{
        const result=await transaction(async tx=>{
            const row=await mail(req).consume(purpose,token,tx);
            if(!row)fail();
            const {account:id,context:x,to}=row;
            if(purpose==='signup'){
                if(!passwordOK(password,password)||!await bcrypt.compare(password,x.hash)||
                    signupId(x.login)!==x.login||!validEmail(to)||
                    await User.exists(occupied(x.login)).session(tx)||await User.exists(occupied(to)).session(tx))fail();
                await User.create([{_id:id,username:x.login,globalId:x.login,name:x.name,address:x.address,
                    mobile:x.mobile,email:to,emailVerifiedAt:new Date(),password:x.hash,requirePin:true,
                    sharedLogin:true,role:'Member'}],{session:tx});
                await Ticket.deleteOne({_id:row._id},{session:tx});
                return {ids:[],id,globalId:x.login};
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
