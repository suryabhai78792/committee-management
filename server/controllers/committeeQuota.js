import {Committee,User} from '../models/index.js';
import {capacity,purchasedLimit} from '../resourceQuota/capacity.js';
import {enforceCreation} from '../resourceQuota/enforce.js';

// Real committees only. Future demo data lives outside this collection.
const ceiling=5;
// SCC has no approved local owner binding yet. Only a trusted, transaction-local
// provider may supply this limit. Never use a request field or the ceiling alone.
export function quotaAdapter(provider){
    return {...adapter,limit:purchasedLimit(ceiling,provider)};
}
const adapter={
    transaction:work=>Committee.db.transaction(work,{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}}),
    async lock({owner},session){
        const result=await User.updateOne({_id:owner,role:'Admin',active:true},
            {$inc:{committeeQuotaRevision:1}},{session,timestamps:false});
        return result.modifiedCount===1;
    },
    occupied:({owner},{dueDay},session)=>Committee.exists({admin:owner,dueDay}).session(session),
    count:({owner},session)=>Committee.countDocuments({admin:owner}).session(session),
    async insert({owner},fields,session){
        const [created]=await Committee.create([{...fields,admin:owner}],{session});
        return created;
    }
};
const scope=owner=>({resource:'committee',owner});
export async function realCapacity(owner,used,provider){
    if(!provider)return null;
    try{return capacity(used,await purchasedLimit(ceiling,provider)(scope(owner)))}
    catch{return null}
}
export async function createRealCommittee(owner,fields,provider){
    if(!provider)return {unavailable:true};
    return enforceCreation(quotaAdapter(provider),scope(owner),fields);
}
