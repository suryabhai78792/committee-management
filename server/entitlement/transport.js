import http from 'node:http';
import https from 'node:https';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {path} from './contract.js';

const maxBytes=16384;
const invalid=()=>({status:'INVALID',code:'AUTH_OR_FORMAT'});
const unavailable=()=>({status:'UNAVAILABLE',code:'TRANSPORT'});

export function authenticatedTransport({origin,requestKey,responseKey,timeoutMs=3000,localTest=false}={}){
    if(!Buffer.isBuffer(requestKey)||!Buffer.isBuffer(responseKey)||
        requestKey.length!==32||responseKey.length!==32||requestKey.equals(responseKey)||
        !Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>5000)throw Error('Invalid entitlement configuration');
    let url;
    try{url=new URL(origin)}catch{throw Error('Invalid entitlement origin')}
    const loopback=localTest===true && process.env.NODE_TEST_CONTEXT && url.protocol==='http:' &&
        url.hostname==='127.0.0.1' && url.port;
    if(url.origin!==origin||(!loopback && url.protocol!=='https:'))throw Error('Invalid entitlement origin');
    const client=loopback?http:https;
    const outbound=Buffer.from(requestKey),inbound=Buffer.from(responseKey);
    return request=>new Promise(resolve=>{
        const body=Buffer.from(JSON.stringify(request));
        const stamp=String(Date.now());
        const signature=createHmac('sha256',outbound).update('POST\n'+path+'\n'+stamp+'\n').update(body).digest('hex');
        let done=false;
        function finish(result){
            if(done)return;
            done=true;
            clearTimeout(timer);
            resolve(result);
            req.destroy();
        }
        const req=client.request(new URL(path,url),{method:'POST',agent:false,rejectUnauthorized:true,
            maxHeaderSize:8192,headers:{'content-type':'application/json','content-length':body.length,
                'x-entitlement-time':stamp,'x-entitlement-mac':signature}},res=>{
            res.on('error',()=>finish(unavailable()));
            if(res.statusCode!==200)return finish(res.statusCode>=500||res.statusCode===429?unavailable():invalid());
            const mac=res.headers['x-entitlement-mac'];
            if(!/^[a-f0-9]{64}$/.test(mac)||res.headers['content-type']!=='application/json'||
                res.headers['content-encoding']||Number(res.headers['content-length'])>maxBytes)return finish(invalid());
            const chunks=[];
            let bytes=0;
            res.on('data',chunk=>{
                bytes+=chunk.length;
                if(bytes>maxBytes)return finish(invalid());
                chunks.push(chunk);
            });
            res.on('end',()=>{
                if(done)return;
                const raw=Buffer.concat(chunks);
                const expected=createHmac('sha256',inbound).update('200\n'+path+'\n'+signature+'\n').update(raw).digest();
                if(!timingSafeEqual(expected,Buffer.from(mac,'hex')))return finish(invalid());
                try{
                    const row=JSON.parse(raw.toString('utf8'));
                    // Require a lossless compact wire representation, including numeric tokens.
                    if(!Buffer.from(JSON.stringify(row)).equals(raw))return finish(invalid());
                    finish({row});
                }catch{finish(invalid())}
            });
        });
        const timer=setTimeout(()=>finish(unavailable()),timeoutMs);
        req.on('error',()=>finish(unavailable()));
        req.end(body);
    });
}
