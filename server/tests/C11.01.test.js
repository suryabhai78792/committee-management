import {profiles,choose,ready} from './C07.01.test.js';
import assert from 'node:assert/strict';
export const count=(path,params={})=>{
    const expected=new URLSearchParams(params);
    expected.sort();
    return `performance.getEntriesByType("resource").filter(x=>{
        const url=new URL(x.name);
        url.searchParams.sort();
        return url.pathname===${JSON.stringify('/api/'+path)}
            && url.searchParams.toString()===${JSON.stringify(expected.toString())};
    }).length`;
};
export const go=(p,path)=>p.evaluate('document.querySelector("a[href=\\\"'+path+'\\\"]").click()');
export async function run(ctx){
    await profiles(ctx,async ([p,q,r],[A,B,C])=>{
        await p.wait(count('members')+'===1','bounded preload');

        const now=new Date(Date.now()+19800000);
        const period={
            year:now.getUTCFullYear(),
            month:now.getUTCMonth()+1
        };

        await p.wait(count('history')+'===1','preload completed');

        for(const [endpoint,params] of [
            ['committee',{}],
            ['summary',{}],
            ['bulletins',{}],
            ['deposits',period],
            ['summary',period],
            ['members',{}],
            ['history',{}]
        ]){
            const actual=await p.evaluate(count(endpoint,params));
            console.log('API COUNT',endpoint,JSON.stringify(params),actual);
            assert.equal(actual,1,'Unexpected request count: '+endpoint+' '+JSON.stringify(params));
        }

        console.log('PASS exact Admin preload counts and committee cache reuse');
        await go(p,'/members');
        await p.wait('location.pathname==="/members"','members tab');
        await go(p,'/');
        await ready(p,A);
        for(const path of ['summary','members']) assert.equal(await p.evaluate(count(path)),1);
        // Accelerate only the unused page GC timer, leaving staleTime and network time intact.
        await p.evaluate(`(()=>{const delay=window.setTimeout;
          window.setTimeout=(fn,ms,...args)=>delay(fn,ms===300000?50:ms,...args)})()`);
        await go(p,'/members');
        await p.wait('location.pathname==="/members"','cache eviction start');
        await new Promise(resolve=>setTimeout(resolve,350));
        await go(p,'/');
        await ready(p,A);
        await p.wait(count('summary')+'===2','unused summary evicted');
        await p.evaluate('history.pushState({},"","/settings");dispatchEvent(new PopStateEvent("popstate"))');
        await p.wait('document.querySelector("main .card input")','creation form');
        await p.evaluate('document.querySelector("main .card input").focus()');
        await p.cmd('Input.insertText',{text:'Fourth'});
        await p.wait('document.querySelector("main .card button:enabled")','create enabled');
        await p.evaluate('document.querySelector("main .card button:enabled").click()');
        await p.wait('document.querySelector("select[aria-label=Committee]").options.length===5','four owned committees');
        const previous=await p.evaluate(count('summary'));
        await choose(p,B);
        await p.evaluate('history.pushState({},"","/");dispatchEvent(new PopStateEvent("popstate"))');
        await ready(p,B);
        await p.wait(count('summary')+'>'+previous,'new scope');
        await p.evaluate('document.querySelector("[aria-label=Profile]").click()');
        await p.wait('document.querySelector(".logout")','logout');
        await p.evaluate('document.querySelector(".logout").click()');
        await p.wait('document.querySelector(".login-card") && !localStorage.getItem("committee_token") && !Object.keys(sessionStorage).some(k=>k.startsWith("selection:"))','private cleanup');
        console.log('PASS bounded preload, warm members/home dedup, cold switch and logout');
    });
}
