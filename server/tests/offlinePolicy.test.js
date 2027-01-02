import test from 'node:test';
import assert from 'node:assert/strict';
import {offlineWindow,grantHandler,attemptLimit} from '../universal-auth/offline.js';

const now=1700000000000,day=86400000,end=now+day*3;
const session={deviceId:'device',sessionId:'session',generation:2,pinSet:true,failures:0,
    expiresAt:end,activeUntil:end,absoluteUntil:end};
const auth={id:'account',sid:'session',g:2,role:'Member'};
const user={_id:'local',selectedCommittee:'committee',role:'Member'};
const request={accountId:'account',session,user,auth,body:{attempts:50,expiresAt:end,role:'Admin'}};

test('server time caps grants and renewal, including each stricter deadline',()=>{
    assert.equal(attemptLimit,3);
    assert.equal(offlineWindow(session,auth,end,now).expiresAt,end);
    assert.equal(offlineWindow(session,auth,end,now+100).expiresAt,end);
    assert.equal(offlineWindow(session,auth,now+33,now).expiresAt,now+33);
    for(const field of ['absoluteUntil','expiresAt','activeUntil'])
        assert.equal(offlineWindow({...session,[field]:now+1},auth,end,now).expiresAt,now+1);
    for(const expiry of [now,now-1,NaN,undefined])assert.equal(offlineWindow(session,auth,expiry,now),null);
});
test('locked, revoked, stale, exhausted or unenrolled sessions cannot renew',()=>{
    for(const change of [{locked:true},{revokedAt:now},{generation:3},{failures:3},{failures:5},{pinSet:false},{enroll:true}])
        assert.equal(offlineWindow({...session,...change},auth,end,now),null);
    assert.equal(offlineWindow({...session,failures:2},auth,end,now).attempts,1);
});
test('no binding means no grant, even with a matching authenticated session',async()=>{
    const res={set(){},status(code){this.code=code;return this},json(v){return v}};
    const run=(authority,input=request)=>grantHandler({authority,clock:()=>now,reviewUntil:end})(input,res);
    for(const authority of [undefined,{verifyAndConsume:()=>null}]){
        assert.equal((await run(authority)).envelope,undefined);
        assert.equal(res.code,403);
    }
    let used=false;
    const authority={
        verifyAndConsume(scope){
            if(used||scope.device!=='device')return null;
            used=true;
            return true;
        },
        sealIfCurrent(_,claims){
            assert.equal(claims.account,'account');
            assert.equal(claims.member,'local');
            assert.equal(claims.role,'Member');
            assert.equal(claims.committee,'committee');
            assert.equal(claims.permission,'offline-read-only');
            assert.equal(claims.attempts,3);
            assert.equal(claims.expiresAt,end);
            assert.equal(claims.snapshotPolicy,'snapshot-until-revalidation-v2');
            return 'fixture';
        }
    };
    assert.equal((await run(authority,{...request,session:{...session,deviceId:'other'}})).envelope,undefined);
    assert.equal((await run(authority)).envelope,'fixture');
    assert.equal((await run(authority)).envelope,undefined);
});
