// A second API process on the disposable replica, with independent authentication.
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import mongoose from 'mongoose';
import express from 'express';
import routes from '../routes/index.js';

assert.ok(process.send);
const [{uri,rs,password}]=await once(process,'message');
assert.match(uri,/^mongodb:\/\/127\.0\.0\.1:\d+\/fixture$/);
assert.match(rs,/^test[a-f0-9]{32}$/);
process.env.JWT_SECRET=randomUUID();
process.env.JWT_EXPIRES_IN='30m';
await mongoose.connect(uri,{replicaSet:rs,serverSelectionTimeoutMS:5000});
const app=express();
app.use(express.json());
app.use('/api',routes);
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
const post=(path,data,headers={})=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    method:'POST',headers:{'content-type':'application/json',...headers},
    body:JSON.stringify(data),signal:AbortSignal.timeout(15000)
});
try{
    const login=await post('auth/login',{username:'admin',role:'Admin',password});
    assert.equal(login.status,200);
    const initial=await login.json();
    assert.equal(initial.enroll,true);
    const pin=await post('auth/pin',{
        password,pin:'493681',confirm:'493681'
    },{authorization:'Bearer '+initial.token});
    assert.equal(pin.status,200);
    const {token,user}=await pin.json();
    const {testingQuota}=await import('./testingQuota.js');
    app.locals.committeeLimitProvider=testingQuota({enabled:true,admins:[user.id],connection:mongoose.connection,replica:rs});
    const start=once(process,'message');
    process.send('ready');
    await start;
    const replies=await Promise.all([1,2,3].map(i=>post('committees',{name:'Worker '+i,duration:1,startDate:'2099-02-25'},{authorization:'Bearer '+token})));
    process.send(replies.map(r=>r.status));
}finally{
    server.close();
    await mongoose.disconnect();
    process.disconnect();
}
