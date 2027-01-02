import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import { reviewConfig } from '../reviewGateway.js';
import { User, Session, Committee } from '../models/index.js';

const random = () => randomBytes(32).toString('hex');
const origin = 'https://review.invalid';
const config = {REVIEW_MODE:'1',CLIENT_URL:origin,JWT_SECRET:random(),REVIEW_KEY:random(),
  REVIEW_UNTIL:new Date(Date.now()+60000).toISOString(),
  MONGODB_URI:['mongodb+srv://',random(),'@test.mongodb.net/committee_preview'].join(''),
  SCC_ORIGIN:'',SCC_P01_KEY:'',DOTENV_CONFIG_PATH:'__unused__'};
test('configuration fails closed',()=>{
  for (const patch of [{REVIEW_KEY:''},{CLIENT_URL:'http://example.org'},{REVIEW_UNTIL:'2000-01-01'},
    {MONGODB_URI:config.MONGODB_URI.replace('committee_preview','other')},{SCC_ORIGIN:origin}])
    assert.throws(()=>reviewConfig({...config,...patch}));
});

test('isolated review listener',async t=>{
  Object.assign(process.env,config);
  const {listener,io} = await import('../server.js');
  listener.listen(0,'127.0.0.1');
  await once(listener,'listening');
  t.after(()=>{listener.closeAllConnections();listener.close();io.close()});
  const base='http://127.0.0.1:'+listener.address().port;
  const get=(path,headers={},options={})=>fetch(base+path,{headers,redirect:'manual',...options});
  const post=key=>get('/review-access',{origin},{method:'POST',body:new URLSearchParams({key})});
  const poll='/socket.io/?EIO=4&transport=polling';
  await t.test('public health only, login and transports gated',async()=>{
    assert.deepEqual(await (await get('/api/health')).json(),{status:'ok'});
    for(const path of ['/api/members','/home','/assets/main.js',poll])
      assert.equal((await get(path)).status,403);
    assert.equal((await get('/api/auth/login',{},{method:'POST'})).status,403);
    assert.equal((await post(random())).status,403);
  });
  const response=await post(config.REVIEW_KEY);
  assert.equal(response.status,303);
  const set=response.headers.get('set-cookie');
  for(const flag of ['Secure','HttpOnly','SameSite=Strict','Expires=']) assert.ok(set.includes(flag));
  const cookie=set.split(';')[0];
  await t.test('per-client tickets survive navigation and revoke independently',async()=>{
    const another=(await post(config.REVIEW_KEY)).headers.get('set-cookie').split(';')[0];
    assert.ok(another!==cookie);
    const revoke=()=>get('/review-revoke',{cookie:another,origin},{method:'POST'});
    assert.equal((await revoke()).status,204);
    assert.equal((await revoke()).status,403);
    assert.equal((await get('/api/members',{cookie:another})).status,403);
    assert.notEqual((await get('/api/members',{cookie})).status,403);
  });
  await t.test('origin, SPA and Socket.IO',async()=>{
    assert.equal((await get('/home',{cookie,origin:'https://wrong.invalid'})).status,403);
    if(process.env.R24_DIST==='1'){
      const html=await (await get('/home',{cookie})).text();
      const asset=html.match(/src="(\/assets\/[^"]+)"/)[1];
      assert.equal((await get(asset,{cookie})).status,200);
      assert.equal((await get(asset)).status,403);
    }
    assert.equal((await get('/api/unknown',{cookie})).status,404);
    assert.equal((await get(poll,{cookie,origin})).status,200);
  });
  const id=random().slice(0,24), group=random().slice(0,24), foreign=random().slice(0,24);
  let role='Member', revoked=false, pinSet=false;
  const headers=(committee=group,ttl=60)=>({cookie,origin,'X-Committee-Id':committee,
    authorization:'Bearer '+jwt.sign({id,sid:'test',role},config.JWT_SECRET,{expiresIn:ttl})});
  t.mock.method(Session,'findOne',q=>!revoked && q.user===id && q.sessionId==='test' &&
    q.revokedAt===null && q.expiresAt.$gt instanceof Date ?
      {pinSet,activeUntil:new Date(Date.now()+60000)} : null);
  t.mock.method(User,'findById',()=>({_id:id,role,active:true,committee:group}));
  t.mock.method(Committee,'findById',v=>v===group?{_id:group}:null);
  t.mock.method(Committee,'findOne',q=>q.admin===id && q._id===group?{_id:group}:null);
  await t.test('session and committee boundaries',async()=>{
    const status=async h=>(await get('/api/members',h)).status;
    assert.equal(await status({cookie}),401);
    assert.equal(await status(headers(group,-1)),401);
    assert.equal(await status(headers()),401);
    pinSet=true;
    assert.equal(await status(headers()),403);
    assert.equal(await status(headers(foreign)),403);
    const old=headers();
    role='Admin';
    assert.equal(await status(old),401);
    assert.equal(await status(headers(foreign)),403);
    t.mock.method(User,'find',q=>{
      assert.deepEqual(q,{role:'Member',committee:group});
      return {select(fields){
        assert.equal(fields,'+accountRef +sharedLogin');
        return {sort:()=>[]};
      }};
    });
    const valid=headers();
    assert.equal(await status(valid),200);
    assert.equal(await status({...valid,cookie:''}),403);
    assert.equal((await get('/api/committee',valid,{method:'PUT',body:'{}',headers:{...valid,'content-type':'application/json'}})).status,400);
    revoked=true;
    assert.equal(await status(valid),401);
  });
  await t.test('review cutoff denies existing tickets and new entry',async t=>{
    t.mock.method(Date,'now',()=>Date.parse(config.REVIEW_UNTIL)+1);
    assert.equal((await get('/home',{cookie})).status,403);
    assert.equal((await post(config.REVIEW_KEY)).status,403);
  });
});
