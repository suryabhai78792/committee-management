import {seal,unseal,storageGuard} from '../universal-auth/vault.js';

export const eligible=path=>['/committee','/committee/expenses','/summary','/members','/history','/deposits','/loans/overview'].includes(path)
    ||/^\/members\/[a-f\d]{24}$/i.test(path);
const ttl=24*3600000;
const encoder=new TextEncoder();
const database='committee-pages-v1';
let opening;
function open(){
    if(!opening)opening=new Promise((resolve,reject)=>{
        const request=indexedDB.open(database,1);
        request.onupgradeneeded=()=>request.result.createObjectStore('pages').createIndex('age','time');
        request.onerror=()=>reject(request.error);
        request.onblocked=()=>reject(Error('Storage busy'));
        request.onsuccess=()=>resolve(request.result);
    }).catch(e=>{opening=null;throw e});
    return opening;
}
async function store(mode,operation){
    const db=await open();
    return new Promise((resolve,reject)=>{
        const tx=db.transaction('pages',mode);
        tx.onabort=()=>reject(tx.error);
        const request=operation(tx.objectStore('pages'));
        tx.oncomplete=()=>resolve(request?.result);
    });
}
// A one-shot empty-store hint may only request a server snapshot early.
// It is never a reason to trust a record or skip a guarded read.
let emptyAtLaunch=false;
export function preparePageStore(){
    if(globalThis.indexedDB)void store('readonly',s=>s.index('age').count())
        .then(size=>{emptyAtLaunch=size===0}).catch(()=>{});
}
export function takeEmptyHint(){
    const empty=emptyAtLaunch;
    emptyAtLaunch=false;
    return empty;
}
export function purgePages(){
    void store('readwrite',s=>s.clear()).catch(()=>{});
}
export async function pageSlot(scope,path,filters,account,environment,current){
    const allowed=storageGuard(current);
    const aad=JSON.stringify([database,location.origin,environment,account,...scope.slice(1,5),path,filters]);
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(aad)))).join('.');
    const saved=await store('readonly',s=>s.get(key));
    let snapshot;
    if(allowed()&&saved?.vault===1&&saved.time<=Date.now()&&Date.now()-saved.time<ttl){
        try{
            const value=await unseal(saved,aad);
            if(value.time===saved.time&&value.data&&typeof value.cursor==='string')snapshot=value;
        }catch{/* invalid or revoked ciphertext is a cache miss */}
    }
    return {
        snapshot:allowed()?snapshot:null,
        async commit({data,cursor}){
            if(!allowed()||!cursor)return;
            const time=Date.now();
            const record=await seal({time,data,cursor},aad);
            if(record.ciphertext.byteLength>1024*1024)return;
            const revision=crypto.randomUUID();
            await store('readwrite',s=>{
                if(!allowed())return;
                // Compare and replace in the same transaction. A response that
                // began on an older snapshot must not undo another tab's commit.
                const read=s.get(key);
                read.onsuccess=()=>{
                    if(!allowed()||read.result?.revision!==saved?.revision||
                        read.result?.time!==saved?.time)return;
                    s.put({...record,time,revision},key);
                    trim(s);
                };
            });
            function trim(s){
                let count=0;
                const scan=s.index('age').openKeyCursor(null,'prev');
                scan.onsuccess=()=>{
                    const row=scan.result;
                    if(!row)return;
                    if(++count>24||time-row.key>=ttl)s.delete(row.primaryKey);
                    row.continue();
                };
            }
        }
    };
}

export async function applyPage(response,previous){
    if(response?.pageSync!==1)return {data:response};
    const {kind,cursor,base,fields}=response;
    let data;
    if(kind==='full')data=response.data;
    else if(!previous||previous.cursor!==base)throw Error('Cursor mismatch');
    else if(kind==='same'&&cursor===base)data=previous.data;
    else if(kind==='patch'){
        data=Object.fromEntries(fields.map(field=>{
            const old=previous.data[field.name];
            const value=field.keep?old:field.rows?field.rows.map(row=>
                Number.isInteger(row)?old[row]:row.value):field.value;
            return [field.name,value];
        }));
    }
    if(!data||typeof cursor!=='string')throw Error('Invalid page');
    const hash=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify([response.scope,data])));
    const actual=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    if(actual!==cursor)throw Error('Invalid projection');
    return {cursor,data};
}
