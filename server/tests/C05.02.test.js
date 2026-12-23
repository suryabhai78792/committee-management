import assert from 'node:assert/strict';
import {initialize} from './financialFixtures.js';
export async function run(ctx){
    const {api,a,b,member}=ctx;
    const [data]=await initialize(ctx,[100]);
    await api(b,'deposits',data,403);
    const {receipt}=await api(a,'deposits',data);
    await api(a,'loans',{member:member.id,principal:40},400);
    await api(a,'interest',{...data,amount:2},409);
    for(const user of [a,b]){
        const {summary:s}=await api(user,'summary');
        assert.deepEqual([s.installment,s.currentLoan,s.interest],[100,0,0]);
        assert.equal((await api(user,'history')).transactions.length,1);
        assert.equal((await api(user,'deposits?year='+Math.floor(data.period/12)+'&month='+(data.period%12+1))).deposits[0].receipt.id,receipt.id);
    }
    console.log('PASS both roles, deposit denied, bypass rejected, scoped receipt and history');
}
