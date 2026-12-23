import assert from 'node:assert/strict';
import {Committee} from '../models/index.js';
export async function run({a,b,c,group,api}){
    assert.equal((await api(a,'committee')).committee._id, group.id);
    await Committee.create([{admin:group.admin,name:'B'},{admin:group.admin,name:'C'}]);
    assert.equal((await api(a,'committees')).committees.length,3);
    assert.equal((await api(b,'committees')).committees.length,1);
    await api(a,'committee',undefined,409);
    await api({...c,scope:group.id},'committee',{name:'bad'},403,'PUT');
    assert.equal((await api({...a,scope:group.id},'committee')).committee.name,'fixture');
    const empty=await Committee.findOne({admin:c.user.id});
    empty.admin=group.admin;
    await empty.save();
    assert.deepEqual((await api(c,'committees')).committees,[]);
    await api(c,'committee',undefined,404);
    assert.equal(await Committee.countDocuments(),4);
    console.log('PASS ownership, empty, sole and ambiguous selection, forbidden rename');
}
