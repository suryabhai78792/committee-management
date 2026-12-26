import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {makeRequest,validateReply} from '../entitlement/contract.js';
import {entitlementProvider} from '../entitlement/provider.js';
import {authenticatedTransport} from '../entitlement/transport.js';
import {purchasedLimit} from '../resourceQuota/capacity.js';
import {enforceCreation} from '../resourceQuota/enforce.js';

const binding={productId:'P01',deploymentId:'synthetic',clientId:'clientA',resourceType:'committee',ownerId:'adminA'};
const scope={resource:'committee',owner:'adminA'};
const iso=offset=>new Date(Date.now()+offset).toISOString();
const grant=req=>({...req,status:'VERIFIED',issuedAt:iso(0),validFrom:iso(-60000),validUntil:iso(60000),
    revision:2,purchasedLimit:3,entitlementId:'fixture'});
const req=makeRequest(binding,scope);
for(const [field,bad] of Object.entries({
    purchasedLimit:[null,'3',false,-1,1.25,Number.MAX_SAFE_INTEGER+1,undefined],
    revision:[null,-1,0.1,'2',Number.MAX_SAFE_INTEGER+1],issuedAt:['bad',iso(-40000),iso(60000)],
    validFrom:['2026-02-30T00:00:00.000Z',iso(60000)],validUntil:[iso(-1),'2026-12-23'],
    schemaVersion:[2,'1'],requestId:['wrong'],productId:['P02'],deploymentId:['other'],
    clientId:['clientB'],resourceType:['member'],ownerId:['adminB'],entitlementId:['','x'.repeat(97)],
    status:['ACTIVE','DENIED'],unexpected:[true]
}))test('strict signed response contract rejects invalid '+field,()=>{
    for(const value of bad)assert.equal(validateReply(req,{...grant(req),[field]:value},Date.now()).status,'INVALID');
});

test('immutable owner, deployment and resource binding, no browser overrides',()=>{
    assert.notEqual(makeRequest(binding,scope).requestId,req.requestId);
    for(const patch of [{owner:'adminB'},{resource:'member'},{clientId:'clientB'},{purchasedLimit:5}])
        assert.equal(makeRequest(binding,{...scope,...patch}),null);
    for(const patch of [{deploymentId:''},{ownerId:'a b'},{productId:'a'.repeat(97)},{extra:true}])
        assert.equal(makeRequest({...binding,...patch},scope),null);
});

test('reject missing, shared or invalid credentials and non-local cleartext',()=>{
    const config={origin:'https://example.invalid',requestKey:randomBytes(32),responseKey:randomBytes(32)};
    for(const patch of [{requestKey:null},{responseKey:config.requestKey},{requestKey:'publication'},
        {origin:'http://127.0.0.1:3000'},{origin:'http://example.invalid',localTest:true},
        {origin:'https://user:secret@example.invalid'},{timeoutMs:0},{timeoutMs:5001}]){
        assert.throws(()=>authenticatedTransport({...config,...patch}),/Invalid entitlement/);
    }
});

test('retryable callback never invokes remote lookup and creation route stays disconnected',async()=>{
    let calls=0;
    const provider=entitlementProvider(binding,()=>{calls++});
    const adapter={transaction:work=>work({}),lock:()=>true,limit:purchasedLimit(5,provider)};
    await assert.rejects(enforceCreation(adapter,scope,{}),{code:'TRANSACTION'});
    assert.equal(calls,0);
    for(const name of ['routes/index.js','controllers/committeeQuota.js']){
        assert.doesNotMatch(readFileSync(new URL('../'+name,import.meta.url),'utf8'),/entitlement\/|quotaReview|quotaWorker/);
    }
});

test('no injected error detail is disclosed',async()=>{
    const p=entitlementProvider(binding,()=>{throw Error('private-material')});
    assert.deepEqual(await p.verify(scope),{status:'UNAVAILABLE',code:'TRANSPORT'});
    await assert.rejects(p.resolve(scope),e=>e.status==='UNAVAILABLE'&&!String(e).includes('private-material'));
});

test('a pending positive reply cannot overtake a signed denial',async()=>{
    let release;
    const delayed=new Promise(resolve=>{release=resolve});
    let first=true;
    const p=entitlementProvider(binding,async request=>{
        if(!first)return {row:{...request,status:'DENIED',issuedAt:iso(0)}};
        first=false;
        const row=grant(request);
        await delayed;
        return {row};
    });
    const prior=p.verify(scope);
    assert.equal((await p.verify(scope)).status,'DENIED');
    release();
    assert.deepEqual(await prior,{status:'INVALID',code:'SUPERSEDED'});
});

test('provider never uses ambient SCC credentials or exposes configuration',async t=>{
    const f=await fixture(t);
    const p=f.provider();
    const result=await p.verify(scope);
    assert.equal(result.status,'VERIFIED');
    assert.deepEqual(Object.keys(result).sort(),Object.keys(grant(req)).sort());
    assert.equal(JSON.stringify(p),'{}');
    for(const file of ['contract','provider','transport']){
        const source=readFileSync(new URL('../entitlement/'+file+'.js',import.meta.url),'utf8');
        assert.doesNotMatch(source,/SCC_|console\.|process\.env\.(?!NODE_TEST_CONTEXT)|publications|dotenv/);
    }
});

