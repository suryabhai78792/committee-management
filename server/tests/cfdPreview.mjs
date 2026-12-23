// Local visual fixture only, no database or external services.
import express from 'express';
import {Server} from 'socket.io';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {run} from './CFD13.test.js';
const app=express(),dist=resolve(process.argv[3]);
const committee={_id:'1'.repeat(24),name:'Committee fixture'};
const member={id:'2'.repeat(24),name:'Member fixture',role:'Member'};
const admin={id:'3'.repeat(24),name:'Admin fixture',role:'Admin'};
const a={token:'admin-fixture',user:admin},b={token:'member-fixture',user:member};
app.use('/api',(req,res)=>{
    const user=req.headers.authorization?.endsWith(b.token)?member:admin;
    const data={'/auth/me':{user,sessionId:'fixture',expiresAt:Date.now()+3600000},'/committees':{committees:[committee]},
        '/committee':{committee},'/members':{members:[member]},'/deposits':{deposits:[],register:{entries:[],totals:{}}},
        '/summary':{dashboard:{committee:{},member:{progress:0,left:0},rate:2}}};
    res.json(data[req.path]||{});
});
app.use(express.static(dist));
app.get(/.*/,(_,res)=>res.sendFile(resolve(dist,'index.html')));
const server=app.listen(0,'127.0.0.1');
const io=new Server(server);
io.on('connection',socket=>{
    const u=socket.handshake.auth.token===b.token?member:admin;
    socket.emit('socket:ready',{userId:u.id,role:u.role,committeeId:committee._id});
});
await once(server,'listening');
async function until(fn){for(let i=0;i<120;i++){if(await fn())return;await delay(75)}throw Error('Timeout')}
try{await run({a,b,until,origin:'http://127.0.0.1:'+server.address().port})}
finally{await io.close();server.closeAllConnections();server.close()}
