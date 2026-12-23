function valid(n){
    if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid quota');
    return n;
}
export function capacity(used,maximum){
    return {used:valid(used),maximum:valid(maximum),remaining:Math.max(0,maximum-used)};
}

// Provider contract: resolve({resource,owner}, session) returns a verified limit.
// Missing or invalid purchased limits must never fall back to the hard ceiling.
export function purchasedLimit(ceiling,provider){
    return async (scope,session)=>Math.min(valid(ceiling),valid(await provider.resolve(scope,session)));
}
