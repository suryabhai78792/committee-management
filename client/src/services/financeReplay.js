import {matchesChange} from './pageChanges.js';

const resources=new Set(['deposits','loans','committee','correctionPosted','corrections','assessment']);
const valid=n=>Number.isSafeInteger(n)&&n>=0;

// Replay invalidations, never monetary deltas. The summary and event window
// originate from the same authorized transaction snapshot.
export function financeBatch(previous,next){
    const head=next.financeHead,base=previous?.financeHead;
    if(head===undefined&&base===undefined)return [];
    if(!valid(head)||!Array.isArray(next.financeEvents)||next.financeEvents.length>64||
        !next.dashboard||!next.summary)throw Error('Invalid financial snapshot');
    const initial=base===undefined;
    if(!initial&&(!valid(base)||base>head))throw Error('Financial revision rollback');
    const prior=new Map((previous?.financeEvents||[]).map(e=>[e.revision,e.resource]));
    const seen=new Map();
    for(const {revision,resource} of next.financeEvents){
        if(!valid(revision)||revision>head||!resources.has(resource))throw Error('Invalid financial event');
        if(revision===0||prior.has(revision)&&prior.get(revision)!==resource)throw Error('Conflicting financial revision');
        if(seen.has(revision)&&seen.get(revision)!==resource)throw Error('Conflicting financial revision');
        seen.set(revision,resource);
    }
    // Missing revisions include non-posting committee edits and expired windows.
    if(initial)return previous?null:[];
    for(const revision of seen.keys())if(revision<=base)seen.delete(revision);
    if(seen.size!==head-base)return null;
    return [...seen].sort(([a],[b])=>a-b).map(([,resource])=>resource);
}

export async function replayFinance(client,scope,previous,next,current){
    const batch=financeBatch(previous,next);
    if(batch?.every(resource=>resource==='assessment'))return;
    const changes=batch&&new Set(batch.filter(resource=>resource!=='assessment'));
    const related=q=>{
        const path=q.queryKey[6];
        if(path==='/summary'&&!Object.keys(q.queryKey[7]||{}).length)return false;
        if(!changes)return [...resources].some(resource=>matchesChange(q.queryKey,{resource}));
        return [...changes].some(resource=>matchesChange(q.queryKey,{resource}));
    };
    if(!current())throw Error('Obsolete financial scope');
    await client.invalidateQueries({queryKey:scope,predicate:related},{throwOnError:true});
    if(client.getQueryCache?.().findAll({queryKey:scope,predicate:related,type:'active'})
        .some(q=>q.state.fetchStatus==='paused'||q.state.status==='error'))throw Error('Incomplete financial reconciliation');
    if(!current())throw Error('Obsolete financial scope');
}
