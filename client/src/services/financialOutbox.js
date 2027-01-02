const paths={
    '/deposits':'Deposit','/loans':'Loan distribution','/loans/request':'Loan request',
    '/loans/vote':'Loan vote','/committee/expenses':'Expense','/committee/settle':'Settlement',
    '/corrections':'Correction request'
};
export function canResumeOffline(item,intent,now=Date.now()){
    const month=t=>new Date(t+330*60000).toISOString().slice(0,7);
    return intent===item.id && !item.path.startsWith('/corrections') &&
        Number.isSafeInteger(item.started) && month(item.started)===month(now);
}
const correction=/^\/corrections\/[a-f\d-]{36}\/(apply|cancel|decision)$/i;
export function operationName(path){
    const action=correction.exec(path)?.[1];
    return ({apply:'Apply correction',cancel:'Cancel correction',decision:'Correction vote'})[action]||
        (Object.hasOwn(paths,path)?paths[path]:null);
}
export function lookupPath(item,role){
    if(!operationName(item.path) || !/^[\w-]{16,80}$/.test(item.id))throw Error('Unrecognized operation');
    const vote=item.path==='/loans/vote'||item.path.endsWith('/decision');
    if(role!==(vote?'Member':'Admin'))throw Error('Authorization changed');
    return (item.path.startsWith('/corrections')?'/corrections':vote?'/loans/vote':'')+'/operations/'+item.id;
}
export const terminal=row=>row?.state==='confirmed'||row?.state==='failed';
export function accepted(path,data){
    if(!data || typeof data!=='object')return false;
    if(path.startsWith('/corrections'))return !!data.id && typeof data.state==='string';
    switch(path){
        case '/deposits':return !!data.receipt?.id;
        case '/committee/expenses':return !!data.id;
        case '/loans':return !!data.loan?._id;
        case '/loans/request':return !!data.requestId;
        case '/loans/vote':return data.approved===true;
        case '/committee/settle':return Array.isArray(data.rows);
        default:return false;
    }
}

// Storage commits before network I/O. Every transition compares the durable ID.
// After restart, a lookup can complete an operation but cannot authorize a POST.
export function financialOutbox({role,current,online,canInspect=online,read,update,lookup,post,lock,notify}){
    const guard=()=>{if(!current())throw Error('Financial context changed')};
    async function transition(item,state){
        const saved=await update(row=>{
            if(row?.id!==item.id||terminal(row))return;
            if(terminal({state}))return {id:row.id,path:row.path,state,finished:Date.now(),fingerprint:row.fingerprint};
            return {...row,state};
        });
        if(!saved)throw Error('Operation changed');
        notify(saved);
        return saved;
    }
    async function check(item){
        guard();
        const result=await lookup(lookupPath(item,role));
        guard();
        if(result===true){
            await transition(item,'confirmed');
            return true;
        }
        if(result!==false)throw Error('Unknown operation outcome');
        return false;
    }
    function run(id,mode){
        return lock(async()=>{
            guard();
            const item=await read();
            if(!item||item.id!==id||terminal(item))return;
            guard();
            lookupPath(item,role);
            if(!(mode==='inspect'?canInspect():online()))throw Error('Offline');
            if(mode!=='initial'){
                if(await check(item))return;
                if(mode==='inspect'){
                    if(item.state!=='pending')await transition(item,'pending');
                    return;
                }
            }
            guard();
            await transition(item,'processing');
            let data;
            try{
                guard();
                data=await post(item);
                if(!accepted(item.path,data))throw Error('Missing server confirmation');
            }catch(error){
                if(current()){
                    const code=error.response?.status;
                    // A conflicting or rejected retry may follow an earlier commit.
                    if([400,403,404,409,422].includes(code)){
                        let result;
                        try{
                            result=await check(item);
                        }catch{/* No definitive receipt lookup. Preserve the original intent. */}
                        if(result===true)throw error;
                        if(result===false){await transition(item,'failed');throw error}
                    }
                    await transition(item,'pending');
                }
                throw error;
            }
            await transition(item,'confirmed');
            guard();
            return data;
        });
    }
    async function submit(item){
        guard();
        lookupPath(item,role);
        const saved=await update(row=>{
            if(!current() || (row && !terminal(row)))return;
            if(row?.state==='confirmed' && (row.finished>=item.started ||
                (row.fingerprint && row.fingerprint===item.fingerprint)))return;
            return {...item,state:'pending'};
        });
        if(!saved)throw Error('Review previous operation first');
        notify(saved);
        return run(saved.id,'initial');
    }
    return {submit,inspect:id=>run(id,'inspect'),retry:id=>run(id,'retry')};
}
