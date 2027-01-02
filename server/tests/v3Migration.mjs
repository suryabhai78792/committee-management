import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import {User,Committee,Deposit,Transaction} from '../models/index.js';
import {migrationPreview,claimIdentity} from '../universal-auth/v3Migration.js';
export async function verify({admin,member,a,b,api,group,password,rawLogin}){
    assert.equal(mongoose.connection.name,'fixture');
    const run=fn=>mongoose.connection.transaction(fn);
    const before=await User.findById(member.id,'+password');
    const stats=()=>run(tx=>migrationPreview(User,tx));
    await User.updateMany({_id:{$in:[admin.id,member.id]}},{$set:{mobile:'911234567890'}});
    const baseline=await stats();
    assert.equal(baseline.ambiguousContacts,1);
    assert.deepEqual(await stats(),baseline);
    const requested='choice@spriti.com';
    const claim=tx=>claimIdentity(User,tx,member.id,requested,before.password);
    await assert.rejects(run(async tx=>{assert.equal(await claim(tx),'claimed');throw Error('rollback')}),/rollback/);
    assert.deepEqual(await stats(),baseline);
    const references=async()=>JSON.stringify(await Promise.all([Committee.findById(group.id).lean(),
        Deposit.find({committee:group.id}).lean(),Transaction.find({committee:group.id}).lean()]));
    const history=await references();
    const input={globalId:requested,currentPassword:password};
    await api(b,'auth/claim',{...input,currentPassword:'wrong'},400);
    await api(b,'auth/claim',input);
    await api(b,'auth/me',undefined,401);
    assert.equal(await run(claim),'unchanged');
    await api(a,'auth/claim',input,400);
    const after=await User.findById(member.id,'+password');
    assert.ok(after.password===before.password&&after.role===before.role&&after.committee.equals(before.committee));
    assert.equal(await references(),history);
    assert.equal((await stats()).claimsRequired,baseline.claimsRequired-1);
    assert.equal((await rawLogin({username:requested,role:'Member'})).user.id,member.id);
    console.log('PASS dry run, contact collision, transaction rollback, claim, revocation, preserved identity and repeat execution');
}
