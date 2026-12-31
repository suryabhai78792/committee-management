import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isLocalReview,reviewOrigin} from '../src/services/reviewLaunch.js';

test('review starts at the local HTTPS origin with a single online destination',()=>{
    const config=JSON.parse(readFileSync(new URL('../capacitor.config.json',import.meta.url)));
    const {server}=config;
    assert.equal(server.url,undefined);
    assert.equal(server.errorPath,'index.html');
    assert.equal(server.cleartext,false);
    assert.equal(config.android.allowMixedContent,false);
    assert.deepEqual(server.allowNavigation,[new URL(reviewOrigin).hostname]);
    assert.equal(isLocalReview('review',server.androidScheme+'://'+server.hostname),true);
});

test('web and remote authentication never enter local launch mode',()=>{
    for(const origin of [reviewOrigin,'http://localhost','https://localhost.invalid','https://localhost:3000']){
        assert.equal(isLocalReview('review',origin),false);
    }
    assert.equal(isLocalReview('standard','https://localhost'),false);
});
