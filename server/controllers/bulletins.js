import mongoose from 'mongoose';
import {Notification,User} from '../models/index.js';
import {createHash} from 'node:crypto';
import {version} from '../../universal-ui/dashboard.mjs';

const {Schema}=mongoose;
import {correctionNotices} from './corrections.js';
const Mark=mongoose.models.BulletinRead||mongoose.model('BulletinRead',new Schema({
    _id:String,readAt:Date,dismissedAt:Date
},{versionKey:false}));
const scope=req=>req.user.selectedCommittee._id;
const markKey=(req,n)=>[scope(req),req.user._id,n.kind,n.id,n.revision].join('/');
export async function sendNotice(req,res){
    const {title,body,operation}=req.body||{};
    if(typeof title!=='string'||!title.trim()||title.length>90||typeof body!=='string'||!body.trim()||
        body.length>600||typeof operation!=='string'||!/^[a-f0-9-]{36}$/.test(operation)||
        Object.keys(req.body).length!==3)return res.status(400).json({message:'Invalid notice'});
    const committee=scope(req),sender=req.user._id;
    try{
        await mongoose.connection.transaction(async session=>{
            const users=await User.find({committee,role:'Member',active:true},'_id').session(session).lean();
            const recipients=[sender,...users.map(u=>u._id)];
            await Notification.insertMany(recipients.map(user=>({
                _id:createHash('sha256').update([committee,sender,operation,user].join('/')).digest('hex').slice(0,24),
                user,committee,sender,title:title.trim(),body:body.trim(),type:'system'
            })),{session});
        });
        res.status(201).json({sent:true});
    }catch(e){
        if(e.code!==11000)throw e;
        res.status(409).json({message:'Notice already sent'});
    }
}
async function collect(req,history=false){
    const role=req.user.role,committee=scope(req);
    const global=req.app.get('publications')?.(role,committee)||[];
    const [reviews,notices]=await Promise.all([
        correctionNotices(req),
        Notification.find({user:req.user._id,committee,...(history?{}:{readAt:null}),
            type:{$in:['payment','loan','system']}}).sort({createdAt:-1,_id:1}).lean()
    ]);
    const items=[
        ...reviews,
        ...notices.map(n=>({id:String(n._id),kind:'committee',title:n.title,body:n.body,source:'P01',
            priority:2,createdAt:n.createdAt,updatedAt:n.updatedAt,revision:+n.updatedAt||1,state:'active',action:'read',
            readAt:n.readAt,actor:n.sender?String(n.sender):'system'})),
        ...global.filter(n=>n.kind==='promotion').map(({id,kind,title,body,theme,ribbon,details,start,end,revision,ui,createdAt,updatedAt,source,actor})=>
            ({id,kind,title,body,theme,ribbon,details,start,end,revision,ui,createdAt,updatedAt,source,actor,
                priority:kind==='scc'?3:4,state:'active',action:kind==='scc'?'dismiss':'open'}))
    ].map(n=>({...n,product:'P01',committee:String(committee),roles:[role],target:String(req.user._id),end:n.end??null}));
    const marks=await Mark.find({_id:{$in:items.map(n=>markKey(req,n))}}).lean();
    const seen=new Map(marks.map(m=>[m._id,m]));
    return items.map(n=>{
        const mark=seen.get(markKey(req,n));
        return {...n,readAt:n.readAt??mark?.readAt??null,dismissedAt:mark?.dismissedAt??null};
    });
}
export async function feed(req,res){
    res.set('Cache-Control','private, no-store');
    if(req.query.history==='1')return res.json({version,items:(await collect(req,true)).filter(n=>n.kind!=='promotion')});
    res.json({version,items:(await collect(req)).filter(n=>!n.dismissedAt)});
}
export async function acknowledge(req,res){
    const {id,revision,kind}=req.body||{};
    const n=(await collect(req)).find(x=>x.id===id&&x.revision===revision&&x.kind===kind);
    if(!n||n.kind==='promotion')return res.status(404).json({message:'Notification unavailable'});
    const now=new Date();
    await Mark.updateOne({_id:markKey(req,n)},{$setOnInsert:{readAt:now,...(n.canVote||n.canApply?{}:{dismissedAt:now})}},{upsert:true});
    if(kind==='committee')await Notification.updateOne({_id:id,user:req.user._id,readAt:null},{$set:{readAt:now}});
    res.json({read:true});
}
