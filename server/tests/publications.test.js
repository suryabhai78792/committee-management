import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {connectPublications} from '../controllers/publications.js';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {controlCenter} from '../../scc/service.mjs';
import {validate,version,compatible,eligible,priorityItems,safeDestination} from '../../universal-ui/dashboard.mjs';

const campaign={ui:version,kind:'promotion',title:'Test',body:'',state:'published',order:0,
    theme:'coins',ribbon:'piggy',details:'',start:100,end:200,products:['P01'],roles:['Member','Admin'],committees:[]};
test('connector replay emits one invalidation per sequence and clears rejected source',async()=>{
    const packet={source:'P05',product:'P01',sequence:1,records:[{...campaign,end:null,source:'P05',id:'a',revision:1}]};
    const http=createServer((req,res)=>{
        res.writeHead(200,{'Content-Type':'application/x-ndjson'});
        for(const entry of [packet,packet,{...packet,sequence:2,source:'wrong'}])res.write(JSON.stringify(entry)+'\n');
    });
    http.listen(0,'127.0.0.1');
    await once(http,'listening');
    let read;
    const seen=[];
    const socket={data:{ready:true,committeeId:'a'},emit(){seen.push(read('Admin','a').length)}};
    const app={set(k,v){read=v},get(){return {of:()=>({sockets:new Map([['s',socket]])})}}};
    const stop=connectPublications(app,'http://127.0.0.1:'+http.address().port,randomUUID());
    try{
        for(let i=0;i<100&&seen.length<2;i++)await new Promise(done=>setTimeout(done,20));
        assert.deepEqual(seen,[1,0]);
    }finally{
        stop();
        http.closeAllConnections();
        await new Promise(done=>http.close(done));
    }
});
test('universal contract validates package, URL, artwork and audience',()=>{
    assert.equal(version,'1.3.0');
    assert.ok(compatible(campaign));
    assert.equal(validate(campaign),campaign);
    assert.ok(safeDestination('https://example.org/offer'));
    for(const details of ['data:text/html,x','javascript:alert(1)','http://localhost','//example.com','https://a:b@example.org','https://x\\y'])
        assert.throws(()=>validate({...campaign,details}));
    for(const item of [{ui:'2.0.0'},{theme:'remote.js'},{ribbon:'<script>'},{products:[]},{roles:[]},{roles:['Super Admin']},
        {products:['P05']},{end:80},{order:0.1},{committees:['*']}])assert.throws(()=>validate({...campaign,...item}));
});
test('audience is dynamic with exact start, exclusive expiry and explicit restrictions',()=>{
    for(const committee of ['a','b','new'])for(const role of campaign.roles){
        assert.ok(eligible(campaign,role,committee,100));
        assert.ok(!eligible(campaign,role,committee,99));
        assert.ok(!eligible(campaign,role,committee,200));
        assert.ok(!eligible({...campaign,state:'unpublished'},role,committee,150));
        assert.ok(!eligible({...campaign,products:['P07']},role,committee,150));
    }
    assert.ok(!eligible({...campaign,roles:['Member']},'Admin','a',100));
    assert.ok(!eligible({...campaign,committees:['b']},'Member','a',100));
});
test('only authorized actionable items precede promotion',()=>{
    const rows=['promotion','scc','committee','correction'].map(kind=>({kind,roles:['Member']}));
    assert.deepEqual(priorityItems('Member',[{voted:true},{approved:true},{id:'open'}],rows).map(x=>x.kind),
        ['vote','correction','committee','scc','promotion']);
    assert.deepEqual(priorityItems('Admin',[{id:'open'}],rows),[]);
});
test('independent key requirement and durable journal across restarts',async()=>{
    const config={file:join(tmpdir(),randomUUID()+'.sqlite'),admin:randomUUID(),service:randomUUID()};
    assert.throws(()=>controlCenter({...config,admin:config.service}));
    let saved;
    for(const first of [true,false]){
        const server=controlCenter(config);
        server.listen(0,'127.0.0.1');
        await once(server,'listening');
        try{
            const url='http://127.0.0.1:'+server.address().port+'/publications';
            const headers={Authorization:'Bearer '+config.admin,'Content-Type':'application/json'};
            const post=body=>fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
            if(first){
                const op={...campaign,operation:randomUUID()};
                saved=await (await post(op)).json();
                assert.equal(saved.revision,1);
                assert.equal((await post(op)).status,409);
                assert.equal((await post({...saved,operation:randomUUID(),state:'unpublished'})).status,201);
                assert.equal((await post({...saved,operation:randomUUID()})).status,409);
            }else{
                const result=await (await fetch(url,{headers})).json();
                assert.equal(result.items.length,1);
                assert.equal(result.items[0].state,'unpublished');
                assert.deepEqual(result.history[1],saved);
            }
        }finally{await new Promise(done=>server.close(done))}
    }
});
