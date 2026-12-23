import assert from 'node:assert/strict';
import {Transaction, Interest} from '../models/index.js';
export async function run({a,b,member,api}){
    for(const body of [{name:' '},{name:'X',admin:b.user.id}]) await api(a,'committees',body,400);
    await api(b,'committees',{name:'B'},403);
    const {committee} = await api(a,'committees',{name:' B ',duration:1},201);
    assert.equal(committee.name,'B');
    const auth = {...a,scope:committee._id};
    await api(auth,'interest',{member:member.id,amount:10,month:1,year:2026},409);
    await api(auth,'loans/overview?member='+member.id,undefined,404);
    assert.equal(await Transaction.countDocuments()+await Interest.countDocuments(),0);
    assert.equal((await api(auth,'summary')).summary.committeeBalance,0);
    assert.equal((await api(a,'committees')).committees.length,2);
    console.log('PASS creation, forged fields, member denial, interest isolation');
}
