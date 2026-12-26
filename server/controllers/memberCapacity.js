import {Committee,User} from '../models/index.js';
import {capacity} from '../resourceQuota/capacity.js';

export async function memberCapacity(c,provider,session){
    if(!provider)return null;
    const maximum=await provider.resolve({resource:'member',owner:c.admin,committee:c._id},session);
    const used=await User.countDocuments({role:'Member',committee:c._id}).session(session??null);
    return capacity(used,maximum);
}

// Serialize additions, acceptances and electorate changes on the same committee.
export async function reserveMember(c,provider,session){
    const admin=await User.findOneAndUpdate({_id:c.admin,role:'Admin',active:true},
        {$inc:{committeeQuotaRevision:1}},{session,timestamps:false});
    if(!admin)throw Object.assign(Error('Inactive owner'),{capacityDenied:true});
    const locked=await Committee.findOneAndUpdate({_id:c._id,admin:c.admin},
        {$inc:{financeRevision:1,electorateVersion:1}},{session,new:true});
    if(!locked || !(await memberCapacity(locked,provider,session))?.remaining)
        throw Object.assign(Error('Member capacity unavailable or exhausted'),{capacityDenied:true});
}
