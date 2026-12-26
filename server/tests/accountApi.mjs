// Only invoked by m29Replica against a fresh synthetic database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import { User, Session } from '../models/index.js';

const { io: connect } = createRequire(new URL('../../client/package.json', import.meta.url))('socket.io-client');
const credentials = password => ({ password, confirmPassword: password });
const checkSafe = user => assert(user && !Object.hasOwn(user, 'password') && !Object.hasOwn(user, 'confirmPassword'));

export async function testAccounts({ a, b, b2, c, member, group, api, password, origin, enrollFixture }) {
    const next = randomUUID();
    const change = (auth,currentPassword,password,expected=200,confirm=password) =>
        api(auth,'auth/change-password',{currentPassword,password,confirm},expected);
    const login = (value, expected = 200, username = 'member', role = 'Member') =>
        api(null, 'auth/login', { username, password: value, role }, expected);
    const edit = (auth, body, expected = 200, id = member.id) => api(auth, 'members/' + id, body, expected, 'PUT');
    checkSafe(a.user);
    checkSafe(b.user);
    await login(password, 401, 'member', 'Admin');
    await edit(null, credentials(next), 401);
    await edit(b, credentials(next), 403);
    await edit(c, credentials(next), 403);
    await edit(a, credentials(next), 403, a.user.id);
    console.log('PASS T04 unauthenticated, Member, foreign Admin, Admin target and incorrect role rejected');

    for (const body of [{ password: next }, { confirmPassword: next }, credentials(''), credentials('short'),
        credentials(12345678), credentials('        '), credentials('अ'.repeat(25)),
        { ...credentials(next), confirmPassword: randomUUID(), name: 'must not change' }]) {
        await edit(a, body, 403);
    }
    assert.equal((await User.findById(member.id)).name, 'member');
    await edit(a, { name: 'Unauthorized name' },403);
    await change(b,'wrong-current',next,400);
    await change(b,password,'short',400);
    await change(b,password,next,400,'mismatch');
    await api(b, 'auth/me');
    console.log('PASS T05 missing, invalid, overlong and mismatched passwords rejected, unauthorized identity edit denied and session preserved');

    const peer = await User.create({ name: 'peer', username: 'peer', role: 'Member',
        committee: group._id, password: await bcrypt.hash(password, 5) });
    const unrelated = await enrollFixture(await login(password,200,peer.username));
    const sockets = [];
    const open = async auth => {
        const socket = connect(origin, { transports: ['websocket'], forceNew: true, reconnection: false,
            auth: { token: auth.token } });
        sockets.push(socket);
        await once(socket, 'socket:ready', { signal: AbortSignal.timeout(8000) });
        return socket;
    };
    try {
        const [first, second, other] = await Promise.all([b, b2, unrelated].map(open));
        const validator = rule => Session.db.db.command({ collMod: Session.collection.name, validator: rule });
        await validator({ revokedAt: null });
        await change(b,password,next,500);
        await validator({});
        assert(await bcrypt.compare(password, (await User.findById(member.id).select('+password')).password));
        assert(first.connected && second.connected);
        await api(b2, 'auth/me');
        console.log('PASS T07 revocation write failure rolls back credential and keeps sockets');

        // Hold an actual successful comparison before creating the racing login session.
        const compared = Promise.withResolvers();
        const resume = Promise.withResolvers();
        const original = bcrypt.compare; let held=false;
        bcrypt.compare = async (...args) => {
            const ok = await original(...args);
            if (ok && !held) { held=true; compared.resolve(); await resume.promise; }
            return ok;
        };
        const stale = login(password, 401);
        const timer = setTimeout(() => compared.reject(Error('comparison did not run')), 8000);
        const revoked = [first, second].map(s => once(s, 'session:revoked', { signal: AbortSignal.timeout(10000) }));
        try {
            await compared.promise;
            const result = await change(b,password,next);
            assert.equal(result.signIn,true);
        } finally {
            clearTimeout(timer);
            bcrypt.compare = original;
            resume.resolve();
        }
        await stale;
        await Promise.all(revoked);
        assert.equal(await Session.countDocuments({ user: member._id, revokedAt: null }), 0);
        const stored = await User.findById(member.id).select('+password');
        assert(await bcrypt.compare(next, stored.password));
        assert.equal(bcrypt.getRounds(stored.password), 12);
        console.log('PASS T03 T08 bcrypt cost 12, stale login paused across reset rejected');
        for (const auth of [b, b2]) await api(auth, 'auth/me', undefined, 401);
        assert(!first.connected && !second.connected);
        console.log('PASS T07 two target sockets disconnected and sessions denied');
        await login(password, 401);
        const fresh = await enrollFixture(await login(next),next);
        await api(fresh, 'messages');
        console.log('PASS T06 old password rejected, new login and messaging accepted');
        const final = randomUUID();
        await edit(a,{...credentials(final),name:'edited'},403);
        await change(fresh,next,final);
        await api(fresh, 'auth/me', undefined, 401);
        assert.equal((await login(final)).user.name,'member');
        console.log('PASS T03 Admin reset denied, self password change revokes prior session');
        for (const auth of [a, c, unrelated]) await api(auth, 'auth/me');
        assert(other.connected);
        console.log('PASS T09 other Member socket, sessions and both Admin sessions preserved');
        const limited = await fetch(origin + '/api/auth/login', {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
        });
        assert.equal(limited.status, 429);
        assert(Number(limited.headers.get('retry-after')) > 0);
        console.log('PASS T02 actual login limiter returns 429 with Retry-After');
    } finally {
        sockets.forEach(socket => socket.close());
    }
}
