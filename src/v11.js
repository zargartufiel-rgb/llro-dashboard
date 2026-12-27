/* ============================================================
   v11 (20 Dec 2026, Tufiel): "the dashboard should update automatically", "modern dynamic design … icons with some movement".
   • Keeps itself current: every 3 minutes (while the page is on screen) the history index is read again; when the data
     server has published new days the page on screen is drawn again in place (same tab, same scroll). The live booking
     ageing reads the hourly booking file. The data checks of the server are read with it and shown in the live chip.
   • Look: Bricolage Grotesque for headings and the big figures, Instrument Sans for everything else; one entrance
     movement when a page opens (cards and panels rise in turn, the big figures count up, charts draw left to right),
     menu icons that move on hover, a pulsing "live" dot. Nothing moves for people who ask their system for less motion.
   ============================================================ */
(function (A) {
'use strict';
var S = A.S, HI = A.HIST, esc = A.esc;
if (!HI) return;
var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- fonts ---------- */
if (!document.getElementById('x11Font')) { var l = document.createElement('link'); l.id = 'x11Font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&display=swap'; document.head.appendChild(l); }

/* ---------- keeping itself current ---------- */
var AR = { sig: null, at: 0, checkedAt: 0, newAt: 0 };
function idxSig() { var ix = HI.state.idx; return ix ? JSON.stringify(ix.months || {}) + '|' + (ix.at || '') : null; }
function typing() { var a = document.activeElement; return a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && !a.closest('.x-pbar'); }
function redraw() { var y = window.scrollY; A.render(); requestAnimationFrame(function () { window.scrollTo(0, y); }); }
function refresh(force) {
  if (document.hidden && !force) return;
  AR.checkedAt = Date.now();
  HI.loadIdx(true).then(function () {
    var s = idxSig();
    if (AR.sig && s && s !== AR.sig) { AR.newAt = Date.now(); if (!typing()) redraw(); }
    AR.sig = s; live();
  }).catch(function () { live(); });
  try { if (A.verifyData) A.verifyData(); } catch (e) {}
}
setTimeout(function () { AR.sig = idxSig(); }, 8000);
setInterval(function () { refresh(false); }, 3 * 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - AR.checkedAt > 60000) refresh(true); });
// the live booking ageing: every 4 minutes while it is on screen
setInterval(function () { if (!document.hidden && S.page === 'xAge' && A.loadBooking) A.loadBooking(true).then(function () { redraw(); }).catch(function () {}); }, 4 * 60000);

/* ---------- the live chip in the top bar ---------- */
function hm(t) { return new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); }
function live() {
  var bar = document.querySelector('.topbar-in'); if (!bar) return;
  var el = document.getElementById('xLive');
  if (!el) { el = document.createElement('button'); el.id = 'xLive'; el.type = 'button'; el.className = 'x-live'; el.addEventListener('click', function () { refresh(true); }); var t = document.getElementById('pageTitle'); if (t && t.nextSibling) bar.insertBefore(el, t.nextSibling); else bar.appendChild(el); }
  var D = null; try { D = A.verifyData ? A.verifyData() : null; } catch (e) {}
  var held = D && D.held ? D.held.length : 0, last = HI.lastDay ? (HI.lastDay('sfy') || HI.lastDay('sf')) : null;
  var ck = !D ? '' : held ? '<b class="w">' + held + ' report' + (held > 1 ? 's' : '') + ' held back</b>' : '<b class="ok">checks passed</b>';
  el.innerHTML = '<i class="dot' + (held ? ' w' : '') + '"></i><span>Live' + (last ? ' · data ' + esc(String(A.dLabel ? A.dLabel(last) : last).replace(/ \d{4}$/, '')) : '') + (ck ? ' · ' + ck : '') + '<small>checked ' + hm(AR.checkedAt || Date.now()) + ' · tap to check now</small></span>';
  el.title = 'The dashboard reads new data by itself every 3 minutes and redraws the page you are on. ' + (D ? (held ? 'The data server held back: ' + D.held.map(function (x) { return x.label; }).join(', ') : 'Every report passed the data server’s checks.') : '');
  el.classList.toggle('fresh', Date.now() - AR.newAt < 60000);
}
setInterval(live, 30000);

