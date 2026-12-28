import mongoose from 'mongoose';
import {Committee,User,Notification} from '../models/index.js';

const id=mongoose.Schema.Types.ObjectId;
const Request=mongoose.model('CommitteeNameRequest',new mongoose.Schema({
    committee:id,actor:id,previous:String,name:String,state:String,
    votes:[{member:String,at:Date}],approvedAt:Date,electorate:[String]
},{timestamps:true}));

export function tally(active,votes){
    const eligible=new Set(active);
    const count=new Set(votes.map(v=>v.member).filter(m=>eligible.has(m))).size;
    const required=Math.ceil(eligible.size/2);
    return {count,required,approved:required>0 && count>=required};
}

export async function names(req,res){
    const committee=req.user.selectedCommittee._id;
    const actor=String(req.user._id);
    const admin=req.user.role==='Admin';
    const writing=req.method==='POST';
    const outcome=await mongoose.connection.transaction(async session=>{
        // Serialize roster changes, proposals and votes on the same committee document.
        const filter={_id:committee,...(admin?{admin:actor}:{})};
        const c=writing?await Committee.findOneAndUpdate(filter,{$inc:{financeRevision:1}},{session}):
            await Committee.findOne(filter).session(session);
        const active=(await User.find({committee,role:'Member',active:true},'_id').session(session)).map(u=>String(u._id));
        const reject=(message,status=409)=>({status,message});
        if(!c || (!admin && !active.includes(actor)))return reject('Access denied',403);
        const pending=await Request.findOne({committee,state:'open'}).session(session);
        if(!writing)return {request:pending?{id:pending.id,name:pending.name,...tally(active,pending.votes),
            voted:pending.votes.some(v=>v.member===actor)}:null};
        if(admin){
            const name=typeof req.body.name==='string'?req.body.name.trim():'';
            if(!name || name===c.name)return reject('Enter a different name',400);
            if(pending)return reject('Request already pending');
            if(!active.length)return reject('No active members');
            await Request.create([{committee,actor,previous:c.name,name,state:'open',electorate:active}],{session});
            await Notification.insertMany(active.map(user=>({committee,user,type:'system',
                title:'Committee name change request',body:c.name+' → '+name})),{session});
            return {message:'Request submitted'};
        }
        if(!pending || pending.id!==req.params.id || pending.previous!==c.name)return reject('Request unavailable');
        if(pending.votes.some(v=>v.member===actor))return reject('Already voted');
        pending.votes.push({member:actor,at:new Date()});
        if(tally(active,pending.votes).approved){
            pending.state='approved';
            pending.approvedAt=new Date();
            pending.electorate=active;
            c.name=pending.name;
            await c.save({session});
            await Notification.insertMany([...active,pending.actor].map(user=>({committee,user,type:'system',
                title:'Committee name change approved',body:c.name})),{session});
        }
        await pending.save({session});
        return {message:pending.approvedAt?'Name changed':'Vote recorded'};
    });
    res.status(outcome.status||200).json(outcome);
}
