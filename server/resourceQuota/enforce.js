import {capacity} from './capacity.js';

// The adapter must lock an existing owner row first. Transaction retries rerun
// the entire check. Only database work belongs in the retryable callback.
export function enforceCreation(adapter,scope,input){
    return adapter.transaction(async session=>{
        if(!await adapter.lock(scope,session))return {denied:true};
        const maximum=await adapter.limit(scope,session);
        const used=await adapter.count(scope,session);
        const quota=capacity(used,maximum);
        if(!quota.remaining)return {quota};
        if(await adapter.occupied?.(scope,input,session))return {quota,occupied:true};
        const created=await adapter.insert(scope,input,session);
        return {created,quota:capacity(used+1,maximum)};
    });
}
