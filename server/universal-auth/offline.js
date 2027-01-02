import {randomUUID} from 'node:crypto';
import {policy,usable} from './core.js';

// Online enrollment and grant delivery are time bounded. A trusted device can
// retain the authenticated read-only snapshot until authority changes.
export const snapshotPolicy='snapshot-until-revalidation-v2';
export const attemptLimit=Math.min(5,policy.attempts);

// Only server-authenticated context and an independently verified hardware
// binding enter this function. Never spread an HTTP body into the grant.
export function offlineWindow(session,auth,reviewUntil,now){
    const end=Math.min(+session.expiresAt,+session.absoluteUntil,
        +session.activeUntil,reviewUntil);
    if(!Number.isSafeInteger(now)||!Number.isSafeInteger(end)||end<=now||
        !session.pinSet||session.enroll||!usable(session,auth,now)||
        !Number.isInteger(session.failures)||session.failures<0||session.failures>=attemptLimit)
        return null;
    return {issuedAt:now,expiresAt:end,attempts:attemptLimit-session.failures};
}

export function grantHandler({authority,clock=Date.now,reviewUntil,challenge=false,revalidate}){
    return async function grant(req,res){
        res.set('Cache-Control','private, no-store');
        const deny=()=>res.status(403).json({message:'Online authorization required'});
        const {session,user,auth}=req;
        const scope={
            account:String(req.accountId||user._id),member:String(user._id),
            role:user.role,committee:String(user.selectedCommittee?._id||user.selectedCommittee),
            session:session.sessionId,device:session.deviceId,generation:session.generation??0
        };
        const now=clock();
        if(!authority||!scope.device||!user.selectedCommittee||scope.account!==auth.id||
            scope.session!==auth.sid||scope.role!==auth.role||!['Admin','Member'].includes(scope.role)||
            !offlineWindow(session,auth,reviewUntil,now))return deny();
        // Authority must consume a fresh enrollment/renewal challenge, verify
        // attestation and possession, and recheck live revocation before sealing.
        if(challenge){
            const result=await authority.challenge(scope,offlineWindow(session,auth,reviewUntil,now).expiresAt);
            return result?res.json(result):deny();
        }
        const binding=await authority.verifyAndConsume(scope,req.body);
        const window=offlineWindow(session,auth,reviewUntil,clock());
        if(!binding||!window||(revalidate&&!await revalidate(scope)))return deny();
        const envelope=await authority.sealIfCurrent(binding,{
            ...scope,...window,snapshotPolicy,id:randomUUID(),permission:'offline-read-only'
        });
        if(!envelope||clock()>=window.expiresAt)return deny();
        return res.json({envelope});
    };
}
