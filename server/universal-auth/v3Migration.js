import {globalId,signupId,migrationAudit,mobileKey} from './identity.js';

// No account copying, merging, role assignment or credential conversion.
// Only a signed-in owner who has just proved their password may claim a name.
export async function migrationPreview(User,session){
    const rows=await User.find({},'_id username globalId mobile mobileVerifiedAt verifiedMobile email role committee +accountRef')
        .session(session).lean();
    const numbers=new Map();
    for(const r of rows){
        if(r.accountRef)continue;
        const phone=mobileKey(r.mobile);
        if(phone)numbers.set(phone,1+(numbers.get(phone)||0));
    }
    return {...migrationAudit(rows),ambiguousContacts:[...numbers.values()].filter(n=>n>1).length,
        invalidGlobalIds:rows.filter(r=>r.globalId&&globalId(r.globalId)!==r.globalId).length};
}

export async function claimIdentity(User,session,account,requested,prior){
    const name=signupId(requested);
    if(!name||!prior)return 'conflict';
    const current=await User.findOne({_id:account,active:true,accountRef:{$exists:false},password:prior},'globalId').session(session);
    if(!current)return 'conflict';
    if(current.globalId)return current.globalId===name?'unchanged':'conflict';
    if(await User.exists({_id:{$ne:account},$or:[{username:name},{globalId:name},{email:name}]}).session(session))return 'conflict';
    const result=await User.updateOne({_id:account,globalId:{$exists:false},password:prior},
        {$set:{globalId:name,requirePin:true},$inc:{identityVersion:1}},
        {session,runValidators:true,overwriteImmutable:true});
    return result.modifiedCount===1?'claimed':'conflict';
}
