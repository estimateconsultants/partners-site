// The portal page's helpers (assets/lib.js): the embed code firms paste, the client link, money, list groups, upload parts.
// Run: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../assets/lib.js');

test('the embed code: the website loader, the tool and the firm code; nothing else', () => {
  const c = L.embedCode('dv', 'sample-1', '');
  assert.equal(c, '<div data-ec-tool="dv" data-firm="SAMPLE1"></div>\n<script src="https://www.estimateconsultants.com/embed/ec-widget.js" async></script>');
  assert.match(L.embedCode('moto', 'X1Y', 'dark'), /data-theme="dark"/);
  assert.match(L.embedCode('nope', 'ABC'), /data-ec-tool="total-loss"/);
  assert.match(L.embedCode('dv', '"><script>alert(1)</script>'), /data-firm="SCRIPTALERT1SCRIPT"/, 'a code is letters and digits only');
  assert.deepEqual(L.TOOLS.map((t) => t.id), ['total-loss', 'dv', 'moto']);
});

test('the client link carries the firm code', () => {
  assert.equal(L.clientStartLink('abc 12'), 'https://appraisals.estimateconsultants.com/?code=ABC12');
});

test('money, list groups, VINs and upload parts', () => {
  assert.equal(L.money(29900), '$299'); assert.equal(L.money(14950), '$149.50'); assert.equal(L.dollars(16980.5), '$16,980.50');
  assert.equal(L.group('due'), 'action'); assert.equal(L.group('wait'), 'action'); assert.equal(L.group('work'), 'work'); assert.equal(L.group('closed'), 'done');
  assert.equal(L.cleanVin(' kndc3dlc5p0000099 '), 'KNDC3DLC5P0000099'); assert.equal(L.vinOk('KNDC3DLC5P0000099'), true); assert.equal(L.vinOk('KNDC3DLC5P000009O'), false);
  const big = 'A'.repeat(L.PART * 2 + 10);
  assert.deepEqual(L.parts(big).map((p) => p.length), [L.PART, L.PART, 10]);
  assert.equal(L.size64(Buffer.from('hello').toString('base64')), 5);
});