/* ---------- one entrance movement when a page opens ---------- */
var lastKey = '';
function countUp(el) {
  var tn = null; for (var i = 0; i < el.childNodes.length; i++) if (el.childNodes[i].nodeType === 3 && /\d/.test(el.childNodes[i].nodeValue)) { tn = el.childNodes[i]; break; }
  if (!tn) return; var txt = tn.nodeValue.trim(), m = /^([−-]?)([\d,]+)(\.(\d+))?(%?)$/.exec(txt); if (!m) return;
  var neg = !!m[1], dec = m[4] ? m[4].length : 0, val = parseFloat((m[2] + (m[3] || '')).replace(/,/g, '')); if (!isFinite(val) || val === 0) return;
  var t0 = performance.now(), dur = 700, f = A.fmt;
  (function step(now) { var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = val * e; tn.nodeValue = (neg ? '−' : '') + (f ? f(v, dec) : v.toFixed(dec)) + m[5]; if (k < 1) requestAnimationFrame(step); else tn.nodeValue = txt; })(t0);
}
function enter(v) {
  if (reduce) return;
  v.classList.remove('x-in'); void v.offsetWidth; v.classList.add('x-in');
  var n = 0; [].forEach.call(v.querySelectorAll('.x-cards > *, #view > .panel, #view > .x-g2 > .panel, #view > .x-g3 > .panel, .x-pbar, .x-subtabs'), function (e) { if (n < 18) e.style.setProperty('--i', n++); });
  [].forEach.call(v.querySelectorAll('.x-card .v, .kc .tv, .tile .tv'), countUp);
  clearTimeout(enter.t); enter.t = setTimeout(function () { v.classList.remove('x-in'); }, 1600);
}
var rp = A.renderPage;
A.renderPage = function () {
  rp.apply(this, arguments);
  var v = document.getElementById('view'); if (!v) return;
  var full = !!v.querySelector('.x-card, table.t, .kc, .tile, svg'), key = S.page + (full ? ':full' : ':wait');
  if (full && key !== lastKey) enter(v);
  lastKey = key;
  live();
};
setTimeout(live, 3000);
})(App);

/* ===== Refill Sales tab (added 27 Dec 2026) — reads data/refill.bin (passcode-encrypted, same as the rest of the
   board) and shows Lucknow RO refill / new-connection / DBC detail with a From–To month picker, by sales area,
   per distributor, and a zone / all-India comparison. Self-contained and additive. ===== */
