import {createHash,createPublicKey,randomBytes,verify} from 'node:crypto';
import jwt from 'jsonwebtoken';

const hash=value=>createHash('sha256').update(value).digest('base64url');
const domain='committee.android.enrollment.v1:';
const seconds=120;
const app='com.committee.management.review';
const keyPattern=/^[A-Za-z0-9_-]{43}$/;

export function enrollmentScope(scope){
    return hash(JSON.stringify([scope.account,scope.member,scope.role,scope.committee,
        scope.session,scope.device,scope.generation]));
}

// The verifier must be installed by the server, never chosen by the client.
// It must independently verify the Android chain, root, revocation, challenge,
// boot state, app identity and the hardware key policy before returning claims.
export function androidAuthority({Session,trust,clock=Date.now}){
    if(!trust || typeof trust.verifyAndroidChain!=='function' ||
        !keyPattern.test(trust.appSigningDigest)||trust.grantKey?.type!=='private'||
        trust.grantKey.asymmetricKeyDetails?.namedCurve!=='prime256v1')return null;
    function active(scope,now){
        return {sessionId:scope.session,user:scope.account,deviceId:scope.device,
            generation:scope.generation,revokedAt:null,locked:{$ne:true},pinSet:true,
            enroll:{$ne:true},expiresAt:{$gt:new Date(now)},absoluteUntil:{$gt:new Date(now)},
            activeUntil:{$gt:new Date(now)},failures:0};
    }
    return {
        async challenge(scope,deadline){
            const now=clock(),expires=Math.min(now+seconds*1000,deadline);
            if(!Number.isSafeInteger(expires)||expires<=now)return null;
            const nonce=randomBytes(32).toString('base64url');
            const context=enrollmentScope(scope);
            const result=await Session.updateOne(active(scope,now),{$set:{
                androidChallenge:{context,digest:hash(nonce),expires}
            }});
            return result.matchedCount===1?{nonce,expires}:null;
        },
        async verifyAndConsume(scope,body){
            const now=clock(),context=enrollmentScope(scope);
            const {nonce,chain,signature}=body||{};
            if(typeof nonce!=='string'||!keyPattern.test(nonce)||typeof signature!=='string'||
                !/^[\w-]{90,100}$/.test(signature)||!Array.isArray(chain)||!chain.length||chain.length>8||
                !chain.every(c=>typeof c==='string'&&/^[\w+/=]{64,8192}$/.test(c)))return null;
            const digest=hash(nonce);
            // Claim the one-shot challenge before expensive verification, including
            // failed attempts. Duplicate requests and other contexts cannot claim it.
            const row=await Session.findOneAndUpdate({...active(scope,now),
                'androidChallenge.context':context,'androidChallenge.digest':digest,
                'androidChallenge.expires':{$gt:now},'androidChallenge.used':{$ne:true}},
                {$set:{'androidChallenge.used':true}},{new:true}).select('+androidChallenge +androidBinding').lean();
            if(!row)return null;
            try{
                // Android binds the certificate to the enrollment challenge once.
                // Renewal proves possession over the fresh nonce below.
                const attestationNonce=row.androidBinding?.attestationNonce||nonce;
                const proof=await trust.verifyAndroidChain(chain,Buffer.from(attestationNonce,'base64url'));
                if(!proof||proof.packageName!==app||proof.appSigningDigest!==trust.appSigningDigest||
                    proof.verifiedBoot!==true||proof.deviceLocked!==true||proof.revocationChecked!==true||
                    proof.hardwareLimitedUse!==true||!['StrongBox','TrustedEnvironment'].includes(proof.level)||
                    !Number.isSafeInteger(proof.validUntil)||proof.validUntil<=clock())return null;
                const key=createPublicKey({key:proof.spki,format:'der',type:'spki'});
                const fingerprint=hash(key.export({format:'der',type:'spki'}));
                if(key.asymmetricKeyType!=='ec'||key.asymmetricKeyDetails.namedCurve!=='prime256v1'||
                    !verify('sha256',Buffer.from(domain+nonce),key,Buffer.from(signature,'base64url')))return null;
                if(row.androidBinding && (row.androidBinding.fingerprint!==fingerprint||
                    row.androidBinding.revoked||row.androidBinding.until<=clock()))return null;
                return {context,digest,fingerprint,attestationNonce,until:proof.validUntil,expires:row.androidChallenge.expires};
            }catch{return null}
        },
        async sealIfCurrent(binding,claims){
            const now=clock(),until=Math.min(binding.until,claims.expiresAt);
            if(binding.context!==enrollmentScope(claims)||now>=binding.expires||until<=now||
                claims.permission!=='offline-read-only')return null;
            const filter={...active(claims,now),'androidChallenge.context':binding.context,
                'androidChallenge.digest':binding.digest,'androidChallenge.used':true,
                'androidChallenge.expires':{$gt:now},
                $or:[{androidBinding:{$exists:false}},{'androidBinding.fingerprint':binding.fingerprint,
                    'androidBinding.revoked':{$ne:true},'androidBinding.until':{$gt:now}}]};
            const result=await Session.updateOne(filter,{$unset:{androidChallenge:1},$set:{
                androidBinding:{fingerprint:binding.fingerprint,attestationNonce:binding.attestationNonce,
                    until:binding.until,grant:claims.id}
            }});
            if(result.matchedCount!==1||clock()>=until)return null;
            // Distinct asymmetric signing key and audience. Never a web bearer.
            return jwt.sign({sub:binding.context,cnf:binding.fingerprint,jti:claims.id,
                permission:claims.permission,attempts:claims.attempts,
                snapshotPolicy:claims.snapshotPolicy,
                iat:Math.floor(claims.issuedAt/1000),exp:Math.floor(until/1000)},
                trust.grantKey,{algorithm:'ES256',audience:app,issuer:'committee-offline-v1'});
        }
    };
}
