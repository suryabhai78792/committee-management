import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loginError, validateLogin } from '../src/utils/loginFeedback.js';

test('T02 credential errors do not echo the server response or distinguish account existence', () => {
    const invalid = loginError({ response: { status: 401, data: { message: 'private detail' } } });
    assert.match(invalid, /selected role/);
    assert(!invalid.includes('private detail'));
    assert.equal(invalid, loginError({ response: { status: 403 } }));
});
test('T02 network, timeout, throttling and unavailable service feedback', () => {
    assert.match(loginError({ code: 'ERR_NETWORK' }), /connection/);
    for (const code of ['ECONNABORTED', 'ETIMEDOUT']) assert.match(loginError({ code }), /timed out/);
    assert.match(loginError({ response: { status: 429, data: 'rate limited' } }), /Too many/);
    for (const status of [500, 502, 503]) assert.match(loginError({ response: { status } }), /unavailable/);
    assert.match(loginError({ name: 'QuotaExceededError' }), /storage/);
});
test('T01 invalid, partial and role-mismatched responses fail before persistence', () => {
    const data = { token: randomUUID(), sessionId: randomUUID(), expiresAt: new Date(Date.now()+60000).toISOString(),
        user: { id: 'a'.repeat(24), role: 'Member' } };
    validateLogin(data, 'Member');
    for (const invalid of [null, '<html>', {}, { ...data, user: null }, { ...data, token: '' },
        { ...data, expiresAt: 'bad' }, { ...data, sessionId: '' }]) {
        assert.throws(() => validateLogin(invalid, 'Member'), { code: 'INVALID_LOGIN_RESPONSE' });
    }
    assert.throws(() => validateLogin(data, 'Admin'), { code: 'INVALID_LOGIN_RESPONSE' });
    assert.match(loginError({ code: 'INVALID_LOGIN_RESPONSE' }), /Unexpected/);
});
