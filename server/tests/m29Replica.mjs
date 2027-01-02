// Explicit opt-in: node tests/m29Replica.mjs <local mongod executable> [isolated client dist]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';
import express from 'express';
import bcrypt from 'bcryptjs';
import { Server } from 'socket.io';
import routes from '../routes/index.js';
import { setupSocket } from '../socket/index.js';
import { User, Committee, Message, MessageReceipt } from '../models/index.js';
import { seal } from '../controllers/messageSync.js';
import { validatePage } from '../../client/src/utils/messageSync.js';

const [, , binary, dist] = process.argv;
assert(binary && existsSync(binary));
process.env.JWT_SECRET = randomUUID();
process.env.JWT_EXPIRES_IN = '30m';
const dir = mkdtempSync(join(tmpdir(), 'm29-rs-'));
const log = join(dir, 'mongo.log');
const rs = 'test' + randomUUID().replaceAll('-', '');
const host = '127.0.0.1';
const probe = createServer();
probe.listen(0, host);
await once(probe, 'listening');
const port = probe.address().port;
probe.close();
await once(probe, 'close');
const child = spawn(resolve(binary), ['--dbpath', dir, '--logpath', log,
    '--bind_ip', host, '--port', String(port), '--replSet', rs, '--oplogSize', '10',
    '--wiredTigerCacheSizeGB', '0.25', '--wiredTigerEngineConfigString','log=(file_max=2MB,prealloc=false)',
    '--setParameter', 'diagnosticDataCollectionEnabled=false',
    '--setParameter', 'minSnapshotHistoryWindowInSeconds=0', '--syncdelay', '2',
    '--setParameter', 'periodicNoopIntervalSecs=1', '--setParameter', 'oplogTruncationPointSizeMB=1'],
    { windowsHide: true, stdio: 'ignore' });
