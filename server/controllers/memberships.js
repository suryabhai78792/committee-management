import mongoose from 'mongoose';
import {randomUUID,createHash} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {User,Session,Committee,ActivityLog} from '../models/index.js';
import {refreshElectorate} from './corrections.js';
import {reserveMember} from './memberCapacity.js';
import {cents} from './money.js';
import {broadcast} from './appController.js';
import {disconnectRevokedSession} from '../socket/sessionDisconnect.js';

// One current invitation per account. Replacing a code invalidates its predecessor.
const ObjectId=mongoose.Schema.Types.ObjectId;
export const Invitation=mongoose.models.Invitation||mongoose.model('Invitation',new mongoose.Schema({
    digest:String,expires:Date,request:String,committee:ObjectId,admin:ObjectId,
    name:String,installment:Number,state:String
},{timestamps:true}));
const digest=value=>createHash('sha256').update(value).digest('hex');
const fail=()=>{throw Object.assign(Error('Invitation unavailable'),{inviteDenied:true})};
const live=()=>({expires:{$gt:new Date()}});
async function audit(session,actor,action,row,member){
    await ActivityLog.create([{actor,committee:row.committee,action:'membership.'+action,
        details:{request:row.request,member}}],{session});
}
export async function inbox(req,res){
    const row=await Invitation.findOne({_id:req.user._id,state:'pending',...live()});
    const c=row && await Committee.findOne({_id:row.committee,admin:row.admin});
    res.set('Cache-Control','no-store').json({pending:c?{request:row.request,committee:c.name,
        name:row.name,installment:row.installment,expires:row.expires,first:!req.user.sharedLogin}:null});
}
export async function sent(req,res){
    const rows=await Invitation.find({committee:req.user.selectedCommittee._id,admin:req.user._id,state:'pending',...live()})
        .select('request name expires -_id');
    res.set('Cache-Control','no-store').json({rows});
}
export const change=action=>async(req,res)=>{
    const actor=req.user._id,b=req.body||{},admin=req.user.role==='Admin';
    const c=req.user.selectedCommittee;
    const code=randomUUID();
    const rotate=action==='accept'&&!req.user.sharedLogin;
    if(rotate){
        const old=await User.findById(actor).select('+password');
        if(typeof b.password!=='string'||b.password.trim().length<8||Buffer.byteLength(b.password)>72||
            b.password!==b.confirmPassword||await bcrypt.compare(b.password,old.password))
            return res.status(400).json({message:'Choose and confirm a different private password (8–72 bytes).'});
    }
    const hash=rotate?await bcrypt.hash(b.password,12):null;
    try{
        let joined;
        const sessions=await mongoose.connection.transaction(async session=>{
            if(action==='code'){
                const prior=await Invitation.findById(actor).session(session);
                if(prior?.state==='pending' && prior.expires>new Date())fail();
                const row=await Invitation.findOneAndReplace({_id:actor},{_id:actor,state:'code',digest:digest(code),
                    expires:new Date(Date.now()+86400000),request:randomUUID()},{session,upsert:true,new:true});
                await audit(session,actor,'code',row);
                return [];
            }
            if(action==='invite'){
                if(typeof b.code!=='string'||b.code.length!==36||typeof b.name!=='string'||!b.name.trim()||
                    b.name.length>100||typeof b.installment!=='number')fail();
                try{cents(b.installment)}catch{fail()}
                const row=await Invitation.findOneAndUpdate({digest:digest(b.code),state:'code',...live()},
                    {$set:{state:'pending',committee:c._id,admin:actor,name:b.name.trim(),installment:b.installment},
                     $unset:{digest:1}},{session,new:true});
                if(!row || b.userId!==String(row._id) ||
                    !await User.exists({_id:row._id,role:'Member',accountRef:{$exists:false}}).session(session) ||
                    await User.exists({committee:c._id,$or:[{_id:row._id},{accountRef:row._id}]}).session(session))fail();
                await audit(session,actor,'invited',row);
                return [];
            }
            if(typeof b.request!=='string')fail();
            const filter=admin?{admin:actor,committee:c._id}:{_id:actor};
            const row=await Invitation.findOneAndUpdate({...filter,request:b.request,state:'pending',...live()},
                {$set:{state:action}},{session,new:true});
            if(!row)fail();
            if(action!=='accept'){
                await audit(session,admin?actor:undefined,action,row);
                return [];
            }
            const committee=await Committee.findOne({_id:row.committee,admin:row.admin}).session(session);
            if(!committee || !await User.exists({_id:row.admin,role:'Admin',active:true}).session(session))fail();
            await reserveMember(committee,req.app.locals.committeeLimitProvider,session);
            if(await User.exists({committee:row.committee,$or:[{_id:actor},{accountRef:actor}]}).session(session))fail();
            if(!await Session.exists({user:actor,sessionId:req.session.sessionId,revokedAt:null,expiresAt:{$gt:new Date()}}).session(session))fail();
            const updated=await User.updateOne({_id:actor,role:'Member',accountRef:{$exists:false},
                sharedLogin:rotate?{$ne:true}:true},{$set:{sharedLogin:true,...(rotate?{password:hash}:{})},$inc:{__v:1}},{session});
            if(!updated.matchedCount)fail();
            const [member]=await User.create([{committee:row.committee,accountRef:actor,role:'Member',
                name:row.name,monthlyInstallment:row.installment,username:'membership-'+randomUUID(),password:'disabled'}],{session});
            await refreshElectorate(row.committee,member._id,session);
            await audit(session,member._id,'accepted',row,member._id);
            joined=committee;
            if(!rotate)return [];
            const active={user:actor,revokedAt:null};
            const ids=await Session.find(active).distinct('sessionId').session(session);
            await Session.updateMany(active,{$set:{revokedAt:new Date()}},{session});
            return ids;
        });
        await Promise.all(sessions.map(id=>disconnectRevokedSession(req.app.get('io'),id,'password_reset')));
        if(joined)void broadcast(req.app.get('io'),joined,'data:changed',{
            eventId:randomUUID(),committeeId:String(joined._id),resource:'members'
        }).catch(()=>{});
        res.set('Cache-Control','no-store').json(action==='code'?{code}:{signIn:rotate});
    }catch(e){
        if(e.capacityDenied)return res.status(409).json({message:'Member capacity unavailable or exhausted'});
        if(e.inviteDenied||e.code===11000)return res.status(409).json({message:'Invitation unavailable'});
        throw e;
    }
};
