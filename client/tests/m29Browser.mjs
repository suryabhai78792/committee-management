// Run from client with Chrome installed. No application server or external API.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const bundle = await build({
    entryPoints: ['tests/m29Fixture.jsx'], bundle: true, write: false, jsx: 'automatic',
    plugins: [{ name: 'synthetic-feed', setup(builder) {
        builder.onResolve({ filter: /\/MessageContext$/ }, () => ({ path: 'fixture', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
            contents: 'export const useMessages = () => window.fixtureFeed'
        }));
    } }]
});
const js = bundle.outputFiles[0].contents;
const css = readFileSync('src/styles.css', 'utf8') + '\n' + readFileSync('src/messaging.css', 'utf8');
const path = '/' + randomUUID();
const result = Promise.withResolvers();
const server = createServer((req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'");
    if (req.url === path) return res.end('<!doctype html><link rel="stylesheet" href="/styles"><div id="root"></div><script src="/app"></script>');
    if (req.url === '/app') { res.setHeader('Content-Type', 'application/javascript'); return res.end(js); }
    if (req.url === '/styles') { res.setHeader('Content-Type', 'text/css'); return res.end(css); }
    if (req.url === path + '/result' && req.method === 'POST') {
        let status = '';
        req.on('data', chunk => { status += chunk.toString().slice(0, 160); });
        req.on('end', () => {
            res.end('ok');
            console.log(status);
            if (status === 'PASS') result.resolve();
            if (status.startsWith('FAIL')) result.reject(Error(status));
        });
        return;
    }
    res.writeHead(404).end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--disable-background-networking', '--disable-sync', '--disable-extensions',
    '--no-first-run', '--no-default-browser-check', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'm29-chrome-')),
    'http://127.0.0.1:' + server.address().port + path
], { windowsHide: true, stdio: 'ignore' });
chrome.once('error', result.reject);
chrome.once('exit', () => result.reject(Error('browser closed')));
const timer = setTimeout(() => result.reject(Error('browser timeout')), 95000);
try { await result.promise; }
finally {
    clearTimeout(timer);
    chrome.kill();
    server.close();
    server.closeAllConnections();
}
