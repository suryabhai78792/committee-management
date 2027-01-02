import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const server=await createServer({envFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
    const {FinancialCalculation}=await server.ssrLoadModule('/src/components/FinancialCalculation.jsx');
    const {LanguageProvider}=await server.ssrLoadModule('/src/components/Language.jsx');
    for(const mode of ['both','en']){
        Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>mode}});
        const bill={installment:'0.00',basis:'0.00',rate:2,charge:'0.00',arrears:[],fine:'0.00',daily:'0.00',late:0,minimum:'0.00'};
        const html=renderToStaticMarkup(createElement(LanguageProvider,null,createElement(FinancialCalculation,{bill,embedded:true})));
        assert.equal(html.match(/class="value">₹0</g)?.length,4);
        assert.equal(html.includes('lang="hi"'),mode==='both');
        for(const label of ['Current installment','Interest on','Fine ·','Minimum payable'])assert.ok(html.includes(label));
        console.log('PASS zero calculation',mode);
    }
} finally {await server.close()}
