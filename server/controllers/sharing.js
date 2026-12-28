import mongoose from 'mongoose';
import {User,Committee,Notification,ActivityLog} from '../models/index.js';
import {mobileKey,globalId} from '../universal-auth/identity.js';
import {reserveMember} from './memberCapacity.js';
import {refreshElectorate} from './corrections.js';
import {cents} from './money.js';
import {randomUUID} from 'node:crypto';

const Grant=mongoose.models.ProfileGrant||mongoose.model('ProfileGrant',new mongoose.Schema({
    _id:String,account:mongoose.Schema.Types.ObjectId,committee:mongoose.Schema.Types.ObjectId,
    admin:mongoose.Schema.Types.ObjectId,mobile:String,expires:{type:Date,expires:0}
}));
export async function grant(req,res){
    const id=req.body?.committee,account=req.user;
    if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))return res.sendStatus(400);
    const committee=await Committee.findById(id,'name admin');
    const mobile=mobileKey(account.mobile);
    if(!committee||!mobile||!account.globalId||!account.emailVerifiedAt||!account.active)return res.sendStatus(409);
    const _id=account._id+'/'+id;
    if(req.body.confirm===true){
        if(req.body.name!==committee.name)return res.sendStatus(409);
        await Grant.updateOne({_id},{$set:{account:account._id,committee:id,admin:committee.admin,
            mobile,expires:new Date(Date.now()+600000)}},{upsert:true});
    }
    res.set('Cache-Control','no-store').json({name:committee.name});
}
const scope=(c,mobile)=>({committee:c._id,admin:c.admin,mobile,expires:{$gt:new Date()}});
const verified={active:true,accountRef:{$exists:false},emailVerifiedAt:{$type:'date'}};
export async function lookup(req,res){
    const c=req.user.selectedCommittee,mobile=mobileKey(req.body?.mobile);
    res.set('Cache-Control','no-store');
    if(!mobile)return res.json({});
    const grants=await Grant.find(scope(c,mobile)).limit(2);
    if(grants.length!==1)return res.json({});
    const user=await User.findOne({...verified,_id:grants[0].account},'name address globalId email mobile');
    if(!user?.globalId||mobileKey(user.mobile)!==mobile)return res.json({});
    const {name,address,globalId,email}=user;
    res.json({profile:{name,address,globalId,email}});
}
export async function availability(req,res){
    const id=globalId(req.body?.globalId);
    const used=id&&await User.exists({$or:[{globalId:id},{email:id},{username:id}]});
    res.set('Cache-Control','no-store').json({available:Boolean(id&&!used)});
}
export async function link(req,res){
    const c=req.user.selectedCommittee,mobile=mobileKey(req.body?.mobile),id=globalId(req.body?.globalId);
    const reject=()=>{throw Object.assign(Error('Unavailable'),{denied:true})};
    if(!mobile||!id)return res.sendStatus(400);
    try{cents(req.body.monthlyInstallment)}catch{return res.sendStatus(400)}
    try{
        await mongoose.connection.transaction(async session=>{
            const account=await User.findOneAndUpdate({...verified,globalId:id},
                {$set:{sharedLogin:true},$inc:{__v:1}},{session,new:true});
            if(!account||mobileKey(account.mobile)!==mobile)reject();
            const grants=await Grant.find(scope(c,mobile)).limit(2).session(session);
            if(grants.length!==1||String(grants[0].account)!==String(account._id))reject();
            if(!(await Grant.deleteOne({_id:grants[0]._id,...scope(c,mobile)},{session})).deletedCount)reject();
            await reserveMember(c,req.app.locals.committeeLimitProvider,session);
            if(await User.exists({role:'Member',committee:c._id,
                $or:[{_id:account._id},{accountRef:account._id}]}).session(session))reject();
            const [member]=await User.create([{accountRef:account._id,role:'Member',committee:c._id,
                name:account.name,username:'membership-'+randomUUID(),password:'disabled',
                monthlyInstallment:Number(req.body.monthlyInstallment)}],{session});
            await refreshElectorate(c._id,member._id,session);
            await Notification.create([{user:member._id,committee:c._id,type:'system',
                title:'Membership added',body:c.name}],{session});
            await ActivityLog.create([{actor:c.admin,committee:c._id,action:'membership.linked',details:{member:member._id}}],{session});
        });
        res.status(201).json({linked:true});
    }catch(e){
        if(e.denied||e.capacityDenied||e.code===11000)return res.status(409).json({message:'Check authorization, membership and quota.'});
        throw e;
    }
}
