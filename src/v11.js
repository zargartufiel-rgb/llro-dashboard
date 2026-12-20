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
