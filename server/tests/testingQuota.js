// Only imported by disposable replica bootstraps. No application env switch.
export function testingQuota({enabled,admins,connection,replica}={}){
    const ids=new Set(Array.isArray(admins)?admins.map(String):[]);
    const valid=enabled===true && ids.size>0 && [...ids].every(id=>/^[a-f0-9]{24}$/.test(id)) &&
        /^test[a-f0-9]{32}$/.test(replica);
    return Object.freeze({async resolve({resource,owner,committee},session){
        if(!valid || ![undefined,'test','development'].includes(process.env.NODE_ENV) ||
            !ids.has(String(owner)) || connection?.name!=='fixture' ||
            connection.host!=='127.0.0.1' || connection.readyState!==1 ||
            connection.getClient().options.replicaSet!==replica)return 0;
        if(resource==='committee')return 5;
        if(resource!=='member'||!committee)return 0;
        const owned=await connection.model('Committee').find({admin:owner}).distinct('_id').session(session??null);
        if(!owned.some(id=>String(id)===String(committee)))return 0;
        const other=owned.filter(id=>String(id)!==String(committee));
        const used=await connection.model('User').countDocuments({role:'Member',committee:{$in:other}}).session(session??null);
        return Math.max(0,Math.min(15,75-used));
    }});
}
