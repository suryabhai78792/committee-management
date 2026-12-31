import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomBytes} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {Session} from '../models/index.js';
import {verifySessionToken} from '../middleware/auth.js';
import {androidAuthority,enrollmentScope} from '../universal-auth/androidEnrollment.js';

// Real session database and signatures. Synthetic attestation verdict only.
export async function enrollmentFixture(origin,actor,committee){
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
    const {session,payload}=await verifySessionToken(actor.token);
    const scope={account:payload.id,member:payload.id,role:payload.role,committee:String(committee),
        session:session.sessionId,device:session.deviceId,generation:session.generation};
    const pair=()=>generateKeyPairSync('ec',{namedCurve:'prime256v1'});
    const signer=pair(),device=pair(),other=pair();
    let now=Date.now(),accepted=true,initial;
    const until=now+600000;
    const trust={grantKey:signer.privateKey,appSigningDigest:randomBytes(32).toString('base64url'),
        verifyAndroidChain(chain,challenge){
            if(!accepted||challenge.toString('base64url')!==initial)return null;
            return {packageName:'com.committee.management.review',appSigningDigest:this.appSigningDigest,
                verifiedBoot:true,deviceLocked:true,revocationChecked:true,hardwareLimitedUse:true,
                level:'TrustedEnvironment',validUntil:until,spki:device.publicKey.export({type:'spki',format:'der'})};
        }};
    assert.equal(androidAuthority({Session}),null);
    const authority=androidAuthority({Session,trust,clock:()=>now});
    const issue=async()=>await authority.challenge(scope,until);
    const body=(ticket,key=device)=>({nonce:ticket.nonce,chain:['A'.repeat(64),'B'.repeat(64)],
        signature:sign('sha256',Buffer.from('committee.android.enrollment.v1:'+ticket.nonce),key.privateKey).toString('base64url')});
    const consume=(ticket,key)=>authority.verifyAndConsume(scope,body(ticket,key));
    const seal=(binding,id)=>authority.sealIfCurrent(binding,{...scope,issuedAt:now,expiresAt:until,
        attempts:3,id,permission:'offline-read-only'});
    const expired=await issue();
    now+=121000;
    assert.equal(await consume(expired),null);
    const bad=await issue();
    initial=bad.nonce;
    assert.equal(await consume(bad,other),null);
    accepted=false;
    const denied=await issue();
    initial=denied.nonce;
    assert.equal(await consume(denied),null);
    accepted=true;
    const ticket=await issue();
    initial=ticket.nonce;
    for(const field of ['device','account','member','role','committee','session']){
        assert.equal(await authority.verifyAndConsume({...scope,[field]:'000000000000000000000001'},body(ticket)),null);
    }
    const claims=(await Promise.all([consume(ticket),consume(ticket)])).filter(Boolean);
    assert.equal(claims.length,1);
    const envelope=await seal(claims[0],'first');
    const decoded=jwt.verify(envelope,signer.publicKey,{algorithms:['ES256'],issuer:'committee-offline-v1',
        audience:'com.committee.management.review',clockTimestamp:Math.floor(now/1000)});
    assert.equal(decoded.sub,enrollmentScope(scope));
    assert.equal(decoded.permission,'offline-read-only');
    assert.equal(await seal(claims[0],'repeat'),null);
    const renewal=await consume(await issue());
    assert.ok(await seal(renewal,'renewed'));
    const stale=await consume(await issue());
    await Session.updateOne({_id:session._id},{$set:{'androidBinding.revoked':true}});
    assert.equal(await seal(stale,'stale'),null);
    assert.equal(await consume(await issue()),null);
    console.log('PASS isolated signed enrollment, binding, replay, expiry, renewal, revocation. Synthetic attestation only');
}
