import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Session } from '../models/index.js';

const q = JSON.stringify;
const click = (page, selector) => page.evaluate('document.querySelector(' + q(selector) + ').click()');
async function fill(page, selector, text) {
    await page.evaluate('document.querySelector(' + q(selector) + ').select()');
    await page.cmd('Input.insertText', { text });
}
async function checkEye(page, index) {
    const read = expression => page.evaluate('(()=>{const button=document.querySelectorAll("button[aria-controls]")[' +
        index + '];const input=document.getElementById(button.getAttribute("aria-controls"));' + expression + '})()');
    assert(await read(`const field=input.getBoundingClientRect(), eye=button.getBoundingClientRect();
        return input.type==='password' && button.type==='button' && button.ariaLabel.startsWith('Show') &&
        eye.right<=field.right && eye.left>=field.left+field.width/2 && eye.bottom<=field.bottom &&
        document.documentElement.scrollWidth <= innerWidth;`));
    await read('button.click()');
    assert(await read("return input.type==='text' && input.value.length>0 && button.ariaLabel.startsWith('Hide')"));
    await read('button.click()');
    assert(await read("return input.type==='password' && input.value.length>0"));
}
async function submit(page, name, password, toggle = false) {
    await click(page, '.role-switch button:' + (name === 'admin' ? 'first-child' : 'last-child'));
    await fill(page, 'input[autocomplete=username]', name);
    await fill(page, 'input[autocomplete="current-password"]', password);
    if (toggle) await checkEye(page, 0);
    await click(page, '.login-card .primary');
}
export async function testLogin({ device, api, a, b, b2, password, origin, until, baseline }) {
    const admin = await device(null);
    const mobile = await device(null, true);
    for (const [view, name] of [[admin, 'admin'], [mobile, 'member']]) {
        await submit(view, name, password, !baseline);
        await view.wait('document.querySelector(".welcome")', name + ' home');
        assert(await view.evaluate('JSON.parse(localStorage.committee_user).username === ' + q(name)));
        const id = await view.evaluate('localStorage.committee_session_id');
        const session = await Session.findOne({ sessionId: id });
        assert(session && session.deviceId && session.deviceName && !session.revokedAt);
        console.log('PASS T01', name, 'browser sign-in, session and device metadata');
    }
    const invalid = await device(null);
    await submit(invalid, 'member', randomUUID());
    await invalid.wait('document.querySelector(".login-card .error")', 'invalid credentials');
    if (baseline) {
        await invalid.network(true);
        await invalid.wait('!navigator.onLine', 'offline');
        await submit(invalid, 'member', password);
        await invalid.wait('document.body.innerText.includes("Unable to sign in")', 'original fallback');
        console.log('PASS T02 reproduced generic fallback during controlled offline login');
        return;
    }
    await checkUpdated({ admin, mobile, invalid, api, a, b, b2, password, origin, until });
}

async function checkUpdated({ admin, mobile, invalid, api, b, b2, password, origin }) {
    await invalid.wait('document.querySelector("[role=alert]")?.textContent.includes("selected role")', 'credential feedback');
    await invalid.network(true);
    await invalid.wait('!navigator.onLine', 'offline');
    await submit(invalid, 'member', password);
    await invalid.wait('document.querySelector("[role=alert]")?.textContent.includes("Cannot reach")', 'offline feedback');
    await invalid.network(false);
    console.log('PASS T02 browser invalid and network errors distinguished');
    await mobile.cmd('Page.reload');
    await mobile.wait('document.readyState==="complete" && document.querySelector(".welcome")', 'restored');
    await mobile.cmd('Page.navigate', { url: origin + '/messages' });
    await mobile.wait('document.querySelector(".chat-compose")', 'member messaging');
    await admin.cmd('Page.navigate', { url: origin + '/members' });
    await admin.wait('document.querySelector(".menu-holder button")', 'member actions');
    const open = async label => {
        await click(admin, '.menu-holder button');
        await admin.wait('document.querySelector(".context-menu")', 'menu');
        await admin.evaluate('Array.from(document.querySelectorAll(".context-menu button")).find(n=>n.textContent.endsWith(' + q(label) + ')).click()');
        await admin.wait('document.querySelector(".modal input[autocomplete=new-password]")', 'password form');
    };
    const first = '.modal input[autocomplete=new-password]';
    const confirmation = async value => {
        await admin.wait('document.querySelectorAll(".modal input[autocomplete=new-password]").length===2', 'confirmation');
        await admin.evaluate('document.querySelectorAll(' + q(first) + ')[1].select()');
        await admin.cmd('Input.insertText', { text: value });
    };
    await open('Reset Password');
    const replacement = randomUUID();
    await fill(admin, first, replacement);
    await confirmation(randomUUID());
    await checkEye(admin, 0);
    await checkEye(admin, 1);
    await admin.cmd('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    await admin.wait('innerWidth===320', 'small viewport');
    await checkEye(admin, 0);
    await checkEye(admin, 1);
    assert(await admin.evaluate('document.querySelector(".modal").scrollWidth<=document.querySelector(".modal").clientWidth'));
    await click(admin, '.modal .primary');
    await admin.wait('document.querySelector(".modal [role=alert]")?.textContent.includes("match")', 'mismatch feedback');
    await api(b, 'auth/me');
    console.log('PASS T10 T11 responsive login and reset eyes, values retained, mismatch blocks save');
    await confirmation(replacement);
    await click(admin, '.modal .primary');
    await admin.wait('!document.querySelector(".modal") && document.body.innerText.includes("Password updated")', 'reset success');
    await mobile.wait('location.pathname==="/login" && !localStorage.committee_token', 'remote signout');
    for (const auth of [b, b2]) await api(auth, 'auth/me', undefined, 401);
    await submit(mobile, 'member', replacement, true);
    await mobile.wait('document.querySelector(".welcome")', 'new password');
    console.log('PASS T03 T06 T07 reset through menu signs out active Member, new credential works');
    await open('Edit');
    const another = randomUUID();
    await fill(admin, first, another);
    await confirmation(another);
    await click(admin, '.modal .primary');
    await admin.wait('!document.querySelector(".modal") && document.body.innerText.includes("Password updated")', 'edit success');
    await mobile.wait('location.pathname==="/login" && !localStorage.committee_token', 'edit signout');
    await submit(mobile, 'member', another);
    await mobile.wait('document.querySelector(".welcome")', 'edited password');
    console.log('PASS T03 T07 T12 Edit Member reset, session restore and re-login');
}
