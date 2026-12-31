import {Committee} from '../models/index.js';

// The committee lock has already allocated financeRevision. This update
// participates in the same transaction as the operation and its receipt.
export async function recordFinanceEvent(committee,session,resource){
    if(!session?.inTransaction())throw Error('Finance event requires transaction');
    const result=await Committee.updateOne({_id:committee},[{$set:{
        financeEvents:{$slice:[{$concatArrays:[{$ifNull:['$financeEvents',[]]},
            [{revision:'$financeRevision',resource}]]},-64]}
    }}],{session,updatePipeline:true});
    if(result.matchedCount!==1)throw Error('Missing financial scope');
}
