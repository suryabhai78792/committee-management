import mongoose from 'mongoose';
import {User,Committee,ActivityLog} from '../models/index.js';
import {tally} from './nameRequests.js';

const Request=mongoose.models.IdentityChange||mongoose.model('IdentityChange',new mongoose.Schema({
    account:String,origin:String,author:String,state:String,consent:Boolean,
    proposal:mongoose.Schema.Types.Mixed,snapshot:mongoose.Schema.Types.Mixed,
    votes:[{member:String,committee:String,at:Date}],appliedAt:Date
},{timestamps:true}));
const reject=()=>{throw Object.assign(Error('Identity request unavailable'),{denied:true})};
const local=(row,c)=>row.snapshot.find(s=>s.committee===c);
export function approved(groups,votes,consent){
    return !!consent && groups.length>0 && groups.every(g=>tally(g.eligible,
        votes.filter(v=>v.committee===g.committee)).approved);
}
async function snapshot(account,session){
    const members=await User.find({role:'Member',$or:[{_id:account},{accountRef:account}]})
        .sort({committee:1}).session(session);
    if(!members.length||members.some(m=>!m.active||!m.committee))reject();
    const groups=[];
    for(const m of members){
        const committee=String(m.committee);
        const c=await Committee.findOneAndUpdate({_id:committee},{$inc:{financeRevision:1}},{session});
        if(!c||groups.some(g=>g.committee===committee))reject();
        const roster=await User.find({role:'Member',active:true,committee},'_id').sort({_id:1}).session(session);
        groups.push({committee,member:m.id,owner:String(c.admin),version:c.electorateVersion||0,
            eligible:roster.map(r=>r.id),prior:{name:m.name,address:m.address||'',photo:m.photo||''}});
    }
    return groups;
}
function proposal(raw){
    const result={};
    for(const key of ['name','address','photo']){
        if(raw?.[key]===undefined)continue;
        const v=raw[key];
        if(typeof v!=='string'||!v.trim()||v.length>({name:120,address:500,photo:120000})[key])reject();
        if(key==='photo'&&!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v))reject();
        result[key]=v.trim();
    }
    if(!Object.keys(result).length)reject();
    return result;
}
export async function identity(req,res){
    const committee=String(req.user.selectedCommittee._id),actor=String(req.user._id),admin=req.user.role==='Admin';
    if(req.method==='GET'){
        const rows=await Request.find({state:'pending','snapshot.committee':committee});
        return res.set('Cache-Control','no-store').json({requests:rows.map(r=>{
            const g=local(r,committee),votes=r.votes.filter(v=>v.committee===committee);
            return {id:r.id,member:g.prior.name,proposal:r.proposal,consent:r.consent,
                mine:g.member===actor,owner:admin&&r.author===actor&&r.origin===committee,
                voted:votes.some(v=>v.member===actor),...tally(g.eligible,votes),
                ready:approved(r.snapshot,r.votes,r.consent)};
        })});
    }
    const {action,id,member,changes}=req.body||{};
    try{
        const result=await mongoose.connection.transaction(async session=>{
            let row,account;
            if(action==='create'){
                if(!admin||!mongoose.isObjectIdOrHexString(member))reject();
                const target=await User.findOne({_id:member,role:'Member',committee,active:true}).select('+accountRef').session(session);
                if(!target)reject();
                account=String(target.accountRef||target._id);
            }else{
                if(!mongoose.isObjectIdOrHexString(id))reject();
                row=await Request.findOne({_id:id,state:'pending','snapshot.committee':committee}).session(session);
                if(!row)reject();
                account=row.account;
            }
            if(!await User.findOneAndUpdate({_id:account,accountRef:{$exists:false},
                $or:[{role:'Member'},{role:'Admin',sharedLogin:true,active:true}]},{$inc:{identityVersion:1}},{session}))reject();
            if(action==='cancel'&&admin&&row.author===actor&&row.origin===committee){
                row.state='cancelled';
            }else{
                const groups=await snapshot(account,session);
                const here=groups.find(g=>g.committee===committee);
                if(!here||(admin?here.owner!==actor:!here.eligible.includes(actor)))reject();
                if(action==='create'){
                    if(await Request.exists({account,state:'pending'}).session(session))reject();
                    row=new Request({account,origin:committee,author:actor,proposal:proposal(changes),
                        snapshot:groups,state:'pending',consent:false,votes:[]});
                }else{
                    if(JSON.stringify(row.snapshot)!==JSON.stringify(groups))reject();
                    if(action==='consent'&&!admin&&actor===here.member&&!row.consent)row.consent=true;
                    else if(action==='vote'&&!admin&&!row.votes.some(v=>v.member===actor&&v.committee===committee))
                        row.votes.push({member:actor,committee,at:new Date()});
                    else if(action==='apply'&&admin&&row.author===actor&&row.origin===committee&&approved(groups,row.votes,row.consent)){
                        for(const g of groups)await User.updateOne({_id:g.member,committee:g.committee,active:true},
                            {$set:row.proposal},{session,runValidators:true});
                        await User.updateOne({_id:account,role:'Admin',sharedLogin:true},{$set:row.proposal},{session,runValidators:true});
                        row.state='applied';row.appliedAt=new Date();
                    }else reject();
                }
            }
            await row.save({session});
            await ActivityLog.create([{actor,committee,action:'identity.'+action,details:{request:row.id}}],{session});
            return {id:row.id,state:row.state};
        });
        res.json(result);
    }catch(e){
        if(e.denied)return res.status(409).json({message:'Identity request unavailable. Review eligibility or cancel and resubmit.'});
        throw e;
    }
}
