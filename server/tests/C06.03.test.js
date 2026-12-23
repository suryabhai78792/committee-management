import {initialize} from './financialFixtures.js';
import {Deposit} from '../models/index.js';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const {io}=createRequire(new URL('../../client/package.json',import.meta.url))('socket.io-client');
export async function run({a,c,api,group,member,origin}){
    const A={...a,scope:group.id};
    const B={...a,scope:(await api(a,'committees',{name:'B' ,duration:2},201)).committee._id};
    await api(a,'committees',{name:'C',duration:2},201);
    const [row]=await initialize({group,member},[125]);
    await api(A,'deposits',row);
    const deposit=await Deposit.findOne({committee:group.id});
    await api(B,'loans/request',{member:member.id,amount:10,operationId:crypto.randomUUID()},404);
    await api(B,'deposits/'+deposit._id,undefined,404,'DELETE');
    await api(B,'deposits',row,404);
    await api(B,'members/'+member.id,undefined,404);
    await api(B,'members/'+member.id,{name:'wrong'},404,'PUT');
    await api(B,'members/'+member.id,undefined,404,'DELETE');
    assert.equal((await api(A,'summary')).summary.installment,125);
    assert.equal((await api(B,'summary')).summary.installment,0);
    assert.equal((await api(B,'history')).transactions.length,0);
    const exportB=await fetch(origin+'/api/downloads/records',{headers:{Authorization:'Bearer '+a.token,'X-Committee-Id':B.scope}});
    assert.equal(exportB.status,200);
    assert(!(await exportB.text()).includes('125'));
    const connect=auth=>io(origin,{auth:{token:auth.token,committeeId:auth.scope},forceNew:true,reconnection:false});
    const sockets=[connect(A),connect(B),connect({...c,scope:A.scope})];
    try {
        await Promise.all(sockets.map((s,i)=>once(s,i===2?'connect_error':'socket:ready',{signal:AbortSignal.timeout(8000)})));
        let leaks=0;
        sockets[1].on('message:new',()=>leaks++);
        const delivered=once(sockets[0],'message:new',{signal:AbortSignal.timeout(5000)});
        const {message}=await api(A,'messages',{body:'scope A'},201);
        await delivered;
        await api(B,'messages/'+message._id+'/info',{committeeId:B.scope},404);
        await api(B,'messages/receipts',{committeeId:A.scope},403);
        await delay(200);
        assert.equal(leaks,0);
        assert.equal((await api(B,'messages')).messages.length,0);
        console.log('PASS scope A/B/C, denied socket, message, export, financial isolation');
    } finally {sockets.forEach(s=>s.close())}
}
