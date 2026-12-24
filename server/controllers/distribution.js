import {allocate,requireRule} from './accounting.js';
import {captureBasis} from './profitLedger.js';
import {decimal} from './money.js';
import {memberSubtotal} from './ledger.js';

export function distribution(state){
    const {basis}=captureBasis(state,{});
    const weights=basis.map(({id,weight})=>({id,paid:BigInt(weight)}));
    const ratios=allocate(weights.some(w=>w.paid)?10000n:0n,weights);
    const totals=Array(7).fill(0n);
    let principal=0n;
    const rows=basis.map(({id})=>{
        const r=state.rows.get(id);
        const gross=memberSubtotal(r);
        requireRule(gross!==null,'Member balance discrepancy');
        principal+=r.principal;
        const values=[r.paid,ratios.get(id),r.interestShare,r.fineShare,gross,r.expenseShare,r.personal];
        values.forEach((v,i)=>totals[i]+=v);
        return {name:r.user.name,values:values.map(v=>decimal(v))};
    });
    requireRule(totals[6]-principal===state.cash && totals[2]===state.income && totals[3]===state.fines,
        'Committee distribution needs reconciliation');
    return {rows,totals:totals.map(v=>decimal(v)),principal:decimal(principal),cash:decimal(state.cash)};
}
