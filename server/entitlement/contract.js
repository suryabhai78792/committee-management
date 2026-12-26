import {randomUUID} from 'node:crypto';

export const path='/api/v1/entitlements/verify';
const identity=['productId','deploymentId','clientId','resourceType','ownerId'];
const envelope=['schemaVersion','requestId',...identity];
const grant=['entitlementId','purchasedLimit','revision','validFrom','validUntil'];
const id=value=>typeof value==='string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(value);
const integer=n=>Number.isSafeInteger(n) && n>=0;
const exact=(obj,keys)=>obj!=null && Object.getPrototypeOf(obj)===Object.prototype &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
function timestamp(value){
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))return NaN;
    const ms=Date.parse(value);
    return Number.isFinite(ms)&&new Date(ms).toISOString()===value?ms:NaN;
}

export function makeRequest(binding,scope){
    if(!exact(binding,identity)||!identity.every(k=>id(binding[k]))||
        !['committee','member'].includes(binding.resourceType)||
        !exact(scope,['resource','owner'])||scope.resource!==binding.resourceType||
        scope.owner!==binding.ownerId)return null;
    return Object.freeze({schemaVersion:1,requestId:randomUUID(),...binding});
}

// A transport freshness bound, independent of subscription lifecycle policy.
export function validateReply(request,row,now){
    const invalid={status:'INVALID',code:'CONTRACT'};
    const fields=[...envelope,'status','issuedAt'];
    const denied=row?.status==='DENIED';
    if(!exact(row,denied?fields:[...fields,...grant])||
        !envelope.every(k=>row[k]===request[k]))return invalid;
    const issued=timestamp(row.issuedAt);
    if(!Number.isFinite(issued)||issued>now||now-issued>30000)return invalid;
    if(denied)return {status:'DENIED',code:'NO_GRANT'};
    if(row.status!=='VERIFIED'||!id(row.entitlementId)||!integer(row.purchasedLimit)||
        !integer(row.revision)||!(timestamp(row.validFrom)<=issued && now<timestamp(row.validUntil)))return invalid;
    return Object.freeze({...row});
}
