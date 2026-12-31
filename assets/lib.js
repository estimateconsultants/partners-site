/* Small helpers the portal page uses, kept apart so they can be tested with node (tests/lib.test.js). */
(function (root) {
  'use strict';
  var SITE = 'https://www.estimateconsultants.com';
  var LOADER = SITE + '/embed/ec-widget.js';
  // The website's tools a firm can put on its own site (the loader on the main site, embed/ec-widget.js):
  // <div data-ec-tool="..." data-firm="CODE"></div> plus the script tag.
  var TOOLS = [
    { id: 'total-loss', name: 'Car value and total loss', text: 'A visitor enters the VIN and mileage and sees the MarketTrue Market Value, can compare it with the insurer’s offer, and can order the non-certified appraisal or a certified appraisal.' },
    { id: 'dv', name: 'Diminished value', text: 'A visitor enters the repaired vehicle’s details and sees its appraised diminished value, then can get the $299 appraisal instantly, with a demand letter and claim guide.' },
    { id: 'moto', name: 'Motorcycle value', text: 'The same for motorcycles: the market value from matching motorcycles, and the reports to order.' }
  ];

  function cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); }

  // Every tool in one box, a tab each (Kevin, Dec 30 2026: "can they all be combined into one tool?"). The first tab opens first.
  var TABS = [{ id: 'dv', name: 'Diminished value' }, { id: 'total-loss', name: 'Total loss' }, { id: 'moto', name: 'Motorcycle' }];
  /** The box's code. o: {tabs: ids in order (all three in the usual order needs no list), theme, color ('#rrggbb'), title}. */
  function allCode(code, o) {
    o = o || {};
    var ids = (o.tabs || []).filter(function (t, i, a) { return TABS.some(function (x) { return x.id === t; }) && a.indexOf(t) === i; }), usual = !ids.length || ids.join() === 'dv,total-loss,moto';
    var title = String(o.title || '').replace(/\s+/g, ' ').trim().slice(0, 70).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<div data-ec-tool="all"' + (usual ? '' : ' data-tools="' + ids.join(',') + '"') + ' data-firm="' + cleanCode(code) + '"' + (/^#[0-9a-f]{6}$/i.test(o.color || '') ? ' data-color="' + o.color.toLowerCase() + '"' : '') + (title ? ' data-title="' + title + '"' : '') + (o.theme === 'dark' ? ' data-theme="dark"' : '') + '></div>\n<script src="' + LOADER + '" async></script>';
  }

  /** The code a firm pastes on its site for one tool. theme: '' (light) or 'dark'. */
  function embedCode(tool, code, theme) {
    var t = TOOLS.some(function (x) { return x.id === tool; }) ? tool : 'total-loss';
    var attrs = 'data-ec-tool="' + t + '" data-firm="' + cleanCode(code) + '"' + (theme === 'dark' ? ' data-theme="dark"' : '');
    return '<div ' + attrs + '></div>\n<script src="' + LOADER + '" async></script>';
  }

  /** The client portal link that carries the firm's code (clients who start there are added to the firm's vehicles). */
  function clientStartLink(code) { return 'https://appraisals.estimateconsultants.com/?code=' + encodeURIComponent(cleanCode(code)); }

  /** $1,234 or $1,234.56 from cents. */
  function money(cents) {
    var n = Number(cents) / 100;
    if (!isFinite(n)) return '';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  /** $1,234 or $1,234.56 from dollars. */
  function dollars(d) { return money(Math.round(Number(d) * 100)); }

  /** Which list tab a vehicle belongs to, from its status tone. */
  function group(tone) { return tone === 'due' || tone === 'wait' ? 'action' : tone === 'done' || tone === 'closed' ? 'done' : 'work'; }

  /** A base64 string cut into the parts the server takes in one request (4 MB of base64 = 3 MB of file). */
  var PART = 4194304;
  function parts(b64) {
    var out = [];
    for (var i = 0; i < b64.length; i += PART) out.push(b64.slice(i, i + PART));
    return out.length ? out : [''];
  }
  function size64(b64) { return Math.floor(b64.length * 3 / 4) - (/==$/.test(b64) ? 2 : /=$/.test(b64) ? 1 : 0); }

  /** The VIN as typed, cleaned: capitals and digits, no I, O or Q. */
  function cleanVin(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17); }
  function vinOk(v) { return /^[A-HJ-NPR-Z0-9]{17}$/.test(v); }

  /** Today: the time; another day: the day and the time. */
  function whenText(iso, now) {
    var d = new Date(iso), n = new Date(now || Date.now()); if (isNaN(d)) return '';
    var t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return d.toDateString() === n.toDateString() ? t : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + t;
  }
  function dateText(iso) {
    if (!iso) return '';
    var d = new Date(/T/.test(iso) ? iso : iso + 'T12:00:00');
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /** The sign-in code as typed or pasted ("123 456", "Code: 123456"): its digits, at most 6. */
  function codeDigits(text) { return String(text || '').replace(/\D/g, '').slice(0, 6); }
  /** A typed email worth sending (the server checks it again). */
  function emailOk(e) { var t = String(e || '').trim(); return t.length <= 200 && /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(t); }
  /** Show "Continue with Apple" only with a whole offer from the server: Apple's public id, the signed state and its nonce. */
  function showApple(o) { return !!o && /^[A-Za-z0-9][A-Za-z0-9.-]{2,119}$/.test(String(o.id || '')) && /^as1\./.test(String(o.state || '')) && /^[a-f0-9]{64}$/.test(String(o.nonce || '')); }
  /** Show "Sign in with Google" only with a real client id from the server. */
  function showGoogle(id) { return /^[\w.-]{20,120}\.apps\.googleusercontent\.com$/.test(String(id || '')); }

  /** "Certified Appraisal - 2020 Ford F-150.pdf" under the vehicle's own name: "Certified Appraisal". */
  function docTitle(n) { var t = String(n || '').replace(/\.pdf$/i, ''), c = t.replace(/\s+-\s+(19|20)\d\d\s.*$/, '').trim(); return c || t; }
  /** An invoice's line without the vehicle it already sits under. */
  function payTitle(d) { return docTitle(d) || 'Payment'; }

  var api = { TABS: TABS, allCode: allCode, docTitle: docTitle, payTitle: payTitle, TOOLS: TOOLS, LOADER: LOADER, SITE: SITE, embedCode: embedCode, clientStartLink: clientStartLink, money: money, dollars: dollars, whenText: whenText, group: group, parts: parts, size64: size64, PART: PART, cleanVin: cleanVin, vinOk: vinOk, dateText: dateText, cleanCode: cleanCode, codeDigits: codeDigits, emailOk: emailOk, showApple: showApple, showGoogle: showGoogle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PL = api;
})(this);
