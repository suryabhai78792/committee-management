import test from 'node:test';
import assert from 'node:assert/strict';
import {registerName} from '../src/utils/registerName.js';

for (const last of [' ', 'क्ष', 'श्री', 'कि', '👨‍👩‍👧']) {
    test('register preserves twelfth grapheme ' + last, () => {
        const exact = '12345678901' + last;
        assert.equal(registerName(exact),exact);
        assert.equal(registerName(exact+'a'),exact+'...');
    });
}
