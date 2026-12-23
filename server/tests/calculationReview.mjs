import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

// Inspect the actual browser layout. A zero-sized inline box marks the alphabetic baseline.
function inspect(){
    const rect=e=>e.getBoundingClientRect();
    const baseline=e=>{
        const probe=document.createElement('span');
        probe.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';
        e.prepend(probe);
        const y=rect(probe).bottom;
        probe.remove();
        return y;
    };
    const groups=[...document.querySelectorAll('.cream')].map(g=>{
        const card=g.closest('.card'),wall=rect(card),cs=getComputedStyle(card),s=getComputedStyle(g);
        const cells=[...g.querySelectorAll('.sub')],mid=cells.at(-1);
        const right=g.querySelector('.subtotal .value'),dash=g.querySelector('.subtotal .dash');
        const edge=card.querySelector('.metric b,.calculation > .bill-row .value,.bill-row:not(.subtotal) > .value');
        const gaps=[rect(g).left-wall.left-parseFloat(cs.borderLeftWidth),wall.right-rect(g).right-parseFloat(cs.borderRightWidth)];
        const y=[baseline(mid),baseline(right),rect(dash).bottom];
        const values=cells.map(e=>e.textContent);
        const cents=v=>Math.round(Number(v.replace(/[₹,]/g,'').replace('−','-'))*100);
        const nums=values.map(cents);
        const key=g.dataset.calculation;
        const sum=nums.slice(0,-1).reduce((a,b,i)=>i && ['capital','minusLoan','remaining'].includes(key)?a-b:a+b,0);
        const checks={
            edges:gaps.every(n=>n===0),cream:s.backgroundColor==='rgb(255, 240, 219)'&&s.padding==='0px'&&s.margin==='0px'&&s.borderRadius==='0px',
            middle:cells.length>1 && cells.every(c=>rect(c).width>0 && Math.abs(rect(c).right-rect(mid).right)<1),
            single:g.querySelectorAll('.value').length===1 && mid.getAttribute('aria-hidden')==='true' && !right.hasAttribute('aria-hidden'),
            subtotal:mid.textContent===right.textContent && rect(right).width>0 && rect(right).left>rect(mid).right,
            separator:getComputedStyle(mid).borderTopStyle==='solid' && parseFloat(getComputedStyle(mid).borderTopWidth)>0,
            connector:getComputedStyle(dash).borderBottomStyle==='dashed' && rect(dash).width>0 && rect(dash).left>=rect(mid).right && rect(dash).right<=rect(right).left,
            baseline:Math.max(...y)-Math.min(...y)<1,
            aligns:!edge || Math.abs(rect(edge).right-rect(right).right)<1,
            fit:g.scrollWidth<=g.clientWidth && [...g.querySelectorAll('.bill-row')].every(r=>r.scrollWidth<=r.clientWidth),
            arithmetic:sum===nums.at(-1),
            colors:key!=='today'||(getComputedStyle(g.querySelector('.latest .sub')).color==='rgb(9, 97, 67)' && getComputedStyle(right).color==='rgb(0, 0, 0)')
        };
        return {key,gaps,y,values,checks};
    });
    return {groups,ordinary:!document.querySelector('.metric .sub,.calculation > .bill-row .sub'),
        fit:document.documentElement.scrollWidth<=innerWidth+1,lang:document.querySelector('.cream [lang=hi]')?'both':'en'};
}
export async function verifyCalculation(page,name,keys,lang,print=false){
    const dir=resolve(process.argv[3],'..');
    const run=async suffix=>{
        const result=await page.evaluate('('+inspect.toString()+')()');
        writeFileSync(resolve(dir,name+suffix+'-v11.json'),JSON.stringify(result));
        assert.deepEqual(result.groups.map(g=>g.key),keys,name);
        assert.ok(result.ordinary && result.fit,name+' ordinary and fit');
        if(lang && keys.length)assert.equal(result.lang,lang,name);
        for(const g of result.groups)for(const [k,v] of Object.entries(g.checks))assert.ok(v,name+suffix+' '+k+' '+JSON.stringify(g));
    };
    await run('');
    if(!print)return;
    await page.cmd('Emulation.setEmulatedMedia',{media:'print'});
    try{
        await run('-print');
        assert.ok(await page.evaluate(`[...document.querySelectorAll('.financial-table th .dual')]
            .every(el=>getComputedStyle(el).minWidth==='0px' && el.scrollWidth<=el.clientWidth+1)`),name+' print headings');
        const {data}=await page.cmd('Page.printToPDF',{printBackground:true,paperWidth:8.27,paperHeight:11.69});
        const pdf=Buffer.from(data,'base64');
        assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
        assert.ok(pdf.includes(Buffer.from('%%EOF')));
        writeFileSync(resolve(dir,name+'.pdf'),pdf);
    }finally{await page.cmd('Emulation.setEmulatedMedia',{media:'screen'})}
}