// Independent synthetic authority. Only the test runner owns these keys.
async function fixture(t){
    const requestKey=randomBytes(32),responseKey=randomBytes(32);
    const f={mode:'ok',patch:{},calls:0};
    const endpoint='/api/v1/entitlements/verify';
    const server=createServer(async (incoming,res)=>{
        const chunks=[];
        for await(const chunk of incoming)chunks.push(chunk);
        const body=Buffer.concat(chunks);
        const stamp=incoming.headers['x-entitlement-time'];
        const signature=createHmac('sha256',requestKey).update('POST\n'+endpoint+'\n'+stamp+'\n').update(body).digest('hex');
        if(incoming.method!=='POST'||incoming.url!==endpoint||incoming.headers.authorization||
            !/^\d+$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>30000||
            signature!==incoming.headers['x-entitlement-mac'])return res.writeHead(401).end();
        f.calls++;
        const request=JSON.parse(body);
        assert.deepEqual(Object.keys(request).sort(),Object.keys(req).sort());
        if(f.mode==='timeout')return;
        if(f.mode==='disconnect')return res.destroy();
        if(f.mode==='missing')return res.writeHead(503).end();
        const row=f.mode==='denied'?{...request,issuedAt:iso(0),status:'DENIED'}:{...grant(request),...f.patch};
        let raw=JSON.stringify(row);
        if(f.mode==='malformed')raw='{';
        if(f.mode==='duplicate')raw='{"purchasedLimit":0,'+raw.slice(1);
        if(f.mode==='oversize')raw='x'.repeat(17000);
        let mac=createHmac('sha256',responseKey).update('200\n'+endpoint+'\n'+signature+'\n').update(raw).digest('hex');
        if(f.mode==='replay')({mac,raw}=f.previous);
        else f.previous={mac,raw};
        if(f.mode==='tamper')raw=raw.replace('"purchasedLimit":3','"purchasedLimit":4');
        res.setHeader('content-type','application/json');
        if(f.mode!=='unsigned')res.setHeader('x-entitlement-mac',mac);
        if(f.mode==='oversize')res.write(raw.slice(0,8000));
        res.end(f.mode==='oversize'?raw.slice(8000):raw);
    });
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    t.after(()=>{server.closeAllConnections();server.close()});
    const config={origin:'http://127.0.0.1:'+server.address().port,requestKey,responseKey,localTest:true};
    f.provider=(patch={},identity=binding)=>entitlementProvider(identity,authenticatedTransport({...config,...patch}));
    return f;
}

test('HTTP verified zero, positive and above ceiling, revision rollback and conflicting revision',async t=>{
    const f=await fixture(t),p=f.provider();
    for(const [revision,purchased] of [[1,0],[2,3],[3,8]]){
        f.patch={revision,purchasedLimit:purchased};
        assert.equal(await p.resolve(scope),purchased);
        assert.equal(await purchasedLimit(5,p)(scope),Math.min(purchased,5));
    }
    for(const revision of [2,3]){
        f.patch={revision,purchasedLimit:1};
        assert.equal((await p.verify(scope)).code,'REVISION');
    }
});
test('HTTP Member quota is local to one committee, no product or owner substitution',async t=>{
    const f=await fixture(t);
    const p=f.provider({},{...binding,resourceType:'member',ownerId:'committeeA'});
    const local={resource:'member',owner:'committeeA'};
    assert.equal(await p.resolve(local),3);
    assert.equal((await p.verify({...local,owner:'committeeB'})).status,'INVALID');
    assert.equal(f.calls,1);
    for(const patch of [{ownerId:'committeeB'},{productId:'P02'},{clientId:'clientB'},{requestId:'other'},{issuedAt:iso(-45000)}]){
        f.patch=patch;
        assert.equal((await p.verify(local)).status,'INVALID');
    }
});
test('HTTP authentication, replay, tampering, malformed body and chunked size bound',async t=>{
    const f=await fixture(t),p=f.provider();
    assert.equal(await p.resolve(scope),3);
    for(const mode of ['replay','unsigned','tamper','malformed','duplicate','oversize']){
        f.mode=mode;
        assert.equal((await p.verify(scope)).status,'INVALID',mode);
    }
    f.mode='ok';
    for(const key of ['requestKey','responseKey']){
        assert.equal((await f.provider({[key]:randomBytes(32)}).verify(scope)).status,'INVALID');
    }
});
test('HTTP signed denial, missing service, network interruption and absolute timeout never grant',async t=>{
    const f=await fixture(t),p=f.provider();
    for(const mode of ['denied','missing','disconnect','timeout']){
        f.mode=mode;
        const current=mode==='timeout'?f.provider({timeoutMs:80}):p;
        const status=mode==='denied'?'DENIED':'UNAVAILABLE';
        const result=await current.verify(scope);
        assert.equal(result.status,status);
        assert.ok(!Object.hasOwn(result,'purchasedLimit'));
        await assert.rejects(purchasedLimit(5,current)(scope),{status});
    }
});
