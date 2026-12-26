import {secret,digest,policy} from './core.js';

export function mailbox({Ticket,provider,realm}){
    const ready=()=>provider && ['real','synthetic'].includes(realm)&&provider.realm===realm&&
        (realm==='real'? !provider.testOnly : process.env.NODE_ENV!=='production'&&provider.testOnly===true);
    async function send({account,purpose,to,context={}}){
        if(!ready())return false;
        const token=secret(),now=new Date(),_id=account+':'+purpose;
        const expires=new Date(+now+(purpose==='reset'?policy.reset:policy.verification));
        try{
            await Ticket.findOneAndUpdate({_id,$or:[{sent:{$lte:new Date(+now-60000)}},{sent:{$exists:false}}]},
                {$set:{account,purpose,to,context,realm,digest:digest(token),sent:now,expires}},{upsert:true});
            await provider.deliver({to,purpose,token});
            return true;
        }catch{
            await Ticket.deleteOne({_id,digest:digest(token)});
            return false;
        }
    }
    async function consume(purpose,token,tx,account){
        if(!ready()||typeof token!=='string'||!/^[\w-]{43}$/.test(token))return null;
        return Ticket.findOneAndUpdate({digest:digest(token),realm,purpose,expires:{$gt:new Date()},
            ...(account?{account}:{})},{$unset:{digest:1}},{session:tx,new:true});
    }
    return {ready,send,consume};
}
