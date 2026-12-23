import {randomUUID} from 'node:crypto';
import {validate,eligible} from '../../universal-ui/dashboard.mjs';

export function connectPublications(app,origin=process.env.SCC_ORIGIN,key=process.env.SCC_P01_KEY){
    if(!origin&&!key)return;
    const url=new URL(origin);
    if(url.origin!==origin||!(url.protocol==='https:'||url.hostname==='127.0.0.1')||!key||key.length<32)
        throw Error('Check SCC service configuration');
    let records=[],sequence=-1,online=false,timer,retry,watchdog,closed=false,controller;
    const io=app.get('io');
    function changed(){
        clearTimeout(timer);
        const now=Date.now();
        const next=records.flatMap(p=>[p.start,p.end]).filter(t=>t>now).sort((a,b)=>a-b)[0];
        if(next)timer=setTimeout(changed,Math.min(next-now+5,2147483647));
        const eventId=randomUUID();
        // Send only a cache hint. The authenticated HTTP read evaluates the audience.
        for(const socket of io.of('/').sockets.values()){
            if(socket.data.ready)socket.emit('data:changed',{committeeId:socket.data.committeeId,resource:'bulletins',eventId});
        }
    }
    app.set('publications',(role,committee)=>records.filter(p=>eligible(p,role,committee))
        .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)));
    async function listen(){
        controller=new AbortController();
        function alive(){
            clearTimeout(watchdog);
            watchdog=setTimeout(()=>controller.abort(),45000);
        }
        alive();
        try{
            const response=await fetch(origin+'/feed/P01',{headers:{Authorization:'Bearer '+key},
                redirect:'error',signal:controller.signal});
            if(!response.ok||response.headers.get('content-type')!=='application/x-ndjson')throw Error('Feed unavailable');
            let pending='';
            for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
                pending+=chunk;
                if(pending.length>8388608)throw Error('Feed too large');
                const lines=pending.split('\n');
                pending=lines.pop();
                for(const line of lines){
                    alive();
                    if(!line)continue;
                    const update=JSON.parse(line);
                    if(update.source!=='P05'||update.product!=='P01'||!Number.isSafeInteger(update.sequence)||
                        update.sequence<sequence)throw Error('Invalid source or stale revision');
                    if(online&&update.sequence===sequence)continue;
                    const ids=new Set();
                    records=update.records.map(p=>{
                        if(p.source!=='P05'||!p.products?.includes('P01')||typeof p.id!=='string'||ids.has(p.id)||
                            !Number.isSafeInteger(p.revision)||p.revision<1)throw Error('Invalid record');
                        ids.add(p.id);
                        return validate(p);
                    });
                    sequence=update.sequence;
                    online=true;
                    changed();
                }
            }
        }catch{
            if(!closed)console.warn('SCC feed unavailable. Local dashboard content active.');
        }finally{
            clearTimeout(watchdog);
            controller.abort();
            if(online){records=[];online=false;changed()}
            if(!closed)retry=setTimeout(listen,5000);
        }
    }
    void listen();
    return ()=>{closed=true;clearTimeout(retry);clearTimeout(timer);controller.abort()};
}
