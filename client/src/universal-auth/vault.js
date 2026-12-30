// Credentials and non-exportable data key live only in this tab's JS realm.
let access=null,key=null;
let account;
export const currentAccount=()=>account;
export const currentToken=()=>access;
export function storageGuard(current=()=>true){
    const local=key;
    return ()=>!!local && key===local && current();
}
export function credentials(data){
    account=data?.user?.id;
    access=data?.token||null;
    key=data?.storageKey?crypto.subtle.importKey('raw',Uint8Array.from(atob(data.storageKey),c=>c.charCodeAt(0)),
        'AES-GCM',false,['encrypt','decrypt']):null;
}
const bytes=text=>new TextEncoder().encode(text);
export async function seal(value,scope){
    const local=key;
    if(!local)throw Error('Storage locked');
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(scope)},await local,bytes(JSON.stringify(value)));
    if(key!==local)throw Error('Storage authorization changed');
    return {vault:1,iv,ciphertext};
}
export async function unseal(value,scope){
    const local=key;
    if(!local)throw Error('Storage locked');
    if(!value?.vault)return value;
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:value.iv,additionalData:bytes(scope)},await local,value.ciphertext);
    if(key!==local)throw Error('Storage authorization changed');
    return JSON.parse(new TextDecoder().decode(plain));
}
// Keep the same IndexedDB transaction live while WebCrypto completes.
// Apply writes only in an active request callback. Abort on lost authority.
export function within(store,work,commit,allowed=storageGuard()){
    const local=key;
    let result,done=false,failed=false;
    if(!allowed())return store.transaction.abort();
    work().then(v=>{result=v;done=true},()=>{failed=true;done=true});
    function pump(){
        store.count().onsuccess=()=>{
            if(!done)return pump();
            if(failed||!local||key!==local||!allowed())return store.transaction.abort();
            try{commit(result)}catch{store.transaction.abort()}
        };
    }
    pump();
}
