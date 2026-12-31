import {createHash} from 'node:crypto';
import mongoose from 'mongoose';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('base64url');
const paths=new Set(['/committee','/committee/expenses','/members','/history','/summary','/deposits','/loans/overview']);

// Version the authorized projection, including deletions and order. Never write
// business events from a request hook. The committed collections remain the log
// of current state. A missing/evicted manifest costs one full reconciliation.
export function projection(scope,data){
    const cursor=digest([scope,data]);
    const fields=Object.entries(data).map(([name,value])=>({
        name,version:digest(value),
        rows:Array.isArray(value)&&value.length<=2000?value.map(digest):null
    }));
    return {cursor,fields};
}

export function delta(data,current,previous,base){
    const {cursor}=current;
    if(base===cursor)return {cursor,base,kind:'same'};
    if(!previous||previous.cursor!==base)return {cursor,kind:'full',data};
    const fields=current.fields.map(({name,version,rows})=>{
        const old=previous.fields.find(f=>f.name===name);
        if(old?.version===version)return {name,keep:true};
        if(!old?.rows||!rows)return {name,value:data[name]};
        const indexes=new Map(old.rows.map((hash,i)=>[hash,i]));
        return {name,rows:rows.map((hash,i)=>indexes.has(hash)?indexes.get(hash):{value:data[name][i]})};
    });
    return {kind:'patch',cursor,base,fields};
}

export function pageSync(req,res,next){
    const base=req.get('X-Page-Cursor');
    const supported=paths.has(req.path)||/^\/members\/[a-f\d]{24}$/i.test(req.path);
    if(req.method!=='GET'||!supported||!base||!req.user.selectedCommittee)return next();
    const send=res.json.bind(res);
    res.json=function(body){
        if(res.statusCode!==200||!body||Array.isArray(body)||typeof body!=='object')return send(body);
        const committee=req.user.selectedCommittee;
        const key=digest(['committee-v1',req.accountId,req.user._id,req.user.role,committee._id||committee,req.path]);
        const scope=digest([key,req.originalUrl]);
        const data=JSON.parse(JSON.stringify(body));
        const current=projection(scope,data);
        const respond=result=>{
            res.set('Cache-Control','private, no-store');
            return send({pageSync:1,scope,...result});
        };
        if(base===current.cursor)return respond(delta(data,current,null,base));
        async function reconcile(){
            // One bounded, payload-free manifest per account/membership/committee/resource.
            const versions=mongoose.connection.collection('page_sync_versions');
            const previous=await versions.findOne({_id:key,scope,cursor:base});
            if(!previous||previous.cursor!==current.cursor)
                await versions.replaceOne({_id:key},{_id:key,scope,...current,updatedAt:new Date()},{upsert:true});
            return delta(data,current,previous,base);
        }
        void reconcile().then(respond,()=>send(body));
        return res;
    };
    next();
}
