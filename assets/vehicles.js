/* Estimate Consultants firm accounts: a firm's client vehicles (list, one vehicle, the client's page, the office page).
   Sign-in is handled by app.js; everything here talks to the main site's /api/partner. */
(function () {
  "use strict";
  var E = window.ECP, $ = E.$, $$ = E.$$, esc = E.esc, toast = E.toast, busy = E.busy;
  var PAPI = window.EC_PAPI || "https://www.estimateconsultants.com/api/partner";
  var TOOL = "https://www.estimateconsultants.com/markettrue-value.html";
  var V = { me: null, file: null, id: "", c: "", o: "", cfile: null, ofile: null, filter: "", edit: false, svc: "" };

  function papi(payload) {
    return fetch(PAPI, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error("We couldn't reach the server. Please check your connection and try again."); })
      .then(function (res) {
        if (res && res.ok === false) {
          var e = new Error(res.error || "Something went wrong.");
          if (/session has ended/i.test(e.message)) { E.signOutLocal(); location.hash = "#/signin"; }
          throw e;
        }
        return res;
      });
  }
  function fapi(action, more) { return papi(Object.assign({ action: action, token: E.state.token }, more || {})); }
  function usd(cents) { var s = (cents / 100).toFixed(2).replace(/\.00$/, ""); return "$" + s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function dollars(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function when(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function whenT(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
  function size(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  var STAGE = { added: ["Added", "s-added"], need: ["We need something", "s-need"], pay: ["Waiting on payment", "s-pay"], working: ["In progress", "s-work"], ready: ["Ready", "s-ready"], closed: ["Archived", "s-added"] };
  function pill(stage) { var s = STAGE[stage] || STAGE.added; return '<span class="vpill ' + s[1] + '">' + s[0] + "</span>"; }
  function copy(text, okMsg) {
    var done = function () { toast(okMsg || "Copied."); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    fallback();
    function fallback() { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (e) {} t.remove(); }
  }

  /* ================= the list (on the account page) ================= */
  function loadList() {
    var box = $("vList"); if (!box) return;
    if (!V.me) box.innerHTML = '<div class="sk"></div><div class="sk"></div>';
    fapi("me", { archived: !!V.arch }).then(function (r) { V.me = r; renderList(); }).catch(function (e) { box.innerHTML = '<p class="quiet">' + esc(e.message) + "</p>"; });
  }
  function renderList() {
    var box = $("vList"), all = V.me.files, q = V.filter.toLowerCase();
    $("vSearchW").hidden = all.length < 7;
    var list = q ? all.filter(function (x) { return (x.client + " " + x.vehicle + " " + x.vin).toLowerCase().indexOf(q) >= 0; }) : all;
    if (!all.length) { box.innerHTML = V.arch ? '<p class="quiet">Nothing archived.</p>' : '<div class="vempty"><b>No vehicles yet</b><span>Add a client\'s vehicle with its VIN. You\'ll see our value in about a minute and can order from there.</span></div>'; return; }
    if (!list.length) { box.innerHTML = '<p class="quiet">Nothing matches that search.</p>'; return; }
    box.innerHTML = list.map(function (x) {
      return '<a class="vrow" href="#/v/' + x.id + '"><span class="vr-main"><b>' + esc(x.client) + "</b><span>" + esc(x.vehicle) + "</span></span>" +
        '<span class="vr-val">' + (x.value ? "<b>" + dollars(x.value) + "</b><span>" + (x.certified ? "Appraised" : "MarketTrue") + "</span>" : "") + "</span>" +
        '<span class="vr-st">' + pill(x.stage) + (x.due ? '<span class="vr-due">' + usd(x.due) + " due</span>" : "") + "</span>" +
        '<svg class="vr-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>';
    }).join("");
  }

  /* ================= add or edit a vehicle ================= */
  var F = ["vfName", "vfEmail", "vfPhone", "vfVin", "vfMiles", "vfZip", "vfInsurer", "vfClaim", "vfLoss", "vfOffer", "vfNote"];
  function openForm(f) {
    V.edit = !!f;
    F.forEach(function (id) { $(id).value = ""; });
    $("vfFor").value = "total"; $("vfErr").textContent = ""; $("vfMore").open = false;
    $("vfTitle").textContent = f ? "Edit details" : "Add a vehicle"; $("vfSave").textContent = f ? "Save" : "Add vehicle"; $("vfNoteW").hidden = !!f;
    if (f) {
      $("vfName").value = f.client.name; $("vfEmail").value = f.client.email || ""; $("vfPhone").value = f.client.phone || "";
      $("vfVin").value = f.veh.vin; $("vfMiles").value = f.veh.miles ? Number(f.veh.miles).toLocaleString("en-US") : ""; $("vfZip").value = f.veh.zip || ""; $("vfFor").value = f.purpose;
      var c = f.claim || {}; $("vfInsurer").value = c.insurer || ""; $("vfClaim").value = c.claimNo || ""; $("vfLoss").value = c.lossDate || ""; $("vfOffer").value = c.offer ? Number(c.offer).toLocaleString("en-US") : "";
      if (c.insurer || c.claimNo || c.lossDate || c.offer) $("vfMore").open = true;
    }
    E.openModal("vehModal");
  }
  function formData() {
    return { clientName: $("vfName").value, clientEmail: $("vfEmail").value, clientPhone: $("vfPhone").value, vin: $("vfVin").value, miles: $("vfMiles").value, zip: $("vfZip").value, purpose: $("vfFor").value,
      insurer: $("vfInsurer").value, claimNo: $("vfClaim").value, lossDate: $("vfLoss").value, offer: $("vfOffer").value, note: $("vfNote").value };
  }
  function saveForm(again) {
    var d = formData(), btn = $("vfSave"), err = $("vfErr"); err.textContent = "";
    if (!d.clientName.trim()) { err.textContent = "Please enter the client's name."; $("vfName").focus(); return; }
    var vin = d.vin.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (vin.length !== 17 || /[IOQ]/.test(vin)) { err.textContent = "Please enter the full 17-character VIN (no I, O or Q)."; $("vfVin").focus(); return; }
    busy(btn, true, "Saving…");
    var call = V.edit ? fapi("edit", Object.assign({ id: V.id }, d)) : fapi("add", Object.assign({ again: !!again }, d));
    call.then(function (r) {
      if (r.duplicate) { busy(btn, false); err.innerHTML = esc(r.message) + ' <a href="#/v/' + r.duplicate + '" data-close>Open it</a> or <button class="link" type="button" id="vfAgain">add it again</button>.'; $("vfAgain").onclick = function () { saveForm(true); }; return; }
      busy(btn, false); E.closeModals(); V.me = null;
      if (V.edit) { V.file = r.file; renderFile(); toast("Saved."); } else location.hash = "#/v/" + r.file.id;
    }).catch(function (e) { busy(btn, false); err.textContent = e.message; });
  }

  /* ================= one vehicle ================= */
  function loadFile(id, query) {
    V.id = id; var box = $("vBody");
    if (!V.file || V.file.id !== id) { V.file = null; box.innerHTML = '<div class="sk tall"></div><div class="sk"></div><div class="sk"></div>'; }
    var s = /(?:^|&)s=(cs_[A-Za-z0-9_]+)/.exec(query || "");
    var pre = s ? papi({ action: "confirm", session: s[1] }).then(function (r) { if (r.ok) toast("Payment received. Thank you."); }).catch(function () {}).then(function () { try { history.replaceState(null, "", "#/v/" + id); } catch (e) {} }) : Promise.resolve();
    var meP = V.me ? Promise.resolve() : fapi("me").then(function (r) { V.me = r; });
    pre.then(function () { return meP; }).then(function () { return fapi("file", { id: id }); }).then(function (r) { V.file = r.file; renderFile(); })
      .catch(function (e) { box.innerHTML = '<div class="card block"><p class="quiet">' + esc(e.message) + '</p><p><a class="link" href="#/dashboard">All vehicles</a></p></div>'; });
  }
  function refreshFile() { if (!V.id || !E.state.token) return; fapi("file", { id: V.id }).then(function (r) { var was = V.file; V.file = r.file; if (!was || was.updated !== r.file.updated) renderFile(); }).catch(function () {}); }
  function toolUrl(f, report) {
    var forMap = { estate: "estate", divorce: "divorce", bank: "bank", donation: "donation" };
    if (report && f.vr) return f.vr.url + "&pro=" + encodeURIComponent(V.me.firm.code);
    return TOOL + "?for=" + (forMap[f.purpose] || "general") + "&pro=" + encodeURIComponent(V.me.firm.code) + "&pf=" + encodeURIComponent(f.pf) + "#vin=" + f.veh.vin + (f.veh.miles ? "&mi=" + f.veh.miles : "") + (f.veh.zip ? "&zip=" + f.veh.zip : "");
  }
  function nextStep(f) {
    var open = f.needs.filter(function (n) { return !n.done; }), del = f.docs.filter(function (d) { return d.kind === "deliverable"; });
    if (f.stage === "ready") return '<div class="vnext ok"><div><b>The appraisal is ready.</b><span>Download it below, or send your client the link to download it.</span></div><div class="vnext-act">' + (del[0] ? '<a class="btn btn-gold sm" href="' + esc(del[0].url) + '" target="_blank" rel="noopener">Download</a>' : "") + '<button class="btn btn-outline sm" type="button" data-do="share">Send to client</button></div></div>';
    if (open.length) return '<div class="vnext warn"><div><b>We need something from you</b><ul>' + open.map(function (n) { return "<li>" + esc(n.text) + "</li>"; }).join("") + '</ul></div><div class="vnext-act"><button class="btn btn-gold sm" type="button" data-do="pick">Add a document</button></div></div>';
    if (f.due) return '<div class="vnext"><div><b>' + usd(f.due) + " due" + (del.length ? " to download the appraisal" : " to start the appraisal") + '</b><span>Pay by card here, or send your client the link to pay.</span></div><div class="vnext-act"><button class="btn btn-gold sm" type="button" data-do="pay" data-inv="' + f.invoices.filter(function (i) { return !i.paid; })[0].id + '">Pay by card</button><button class="btn btn-outline sm" type="button" data-do="share">Send to client</button></div></div>';
    if (f.stage === "working") return '<div class="vnext"><div><b>We\'re working on it.</b><span>We\'ll email you when it\'s ready, or if we need anything.</span></div></div>';
    return "";
  }
  function renderFile() {
    var f = V.file, me = V.me, box = $("vBody"); if (!f || !me) return;
    var c = f.claim || {}, h = "";
    h += '<p class="vback"><a class="link" href="#/dashboard">All vehicles</a></p>';
    h += '<div class="vhead"><div><p class="kicker">' + esc(f.purposeName) + "</p><h1>" + esc(f.client.name) + '</h1><p class="vsub">' + esc(f.vehicle) + " · VIN " + esc(f.veh.vin) + (f.veh.miles ? " · " + Number(f.veh.miles).toLocaleString("en-US") + " miles" : "") + "</p></div><div>" + pill(f.stage) + "</div></div>";
    h += nextStep(f);

    // value
    h += '<div class="card block"><h2>Value</h2>';
    if (f.value) {
      var cert = f.value.src === "certified";
      h += '<div class="vvalue"><div><span class="vv-l">' + (cert ? esc(f.value.label || "Appraised value") : "MarketTrue Market Value") + '</span><b class="vv-n">' + dollars(f.value.amount) + '</b><span class="vv-s">Before sales tax, title and tag fees' + (cert ? "" : ". Our value from comparable vehicles for sale now; a certified appraisal confirms it") + ".</span></div>";
      if (f.vr) h += '<div class="vv-act">' + (f.vr.paid ? '<a class="btn btn-outline sm" href="' + esc(toolUrl(f, true)) + '" target="_blank" rel="noopener">Open the Valuation Report</a>' : '<a class="btn btn-outline sm" href="' + esc(toolUrl(f, true)) + '" target="_blank" rel="noopener">Valuation Report, ' + usd(me.vr.cents) + "</a>") + "</div>";
      h += "</div>";
      if (f.vr && !f.vr.paid) h += '<p class="quiet">The Valuation Report shows the comparable vehicles and adjustments behind the value, ready in minutes (<s>' + usd(me.vr.list) + "</s> " + usd(me.vr.cents) + " for your firm). It is not a certified appraisal.</p>";
    } else {
      h += '<p class="sub">Free, in about a minute. It opens our value tool with this vehicle filled in, and the value is saved here.</p><a class="btn btn-gold" href="' + esc(toolUrl(f)) + '" target="_blank" rel="noopener">Get the value</a>';
    }
    h += "</div>";

    // order
    h += (f.orders.length && !V.svc ? '<details class="card block vfold"><summary><h2>Order something else</h2></summary>' : '<div class="card block"><h2>Order an appraisal</h2>') + '<p class="sub">Your firm pays 15% less on every one. A certified appraisal is reviewed and signed by a certified appraiser.</p><div class="vsvcs">' +
      me.services.map(function (s) {
        return '<label class="vsvc"><input type="radio" name="vsvc" value="' + s.id + '"' + (V.svc === s.id ? " checked" : "") + '><span><b>' + esc(s.name) + "</b>" + (s.later ? "<small>" + usd(s.later) + " more at the insurer's offer. Not charged if the offer doesn't at least cover the full fee.</small>" : s.id === "ask" ? "<small>Tell us what you need and we'll send a price.</small>" : "") + "</span>" +
          (s.cents ? '<span class="vprice"><s>' + usd(s.list) + "</s><b>" + usd(s.cents) + "</b></span>" : '<span class="vprice"></span>') + "</label>";
      }).join("") + '</div><div class="vorder-foot"><button class="btn btn-gold" type="button" data-do="order">Continue</button></div>' + (f.orders.length && !V.svc ? "</details>" : "</div>");

    // invoices
    if (f.invoices.length) {
      h += '<div class="card block"><h2>Invoices</h2><div class="rows">' + f.invoices.map(function (i) {
        return '<div class="trow"><div><b>' + esc(i.desc) + "</b><span>" + usd(i.cents) + (i.list > i.cents ? " (15% off " + usd(i.list) + ")" : "") + " · " + (i.paid ? "Paid " + when(i.paid.at) : "Not paid yet") + (i.note ? "<br>" + esc(i.note) : "") + "</span></div>" +
          (i.paid ? '<span class="vpill s-ready">Paid</span>' : '<div class="vbtns"><button class="btn btn-gold sm" type="button" data-do="pay" data-inv="' + i.id + '">Pay by card</button><button class="btn btn-outline sm" type="button" data-do="share">Send to client</button></div>') + "</div>";
      }).join("") + "</div></div>";
    }

    // documents
    h += '<div class="card block" id="vDocsCard"><div class="block-head"><h2>Documents</h2><button class="btn btn-outline sm" type="button" data-do="pick">Add documents</button></div>';
    h += '<div class="vdrop" id="vDrop">' + (f.docs.length ? "" : '<p class="quiet">The insurer\'s valuation report, the estimate, photos, the police report. Drop files here or use the button. PDF, photos, Word or Excel, up to 30 MB each.</p>') + '<div class="rows" id="vDocs">' + f.docs.map(docRow).join("") + '</div><div id="vUps"></div></div></div>';

    // notes
    h += '<div class="card block"><h2>Notes</h2><div class="vnotes">' + (f.notes.length ? f.notes.map(function (n) {
      return '<div class="vnote ' + (n.by === "office" ? "office" : "") + '"><span>' + esc(n.by === "office" ? "Estimate Consultants" : n.who || "You") + " · " + whenT(n.at) + "</span><p>" + esc(n.text).replace(/\n/g, "<br>") + "</p></div>";
    }).join("") : '<p class="quiet">Anything we should know about this vehicle or claim. We\'re emailed each note.</p>') + '</div><div class="vnote-add"><textarea id="vNote" rows="2" maxlength="2000" placeholder="Add a note"></textarea><button class="btn btn-outline sm" type="button" data-do="note">Add note</button></div></div>';

    // client and claim
    h += '<div class="card block"><div class="block-head"><h2>Client</h2><button class="link" type="button" data-do="edit">Edit</button></div><dl class="kv">' +
      [["Name", f.client.name], ["Email", f.client.email], ["Phone", f.client.phone], ["ZIP", f.veh.zip ? f.veh.zip + (f.veh.state ? " (" + f.veh.state + ")" : "") : ""], ["Insurer", c.insurer], ["Claim number", c.claimNo], ["Date of loss", c.lossDate ? when(c.lossDate + "T12:00:00") : ""], ["Insurer's value", c.offer ? dollars(c.offer) + " before tax and fees" : ""]]
        .filter(function (x) { return x[1]; }).map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") +
      '</dl><div class="trow last"><div><b>Send to the client</b><span>A link where your client can pay and download the appraisal, or start their own file with us.</span></div><button class="btn btn-outline sm" type="button" data-do="share">Send to client</button></div></div>';
    h += '<p class="varch"><button class="link" type="button" data-do="archive">' + (f.archived ? "Put this vehicle back on the list" : "Archive this vehicle") + "</button></p>";
    box.innerHTML = h;
    bindDrop();
  }
  function docRow(d) {
    var who = d.kind === "deliverable" ? "From Estimate Consultants" : d.by === "office" ? "From Estimate Consultants" : "Added by " + (d.who || "your firm");
    return '<div class="trow"><div><b>' + esc(d.name) + "</b><span>" + who + " · " + when(d.at) + " · " + size(d.size) + "</span></div>" +
      (d.locked ? '<span class="vlock">Downloads once the invoice is paid</span>' : '<a class="btn btn-outline sm" href="' + esc(d.url) + '" target="_blank" rel="noopener">' + (d.kind === "deliverable" ? "Download" : "Open") + "</a>") + "</div>";
  }

  /* ---------- uploads: sent in pieces, with a gauge that fills ---------- */
  function b64(buf) { var s = "", u = new Uint8Array(buf), n = 0x8000; for (var i = 0; i < u.length; i += n) s += String.fromCharCode.apply(null, u.subarray(i, i + n)); return btoa(s); }
  function sendFiles(files, auth, boxId, after, extra) {
    var list = Array.prototype.slice.call(files || []); if (!list.length) return;
    var box = $(boxId), chain = Promise.resolve(), last = null, failed = 0;
    list.forEach(function (file, k) {
      var row = document.createElement("div"); row.className = "vup"; row.innerHTML = "<span>" + esc(file.name) + '</span><i><em style="width:0%"></em></i><small>0%</small>'; box.appendChild(row);
      var bar = row.querySelector("em"), pct = row.querySelector("small"), set = function (p) { bar.style.width = p + "%"; pct.textContent = Math.round(p) + "%"; };
      chain = chain.then(function () {
        if (!/\.(pdf|jpe?g|png|webp|heic|heif|gif|docx?|xlsx?|csv|txt)$/i.test(file.name)) throw new Error("That file type can't be added. Use a PDF, photo, Word, Excel or text file.");
        if (file.size > 30 * 1024 * 1024) throw new Error("That file is too large. The limit is 30 MB per file.");
        return papi(Object.assign({ action: "upStart", name: file.name, size: file.size }, auth, extra || {})).then(function (st) {
          var n = Math.max(1, Math.ceil(file.size / st.part)), i = 0;
          var step = function () {
            if (i >= n) return papi(Object.assign({ action: "upDone", doc: st.doc, quiet: k < list.length - 1 }, auth));
            return file.slice(i * st.part, (i + 1) * st.part).arrayBuffer().then(function (buf) { return papi(Object.assign({ action: "upPart", doc: st.doc, n: i, data: b64(buf) }, auth)); }).then(function () { i++; set(Math.min(99, i / n * 100)); return step(); });
          };
          return step();
        });
      }).then(function (r) { set(100); last = r; row.classList.add("done"); }, function (e) { failed++; row.classList.add("bad"); pct.textContent = e.message; });
    });
    chain.then(function () { if (last) after(last); if (!failed) toast(list.length > 1 ? list.length + " documents added." : "Document added."); });
  }
  function bindDrop() {
    var d = $("vDrop"); if (!d) return;
    ["dragenter", "dragover"].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.remove("over"); }); });
    d.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files) upload(e.dataTransfer.files); });
  }
  function upload(files) { sendFiles(files, { token: E.state.token, id: V.id }, "vUps", function (r) { V.file = r.file; V.me = null; fapi("me").then(function (m) { V.me = m; renderFile(); }); }); }

  /* ---------- order, pay, send to client ---------- */
  function openOrder() {
    var pick = document.querySelector("input[name=vsvc]:checked"), f = V.file;
    if (!pick) { toast("Choose what to order first.", true); return; }
    var s = V.me.services.filter(function (x) { return x.id === pick.value; })[0]; V.svc = s.id;
    $("ordWhat").textContent = s.name; $("ordFor").textContent = f.client.name + " · " + f.vehicle;
    $("ordPrice").innerHTML = s.cents ? "<s>" + usd(s.list) + "</s> <b>" + usd(s.cents) + "</b>" + (s.later ? '<small>' + usd(s.later) + " more at the insurer's offer</small>" : "") : "<small>We'll send a price</small>";
    $("ordDetailW").hidden = false; $("ordDetail").value = ""; $("ordDetailL").textContent = s.id === "ask" ? "What do you need?" : "Anything we should know? (optional)";
    $("ordAgree").checked = false; $("ordErr").textContent = "";
    $("ordPay").hidden = !s.cents; $("ordSend").textContent = s.cents ? "Order, and send the client the link to pay" : "Send the request";
    $("ordSend").className = s.cents ? "btn btn-outline" : "btn btn-gold";
    E.openModal("orderModal");
  }
  function placeOrder(payNow, btn) {
    var err = $("ordErr"); err.textContent = "";
    if (!$("ordAgree").checked) { err.textContent = "Please tick the box to confirm."; return; }
    if (V.svc === "ask" && !$("ordDetail").value.trim()) { err.textContent = "Please tell us what you need."; return; }
    busy(btn, true, "One moment…");
    fapi("order", { id: V.id, svc: V.svc, agree: true, detail: $("ordDetail").value }).then(function (r) {
      V.file = r.file; V.me = null; V.svc = "";
      if (payNow && r.invoice) return fapi("checkout", { id: V.id, inv: r.invoice }).then(function (c) { location.href = c.url; });
      busy(btn, false); E.closeModals();
      return fapi("me").then(function (m) { V.me = m; renderFile(); if (r.invoice) openShare(); else toast("Sent. We'll email you a price."); });
    }).catch(function (e) { busy(btn, false); err.textContent = e.message; });
  }
  function pay(inv, btn) { busy(btn, true, "Opening…"); fapi("checkout", { id: V.id, inv: inv }).then(function (c) { location.href = c.url; }).catch(function (e) { busy(btn, false); toast(e.message, true); }); }
  function openShare() {
    var f = V.file;
    $("shLink").value = f.clientLink; $("shEmail").value = f.client.email || ""; $("shMsg").value = ""; $("shErr").textContent = "";
    $("shWhat").textContent = f.due ? "Your client can pay the " + usd(f.due) + " invoice by card there and download the appraisal when it's finished. They can also start their own file with us from that page." : "Your client can download the appraisal there when it's finished, or start their own file with us.";
    E.openModal("shareModal");
  }
  function sendShare(btn) {
    var to = $("shEmail").value.trim(), err = $("shErr"); err.textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(to)) { err.textContent = "Please enter the client's email address."; $("shEmail").focus(); return; }
    busy(btn, true, "Sending…");
    fapi("share", { id: V.id, email: to, message: $("shMsg").value }).then(function (r) { busy(btn, false); E.closeModals(); V.file = r.file; renderFile(); toast("Sent to " + to + "."); })
      .catch(function (e) { busy(btn, false); err.textContent = e.message; });
  }
  function addNote(btn) {
    var t = $("vNote").value.trim(); if (!t) { $("vNote").focus(); return; }
    busy(btn, true, "Saving…");
    fapi("note", { id: V.id, text: t }).then(function (r) { V.file = r.file; renderFile(); toast("Note added."); }).catch(function (e) { busy(btn, false); toast(e.message, true); });
  }

  /* ================= the client's page (the link a firm sends) ================= */
  function loadClient(tok, query) {
    V.c = tok; var box = $("cBody"); box.innerHTML = '<div class="sk tall"></div><div class="sk"></div>';
    var s = /(?:^|&)s=(cs_[A-Za-z0-9_]+)/.exec(query || "");
    var pre = s ? papi({ action: "confirm", session: s[1] }).then(function (r) { if (r.ok) toast("Payment received. Thank you."); }).catch(function () {}).then(function () { try { history.replaceState(null, "", "#/c/" + tok); } catch (e) {} }) : Promise.resolve();
    pre.then(function () { return papi({ action: "cview", c: tok }); }).then(function (r) { V.cfile = r; renderClient(); })
      .catch(function (e) { box.innerHTML = '<div class="card block"><h2>This link didn\'t open</h2><p class="quiet">' + esc(e.message) + "</p></div>"; });
  }
  function renderClient() {
    var r = V.cfile, f = r.file, h = "", del = f.docs;
    h += '<div class="vhead"><div><p class="kicker">Sent by ' + esc(r.firm) + "</p><h1>" + (f.client.name ? "Hi " + esc(f.client.name) + "," : "Your vehicle") + '</h1><p class="vsub">' + esc(f.vehicle) + " · VIN " + esc(f.veh.vin) + "</p></div></div>";
    h += '<p class="clede">' + esc(r.firm) + " asked us to appraise your vehicle. We're Estimate Consultants, independent certified vehicle appraisers.</p>";
    var open = f.invoices.filter(function (i) { return !i.paid; });
    if (open.length) h += '<div class="card block"><h2>Payment</h2><div class="rows">' + f.invoices.map(function (i) {
      return '<div class="trow"><div><b>' + esc(i.desc) + "</b><span>" + usd(i.cents) + (i.list > i.cents ? ", with " + esc(r.firm) + "'s 15% discount taken off " + usd(i.list) : "") + (i.note ? "<br>" + esc(i.note) : "") + "</span></div>" +
        (i.paid ? '<span class="vpill s-ready">Paid</span>' : '<button class="btn btn-gold sm" type="button" data-cpay="' + i.id + '">Pay by card</button>') + "</div>";
    }).join("") + '</div><p class="quiet">Card payments are taken by Stripe, and Stripe emails your receipt.</p></div>';
    h += '<div class="card block"><h2>Your appraisal</h2>';
    if (f.value && f.value.src === "certified") h += '<div class="vvalue"><div><span class="vv-l">' + esc(f.value.label || "Appraised value") + '</span><b class="vv-n">' + dollars(f.value.amount) + '</b><span class="vv-s">Before sales tax, title and tag fees.</span></div></div>';
    if (del.length) h += '<div class="rows">' + del.map(function (d) { return '<div class="trow"><div><b>' + esc(d.name) + "</b><span>" + when(d.at) + " · " + size(d.size) + "</span></div>" + (d.locked ? '<span class="vlock">Downloads once the invoice is paid</span>' : '<a class="btn btn-gold sm" href="' + esc(d.url) + '" target="_blank" rel="noopener">Download</a>') + "</div>"; }).join("") + "</div>";
    else h += '<p class="quiet">' + (open.length ? "We start once the invoice is paid. " : f.orders.length ? "We're working on it. " : "") + "When your appraisal is finished you can download it here, on this same link.</p>";
    h += "</div>";
    h += '<div class="card block"><h2>Rather keep your own file with us?</h2><p class="sub">You can make your own account for this vehicle. You\'ll see each step, add documents and get your appraisal there.</p><a class="btn btn-outline" href="' + esc(f.portal) + '" target="_blank" rel="noopener">Start my own file</a></div>';
    h += '<p class="quiet center">Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p>';
    $("cBody").innerHTML = h;
  }

  /* ================= the office page (links in Kevin's emails) ================= */
  function loadOffice(tok) {
    V.o = tok; var box = $("oBody"); box.innerHTML = '<div class="sk tall"></div><div class="sk"></div>';
    if (/^all\./.test(tok)) return papi({ action: "olist", k: tok.slice(4) }).then(renderOfficeList).catch(function (e) { box.innerHTML = '<div class="card block"><p class="quiet">' + esc(e.message) + "</p></div>"; });
    papi({ action: "oview", o: tok }).then(function (r) { V.ofile = r; renderOffice(); }).catch(function (e) { box.innerHTML = '<div class="card block"><p class="quiet">' + esc(e.message) + "</p></div>"; });
  }
  function renderOfficeList(r) {
    try { sessionStorage.setItem("eco_all", V.o); } catch (e) {}
    var h = '<div class="vhead"><div><p class="kicker">Office</p><h1>Firm files</h1><p class="vsub">' + r.files.length + " vehicle" + (r.files.length === 1 ? "" : "s") + " from " + r.firms + " firm" + (r.firms === 1 ? "" : "s") + "</p></div></div>";
    h += '<div class="card block">' + (r.files.length ? r.files.map(function (x) {
      return '<a class="vrow" href="#/o/' + x.o + '"><span class="vr-main"><b>' + esc(x.client) + " · " + esc(x.firm) + "</b><span>" + esc(x.vehicle) + (x.order ? " · " + esc(x.order) : "") + "</span></span>" +
        '<span class="vr-val">' + (x.value ? "<b>" + dollars(x.value) + "</b>" : "") + "</span><span class=\"vr-st\">" + pill(x.stage) + (x.due ? '<span class="vr-due">' + usd(x.due) + " due</span>" : "") + '</span><svg class="vr-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>';
    }).join("") : '<p class="quiet">No firm has added a vehicle yet.</p>') + "</div>";
    $("oBody").innerHTML = h;
  }
  function renderOffice() {
    var r = V.ofile, f = r.file, c = f.claim || {}, all = ""; try { all = sessionStorage.getItem("eco_all") || ""; } catch (e) {}
    var h = (all ? '<p class="vback"><a class="link" href="#/o/' + esc(all) + '">All firm files</a></p>' : "");
    h += '<div class="vhead"><div><p class="kicker">Office · ' + esc(r.firm.firm) + " (" + esc(f.code) + ")</p><h1>" + esc(f.client.name) + '</h1><p class="vsub">' + esc(f.vehicle) + " · VIN " + esc(f.veh.vin) + (f.veh.miles ? " · " + Number(f.veh.miles).toLocaleString("en-US") + " miles" : "") + (f.veh.zip ? " · " + esc(f.veh.zip) + " " + esc(f.veh.state || "") : "") + "</p></div><div>" + pill(f.stage) + "</div></div>";
    h += '<div class="card block"><h2>File</h2><dl class="kv">' + [["Firm contact", [r.firm.contact, r.firm.email, r.firm.phone].filter(Boolean).join(" · ")], ["Client", [f.client.name, f.client.email, f.client.phone].filter(Boolean).join(" · ")], ["For", f.purposeName], ["Ordered", f.orders.map(function (o) { return o.name + " (" + when(o.at) + ")"; }).join("; ")],
      ["Insurer", [c.insurer, c.claimNo && "claim " + c.claimNo, c.lossDate && "loss " + c.lossDate, c.offer && "their value " + dollars(c.offer)].filter(Boolean).join(" · ")], ["Value on file", f.value ? dollars(f.value.amount) + (f.value.src === "certified" ? " (appraised)" : " (MarketTrue, from the tool)") : ""]]
      .filter(function (x) { return x[1]; }).map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" + (f.vr ? '<p style="margin-top:12px"><a class="link" href="' + esc(f.vr.url) + '" target="_blank" rel="noopener">Open the tool\'s value page</a></p>' : "") + "</div>";

    h += '<div class="card block"><h2>Finished appraisal</h2><p class="sub">Upload the signed PDF. The firm is emailed, and it downloads for them and the client once every invoice is paid.</p><div class="orow"><input class="inp" id="oVal" inputmode="decimal" placeholder="Appraised value, $" value="' + (f.value && f.value.src === "certified" ? f.value.amount : "") + '"><button class="btn btn-outline sm" type="button" data-o="value">Save value</button><button class="btn btn-gold sm" type="button" data-o="deliver">Upload appraisal</button></div><div id="oUps"></div></div>';

    h += '<div class="card block"><h2>Ask the firm for something</h2><div class="rows">' + f.needs.map(function (n) { return '<div class="trow"><div><b>' + esc(n.text) + "</b><span>Asked " + when(n.at) + (n.done ? " · received " + when(n.done) : "") + "</span></div>" + (n.done ? "" : '<button class="btn btn-outline sm" type="button" data-o="needdone" data-id="' + n.id + '">Got it</button>') + "</div>"; }).join("") + '</div><div class="orow"><input class="inp" id="oNeed" maxlength="500" placeholder="What you need (they are emailed)"><button class="btn btn-outline sm" type="button" data-o="need">Ask</button></div></div>';

    h += '<div class="card block"><h2>Invoices</h2><div class="rows">' + f.invoices.map(function (i) { return '<div class="trow"><div><b>' + esc(i.desc) + "</b><span>" + usd(i.cents) + " · " + (i.paid ? "Paid " + when(i.paid.at) + " (" + esc(i.paid.how) + ")" : "Not paid") + "</span></div>" + (i.paid ? "" : '<div class="vbtns"><button class="btn btn-outline sm" type="button" data-o="markpaid" data-id="' + i.id + '">Mark paid</button><button class="btn btn-outline sm" type="button" data-o="cancelinv" data-id="' + i.id + '">Remove</button></div>') + "</div>"; }).join("") +
      '</div><div class="orow"><input class="inp" id="oInvD" maxlength="120" placeholder="What it\'s for"><input class="inp short" id="oInvA" inputmode="decimal" placeholder="Amount, $"><button class="btn btn-outline sm" type="button" data-o="invoice">Add invoice</button></div><p class="quiet">Type the amount the firm pays (their 15% already taken off). They are emailed.</p></div>';

    h += '<div class="card block"><div class="block-head"><h2>Documents</h2><button class="btn btn-outline sm" type="button" data-o="doc">Add a document</button></div><div class="rows">' + (f.docs.length ? f.docs.map(function (d) { return '<div class="trow"><div><b>' + esc(d.name) + "</b><span>" + (d.kind === "deliverable" ? "Finished appraisal" : d.by === "office" ? "From us" : "From the firm") + " · " + when(d.at) + " · " + size(d.size) + '</span></div><a class="btn btn-outline sm" href="' + esc(d.url) + '" target="_blank" rel="noopener">Open</a></div>'; }).join("") : '<p class="quiet">Nothing uploaded yet.</p>') + "</div></div>";

    h += '<div class="card block"><h2>Notes</h2><div class="vnotes">' + (f.notes.length ? f.notes.map(function (n) { return '<div class="vnote ' + (n.by === "office" ? "office" : "") + '"><span>' + esc(n.by === "office" ? "Estimate Consultants" : n.who || "Firm") + " · " + whenT(n.at) + "</span><p>" + esc(n.text).replace(/\n/g, "<br>") + "</p></div>"; }).join("") : '<p class="quiet">No notes yet.</p>') +
      '</div><div class="vnote-add"><textarea id="oNote" rows="2" maxlength="2000" placeholder="Note to the firm (they are emailed)"></textarea><button class="btn btn-outline sm" type="button" data-o="note">Send note</button></div></div>';
    $("oBody").innerHTML = h;
  }
  function oDo(action, more, btn) {
    busy(btn, true, "Saving…");
    return papi(Object.assign({ action: action, o: V.o }, more)).then(function (r) { V.ofile = r; renderOffice(); toast("Saved."); }).catch(function (e) { busy(btn, false); toast(e.message, true); });
  }

  /* ================= wiring ================= */
  var picker = document.createElement("input"); picker.type = "file"; picker.multiple = true; picker.hidden = true; picker.accept = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt"; document.body.appendChild(picker);
  var pickFor = "firm";
  picker.addEventListener("change", function () {
    var fs = picker.files;
    if (pickFor === "firm") upload(fs);
    else sendFiles(fs, { o: V.o }, "oUps", function (r) { V.ofile = r; renderOffice(); }, pickFor === "deliver" ? { deliverable: true } : null);
    picker.value = "";
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]");
    if (b) {
      var d = b.dataset.do;
      if (d === "add") openForm(null);
      if (d === "edit") openForm(V.file);
      if (d === "order") openOrder();
      if (d === "pay") pay(b.dataset.inv, b);
      if (d === "share") openShare();
      if (d === "note") addNote(b);
      if (d === "pick") { pickFor = "firm"; picker.click(); }
      if (d === "archive") fapi("archive", { id: V.id, on: !V.file.archived }).then(function (r) { V.file = r.file; V.me = null; toast(r.file.archived ? "Archived." : "Back on the list."); if (r.file.archived) location.hash = "#/dashboard"; else renderFile(); }).catch(function (er) { toast(er.message, true); });
      return;
    }
    var cp = e.target.closest("[data-cpay]");
    if (cp) { busy(cp, true, "Opening…"); papi({ action: "ccheckout", c: V.c, inv: cp.dataset.cpay }).then(function (c) { location.href = c.url; }).catch(function (er) { busy(cp, false); toast(er.message, true); }); return; }
    var o = e.target.closest("[data-o]");
    if (o) {
      var k = o.dataset.o;
      if (k === "value") oDo("ovalue", { amount: $("oVal").value }, o);
      if (k === "need") oDo("oneed", { text: $("oNeed").value }, o);
      if (k === "needdone") oDo("oneed", { done: o.dataset.id }, o);
      if (k === "note") oDo("onote", { text: $("oNote").value }, o);
      if (k === "invoice") oDo("oinvoice", { desc: $("oInvD").value, amount: $("oInvA").value, full: true }, o);
      if (k === "markpaid") oDo("oinvoice", { paid: o.dataset.id, how: "marked paid by the office" }, o);
      if (k === "cancelinv") oDo("oinvoice", { cancel: o.dataset.id }, o);
      if (k === "deliver" || k === "doc") { pickFor = k; picker.click(); }
    }
  });
  $("vehForm").addEventListener("submit", function (e) { e.preventDefault(); saveForm(false); });
  $("ordPay").addEventListener("click", function () { placeOrder(true, this); });
  $("ordSend").addEventListener("click", function () { placeOrder(false, this); });
  $("shCopy").addEventListener("click", function () { copy($("shLink").value, "Link copied."); });
  $("shSend").addEventListener("click", function () { sendShare(this); });
  $("vSearch").addEventListener("input", function () { V.filter = this.value.trim(); if (V.me) renderList(); });
  $("vShowArch").addEventListener("click", function () { V.arch = !V.arch; this.textContent = V.arch ? "Back to current vehicles" : "Archived vehicles"; V.me = null; loadList(); });
  // Back from the value tool's tab (or any other tab): pick up the value it saved.
  document.addEventListener("visibilitychange", function () { if (!document.hidden && /^#\/v\//.test(location.hash)) refreshFile(); });
  window.addEventListener("focus", function () { if (/^#\/v\//.test(location.hash)) refreshFile(); });

  window.ECV = {
    show: function (name, arg, query) {
      if (name === "dashboard") { V.file = null; loadList(); }
      if (name === "v") loadFile(arg, query);
      if (name === "c") loadClient(arg, query);
      if (name === "o") loadOffice(arg);
    }
  };
  // app.js has already shown the first view by the time this file runs: show our part of it now.
  if (E.current) window.ECV.show(E.current.name, E.current.arg, E.current.query);
})();