const app = express();
const http = createServer(app);
const io = new Server(http);
const uri = 'mongodb://' + host + ':' + port + '/fixture';
const init = new mongoose.mongo.MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 });
let stage = 'startup';
async function until(fn, ms = 15000) {
    const end = Date.now() + (stage==='startup'?Math.max(ms,60000):ms);
    while (Date.now() < end) {
        if (child.exitCode !== null) throw Error('mongod exited ' + child.exitCode);
        if (await fn()) return;
        await delay(100);
    }
    throw Error('timeout ' + stage);
}
function pass(label) { console.log('PASS', label); }
async function run() {
    await until(() => {
        if (!existsSync(log)) return false;
        const lines = readFileSync(log, 'utf8').split('\n').slice(0, -1).map(line => JSON.parse(line));
        return lines.some(l => l.attr?.pid === child.pid && l.attr?.port === port) &&
            lines.some(l => l.msg === 'Waiting for connections');
    });
    stage = 'initiate';
    await init.db('admin').command({ replSetInitiate: { _id: rs, members: [{ _id: 0, host: host + ':' + port }] } });
    await until(async () => (await init.db('admin').command({ hello: 1 })).isWritablePrimary);
    await mongoose.connect(uri, { replicaSet: rs, serverSelectionTimeoutMS: 5000 });
    await Promise.all(Object.values(mongoose.models).map(m => m.init()));
    pass('IN07 fresh private directory, PID, port, primary and model indexes');
    stage = 'fixtures';
    app.set('io', io);
    app.locals.reviewV3=process.argv.includes('--review-v3');
    setupSocket(io);
    app.use(express.json());
    app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
    let historyGets = 0;
    app.get('/api/messages', (req, res, next) => { historyGets++; next(); });
    if(process.argv[4]==='CFD13' && process.argv.includes('--queue')){
        const {installFaults}=await import('./verifyFinancialQueue.mjs');
        installFaults(app);
    }
    app.use('/api', routes);
    let lastCode;
    app.use((err, req, res, next) => {
        lastCode = err.code;
        res.status(500).json({ error: err.name, code: err.code });
    });
    if (dist) {
        app.use(express.static(resolve(dist)));
        app.get(/.*/, (req, res) => res.sendFile(resolve(dist, 'index.html')));
    }
    http.listen(0, host);
    await once(http, 'listening');
    const origin = 'http://' + host + ':' + http.address().port;
    const password = randomUUID();
    const hash = await bcrypt.hash(password, 5);
    async function account(name, committee) {
        const role = committee ? 'Member' : 'Admin';
        return User.create({ name, username: name, password: hash, role, committee });
    }
    const admin = await account('admin');
    const group = await Committee.create({ name: 'fixture', admin: admin._id });
    const member = await account('member', group._id);
    const other = await account('other');
    await Committee.create({ name: 'second', admin: other._id });
    const committeeId = group.id;
    async function api(auth, path, body, expected = 200, method = body ? 'POST' : 'GET') {
        const response = await fetch(origin + '/api/' + path, {
            method, headers: { ...(auth?.scope && {'X-Committee-Id':auth.scope}), 'content-type': 'application/json', ...(auth && { authorization: 'Bearer ' + auth.token }) },
            body: JSON.stringify(body), signal: AbortSignal.timeout(45000)
        });
        const data = await response.json().catch(()=>({}));
        const cookie=response.headers.get('set-cookie');
        if(cookie)Object.defineProperty(data,'fixtureCookie',{value:cookie.split(';')[0]});
        assert.equal(response.status, expected, path + ' HTTP ' + response.status + ' db=' + data.code);
        return data;
    }
    const rawLogin = user => api(null, 'auth/login', { username: user.username, role: user.role, password });

    async function enrollFixture(auth, currentPassword = password) {
        assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
        assert.equal(auth.enroll, true);
        await api(auth, 'summary', undefined, 401);
        return api(auth, 'auth/pin', {
            pin: '493681',
            confirm: '493681',
            password: currentPassword
        });
    }

    const login = async user => enrollFixture(await rawLogin(user));
    const [a, b, c, b2] = await Promise.all([admin, member, other, member].map(login));
    const {testingQuota}=await import('./testingQuota.js');
    const enableQuota=admins=>app.locals.committeeLimitProvider=testingQuota({
        enabled:true,admins,connection:mongoose.connection,replica:rs});
    const {MockEmailProvider}=await import('./mockEmail.js');
    const mail=app.locals.authMail=new MockEmailProvider();
    async function provision(auth,fields,status=200){
        const email=fields.username+'@example.invalid';
        const {password:chosen,...rest}=fields;
        await api(auth,'members',{...rest,email,address:'Synthetic address',mobile:rest.mobile||'0000000000'},202);
        const activation=await api(null,'auth/complete',{purpose:'invite',token:mail.last(email,'invite'),
            password:chosen,confirm:chosen},status);
        return {member:{id:activation.id,email}};
    }
    if(app.locals.reviewV3&&process.argv.includes('--consent')){
        enableQuota([admin.id,other.id]);
        return (await import('./v3Review.mjs')).verify({a,b,c,admin,other,app,origin,until,group,member,api,login,password,rawLogin});
    }
    if(process.argv.includes('--v22'))return (await import('./v22Review.mjs')).verify({a,b,origin,until,api,member,group,login,account});
    if(process.argv.includes('--ua')){
        stage='UA';
        enableQuota([admin.id,other.id]);
        return (await import('./uaReview.mjs')).verify({admin,other,group,member,app,api,a,b,b2,c,mail,password,origin,until,login,rawLogin,enrollFixture,provision});
    }
    if(process.argv.includes('--membership')){
        stage='membership';
        const fresh=await login(await account('fresh'));
        enableQuota([admin.id,fresh.user.id]);
        return (await import('./membershipReview.mjs')).verify({app,api,a,b,c,fresh,origin,until,password,login,rawLogin,enrollFixture,group,member,provision,mail});
    }
    if(process.argv[4]==='CFD13' && process.argv.includes('--v21')){
        stage='UIR13V21';
        const fresh=await login(await account('fresh'));
        return (await import('./v21Review.mjs')).verify({app,api,a,b,c,fresh,origin,until,password,login,provision});
    }
    if(process.argv[4]==='Quota'){
        stage='Quota';
        const {verify}=await import('./quotaReview.mjs');
        const fresh=await login(await account('fresh'));
        enableQuota([admin.id,other.id,fresh.user.id]);
        return verify({a,b,c,group,api,origin,until,uri,rs,password,fresh});
    }
    enableQuota([admin.id,other.id]);
    if(process.argv[4]==='CFD13' && process.argv.includes('--atomic')){
        stage='C10.03';
        const {verifyAtomic}=await import('./verifyAtomic.mjs');
        return verifyAtomic({a,b,c,group,member,api,uri,rs,password});
    }
    if (/^C(05|06|07|11)\.0[123]$/.test(process.argv[4]) || ['CFD','CFD13'].includes(process.argv[4])) {
        stage = process.argv[4];
        const {run} = await import('./' + stage + '.test.js');
        return run({a,b,c,b2,admin,other,member,group,api,login,origin,io,until,password,app,dir});
    }
    if (process.argv[4] === '--account-api') {
        stage = 'account API';
        const { testAccounts } = await import('./accountApi.mjs');
        return testAccounts({ a, b, c, b2, member, group, password, api, io, until, origin, enrollFixture });
    }
    const send = (auth, body, clientMessageId = randomUUID(), code = 201) =>
        api(auth, 'messages', { body, clientMessageId }, code);
    const sync = async (cursor, extra = {}) => {
        const data = await api(a, 'messages/sync', { committeeId, cursor, ...extra });
        assert(validatePage(data, ['messages', admin.id, a.sessionId, 'Admin', committeeId]));
        return data;
    };
    if (dist) {
        stage = 'browser';
        const { browser } = await import('./m29Devices.mjs');
        return browser({ origin, a, b, b2, c, api, send, until, group, member, io, password, historyGets: () => historyGets });
    }
    stage = 'rollback';
    const db = mongoose.connection.db;
    const collMod = validator => db.command({ collMod: MessageReceipt.collection.name, validator });
    await collMod({ user: { $ne: member._id } });
    await send(a, 'abort', 'abort', 500);
    assert.equal(lastCode, 121);
    assert.equal(await Message.countDocuments(), 0);
    assert.equal(await MessageReceipt.countDocuments(), 0);
    await collMod({});
    pass('IN07 receipt validator rejection rolls back message and receipts');
    stage = 'race';
    const race = await Promise.all(Array.from({ length: 6 }, async () => {
        const response = await fetch(origin + '/api/messages', { method: 'POST',
            headers: { authorization: 'Bearer ' + a.token, 'content-type': 'application/json' },
            body: JSON.stringify({ body: 'race', clientMessageId: 'one' }) });
        return [response.status, (await response.json()).message?._id];
    }));
    assert.deepEqual(race.map(r => r[0]).sort(), [200,200,200,200,200,201]);
    const id = race[0][1];
    assert(id && race.every(r => r[1] === id));
    await send(a, 'different', 'one', 409);
    for (const Model of [Message, MessageReceipt]) {
        assert.equal(await Model.countDocuments(), 1);
        const { _id, ...row } = await Model.findOne().lean();
        await assert.rejects(Model.collection.insertOne(row), { code: 11000 });
    }
    pass('IN02 IN07 concurrent six POSTs, 409 and both real unique constraints');
    stage = 'receipts';
    const history = await api(a, 'messages');
    assert(history.cursor);
    assert.equal((await api(b, 'notifications')).unreadMessages, 1);
    const ack = (auth, field) => api(auth, 'messages/receipts', { committeeId, [field]: [id] });
    await ack(b, 'delivered');
    assert.equal((await ack(a, 'summary')).statuses[0].status, 'Delivered');
    await Promise.all([ack(b, 'read'), ack(b2, 'read')]);
    const info = () => api(a, 'messages/' + id + '/info', { committeeId });
    const first = await info();
    assert.equal(first.recipients.length, 1);
    const r = first.recipients[0];
    assert(r.userId === member.id && r.deliveredAt && r.readAt >= r.deliveredAt);
    await ack(b2, 'delivered');
    assert.deepEqual(await info(), first);
    assert.equal((await api(b, 'notifications')).unreadMessages, 0);
    await api(b, 'messages/' + id + '/info', { committeeId }, 404);
    await api(c, 'messages/receipts', { committeeId, read: [id] }, 403);
    await api(null, 'messages', undefined, 401);
    pass('IN03 IN06 delivery, simultaneous reads, unread, scoped info and authorization');
    stage = 'receipt stream';
    const delta = await sync(history.cursor);
    assert(!delta.fallback && delta.statuses.some(s => s.messageId === id && s.status === 'Read'));
    pass('IN04 real stream includes receipt change');
    stage = 'history';
    const base = { committee: group._id, sender: member._id, type: 'group', createdAt: new Date() };
    await Message.collection.insertOne({ ...base, type: 'private', body: 'excluded' });
    await Message.collection.insertMany(Array.from({ length: 503 }, (_, i) => ({ ...base, body: 'row' + i })));
    const rows = (await api(b, 'messages')).messages;
    assert.equal(rows.length, 500);
    assert.equal(rows[0].body, 'row3');
    assert.equal((await api(c, 'messages')).messages.length, 0);
    const older = await api(a, 'messages/sync', { committeeId, before: { id: rows[0]._id, createdAt: rows[0].createdAt } });
    assert.deepEqual(older.messages.map(m => m.body), ['race','row0','row1','row2']);
    pass('IN01 IN06 IN08 latest 500, tied timestamps, older page, tenant/private exclusion');
    stage = 'resume';
    const page = await sync(delta.cursor);
    assert(page.more && !page.fallback);
    const live = await send(b, 'live');
    const ids = new Set(page.messages.map(m => m._id));
    let next = await sync(page.cursor, { begin: true });
    for (let i = 0; i < 10; i++) {
        assert(!next.fallback);
        next.messages.forEach(m => ids.add(m._id));
        if (!next.more) break;
        next = await sync(next.cursor);
    }
    assert(!next.more && ids.has(live.message._id));
    assert.equal(ids.size, 504);
    pass('IN04 IN07 interrupted stream and live insert across pages');
    stage = 'fallback';
    const journal = init.db('local').collection('oplog.rs');
    const boundary = (await journal.findOne({}, { sort: { $natural: -1 } })).ts;
    const expired = seal([admin.id, 'Admin', a.sessionId, committeeId],
        { position: { startAtOperationTime: boundary } });
    const padding = db.collection('retentionFixture');
    for (let i = 0; i < 32; i++) await padding.insertOne({ data: Buffer.alloc(1024 * 1024) });
    await init.db('admin').command({ fsync: 1 });
    let cycles = 0;
    await until(async () => {
        if (++cycles % 50 === 0) {
            const stats = await init.db('local').command({ collStats: 'oplog.rs' });
            const status = await init.db('admin').command({ serverStatus: 1 });
            console.log('journal bytes', stats.size, stats.maxSize, status.oplogTruncation,
                status.storageEngine.oldestRequiredTimestampForCrashRecovery, boundary);
            await padding.insertOne({ data: Buffer.alloc(1024 * 1024) });
            await init.db('admin').command({ fsync: 1 });
        }
        return (await journal.findOne({}, { sort: { $natural: 1 } })).ts.compare(boundary) > 0;
    }, 145000);
    assert((await sync(expired, { begin: true })).fallback);
    next = await sync('invalid');
    assert(next.fallback);
    const replay = await send(b, 'snapshot-overlap');
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
        next.messages.forEach(m => seen.add(m._id));
        if (!next.more) break;
        next = await sync(next.cursor);
    }
    assert(!next.more && seen.has(replay.message._id));
    assert.equal(seen.size, 506);
    pass('IN04 expired and invalid checkpoints, snapshot and replay');
    stage = 'session';
    await api(b2, 'auth/sessions/' + b.sessionId, undefined, 200, 'DELETE');
    await api(b, 'messages', undefined, 401);
    await api(b2, 'auth/logout', {});
    await api(b2, 'messages', undefined, 401);
    pass('IN05 revoke and logout reject stale HTTP');
}
try { await run(); }
catch (err) {
    console.error('FAIL', stage, err.name, err.code, err.message.slice(0, 180), err.stack.split('\n').find(s => s.includes('.mjs:')));
    process.exitCode = 1;
} finally {
    await io.close();
    await init.close();
    await mongoose.disconnect();
    if (child.exitCode === null) {
        const stopped = once(child, 'exit');
        child.kill();
        await stopped;
    }
    console.log('Closed isolated processes');
}