;(function (A) {
  'use strict';
  if (!A || !A.PAGES || A.PAGES.xRefill) return;
  var S = A.S;
  var esc = A.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function f0(n) { return n == null ? '–' : Math.round(n).toLocaleString('en-IN'); }
  function f2(n) { return n == null ? '–' : (Math.round(n * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  var RF = { d: null, busy: false, err: null, from: null, to: null, view: 'llro', unit: 'cyl', sort: 'refCyl', dir: -1, q: '' };
  A.RF = RF;

  function load() {
    if (RF.d || RF.busy) return;
    RF.busy = true; RF.err = null;
    fetch('data/refill.bin?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(function (b) { return Store.unpackFile(new Uint8Array(b), S.key); })
      .then(function (d) { RF.d = d; var ks = d.months.map(function (m) { return m.key; }); RF.from = ks[0]; RF.to = ks[ks.length - 1]; })
      .catch(function (e) { RF.err = (e && e.message) || 'could not load'; })
      .then(function () { RF.busy = false; if (S.page === 'xRefill') A.go('xRefill'); });
  }
  RF.set = function (k, v) { RF[k] = v; A.go('xRefill'); };
  RF.setQ = function (v) { RF.q = v; A.go('xRefill'); setTimeout(function () { var el = document.getElementById('rf-q'); if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} } }, 0); };
  RF.sortBy = function (f) { if (RF.sort === f) RF.dir *= -1; else { RF.sort = f; RF.dir = (f === 'name' ? 1 : -1); } A.go('xRefill'); };

  function keysAll() { return RF.d.months.map(function (m) { return m.key; }); }
  function labelOf(k) { var m = RF.d.months.filter(function (x) { return x.key === k; })[0]; return m ? m.label : k; }
  function rangeKeys() { var ks = keysAll(), a = ks.indexOf(RF.from), b = ks.indexOf(RF.to); if (a < 0) a = 0; if (b < 0) b = ks.length - 1; var lo = Math.min(a, b), hi = Math.max(a, b); return ks.slice(lo, hi + 1); }
  function sumAgg(byMonth, ks) { var o = { dbcCyl: 0, dbcMt: 0, ncCyl: 0, ncMt: 0, refCyl: 0, refMt: 0 }; if (!byMonth) return o; for (var i = 0; i < ks.length; i++) { var a = byMonth[ks[i]]; if (a) for (var f in o) o[f] += a[f] || 0; } return o; }
  function uF() { return RF.unit === 'cyl' ? { ref: 'refCyl', nc: 'ncCyl', dbc: 'dbcCyl', f: f0 } : { ref: 'refMt', nc: 'ncMt', dbc: 'dbcMt', f: f2 }; }

  function ensureStyle() {
    if (document.getElementById('rf-css')) return;
    var css = ''
      + '.rf-bar{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;margin:4px 0 16px}'
      + '.rf-f{display:flex;flex-direction:column;gap:4px}.rf-f label{font-size:11px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.04em}'
      + '.rf-sel{padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font:inherit;min-width:118px}'
      + '.rf-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}'
      + '.rf-seg button{padding:7px 12px;border:0;background:var(--bg);color:var(--muted);cursor:pointer;font:inherit;font-weight:600}'
      + '.rf-seg button.on{background:var(--accent);color:#fff}'
      + '.rf-right{margin-left:auto;display:flex;gap:10px;align-items:center}.rf-note{color:var(--muted);font-size:12px}'
      + '.rf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 18px}'
      + '.rf-kpi{border:1px solid var(--line);border-radius:12px;padding:13px 15px;background:var(--bg)}'
      + '.rf-kpi.hi{border-top:3px solid var(--accent)}'
      + '.rf-kpi .k{font-size:12px;color:var(--muted);font-weight:600}.rf-kpi .v{font-size:25px;font-weight:800;margin-top:3px;letter-spacing:-.5px}.rf-kpi .d{font-size:12px;color:var(--muted);margin-top:2px}'
      + '.rf-panel{border:1px solid var(--line);border-radius:12px;padding:15px;margin:14px 0;background:var(--bg)}'
      + '.rf-panel h3{margin:0 0 12px;font-size:14px;font-weight:700}.rf-panel h3 .s{font-weight:400;color:var(--muted);font-size:12px;margin-left:6px}'
      + '.rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:820px){.rf-grid{grid-template-columns:1fr}}'
      + '.rf-tbl{width:100%;border-collapse:collapse;font-size:13px}.rf-tbl th,.rf-tbl td{text-align:right;padding:7px 8px;border-bottom:1px solid var(--line)}'
      + '.rf-tbl th:first-child,.rf-tbl td:first-child{text-align:left}.rf-tbl th{color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;white-space:nowrap}'
      + '.rf-tbl tbody tr:hover{background:rgba(0,0,0,.03)}.rf-tbl td.nm{max-width:270px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.rf-tbl tfoot td{font-weight:800;border-top:2px solid var(--accent);border-bottom:0}'
      + '.rf-tools{display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap}.rf-tools input{padding:7px 10px;border:1px solid var(--line);border-radius:8px;min-width:210px;font:inherit;background:var(--bg);color:var(--ink)}'
      + '.rf-pill{display:inline-block;padding:2px 9px;border-radius:20px;font-size:11px;font-weight:700;background:var(--accent-soft,#e8eef8);color:var(--accent)}'
      + '.rf-brow{display:flex;align-items:center;gap:8px;margin:5px 0}.rf-blab{width:120px;font-size:12px;color:var(--ink);text-align:right;flex:none}.rf-btrack{flex:1;background:rgba(0,0,0,.05);border-radius:5px;height:16px;overflow:hidden}.rf-bfill{height:100%;border-radius:5px}.rf-bval{width:92px;font-size:12px;color:var(--muted);flex:none}'
      ;
    var el = document.createElement('style'); el.id = 'rf-css'; el.textContent = css; (document.head || document.documentElement).appendChild(el);
  }

  function kpis(ks) {
    var u = uF(), M = RF.d;
    var llro = sumAgg(M.llro.byMonth, ks), ai = sumAgg(M.allIndia.byMonth, ks), ncz = sumAgg(M.zones['LPG - NORTH CENTRAL ZONE'], ks);
    var shAI = ai[u.ref] ? (llro[u.ref] / ai[u.ref] * 100) : 0, shNCZ = ncz[u.ref] ? (llro[u.ref] / ncz[u.ref] * 100) : 0;
    var ro = Object.keys(M.nczRo).map(function (r) { return { r: r, v: sumAgg(M.nczRo[r], ks)[u.ref] || 0 }; }).sort(function (a, b) { return b.v - a.v; });
    var rank = ro.map(function (x) { return x.r; }).indexOf('LUCKNOW LPG RO') + 1;
    var unit = RF.unit === 'cyl' ? 'cyl' : 'MT';
    var cards = [
      { k: 'Refill (' + unit + ')', v: u.f(llro[u.ref]), d: shAI.toFixed(2) + '% of all-India', hi: 1 },
      { k: 'New connections', v: u.f(llro[u.nc]), d: (ai[u.nc] ? (llro[u.nc] / ai[u.nc] * 100).toFixed(2) : '0') + '% of all-India' },
      { k: 'DBC', v: u.f(llro[u.dbc]), d: 'double-bottle conn.' },
      { k: 'Share of NCZ', v: shNCZ.toFixed(1) + '%', d: 'within North Central' },
      { k: 'Rank in NCZ', v: '#' + (rank || '–') + ' / ' + ro.length, d: 'zone ROs, by refill' }
    ];
    return '<div class="rf-kpis">' + cards.map(function (c) { return '<div class="rf-kpi' + (c.hi ? ' hi' : '') + '"><div class="k">' + esc(c.k) + '</div><div class="v">' + c.v + '</div><div class="d">' + esc(c.d) + '</div></div>'; }).join('') + '</div>';
  }

  function bars(items, max, color) {
    return items.map(function (it) {
      var w = max ? Math.max(1, Math.round(it.v / max * 100)) : 0;
      return '<div class="rf-brow"><div class="rf-blab">' + esc(it.l) + '</div><div class="rf-btrack"><div class="rf-bfill" style="width:' + w + '%;background:' + (it.c || color) + '"></div></div><div class="rf-bval">' + f0(it.v) + '</div></div>';
    }).join('');
  }

  function panelLLRO(ks) {
    var u = uF(), M = RF.d, unit = RF.unit === 'cyl' ? 'cylinders' : 'MT';
    var trend = ks.map(function (k) { return { l: labelOf(k), v: (M.llro.byMonth[k] || {})[u.ref] || 0 }; });
    var tMax = Math.max.apply(null, trend.map(function (x) { return x.v; }).concat([1]));
    var sas = M.saOrder.map(function (sa) { return { l: sa.replace(' LPG SA', ''), v: sumAgg(M.llro.bySA[sa], ks)[u.ref] || 0 }; });
    var sMax = Math.max.apply(null, sas.map(function (x) { return x.v; }).concat([1]));
    return '<div class="rf-grid">'
      + '<div class="rf-panel"><h3>Refill, month by month<span class="s">' + unit + '</span></h3>' + bars(trend, tMax, 'var(--accent)') + '</div>'
      + '<div class="rf-panel"><h3>Refill by sales area<span class="s">selected range</span></h3>' + bars(sas, sMax, 'var(--accent-2,#173d70)') + '</div></div>';
  }

  function panelSA(ks) {
    var u = uF(), M = RF.d;
    var rows = M.saOrder.map(function (sa) { return { sa: sa, a: sumAgg(M.llro.bySA[sa], ks) }; });
    var tot = rows.reduce(function (o, r) { for (var f in r.a) o[f] = (o[f] || 0) + r.a[f]; return o; }, {});
    return '<div class="rf-panel"><h3>By sales area<span class="s">' + esc(labelOf(RF.from) + (RF.from !== RF.to ? ' – ' + labelOf(RF.to) : '')) + '</span></h3>'
      + '<table class="rf-tbl"><thead><tr><th>Sales area</th><th>Refill (' + RF.unit + ')</th><th>New conn.</th><th>DBC</th><th>Share of RO</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr><td>' + esc(r.sa.replace(' LPG SA', '')) + '</td><td>' + u.f(r.a[u.ref]) + '</td><td>' + u.f(r.a[u.nc]) + '</td><td>' + u.f(r.a[u.dbc]) + '</td><td>' + (tot[u.ref] ? (r.a[u.ref] / tot[u.ref] * 100).toFixed(1) : '0') + '%</td></tr>'; }).join('')
      + '</tbody><tfoot><tr><td>Lucknow RO</td><td>' + u.f(tot[u.ref]) + '</td><td>' + u.f(tot[u.nc]) + '</td><td>' + u.f(tot[u.dbc]) + '</td><td>100%</td></tr></tfoot></table></div>';
  }

  function panelDist(ks) {
    var M = RF.d;
    var rows = Object.keys(M.llro.dist).map(function (code) { var d = M.llro.dist[code]; return { code: code, name: d.name, sa: d.sa, a: sumAgg(d.byMonth, ks) }; });
    if (RF.q) { var q = RF.q.toLowerCase(); rows = rows.filter(function (r) { return (r.name || '').toLowerCase().indexOf(q) >= 0 || r.code.indexOf(q) >= 0 || (r.sa || '').toLowerCase().indexOf(q) >= 0; }); }
    rows.sort(function (x, y) { if (RF.sort === 'name') return RF.dir * String(x.name).localeCompare(String(y.name)); return RF.dir * ((x.a[RF.sort] || 0) - (y.a[RF.sort] || 0)); });
    var tot = rows.reduce(function (o, r) { for (var f in r.a) o[f] = (o[f] || 0) + r.a[f]; return o; }, {});
    var ar = function (f) { return RF.sort === f ? (RF.dir < 0 ? ' ▼' : ' ▲') : ''; };
    return '<div class="rf-panel"><div class="rf-tools"><input id="rf-q" placeholder="Search distributor, code or area…" value="' + esc(RF.q) + '" oninput="App.RF.setQ(this.value)"><span class="rf-pill">' + rows.length + ' distributors</span><span class="rf-note">' + esc(labelOf(RF.from) + (RF.from !== RF.to ? ' – ' + labelOf(RF.to) : '')) + '</span></div>'
      + '<table class="rf-tbl"><thead><tr>'
      + '<th onclick="App.RF.sortBy(\'name\')">Distributor' + ar('name') + '</th><th>Area</th>'
      + '<th onclick="App.RF.sortBy(\'refCyl\')">Refill cyl' + ar('refCyl') + '</th><th onclick="App.RF.sortBy(\'refMt\')">Refill MT' + ar('refMt') + '</th>'
      + '<th onclick="App.RF.sortBy(\'ncCyl\')">NC' + ar('ncCyl') + '</th><th onclick="App.RF.sortBy(\'dbcCyl\')">DBC' + ar('dbcCyl') + '</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr><td class="nm" title="' + esc(r.name) + '">' + esc(r.code + ' · ' + r.name) + '</td><td>' + esc((r.sa || '').replace(' LPG SA', '')) + '</td><td>' + f0(r.a.refCyl) + '</td><td>' + f2(r.a.refMt) + '</td><td>' + f0(r.a.ncCyl) + '</td><td>' + f0(r.a.dbcCyl) + '</td></tr>'; }).join('')
      + '</tbody><tfoot><tr><td>Total</td><td></td><td>' + f0(tot.refCyl) + '</td><td>' + f2(tot.refMt) + '</td><td>' + f0(tot.ncCyl) + '</td><td>' + f0(tot.dbcCyl) + '</td></tr></tfoot></table></div>';
  }

  function panelZone(ks) {
    var u = uF(), M = RF.d;
    var zones = Object.keys(M.zones).sort(function (a, b) { return sumAgg(M.zones[b], ks)[u.ref] - sumAgg(M.zones[a], ks)[u.ref]; });
    var zi = zones.map(function (z) { return { l: z.replace('LPG - ', '').replace(' ZONE', ''), v: sumAgg(M.zones[z], ks)[u.ref] || 0, c: /NORTH CENTRAL/i.test(z) ? 'var(--accent)' : 'var(--muted)' }; });
    var zMax = Math.max.apply(null, zi.map(function (x) { return x.v; }).concat([1])), zTot = zi.reduce(function (a, b) { return a + b.v; }, 0);
    var ro = Object.keys(M.nczRo).map(function (r) { return { l: r.replace(' LPG RO', ''), v: sumAgg(M.nczRo[r], ks)[u.ref] || 0, c: r === 'LUCKNOW LPG RO' ? 'var(--accent)' : 'var(--accent-2,#173d70)' }; }).sort(function (a, b) { return b.v - a.v; });
    var rMax = Math.max.apply(null, ro.map(function (x) { return x.v; }).concat([1]));
    return '<div class="rf-grid">'
      + '<div class="rf-panel"><h3>Refill by zone<span class="s">all-India, North Central highlighted</span></h3>' + bars(zi, zMax) + '</div>'
      + '<div class="rf-panel"><h3>North Central ROs<span class="s">Lucknow vs peers</span></h3>' + bars(ro, rMax) + '</div></div>'
      + '<div class="rf-panel"><h3>Zone table</h3><table class="rf-tbl"><thead><tr><th>Zone</th><th>Refill (' + RF.unit + ')</th><th>Share</th></tr></thead><tbody>'
      + zi.map(function (z) { return '<tr><td>' + esc(z.l) + '</td><td>' + u.f(z.v) + '</td><td>' + (zTot ? (z.v / zTot * 100).toFixed(1) : '0') + '%</td></tr>'; }).join('')
      + '</tbody></table></div>';
  }

  A.PAGES.xRefill = function () {
    ensureStyle();
    var M = RF.d;
    if (!M) { load(); return '<div><p class="rf-note" style="padding:20px 0">' + (RF.err ? 'Could not load the Refill data: ' + esc(RF.err) : 'Loading Refill Sales…') + '</p></div>'; }
    var ks = rangeKeys();
    var opts = function (sel) { return keysAll().map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(labelOf(k)) + '</option>'; }).join(''); };
    var vbtn = function (v, l) { return '<button class="' + (RF.view === v ? 'on' : '') + '" onclick="App.RF.set(\'view\',\'' + v + '\')">' + l + '</button>'; };
    var ubtn = function (v, l) { return '<button class="' + (RF.unit === v ? 'on' : '') + '" onclick="App.RF.set(\'unit\',\'' + v + '\')">' + l + '</button>'; };
    var panel = ({ llro: panelLLRO, sa: panelSA, dist: panelDist, zone: panelZone })[RF.view](ks);
    var foot = 'Figures from the HPCL Refill Sales Dashboard (Spotfire), all-India pull filtered to Lucknow RO. Months: ' + M.months.map(function (m) { return esc(m.label); }).join(', ') + '. Updated ' + esc(new Date(M.builtAt).toLocaleString('en-IN')) + '.';
    return '<div>'
      + '<div class="rf-bar">'
      + '<div class="rf-f"><label>From</label><select class="rf-sel" onchange="App.RF.set(\'from\',this.value)">' + opts(RF.from) + '</select></div>'
      + '<div class="rf-f"><label>To</label><select class="rf-sel" onchange="App.RF.set(\'to\',this.value)">' + opts(RF.to) + '</select></div>'
      + '<div class="rf-f"><label>View</label><div class="rf-seg">' + vbtn('llro', 'LLRO') + vbtn('sa', 'By sales area') + vbtn('dist', 'Distributors') + vbtn('zone', 'Zone compare') + '</div></div>'
      + '<div class="rf-right"><span class="rf-note">' + ks.length + ' month' + (ks.length > 1 ? 's' : '') + '</span><div class="rf-seg">' + ubtn('cyl', 'Cylinders') + ubtn('mt', 'MT') + '</div></div>'
      + '</div>'
      + kpis(ks) + panel
      + '<p class="rf-note" style="margin-top:16px">' + foot + '</p></div>';
  };
})(window.App || (typeof App !== 'undefined' ? App : null));
