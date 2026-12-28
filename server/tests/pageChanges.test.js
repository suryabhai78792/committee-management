import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {acceptChange,invalidatePages,matchesChange,resourceFor} from '../../client/src/services/pageChanges.js';

const {QueryClient,QueryObserver}=createRequire(new URL('../../client/package.json',import.meta.url))('@tanstack/react-query');
const scope=['page','u','Admin','session','A',1];
const key=(path,filters={})=>[...scope,path,filters];
const event={committeeId:'A',resource:'deposits',eventId:'d',period:{year:2026,month:12}};

test('bounded hint history rejects duplicate, unknown and foreign hints without poisoning the next scope',()=>{
    const seen=new Set();
    assert.equal(acceptChange(seen,event,'B'),false);
    assert.equal(acceptChange(seen,{...event,resource:'constructor'},'A'),false);
    assert.equal(acceptChange(seen,event,'A'),true);
    assert.equal(acceptChange(seen,event,'A'),false);
    for(let n=0;n<300;n++)assert.ok(acceptChange(seen,{...event,eventId:String(n)},'A'));
    assert.equal(seen.size,256);
});

test('mutation dependencies include repayments through deposits, reports and scoped notifications',()=>{
    for(const path of ['/loans/overview','/history','/members/u','/summary','/deposits'])
        assert.ok(matchesChange(key(path,event.period),event));
    assert.ok(!matchesChange(key('/deposits',{year:2025,month:12}),event));
    for(const path of ['/members','/bulletins','/committee'])assert.ok(!matchesChange(key(path),event));
    assert.ok(matchesChange(key('/bulletins'),{resource:'notifications'}));
    for(const resource of ['deposits','loans'])assert.ok(matchesChange(key('/bulletins',{history:'1'}),{resource}));
    assert.ok(matchesChange(key('/summary'),{resource:resourceFor('/corrections/x/apply',true)}));
    assert.ok(matchesChange(key('/committee/expenses'),{resource:resourceFor('/committee/expenses')}));
    assert.ok(matchesChange(key('/members/u'),{resource:'members'}));
    assert.ok(matchesChange(key('/summary'),{resource:'loans'}));
    assert.ok(!matchesChange(key('/summary'),{resource:'assessments'}));
});

test('aborted preload cannot overwrite fresh data or invalidate another role, user, session, committee or ticket',async()=>{
    const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    const queryKey=key('/summary',event.period);
    const others=scope.slice(1).map((_,i)=>queryKey.map((v,n)=>n===i+1?'different':v));
    for(const k of others)client.setQueryData(k,'untouched');
    let finish,signal;
    const read=client.prefetchQuery({queryKey,queryFn:ctx=>{
        signal=ctx.signal;
        return new Promise(resolve=>{finish=resolve});
    }});
    const pending=new Set();
    invalidatePages(client,scope,event,pending);
    assert.ok(signal.aborted);
    assert.equal(pending.size,0);
    assert.ok(client.getQueryState(queryKey).isInvalidated);
    client.setQueryData(queryKey,'fresh');
    finish('late');
    await read;
    assert.equal(client.getQueryData(queryKey),'fresh');
    for(const k of others)assert.equal(client.getQueryState(k).isInvalidated,false);
    const observer=new QueryObserver(client,{queryKey,staleTime:30000});
    const unsubscribe=observer.subscribe(()=>{});
    invalidatePages(client,scope,event,pending);
    invalidatePages(client,scope,undefined,pending);
    assert.equal(pending.size,1);
    unsubscribe();
    client.clear();
    assert.equal(client.getQueryCache().getAll().length,0);
});
