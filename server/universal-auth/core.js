import {randomBytes,createHash} from 'node:crypto';

export const policy=Object.freeze({access:900,idle:90*86400000,absolute:365*86400000,
    reset:900000,verification:86400000,attempts:3});
export const digest=s=>createHash('sha256').update(s).digest('hex');
export const secret=()=>randomBytes(32).toString('base64url');
export const passwordOK=(s,repeat)=>typeof s==='string'&&s===repeat&&s.trim().length>=10&&Buffer.byteLength(s)<=72;
export function pinOK(s,repeat){
    return typeof s==='string'&&s===repeat&&/^\d{6}$/.test(s)&&
        !/^(\d{1,3})\1+$/.test(s)&&!['112233','123123','121212','654321','123321','258025','147258','159357'].includes(s)
        &&!['012345678901234','987654321098765'].some(seq=>seq.includes(s));
}
export function usable(session,payload,now=Date.now()){
    return !session.revokedAt && !session.locked && (session.generation??0)===(payload.g??0) &&
        (!session.pinSet || +session.activeUntil>now) &&
        (!session.absoluteUntil||+session.absoluteUntil>now);
}
export function authService({accounts,transaction,passwords,tokens,sessions,delivery,roles,approval,audit}){
    async function revoke(account,tx,event){
        const ids=await sessions.revoke(account,tx);
        await audit(event,account,tx);
        return ids;
    }
    async function changePassword(account,current,next,repeat){
        if(!passwordOK(next,repeat)||next===current)return null;
        const prior=await accounts.password(account);
        if(!prior||!await passwords.compare(current,prior))return null;
        const hash=await passwords.hash(next);
        return transaction(async tx=>{
            if(!await accounts.replace(account,prior,hash,tx))throw Error('Account changed');
            return revoke(account,tx,'password.changed');
        });
    }
    return {changePassword,revoke,roles,approval,tokens,delivery};
}
export const templates={
    verify:'Verify your email',old:'Confirm your current email',next:'Verify your new email',
    signup:'Verify your new account',
    invite:'Activate your account',reset:'Reset your password',security:'Account security notice'
};
export function emailAdapter({origin,send}){
    const url=new URL(origin);
    if(url.protocol!=='https:'||url.origin!==origin||typeof send!=='function')throw Error('Invalid mail configuration');
    return Object.freeze({realm:'real',async deliver({to,purpose,token}){
        if(!templates[purpose])throw Error('Unknown purpose');
        await send({to,subject:templates[purpose],text:token?
            origin+'/#auth='+purpose+'.'+token:'Your account security settings changed. Review your sessions.'});
    }});
}
