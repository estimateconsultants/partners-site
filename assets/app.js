/* Partner portal (partners.estimateconsultants.com). One page; the server is the office app's /api/partner (reached through
   this site's own rewrite, vercel.json). Everything shown comes from the office app's real files. */
(function () {
  'use strict';
  var L = window.PL;
  var API = '/api/partner';
  var KEY = 'ec_partner_session';
  var S = { token: '', me: null, firm: null, admin: false, services: [], prices: {}, files: null, filter: 'all', q: '', firmView: '', dev: false, google: '' };
  try { S.token = localStorage.getItem(KEY) || ''; } catch (e) {}
  var app = document.getElementById('app');

  // ------------------------------------------------------------ small helpers
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  var P = {
    car: '<path d="M5 16h14M5 16v2.5M19 16v2.5M4 13l1.6-4.2A2 2 0 0 1 7.5 7.5h9a2 2 0 0 1 1.9 1.3L20 13M4 13h16v3H4z"/><circle cx="7.5" cy="13" r=".6"/><circle cx="16.5" cy="13" r=".6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.5c1.6.7 2.6 2.2 3 4.5"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>', gauge: '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="M12 14l4-5"/><circle cx="12" cy="14.5" r="1.4"/>',
    file: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>', up: '<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14"/>',
    down: '<path d="M12 5v11M7.5 11.5L12 16l4.5-4.5M5 19h14"/>', cardi: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17M7 14.5h3"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>', note: '<path d="M5 4.5h14v11l-4 4H5z"/><path d="M15 19.5v-4h4M8.5 9h7M8.5 12.5h5"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>', out: '<path d="M14 5h4.5v14H14M10 8l-4 4 4 4M6 12h10"/>',
    left: '<path d="M14.5 6l-6 6 6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    firm: '<path d="M4 20h16M6 20V9l6-4 6 4v11M10 20v-5h4v5"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>'; }
  var MT = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="mtg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d9563a"/><stop offset=".5" stop-color="#d9b56a"/><stop offset="1" stop-color="#1b7f4b"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#fff" stroke="#dde4dc" stroke-width="2"/><path d="M13 42a21 21 0 1 1 38 0" fill="none" stroke="url(#mtg)" stroke-width="6" stroke-linecap="round"/><path d="M32 38L45 22" stroke="#18201b" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="38" r="4.5" fill="#1b7f4b"/></svg>';
  var MTWORD = '<div class="mt">' + MT + '<div class="w"><em>Market</em><b>True</b><small>MARKET VALUE</small></div></div>';

  function toast(text) {
    var t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic('check') + '<span>' + esc(text) + '</span>';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function busy(btn, on) { if (btn) { btn.classList.toggle('busy', !!on); btn.disabled = !!on; } }
  function errIn(el, msg) { if (el) el.textContent = msg || ''; }

  // ------------------------------------------------------------ the server
  function api(action, body) {
    var payload = Object.assign({ action: action, token: S.token }, body || {});
    return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, message: 'Something went wrong. Please try again.' }; }); })
      .catch(function () { return { ok: false, message: 'We couldn’t reach the server. Check your connection and try again.' }; })
      .then(function (j) {
        if (j && j.reason === 'session') { signedOut(); throw new Error('session'); }
        return j || { ok: false, message: 'Something went wrong. Please try again.' };
      });
  }
  function signedOut() { S.token = ''; S.me = null; S.files = null; try { localStorage.removeItem(KEY); } catch (e) {} route(); }
  function keep(j) {
    if (j.token) { S.token = j.token; try { localStorage.setItem(KEY, j.token); } catch (e) {} }
    if (j.me) { S.me = j.me; S.firm = j.firm; S.admin = !!j.admin; S.services = j.services || []; S.prices = j.prices || {}; S.setup = !!j.setup; }
  }

  // ------------------------------------------------------------ shell
  var NAV = [['#/', 'Vehicles', 'car'], ['#/add', 'Add vehicle', 'plus'], ['#/messages', 'Messages', 'msg'], ['#/values', 'Check a value', 'gauge'], ['#/tools', 'Website tools', 'code'], ['#/visitors', 'Visitors', 'eye'], ['#/team', 'Team', 'team']];
  var NAV_OFFICE = [['#/', 'All vehicles', 'car'], ['#/firms', 'Firms', 'firm'], ['#/values', 'Check a value', 'gauge']];
  // The website's own photos (www.estimateconsultants.com/images/px), loaded at a sensible size.
  var PX = L.SITE + '/images/px/';
  var BAND_IMG = '<img class="bg" src="' + PX + '38574169-900.webp" srcset="' + PX + '38574169-700.webp 700w, ' + PX + '38574169-1600.webp 1600w" sizes="100vw" alt="" decoding="async" fetchpriority="low">';
  var SIGNIN_IMG = '<img class="bg" src="' + PX + '9661492-700.webp" srcset="' + PX + '9661492-700.webp 700w, ' + PX + '9661492-1600.webp 1600w" sizes="(max-width:980px) 100vw, 55vw" alt="" decoding="async">';
  /** The page-top band: {eyebrow, title, sub (html), acts (html)} or {html}. */
  function top(h) {
    if (!h) return '<section class="band">' + BAND_IMG + '<div class="band-in"></div></section>';
    var inner = h.html || ('<div>' + (h.eyebrow ? '<p class="eyebrow">' + esc(h.eyebrow) + '</p>' : '') + '<h1>' + esc(h.title) + '</h1>' + (h.sub ? '<p class="sub">' + h.sub + '</p>' : '') + '</div>' + (h.acts ? '<div class="acts">' + h.acts + '</div>' : ''));
    return '<section class="band">' + BAND_IMG + '<div class="band-in">' + inner + '</div></section>';
  }
  function firmEyebrow() { return S.admin ? 'Office view' : (S.firm ? S.firm.name : ''); }
  function shell(active, body, head) {
    var nav = S.admin ? NAV_OFFICE : NAV;
    var links = nav.map(function (n) { return '<a href="' + n[0] + '"' + (n[0] === active ? ' class="on"' : '') + '>' + ic(n[2]) + esc(n[1]) + '</a>'; }).join('');
    // On a phone: the app's bar at the bottom, the four used most and the rest under More.
    var SHORT = { '#/': 'Vehicles', '#/add': 'Add', '#/values': 'Values' }, first = nav.slice(0, 4), rest = nav.slice(4), li = function (n) { return '<a href="' + n[0] + '"' + (n[0] === active ? ' class="on"' : '') + '>' + ic(n[2]) + '<span>' + esc(SHORT[n[0]] || n[1]) + '</span></a>'; };
    var bar = first.map(li).join('') + (rest.length ? '<details class="more"><summary' + (rest.some(function (n) { return n[0] === active; }) ? ' class="on"' : '') + '><i></i><span>More</span></summary><div>' + rest.map(li).join('') + '</div></details>' : '');
    var sub = S.admin ? 'Office view' : (S.firm ? S.firm.name : '');
    app.innerHTML = '<header class="hd"><div class="hd-in"><a class="brand" href="#/"><img src="/assets/shield-app.webp" alt="Estimate Consultants" width="38" height="38"><div class="bt"><b>Partner Portal</b><span>' + esc(sub) + '</span></div></a>' +
      '<nav class="nav" aria-label="Portal">' + links + '</nav><div class="hd-r"><div class="who"><b>' + esc(S.me.name || S.me.email) + '</b>' + esc(S.me.email) + '</div>' +
      '<button class="btn btn-o btn-s" id="so" title="Sign out">' + ic('out') + '<span>Sign out</span></button></div></div>' +
      '</header><nav class="tabs-m" aria-label="Portal">' + bar + '</nav>' + top(head) + '<main class="wrap" id="main">' + body + '</main>';
    badge();
    $('#so').onclick = function () { var b = this; busy(b, true); api('pt_signout').catch(function () {}).then(function () { signedOut(); }); };
  }
  function loading(active, head) { shell(active, '<div class="loader"></div>', head); }

  // ------------------------------------------------------------ sign-in and firm set-up
  // An emailed code is the main way in; "Sign in with Google" shows below it only when the server has a Google client id
  // (Google's script is loaded only then).
  var RESEND_S = 30;
  function signinPage(msg) {
    app.innerHTML = '<div class="si"><section class="si-l">' + SIGNIN_IMG + '<a class="brand" href="#/"><img src="/assets/shield.webp" alt="" width="34" height="40"><div class="bt"><b>Estimate Consultants</b><span>Partner Portal</span></div></a>' +
      '<p class="eyebrow">Partner Portal</p><h1>Your clients’ vehicles, appraisals and documents in one place.</h1>' +
      '<p class="lede">For firms that work with Estimate Consultants. Add a client’s vehicle and see its value from current market data, order the appraisal it needs, and follow every file to the finished documents.</p>' +
      '<ul>' +
      '<li>' + ic('gauge') + '<div><b>Instant values</b>MarketTrue Market Value from matching vehicles for sale and sold near the client, not a formula.</div></li>' +
      '<li>' + ic('file') + '<div><b>Appraisals</b>Diminished value appraisals delivered instantly. Certified total loss appraisals reviewed and signed by our appraiser.</div></li>' +
      '<li>' + ic('car') + '<div><b>Every file, one list</b>Status, payments, documents and messages for each client’s vehicle.</div></li>' +
      '<li>' + ic('code') + '<div><b>Tools for your website</b>Our value tools on your own site, under your firm’s name.</div></li>' +
      '</ul><p class="fine">Estimate Consultants is an independent vehicle appraisal firm, not a law firm, and does not give legal advice.</p></section>' +
      '<section class="si-r"><div class="si-card"><h2>Sign in</h2><p id="sip">Enter your work email and we’ll send you a sign-in code.</p>' +
      '<form id="ef" class="si-form" novalidate><label class="f"><span>Email</span><input class="in" id="em" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="200" required></label>' +
      '<p class="err" id="eerr"></p><button class="btn btn-p btn-w" type="submit" id="esend">Send code</button></form>' +
      '<form id="cf" class="si-form" novalidate hidden><p class="sent">Code sent to <b id="cto"></b> <button class="btn btn-t btn-s" type="button" id="chg">Change</button></p>' +
      '<label class="f"><span>6-digit code</span><input class="in code-in" id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="7" required></label>' +
      '<p class="err" id="cerr"></p><button class="btn btn-p btn-w" type="submit" id="cgo">Sign in</button>' +
      '<button class="btn btn-t btn-w resend" type="button" id="again" disabled>Send a new code</button></form>' +
      '<div id="gwrap" hidden><div class="or"><span id="ors">or sign in with Google</span></div><div class="gbtn" id="gbtn" hidden></div><div class="abtn" id="abtn" hidden></div></div>' +
      '<p class="err" id="serr">' + esc(msg || '') + '</p>' +
      '<p class="small muted" style="margin-top:22px">New firm? Sign in and set up your firm’s account in one step. Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p>' +
      '<div id="devbox"></div></div></section></div>' + demoSection();
    S.ticket = '';
    codeForm();
    mountWidgets(); // the demo's live diminished value tool (no firm code)
    $('#demo-go').onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); var e = $('#em'); if (e && !$('#ef').hidden) e.focus({ preventScroll: true }); };
    api('pt_signin').then(function (j) {
      S.google = j.google || ''; S.dev = !!j.dev;
      if (S.dev) devButtons();
      if (L.showGoogle(S.google)) googleButton();
      if (L.showApple(j.apple)) appleButton(j.apple, false);
      if (L.showApple(j.apple)) $('#ors').textContent = 'or';
    }).catch(function () {});
  }

  // The demo for firms that are not signed in (Kevin, Dec 21 2026: "They need to know they can see most actual appraised values
  // online in minutes"): the live diminished value tool with no firm code, the one-page sample report (made-up example), and
  // what a firm gets. The law firm emails link here.
  function demoSection() {
    return '<section class="demo" id="demo" aria-labelledby="demo-h"><div class="demo-in">' +
      '<p class="eyebrow">For law firms</p><h2 id="demo-h">The actual appraised diminished value, online in minutes</h2>' +
      '<p class="demo-sub">For most vehicles, before anyone pays. Measured from current market listings and real accident vehicles, not a formula.</p>' +
      '<div class="demo-grid"><section class="card demo-tool"><div class="card-b"><h3>Try the diminished value tool</h3><div data-ec-tool="dv"><div class="loader"></div></div></div></section>' +
      '<div class="demo-side"><section class="card demo-sample"><div class="card-b"><h3>Sample report</h3>' +
      '<a class="demo-shot" href="/assets/sample-report.pdf?v=20261230c" target="_blank" rel="noopener"><img src="/assets/sample-report.webp?v=20261230c" alt="Sample report: a diminished value on the phone, the vehicles behind it, the partner portal and the tool on a firm\u2019s website (made-up example)" width="1100" height="1424" loading="lazy" decoding="async"></a>' +
      '<p class="small muted">Made-up example. <a href="/assets/sample-report.pdf?v=20261230c" target="_blank" rel="noopener">Open the PDF</a></p></div></section>' +
      '<section class="card demo-get"><div class="card-b"><h3>What your firm gets</h3><ul>' +
      '<li>' + ic('gauge') + '<span>Actual appraised values online, before any payment</span></li>' +
      '<li>' + ic('file') + '<span>Diminished value appraisals, available instantly</span></li>' +
      '<li>' + ic('file') + '<span>Certified appraisals within 24 hours on business days, most the same day</span></li>' +
      '<li>' + ic('car') + '<span>The partner portal: every client\u2019s vehicle, value and document in one place</span></li>' +
      '<li>' + ic('code') + '<span>The tools on your own website</span></li></ul>' +
      '<button class="btn btn-p btn-w" type="button" id="demo-go">Sign in or set up your firm</button></div></section></div></div></div></section>';
  }

  function codeForm() {
    var ef = $('#ef'), cf = $('#cf'), em = $('#em'), code = $('#code'), again = $('#again');
    var email = '', timer = null;
    try { em.value = localStorage.getItem(KEY + '_email') || ''; } catch (e) {}
    function wait() {
      var left = RESEND_S;
      clearInterval(timer);
      again.disabled = true; again.textContent = 'Send a new code in ' + left + 's';
      timer = setInterval(function () {
        left -= 1;
        if (!document.body.contains(again)) return clearInterval(timer);
        if (left <= 0) { clearInterval(timer); again.disabled = false; again.textContent = 'Send a new code'; return; }
        again.textContent = 'Send a new code in ' + left + 's';
      }, 1000);
    }
    function send(btn, errEl) {
      var typed = String(em.value || '').trim();
      if (!L.emailOk(typed)) { errIn(errEl, 'Please check the email address.'); em.focus(); return; }
      errIn($('#eerr'), ''); errIn($('#cerr'), ''); errIn($('#serr'), '');
      busy(btn, true);
      api('pt_code_send', { email: typed }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { errIn(errEl, j.message || 'We couldn’t send the code. Please try again in a few minutes.'); return; }
        email = j.email || typed.toLowerCase();
        try { localStorage.setItem(KEY + '_email', email); } catch (e) {}
        $('#cto').textContent = email;
        ef.hidden = true; cf.hidden = false; $('#sip').textContent = 'Check your email for the code. It expires in 10 minutes.';
        code.value = ''; code.focus();
        if (btn === again) toast('New code sent');
        wait();
      }).catch(function () { busy(btn, false); });
    }
    function check() {
      var digits = L.codeDigits(code.value);
      if (digits.length !== 6) { errIn($('#cerr'), 'Please enter the 6-digit code.'); code.focus(); return; }
      var btn = $('#cgo');
      errIn($('#cerr'), ''); busy(btn, true);
      api('pt_code_verify', S.ticket ? { email: email, code: digits, appleTicket: S.ticket } : { email: email, code: digits }).then(function (j) {
        if (!j.ok) { busy(btn, false); errIn($('#cerr'), j.message || 'That code isn’t right.'); code.select(); if (j.reason === 'code_old') { again.disabled = false; again.textContent = 'Send a new code'; clearInterval(timer); } return; }
        clearInterval(timer); S.ticket = ''; keep(j); route();
      }).catch(function () { busy(btn, false); });
    }
    ef.onsubmit = function (e) { e.preventDefault(); send($('#esend'), $('#eerr')); };
    cf.onsubmit = function (e) { e.preventDefault(); check(); };
    again.onclick = function () { send(again, $('#cerr')); };
    $('#chg').onclick = function () { clearInterval(timer); cf.hidden = true; ef.hidden = false; $('#sip').textContent = S.ticket ? APPLE_ASK : 'Enter your work email and we’ll send you a sign-in code.'; errIn($('#cerr'), ''); em.focus(); em.select(); };
    // Typed or pasted: digits only; six of them sign in at once.
    code.oninput = function () {
      var d = L.codeDigits(code.value);
      if (code.value !== d) code.value = d;
      errIn($('#cerr'), '');
      if (d.length === 6 && !$('#cgo').disabled) check();
    };
  }

  /** Google's button before it is drawn 1.3 times larger: the width of the form, within what Google allows. */
  function gWide() { return Math.min(400, Math.max(200, Math.floor($('#gwrap').getBoundingClientRect().width / 1.3) || 300)); }
  function googleButton() {
    $('#gwrap').hidden = false; $('#gbtn').hidden = false;
    $('#gbtn').innerHTML = '<div class="loader" style="padding:6px 0"></div>';
    loadGoogle(function () {
      try {
        window.google.accounts.id.initialize({ client_id: S.google, callback: function (r) { googleDone(r.credential); }, ux_mode: 'popup', auto_select: false });
        // Google draws its button 40 pixels tall: drawn larger so it is as easy to press as ours (Kevin, Jan 1 2027).
        var w = gWide();
        $('#gbtn').innerHTML = '<div class="gbig" style="width:' + w + 'px"></div>';
        window.google.accounts.id.renderButton($('#gbtn .gbig'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: w });
      } catch (e) { $('#gbtn').innerHTML = '<p class="small muted">Google sign-in didn’t load. Reload the page to try again.</p>'; }
    });
  }
  function loadGoogle(done) {
    if (window.google && window.google.accounts) return done();
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = done;
    s.onerror = function () { $('#gbtn').innerHTML = '<p class="small muted">Google sign-in didn’t load. Reload the page to try again.</p>'; };
    document.head.appendChild(s);
  }
  function googleDone(credential) {
    $('#gbtn').innerHTML = '<div class="loader" style="padding:6px 0"></div>';
    api('pt_google', { credential: credential }).then(function (j) {
      if (!j.ok) return signinPage(j.message);
      keep(j); route();
    }).catch(function () {});
  }
  // "Continue with Apple" under Google's button (Dec 31 2026), only when the office app offers it; Apple's script is loaded only then. Apple's own script
  // draws the button and opens a pop-up; the office app checks the signed answer. Someone who hides their email at Apple enters their work email once and
  // proves it with the code (S.ticket: Apple's answer, waiting for it).
  var APPLE_BAD = 'Couldn’t sign in with Apple. Try again, or use a code sent to your email.';
  var APPLE_ASK = 'Apple keeps your email private. Enter your work email and we’ll send a code to connect it. You only do this once.';
  var offer = null, offerTimer = null;
  function appleButton(o, again) {
    offer = o;
    loadApple(function () {
      var slot = $('#abtn'), a = window.AppleID && window.AppleID.auth;
      if (!slot || !a) return;
      try {
        a.init({ clientId: o.id, scope: 'name email', redirectURI: location.origin + '/signin-apple', state: o.state, nonce: o.nonce, usePopup: true });
        if (!again) {
          // the same words, size and corners as Google's button above it (drawn 1.3 times larger: 4 becomes 5)
          $('#gwrap').hidden = false; slot.style.width = gWide() * 1.3 + 'px';
          slot.innerHTML = '<div id="appleid-signin" data-color="black" data-border="false" data-type="sign-in" data-border-radius="5" data-width="100%" data-height="100%"></div>';
          a.renderButton();
          if (!slot.querySelector('#appleid-signin > *')) { $('#gwrap').hidden = $('#gbtn').hidden; return; }
          // our own handler opens the pop-up, once, whatever Apple's script listens to
          var go = function (e) { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); appleGo(); };
          slot.addEventListener('click', go, true); slot.addEventListener('keydown', go, true);
          slot.hidden = false;
        }
      } catch (e) { return; }
      clearTimeout(offerTimer);   // an offer is good for an hour: a page left open asks for a new one
      offerTimer = setTimeout(function () { if (document.body.contains(slot) && !slot.busy) api('pt_signin').then(function (j) { if (L.showApple(j.apple)) appleButton(j.apple, true); }).catch(function () {}); }, 2400000);
    });
  }
  function loadApple(done) {
    if (window.AppleID && window.AppleID.auth) return done();
    var s = document.createElement('script'); s.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'; s.async = true; s.onload = done;
    document.head.appendChild(s);
  }
  function appleGo() {
    var slot = $('#abtn'), o = offer;
    if (!slot || slot.busy || !o) return;
    slot.busy = true; errIn($('#serr'), '');
    window.AppleID.auth.signIn().then(function (r) {
      var x = (r && r.authorization) || {}, n = (r && r.user && r.user.name) || {};
      if (!x.id_token || x.state !== o.state) return signinPage(APPLE_BAD);
      return api('pt_apple_web', { state: x.state, identityToken: x.id_token, code: x.code, name: [n.firstName, n.lastName].filter(Boolean).join(' ').slice(0, 80) }).then(function (j) {
        if (j.ok) { keep(j); return route(); }
        if (j.reason === 'link' && j.ticket) return appleLink(j.ticket);
        signinPage(j.message || APPLE_BAD);
      }, function () { signinPage(APPLE_BAD); });
    }, function (e) {   // closed or cancelled: nothing to say, the button is still there
      slot.busy = false;
      var c = String((e && e.error) || '');
      if (c && !/popup_closed_by_user|user_cancelled_authorize|user_trigger_new_signin_flow/.test(c)) errIn($('#serr'), APPLE_BAD);
    });
  }
  function appleLink(ticket) {
    S.ticket = ticket; clearTimeout(offerTimer);
    $('#gwrap').hidden = true; $('#cf').hidden = true; $('#ef').hidden = false;
    $('.si-card h2').textContent = 'One more step'; $('#sip').textContent = APPLE_ASK;
    $('#em').value = ''; $('#em').focus();
  }
  // Local development only: the dev server (office dev/partner-dev.js) answers pt_signin with dev: true.
  function devButtons() {
    $('#devbox').innerHTML = '<div class="dev"><p class="small muted">Local test sign-in</p><div class="row" style="margin-top:8px"><button class="btn btn-o btn-s" data-e="riley.sample@example.com">Test firm admin</button><button class="btn btn-o btn-s" data-e="pat.paralegal@example.com">Test firm staff</button><button class="btn btn-o btn-s" data-e="new.firm@example.com">New firm</button><button class="btn btn-o btn-s" data-e="kevin@estimateconsultants.com">Office</button></div></div>';
    $$('#devbox button').forEach(function (b) { b.onclick = function () { busy(b, true); fetch('/dev/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: b.getAttribute('data-e') }) }).then(function (r) { return r.json(); }).then(function (j) { keep(j); route(); }); }; });
  }

  function setupPage() {
    app.innerHTML = '<div class="wrap" style="max-width:680px;padding-top:48px"><a class="brand" href="#/" style="margin-bottom:28px"><img src="/assets/shield.webp" alt="" width="34" height="40"><div class="bt"><b>Partner Portal</b><span>' + esc(S.me.email) + '</span></div></a>' +
      '<div class="card"><div class="card-h"><div><h2>Set up your firm</h2><p class="small muted" style="margin-top:4px">You’ll be your firm’s admin and can add your team next.</p></div></div><form class="card-b" id="sf">' +
      '<label class="f"><span>Firm name</span><input class="in" name="firmName" autocomplete="organization" required maxlength="100"></label>' +
      '<div class="f2"><label class="f"><span>Your name</span><input class="in" name="name" autocomplete="name" required maxlength="80" value="' + esc(S.me.name) + '"></label>' +
      '<label class="f"><span>Firm phone</span><input class="in" name="phone" type="tel" autocomplete="tel" maxlength="20"></label></div>' +
      '<label class="f"><span>Firm code <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" name="code" maxlength="16" style="text-transform:uppercase"><small>Your clients’ files are linked to your firm by this code. Leave it blank and we’ll make one from your firm’s name.</small></label>' +
      '<p class="err" id="sferr"></p><div class="box-act"><button class="btn btn-t" type="button" id="sfout">Use another account</button><button class="btn btn-p" type="submit">Create firm account</button></div></form></div></div>';
    $('#sfout').onclick = function () { api('pt_signout').catch(function () {}).then(signedOut); };
    $('#sf').onsubmit = function (e) {
      e.preventDefault(); var f = e.target, b = $('button[type=submit]', f); busy(b, true); errIn($('#sferr'));
      api('pt_setup', { firmName: f.firmName.value, name: f.name.value, phone: f.phone.value, code: f.code.value }).then(function (j) {
        busy(b, false); if (!j.ok) return errIn($('#sferr'), j.message); keep(j); location.hash = '#/team'; route(); toast('Firm account created');
      }).catch(function () {});
    };
  }

  // ------------------------------------------------------------ vehicles list
  function listPage(force) {
    var title = S.admin ? (S.firmView ? 'Firm vehicles' : 'All firm vehicles') : 'Vehicles';
    if (!S.files || force) loading('#/', listHead(title));
    var body = { };
    if (S.admin && S.firmView) body.firm = S.firmView;
    api('pt_files', body).then(function (j) {
      if (!j.ok) return shell('#/', '<div class="card card-b err">' + esc(j.message) + '</div>', listHead(title));
      S.files = j.files; drawList(title);
    }).catch(function () {});
    if (S.files && !force) drawList(title);
  }
  function listHead(title) {
    return { eyebrow: firmEyebrow(), title: title, sub: S.admin && S.firmView ? '<a href="#/firms">All firms</a> · ' + esc(S.firmView) : (S.admin ? 'Every vehicle firms have added or sent.' : 'Every client vehicle your firm has added or sent.'),
      acts: S.admin ? '' : '<a class="btn btn-p" href="#/add">' + ic('plus') + 'Add vehicle</a>' };
  }
  function drawList(title) {
    var files = S.files || [];
    var counts = { all: files.length, action: 0, work: 0, done: 0 };
    files.forEach(function (f) { counts[L.group(f.status.tone)]++; });
    var q = S.q.toLowerCase();
    var shown = files.filter(function (f) {
      if (S.filter !== 'all' && L.group(f.status.tone) !== S.filter) return false;
      if (!q) return true;
      return [f.client, f.vehicle, f.vin, f.id, f.service, f.firm || ''].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var tabs = [['all', 'All'], ['action', 'Needs action'], ['work', 'In progress'], ['done', 'Done']].map(function (t) { return '<button data-f="' + t[0] + '" class="' + (S.filter === t[0] ? 'on' : '') + '">' + t[1] + '<span>' + counts[t[0]] + '</span></button>'; }).join('');
    var rows = shown.map(function (f) {
      return '<tr data-id="' + esc(f.id) + '"><td class="cv">' + thumb(f.id, f.kind) + '<div class="c1"><b>' + esc(f.vehicle) + (f.unread ? '<span class="cnt" title="New message">' + f.unread + '</span>' : '') + '</b><span>' + esc(f.service) + '</span></div></td><td class="c1"><b>' + esc(f.client || 'Client') + '</b><span>' + esc(f.id) + (S.admin ? ' · ' + esc(f.firm || '') : '') + '</span></td>' +
        '<td><span class="st ' + esc(f.status.tone) + '">' + esc(f.status.label) + '</span></td><td>' + (f.due ? '<b class="amt">' + L.money(f.due) + '</b>' : '<span class="muted">—</span>') + '</td><td class="muted small">' + esc(L.dateText(f.added)) + '</td></tr>';
    }).join('');
    var cards = shown.map(function (f) {
      return '<a href="#/v/' + encodeURIComponent(f.id) + '" class="cm">' + thumb(f.id, f.kind) + '<div><div class="t1"><b>' + esc(f.client || 'Client') + (f.unread ? '<span class="cnt">' + f.unread + '</span>' : '') + '</b>' + (f.due ? '<b class="amt">' + L.money(f.due) + '</b>' : '') + '</div><div class="t2">' + esc(f.vehicle) + '</div><div class="t2 small">' + esc(f.service) + (S.admin ? ' · ' + esc(f.firm || '') : '') + '</div><div class="t3"><span class="st ' + esc(f.status.tone) + '">' + esc(f.status.label) + '</span></div></div></a>';
    }).join('');
    var empty = !files.length
      ? '<div class="empty"><h3>No vehicles yet</h3><p>Add a client’s vehicle to see its value and order an appraisal. Clients who start with your firm’s link are added here too.</p>' + (S.admin ? '' : '<a class="btn btn-p" href="#/add">' + ic('plus') + 'Add vehicle</a>') + '</div>'
      : '<div class="empty"><p>No vehicles match.</p></div>';
    shell('#/', '<div class="card"><div class="toolbar"><div class="seg" role="tablist">' + tabs + '</div><div class="search">' + ic('search') + '<input class="in" id="q" placeholder="Search client, vehicle or VIN" value="' + esc(S.q) + '" aria-label="Search"></div></div>' +
      (shown.length ? '<table class="lst"><thead><tr><th>Vehicle</th><th>Client</th><th>Status</th><th>Due</th><th>Added</th></tr></thead><tbody>' + rows + '</tbody></table><div class="cards-m">' + cards + '</div>' : empty) + '</div>', listHead(title));
    loadPhotos(shown.map(function (f) { return f.id; }));
    $$('.seg button').forEach(function (b) { b.onclick = function () { S.filter = b.getAttribute('data-f'); drawList(title); }; });
    $$('tbody tr').forEach(function (tr) { tr.onclick = function () { location.hash = '#/v/' + encodeURIComponent(tr.getAttribute('data-id')); }; });
    var qi = $('#q'); qi.oninput = function () { S.q = qi.value; var pos = qi.selectionStart; drawList(title); var n = $('#q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
  }


  // ------------------------------------------------------------ vehicle photos (the server picks: the vehicle's own photo,
  // a matching listing's photo, or none). Drawn small here once and sent back to be kept; a plain outline otherwise.
  var SIL = {
    car: '<svg viewBox="0 0 120 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M108 44a3 3 0 0 0 3-3v-5c0-3-2-5.5-5-6l-9-2-10-9a8 8 0 0 0-5.5-2.5H50a9 9 0 0 0-6.5 2.8L35 27l-15 2.5C14 30.5 10 33.5 10 38v3a3 3 0 0 0 1.5 3"/><path d="M11.5 44H19M37 44h48M103 44h5"/><path d="M46 27l5-5.8a4 4 0 0 1 3-1.4H64V27zM68 19.8h10.2a4 4 0 0 1 2.8 1.2l5.8 6H68z" stroke-width="1.8"/><circle cx="28" cy="44" r="8"/><circle cx="94" cy="44" r="8"/><circle cx="28" cy="44" r="2.4"/><circle cx="94" cy="44" r="2.4"/></svg>',
    bike: '<svg viewBox="0 0 120 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="26" cy="44" r="11"/><circle cx="94" cy="44" r="11"/><circle cx="26" cy="44" r="2.4"/><circle cx="94" cy="44" r="2.4"/><path d="M26 44l15-13h10M51 31l9 13h14l8-13"/><path d="M48 29c3-6 13-7 19-2l-3 4H50z"/><path d="M67 26.5h13c2.4 0 2.4 3.5 0 3.5H69"/><path d="M94 44L83 21M83 21l-6-1.5M83 21h6"/><path d="M56 35h11v6H56z" stroke-width="1.8"/></svg>'
  };
  var PH = {};   // fileId -> {st: 'loading' | 'img' | 'none', url, src, kind}
  function thumb(id, kind, big) {
    var p = PH[id] || {}, k = SIL[p.kind] ? p.kind : SIL[kind] ? kind : 'car';
    var shown = p.st === 'img';
    var tip = shown && p.src === 'listing' ? ' title="Photo of a similar vehicle"' : '';
    return '<span class="vth' + (big ? ' lg' : '') + (shown || p.st === 'none' ? '' : ' wait') + '" data-ph="' + esc(id) + '"' + tip + '>' + (shown ? '<img class="on" src="' + p.url + '" alt="">' : SIL[k]) +
      (big ? '<span class="src' + (shown && p.src === 'listing' ? ' on' : '') + '">Similar vehicle</span>' : '') + '</span>';
  }
  function paint(id) {
    var p = PH[id] || {};
    $$('[data-ph]').forEach(function (el) {
      if (el.getAttribute('data-ph') !== id) return;
      if (p.st === 'img') {
        el.classList.remove('wait');
        var img = new Image(); img.alt = ''; img.onload = function () { $$('svg', el).forEach(function (x) { x.remove(); }); img.classList.add('on'); }; img.src = p.url;
        el.insertBefore(img, el.firstChild);
        if (p.src === 'listing') el.title = 'Photo of a similar vehicle';
        var tag = $('.src', el); if (tag && p.src === 'listing') tag.classList.add('on');
      } else if (p.st === 'none') {
        el.classList.remove('wait');
        if (p.kind && SIL[p.kind] && !$('img', el)) { var svg = $('svg', el); if (svg) svg.outerHTML = SIL[p.kind]; }
      }
    });
  }
  function b64Url(b64, mime) {
    var bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([u8], { type: mime || 'image/jpeg' }));
  }
  function setPhoto(id, st, extra) { PH[id] = Object.assign({}, PH[id] || {}, extra || {}, { st: st }); paint(id); }
  function loadPhotos(ids) {
    var want = ids.filter(function (id) { return !PH[id]; });
    if (!want.length) return;
    want.forEach(function (id) { PH[id] = { st: 'loading' }; });
    for (var i = 0; i < want.length; i += 24) (function (chunk) {
      api('pt_photos', { fileIds: chunk }).then(function (j) {
        var seen = {};
        (j.ok ? j.photos : []).forEach(function (p) {
          seen[p.id] = 1;
          if (p.thumb) setPhoto(p.id, 'img', { url: b64Url(p.thumb), src: p.src, kind: p.kind });
          else if (p.make) { PH[p.id].kind = p.kind; MAKE.push(p.id); }
          else setPhoto(p.id, 'none', { kind: p.kind });
        });
        chunk.forEach(function (id) { if (!seen[id]) setPhoto(id, 'none'); });
        makeNext();
      }).catch(function () {});
    })(want.slice(i, i + 24));
  }
  var MAKE = [], MAKING = 0;
  function makeNext() {
    while (MAKING < 2 && MAKE.length) {
      MAKING++;
      makePhoto(MAKE.shift()).catch(function () {}).then(function () { MAKING--; makeNext(); });
    }
  }
  // The photo in parts (3 MB each), drawn to about 480 px on its long side, shown, and sent back once to be kept.
  function makePhoto(id) {
    var all = [], first = null;
    var get = function (part) {
      return api('pt_photo', Object.assign({ fileId: id }, part ? { part: part } : {})).then(function (j) {
        if (!j.ok || j.src === 'none' || !j.data) return null;
        if (!first) first = j;
        all.push(j.data);
        if (j.parts && (j.part || 0) + 1 < j.parts) return get((j.part || 0) + 1);
        return first;
      });
    };
    return get(0).then(function (j) {
      if (!j) return setPhoto(id, 'none', first ? { kind: first.kind } : {});
      if (j.kept) return setPhoto(id, 'img', { url: b64Url(all.join('')), src: j.src, kind: j.kind });
      var bin = atob(all.join('')), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return drawSmall(new Blob([u8], { type: j.mime })).then(function (small) {
        setPhoto(id, 'img', { url: small.url, src: j.src, kind: j.kind });
        api('pt_photo_keep', { fileId: id, key: j.key, data: small.b64 }).catch(function () {});
      });
    }).catch(function (e) { if (!e || e.message !== 'session') setPhoto(id, 'none'); });
  }
  function drawSmall(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var max = 480, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        if (!w || !h) { URL.revokeObjectURL(url); return rej(new Error('empty')); }
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var q = 0.82, d = c.toDataURL('image/jpeg', q);
        while (d.length * 0.75 > 76000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
        var b64 = d.split(',')[1];
        res({ b64: b64, url: b64Url(b64) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }

  // ------------------------------------------------------------ add a vehicle (stepped)
  var STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');
  var FAULT = [['other', 'The other driver'], ['unins', 'The other driver, who had no insurance'], ['under', 'The other driver, without enough insurance'], ['partly', 'Shared fault'], ['me', 'Our client'], ['open', 'Not decided yet']];
  var ADD = null;
  function addPage() {
    if (!S.firm) { location.hash = '#/'; return; }
    ADD = ADD || { step: 0, d: { service: '', vin: '', mileage: '', zip: '', year: '', make: '', model: '', trim: '', accState: '', lossDate: '', fault: 'other', prior: 'n', offer: '', asOf: '', clientName: '', clientEmail: '', clientPhone: '', note: '' }, decoded: '' };
    drawAdd();
  }
  function svcName(id) { var s = S.services.filter(function (x) { return x.id === id; })[0]; return s ? s.name : ''; }
  function drawAdd() {
    var A = ADD, d = A.d, st = A.step;
    var labels = ['Service', 'Vehicle', 'Claim details', 'Client'];
    var bar = '<div class="steps">' + labels.map(function (x, i) { return '<i class="' + (i <= st ? 'on' : '') + '"></i>'; }).join('') + '</div><p class="step-l">Step ' + (st + 1) + ' of 4 · ' + labels[st] + '</p>';
    var h = '';
    if (st === 0) {
      var claim = S.services.filter(function (s) { return s.group === 'claim'; }), other = S.services.filter(function (s) { return s.group !== 'claim'; });
      var row = function (s) { return '<label class="opt' + (d.service === s.id ? ' on' : '') + '"><input type="radio" name="svc" value="' + s.id + '"' + (d.service === s.id ? ' checked' : '') + '><span class="t">' + esc(s.name) + '</span></label>'; };
      h = '<h2 style="margin-bottom:14px">What does the client need?</h2><div class="opts">' + claim.map(row).join('') + '</div><div class="opt-gap"></div><div class="opts">' + other.map(row).join('') + '</div>';
    } else if (st === 1) {
      h = '<h2 style="margin-bottom:14px">The vehicle</h2><label class="f"><span>VIN</span><input class="in" id="vin" maxlength="17" autocomplete="off" spellcheck="false" style="text-transform:uppercase;letter-spacing:.04em" value="' + esc(d.vin) + '"></label>' +
        '<div id="dec">' + decodedHtml() + '</div>' +
        '<div class="f2"><label class="f"><span>Mileage</span><input class="in" id="mi" inputmode="numeric" maxlength="9" value="' + esc(d.mileage) + '"></label>' +
        '<label class="f"><span>ZIP code where it’s kept</span><input class="in" id="zip" inputmode="numeric" maxlength="5" value="' + esc(d.zip) + '"></label></div>';
    } else if (st === 2) {
      if (d.service === 'dv') {
        h = '<h2 style="margin-bottom:14px">The accident</h2><div class="f2"><label class="f"><span>State the accident was in</span><select class="in" id="acc"><option value="">Choose</option>' + STATES.map(function (s) { return '<option' + (d.accState === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
          '<label class="f"><span>Date of the accident</span><input class="in" id="dol" type="date" value="' + esc(d.lossDate) + '"></label></div>' +
          '<label class="f"><span>Who was at fault?</span><select class="in" id="fault">' + FAULT.map(function (x) { return '<option value="' + x[0] + '"' + (d.fault === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="f"><span>Any earlier structural damage?</span><select class="in" id="prior"><option value="n"' + (d.prior === 'n' ? ' selected' : '') + '>No</option><option value="unsure"' + (d.prior === 'unsure' ? ' selected' : '') + '>Not sure</option><option value="y"' + (d.prior === 'y' ? ' selected' : '') + '>Yes</option></select></label>';
      } else if (d.service === 'tl') {
        h = '<h2 style="margin-bottom:14px">The insurer’s offer</h2><label class="f"><span>Insurer’s value <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" id="offer" inputmode="decimal" placeholder="$" value="' + esc(d.offer) + '"><small>Before sales tax, title and fees. If you don’t have it yet, leave it blank: the insurer’s valuation report can be uploaded on the vehicle’s page.</small></label>';
      } else if (d.service === 'estate' || d.service === 'divorce' || d.service === 'irs') {
        h = '<h2 style="margin-bottom:14px">The appraisal date</h2><label class="f"><span>Value as of <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" id="asof" type="date" value="' + esc(d.asOf) + '"><small>For example the date of death, separation or donation. Leave blank for today.</small></label>';
      } else {
        h = '<h2 style="margin-bottom:8px">' + esc(svcName(d.service)) + '</h2><p class="muted">Nothing more is needed here. Our appraiser may ask for photos or documents on the vehicle’s page.</p>';
      }
    } else {
      h = '<h2 style="margin-bottom:14px">The client</h2><label class="f"><span>Client’s full name</span><input class="in" id="cn" autocomplete="off" maxlength="80" value="' + esc(d.clientName) + '"></label>' +
        '<div class="f2"><label class="f"><span>Client’s email <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" id="ce" type="email" autocomplete="off" maxlength="120" value="' + esc(d.clientEmail) + '"></label>' +
        '<label class="f"><span>Client’s phone <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" id="cp" type="tel" autocomplete="off" maxlength="20" value="' + esc(d.clientPhone) + '"></label></div>' +
        '<p class="small muted" style="margin:-4px 0 14px">Without the client’s email, emails about this vehicle come to you. Nothing is sent to the client until you send it.</p>' +
        '<label class="f"><span>Note to us <span class="muted" style="font-weight:500">(optional)</span></span><textarea class="in" id="nt" maxlength="2000">' + esc(d.note) + '</textarea></label>';
    }
    shell('#/add', '<div class="box"><div class="card"><div class="card-b">' + bar + h + '<p class="err" id="aerr"></p>' +
      '<div class="box-act">' + (st ? '<button class="btn btn-o" id="aback">' + ic('left') + 'Back</button>' : '<span></span>') + '<button class="btn btn-p" id="anext">' + (st === 3 ? 'Add vehicle' : 'Continue') + '</button></div></div></div></div>', { eyebrow: firmEyebrow(), title: 'Add vehicle', sub: 'The client’s vehicle becomes a file with us, and its value starts by itself.' });
    if (st) $('#aback').onclick = function () { save(); A.step--; drawAdd(); };
    $$('input[name=svc]').forEach(function (r) { r.onchange = function () { d.service = r.value; $$('.opt').forEach(function (o) { o.classList.toggle('on', $('input', o).checked); }); }; });
    if (st === 1) {
      var vin = $('#vin');
      vin.oninput = function () { var v = L.cleanVin(vin.value); if (v !== vin.value.toUpperCase()) vin.value = v; d.vin = v; if (L.vinOk(v) && A.decoded !== v) decode(v); };
      if (L.vinOk(d.vin) && A.decoded !== d.vin) decode(d.vin);
    }
    $('#anext').onclick = function () { save(); next(this); };
    function save() {
      var g = function (id) { var e = $('#' + id); return e ? e.value.trim() : null; };
      if (st === 1) { d.vin = L.cleanVin(g('vin')); d.mileage = g('mi').replace(/[^\d]/g, ''); d.zip = g('zip').replace(/\D/g, ''); ['yr', 'mk', 'md'].forEach(function (k, i) { var v = g(k); if (v != null) d[['year', 'make', 'model'][i]] = v; }); }
      if (st === 2) { if ($('#acc')) { d.accState = g('acc'); d.lossDate = g('dol'); d.fault = g('fault'); d.prior = g('prior'); } if ($('#offer')) d.offer = g('offer'); if ($('#asof')) d.asOf = g('asof'); }
      if (st === 3) { d.clientName = g('cn'); d.clientEmail = g('ce'); d.clientPhone = g('cp'); d.note = g('nt'); }
    }
  }
  function decodedHtml() {
    var d = ADD.d;
    if (ADD.decoding) return '<div class="decoded"><span class="loader" style="padding:0;transform:scale(.6)"></span>Reading the VIN</div>';
    if (ADD.decoded && ADD.decoded === d.vin && d.make && d.year && !ADD.manual) return '<div class="decoded">' + ic('car') + esc([d.year, d.make, d.model, d.trim].filter(Boolean).join(' ')) + '</div>';
    if (ADD.manual) return '<div class="f3"><label class="f"><span>Year</span><input class="in" id="yr" inputmode="numeric" maxlength="4" value="' + esc(d.year) + '"></label><label class="f"><span>Make</span><input class="in" id="mk" maxlength="40" value="' + esc(d.make) + '"></label><label class="f"><span>Model</span><input class="in" id="md" maxlength="60" value="' + esc(d.model) + '"></label></div>';
    return '';
  }
  function decode(vin) {
    ADD.decoding = true; ADD.manual = false; var el = $('#dec'); if (el) el.innerHTML = decodedHtml();
    fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/' + vin + '?format=json').then(function (r) { return r.json(); }).then(function (j) {
      var x = (j.Results || [])[0] || {}, cap = function (s) { return String(s || '').toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/\b(Bmw|Gmc|Ram|Mini)\b/g, function (c) { return c.toUpperCase(); }); };
      var d = ADD.d; if (d.vin !== vin) return;
      d.year = /^\d{4}$/.test(x.ModelYear || '') ? x.ModelYear : ''; d.make = cap(x.Make); d.model = String(x.Model || '').trim(); d.trim = String(x.Trim || '').trim();
      ADD.decoded = vin; ADD.manual = !(d.year && d.make);
    }).catch(function () { ADD.manual = true; ADD.decoded = vin; }).then(function () { ADD.decoding = false; var e = $('#dec'); if (e) e.innerHTML = decodedHtml(); });
  }
  function next(btn) {
    var A = ADD, d = A.d, e = $('#aerr');
    if (A.step === 0 && !d.service) return errIn(e, 'Choose a service.');
    if (A.step === 1) {
      if (!L.vinOk(d.vin) && ['classic', 'custom', 'equip', 'rv'].indexOf(d.service) < 0) return errIn(e, 'Please check the VIN. It has 17 letters and numbers.');
      if (!(Number(d.mileage) > 0)) return errIn(e, 'Please enter the mileage.');
      if (!/^\d{5}$/.test(d.zip)) return errIn(e, 'Please enter a 5-digit ZIP code.');
      if (A.decoding) return errIn(e, 'One moment, the VIN is still being read.');
    }
    if (A.step === 2 && d.service === 'dv') {
      if (!d.accState) return errIn(e, 'Choose the state the accident was in.');
      if (!d.lossDate) return errIn(e, 'Enter the date of the accident.');
    }
    if (A.step < 3) { A.step++; return drawAdd(); }
    if ((d.clientName || '').split(/\s+/).filter(Boolean).length < 2) return errIn(e, 'Please enter the client’s first and last name.');
    busy(btn, true); errIn(e);
    api('pt_add', { service: d.service, zip: d.zip, accState: d.accState, lossDate: d.lossDate, fault: d.fault, prior: d.prior, offer: d.offer, asOf: d.asOf, clientName: d.clientName, clientEmail: d.clientEmail, clientPhone: d.clientPhone, note: d.note,
      vehicle: { vin: d.vin, mileage: d.mileage, year: d.year, make: d.make, model: d.model, trim: d.trim } }).then(function (j) {
      busy(btn, false);
      if (!j.ok) return errIn(e, j.message);
      ADD = null; S.files = null; location.hash = '#/v/' + encodeURIComponent(j.fileId); toast(j.existing ? 'This vehicle is already on your list' : 'Vehicle added');
    }).catch(function () {});
  }

  // ------------------------------------------------------------ one vehicle
  var CUR = null, POLL = null;
  function vehiclePage(id) {
    clearTimeout(POLL);
    loading('#/', { html: '<div class="vtop"><a class="back" href="#/">' + ic('left') + (S.admin ? 'All vehicles' : 'Vehicles') + '</a></div>' });
    api('pt_file', { fileId: id }).then(function (j) {
      if (!j.ok) return shell('#/', '<div class="card card-b">' + esc(j.message) + '</div>', { html: '<div><a class="back" href="#/">' + ic('left') + 'Vehicles</a><h1>Vehicle</h1></div>' });
      CUR = j.file; drawVehicle();
      if (CUR.invoices.some(function (i) { return i.status === 'due'; })) api('pt_pay_check', { fileId: id }).then(function (x) { if (x.ok && x.file && x.paid) { CUR = x.file; drawVehicle(); toast('Payment received'); } }).catch(function () {});
    }).catch(function () {});
  }
  function drawVehicle() {
    var f = CUR;
    var head = '<div class="vtop"><a class="back" href="#/">' + ic('left') + (S.admin ? 'All vehicles' : 'Vehicles') + '</a><div class="vh"><div class="vhl"><div><p class="eyebrow">' + esc(f.service) + '</p><h1>' + esc(f.client.name) + '</h1><div class="sub"><span>' + esc(f.vehicle) + '</span>' + (f.vin ? '<span>VIN ' + esc(f.vin) + '</span>' : '') + (S.admin && f.firm ? '<span>' + esc(f.firm.name) + '</span>' : '') + '</div></div></div><span class="st ' + esc(f.status.tone) + '" style="font-size:15px">' + esc(f.status.label) + '</span></div></div>';
    var noValue = !f.values.running && !f.values.dv && !f.values.ours && !f.values.asked && f.docs.length;   // finished by our appraiser: its documents say it
    var left = [trackCard(f), noValue ? '' : valueCard(f), orderCard(f), needsCard(f), updatesCard(f)].filter(Boolean).join('');
    var right = [messagesCard(f), clientCard(f), ownCard(f), detailsCard(f)].filter(Boolean).join('');
    shell('#/', '<div class="grid2"><div class="stack">' + left + '</div><div class="stack">' + right + '</div></div>', { html: head });
    loadPhotos([f.id]);
    wireVehicle();
    if (f.values.running) watchValue();
  }
  function card(title, body, extra) { return '<section class="card"><div class="card-h"><h2>' + title + '</h2>' + (extra || '') + '</div><div class="card-b">' + body + '</div></section>'; }
  var BEFORE = 'Before sales tax, title and fees';
  // the bars of the website's result and its phone (Kevin, Dec 30 2026, 11:33 PM)
  function barRow(k, label, amount, share, after) { return '<div class="t1-r ' + k + '"><p><span>' + label + '</span><b>' + amount + '</b></p><i aria-hidden="true"><u style="width:' + Math.max(2, Math.min(100, Math.round(share * 1000) / 10)) + '%"></u></i>' + (after ? '<small class="t1-af">' + esc(after) + '</small>' : '') + '</div>'; }
  function valueCard(f) {
    var v = f.values, b = '', af = v.after || {};   // (after: each value with tax, tag and title, less the deductible)
    if (v.running) {
      b = MTWORD + '<p style="font-weight:600">Finding matching vehicles near ' + esc(f.zip || 'the client') + '</p><div class="gauge"><div class="bar"><i style="width:' + v.running.pct + '%"></i></div><div class="gl"><span>Searching current listings and sales</span><b id="pct">' + v.running.pct + '%</b></div></div>';
    } else if (v.dv) {
      b = MTWORD + '<p class="small muted">Diminished value</p><div class="big">' + L.dollars(v.dv.dv) + '</div><p class="vnote">' + BEFORE + '</p><div style="margin-top:14px">' +
        barRow('o', 'Value before the accident', L.dollars(v.dv.before), 1) + barRow('i', 'Value after repairs', L.dollars(v.dv.after), v.dv.after / v.dv.before) + '</div>';
    } else if (v.settle && v.ours) {
      var hi = Math.max(v.theirs || 0, v.ours, v.settle.high), rg = L.dollars(v.settle.low) + ' to ' + L.dollars(v.settle.high);
      b = '<p class="t1-t">Estimated appraisal clause settlement</p><div class="big rg">' + rg + '</div><p class="small muted" style="margin-top:6px">These cases usually settle roughly halfway between the insurer’s value and our value.</p><div class="t1-bars">' + (v.theirs ? barRow('i', 'Insurer’s value', L.dollars(v.theirs), v.theirs / hi, af.theirs) : '') +
        barRow('g', 'Estimated settlement', rg, (v.settle.low + v.settle.high) / 2 / hi, af.settle) + barRow('o', 'MarketTrue Market Value', L.dollars(v.ours), v.ours / hi, af.ours) + '</div><p class="vnote">' + (v.after ? 'The amounts in bold are before' : 'All values before') + ' sales tax, title and tag fees and the deductible. Our value is not likely to be the amount your client receives.</p>';
    } else if (v.ours) {
      b = MTWORD + '<div class="big">' + L.dollars(v.ours) + '</div><p class="vnote">' + BEFORE + '. For a vehicle in good condition.</p>' + (v.theirs ? '<div class="vrow" style="margin-top:12px"><span>Insurer’s value</span><b>' + L.dollars(v.theirs) + '</b></div>' : '');
    } else if (v.asked) {
      b = MTWORD + '<p style="font-weight:600">Our appraiser is reviewing this value.</p><p class="small muted" style="margin-top:4px">It shows here as soon as it’s confirmed.</p>';
    } else {
      b = MTWORD + '<p style="font-weight:600">' + (f.kind === 'dv' ? 'The diminished value shows here once the repair documents are in.' : 'The value shows here once it’s ready.') + '</p><p class="small muted" style="margin-top:4px">Classic, custom and specialty vehicles, and motorcycles, are valued by our appraiser. For an instant value now, use <a href="#/values">Check a value</a>.</p>';
    }
    return card('Value', b);
  }
  function orderCard(f) {
    var o = f.orders, boxes = [], chosen = '';
    var rep = function (cents, btn) { return '<div class="p"><div class="ph"><h3>Non-certified appraisal</h3><span class="pr">' + L.money(cents) + '</span></div><ul><li>' + ic('check') + 'MarketTrue Market Value with every comparable vehicle and adjustment</li><li>' + ic('check') + 'Delivered right away</li><li>' + ic('check') + 'Not certified or signed</li><li>No money-back guarantee, and does not include appraisal clause work</li></ul>' + btn + '</div>'; };
    var cert = function (cents, btn) { return '<div class="p cert"><div class="ph"><h3>Certified appraisal</h3><span class="pr">' + (cents ? L.money(cents) : '') + '</span></div><ul><li>' + ic('check') + 'Reviewed, certified and signed by our appraiser</li><li>' + ic('check') + 'For the insurer, an appraisal clause or official use</li><li>' + ic('check') + 'Delivered here and to your client</li></ul>' + btn + '</div>'; };
    // The certified copy is part of a firm's $299 diminished value appraisal (Kevin, Dec 30 2026): nothing to press.
    var c = o.certify;
    if (c && c.asked) return card('Certified appraisal', '<div class="chosen" style="margin-top:0">' + ic('check') + '<span>' + (c.sent ? 'Certified and emailed. It’s under Documents too.' : 'You will receive your certified copy by email ' + esc(c.when) + '.') + '</span></div>');
    if (o.dv && o.dv.options.length) {
      o.dv.options.forEach(function (x) {
        var on = o.dv.chosen && o.dv.chosen.key === x.key;
        // the one diminished value appraisal (Kevin, Dec 30 2026): $299, not certified, delivered when it is paid
        if (x.one) { boxes.push('<div class="p cert"><div class="ph"><h3>Diminished Value Appraisal</h3><span class="pr">' + L.money(x.cents) + '</span></div><ul><li>' + ic('check') + 'Every vehicle and the math</li><li>' + ic('check') + 'Demand letter and claim guide</li><li>' + ic('check') + 'Delivered as soon as it is paid</li>' + (x.guarantee ? '<li>' + ic('check') + 'Money-back guarantee</li>' : '') + (c ? '<li>' + ic('check') + 'Certified copy ' + esc(c.when) + '</li>' : '') + '</ul><button class="btn btn-p btn-w" data-dv="' + esc(x.key) + '">' + (on ? (o.dv.chosen.payable ? 'Pay ' + L.money(x.cents) : 'Chosen') : 'Get the appraisal') + '</button></div>'); return; }
        var btn = '<button class="btn ' + (x.certified ? 'btn-p' : 'btn-o') + ' btn-w" data-dv="' + esc(x.key) + '">' + (on ? (o.dv.chosen.payable ? 'Pay ' + L.money(x.cents) : 'Chosen') : x.certified ? 'Order certified appraisal' : 'Get the non-certified appraisal') + '</button>';
        boxes.push(x.certified ? cert(x.cents, btn) : rep(x.cents, btn));
      });
      if (o.dv.chosen && o.dv.chosen.next) chosen = '<div class="chosen">' + ic('check') + '<span>' + esc(o.dv.chosen.next) + '</span></div>';
    } else {
      if (o.report) boxes.push(rep(o.report.cents, '<button class="btn btn-o btn-w" id="orep">Get the non-certified appraisal</button>'));
      if (o.cert) {
        var btn;
        if (o.cert.action === 'acv') btn = o.cert.ordered ? '<button class="btn btn-o btn-w" disabled>Ordered</button>' : '<button class="btn btn-p btn-w" id="ocert">Order certified appraisal</button>';
        else if (o.agreement && o.agreement.url) btn = '<a class="btn btn-p btn-w" href="' + esc(o.agreement.url) + '" target="_blank" rel="noopener">Sign the agreement</a>';
        else btn = '<button class="btn btn-p btn-w" data-send="1">Send to client to sign</button>';
        boxes.push(cert(o.cert.cents, btn));
        if (o.cert.ordered) chosen = '<div class="chosen">' + ic('check') + '<span>Certified appraisal ordered. The fee is due when it’s ready.</span></div>';
      }
    }
    if (!boxes.length) {
      if (o.agreement && !o.agreement.signed) return card('Agreement', '<p>' + (o.agreement.url ? 'The appraisal agreement is ready to sign.' : 'Waiting for the client to sign the appraisal agreement.') + '</p><div class="row" style="margin-top:12px">' + (o.agreement.url ? '<a class="btn btn-p" href="' + esc(o.agreement.url) + '" target="_blank" rel="noopener">Sign the agreement</a>' : '<button class="btn btn-p" data-send="1">' + ic('mail') + 'Send to client</button>') + '</div>');
      return '';
    }
    return card('Order', '<div class="pick">' + boxes.join('') + '</div>' + chosen + '<p class="small muted" style="margin-top:12px">Values and fees are ' + BEFORE.toLowerCase() + '.</p>');
  }
  // One card for the vehicle (Kevin, Dec 27 2026, 11:58 AM: "Surely the part in the image can look better"): its photo, how far along it is, then
  // what is due with its Pay button and what is finished with its Download button. It was three plain boxes (Progress, Payments, Documents).
  function trackCard(f) {
    var cur = -1; f.steps.some(function (s, i) { if (!s.done) { cur = i; return true; } return false; });
    var li = f.steps.map(function (s, i) { return '<li class="' + (s.done ? 'done' : i === cur ? 'now' : '') + '"><span class="d">' + (s.done ? ic('check') : '') + '</span><b>' + esc(s.name) + '</b></li>'; }).join('');
    var now = cur >= 0 ? f.steps[cur] : null, many = f.steps.length > 4;
    var inv = f.invoices.map(function (i) {
      var due = i.status === 'due', paid = i.status === 'paid';
      return '<div class="tr"><span class="ti">' + ic(paid ? 'check' : 'cardi') + '</span><div class="x"><b>' + esc(L.payTitle(i.desc)) + '</b><span>' + (paid ? 'Paid' + (i.paidAt ? ' ' + esc(i.paidAt) : '') : due ? (i.note ? esc(i.note) : 'Pay by card, or send your client the link') : 'Due when ready') + '</span></div>' +
        (due ? '<button class="btn btn-g" data-pay="' + esc(i.id) + '"><span>Pay ' + L.money(i.cents) + '</span></button>' : '<span class="ta">' + L.money(i.cents) + '</span>') + '</div>';
    }).join('');
    var docs = f.docs.map(function (d) {
      return '<div class="tr"><span class="ti">' + ic('file') + '</span><div class="x"><b>' + esc(L.docTitle(d.name)) + '</b><span>' + (f.locked ? 'Opens once paid' : 'Ready, PDF') + '</span></div>' +
        (f.locked ? '<span class="tk">' + ic('lock') + '</span>' : '<button class="btn btn-g" data-doc="' + esc(d.id) + '" data-name="' + esc(d.name) + '">' + ic('down') + '<span>Download</span></button>') + '</div>';
    }).join('');
    return '<section class="card trk"><div class="tp">' + thumb(f.id, f.vehicleKind, true) + '<div class="tt"><p>' + esc(f.service) + '</p><h2>' + esc(f.vehicle) + '</h2></div></div>' +
      (li ? '<ol class="ts' + (many ? ' many' : '') + '">' + li + '</ol>' + (now ? '<p class="tn"' + (many ? '' : ' data-few="1"') + '><b>Now: ' + esc(now.name) + '</b>' + (now.note ? ' ' + esc(now.note.replace('at the top of this page', 'under Order')) : '') + '</p>' : '') : '') +
      (inv || docs ? '<div class="tl2">' + inv + docs + '</div>' : '') + '</section>';
  }
  function updatesCard(f) {
    var upd = (f.updates || []).slice(0, 3).map(function (u) { return '<div class="note office"><div class="nh"><b>Update</b><span>' + esc(u.date) + '</span></div><p>' + esc(u.text) + '</p></div>'; }).join('');
    return upd ? card('Updates', upd) : '';
  }
  function needsCard(f) {
    var list = f.needs.filter(function (n) { return n.id !== 'other' || n.files.length || f.needs.length === 1; });
    var other = f.needs.filter(function (n) { return n.id === 'other'; })[0];
    if (!list.length && !other) return '';
    var row = function (n) {
      var done = n.done || (n.files.length && !n.back);
      return '<div class="item"><span class="ic">' + (done ? ic('check') : ic('up')) + '</span><div class="x"><b>' + esc(n.name) + '</b>' + (n.back ? '<span style="color:var(--warn)">' + esc(n.back) + '</span>' : n.note ? '<span>' + esc(n.note) + '</span>' : '') +
        (n.files.length ? '<div class="files">' + n.files.map(function (x) { return esc(x.name); }).join(', ') + '</div>' : '') + '</div>' +
        (n.done ? '<span class="ok-line">' + ic('check') + 'Received</span>' : '<label class="btn btn-o btn-s">' + ic('up') + '<span>Upload</span><input type="file" class="sr" data-need="' + esc(n.id) + '" accept="image/*,application/pdf" multiple></label>') + '</div>';
    };
    var items = list.filter(function (n) { return n.id !== 'other'; }).map(row).join('') + (other ? row(other) : '');
    return card('Documents needed', '<p class="small muted" style="margin:-4px 0 12px">PDF or photos, up to 25 MB each.</p>' + items);
  }
  function clientCard(f) {
    var c = f.client;
    var b = '<dl class="kv"><dt>Name</dt><dd>' + esc(c.name) + '</dd><dt>Email</dt><dd>' + (c.email ? esc(c.email) : '<span class="muted">Not added. Emails come to you.</span>') + '</dd>' + (c.phone ? '<dt>Phone</dt><dd>' + esc(String(c.phone).replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3')) + '</dd>' : '') + '</dl>';
    if (c.email) b += '<div class="row" style="margin-top:14px"><button class="btn btn-p btn-s" data-send="1">' + ic('mail') + '<span>Email link to client</span></button><button class="btn btn-o btn-s" id="clink">' + ic('link') + '<span>Copy link</span></button></div><p class="small muted" style="margin-top:10px">The client’s own page for this vehicle: they can sign, pay, upload and download there.</p>';
    else b += '<form id="cef" class="row" style="margin-top:14px;flex-wrap:nowrap"><input class="in" type="email" name="e" placeholder="Client’s email" aria-label="Client’s email" style="min-height:38px"><button class="btn btn-o btn-s" type="submit">Save</button></form><p class="err" id="ceerr"></p>';
    return card('Client', b);
  }
  // The conversation with our office, and the firm's own notes: two separate things, each under its own name.
  function bubbles(f) {
    return f.notes.map(function (n) { var me = n.side === (S.admin ? 'office' : 'firm'); return '<div class="msg' + (me ? ' me' : '') + '"><p>' + esc(n.body) + '</p><span>' + (me && !S.admin && S.me && n.name === (S.me.name || S.me.email) ? '' : esc(n.name) + ', ') + esc(L.whenText(n.at)) + (me ? (n.seen ? ', read' : ', sent') : '') + '</span></div>'; }).join('') || '<p class="small muted">No messages yet.</p>';
  }
  function messagesCard(f) {
    return card(S.admin ? 'Messages' : 'Messages with Estimate Consultants', '<div class="msgs" id="msgs" role="log" aria-live="polite" tabindex="0" aria-label="Messages">' + bubbles(f) + '</div>' +
      '<form id="nf" class="compose"><textarea class="in" name="t" maxlength="2000" rows="2" placeholder="Write a message" aria-label="Write a message"></textarea><button class="btn btn-p btn-s" type="submit">Send</button></form><p class="err" id="nerr"></p>');
  }
  function ownList(f) { return (f.ownNotes || []).map(function (n) { return '<div class="note"><div class="nh"><b>' + esc(n.name) + '</b><span>' + esc(L.whenText(n.at)) + '</span></div><p>' + esc(n.body) + '</p></div>'; }).reverse().join(''); }
  function ownCard(f) {
    if (!f.ownNotes) return '';
    return card('Your firm’s notes', '<form id="of" class="compose"><textarea class="in" name="t" maxlength="2000" rows="2" placeholder="Add a note" aria-label="Add a note for your firm"></textarea><button class="btn btn-o btn-s" type="submit">Save</button></form><p class="err" id="oerr"></p><div id="own">' + ownList(f) + '</div>');
  }
  var LIVE = null, UNREAD = 0;
  function changeId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  function badge() { $$('.nav a[href="#/messages"], .tabs-m a[href="#/messages"]').forEach(function (a) { var b = $('.cnt', a); if (!UNREAD) { if (b) b.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'cnt'; a.appendChild(b); } b.textContent = UNREAD; }); }
  function readNow(f) { if (S.admin || !f.unread || document.visibilityState !== 'visible') return; f.unread = 0; api('pt_note_read', { fileId: f.id }).then(function () { UNREAD = Math.max(0, UNREAD - 1); badge(); }).catch(function () {}); }
  /** While a vehicle is open: new messages show by themselves, and anything else that changed (a step, a value, a document, a payment) is drawn again, never over something being typed or sent. */
  function live() {
    clearTimeout(LIVE);
    var id = CUR && CUR.id; if (!id) return;
    LIVE = setTimeout(function () {
      if (!CUR || CUR.id !== id || location.hash !== '#/v/' + encodeURIComponent(id)) return;
      if (document.visibilityState !== 'visible' || CUR.values.running) return live();
      api('pt_file', { fileId: id }).then(function (j) {
        if (!CUR || CUR.id !== id || location.hash !== '#/v/' + encodeURIComponent(id)) return;
        if (j.ok && j.file) {
          var strip = function (x) { var y = Object.assign({}, x); delete y.notes; delete y.unread; delete y.ownNotes; return JSON.stringify(y); }, was = CUR, other = strip(was) !== strip(j.file), a = document.activeElement;
          var typing = $$('main textarea, main input:not([type=file])').some(function (x) { return x === a || (x.value && x.value !== x.defaultValue); }) || $('main .btn.busy, main [disabled]') || document.querySelector('dialog[open], .dlg');
          if (other && !typing) { CUR = j.file; drawVehicle(); return; }
          if (JSON.stringify(was.notes) !== JSON.stringify(j.file.notes)) { was.notes = j.file.notes; was.unread = j.file.unread; thread(was); readNow(was); }
        }
        live();
      }).catch(function () { live(); });
    }, 12000);
  }
  function thread(f) { var m = $('#msgs'); if (!m) return; var end = m.scrollHeight - m.scrollTop - m.clientHeight < 80; m.innerHTML = bubbles(f); if (end) m.scrollTop = m.scrollHeight; }
  /** Messages: the last word on each vehicle, newest first. */
  function messagesPage() {
    if (!S.firm) { location.hash = '#/'; return; }
    var head = { eyebrow: firmEyebrow(), title: 'Messages' };
    loading('#/messages', head);
    api('pt_inbox').then(function (j) {
      if (location.hash !== '#/messages') return;
      if (!j.ok) return shell('#/messages', '<div class="card card-b">' + esc(j.message || 'Messages are not available right now.') + '</div>', head);
      var by = {}, list = [];
      j.notes.forEach(function (n) { if (!by[n.fileId]) { by[n.fileId] = { n: n, u: 0 }; list.push(by[n.fileId]); } if (!n.read) by[n.fileId].u++; });
      UNREAD = list.filter(function (x) { return x.u; }).length;
      shell('#/messages', '<section class="card">' + (list.map(function (x) { var n = x.n; return '<a class="mrow' + (x.u ? ' new' : '') + '" href="#/v/' + encodeURIComponent(n.fileId) + '">' + thumb(n.fileId, '', false) + '<span class="mt"><span class="mh"><b>' + esc(n.client || n.vehicle) + '</b><span>' + esc(L.whenText(n.at)) + '</span></span><span class="ms">' + esc(n.vehicle) + '</span><span class="ml">' + (n.side === 'firm' ? esc((n.name || 'You') + ': ') : '') + esc(n.body) + '</span></span>' + (x.u ? '<span class="cnt">' + x.u + '</span>' : '') + '</a>'; }).join('') || '<div class="card-b"><p class="muted" style="margin:0">No messages yet. Open a vehicle to write to us about it.</p></div>') + '</section>', head);
      badge(); loadPhotos(list.map(function (x) { return x.n.fileId; }));
    }).catch(function () {});
  }
  function detailsCard(f) {
    return card('Details', '<dl class="kv"><dt>File</dt><dd>' + esc(f.id) + '</dd><dt>VIN</dt><dd>' + esc(f.vin) + '</dd>' + (f.mileage ? '<dt>Mileage</dt><dd>' + Number(f.mileage).toLocaleString('en-US') + '</dd>' : '') + (f.zip ? '<dt>ZIP</dt><dd>' + esc(f.zip) + '</dd>' : '') + (f.accState ? '<dt>Accident state</dt><dd>' + esc(f.accState) + '</dd>' : '') + '<dt>Added</dt><dd>' + esc(L.dateText(f.added)) + '</dd></dl>');
  }

  function wireVehicle() {
    var f = CUR, id = f.id;
    var refresh = function (j) { if (j && j.file) { CUR = j.file; drawVehicle(); } };
    $$('[data-pay]').forEach(function (b) { b.onclick = function () { busy(b, true); api('pt_pay', { fileId: id, invId: b.getAttribute('data-pay') }).then(function (j) { if (j.ok && j.url) { location.href = j.url; return; } busy(b, false); if (j.paid) { refresh(j); toast('Already paid'); } else alert(j.message || 'Payments aren’t available right now.'); }).catch(function () {}); }; });
    $$('[data-dv]').forEach(function (b) { b.onclick = function () { busy(b, true); api('pt_dv_option', { fileId: id, choice: b.getAttribute('data-dv') }).then(function (j) { if (j.ok && j.payUrl) { location.href = j.payUrl; return; } busy(b, false); if (!j.ok) return alert(j.message); refresh(j); toast('Saved'); }).catch(function () {}); }; });
    var orep = $('#orep'); if (orep) orep.onclick = function () { busy(orep, true); api('pt_tl_report', { fileId: id }).then(function (j) { if (j.ok && j.url) { location.href = j.url; return; } busy(orep, false); alert(j.message || 'Please try again.'); }).catch(function () {}); };
    var ocert = $('#ocert'); if (ocert) ocert.onclick = function () { busy(ocert, true); api('pt_acv_order', { fileId: id }).then(function (j) { busy(ocert, false); if (!j.ok) return alert(j.message); refresh(j); toast('Certified appraisal ordered'); }).catch(function () {}); };
    $$('[data-send]').forEach(function (b) { b.onclick = function () { sendDialog(b); }; });
    var cl = $('#clink'); if (cl) cl.onclick = function () { busy(cl, true); api('pt_client_link', { fileId: id }).then(function (j) { busy(cl, false); if (!j.ok) return alert(j.message); copy(j.link); toast('Link copied'); }).catch(function () {}); };
    var cef = $('#cef'); if (cef) cef.onsubmit = function (e) { e.preventDefault(); var b = $('button', cef); busy(b, true); api('pt_client_save', { fileId: id, clientEmail: cef.e.value }).then(function (j) { busy(b, false); if (!j.ok) return errIn($('#ceerr'), j.message); refresh(j); toast('Saved'); }).catch(function () {}); };
    var m = $('#msgs'); m.scrollTop = m.scrollHeight; readNow(f); live();
    var nf = $('#nf'), cid = changeId();
    nf.onsubmit = function (e) {
      e.preventDefault(); var b = $('button', nf), t = nf.t.value.trim(); if (!t || b.disabled) return; errIn($('#nerr'), ''); busy(b, true);
      api('pt_note', { fileId: id, text: t, changeId: cid }).then(function (j) { busy(b, false); if (!j.ok) return errIn($('#nerr'), j.message); cid = changeId(); nf.t.value = ''; CUR.notes = j.file.notes; CUR.unread = j.file.unread; thread(CUR); m.scrollTop = m.scrollHeight; })
        .catch(function (x) { if (x && x.message === 'session') return; busy(b, false); errIn($('#nerr'), 'Not sent. Check your connection and press Send again.'); });   // (the same id: it can't go twice)
    };
    nf.t.onkeydown = function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); nf.requestSubmit(); } };
    var of = $('#of'), oid = changeId();
    if (of) of.onsubmit = function (e) {
      e.preventDefault(); var b = $('button', of), t = of.t.value.trim(); if (!t || b.disabled) return; errIn($('#oerr'), ''); busy(b, true);
      api('pt_own_note', { fileId: id, text: t, changeId: oid }).then(function (j) { busy(b, false); if (!j.ok) return errIn($('#oerr'), j.message); oid = changeId(); of.t.value = ''; CUR.ownNotes = j.file.ownNotes; $('#own').innerHTML = ownList(CUR); }).catch(function (x) { if (x && x.message === 'session') return; busy(b, false); errIn($('#oerr'), 'Not saved. Check your connection and try again.'); });
    };
    $$('[data-doc]').forEach(function (b) { b.onclick = function () { download(b, 'pt_doc', { fileId: id, docId: b.getAttribute('data-doc') }, b.getAttribute('data-name')); }; });
    $$('input[type=file][data-need]').forEach(function (inp) { inp.onchange = function () { upload(inp); }; });
  }
  function copy(text) { try { navigator.clipboard.writeText(text); } catch (e) { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } }

  function sendDialog() {
    var f = CUR;
    var bg = document.createElement('div'); bg.className = 'dlg-bg';
    bg.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="Email link to client"><div class="card-h"><h2>Email link to client</h2><button class="btn btn-t" id="dx" aria-label="Close">' + ic('x') + '</button></div><div class="card-b">' +
      '<label class="f"><span>Add a line <span class="muted" style="font-weight:500">(optional)</span></span><textarea class="in" id="dm" maxlength="600" style="min-height:70px"></textarea></label><div id="dprev"><div class="loader" style="padding:20px 0"></div></div><p class="err" id="derr"></p>' +
      '<div class="box-act"><button class="btn btn-o" id="dc">Cancel</button><button class="btn btn-p" id="ds" disabled>' + ic('mail') + '<span>Send</span></button></div></div></div>';
    document.body.appendChild(bg);
    var close = function () { bg.remove(); };
    $('#dx', bg).onclick = close; $('#dc', bg).onclick = close; bg.onclick = function (e) { if (e.target === bg) close(); };
    var t = null;
    var prev = function () { api('pt_client_link', { fileId: f.id, message: $('#dm', bg).value }).then(function (j) { if (!j.ok) { $('#dprev', bg).innerHTML = ''; return errIn($('#derr', bg), j.message); } $('#dprev', bg).innerHTML = '<div class="mail"><div class="mh">To: ' + esc(j.preview.to) + '<br>Subject: ' + esc(j.preview.subject) + '</div>' + esc(j.preview.text) + '</div>'; $('#ds', bg).disabled = false; }).catch(function () {}); };
    prev();
    $('#dm', bg).oninput = function () { clearTimeout(t); t = setTimeout(prev, 400); };
    $('#ds', bg).onclick = function () { var b = this; busy(b, true); api('pt_client_link', { fileId: f.id, message: $('#dm', bg).value, send: true }).then(function (j) { busy(b, false); if (!j.ok) return errIn($('#derr', bg), j.message); close(); toast('Sent to ' + f.client.email); }).catch(function () {}); };
  }

  // A document or upload, fetched in parts (the server answers 3 MB at a time) and opened.
  function download(btn, action, body, name) {
    busy(btn, true);
    var all = [];
    var get = function (part) {
      return api(action, Object.assign({}, body, part ? { part: part } : {})).then(function (j) {
        if (!j.ok) throw new Error(j.message || 'Couldn’t open that file.');
        all.push(j.data);
        if (j.parts && (j.part || 0) + 1 < j.parts) return get((j.part || 0) + 1);
        return j;
      });
    };
    get(0).then(function (j) {
      var bin = atob(all.join('')), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([u8], { type: j.mime || 'application/pdf' }));
      var a = document.createElement('a'); a.href = url; a.download = name || j.name || 'document.pdf'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function (e) { if (e.message !== 'session') alert(e.message); }).then(function () { busy(btn, false); });
  }
  function upload(inp) {
    var files = Array.prototype.slice.call(inp.files || []), need = inp.getAttribute('data-need'), lab = inp.parentElement;
    if (!files.length) return;
    busy(lab, true);
    var one = function (file) {
      if (file.size > 25 * 1024 * 1024) return Promise.reject(new Error(file.name + ' is over 25 MB.'));
      return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('Couldn’t read ' + file.name)); }; r.readAsDataURL(file); }).then(function (b64) {
        var ps = L.parts(b64), id = Math.random().toString(36).slice(2) + Date.now().toString(36) + 'pt', hash = [file.name, file.size, file.lastModified].join('|');
        var send = function (i) {
          var body = { fileId: CUR.id, need: need, name: file.name, data: ps[i], hash: hash };
          if (ps.length > 1) body.part = { id: id.slice(0, 32).padEnd(16, 'x'), i: i, n: ps.length, size: L.size64(b64) };
          return api('pt_upload', body).then(function (j) { if (!j.ok) throw new Error(j.message || 'That upload didn’t go through.'); return i + 1 < ps.length ? send(i + 1) : j; });
        };
        return send(0);
      });
    };
    var chain = Promise.resolve(null);
    files.forEach(function (file) { chain = chain.then(function () { return one(file); }); });
    chain.then(function (j) { if (j && j.file) { CUR = j.file; drawVehicle(); } toast(files.length > 1 ? files.length + ' files uploaded' : 'Uploaded'); })
      .catch(function (e) { busy(lab, false); if (e.message !== 'session') alert(e.message); });
  }
  function watchValue() {
    clearTimeout(POLL);
    var id = CUR.id;
    POLL = setTimeout(function () {
      if (!CUR || CUR.id !== id || location.hash !== '#/v/' + encodeURIComponent(id)) return;
      api('pt_value', { fileId: id }).then(function (j) {
        if (!CUR || CUR.id !== id) return;
        if (j.ok && j.running) { var bar = $('.gauge .bar i'), p = $('#pct'); if (bar) bar.style.width = j.pct + '%'; if (p) p.textContent = j.pct + '%'; return watchValue(); }
        if (j.ok && j.file) { CUR = j.file; drawVehicle(); }
      }).catch(function () {});
    }, 2500);
  }

  // ------------------------------------------------------------ the website's tools: check a value, and put them on your site
  var LOADER_STATE = '';   // '', 'loading', 'ok', 'failed'
  function loadWidgets(done) {
    if (window.ECWidget || LOADER_STATE === 'ok') { LOADER_STATE = 'ok'; return done(true); }
    var s = document.createElement('script'); s.src = L.LOADER; s.async = true;
    s.onload = function () { LOADER_STATE = 'ok'; done(true); }; s.onerror = function () { LOADER_STATE = 'failed'; done(false); };
    document.head.appendChild(s);
  }
  function mountWidgets() { loadWidgets(function (ok) { if (ok && window.ECWidget && window.ECWidget.scan) window.ECWidget.scan(); if (!ok) $$('[data-ec-tool]').forEach(function (d) { d.innerHTML = '<div class="prev-off">The tool couldn’t load just now. Reload the page to try again.</div>'; }); }); }
  var VAL_TOOL = 'total-loss';
  function valuesPage() {
    var code = S.firm ? S.firm.code : '';
    var tabs = L.TOOLS.map(function (t) { return '<button data-t="' + t.id + '" class="' + (VAL_TOOL === t.id ? 'on' : '') + '">' + esc(t.name) + '</button>'; }).join('');
    var tool = L.TOOLS.filter(function (t) { return t.id === VAL_TOOL; })[0];
    shell('#/values', '<div class="card"><div class="toolbar"><div class="seg">' + tabs + '</div></div><div class="card-b"><p class="small muted" style="margin-bottom:12px">' + esc(tool.text) + '</p><div data-ec-tool="' + esc(VAL_TOOL) + '" data-in="portal"' + (code ? ' data-firm="' + esc(code) + '"' : '') + '><div class="loader"></div></div></div></div>', { eyebrow: firmEyebrow(), title: 'Check a value', sub: 'Our live tools, the same ones on estimateconsultants.com. Free values from current market data; reports ordered here are linked to your firm.' });
    $$('.seg button').forEach(function (b) { b.onclick = function () { VAL_TOOL = b.getAttribute('data-t'); valuesPage(); }; });
    mountWidgets();
    runsCard();
  }
  // The values this person ran, wherever they ran them: here, the website or the phone app (Kevin, Dec 31 2026). One already on a vehicle opens it.
  var RUNS = null;
  function runsCard() {
    if (S.admin) return;
    function put() {
      var m = $('#main'), o = $('#runs'); if (!m || !RUNS || !RUNS.length || location.hash.indexOf('#/values') !== 0) return;
      var h = '<h3 class="rh">Your values</h3><div class="runs">' + RUNS.slice(0, 20).map(function (r) {
        var go = r.fileId ? '#/v/' + encodeURIComponent(r.fileId) : String(r.link || '').indexOf(L.SITE + '/') === 0 ? r.link : '', d = new Date(r.at);
        var inn = '<span><b>' + esc(r.car) + '</b><small>' + (r.kind === 'dv' ? 'Diminished value' : 'MarketTrue Market Value') + (isNaN(d) ? '' : ', ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) + '</small></span><strong>' + L.dollars(r.value) + '</strong>';
        return go ? '<a href="' + esc(go) + '"' + (r.fileId ? '' : ' target="_blank" rel="noopener"') + '>' + inn + '</a>' : '<div>' + inn + '</div>'; }).join('') + '</div>';
      if (!o) { o = document.createElement('div'); o.id = 'runs'; o.className = 'card card-b'; o.style.marginTop = '16px'; m.appendChild(o); } o.innerHTML = h;
    }
    put(); api('pt_runs').then(function (j) { if (j && j.ok) { RUNS = j.runs || []; put(); } }).catch(function () {});
  }
  var ONE = false, COLOR = '', TITLE = '', PICK = L.TABS.map(function (t) { return t.id; });   // the box: which tools (the first ticked opens first), the firm's color and heading
  try { var bx = JSON.parse(localStorage.getItem(KEY + '_box') || 'null'); if (bx) { var pk = PICK.filter(function (x) { return bx.p.indexOf(x) >= 0; }); if (pk.length) PICK = pk; COLOR = String(bx.c || ''); TITLE = String(bx.t || ''); } } catch (e) {}
  function keepBox() { try { localStorage.setItem(KEY + '_box', JSON.stringify({ p: PICK, c: COLOR, t: TITLE })); } catch (e) {} }
  // One box, one code (Kevin, Dec 30 2026, 11:20 PM: "make the website tools in the partner portal simpler"): what to show, the color, a heading, Copy. Codes for a single tool or
  // the dark look that are already on a site keep working; one tool alone is one box ticked.
  function toolsPage() {
    if (!S.firm) { location.hash = '#/'; return; }
    var code = S.firm.code; keepBox();
    var snip = L.allCode(code, { tabs: PICK, color: COLOR, title: TITLE });
    var picks = L.TABS.map(function (t) { var on = PICK.indexOf(t.id) >= 0; return '<label class="tk"><input type="checkbox" data-tk="' + t.id + '"' + (on ? ' checked' : '') + (on && PICK.length === 1 ? ' disabled' : '') + '><span>' + esc(t.name) + '</span></label>'; }).join('');
    shell('#/tools', '<section class="card tool"><div class="l">' +
      '<h3>Show</h3><div class="tks" role="group" aria-label="Tools to show">' + picks + '</div>' +
      '<div class="bxc"><label for="bxc">Color</label><input type="color" id="bxc" value="' + esc(COLOR || '#1d3557') + '">' + (COLOR ? '<button class="btn btn-t btn-s" id="bxr">Reset</button>' : '') + '</div>' +
      '<label class="f"><span>Heading <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" id="bxt" maxlength="70" value="' + esc(TITLE) + '"></label>' +
      '<div class="tl-act"><button class="btn btn-p" id="cpall">' + ic('copy') + '<span>Copy code</span></button><a class="btn btn-o" id="mailweb" href="#">' + ic('mail') + '<span>Email it to your web person</span></a></div>' +
      '<p class="small muted">Paste it into a code or HTML block on your page.</p>' +
      '<details class="one"' + (ONE ? ' open' : '') + '><summary>Where to paste it</summary><dl class="hows"><dt>WordPress</dt><dd>Edit the page, press +, choose Custom HTML.</dd><dt>Squarespace</dt><dd>Edit the page, add a block, choose Code (Core plan and above).</dd>' +
      '<dt>Wix</dt><dd>Add, Embed code, Embed HTML, then Code. Drag the box to about 900 pixels tall.</dd><dt>Webflow</dt><dd>Drag an Embed element onto the page.</dd><dt>GoDaddy</dt><dd>Edit the page, add a section, choose HTML.</dd></dl><div class="code">' + esc(snip) + '</div></details>' +
      '</div><div class="r"><div data-ec-tool="all" data-in="preview" data-tools="' + esc(PICK.join(',')) + '" data-firm="' + esc(code) + '"' + (COLOR ? ' data-color="' + esc(COLOR) + '"' : '') + (TITLE ? ' data-title="' + esc(TITLE) + '"' : '') + '><div class="loader"></div></div></div></section>' +
      '<section class="card" style="margin-top:16px"><div class="card-b lnk"><div><h3>Your client link</h3><p class="small muted" style="margin-top:4px">For a client who wants to start online. Their vehicle is added to your list.</p></div><button class="btn btn-o btn-s" id="cpl">' + ic('copy') + '<span>Copy link</span></button></div></section>',
      { eyebrow: firmEyebrow(), title: 'Website tools', sub: 'Put our value tools on your website. We email you when someone uses them, and list them under <a href="#/visitors">Visitors</a>.' });
    $('#cpall').onclick = function () { copy(snip); toast('Code copied'); };
    $('#bxt').onchange = function () { TITLE = this.value.replace(/\s+/g, ' ').trim(); toolsPage(); };
    $('#bxc').onchange = function () { COLOR = this.value; toolsPage(); };
    var bxr = $('#bxr'); if (bxr) bxr.onclick = function () { COLOR = ''; toolsPage(); };
    $$('[data-tk]').forEach(function (i) { i.onchange = function () { PICK = L.TABS.map(function (t) { return t.id; }).filter(function (x) { return $('[data-tk="' + x + '"]').checked; }); toolsPage(); }; });
    var od = $('details.one'); od.ontoggle = function () { ONE = od.open; };
    $('#cpl').onclick = function () { copy(L.clientStartLink(code)); toast('Link copied'); };
    $('#mailweb').href = 'mailto:?subject=' + encodeURIComponent('Code for our website: vehicle value tool') + '&body=' + encodeURIComponent('Please add our vehicle value tool to our website. Paste this into a code or HTML block where it should appear. It sizes itself to fit.\n\n' + snip);
    mountWidgets();
  }

  // ------------------------------------------------------------ who used the firm's tool on its own website (Kevin, Dec 30 2026)
  function visitorsPage() {
    if (!S.firm) { location.hash = '#/'; return; }
    var head = { eyebrow: firmEyebrow(), title: 'Website visitors', sub: 'People who checked a vehicle with the tool on your website. They were told their details are shared with you.' };
    loading('#/visitors', head);
    api('pt_leads').then(function (j) {
      if (!j.ok) return shell('#/visitors', '<div class="card card-b">' + esc(j.message) + '</div>', head);
      if (!j.leads.length) return shell('#/visitors', '<div class="card card-b"><p>No visitors yet. Add the tool to your website and they show here.</p><p style="margin-top:12px"><a class="btn btn-p" href="#/tools">Get the code</a></p></div>', head);
      shell('#/visitors', '<div class="stack">' + j.leads.map(function (x) {
        return '<section class="card vis"><div class="card-b"><div class="vis-h"><div><h3>' + esc(x.vehicle) + '</h3><p><a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></p></div><span class="small muted">' + esc(L.dateText(x.at)) + '</span></div>' +
          '<div class="vis-v">' + x.lines.map(function (l) { return '<div><span>' + esc(l[0]) + '</span><b>' + esc(l[1]) + '</b></div>'; }).join('') + '</div><p class="small muted">' + BEFORE + '. VIN ' + esc(x.vin) + (x.miles ? ', ' + Number(x.miles).toLocaleString('en-US') + ' miles' : '') + '</p>' +
          (x.fileId ? '<p style="margin-top:10px"><a class="btn btn-o btn-s" href="#/v/' + encodeURIComponent(x.fileId) + '">Open their vehicle</a></p>' : '') + '</div></section>';
      }).join('') + '</div>', head);
    }).catch(function () {});
  }

  // ------------------------------------------------------------ team and firm details
  function teamPage() {
    if (!S.firm) { location.hash = '#/'; return; }
    var teamHead = { eyebrow: firmEyebrow(), title: 'Team', sub: 'Everyone at ' + esc(S.firm.name) + ' who can sign in and see the firm’s vehicles.' };
    loading('#/team', teamHead);
    api('pt_team').then(function (j) {
      if (!j.ok) return shell('#/team', '<div class="card card-b err">' + esc(j.message) + '</div>', teamHead);
      var admin = S.me.role === 'admin';
      var rows = j.members.map(function (m) {
        return '<div class="item"><span class="ic">' + ic('team') + '</span><div class="x"><b>' + esc(m.name || m.email) + (m.email === S.me.email ? ' <span class="muted" style="font-weight:500">(you)</span>' : '') + '</b><span>' + esc(m.email) + ' · ' + (m.role === 'admin' ? 'Admin' : 'Staff') + (m.active ? '' : ' · Access off') + (m.last ? ' · Last signed in ' + esc(L.dateText(m.last)) : m.active ? ' · Not signed in yet' : '') + '</span></div>' +
          (admin && m.active && m.email !== S.me.email ? '<button class="btn btn-t btn-s" data-off="' + esc(m.email) + '">Turn off</button>' : '') + '</div>';
      }).join('');
      var add = admin ? '<form id="mf" style="margin-top:18px;border-top:1px solid var(--line2);padding-top:16px"><h3 style="margin-bottom:10px">Add a person</h3><div class="f2"><label class="f"><span>Name</span><input class="in" name="name" maxlength="80"></label><label class="f"><span>Email</span><input class="in" name="email" type="email" required maxlength="120"></label></div>' +
        '<label class="f"><span>Access</span><select class="in" name="role"><option value="staff">Staff: vehicles, orders, payments and documents</option><option value="admin">Admin: also adds and turns off people</option></select></label><p class="err" id="merr"></p><div class="row" style="justify-content:space-between"><span class="small muted">They sign in at partners.estimateconsultants.com with that email.</span><button class="btn btn-p" type="submit">Add person</button></div></form>' : '';
      var firm = '<form id="ff"><label class="f"><span>Firm name</span><input class="in" name="firmName" value="' + esc(S.firm.name) + '"' + (admin ? '' : ' disabled') + ' maxlength="100"></label><label class="f"><span>Phone</span><input class="in" name="phone" type="tel" value="' + esc(S.firm.phone) + '"' + (admin ? '' : ' disabled') + ' maxlength="20"></label>' +
        '<dl class="kv" style="margin-bottom:14px"><dt>Firm code</dt><dd>' + esc(S.firm.code) + '</dd></dl>' + (admin ? '<p class="err" id="fferr"></p><div class="row" style="justify-content:space-between"><span id="ffsaved"></span><button class="btn btn-o btn-s" type="submit">Save</button></div>' : '') + '</form>';
      shell('#/team', '<div class="grid2"><div>' + card('People', rows + add) + '</div><div>' + card('Firm details', firm) + '</div></div>', teamHead);
      $$('[data-off]').forEach(function (b) { b.onclick = function () { if (!confirm('Turn off access for ' + b.getAttribute('data-off') + '?')) return; busy(b, true); api('pt_member_off', { email: b.getAttribute('data-off') }).then(function (x) { if (!x.ok) { busy(b, false); return alert(x.message); } teamPage(); toast('Access turned off'); }).catch(function () {}); }; });
      var mf = $('#mf'); if (mf) mf.onsubmit = function (e) { e.preventDefault(); var b = $('button[type=submit]', mf); busy(b, true); api('pt_member_add', { name: mf.name.value, email: mf.email.value, role: mf.role.value }).then(function (x) { busy(b, false); if (!x.ok) return errIn($('#merr'), x.message); teamPage(); toast('Person added'); }).catch(function () {}); };
      var ff = $('#ff'); if (admin) ff.onsubmit = function (e) { e.preventDefault(); var b = $('button[type=submit]', ff); busy(b, true); api('pt_firm_save', { firmName: ff.firmName.value, phone: ff.phone.value }).then(function (x) { busy(b, false); if (!x.ok) return errIn($('#fferr'), x.message); S.firm = x.firm; errIn($('#fferr')); $('#ffsaved').innerHTML = '<span class="ok-line">' + ic('check') + 'Saved</span>'; }).catch(function () {}); };
    }).catch(function () {});
  }

  // ------------------------------------------------------------ the office: firms
  function firmsPage() {
    if (!S.admin) { location.hash = '#/'; return; }
    var firmsHead = { eyebrow: 'Office view', title: 'Firms', sub: 'Every firm account. Open one to see its vehicles.' };
    loading('#/firms', firmsHead);
    api('pt_firms').then(function (j) {
      if (!j.ok) return shell('#/firms', '<div class="card card-b err">' + esc(j.message) + '</div>', firmsHead);
      var rows = j.firms.map(function (f) { return '<tr data-c="' + esc(f.code) + '"><td class="c1"><b>' + esc(f.name) + '</b><span>' + esc(f.code) + '</span></td><td>' + esc(f.phone ? f.phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3') : '') + '</td><td>' + f.vehicles + '</td><td class="muted small">' + esc(L.dateText(f.created)) + '</td></tr>'; }).join('');
      var cards = j.firms.map(function (f) { return '<a href="#/firm/' + encodeURIComponent(f.code) + '"><div class="t1"><b>' + esc(f.name) + '</b><span class="muted">' + f.vehicles + ' vehicles</span></div><div class="t2">' + esc(f.code) + '</div></a>'; }).join('');
      shell('#/firms', '<div class="card">' + (j.firms.length ? '<table class="lst"><thead><tr><th>Firm</th><th>Phone</th><th>Vehicles</th><th>Since</th></tr></thead><tbody>' + rows + '</tbody></table><div class="cards-m">' + cards + '</div>' : '<div class="empty"><h3>No firms yet</h3><p>Firms appear here when they set up an account.</p></div>') + '</div>' +
        '<div class="grid2" style="margin-top:16px"><div>' + card('Add a firm', '<form id="af"><div class="f2"><label class="f"><span>Firm name</span><input class="in" name="firmName" maxlength="100"></label><label class="f"><span>Firm code <span class="muted" style="font-weight:500">(optional)</span></span><input class="in" name="code" maxlength="16" style="text-transform:uppercase"></label></div><div class="f2"><label class="f"><span>Admin’s name</span><input class="in" name="name" maxlength="80"></label><label class="f"><span>Admin’s email</span><input class="in" name="adminEmail" type="email" maxlength="120"></label></div><label class="f"><span>Phone</span><input class="in" name="phone" type="tel" maxlength="20"></label><p class="err" id="aferr"></p><div class="row" style="justify-content:flex-end"><button class="btn btn-p" type="submit">Add firm</button></div></form>') + '</div>' +
        '<div>' + card('Put a file under a firm', '<form id="lf"><label class="f"><span>File number</span><input class="in" name="fileId" placeholder="EC-2026-5001" maxlength="40"></label><label class="f"><span>Firm</span><select class="in" name="firm">' + j.firms.map(function (f) { return '<option value="' + esc(f.code) + '">' + esc(f.name) + '</option>'; }).join('') + '</select></label><p class="err" id="lferr"></p><div class="row" style="justify-content:flex-end"><button class="btn btn-o" type="submit"' + (j.firms.length ? '' : ' disabled') + '>Link file</button></div></form>') + '</div></div>', firmsHead);
      $$('tbody tr').forEach(function (tr) { tr.onclick = function () { location.hash = '#/firm/' + encodeURIComponent(tr.getAttribute('data-c')); }; });
      $('#af').onsubmit = function (e) { e.preventDefault(); var f = e.target, b = $('button', f); busy(b, true); api('pt_firm_add', { firmName: f.firmName.value, code: f.code.value, name: f.name.value, adminEmail: f.adminEmail.value, phone: f.phone.value }).then(function (x) { busy(b, false); if (!x.ok) return errIn($('#aferr'), x.message); firmsPage(); toast('Firm added'); }).catch(function () {}); };
      $('#lf').onsubmit = function (e) { e.preventDefault(); var f = e.target, b = $('button', f); busy(b, true); api('pt_link', { fileId: f.fileId.value.trim().toUpperCase(), firm: f.firm.value }).then(function (x) { busy(b, false); if (!x.ok) return errIn($('#lferr'), x.message); errIn($('#lferr')); toast('File linked'); }).catch(function () {}); };
    }).catch(function () {});
  }

  // ------------------------------------------------------------ routes
  function route() {
    clearTimeout(POLL); clearTimeout(LIVE);
    $$('.dlg-bg').forEach(function (d) { d.remove(); });
    var h = location.hash || '#/';
    if (/^#\/(c|o)\//.test(h)) {
      app.innerHTML = '<div class="wrap" style="max-width:560px;padding-top:12vh"><div class="card card-b"><h2>This link is no longer active</h2><p class="muted" style="margin-top:8px">Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a> and we’ll send a new one.</p></div></div>';
      return;
    }
    if (!S.token) return signinPage();
    if (!S.me) {
      app.innerHTML = '<div class="loader" style="padding-top:30vh"></div>';
      return api('pt_me').then(function (j) { if (!j.ok) return signinPage(j.message); keep(j); route(); }).catch(function () {});
    }
    if (S.setup) return setupPage();
    window.scrollTo(0, 0);
    var m;
    if ((m = /^#\/v\/(.+)$/.exec(h))) return vehiclePage(decodeURIComponent(m[1]));
    if (h === '#/add') return addPage();
    if (h === '#/messages') return messagesPage();
    if (h === '#/values') return valuesPage();
    if (h === '#/tools') return toolsPage();
    if (h === '#/visitors') return visitorsPage();
    if (h === '#/team') return teamPage();
    if (h === '#/firms') return firmsPage();
    if ((m = /^#\/firm\/(.+)$/.exec(h))) { S.firmView = decodeURIComponent(m[1]); S.files = null; return listPage(true); }
    if (S.admin && S.firmView) { S.firmView = ''; S.files = null; }
    return listPage();
  }
  window.addEventListener('hashchange', route);
  route();
})();
