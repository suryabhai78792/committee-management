// Disposable API process for verifyAtomic.mjs. No environment database or service configuration.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import mongoose from 'mongoose';
import express from 'express';
import routes from '../routes/index.js';

assert.ok(process.send);
const [{uri,rs,password,committee,body,interrupt}]=await once(process,'message');
assert.match(uri,/^mongodb:\/\/127\.0\.0\.1:\d+\/fixture$/);
assert.match(rs,/^test[a-f0-9]{32}$/);
process.env.JWT_SECRET=randomUUID();
process.env.JWT_EXPIRES_IN='30m';
await mongoose.connect(uri,{replicaSet:rs,serverSelectionTimeoutMS:5000});
const app=express();
app.use(express.json());
app.use('/api/deposits',(req,res,next)=>{
    if(interrupt){
        const send=res.json.bind(res);
        res.json=result=>{
            if(res.statusCode===200 && result.receipt?.id)process.exit(73);
            return send(result);
        };
    }
    next();
});
app.use('/api',routes);
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
try{
    async function post(path,data,headers={}){
        const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
            method:'POST',headers:{'content-type':'application/json',...headers},
            body:JSON.stringify(data),signal:AbortSignal.timeout(12000)
        });
        assert.equal(response.status,200,path+' HTTP '+response.status);
        return response.json();
    }
    const login=await post('auth/login',{username:'admin',role:'Admin',password});
    const result=await post('deposits',body,{authorization:'Bearer '+login.token,'X-Committee-Id':committee});
    process.send(result.receipt.id);
}finally{
    server.close();
    await mongoose.disconnect();
    process.disconnect();
}
