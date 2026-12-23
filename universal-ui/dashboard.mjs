export const version='1.3.0';
export const products=['P01','P06','P07'];
export const themes=['coins','piggy'];
export const compatible=p=>p?.ui===version && themes.includes(p.theme) && themes.includes(p.ribbon);
export function safeDestination(value){
    if(value==='')return true;
    if(typeof value!=='string'||value.length>512||!/^https:\/\//i.test(value)||/[\s\\<>]/.test(value))return false;
    try{
        const url=new URL(value);
        return !url.username && !url.password && !url.port;
    }catch{return false}
}
export function validate(p){
    const ok=(a,fn)=>Array.isArray(a)&&a.length<=200&&new Set(a).size===a.length&&a.every(fn);
    if(!compatible(p)||!['promotion','scc'].includes(p.kind)||
       typeof p.title!=='string'||!p.title.trim()||p.title.length>90||
       typeof p.body!=='string'||p.body.length>600||!safeDestination(p.details)||
       !Number.isSafeInteger(p.order)||Math.abs(p.order)>100000||
       !Number.isSafeInteger(p.start)||p.start<0||p.start>8640000000000000||
       (p.end!==null&&(!Number.isSafeInteger(p.end)||p.end<=p.start||p.end>8640000000000000))||
       !ok(p.products,x=>products.includes(x))||!p.products.length||
       !ok(p.roles,x=>['Admin','Member'].includes(x))||!p.roles.length||
       !ok(p.committees,x=>typeof x==='string'&&/^[0-9a-f]{24}$/.test(x))||
       (p.committees.length&&(p.products.length!==1||p.products[0]!=='P01'))||
       !['draft','published','unpublished'].includes(p.state))throw Error('Invalid publication');
    return p;
}
export function active(p,now){
    return p.state==='published'&&p.start<=now&&(p.end===null||now<p.end);
}
export function eligible(p,role,committee,now=Date.now()){
    return active(p,now)&&p.products.includes('P01')&&p.roles.includes(role)&&
        (!p.committees.length||p.committees.includes(String(committee)));
}
export function priorityItems(role,loans=[],announcements=[]){
    const votes=role==='Member'?loans.filter(n=>!n.voted&&!n.approved).map(n=>({...n,kind:'vote'})):[];
    return votes.concat(['correction','committee','scc','promotion'].flatMap(kind=>
        announcements.filter(n=>n.kind===kind && n.roles?.includes(role))));
}
