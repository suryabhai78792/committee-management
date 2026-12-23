import test from 'node:test';
import assert from 'node:assert/strict';
import {capacity,purchasedLimit} from '../resourceQuota/capacity.js';

test('existing excess stays visible with no remaining capacity',()=>{
    assert.deepEqual(capacity(7,5),{used:7,maximum:5,remaining:0});
});
test('future provider honors zero, below and above ceiling without a fallback',async()=>{
    const limit=purchasedLimit(5,{resolve:async scope=>scope.testValue});
    for(const testValue of [0,2,5,8])assert.equal(await limit({testValue}),Math.min(5,testValue));
    for(const testValue of [undefined,null,-1,1.5,'5'])await assert.rejects(limit({testValue}),RangeError);
});
