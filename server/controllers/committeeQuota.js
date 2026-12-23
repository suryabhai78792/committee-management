import {Committee,User} from '../models/index.js';
import {capacity} from '../resourceQuota/capacity.js';
import {enforceCreation} from '../resourceQuota/enforce.js';

// Real committees only. Future demo data lives outside this collection.
const ceiling=5;
const adapter={
    transaction:work=>Committee.db.transaction(work,{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}}),
    async lock({owner},session){
        const result=await User.updateOne({_id:owner,role:'Admin',active:true},
            {$inc:{committeeQuotaRevision:1}},{session,timestamps:false});
        return result.modifiedCount===1;
    },
    limit:()=>ceiling,
    count:({owner},session)=>Committee.countDocuments({admin:owner}).session(session),
    async insert({owner},fields,session){
        const [created]=await Committee.create([{...fields,admin:owner}],{session});
        return created;
    }
};
export const realCapacity=used=>capacity(used,ceiling);
export const createRealCommittee=(owner,fields)=>enforceCreation(adapter,{resource:'committee',owner},fields);
