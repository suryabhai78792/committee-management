import test from 'node:test';
import assert from 'node:assert/strict';
import {ads,priorityItems} from '../../client/src/components/dashboardAds.js';

test('dashboard prioritizes authorized outstanding votes then committee, SCC and promotion',()=>{
    const loans=[{id:'open',voted:false},{id:'done',voted:true}];
    const notices=[
        {kind:'promotion',roles:['Member']},
        {kind:'scc',roles:['Member','Admin']},
        {kind:'committee',roles:['Member']},
        {kind:'committee',roles:['Admin']},
        {kind:'promotion'}
    ];
    assert.deepEqual(priorityItems('Member',loans,notices).map(n=>n.kind),['vote','committee','scc','promotion']);
    assert.deepEqual(priorityItems('Admin',loans,notices),[notices[3],notices[1]]);
    assert.deepEqual(priorityItems('Member',[loans[1]]),[]);
    assert.deepEqual(priorityItems('Member'),[]);
    assert.deepEqual(ads.map(a=>a.theme),['records','ledger']);
    for(const ad of ads)assert.doesNotMatch(ad.alt,/falling|coins/i);
});
