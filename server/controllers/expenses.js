import {Expense,Transaction} from '../models/index.js';
import {projectExpenses} from './correctionProjection.js';
import {equalShares,requireRule} from './accounting.js';
import {cents,decimal} from './money.js';

const ist=d=>new Date(+d+19800000).toISOString().slice(0,10);
const valid=d=>typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

export async function postExpense({c,rows,cash,session,now},actor,body){
    const {date,category,purpose}=body;
    requireRule(Object.keys(body).every(k=>['date','category','purpose','amount','operationId'].includes(k)) &&
        [category,purpose].every(s=>typeof s==='string' && s.trim() && s.length<=160) &&
        valid(date) && date>=ist(c.startedAt) && date<=ist(now) && date.slice(0,7)===ist(now).slice(0,7),
        'Check category, purpose and current month date',400);
    const n=cents(body.amount);
    requireRule(n>0n && n<=cash,'Check amount and available cash',400);
    const ids=[...rows.keys()];
    const base={committee:c._id,actor};
    const [expense]=await Expense.create([{...base,date,postedAt:now,amount:decimal(n),
        category:category.trim(),purpose:purpose.trim(),shares:equalShares(n,ids)}],{session});
    await Transaction.create([{...base,type:'expense',resourceId:expense._id,amount:Number(expense.amount),
        description:'Committee expense',effectiveAt:new Date(date+'T00:00:00+05:30')}],{session});
    return {code:201,result:{id:expense.id}};
}

export async function expenseHistory(req,res){
    const {from,to}=req.query;
    if([from,to].some(d=>d!==undefined && !valid(d)) || (from && to && from>to))
        return res.status(400).json({message:'Invalid date range'});
    const filter={committee:req.user.selectedCommittee._id};
    if(from || to)filter.date={...(from && {$gte:from}),...(to && {$lte:to})};
    const list=await Expense.find(filter).sort({date:-1,postedAt:-1}).lean();
    await projectExpenses(list);
    res.json({items:list.map(({_id,date,category,purpose,amount,shares,originalAmount,originalShares,appliedCorrections})=>({
        originalAmount,appliedCorrections,
        ...(originalShares && (req.user.role==='Admin'?{originalShares}:{originalShare:originalShares.find(s=>String(s.member)===String(req.user._id))?.amount??'0.00'})),
        id:_id,date,category,purpose,amount,count:shares.length,
        ...(req.user.role==='Admin'?{shares}:{share:shares.find(s=>String(s.member)===String(req.user._id))?.amount??'0.00'})
    }))});
}
