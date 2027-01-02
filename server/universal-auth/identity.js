export function globalId(value){
    if(typeof value!=='string')return;
    const normalized=value.trim().toLowerCase();
    if(/^[a-z0-9][a-z0-9._-]{0,63}@spriti\.com$/.test(normalized))return normalized;
    const name=value.trim().toLowerCase().replace(/@spiriti\.com$/,'');
    if(/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name))return name+'@spiriti.com';
}
export function signupId(value){
    if(typeof value!=='string')return;
    const local=value.trim().toLowerCase().replace(/@spriti\.com$/,'');
    if(!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(local)||
        /^(admin|root|support|security|postmaster|system|spriti|help|abuse)$/.test(local))return;
    return local+'@spriti.com';
}
export function mobileKey(value){
    if(typeof value!=='string')return;
    const digits=value.trim().replace(/[ ()-]/g,'');
    if(/^\+?[0-9]{10,15}$/.test(digits))return digits.replace(/^\+/,'');
}
// Read-only preflight. No inferred username assignments or profile merges.
export function migrationAudit(accounts){
    const roots=new Map(),claims=new Set(),links=new Set(),phones=new Set();
    const result={accounts:0,claimsRequired:0,aliasConflicts:0,duplicateVerified:0,
        missingAccounts:0,duplicateMemberships:0,invalidMobileProof:0};
    for(const a of accounts){
        if(a.accountRef)continue;
        roots.set(String(a._id),a);
        result.accounts++;
        if(!a.globalId||globalId(a.globalId)!==a.globalId)result.claimsRequired++;
        if(a.mobileVerifiedAt||a.verifiedMobile){
            if(!a.mobileVerifiedAt||!a.verifiedMobile||mobileKey(a.mobile)!==a.verifiedMobile)result.invalidMobileProof++;
            if(a.verifiedMobile&&phones.has(a.verifiedMobile))result.duplicateVerified++;
            phones.add(a.verifiedMobile);
        }
        for(const key of new Set([a.username,a.email,a.globalId].filter(Boolean).map(s=>s.trim().toLowerCase()))){
            if(claims.has(key))result.aliasConflicts++;
            claims.add(key);
        }
    }
    for(const a of accounts){
        if(a.accountRef&&!roots.has(String(a.accountRef)))result.missingAccounts++;
        if(!a.committee||a.role!=='Member')continue;
        const pair=String(a.accountRef||a._id)+'/'+a.committee;
        if(links.has(pair))result.duplicateMemberships++;
        links.add(pair);
    }
    return result;
}
export function reconcile(accounts){
    const ids=new Map(),phones=new Map(),conflicts=new Set(),missing=[];
    for(const account of accounts){
        if(account.accountRef)continue;
        const id=globalId(account.globalId||account.username);
        if(!id)missing.push(account._id);
        else if(ids.has(id))conflicts.add(id);
        else ids.set(id,account._id);
        const phone=mobileKey(account.mobile);
        if(phone)phones.set(phone,(phones.get(phone)||0)+1);
    }
    for(const a of accounts)for(const alias of [a.email,a.username]){
        const normalized=alias?.toLowerCase().trim();
        if(ids.has(normalized)&&String(ids.get(normalized))!==String(a._id))conflicts.add(normalized);
    }
    return {eligible:ids.size-conflicts.size,missing:missing.length,conflicts:conflicts.size,
        sharedNumbers:[...phones.values()].filter(n=>n>1).length};
}
