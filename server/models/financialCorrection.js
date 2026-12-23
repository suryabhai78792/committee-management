import mongoose from 'mongoose';
const {Schema,models,model}=mongoose;
const oid=Schema.Types.ObjectId;
function collection(name,fields,immutable=true,indexes=[]){
    const schema=new Schema(fields,{versionKey:false,strict:'throw'});
    for(const [keys,options] of indexes)schema.index(keys,options);
    if(immutable){
        schema.pre('save',function(){if(!this.isNew)throw Error('Immutable financial record')});
        schema.pre(['updateOne','updateMany','replaceOne','findOneAndUpdate','findOneAndReplace','deleteOne','deleteMany','findOneAndDelete'],
            function(){throw Error('Immutable financial record')});
    }
    return models[name]||model(name,schema);
}
const target={committee:oid,targetType:String,targetId:oid,category:String,period:Number};
export const ProfitEntry=collection('ProfitEntry',{
    _id:String,committee:oid,receipt:String,kind:String,source:String,at:Date,actor:oid,
    provisional:Boolean,basis:Schema.Types.Mixed,interest:String,fine:String,shares:Schema.Types.Mixed
},true,[[{committee:1,receipt:1},{}]]);
export const Request=collection('FinancialCorrection',{
    _id:String,...target,requester:oid,member:oid,memberName:String,receipt:String,
    originalHash:String,sourceRevision:Number,original:Schema.Types.Mixed,
    reason:String,proposal:String,delta:String,state:String,revision:Number,
    createdAt:Date,updatedAt:Date,adjustment:String,active:Boolean,
    electorate:[String],approvals:[String],rejections:[String],required:Number
},false,[[{committee:1,targetType:1,targetId:1},{unique:true,partialFilterExpression:{active:true}}]]);
export const Vote=collection('CorrectionVoteV2',{
    _id:String,committee:oid,requestId:String,member:oid,action:String,at:Date,operationId:String
},true,[[{committee:1,requestId:1,member:1},{unique:true}]]);
export const Change=collection('FinancialAdjustment',{
    _id:String,...target,sequence:Number,originalHash:String,before:String,after:String,
    delta:String,actor:oid,operationId:String,postedAt:Date,effectiveAt:Date,shares:Schema.Types.Mixed
},true,[[{committee:1,targetType:1,targetId:1,sequence:1},{unique:true}]]);
export const Event=collection('CorrectionEventV2',{
    _id:String,committee:oid,requestId:String,actor:oid,role:String,action:String,at:Date,
    revision:Number,previous:String,record:Schema.Types.Mixed,operationId:String,reason:String,outbox:Schema.Types.Mixed
});
export const Attempt=collection('CorrectionAttemptV2',{
    _id:String,committee:oid,requestId:String,actor:oid,role:String,at:Date,operationId:String,
    action:String,result:String,reason:String,revision:Number,digest:String
});
