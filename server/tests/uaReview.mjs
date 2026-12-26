import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Session,User,Committee} from '../models/index.js';
import {Ticket} from '../controllers/accountSecurity.js';

export async function verify(ctx){
    const {api,a,b,c,member,group,b2,origin,mail,password,login,rawLogin,enrollFixture,provision}=ctx;
    const pin='493681';
    const call=async(path,auth,body={},cookie=auth?.fixtureCookie)=>{
        const r=await fetch(origin+'/api/auth/'+path,{method:'POST',headers:{
            'content-type':'application/json','X-UA':'1',...(cookie?{cookie}:{}),
            ...(auth?.token?{authorization:'Bearer '+auth.token}:{})},body:JSON.stringify(body)});
        return {...await r.json().catch(()=>({})),status:r.status,fixtureCookie:r.headers.get('set-cookie')?.split(';')[0]};
    };
    if(process.argv.includes('--browser'))return (await import('./uaBrowser.mjs')).verify(ctx);
    await api(a,'members/'+member.id,{password,confirmPassword:password},403,'PUT');
    await api(a,'members/'+member.id,{name:'Direct'},403,'PUT');
    await api(a,'members',{password},403);
    const renewed=await call('renew',b);
    assert.equal(renewed.status,200);
    assert.equal((await call('renew',b)).status,401);
    await api(renewed,'auth/me',undefined,401);
    assert.equal((await call('pin',b2,{pin:'123456',confirm:'123456',password})).status,400);
    const secured=await call('pin',b2,{pin,confirm:pin,password});
    assert.equal(secured.status,200);
    await api(b2,'auth/me',undefined,401);
    assert.equal((await call('pulse',secured,{state:'lock'})).status,204);
    await api(secured,'summary',undefined,401);
    const unlock=(s,val)=>call('renew',null,{pin:val},s.fixtureCookie);
    assert.equal((await unlock(secured)).status,423);
    const opened=await unlock(secured,pin);
    assert.equal(opened.status,200);
    await Session.updateOne({sessionId:opened.sessionId},{$set:{activeUntil:new Date(0)}});
    await api(opened,'auth/me',undefined,401);
    const other=await login(member);
    const attempts=await Promise.all([1,2,3].map(()=>unlock(opened,'397821')));
    assert.deepEqual(attempts.map(r=>r.status).sort(),[401,423,423]);
    assert.equal((await unlock(opened,pin)).status,401);
    await api(other,'auth/me');
    console.log('PASS rotation, replay, lock, PIN concurrency, deadline and isolation');

    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);

    let limited = false;
    for (let i = 0; i < 31; i++) {
        const result = await call('complete', null, {});
        if (result.status === 429) {
            limited = true;
            break;
        }
        assert.equal(result.status, 400);
    }
    assert.equal(limited, true);
    console.log('PASS security request rate limit');
    console.log('Waiting 65 seconds for security window reset');
    await new Promise(resolve => setTimeout(resolve, 65000));
    const email='member@example.invalid';
    await api(other,'auth/verify-email',{email,currentPassword:password},202);
    const verify=mail.last(email,'verify');
    assert.ok(verify);
    await api(null,'auth/complete',{purpose:'old',token:verify},400);
    await api(null,'auth/complete',{purpose:'verify',token:verify});
    await api(null,'auth/complete',{purpose:'verify',token:verify},400);
    const known=await api(null,'auth/forgot',{email},202);
    assert.deepEqual(await api(null,'auth/forgot',{email:'unknown@example.invalid'},202),known);
    const reset=mail.last(email,'reset'),next=randomUUID();
    const body={purpose:'reset',token:reset,password:next,confirm:next};
    await Ticket.updateOne({purpose:'reset'},{$set:{expires:new Date(0)}});
    await api(null,'auth/complete',body,400);
    await Ticket.deleteMany({purpose:'reset'});
    await api(null,'auth/forgot',{email},202);
    body.token=mail.last(email,'reset');
    await api(null,'auth/complete',body);
    await api(other,'auth/me',undefined,401);
    await api(null,'auth/login',{
        username:email,password,role:'Member'
    },401);
    await api(null,'auth/complete',body,400);
    const verified=await enrollFixture(await api(null,'auth/login',{username:email,password:next,role:'Member'}),next);
    assert.equal(verified.user.id,member.id);
    const newEmail='new@example.invalid';
    await api(verified,'auth/verify-email',{email:newEmail,currentPassword:next},202);
    assert.equal(mail.last(newEmail,'next'),undefined);
    await api(null,'auth/complete',{purpose:'old',token:mail.last(email,'old')},202);
    await api(null,'auth/complete',{purpose:'next',token:mail.last(newEmail,'next')});
    await api(verified,'auth/me',undefined,401);
    const memberAuth=await enrollFixture(await api(null,'auth/login',{username:member.id,password:next,role:'Member'}),next);
    assert.equal(memberAuth.user.email,newEmail);
    const changed=randomUUID();
    const p={password:changed,confirm:changed,currentPassword:'incorrect'};
    await api(memberAuth,'auth/change-password',p,400);
    await api(memberAuth,'auth/change-password',{...p,currentPassword:next});
    await api(memberAuth,'auth/me',undefined,401);
    console.log('PASS mock email verification, recovery, expiry, replay, email change, password revocation');
    const created=await provision(a,{username:'second',name:'New',password,monthlyInstallment:100});
    const activated=await rawLogin({role:'Member',username:created.member.email});
    assert.ok(activated.enroll);
    await api(activated,'summary',undefined,401);
    const enrolled=await call('pin',activated,{password,pin,confirm:pin});
    await api(enrolled,'members/me');
    const voter=await enrollFixture(await api(null,'auth/login',{username:member.id,password:changed,role:'Member'}),changed);
    const second=await Committee.findOne({admin:ctx.other.id});
    const alias=await User.create({role:'Member',accountRef:member.id,name:'Old',username:randomUUID(),password:'disabled',committee:second.id});
    await User.updateOne({_id:member.id},{$set:{sharedLogin:true}});
    const linked={...voter,scope:second.id},local={...voter,scope:group.id};
    const post=(auth,action,id,status=200)=>api(auth,'identity',{action,id},status);
    const create=()=>api(a,'identity',{action:'create',member:member.id,changes:{name:'Updated'}});
    const {id}=await create();
    await post(local,'vote',id);
    await post(local,'vote',id,409);
    await post(a,'apply',id,409);
    await post(linked,'vote',id);
    await post(a,'apply',id,409);
    await post(local,'consent',id);
    await post(c,'apply',id,409);
    await post(a,'apply',id);
    assert.equal((await User.findById(alias.id)).name,'Updated');
    const stale=await create();
    await api(a,'members/'+created.member.id,{active:false},200,'PUT');
    await post(local,'vote',stale.id,409);
    await post(a,'cancel',stale.id);
    console.log('PASS verified invitation, enrollment, independent thresholds, consent, stale roster and direct denial');
}
