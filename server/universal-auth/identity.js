export function globalId(value){
    if(typeof value!=='string')return;
    const name=value.trim().toLowerCase().replace(/@spiriti\.com$/,'');
    if(/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name))return name+'@spiriti.com';
}
export function mobileKey(value){
    if(typeof value!=='string')return;
    const digits=value.trim().replace(/[ ()-]/g,'');
    if(/^\+?[0-9]{10,15}$/.test(digits))return digits.replace(/^\+/,'');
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
