import {makeRequest,validateReply} from './contract.js';

// One provider per immutable, trusted local-to-global mapping. No browser inputs.
export function entitlementProvider(mapping,transport){
    const binding=Object.freeze({...mapping});
    let latest,denialEpoch=0;
    async function verify(scope,session){
        if(session!=null)return {status:'INVALID',code:'TRANSACTION'};
        const request=makeRequest(binding,scope);
        if(!request)return {status:'INVALID',code:'SCOPE'};
        const epoch=denialEpoch;
        try{
            const reply=await transport(request);
            if(reply?.status==='UNAVAILABLE')return {status:'UNAVAILABLE',code:'TRANSPORT'};
            const result=validateReply(request,reply?.row,Date.now());
            if(result.status==='DENIED')denialEpoch++;
            if(result.status!=='VERIFIED')return result;
            // A late grant must not override a signed denial observed during this call.
            if(epoch!==denialEpoch)return {status:'INVALID',code:'SUPERSEDED'};
            if(latest && (result.revision<latest.revision || result.revision===latest.revision &&
                (result.entitlementId!==latest.entitlementId||result.purchasedLimit!==latest.purchasedLimit)))
                return {status:'INVALID',code:'REVISION'};
            latest=result;
            return result;
        }catch{return {status:'UNAVAILABLE',code:'TRANSPORT'}}
    }
    return Object.freeze({verify,async resolve(scope,session){
        const result=await verify(scope,session);
        if(result.status==='VERIFIED')return result.purchasedLimit;
        throw Object.assign(Error('Entitlement not verified'),result);
    }});
}