test('no discount, payout or donation wording on the portal pages', () => {
  const fs = require('node:fs');
  const text = ['index.html', 'assets/app.js', 'assets/lib.js'].map((f) => fs.readFileSync(require('node:path').join(__dirname, '..', f), 'utf8')).join('\n');
  assert.doesNotMatch(text, /15%|discount|payout|\$50|referral bonus|charity|donate to|promo/i);
  assert.doesNotMatch(text, /license (number|#)|324 Allingham/i);
});

test('the look: only the website’s own pictures from outside, and the page may show the vehicle photos it draws', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const page = read('assets/app.js') + read('assets/style.css') + read('index.html');
  const outside = [...page.matchAll(/https:\/\/[a-z0-9.-]+/gi)].map((m) => m[0].toLowerCase());
  for (const u of outside) assert.ok(['https://www.estimateconsultants.com', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://accounts.google.com', 'https://appleid.cdn-apple.com', 'https://vpic.nhtsa.dot.gov', 'https://appraisals.estimateconsultants.com'].includes(u), u);
  assert.match(read('assets/style.css'), /www\.estimateconsultants\.com\/images\/bg-light\.webp/, 'the site’s faded car photo behind every page');
  assert.match(read('assets/app.js'), /\/images\/px\//);
  assert.match(read('assets/app.js'), /[0-9]+-1600\.webp/);
  assert.doesNotMatch(read('assets/app.js'), /-1800\.webp/, 'the site’s photos at 1600 or smaller');
  const csp = JSON.parse(read('vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.match(csp, /img-src 'self' data: blob: https:\/\/www\.estimateconsultants\.com;/);
  assert.match(read('assets/app.js'), /pt_photos/); assert.match(read('assets/app.js'), /Similar vehicle/);
});

test('sign-in helpers: the code from what was typed or pasted, a sendable email, Google only with a real client id', () => {
  assert.equal(L.codeDigits('123 456'), '123456');
  assert.equal(L.codeDigits('Code: 012345 '), '012345');
  assert.equal(L.codeDigits('1234567'), '123456');
  assert.equal(L.codeDigits(''), '');
  assert.equal(L.emailOk(' riley.sample@example.com '), true);
  assert.equal(L.emailOk('riley.sample@example'), false);
  assert.equal(L.emailOk('no at sign'), false);
  assert.equal(L.showGoogle(''), false, 'no key: the email code form only');
  assert.equal(L.showGoogle(undefined), false);
  assert.equal(L.showGoogle('not-a-client-id'), false);
  assert.equal(L.showGoogle('1234567890-partnerclientidpartnerclient.apps.googleusercontent.com'), true);
});

test('the vehicle card: titles without the vehicle they sit under; pay, progress and documents in one card', () => {
  assert.equal(L.docTitle('Certified Appraisal - 2020 Ford F-150.pdf'), 'Certified Appraisal');
  assert.equal(L.docTitle('Demand letter.pdf'), 'Demand letter');
  assert.equal(L.payTitle('Estate or probate - 2020 Ford F-150'), 'Estate or probate');
  assert.equal(L.payTitle(''), 'Payment');
  const a = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/app.js'), 'utf8');
  assert.match(a, /data-pay="' \+ esc\(i\.id\)/); assert.match(a, /data-doc="' \+ esc\(d\.id\)/);
  assert.match(a, /f\.locked \? 'Opens once paid'/, 'a finished document still opens only once paid');
});

test('the one box: a code for every tool, or only the chosen ones with the first one opening first', () => {
  assert.equal(L.allCode('sample', { tabs: ['dv', 'total-loss', 'moto'] }), '<div data-ec-tool="all" data-firm="SAMPLE"></div>\n<script src="https://www.estimateconsultants.com/embed/ec-widget.js" async></script>');
  assert.match(L.allCode('sample', { tabs: ['total-loss', 'dv', 'nope', 'dv'], theme: 'dark' }), /data-ec-tool="all" data-tools="total-loss,dv" data-firm="SAMPLE" data-theme="dark"/);
  assert.match(L.allCode('sample', { color: '#1D3557', title: 'Your car & "what" <b>' }), /data-color="#1d3557" data-title="Your car &amp; &quot;what&quot; &lt;b&gt;">/);
  assert.doesNotMatch(L.allCode('sample', { color: 'red"' }), /data-color/);
});

test('Continue with Apple: only with a whole offer from the server, loaded only then, and allowed by the page rules as a script and nothing more', () => {
  const o = { id: 'com.example.web', state: 'as1.x.y.z', nonce: 'a'.repeat(64) };
  assert.equal(L.showApple(o), true);
  for (const bad of [undefined, null, {}, { ...o, id: '' }, { ...o, state: '' }, { ...o, nonce: 'short' }]) assert.equal(L.showApple(bad), false);
  const read = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f), 'utf8'), js = read('assets/app.js');
  assert.equal(read('index.html').includes('appleid'), false); assert.equal(js.split('loadApple(').length, 3); assert.equal(js.split('appleButton(').length, 4, 'the offer, the hourly refresh, the function');
  assert.match(js, /if \(L\.showApple\(j\.apple\)\) appleButton\(j\.apple, false\)/); assert.match(js, /x\.state !== o\.state\) return signinPage/);
  const css = read('assets/style.css'), k = Number(/\.gbig\{height:40px;transform:scale\(([\d.]+)\)/.exec(css)[1]); assert.equal(Math.round(40 * k), Number(/\.abtn\{height:(\d+)px/.exec(css)[1]), 'as tall as Google\'s'); assert.ok(js.includes(`gWide() * ${k} + 'px'`), 'and as wide');
  assert.match(js, /data-type="sign-in"/); assert.match(js, /text: 'signin_with'/); assert.match(js, /identityToken: x\.id_token, code: x\.code, name:/);
  const csp = JSON.parse(read('vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value.split('; ').filter((d) => /apple/.test(d));
  assert.equal(csp.length, 1); assert.match(csp[0], /^script-src .*https:\/\/appleid\.cdn-apple\.com\/appleauth\/ /);
});
