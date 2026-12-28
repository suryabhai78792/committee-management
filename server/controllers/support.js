import mongoose from 'mongoose';
const {Schema}=mongoose;
const Ticket=mongoose.models.SupportTicket||mongoose.model('SupportTicket',new Schema({
    committee:Schema.Types.ObjectId,owner:Schema.Types.ObjectId,
    category:String,body:String,state:{type:String,default:'Open'},reply:String
},{timestamps:true}));

// Server-only integration boundary. No client can supply a provider or a reply.
export async function resolveTicket(desk,id){
    if(!desk||!mongoose.isObjectIdOrHexString(id))return false;
    const ticket=await Ticket.findOne({_id:id,state:'Open'}).lean();
    if(!ticket)return false;
    const result=await desk.review({product:'P01',ticket:String(ticket._id),
        committee:String(ticket.committee),category:ticket.category,body:ticket.body});
    if(!result||result.ticket!==String(ticket._id)||result.product!=='P01'||
        result.committee!==String(ticket.committee)||typeof result.reply!=='string'||
        !result.reply.trim()||result.reply.length>1500)return false;
    const written=await Ticket.updateOne({_id:ticket._id,owner:ticket.owner,committee:ticket.committee,state:'Open'},
        {$set:{reply:result.reply.trim(),state:'Resolved'}});
    return written.modifiedCount===1;
}
export async function tickets(req,res){
    const filter={owner:req.user._id,committee:req.user.selectedCommittee._id};
    res.set('Cache-Control','private, no-store');
    if(req.method==='GET'){
        const rows=await Ticket.find(filter,'category body state reply createdAt').sort({createdAt:-1}).lean();
        return res.json({rows});
    }
    const {category,body}=req.body||{};
    if(!['problem','contact'].includes(category)||typeof body!=='string'||!body.trim()||body.length>1500)
        return res.sendStatus(400);
    const ticket=await Ticket.create({...filter,category,body:body.trim()});
    if(req.app.locals.supportDesk)await resolveTicket(req.app.locals.supportDesk,ticket._id).catch(()=>false);
    res.status(201).json({saved:true});
}
