import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {Deposit, Committee} from '../models/index.js';

export async function run({group,member,a,b,api}) {
    const row = {committee:group._id,member:member._id,year:2026,month:12};
    await Deposit.create(row);
    await assert.rejects(Deposit.create(row), {code:11000});
    const session = await mongoose.startSession();
    try {
        session.startTransaction();
        await Deposit.create([{...row,month:11}],{session});
        await session.abortTransaction();
        assert.equal(await Deposit.countDocuments(),1);
    } finally { await session.endSession(); }
    await api(b,'auth/logout',{});
    await api(b,'auth/me',undefined,401);
    await Committee.create({name:'B',admin:group.admin});
    assert.equal(await Committee.countDocuments({admin:group.admin}),2);
    const response = await api(a,'committee',undefined,process.argv.includes('--legacy')?200:409);
    if(process.argv.includes('--legacy')) assert(response.committee);
    console.log('PASS duplicate, rollback, revoked session, multi-owner selection contract');
}
