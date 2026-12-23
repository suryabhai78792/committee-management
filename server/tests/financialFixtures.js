import {Committee,User} from '../models/index.js';
import {randomUUID} from 'node:crypto';
import {period,day} from '../controllers/accounting.js';

export async function initialize(ctx,installments){
    const now=new Date(),p=period(now);
    const dueDay=Math.max(5,Math.min(28,day(now)));
    await Committee.updateOne({_id:ctx.group.id},{$set:{startedAt:new Date(+now-86400000),duration:2,
        openingCash:0,liabilities:0,dueDay,financeRevision:0,electorateVersion:0,
        policies:[{from:p-1,rate:2,daily:0}]}});
    const ids=[];
    for(const [i,monthlyInstallment] of installments.entries()){
        if(!i){
            await User.updateOne({_id:ctx.member.id},{$set:{monthlyInstallment}});
            ids.push(ctx.member.id);
        }else{
            const u=await User.create({name:'Synthetic '+i,username:'fixture'+i,role:'Member',active:true,
                committee:ctx.group.id,password:randomUUID(),monthlyInstallment});
            ids.push(u.id);
        }
    }
    return ids.map((member,i)=>({member,actual:installments[i],minimum:installments[i]+'.00',
        period:p,day:day(now),principal:'0.00',operationId:randomUUID()}));
}
