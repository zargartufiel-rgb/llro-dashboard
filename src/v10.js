/* ============================================================
   LLRO Dashboard v10 (20 Dec 2026, Tufiel): one clean menu and one way of showing every figure.
   Menu: Overview · Sales · HP Navya · e-KYC · MI & safety · ARB · Zone & All-India · Distributors · Operations ·
   Inspection & MDG · Setup (owner). Pages that showed the same figures again (Command centre, Ask the dashboard, KPI deep
   dive, Sales areas, AOP tracker as a page of its own, All-India & NCZ, Period & history, Trends) are gone from the menu;
   their detail pages stay as sub-tabs under the topic they belong to.
   Every period table: this period · last year same period · growth · last year whole month (or year) · target · achieved.
   The period bar is shared by all pages (This month · Last month · a month · FY to date · last FY · from–to).
   All figures come from the history kept by the data server (A.HIST, day by day since 1 Apr 2025).
   ============================================================ */
(function (A) {
'use strict';
var S = A.S, H = A.H, PAGES = A.PAGES, HI = A.HIST, esc = A.esc, fmt = A.fmt, dLabel = A.dLabel, U = A.U;
var HOME = A.HOME || 'LUCKNOW', SAS = A.SAS || ['ETAWAH', 'JHANSI', 'KANPUR', 'LUCKNOW', 'SITAPUR'];
if (!HI || !PAGES) return;
var cap = A.cap || function (s) { return String(s || '').toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); };
var tc = A.title || cap;
/* RO → zone (from the distributor master of the history; the RO rows of the index carry no zone) */
var ZONE_OF = { BHUBANESWAR: 'EZ', DURGAPUR: 'EZ', KOLKATA: 'EZ', RAIPUR: 'EZ', RANCHI: 'EZ', SAMBALPUR: 'EZ', SILIGURI: 'EZ', GORAKHPUR: 'NCZ', LUCKNOW: 'NCZ', MUZAFFARPUR: 'NCZ', PATNA: 'NCZ', PURNEA: 'NCZ', VARANASI: 'NCZ', AHMEDABAD: 'NWZ', INDORE: 'NWZ', JABALPUR: 'NWZ', JAIPUR: 'NWZ', JODHPUR: 'NWZ', SURAT: 'NWZ', BAREILLY: 'NZ', CHANDIGARH: 'NZ', DELHI: 'NZ', JALANDHAR: 'NZ', JAMMU: 'NZ', LONI: 'NZ', ANANTAPUR: 'SCZ', HYDERABAD: 'SCZ', VIJAYAWADA: 'SCZ', VISAKH: 'SCZ', BANGALORE: 'SZ', CHENNAI: 'SZ', HUBLI: 'SZ', KOCHI: 'SZ', MADURAI: 'SZ', MANGALORE: 'SZ', AURANGABAD: 'WZ', GOA: 'WZ', MUMBAI: 'WZ', NAGPUR: 'WZ', PUNE: 'WZ', SOLAPUR: 'WZ', VASHI: 'WZ' };
var ZONE_NAME = { NCZ: 'North Central', NZ: 'North', NWZ: 'North West', EZ: 'East', WZ: 'West', SZ: 'South', SCZ: 'South Central' };
function zoneOf(ro) { var n = HI.state.idx && HI.state.idx.names && HI.state.idx.names.ro; return (n && n[ro]) || ZONE_OF[ro] || null; }
var MYZONE = 'NCZ';

/* ---------------- dates ---------------- */
function p2(n) { return (n < 10 ? '0' : '') + n; }
function pd(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); }
function ymd(d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
function add(s, n) { var d = pd(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }
function mStart(s) { return s.slice(0, 8) + '01'; }
function mEnd(s) { var d = pd(mStart(s)); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return ymd(d); }
function fyS(s) { var y = +s.slice(0, 4), m = +s.slice(5, 7); return (m >= 4 ? y : y - 1) + '-04-01'; }
function fyE(s) { return (+fyS(s).slice(0, 4) + 1) + '-03-31'; }
function lyOf(s) { var y = +s.slice(0, 4) - 1, md = s.slice(5); if (md === '02-29') md = '02-28'; return y + '-' + md; }
function nDays(a, b) { return Math.round((pd(b) - pd(a)) / 864e5) + 1; }
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function monLab(s) { return MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); }
function fyLab(s) { var y = +fyS(s).slice(0, 4); return y + '-' + String(y + 1).slice(2); }
function dl(s) { return +s.slice(8, 10) + ' ' + MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); }
function ds(s) { return +s.slice(8, 10) + ' ' + MON[+s.slice(5, 7) - 1]; }

/* the last day with figures: the day on the dashboard, held to what the history has */
function endDay() {
  var idx = HI.state.idx, cov = idx && idx.cov, best = null;
  if (cov) for (var k in cov) { var t = cov[k] && cov[k].to; if (t && (!best || t > best)) best = t; }
  var e = S.current || best || ymd(new Date(Date.now() + 330 * 60000 - 864e5));
  if (best && e > best) e = best;
  return e;
}
/* the shared period: {F,T,label, lyF,lyT, fullF,fullT,fullLab, lyFullF,lyFullT, partial} */
function period() {
  var E = endDay(), START = HI.START || '2025-04-01', p = S.ui.gP || 'mtd', F, T, lab;
  if (p === 'pm') { var x = add(mStart(E), -1); F = mStart(x); T = mEnd(x); lab = monLab(F); }
  else if (p === 'mon') { var mo = S.ui.gMon || E.slice(0, 7); F = mo + '-01'; T = mEnd(F); if (T > E) T = E; lab = monLab(F) + (T < mEnd(F) ? ' to date' : ''); }
  else if (p === 'fytd') { F = fyS(E); T = E; lab = 'FY ' + fyLab(E) + ' to date'; }
  else if (p === 'lfy') { var z = add(fyS(E), -1); F = fyS(z); T = fyE(z); lab = 'FY ' + fyLab(z); }
  else if (p === 'custom') { F = S.ui.gF || mStart(E); T = S.ui.gT || E; if (T > E) T = E; if (F > T) { var t0 = F; F = T; T = t0; } lab = dl(F) + ' – ' + dl(T); }
  else { p = 'mtd'; F = mStart(E); T = E; lab = monLab(E) + ' to date'; }
  if (F < START) F = START;
  var fullF, fullT, fullLab;
  if (p === 'fytd' || p === 'lfy') { fullF = fyS(F); fullT = fyE(T); fullLab = 'whole FY'; }
  else if (F.slice(0, 7) === T.slice(0, 7)) { fullF = mStart(F); fullT = mEnd(T); fullLab = 'whole month'; }
  else { fullF = mStart(F); fullT = mEnd(T); fullLab = 'whole months'; }
  var o = { p: p, E: E, F: F, T: T, label: lab, lyF: lyOf(F), lyT: lyOf(T), fullF: fullF, fullT: fullT, fullLab: fullLab, lyFullF: lyOf(fullF), lyFullT: lyOf(fullT), partial: F !== fullF || T !== fullT, days: nDays(F, T) };
  o.cmpName = 'Last year'; o.vs = 'last year';
  o.lyLab = o.partial ? 'Last year, same days' : 'Last year';
  o.lyFullLab = 'Last year, ' + fullLab;
  o.left = o.partial ? Math.max(0, nDays(T, fullT) - 1) : 0;
  o.mks = HI.monthsOf(F, T).concat(HI.monthsOf(o.lyFullF, o.lyFullT)).concat(o.partial ? HI.monthsOf(fullF, fullT).filter(function (m) { return m <= E.slice(0, 7); }) : []);
  return o;
}
/* compare with the month before instead of last year (HP Navya did not exist last year) */
function prevMonthMode(P) {
  if (!/^(mtd|pm|mon)$/.test(P.p)) return P;
  var o = {}; for (var k in P) o[k] = P[k];
  var pm0 = mStart(add(P.F, -1)), shift = function (d) { var day = +d.slice(8, 10), e = mEnd(pm0); var x = pm0.slice(0, 8) + p2(day); return x > e ? e : x; };
  o.lyF = pm0; o.lyT = shift(P.T); o.lyFullF = pm0; o.lyFullT = mEnd(pm0);
  o.cmpName = 'Last month'; o.vs = 'last month'; o.fullLab = 'whole month';
  o.lyLab = o.partial ? 'Last month, same days' : 'Last month'; o.lyFullLab = 'Last month, whole month';
  o.mks = P.mks.concat(HI.monthsOf(pm0, mEnd(pm0))); o.shift = shift;
  return o;
}
/* 31 Dec 2026 (Tufiel): sales came a day after the other reports, so 29 days were set against 30 days of last year. Each
   parameter is now compared only up to the last day its own source has: same days last year, pro-rata target, days left. */
var CAPM = {};
function srcLast(src, a, b) {
  var mo = HI.state.months || {}, tm = mo[b.slice(0, 7)], id = src + a + b, c0 = CAPM[id]; if (c0 && c0.m === tm) return c0.v;
  var has = function (d) { var M = mo[d.slice(0, 7)], c = M && M.cov && M.cov[src]; return !!(c && c[d] && c[d] !== 'fail'); };
  var L = b; while (L >= a && !has(L)) L = add(L, -1);
  if (L < a) L = null; else for (var i = 1, d = add(L, -1), z = L; i <= 4 && d >= a; i++, d = add(d, -1)) if (!has(d)) { L = add(d, -1); }   // a day still missing just before it: stop before the gap
  if (L && (L < a || !has(L))) L = null;
  CAPM[id] = { m: tm, v: L }; return L;
}
function capP(m, P) {
  if (!m || !m.src || m.bk || !HI.state.months) return P;
  var B = P.base || P, t = srcLast(m.src, B.F, B.T); if (!t || t >= B.T) return B;
  var o = {}; for (var k in B) o[k] = B[k];
  o.base = B; o.T = t; o.lyT = (B.shift || lyOf)(t); o.days = nDays(B.F, t); o.partial = true; o.left = Math.max(0, nDays(t, B.fullT) - 1);
  if (B.cmpName !== 'Last month') o.lyLab = 'Last year, same days'; else o.lyLab = 'Last month, same days';
  return o;
}
function asOf(m, P) { var Q = capP(m, P); return Q.base ? ' <span class="x-asof" title="This report has come in up to ' + esc(dl(Q.T)) + '; it is compared with the same days">to ' + esc(ds(Q.T)) + '</span>' : ''; }
function periodBar(P) {
  var E = P.E, mons = []; var m = (HI.START || '2025-04-01').slice(0, 7); while (m <= E.slice(0, 7)) { mons.push(m); var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1; if (mo > 12) { y++; mo = 1; } m = y + '-' + p2(mo); }
  mons.reverse();
  var h = '<div class="x-pbar" role="group" aria-label="Period">';
  h += '<div class="x-plab">' + esc(P.label) + '<small>' + esc(dl(P.F) + (P.F !== P.T ? ' – ' + dl(P.T) : '')) + ' · compared with ' + esc(dl(P.lyF) + (P.lyF !== P.lyT ? ' – ' + dl(P.lyT) : '')) + (P.cmpName === 'Last month' ? ' (last month: nothing last year to compare)' : '') + '</small></div>';
  h += H.seg('gP', [['mtd', 'This month'], ['pm', 'Last month'], ['mon', 'Pick a month'], ['fytd', 'FY to date'], ['lfy', 'Last FY'], ['custom', 'From – to']], P.p);
  if (P.p === 'mon') h += '<label>Month ' + H.select('gMon', mons.map(function (x) { return [x, monLab(x + '-01')]; }), S.ui.gMon || E.slice(0, 7)) + '</label>';
  if (P.p === 'custom') h += '<label>From <input type="date" data-xdate="gF" min="' + (HI.START || '2025-04-01') + '" max="' + E + '" value="' + P.F + '"></label><label>To <input type="date" data-xdate="gT" min="' + (HI.START || '2025-04-01') + '" max="' + E + '" value="' + P.T + '"></label>';
  h += '<span class="x-sp"></span>' + freshness(P) + '<div class="x-legend"><span><i style="background:var(--cy)"></i>This period</span><span><i style="background:var(--lyc)"></i>' + esc(P.cmpName || 'Last year') + '</span><span><i style="background:var(--tg)"></i>Target</span></div>';
  return h + '</div>';
}
/* how far each source has come in (20 Dec 2026, Tufiel: show each source's last-updated date) */
var SRC = [['sfy', 'Sales'], ['vd', 'Vitran'], ['nc', 'NC'], ['mi', 'MI'], ['dp', 'Payments'], ['dbc', 'DBC'], ['arb', 'ARB']];
function srcTo(k) { if (k === 'arb') { var D = arbData(); return D.to; } var c = HI.state.idx && HI.state.idx.cov; if (!c) return null; var x = c[k] || c[k === 'sf' ? 'sfy' : k]; return x && x.to; }
function freshness(P) {
  var want = S.current || P.E;
  return '<div class="x-fresh" title="The last day each source has figures for">' + SRC.map(function (s) {
    var to = srcTo(s[0]); if (!to) return '';
    var lag = Math.round((pd(want) - pd(to)) / 864e5), cls = lag <= 0 ? 'ok' : lag <= 2 ? 'late' : 'old';
    return '<span class="' + cls + '">' + s[1] + ' <b>' + ds(to) + '</b></span>';
  }).join('') + (function () { var D = arbData(); return D.hTo ? '<span class="' + (Math.round((pd(want) - pd(D.hTo)) / 864e5) > 2 ? 'old' : 'ok') + '" title="Suraksha hose billed from the plant">Plant hose <b>' + ds(D.hTo) + '</b></span>' : ''; })() + '</div>';
}
function srcGap(m, P) { var Q = capP(m, P); return Q.base ? '<p class="note warn">' + esc(sh(m)) + ': figures are in up to ' + esc(dl(Q.T)) + ', so they are compared with ' + esc(dl(Q.lyF) + ' – ' + dl(Q.lyT)) + ' (the same days).</p>' : ''; }
document.addEventListener('change', function (e) {
  var t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.xdate && t.value) { S.ui[t.dataset.xdate] = t.value; S.ui.gP = 'custom'; A.render(); }
}, true);

/* ---------------- metrics ---------------- */
function isum(codes, mult) { return function (o) { var v = 0, any = false; codes.forEach(function (c) { var x = o['i:' + c]; if (x != null) { v += x; any = true; } }); return any ? v * (mult || 1) : null; }; }
var XM = {
  // summed over a period the split keys are only on the days they came: domestic = the domestic count, non-domestic = the rest
  n10d: { k: 'n10d', grp: 'HP Navya', l: 'HP Navya NC — domestic', s: 'NC domestic', u: 'nos', dec: 0, src: 'nc', f: function (o) { return o.n10 == null ? null : (o.n10d || 0); } },
  n10n: { k: 'n10n', grp: 'HP Navya', l: 'HP Navya NC — non-domestic (FTL)', s: 'NC non-domestic', u: 'nos', dec: 0, src: 'nc', f: function (o) { return o.n10 == null ? null : o.n10 - (o.n10d || 0); } },
  nvNd: { k: 'nvNd', grp: 'HP Navya', l: 'HP Navya ND despatch (refill + FTL)', s: 'ND despatch', u: 'cyl', dec: 0, src: 'sf', f: isum(['3223210', '10KGNAVYAFTLCOMP'], 100) },
  nvDom: { k: 'nvDom', grp: 'HP Navya', l: 'HP Navya domestic despatch', s: 'Domestic despatch', u: 'cyl', dec: 0, src: 'sf', f: isum(['5141210', '0949210'], 100) }
};
/* ---------------- ARB, day by day, from the ARB portal order book (1 Apr 2025 →) and the plant hose billing ----------------
   (20 Dec 2026, Tufiel: ARB with the same period view as the rest). The same rules as the day model: cancelled / rejected
   orders earn nothing; portal "hose plant" orders inside the plant billing file's dates are the same hoses, so only the plant
   billing counts there. Buckets: tot = official ARB ORC (portal + plant hose), por = portal orders only (like for like with
   last year, which has no plant file), hose = plant hose ORC, n = portal orders. Values in ₹ lakh (orders in numbers). */
var ARBC = { sig: null };
function arbData() {
  var O = (S.arb && S.arb.orders) || [], L = (S.hose && S.hose.lines) || [], rate = +((S.settings && S.settings.hoseRate) || 51.17);
  var sig = O.length + '|' + L.length + '|' + rate + '|' + (O.length ? O[O.length - 1].order + O[O.length - 1].status : '') + '|' + (L.length ? L[L.length - 1].key : '');
  if (ARBC.sig === sig && ARBC.d) return ARBC.d;
  var d = { tot: {}, por: {}, hose: {}, n: {}, from: null, to: null, hFrom: null, hTo: null };
  L.forEach(function (l) { if (!l.date) return; if (!d.hFrom || l.date < d.hFrom) d.hFrom = l.date; if (!d.hTo || l.date > d.hTo) d.hTo = l.date; });
  function put(b, day, sa, code, x) { var e = b[day] || (b[day] = { ro: 0, sa: {}, dist: {} }); e.ro += x; if (sa) e.sa[sa] = (e.sa[sa] || 0) + x; if (code) e.dist[code] = (e.dist[code] || 0) + x; }
  O.forEach(function (o) {
    if (!o || !o.date) return; if (!d.from || o.date < d.from) d.from = o.date; if (!d.to || o.date > d.to) d.to = o.date;
    if (/cancel|reject/i.test(o.status || '')) return;
    var x = (o.orc || 0) / 1e5, code = String(o.code || '').replace(/^0+/, '');
    put(d.por, o.date, o.sa, code, x); put(d.n, o.date, o.sa, code, 1);
    var plant = /hose/i.test(o.cat || '') && /plant/i.test((o.cat || '') + ' ' + (o.vendor || ''));
    if (!(plant && d.hFrom && o.date >= d.hFrom && o.date <= d.hTo)) put(d.tot, o.date, o.sa, code, x);
  });
  L.forEach(function (l) { if (!l.date) return; var x = (l.qty || 0) * rate / 1e5, code = String(l.code || '').replace(/^0+/, ''); put(d.tot, l.date, l.sa, code, x); put(d.hose, l.date, l.sa, code, x); });
  ARBC.sig = sig; ARBC.d = d; return d;
}
function arbSum(bk, lvl, key, a, b) {
  var D = arbData(); if (!D.from || b < D.from) return null; if (a < D.from) a = D.from;
  var B = D[bk], t = 0;
  for (var day in B) { if (day < a || day > b) continue; var e = B[day]; t += lvl === 'ro' ? (key === HOME ? e.ro : 0) : lvl === 'sa' ? (e.sa[key.split('|')[1]] || 0) : (e.dist[key] || 0); }
  return t;
}
XM.ftl5 = { k: 'ftl5', l: '5 kg FTL (new connections sold)', s: '5 kg FTL', u: 'cyl', dec: 0, src: 'sf', f: isum(['FTL5KG'], 200) };
XM.ftr5 = { k: 'ftr5', l: '5 kg FTR (ND refill, blue)', s: '5 kg FTR', u: 'cyl', dec: 0, src: 'sf', f: isum(['0948149', 'R0948149'], 200) };
XM.dom5c = { k: 'dom5c', l: '5 kg domestic', s: '5 kg domestic', u: 'cyl', dec: 0, src: 'sf', f: isum(['0949109', 'R0949109'], 200) };
XM.dom14c = { k: 'dom14c', l: 'Domestic 14.2 kg', s: 'Domestic 14.2 kg', u: 'cyl', dec: 0, src: 'sf', f: function (o) { var a = o['i:0949036'], b = o['i:R0949036']; return a == null && b == null ? null : ((a || 0) + (b || 0)) * 1000 / 14.2; } };
XM.arb = { k: 'arb', grp: 'ARB', l: 'ARB ORC — portal orders + plant hose billing', s: 'ARB ORC', u: '₹ lakh', dec: 2, src: 'arb', kpi: 'arb', bk: 'tot', f: function () { return null; } };
XM.arbP = { k: 'arbP', grp: 'ARB', l: 'ARB ORC — portal orders only (like for like with last year)', s: 'Portal orders ORC', u: '₹ lakh', dec: 2, src: 'arb', bk: 'por', f: function () { return null; } };
XM.arbH = { k: 'arbH', grp: 'ARB', l: 'Suraksha hose billed from the plant (ORC)', s: 'Plant hose ORC', u: '₹ lakh', dec: 2, src: 'arb', bk: 'hose', f: function () { return null; } };
XM.arbN = { k: 'arbN', grp: 'ARB', l: 'ARB portal orders (not cancelled / rejected)', s: 'ARB orders', u: 'nos', dec: 0, src: 'arb', bk: 'n', f: function () { return null; } };
function M(k) { return XM[k] || HI.HK[k]; }
function sh(m) { return m.s || ({ tot: 'Total LPG', dom: 'Domestic', nd: 'Non-domestic packed', blk: 'Bulk', k14: '14.2 kg', k5dom: '5 kg domestic', k5nd: '5 kg FTL + FTR', k19: '19 kg', k47: '47.5 kg', k425: '425 kg', k2: '2 kg Appu', k10: '10 kg composite', flame: 'Flame Plus', razor: 'Razor', ref: 'Refills delivered', bk: 'Bookings', dc: 'Delivery confirmations', otp: 'OTP DAC', dacPct: 'DAC %', pay: 'Payments', ekyc: 'e-KYC done', mi: 'Mandatory inspections', insp: 'Safety inspections', hose: 'Hoses changed', dbc: 'DBC released', nc: 'ND new connections', n10: 'HP Navya NC', n5f: '5 kg FTL NC', n19: '19 kg NC', n14: '14.2 kg ND NC', n47: '47.5 kg NC', n2: '2 kg NC', dpShare: 'Online payment share', dpOnline: 'Online payments' }[m.k] || m.l); }
function unit(m) { return m.u === 'nos' || m.u === '%' ? '' : m.u; }
function isPct(m) { return m.u === '%'; }
function v(m, o) { if (!o) return null; var x = m.f(o); return x == null || !isFinite(x) ? null : x; }
function sum(m, lvl, key, a, b) { return m.bk ? arbSum(m.bk, lvl, key, a, b) : v(m, HI.rawSum(lvl, key, a, b)); }
function dayV(m, lvl, key, d) { return m.bk ? arbSum(m.bk, lvl, key, d, d) : v(m, HI.rawDay(lvl, key, d)); }
function growth(m, cy, ly) { if (cy == null || ly == null) return null; if (isPct(m)) return cy - ly; if (!ly || (ly > 0 && cy > 50 * ly)) return null; return (cy - ly) / Math.abs(ly) * 100; }   // a base too small to compare (a new product) gives no growth
function fv(m, x, dec) { if (x == null) return '<span class="muted">—</span>'; if (Math.abs(x) < 0.5 * Math.pow(10, -(m.dec || 0))) x = 0; return isPct(m) ? fmt(x, dec != null ? dec : m.dec) + '%' : fmt(x, dec != null ? dec : m.dec); }
function gtxt(m, g) { if (g == null) return '—'; if (Math.abs(g) < 0.05) return isPct(m) ? '0.0 pp' : '0.0%'; return (g > 0 ? '+' : g < 0 ? '−' : '') + fmt(Math.abs(g), 1) + (isPct(m) ? ' pp' : '%'); }
function chip(m, g) { if (g == null) return '<span class="x-chip nt">—</span>'; return '<span class="x-chip ' + (g > 0.05 ? 'up' : g < -0.05 ? 'dn' : 'nt') + '">' + gtxt(m, g) + '</span>'; }
function achCls(a) { return a == null ? '' : a >= 100 ? 'g' : a >= 90 ? 'w' : 'b'; }
function achTxt(a) { return a == null ? '<span class="muted">—</span>' : '<span class="x-ach ' + achCls(a) + '">' + fmt(a, 0) + '%</span>'; }
/* one entity's figures for the period */
function figs(m, lvl, key, P, share) {
  P = capP(m, P);
  var cy = sum(m, lvl, key, P.F, P.T), ly = sum(m, lvl, key, P.lyF, P.lyT), lyFull = P.partial ? sum(m, lvl, key, P.lyFullF, P.lyFullT) : ly;
  var t = null, tFull = null;
  if (m.kpi) { try { var a = HI.targets(m, lvl, key, P.F, P.T, share); t = a.t; if (P.partial) { var b = HI.targets(m, lvl, key, P.fullF, P.fullT, share); tFull = b.t; } else tFull = t; } catch (e) {} }
  var o = { cy: cy, ly: ly, g: growth(m, cy, ly), lyFull: lyFull, t: t, tFull: tFull, ach: t && cy != null ? cy / t * 100 : null };
  // to match last year's whole month: what is still needed, per remaining day
  o.need = !isPct(m) && P.partial && lyFull != null && cy != null ? lyFull - cy : null;
  o.perDay = o.need != null && P.left > 0 ? Math.max(0, o.need) / P.left : null;
  o.pace = !isPct(m) && cy != null && P.partial && P.days ? cy / P.days * nDays(P.fullF > P.F ? P.fullF : P.F, P.fullT) : null;
  return o;
}
function names() { return (HI.state.idx && HI.state.idx.names) || { dist: {}, sa: {}, ro: {} }; }
function homeDists() { var N = names().dist, out = []; for (var k in N) if (N[k] && N[k][2] === HOME) out.push(k); return out; }
function distSa(k) { var n = names().dist[k]; return n ? n[1] : null; }
function distName(k) { var n = names().dist[k]; return n ? n[0] : k; }

/* ---------------- charts ---------------- */
function niceMax(x) { if (!(x > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log10(x))), r = x / p, st = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]; for (var i = 0; i < st.length; i++) if (r <= st[i]) return st[i] * p; return 10 * p; }
function tick(v) { var a = Math.abs(v); return a >= 1e7 ? fmt(v / 1e7, 1) + ' Cr' : a >= 1e5 ? fmt(v / 1e5, 1) + ' L' : a >= 1e3 ? fmt(v / 1e3, a >= 1e4 ? 0 : 1) + 'k' : fmt(v, a < 10 ? 1 : 0); }
/* horizontal pairs: this period (navy) over last year (sand), target tick in red */
function pairBars(items, m) {
  if (!items.length) return '<p class="x-empty">No figures for this period.</p>';
  var W = 470, rowH = 40, pl = 92, pr = 74, top = 8, Hh = top + items.length * rowH + 22;
  var mx = niceMax(Math.max.apply(null, items.map(function (i) { return Math.max(i.cy || 0, i.ly || 0, i.t || 0); }).concat([0])));
  var X = function (x) { return pl + (W - pl - pr) * Math.max(0, x) / mx; };
  var s = '<svg class="x-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="This period against last year">';
  for (var i = 0; i <= 4; i++) { var tv = mx * i / 4; s += '<line class="gl" x1="' + X(tv) + '" x2="' + X(tv) + '" y1="' + top + '" y2="' + (Hh - 18) + '"/><text x="' + X(tv) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + (isPct(m) ? fmt(tv, 0) + '%' : tick(tv)) + '</text>'; }
  items.forEach(function (it, n) {
    var y = top + n * rowH;
    s += '<g data-tip="' + esc('<b>' + esc(it.label) + '</b><br>This period ' + fv(m, it.cy).replace(/<[^>]+>/g, '') + '<br>Last year ' + fv(m, it.ly).replace(/<[^>]+>/g, '') + (it.t != null ? '<br>Target ' + fv(m, it.t).replace(/<[^>]+>/g, '') : '') + '<br>Growth ' + gtxt(m, it.g)) + '"' + (it.go ? ' data-go="' + esc(it.go) + '" style="cursor:pointer"' : '') + '>';
    s += '<rect x="0" y="' + y + '" width="' + W + '" height="' + rowH + '" fill="transparent"/>';
    s += '<text class="lab" x="' + (pl - 8) + '" y="' + (y + 22) + '" text-anchor="end"' + (it.bold ? ' font-weight="700" style="fill:var(--brand)"' : '') + '>' + esc(it.label.slice(0, 13)) + '</text>';
    s += '<rect x="' + pl + '" y="' + (y + 6) + '" width="' + Math.max(it.cy ? 2 : 0, X(it.cy || 0) - pl) + '" height="15" rx="4" fill="var(--cy)"/>';
    s += '<rect x="' + pl + '" y="' + (y + 24) + '" width="' + Math.max(it.ly ? 2 : 0, X(it.ly || 0) - pl) + '" height="9" rx="3" fill="var(--lyc)"/>';
    if (it.t != null) s += '<line x1="' + X(it.t) + '" x2="' + X(it.t) + '" y1="' + (y + 2) + '" y2="' + (y + 37) + '" stroke="var(--tg)" stroke-width="2.5"/>';
    s += '<text class="val" x="' + (Math.max(X(it.cy || 0), X(it.ly || 0), it.t != null ? X(it.t) : 0) + 6) + '" y="' + (y + 18) + '">' + esc(fv(m, it.cy).replace(/<[^>]+>/g, '')) + '</text>';
    s += (it.g === undefined ? '' : '<text x="' + (Math.max(X(it.cy || 0), X(it.ly || 0), it.t != null ? X(it.t) : 0) + 6) + '" y="' + (y + 33) + '" style="font-weight:650;fill:' + (it.g == null ? 'var(--muted)' : it.g >= 0 ? 'var(--good)' : 'var(--bad)') + '">' + gtxt(m, it.g) + '</text>') + '</g>';
  });
  return s + '</svg>';
}
/* grouped columns, this year against last year (+ target line), one pair per category */
function pairCols(cats, cy, ly, tg, m, o) {
  o = o || {}; if (!cats.length) return '<p class="x-empty">No figures for this period.</p>';
  var W = 760, Hh = o.h || 250, pl = 52, pr = 10, pt = 14, pb = 34;
  var all = cy.concat(ly, tg || []).filter(function (x) { return x != null; }), mx = niceMax(Math.max.apply(null, all.concat([0])) * 1.05);
  var bw = (W - pl - pr) / cats.length, Y = function (x) { return pt + (Hh - pt - pb) * (1 - Math.max(0, x) / mx); };
  var s = '<svg class="x-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(o.title || 'comparison') + '">';
  for (var i = 0; i <= 4; i++) { var tv = mx * i / 4; s += '<line class="gl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(tv) + '" y2="' + Y(tv) + '"/><text x="' + (pl - 6) + '" y="' + (Y(tv) + 4) + '" text-anchor="end">' + (isPct(m) ? fmt(tv, 0) + '%' : tick(tv)) + '</text>'; }
  var step = Math.max(1, Math.ceil(cats.length / 16));
  cats.forEach(function (c, n) {
    var x = pl + n * bw, gw = Math.min(26, (bw - 6) / 2);
    var tip = '<b>' + esc(c) + '</b><br>This year ' + fv(m, cy[n]).replace(/<[^>]+>/g, '') + '<br>Last year ' + fv(m, ly[n]).replace(/<[^>]+>/g, '') + (tg && tg[n] != null ? '<br>Target ' + fv(m, tg[n]).replace(/<[^>]+>/g, '') : '') + '<br>Growth ' + gtxt(m, growth(m, cy[n], ly[n]));
    s += '<g data-tip="' + esc(tip) + '"><rect x="' + x + '" y="' + pt + '" width="' + bw + '" height="' + (Hh - pt - pb) + '" fill="transparent"/>';
    var cx = x + bw / 2;
    if (ly[n] != null) s += '<rect x="' + (cx - gw - 1) + '" y="' + Y(ly[n]) + '" width="' + gw + '" height="' + (Y(0) - Y(ly[n])) + '" rx="3" fill="var(--lyc)"/>';
    if (cy[n] != null) s += '<rect x="' + (cx + 1) + '" y="' + Y(cy[n]) + '" width="' + gw + '" height="' + (Y(0) - Y(cy[n])) + '" rx="3" fill="var(--cy)"/>';
    if (tg && tg[n] != null) s += '<line x1="' + (cx - gw - 3) + '" x2="' + (cx + gw + 3) + '" y1="' + Y(tg[n]) + '" y2="' + Y(tg[n]) + '" stroke="var(--tg)" stroke-width="2.5"/>';
    if (n % step === 0 || n === cats.length - 1) s += '<text x="' + cx + '" y="' + (Hh - 14) + '" text-anchor="middle">' + esc(String(c)) + '</text>';
    s += '</g>';
  });
  return s + '</svg>';
}
/* running total through the period against last year's same days and the pro-rata target */
function runChart(m, P) {
  P = capP(m, P);
  if (isPct(m)) return dailyPct(m, P);
  if (P.days > 70) return monthCols(m, P);
  var cats = [], a = [], b = [], c = [], acc = 0, accL = 0, d = P.F, full = P.partial ? nDays(P.fullF, P.fullT) : P.days, tF = null;
  if (m.kpi) { try { tF = HI.targets(m, 'ro', HOME, P.fullF, P.fullT).t; } catch (e) {} }
  var i = 0;
  while (d <= P.T) {
    var x = dayV(m, 'ro', HOME, d), y = dayV(m, 'ro', HOME, lyOf(d));
    acc += x || 0; accL += y || 0; i++;
    cats.push(d); a.push({ x: d, y: acc }); b.push({ x: d, y: accL }); if (tF != null) c.push({ x: d, y: tF * nDays(P.fullF, d) / full });
    d = add(d, 1);
  }
  var ser = [{ name: 'Last year, same days', color: 'var(--lyc)', pts: b, w: 2.4 }, { name: 'This period', color: 'var(--cy)', pts: a, w: 3 }];
  if (c.length) ser.push({ name: 'Target (pro-rata)', color: 'var(--tg)', pts: c, w: 1.6 });
  return A.lines(ser, { h: 240, title: 'Running total' });
}
function runChartPrev(m, P) {
  P = capP(m, P);
  var a = [], b = [], acc = 0, accL = 0, d = P.F, i = 0;
  while (d <= P.T) { acc += dayV(m, 'ro', HOME, d) || 0; var pd0 = add(P.lyF, i); if (pd0 <= P.lyFullT) accL += dayV(m, 'ro', HOME, pd0) || 0; a.push({ x: d, y: acc }); b.push({ x: d, y: accL }); d = add(d, 1); i++; }
  return A.lines([{ name: 'Last month, same days', color: 'var(--lyc)', pts: b, w: 2.4 }, { name: 'This month', color: 'var(--cy)', pts: a, w: 3 }], { h: 240 });
}
function dailyPct(m, P) {
  P = capP(m, P); var pts = [], ly = [], d = P.F; if (P.days > 70) return monthCols(m, P);
  while (d <= P.T) { pts.push({ x: d, y: dayV(m, 'ro', HOME, d) }); ly.push({ x: d, y: dayV(m, 'ro', HOME, lyOf(d)) }); d = add(d, 1); }
  return A.lines([{ name: 'Last year', color: 'var(--lyc)', pts: ly, w: 2 }, { name: 'This period', color: 'var(--cy)', pts: pts, w: 3 }], { h: 230, zero: false, yf: function (x) { return fmt(x, 1) + '%'; } });
}
function monthCols(m, P) {
  P = capP(m, P);
  var cats = [], cy = [], ly = [], tg = [], mo = P.F.slice(0, 7);
  while (mo <= P.T.slice(0, 7)) {
    var a = mo + '-01', b = mEnd(a); if (a < P.F) a = P.F; if (b > P.T) b = P.T;
    cats.push(MON[+mo.slice(5, 7) - 1]); cy.push(sum(m, 'ro', HOME, a, b)); ly.push(sum(m, 'ro', HOME, lyOf(mo + '-01'), lyOf(mEnd(mo + '-01'))));
    var t = null; if (m.kpi) { try { t = HI.targets(m, 'ro', HOME, mo + '-01', mEnd(mo + '-01')).t; } catch (e) {} } tg.push(t);
    var y = +mo.slice(0, 4), n = +mo.slice(5, 7) + 1; if (n > 12) { y++; n = 1; } mo = y + '-' + p2(n);
  }
  return pairCols(cats, cy, ly, tg.some(function (x) { return x != null; }) ? tg : null, m, { title: 'Month by month' }) + '<p class="x-note">Each month in full for last year; this year up to ' + esc(dl(P.T)) + '.</p>';
}

/* ---------------- building blocks ---------------- */
function loading(P) {
  var pr = HI.state.prog; return periodBar(P) + '<div class="panel"><div class="pb"><p class="x-empty">Reading the history' + (pr ? ' (' + pr.have + ' of ' + pr.of + ' months)' : '') + '…</p></div></div>';
}
function errNote() { var e = HI.state.err; return e && e !== 'none' ? '<p class="note bad">' + esc(e) + '</p>' : ''; }
function ready(P) { return HI.need(P.mks, S.page); }
function card(m, f, P, on, extra) {
  P = capP(m, P);
  var bar = '', s1 = '', s2 = '';
  if (!isPct(m) && f.cy != null && (f.lyFull || f.tFull)) {
    var ref = Math.max(f.lyFull || 0, f.tFull || 0, f.cy) || 1, w = Math.min(100, f.cy / ref * 100);
    bar = '<div class="bar"><i style="width:' + w.toFixed(1) + '%"></i>' + (f.tFull ? '<b style="left:' + Math.min(100, f.tFull / ref * 100).toFixed(1) + '%" title="Target for the ' + esc(P.fullLab) + '"></b>' : '') + '</div>';
  }
  if (P.partial && f.lyFull != null) s1 = '<span>' + (P.cmpName === 'Last month' ? 'Last month in full' : 'LY ' + esc(P.fullLab)) + ' <b>' + fv(m, f.lyFull) + '</b></span>';
  if (f.t != null) s2 = '<span>Target ' + fv(m, f.t) + ' · ' + achTxt(f.ach) + '</span>';
  var need = f.perDay != null && f.need > 0 ? '<div class="s"><span>To match ' + (P.cmpName === 'Last month' ? 'last month' : 'LY ' + esc(P.fullLab)) + ': ' + fv(m, f.perDay, f.perDay < 10 ? m.dec : 0) + (P.left === 1 ? ' on the last day' : '/day for ' + P.left + ' days') + '</span></div>' : '';
  return '<div class="x-card' + (on ? ' on' : '') + '" data-xm="' + m.k + '"><div class="l">' + esc(sh(m)) + asOf(m, P) + (unit(m) ? ' <span>' + esc(unit(m)) + '</span>' : '') + '</div>' +
    '<div class="v">' + fv(m, f.cy) + '</div><div class="c">' + (f.ly == null || (!f.ly && !f.lyFull) ? '<span class="x-chip nt">new</span> ' + (P.lyT < (HI.START || '2025-04-01') ? 'the history starts on 1 Apr 2025' : 'nothing ' + P.vs) : chip(m, f.g) + ' vs ' + fv(m, f.ly) + ' ' + P.vs) + '</div>' + bar +
    '<div class="s">' + s1 + s2 + '</div>' + need + (extra || '') + '</div>';
}
document.addEventListener('click', function (e) {
  var c = e.target.closest('.x-card[data-xm]'); if (c && c.closest('[data-xmgrp]')) { var g = c.closest('[data-xmgrp]').dataset.xmgrp; S.ui[g] = c.dataset.xm; A.render(); return; }
  var b = e.target.closest('.x-mchips button[data-xm]'); if (b) { S.ui[b.parentNode.dataset.xmgrp] = b.dataset.xm; A.render(); return; }
  var st = e.target.closest('.x-subtabs button[data-page]'); if (st) { e.preventDefault(); e.stopPropagation(); A.go(st.dataset.page); return; }
  var dd = e.target.closest('[data-xdist]'); if (dd) { e.preventDefault(); e.stopPropagation(); S.ui.xdC = dd.dataset.xdist; A.go('xDist'); return; }
}, true);
document.addEventListener('change', function (e) { var t = e.target; if (t && t.id === 'xdPick' && t.value) { S.ui.xdC = t.value; A.render(); } }, true);

/* the standard columns of every period table */
function stdCols(m, P, nameCol, opt) {
  opt = opt || {};
  var cols = [nameCol,
    { k: 'cy', l: 'Actual', n: m.dec, num: true, get: function (r) { return r.f.cy; }, fmt: function (r, x) { return fv(m, x); } },
    { k: 'ly', l: P.partial ? 'Same days' : 'Same period', n: m.dec, num: true, get: function (r) { return r.f.ly; }, fmt: function (r, x) { return fv(m, x); } },
    { k: 'g', l: isPct(m) ? 'Change' : 'Growth', n: 1, num: true, get: function (r) { return r.f.g; }, fmt: function (r, x) { return x == null ? '<span class="muted">—</span>' : gtxt(m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : x < 0 ? 'x-dn' : ''; } }];
  if (P.partial) cols.push({ k: 'lyFull', l: cap(P.fullLab), n: m.dec, num: true, get: function (r) { return r.f.lyFull; }, fmt: function (r, x) { return fv(m, x); } });
  if (P.partial && !isPct(m)) cols.push({ k: 'need', l: 'Still to match', n: m.dec, num: true, tip: P.cmpName + "'s " + P.fullLab + ' minus this period so far', get: function (r) { return r.f.need; }, fmt: function (r, x) { return x == null ? '<span class="muted">—</span>' : x <= 0 ? '<span class="x-chip up">matched</span>' : fv(m, x); } });
  if (m.kpi && opt.targets !== false) {
    cols.push({ k: 't', l: P.partial ? 'Pro-rata' : 'Target', n: m.dec, num: true, get: function (r) { return r.f.t; }, fmt: function (r, x) { return fv(m, x); } });
    cols.push({ k: 'ach', l: 'Ach.', n: 0, num: true, get: function (r) { return r.f.ach; }, fmt: function (r, x) { return achTxt(x); } });
    if (P.partial) cols.push({ k: 'tFull', l: 'Month target', n: m.dec, num: true, get: function (r) { return r.f.tFull; }, fmt: function (r, x) { return fv(m, x); } });
  }
  var groups = [['', 1], ['This period', 1], [P.cmpName || 'Last year', P.partial ? (isPct(m) ? 3 : 4) : 2]];
  if (m.kpi && opt.targets !== false) groups.push(['Target', P.partial ? 3 : 2]);
  return { cols: cols, groups: groups };
}
function hasT(m, P) { if (!m.kpi) return false; var f = figs(m, 'ro', HOME, P); return f.t != null || f.tFull != null; }
function saTable(m, P, id) {
  P = capP(m, P);
  var rows = SAS.map(function (sa) { return { name: cap(sa), sa: sa, f: figs(m, 'sa', HOME + '|' + sa, P) }; });
  var ro = { name: 'Lucknow RO', ro: 1, f: figs(m, 'ro', HOME, P) };
  var c = stdCols(m, P, { k: 'name', l: 'Sales area' }, { targets: hasT(m, P) });
  return A.tableBlock(id, { search: false, title: sh(m) + ' by sales area — ' + P.label, file: 'LLRO_' + m.k + '_SA_' + P.F + '_' + P.T, cols: c.cols, groups: c.groups, rows: rows, sort: { k: 'cy', dir: 'desc' }, foot: c.cols.map(function (col, i) { return i === 0 ? '<b>Lucknow RO</b>' : col.fmt(ro, col.get(ro)); }) });
}
function saChart(m, P) {
  var items = SAS.map(function (sa) { var f = figs(m, 'sa', HOME + '|' + sa, P); return { label: cap(sa), cy: f.cy, ly: f.ly, t: f.t, g: f.g }; });
  items.sort(function (a, b) { return (b.cy || 0) - (a.cy || 0); });
  return pairBars(items, m);
}
function distRows(m, P, saF) {
  P = capP(m, P);
  var saFig = {}; SAS.forEach(function (sa) { saFig[sa] = sum(m, 'sa', HOME + '|' + sa, P.lyF, P.lyT); });
  return homeDists().filter(function (k) { return !saF || distSa(k) === saF; }).map(function (k) {
    var sa = distSa(k), lyv = sum(m, 'dist', k, P.lyF, P.lyT), share = sa && saFig[sa] && lyv != null && !isPct(m) ? { sa: sa, share: lyv / saFig[sa] } : { sa: sa, share: null };
    return { code: k, name: distName(k), sa: sa, f: figs(m, 'dist', k, P, share) };
  }).filter(function (r) { return r.f.cy != null || r.f.ly != null; });
}
function distTable(m, P, id) {
  P = capP(m, P);
  var saF = S.ui[id + 'Sa'] || '';
  var rows = distRows(m, P, saF);
  var c = stdCols(m, P, { k: 'name', l: 'Distributor', opt: 1, fmt: function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a> <span class="muted small">' + esc(r.code) + '</span>'; } }, { targets: hasT(m, P) });
  c.cols.splice(1, 0, { k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa || ''); } }); c.groups[0][1] = 2;
  var bar = H.seg(id + 'Sa', [['', 'All sales areas']].concat(SAS.map(function (s) { return [s, cap(s)]; })), saF);
  var up = rows.filter(function (r) { return r.f.g != null && r.f.g > 0; }).length, dn = rows.filter(function (r) { return r.f.g != null && r.f.g < 0; }).length;
  return '<div class="toolbar">' + bar + '</div>' + A.tableBlock(id, { title: sh(m) + ' by distributor — ' + P.label, file: 'LLRO_' + m.k + '_distributors_' + P.F + '_' + P.T, cols: c.cols, groups: c.groups, rows: rows, sort: { k: 'cy', dir: 'desc' }, stick: true }) +
    '<p class="x-note">' + rows.length + ' distributors · ' + up + ' above ' + P.vs + ' · ' + dn + ' below. Distributor targets are the sales area target shared by each distributor’s share of the sales area last year.</p>';
}
function subBar(gid) {
  var g = GI[gid]; if (!g || g.sub.length < 2) return '';
  return '<nav class="x-subtabs" aria-label="' + esc(g.label) + '">' + g.sub.filter(function (s) { return PAGES[s[0]] && (!s[2] || ownerish()); }).map(function (s) { return '<button type="button" data-page="' + s[0] + '" aria-current="' + (S.page === s[0]) + '">' + esc(s[1]) + '</button>'; }).join('') + '</nav>';
}
function ownerish() { return S.mode === 'owner' || S.mode === 'setup'; }

/* one metric, every view: cards for the group, sales areas (chart + table), running total, distributors */
function board(cfg) {
  var P = period(); if (cfg.prevMonth) P = prevMonthMode(P); if (!ready(P)) return loading(P);
  var keys = cfg.metrics.filter(function (k) { return M(k); }), cur = S.ui[cfg.id + 'M']; if (keys.indexOf(cur) < 0) cur = cfg.def || keys[0];
  var m = M(cur), live = function (k) { var f = figs(M(k), 'ro', HOME, P); return f.cy || f.ly || f.lyFull; }, cards = (cfg.cards || keys).filter(function (k) { return M(k) && (k === cur || live(k)); });
  keys = keys.filter(function (k) { return k === cur || live(k); });
  var h = periodBar(P) + errNote() + (cfg.top ? cfg.top(P) : '');
  h += srcGap(m, P);
  h += '<div class="x-cards" data-xmgrp="' + cfg.id + 'M">' + cards.map(function (k) { return card(M(k), figs(M(k), 'ro', HOME, P), P, k === cur); }).join('') + '</div>';
  if (keys.length > cards.length) h += '<div class="x-mchips" data-xmgrp="' + cfg.id + 'M">' + keys.map(function (k) { return '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === cur) + '">' + esc(sh(M(k))) + '</button>'; }).join('') + '</div>';
  h += '<div class="x-g2">' + H.panel(esc(sh(m)) + ' — sales areas', saChart(m, P), esc(unit(m) || 'nos') + ' · bar = this period, thin bar = last year, red mark = target') +
    H.panel(esc(sh(m)) + (isPct(m) ? ' — day by day' : P.days > 70 ? ' — month by month' : ' — running total'), P.cmpName === 'Last month' && P.days <= 70 ? runChartPrev(m, P) : runChart(m, P), esc(P.label)) + '</div>';
  h += H.panel(esc(sh(m)) + ' — sales areas and Lucknow RO', saTable(m, P, cfg.id + 'SaT'), null, null, true);
  if (cfg.extra) h += cfg.extra(m, P);
  if (cfg.dists !== false) h += H.panel(esc(sh(m)) + ' — distributors', distTable(m, P, cfg.id + 'Dt'), 'Click a name for the distributor’s scorecard', null, true);
  h += '<p class="x-note">' + esc(m.l) + (unit(m) ? ' (' + unit(m) + ')' : '') + '. ' + (P.cmpName === 'Last month' ? 'Compared with the same days of last month, as there is nothing last year' : 'Last year = the same dates a year earlier') + (P.partial ? '; “' + cap(P.fullLab) + '” = ' + P.vs + '’s ' + P.fullLab + ' in full' : '') + '. ' + srcNote(m) + '</p>';
  return h;
}
function srcNote(m) { return ({ arb: 'Source: ARB portal order book (cancelled and rejected orders earn nothing) + Suraksha hose billed from the plant × ₹' + fmt(+((S.settings && S.settings.hoseRate) || 51.17), 2) + '.', sf: 'Source: Spotfire item-wise sales (SAP billing).', vd: 'Source: HP Gas web Vitran dashboard.', nc: 'Source: HP Gas web NC release.', mi: 'Source: MI report (CDCMS).', dp: 'Source: CDCMS payments.', dbc: 'Source: DBC release.' })[m.src] || ''; }

/* ================= pages ================= */
var SALES = ['tot', 'dom', 'nd', 'blk', 'k14', 'k19', 'k5nd', 'k5dom', 'k10', 'k47', 'k425', 'k2', 'flame'];
PAGES.sales = function () {
  return subBar('sales') + board({ id: 'xs', metrics: SALES, cards: ['tot', 'dom', 'nd', 'blk'], def: 'dom', extra: function (m, P) { return productTable(P); } });
};
function productTable(P) {
  var rows = SALES.map(function (k) { return { name: sh(M(k)), m: M(k), f: figs(M(k), 'ro', HOME, P), k: k }; }).filter(function (r) { return r.f.cy != null || r.f.ly != null; });
  var cols = [{ k: 'name', l: 'Product', fmt: function (r) { return '<a href="#" data-xm="' + r.k + '" class="x-mlink">' + esc(r.name) + '</a>'; } },
    { k: 'cy', l: 'Actual MT', num: true, n: 1, get: function (r) { return r.f.cy; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'ly', l: P.partial ? 'Same days LY' : 'Last year', num: true, n: 1, get: function (r) { return r.f.ly; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.f.g; }, fmt: function (r, x) { return gtxt(r.m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }];
  if (P.partial) cols.push({ k: 'lyFull', l: 'LY ' + P.fullLab, num: true, n: 1, get: function (r) { return r.f.lyFull; }, fmt: function (r, x) { return fv(r.m, x); } });
  cols.push({ k: 't', l: 'Target', num: true, n: 1, get: function (r) { return r.f.t; }, fmt: function (r, x) { return fv(r.m, x); } }, { k: 'ach', l: 'Ach.', num: true, n: 0, get: function (r) { return r.f.ach; }, fmt: function (r, x) { return achTxt(x); } });
  return H.panel('All products — Lucknow RO', A.tableBlock('xsProd', { search: false, title: 'Products ' + P.label, file: 'LLRO_products_' + P.F + '_' + P.T, cols: cols, rows: rows }), 'MT · click a product to see it above', null, true);
}
document.addEventListener('click', function (e) { var a = e.target.closest('a.x-mlink[data-xm]'); if (a) { e.preventDefault(); S.ui.xsM = a.dataset.xm; A.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, true);

PAGES.xNavya = function () {
  return subBar('xNavya') + board({ id: 'xn', prevMonth: true, metrics: ['n10', 'n10n', 'n10d', 'nvNd', 'nvDom', 'k10'], cards: ['n10', 'n10n', 'n10d', 'nvNd', 'nvDom'], def: 'n10' });
};
PAGES.xArb = function () {
  return subBar('arb') + board({ id: 'xa', metrics: ['arb', 'arbP', 'arbH', 'arbN'], def: 'arb', top: function (P) {
    var D = arbData(); return D.hTo && D.hTo < P.T ? '<p class="note warn">Plant hose billing is in only up to ' + esc(dl(D.hTo)) + ' (the plant file). Hoses billed after that are in no figure until a newer file comes. Last year had no plant file, so the like-for-like growth is on “Portal orders ORC”.</p>' : '';
  } });
};
PAGES.xEkyc = function () { return subBar('xEkyc') + board({ id: 'xe', metrics: ['ekyc'], def: 'ekyc', extra: function (m, P) { return cmpMini(['ekyc'], P); } }); };
PAGES.xMi = function () { return subBar('xMi') + board({ id: 'xmi', metrics: ['mi', 'hose', 'insp'], def: 'mi', extra: function (m, P) { return cmpMini(['mi'], P); } }); };

/* ---------------- Zone & All-India ---------------- */
var CMP = ['ref', 'ekyc', 'mi', 'n10', 'nc', 'dacPct', 'dbc', 'dpShare', 'hose'];
function roFigs(m, P) {
  P = capP(m, P);
  var keys = HI.keysOf('ro', P.lyF < P.F ? P.lyF : P.F, P.T);
  var rows = keys.map(function (k) { var cy = sum(m, 'ro', k, P.F, P.T), ly = sum(m, 'ro', k, P.lyF, P.lyT); return { ro: k, zone: zoneOf(k), cy: cy, ly: ly, g: growth(m, cy, ly), lyFull: P.partial ? sum(m, 'ro', k, P.lyFullF, P.lyFullT) : ly }; }).filter(function (r) { return r.cy != null; });
  var rank = function (list, key) { var s = list.filter(function (r) { return r[key] != null; }).slice().sort(function (a, b) { return b[key] - a[key]; }); s.forEach(function (r, i) { r['r' + key + (list === rows ? 'A' : 'Z')] = i + 1; }); };
  rank(rows, 'g'); rank(rows, 'cy');
  var z = rows.filter(function (r) { return r.zone === MYZONE; }); rank(z, 'g'); rank(z, 'cy');
  return rows;
}
function cmpMini(ks, P) {
  var h = '';
  ks.forEach(function (k) {
    var m = M(k), rows = roFigs(m, P), me = rows.filter(function (r) { return r.ro === HOME; })[0]; if (!me) return;
    var z = rows.filter(function (r) { return r.zone === MYZONE; });
    var items = z.slice().sort(function (a, b) { return (b.cy || 0) - (a.cy || 0); }).map(function (r) { return { label: cap(r.ro), cy: r.cy, ly: r.ly, g: r.g, bold: r.ro === HOME }; });
    h += H.panel(esc(sh(m)) + ' — Lucknow among NCZ regional offices', '<div class="x-g2"><div>' + pairBars(items, m) + '</div><div><div class="x-cards" style="grid-template-columns:1fr 1fr">' +
      '<div class="x-card"><div class="l">Rank in NCZ by growth</div><div class="x-rank">' + (me.rgZ || '—') + ' <small>of ' + z.length + '</small></div><div class="c">' + chip(m, me.g) + '</div></div>' +
      '<div class="x-card"><div class="l">Rank in India by growth</div><div class="x-rank">' + (me.rgA || '—') + ' <small>of ' + rows.length + '</small></div><div class="c">Volume rank ' + (me.rcyA || '—') + ' of ' + rows.length + '</div></div></div>' +
      '<button class="btn sm" type="button" data-go="cmp" onclick="App.S.ui.xcM=\'' + k + '\'">All ROs and zones →</button></div></div>');
  });
  return h;
}
PAGES.cmp = function () {
  var P = period(); if (!ready(P)) return subBar('cmp') + loading(P);
  var cur = S.ui.xcM; if (CMP.indexOf(cur) < 0) cur = 'ekyc'; var m = M(cur); P = capP(m, P);
  var rows = roFigs(m, P), me = rows.filter(function (r) { return r.ro === HOME; })[0] || {}, z = rows.filter(function (r) { return r.zone === MYZONE; });
  var h = subBar('cmp') + periodBar(P) + errNote();
  h += '<div class="x-mchips" data-xmgrp="xcM">' + CMP.map(function (k) { return '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === cur) + '">' + esc(sh(M(k))) + '</button>'; }).join('') + '</div>';
  // Lucknow at a glance
  var zt = { cy: 0, ly: 0 }, nt = { cy: 0, ly: 0 };
  var zs = HI.keysOf('zone', P.F, P.T), zrows = zs.map(function (k) { var cy = sum(m, 'zone', k, P.F, P.T), ly = sum(m, 'zone', k, P.lyF, P.lyT); return { zone: k, cy: cy, ly: ly, g: growth(m, cy, ly), lyFull: P.partial ? sum(m, 'zone', k, P.lyFullF, P.lyFullT) : ly }; }).filter(function (r) { return r.cy != null; });
  var nk = HI.keysOf('nat', P.F, P.T)[0], nat = nk ? { cy: sum(m, 'nat', nk, P.F, P.T), ly: sum(m, 'nat', nk, P.lyF, P.lyT) } : null; if (nat) nat.g = growth(m, nat.cy, nat.ly);
  var zme = zrows.filter(function (r) { return r.zone === MYZONE; })[0];
  h += '<div class="x-cards">' +
    '<div class="x-card"><div class="l">Lucknow RO <span>' + esc(unit(m)) + '</span></div><div class="v">' + fv(m, me.cy) + '</div><div class="c">' + chip(m, me.g) + ' vs ' + fv(m, me.ly) + ' last year</div></div>' +
    '<div class="x-card"><div class="l">Rank in NCZ by growth</div><div class="x-rank">' + (me.rgZ || '—') + ' <small>of ' + z.length + ' ROs</small></div><div class="c">Volume rank ' + (me.rcyZ || '—') + ' of ' + z.length + '</div></div>' +
    '<div class="x-card"><div class="l">Rank in India by growth</div><div class="x-rank">' + (me.rgA || '—') + ' <small>of ' + rows.length + ' ROs</small></div><div class="c">Volume rank ' + (me.rcyA || '—') + ' of ' + rows.length + '</div></div>' +
    (zme ? '<div class="x-card"><div class="l">North Central Zone</div><div class="v">' + fv(m, zme.cy) + '</div><div class="c">' + chip(m, zme.g) + ' growth</div></div>' : '') +
    (nat ? '<div class="x-card"><div class="l">All India</div><div class="v">' + fv(m, nat.cy) + '</div><div class="c">' + chip(m, nat.g) + ' growth</div></div>' : '') + '</div>';
  var zi = z.slice().sort(function (a, b) { return (b.cy || 0) - (a.cy || 0); }).map(function (r) { return { label: cap(r.ro), cy: r.cy, ly: r.ly, g: r.g, bold: r.ro === HOME }; });
  var gi = rows.filter(function (r) { return r.g != null; }).sort(function (a, b) { return b.g - a.g; });
  h += '<div class="x-g2">' + H.panel('NCZ regional offices — ' + esc(sh(m)), pairBars(zi, m), 'This period against last year') +
    H.panel('Growth — all ' + rows.length + ' ROs', growthStrip(gi, m), 'Lucknow in red, NCZ ROs in saffron') + '</div>';
  var cols = [{ k: 'ro', l: 'Regional office', get: function (r) { return cap(r.ro); } }, { k: 'zone', l: 'Zone', get: function (r) { return r.zone || ''; } },
    { k: 'cy', l: 'Actual', num: true, n: m.dec, get: function (r) { return r.cy; }, fmt: function (r, x) { return fv(m, x); } },
    { k: 'ly', l: P.partial ? 'LY same days' : 'Last year', num: true, n: m.dec, get: function (r) { return r.ly; }, fmt: function (r, x) { return fv(m, x); } },
    { k: 'g', l: isPct(m) ? 'Change' : 'Growth', num: true, n: 1, get: function (r) { return r.g; }, fmt: function (r, x) { return gtxt(m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }];
  if (P.partial) cols.push({ k: 'lyFull', l: 'LY ' + P.fullLab, num: true, n: m.dec, get: function (r) { return r.lyFull; }, fmt: function (r, x) { return fv(m, x); } });
  cols.push({ k: 'rgA', l: 'Growth rank (India)', num: true, n: 0, get: function (r) { return r.rgA; } }, { k: 'rcyA', l: 'Volume rank (India)', num: true, n: 0, get: function (r) { return r.rcyA; } });
  h += H.panel('NCZ regional offices', A.tableBlock('xcZ', { search: false, title: sh(m) + ' NCZ ROs ' + P.label, file: 'NCZ_' + m.k + '_' + P.F + '_' + P.T, cols: cols.concat([{ k: 'rgZ', l: 'Growth rank (NCZ)', num: true, n: 0, get: function (r) { return r.rgZ; } }]), rows: z, sort: { k: 'g', dir: 'desc' }, rowCls: function (r) { return r.ro === HOME ? 'x-home' : ''; } }), null, null, true);
  var zc = [{ k: 'zone', l: 'Zone', get: function (r) { return (ZONE_NAME[r.zone] || r.zone) + ' (' + r.zone + ')'; } }].concat(cols.slice(2, P.partial ? 6 : 5));
  h += H.panel('Zones', A.tableBlock('xcZn', { search: false, title: sh(m) + ' zones ' + P.label, file: 'Zones_' + m.k, cols: zc, rows: zrows, sort: { k: 'g', dir: 'desc' }, rowCls: function (r) { return r.zone === MYZONE ? 'x-home' : ''; }, foot: nat ? ['<b>All India</b>', fv(m, nat.cy), fv(m, nat.ly), gtxt(m, nat.g)].concat(P.partial ? [''] : []) : null }), null, null, true);
  h += H.panel('All India — every regional office', A.tableBlock('xcAll', { title: sh(m) + ' all ROs ' + P.label, file: 'AllIndia_' + m.k + '_' + P.F + '_' + P.T, cols: cols, rows: rows, sort: { k: 'g', dir: 'desc' }, rowCls: function (r) { return r.ro === HOME ? 'x-home' : r.zone === MYZONE ? 'x-zone' : ''; } }), null, null, true);
  h += H.panel('Lucknow’s position on every parameter', positionTable(P), 'Growth against last year’s same days and the rank it gives Lucknow', null, true);
  h += '<p class="x-note">Ranks by growth are fairer between big and small ROs than ranks by volume. ' + srcNote(m) + ' Sales market share against IOCL and BPCL is under “Market share (LPG Tracker)”.</p>';
  return h;
};
function growthStrip(list, m) {
  if (!list.length) return '<p class="x-empty">No figures.</p>';
  var W = 760, Hh = 240, pl = 40, pr = 10, pt = 14, pb = 26, vals = list.map(function (r) { return r.g; }), mx = Math.max.apply(null, vals.concat([0])), mn = Math.min.apply(null, vals.concat([0])); var sp = (mx - mn) || 1; mx += sp * 0.08; mn -= sp * 0.08;
  var bw = (W - pl - pr) / list.length, Y = function (x) { return pt + (Hh - pt - pb) * (mx - x) / (mx - mn); };
  var s = '<svg class="x-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Growth of every RO">';
  [mn, 0, mx].forEach(function (tv) { s += '<line class="gl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(tv) + '" y2="' + Y(tv) + '"/><text x="' + (pl - 4) + '" y="' + (Y(tv) + 4) + '" text-anchor="end">' + fmt(tv, 0) + (isPct(m) ? '' : '%') + '</text>'; });
  list.forEach(function (r, i) { var y0 = Y(0), y1 = Y(r.g), col = r.ro === HOME ? 'var(--tg)' : r.zone === MYZONE ? 'var(--saffron)' : 'var(--lyc)'; s += '<rect x="' + (pl + i * bw + 1) + '" y="' + Math.min(y0, y1) + '" width="' + Math.max(1, bw - 2) + '" height="' + Math.max(1, Math.abs(y1 - y0)) + '" fill="' + col + '" data-tip="' + esc('<b>' + cap(r.ro) + '</b> (' + (r.zone || '') + ')<br>' + gtxt(m, r.g) + ' · rank ' + (i + 1)) + '"/>'; if (r.ro === HOME) s += '<text x="' + (pl + i * bw + bw / 2) + '" y="' + (Hh - 8) + '" text-anchor="middle" class="lab">Lucknow #' + (i + 1) + '</text>'; });
  return s + '</svg>';
}
function positionTable(P) {
  var rows = CMP.map(function (k) { var m = M(k), rs = roFigs(m, P), me = rs.filter(function (r) { return r.ro === HOME; })[0] || {}, z = rs.filter(function (r) { return r.zone === MYZONE; }); return { k: k, m: m, name: sh(m), cy: me.cy, ly: me.ly, g: me.g, rgZ: me.rgZ, nZ: z.length, rgA: me.rgA, nA: rs.length, rcZ: me.rcyZ, rcA: me.rcyA }; });
  return A.tableBlock('xcPos', { search: false, title: 'Lucknow position ' + P.label, file: 'Lucknow_position_' + P.F + '_' + P.T, cols: [
    { k: 'name', l: 'Parameter', fmt: function (r) { return '<a href="#" data-xcm="' + r.k + '">' + esc(r.name) + '</a>'; } },
    { k: 'cy', l: 'Lucknow', num: true, n: 0, get: function (r) { return r.cy; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'ly', l: 'Last year', num: true, n: 0, get: function (r) { return r.ly; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.g; }, fmt: function (r, x) { return gtxt(r.m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } },
    { k: 'rgZ', l: 'Rank in NCZ', num: true, n: 0, get: function (r) { return r.rgZ; }, fmt: function (r, x) { return x == null ? '—' : x + ' of ' + r.nZ; } },
    { k: 'rgA', l: 'Rank in India', num: true, n: 0, get: function (r) { return r.rgA; }, fmt: function (r, x) { return x == null ? '—' : x + ' of ' + r.nA; } },
    { k: 'rcZ', l: 'Volume rank NCZ', num: true, n: 0, get: function (r) { return r.rcZ; }, fmt: function (r, x) { return x == null ? '—' : x + ' of ' + r.nZ; } },
    { k: 'rcA', l: 'Volume rank India', num: true, n: 0, get: function (r) { return r.rcA; }, fmt: function (r, x) { return x == null ? '—' : x + ' of ' + r.nA; } }], rows: rows.filter(function (r) { return r.cy || r.ly; }) });
}
document.addEventListener('click', function (e) { var a = e.target.closest('a[data-xcm]'); if (a) { e.preventDefault(); S.ui.xcM = a.dataset.xcm; A.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, true);

/* ---------------- Distributors ---------------- */
var DM = ['tot', 'dom', 'nd', 'k14', 'k19', 'k5nd', 'nvNd', 'arb', 'arbP', 'ref', 'ekyc', 'mi', 'hose', 'n10', 'nc', 'dacPct'];
PAGES.xDist = function () {
  var P = period(); if (!ready(P)) return subBar('xDist') + loading(P);
  var ds = homeDists().sort(function (a, b) { return (distSa(a) || '').localeCompare(distSa(b) || '') || distName(a).localeCompare(distName(b)); });
  var cur = S.ui.xdC; if (ds.indexOf(cur) < 0) cur = '';
  var h = subBar('xDist') + periodBar(P) + errNote();
  var opts = '<option value="">Choose a distributor…</option>' + SAS.map(function (sa) { return '<optgroup label="' + esc(cap(sa)) + '">' + ds.filter(function (k) { return distSa(k) === sa; }).map(function (k) { return '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + esc(tc(distName(k))) + ' · ' + esc(k) + '</option>'; }).join('') + '</optgroup>'; }).join('');
  h += '<div class="x-pick"><select id="xdPick" aria-label="Distributor">' + opts + '</select>' + (cur ? '<button class="btn sm" type="button" data-dist="' + esc(cur) + '">Open full profile</button>' : '') + '</div>';
  if (cur) {
    var sa = distSa(cur), list = DM.map(function (k) { var m = M(k); if (!m) return null; var f = figs(m, 'dist', cur, P), fs = figs(m, 'sa', HOME + '|' + sa, P); return { k: k, m: m, name: sh(m), f: f, saG: fs.g }; }).filter(function (r) { return r && (r.f.cy != null || r.f.ly != null); });
    h += '<div class="x-cards">' + list.slice(0, 4).map(function (r) { return card(r.m, r.f, P, false); }).join('') + '</div>';
    var cols = [{ k: 'name', l: 'Parameter' }, { k: 'cy', l: 'Actual', num: true, n: 1, get: function (r) { return r.f.cy; }, fmt: function (r, x) { return fv(r.m, x) + (unit(r.m) ? ' <span class="muted small">' + unit(r.m) + '</span>' : ''); } },
      { k: 'ly', l: P.partial ? 'LY same days' : 'Last year', num: true, n: 1, get: function (r) { return r.f.ly; }, fmt: function (r, x) { return fv(r.m, x); } },
      { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.f.g; }, fmt: function (r, x) { return gtxt(r.m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }];
    if (P.partial) cols.push({ k: 'lyFull', l: 'LY ' + P.fullLab, num: true, n: 1, get: function (r) { return r.f.lyFull; }, fmt: function (r, x) { return fv(r.m, x); } }, { k: 'need', l: 'Still to match', num: true, n: 1, get: function (r) { return r.f.need; }, fmt: function (r, x) { return x == null ? '—' : x <= 0 ? '<span class="x-chip up">matched</span>' : fv(r.m, x); } });
    cols.push({ k: 'saG', l: cap(sa) + ' SA growth', num: true, n: 1, get: function (r) { return r.saG; }, fmt: function (r, x) { return gtxt(r.m, x); } });
    h += H.panel(esc(tc(distName(cur))) + ' · ' + esc(cur) + ' · ' + esc(cap(sa)) + ' sales area', A.tableBlock('xdOne', { search: false, title: distName(cur) + ' ' + P.label, file: 'Distributor_' + cur + '_' + P.F + '_' + P.T, cols: cols, rows: list }), P.label, null, true);
    var mk = S.ui.xdM && M(S.ui.xdM) ? S.ui.xdM : 'tot', m = M(mk);
    h += H.panel(esc(sh(m)) + ' — ' + esc(tc(distName(cur))), '<div class="x-mchips" data-xmgrp="xdM">' + ['tot', 'dom', 'nd', 'ref', 'ekyc', 'mi', 'n10'].map(function (k) { return '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === mk) + '">' + esc(sh(M(k))) + '</button>'; }).join('') + '</div>' + distMonths(m, cur, P), 'Month by month, this FY against last FY');
  }
  // every distributor, key parameters side by side
  var keyM = ['tot', 'dom', 'ekyc', 'mi', 'arb', 'n10', 'nc', 'dbc'];
  var saF = S.ui.xdlSa || '';
  var rows = ds.filter(function (k) { return !saF || distSa(k) === saF; }).map(function (k) { var o = { code: k, name: distName(k), sa: distSa(k) }; keyM.forEach(function (q) { var f = figs(M(q), 'dist', k, P); o[q] = f.cy; o[q + 'g'] = f.g; o[q + 'l'] = f.lyFull; }); return o; });
  var cols2 = [{ k: 'name', l: 'Distributor', fmt: function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a> <span class="muted small">' + esc(r.code) + '</span>'; } }, { k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa); } }];
  var groups = [['', 2]];
  keyM.forEach(function (q) { var m = M(q); groups.push([sh(m) + (unit(m) ? ' (' + unit(m) + ')' : ''), P.partial ? 3 : 2]); cols2.push({ k: q, l: 'Actual', num: true, n: m.dec, get: function (r) { return r[q]; }, fmt: function (r, x) { return fv(m, x); } }, { k: q + 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r[q + 'g']; }, fmt: function (r, x) { return gtxt(m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }); if (P.partial) cols2.push({ k: q + 'l', l: 'LY ' + P.fullLab, num: true, n: m.dec, get: function (r) { return r[q + 'l']; }, fmt: function (r, x) { return fv(m, x); } }); });
  h += H.panel('All distributors — key parameters', '<div class="toolbar">' + H.seg('xdlSa', [['', 'All sales areas']].concat(SAS.map(function (s) { return [s, cap(s)]; })), saF) + '</div>' + A.tableBlock('xdAll', { title: 'Distributors ' + P.label, file: 'LLRO_distributors_' + P.F + '_' + P.T, cols: cols2, groups: groups, rows: rows, sort: { k: 'tot', dir: 'desc' }, stick: true }), P.label, null, true);
  return h;
};
function distMonths(m, code, P) {
  var fy0 = fyS(P.T), cats = [], cy = [], ly = [], mo = fy0.slice(0, 7);
  for (var i = 0; i < 12; i++) { var a = mo + '-01'; if (a > P.E) break; var b = mEnd(a); if (b > P.E) b = P.E; cats.push(MON[+mo.slice(5, 7) - 1]); cy.push(sum(m, 'dist', code, a, b)); ly.push(sum(m, 'dist', code, lyOf(a), lyOf(mEnd(a)))); var y = +mo.slice(0, 4), n = +mo.slice(5, 7) + 1; if (n > 12) { y++; n = 1; } mo = y + '-' + p2(n); }
  if (!HI.need(HI.monthsOf(fy0, P.E).concat(HI.monthsOf(lyOf(fy0), lyOf(fyE(fy0)))), S.page)) return '<p class="x-empty">Reading the history…</p>';
  return pairCols(cats, cy, ly, null, m, { title: 'Month by month' });
}

/* ---------------- Overview ---------------- */
var OV = [['Sales', ['tot', 'dom', 'dom14c', 'dom5c', 'nvDom', 'nd', 'k19', 'ftl5', 'ftr5', 'blk']], ['HP Navya', ['n10', 'n10n', 'nvNd']], ['Customers & safety', ['ekyc', 'mi', 'hose']], ['ARB (₹ lakh)', ['arb', 'arbP']], ['Deliveries', ['ref', 'dacPct']], ['New connections & DBC', ['nc', 'dbc']]];
PAGES.overview = function () {
  var P = period(); if (!ready(P)) return subBar('overview') + loading(P);
  var h = subBar('overview') + periodBar(P) + errNote() + (A.checksStrip ? A.checksStrip() : '');
  var top = ['tot', 'dom', 'nd', 'n10', 'ekyc', 'mi'];
  h += '<div class="x-cards">' + top.map(function (k) { return card(M(k), figs(M(k), 'ro', HOME, P), P, false).replace('data-xm=', 'data-go="' + goOf(k) + '" data-xmk='); }).join('') + card(M('arb'), figs(M('arb'), 'ro', HOME, P), P, false).replace('data-xm=', 'data-go="xArb" data-xmk=') + '</div>';
  // scorecard: every parameter, one line each
  var rows = []; OV.forEach(function (g) { g[1].forEach(function (k) { var m = M(k); if (m) rows.push({ grp: g[0], k: k, m: m, name: sh(m), f: figs(m, 'ro', HOME, P) }); }); });
  var cols = [{ k: 'grp', l: 'Area', get: function (r) { return r.grp; } }, { k: 'name', l: 'Parameter', fmt: function (r) { return '<a href="#" data-go="' + goOf(r.k) + '">' + esc(r.name) + '</a>' + (unit(r.m) ? ' <span class="muted small">' + esc(unit(r.m)) + '</span>' : '') + asOf(r.m, P); } },
    { k: 'cy', l: 'Actual', num: true, n: 1, get: function (r) { return r.f.cy; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'ly', l: P.partial ? 'Same days' : 'Same period', num: true, n: 1, get: function (r) { return r.f.ly; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.f.g; }, fmt: function (r, x) { return gtxt(r.m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }];
  var groups = [['', 2], ['This period', 1], ['Last year', P.partial ? 4 : 2]];
  if (P.partial) cols.push({ k: 'lyFull', l: cap(P.fullLab), num: true, n: 1, get: function (r) { return r.f.lyFull; }, fmt: function (r, x) { return fv(r.m, x); } }, { k: 'need', l: 'Still to match', num: true, n: 1, get: function (r) { return r.f.need; }, fmt: function (r, x) { return x == null ? '—' : x <= 0 ? '<span class="x-chip up">matched</span>' : fv(r.m, x); } });
  cols.push({ k: 't', l: P.partial ? 'Pro-rata' : 'Target', num: true, n: 1, get: function (r) { return r.f.t; }, fmt: function (r, x) { return fv(r.m, x); } }, { k: 'ach', l: 'Ach.', num: true, n: 0, get: function (r) { return r.f.ach; }, fmt: function (r, x) { return achTxt(x); } });
  if (P.partial) cols.push({ k: 'tFull', l: 'Month target', num: true, n: 1, get: function (r) { return r.f.tFull; }, fmt: function (r, x) { return fv(r.m, x); } });
  groups.push(['Target', P.partial ? 3 : 2]);
  h += H.panel('Lucknow RO — every parameter', A.tableBlock('xoSc', { search: false, title: 'Lucknow RO scorecard ' + P.label, file: 'LLRO_scorecard_' + P.F + '_' + P.T, cols: cols, groups: groups, rows: rows }), esc(P.label), null, true);
  // sales areas: growth on each parameter
  var hk = ['tot', 'dom', 'nd', 'k5nd', 'n10', 'ekyc', 'mi', 'arb', 'ref'];
  var srows = SAS.map(function (sa) { var o = { sa: sa }; hk.forEach(function (k) { var f = figs(M(k), 'sa', HOME + '|' + sa, P); o[k] = f.cy; o[k + 'g'] = f.g; }); return o; });
  var ro = { sa: 'RO' }; hk.forEach(function (k) { var f = figs(M(k), 'ro', HOME, P); ro[k] = f.cy; ro[k + 'g'] = f.g; });
  var hc = [{ k: 'sa', l: 'Sales area', get: function (r) { return r.sa === 'RO' ? 'Lucknow RO' : cap(r.sa); } }];
  hk.forEach(function (k) { var m = M(k); hc.push({ k: k + 'g', l: sh(m), num: true, n: 1, tip: m.l, get: function (r) { return r[k + 'g']; }, fmt: function (r, x) { return '<span title="' + esc(fv(m, r[k]).replace(/<[^>]+>/g, '') + ' ' + unit(m)) + '">' + gtxt(m, x) + '</span><br><span class="muted small">' + fv(m, r[k]) + '</span>'; }, cls: function (r, x) { return 'h ' + (x == null ? '' : x > 0 ? 'x-up' : 'x-dn'); } }); });
  h += H.panel('Sales areas — growth on each parameter', '<div class="x-heat">' + A.tableBlock('xoSa', { search: false, export: true, title: 'Sales areas growth ' + P.label, file: 'LLRO_SA_growth_' + P.F + '_' + P.T, cols: hc, rows: srows, foot: hc.map(function (c, i) { return i === 0 ? '<b>Lucknow RO</b>' : c.fmt(ro, c.get(ro)); }) }) + '</div>', 'Growth against last year · the figure below is this period', null, true);
  h += '<div class="x-g2">' + H.panel('Total LPG — sales areas', saChart(M('tot'), P), 'MT') + H.panel('Total LPG — ' + (P.days > 70 ? 'month by month' : 'running total'), runChart(M('tot'), P), esc(P.label)) + '</div>';
  h += insights(P);
  h += cmpMini(['ekyc'], P);
  return h;
};
/* plain-language reading of the period: what moved, where, and who */
function insights(P, ks) {
  var out = [];
  (ks || ['dom', 'nd', 'k5nd', 'ekyc', 'mi']).forEach(function (k) {
    var m = M(k), f = figs(m, 'ro', HOME, P); if (f.cy == null || f.ly == null || f.g == null) return;
    var sas = SAS.map(function (sa) { var x = figs(m, 'sa', HOME + '|' + sa, P); return { sa: sa, d: (x.cy || 0) - (x.ly || 0), g: x.g }; }).sort(function (a, b) { return a.d - b.d; });
    var worst = sas[0], best = sas[sas.length - 1], u = unit(m) ? ' ' + unit(m) : '';
    var s = '<b>' + esc(sh(m)) + '</b> ' + (f.g >= 0 ? 'up ' : 'down ') + gtxt(m, Math.abs(f.g)).replace(/^[+−]/, '') + ' (' + fv(m, f.cy) + ' against ' + fv(m, f.ly) + u + ').';
    if (f.g < 0 && worst.d < 0) s += ' Biggest fall: ' + cap(worst.sa) + ' (' + fv(m, worst.d) + u + ', ' + gtxt(m, worst.g) + ').';
    if (best.d > 0) s += ' Best: ' + cap(best.sa) + ' (+' + fv(m, best.d) + u + ').';
    if (P.partial && f.perDay != null && f.need > 0) s += ' To reach last year’s ' + P.fullLab + ': ' + fv(m, f.perDay, f.perDay < 10 ? m.dec : 0) + u + (capP(m, P).left === 1 ? ' on the last day.' : ' a day for the ' + capP(m, P).left + ' days left.');
    out.push({ s: s, bad: f.g < 0 });
  });
  // distributors with the largest domestic fall
  var m = M('dom'), rows = distRows(m, P).filter(function (r) { return r.f.cy != null && r.f.ly; }).map(function (r) { r.d = r.f.cy - r.f.ly; return r; }).sort(function (a, b) { return a.d - b.d; });
  if (rows.length) out.push({ s: '<b>Domestic — largest falls:</b> ' + rows.slice(0, 5).map(function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a> (' + fv(m, r.d) + ' MT)'; }).join(', ') + '.', bad: true });
  if (!out.length) return '';
  return H.panel('What the numbers say', '<ul class="x-ins">' + out.map(function (o) { return '<li class="' + (o.bad ? 'b' : 'g') + '">' + o.s + '</li>'; }).join('') + '</ul>', esc(P.label));
}
function goOf(k) { var m = M(k); if (!m) return 'overview'; if (/^(n10|n10n|n10d|k10)$/.test(k)) return 'xNavya'; if (k === 'nvNd') return 'xNvNd'; if (k === 'nvDom') return 'xNvDom'; if (k === 'dom') return 'xDom'; if (k === 'nd') return 'xNd'; if (k === 'k19') return 'x19'; if (k === 'k5nd' || k === 'ftr5') return 'xFtr'; if (k === 'ftl5') return 'xFtl'; if (k === 'dom5c') return 'x5d'; if (k === 'dom14c') return 'xDom'; if (k === 'ekyc') return 'xEkyc'; if (/^arb/.test(k)) return 'xArb'; if (/^(mi|hose|insp)$/.test(k)) return 'xMi'; if (m.src === 'sf') return 'sales'; if (/^(ref|dacPct|bk|dc|otp|pay)$/.test(k)) return 'dac'; return 'cmp'; }
function arbCard() {
  var F = S.V && S.V.roF; if (!F || F.arbFy == null) return '';
  var ly = F.arbFyLy, g = ly ? (F.arbFy - ly) / ly * 100 : null;
  return '<div class="x-card" data-go="arb" style="cursor:pointer"><div class="l">ARB ORC <span>₹ lakh · FY to date</span></div><div class="v">' + fmt(F.arbFy / 1e5, 2) + '</div><div class="c">' + (g != null ? chip({ u: '' }, g) + ' vs ' + fmt(ly / 1e5, 2) + ' last year' : 'From the ARB portal + plant hose') + '</div><div class="s"><span>This month ₹' + (F.arbM != null ? fmt(F.arbM / 1e5, 2) : '—') + ' lakh</span><span>' + (F.arbFyOrders != null ? fmt(F.arbFyOrders, 0) + ' orders' : '') + '</span></div></div>';
}

/* ================= product deep dives (20 Dec 2026, Tufiel: "separate tabs for each parameter, as detailed as before, every
   analysis downloadable") — Domestic, ND packed, 19 kg ND, 5 kg FTL, 5 kg FTR, HP Navya ND, HP Navya domestic.
   Sales from the history by SAP item code (MT and cylinders); stock from the day's distributor stock report; targets from the
   month targets (RO / SA) and the indent sheet's distributor targets (14.2 kg, 19 kg + Flame Plus). ================= */
function famItems(test) { var I = (HI.state.idx && HI.state.idx.items) || (window.Parse && Parse.ITEMS) || {}, out = []; for (var c in I) if (test(I[c])) out.push([c, I[c][3] || null, I[c][2]]); return out; }
var PRODS = {
  dom: { l: 'Domestic 14.2 kg', short: 'Domestic 14.2 kg', items: function () { return [['0949036', 14.2, '14.2 kg domestic refill'], ['R0949036', 14.2, '14.2 kg defective return']]; }, kpi: 'dom', kpiNote: 'The month target is for all domestic (14.2 kg + 5 kg); 5 kg domestic is under its own tab.', main: 'MT', stock: '142', tg: [0], tgL: '14.2 kg', tgItems: ['0949036', 'R0949036'] },
  dom5: { l: '5 kg domestic', short: '5 kg domestic', items: function () { return [['0949109', 5, '5 kg domestic refill'], ['R0949109', 5, '5 kg domestic defective return']]; }, main: 'cyl', stock: '5' },
  nd: { l: 'Non-domestic packed sales', short: 'ND packed', items: function () { return famItems(function (it) { return /^(5nd|19|47|425|35|2|10)$/.test(it[0]); }); }, kpi: 'nd', main: 'MT' },
  k19: { l: '19 kg non-domestic', short: '19 kg ND', items: function () { return famItems(function (it) { return it[0] === '19'; }); }, kpi: 'k19', main: 'cyl', stock: '19', tg: [1, 2], tgL: '19 kg + Flame Plus' },
  ftl5: { l: '5 kg FTL (new connections sold)', short: '5 kg FTL', items: function () { return [['FTL5KG', 5, '5 kg FTL']]; }, main: 'cyl', stock: '5' },
  ftr5: { l: '5 kg FTR (ND refill, blue)', short: '5 kg FTR', items: function () { return [['0948149', 5, '5 kg ND refill (blue)'], ['R0948149', 5, '5 kg ND defective return']]; }, main: 'cyl', stock: '5' },
  nvNd: { l: 'HP Navya — non-domestic sales', short: 'Navya ND', items: function () { return [['3223210', 10, '10 kg Navya composite refill'], ['10KGNAVYAFTLCOMP', 10, '10 kg composite FTL (new connection)']]; }, main: 'cyl', stock: '10', prev: true },
  nvDom: { l: 'HP Navya — domestic sales', short: 'Navya domestic', items: function () { return [['5141210', 10, '10 kg composite domestic refill'], ['0949210', 10, '10 kg FTL composite domestic']]; }, main: 'cyl', stock: '10', prev: true }
};
var PM = {};
function pm(pid, u, codes) {   // a metric for a product (or one item of it) in MT or cylinders
  var P0 = PRODS[pid], it = P0.items().filter(function (x) { return !codes || codes.indexOf(x[0]) >= 0; }), key = pid + '|' + u + '|' + (codes || []).join(',');
  if (PM[key] && PM[key].n === it.length) return PM[key];
  var m = { k: 'p_' + pid + '_' + u + (codes ? '_' + codes.join('_') : ''), l: P0.l + (u === 'cyl' ? ' (cylinders)' : ' (MT)'), s: P0.short, u: u, dec: u === 'cyl' ? 0 : (P0.main === 'cyl' ? 2 : 1), src: 'sf', n: it.length,
    kpi: !codes && u === 'MT' ? P0.kpi : undefined,
    f: function (o) { var t = 0, any = false; it.forEach(function (x) { var v = o['i:' + x[0]]; if (v != null) { any = true; t += u === 'cyl' ? (x[1] ? v * 1000 / x[1] : 0) : v; } }); return any ? t : null; } };
  PM[key] = m; return m;
}
/* stock with distributors, from the day's stock report (V = the day model) */
var STK = {
  '142': { l: '14.2 kg', F: 'st14_2F', E: 'st14_2E', T: 'stT142', ph: 'ph142', rc: 'rc142', sh: 'sh142' },
  '5': { l: '5 kg', F: 'st5F', E: 'st5E', T: 'stT5', fl: 'af5', ph: 'ph5', ex: 'ex5', rc: 'rc5', sh: 'sh5', snr: 'snr5' },
  '19': { l: '19 kg', F: 'st19F', E: 'st19E', T: 'stT19', fl: 'af19', ph: 'ph19', ex: 'ex19', rc: 'rc19', sh: 'sh19', snr: 'snr19' },
  '10': { l: '10 kg (HP Navya)', F: 'st10F', E: 'st10E' },
  '47': { l: '47.5 kg', F: 'st47_5F', E: 'st47_5E', snr: 'snr475' }
};
function stk(sk, F) { var d = STK[sk], o = {}; if (!F || !d) return null; ['F', 'E', 'T', 'fl', 'ph', 'ex', 'rc', 'sh', 'snr'].forEach(function (k) { o[k] = d[k] && F[d[k]] != null ? +F[d[k]] : null; }); o.T = o.F != null || o.E != null ? (o.F || 0) + (o.E || 0) : null; return o; }   // the report's 5 kg "total" is not filled + empty, so the total is always worked out
function distF(code) { var V = S.V; if (!V) return null; if (!V._x10dix) { V._x10dix = {}; V.dists.forEach(function (r) { V._x10dix[String(r.code).replace(/^0+/, '')] = r; }); } var r = V._x10dix[code]; return r ? r.F : null; }
function saF(sa) { return S.V && S.V.saF ? S.V.saF[sa] : null; }
/* average cylinders a day over the 30 days to the data date (for days of stock cover) */
function saleM(sk) {   // every sale of that cylinder size (the stock is the size's stock, domestic and ND together)
  if (sk === '142') return pm('dom', 'cyl', ['0949036', 'R0949036']);
  if (sk === '19') return pm('k19', 'cyl');
  var codes = sk === '5' ? [['FTL5KG', 5], ['0948149', 5], ['R0948149', 5], ['0949109', 5], ['R0949109', 5]] : sk === '10' ? [['3223210', 10], ['10KGNAVYAFTLCOMP', 10], ['5141210', 10], ['0949210', 10], ['FTLCOMP10KG', 10]] : [['3223042', 47.5], ['0948042', 47.5], ['R0948042', 47.5], ['R3223042', 47.5]];
  return { k: 'sale' + sk, u: 'cyl', dec: 0, src: 'sf', f: function (o) { var t = 0, any = false; codes.forEach(function (x) { var v = o['i:' + x[0]]; if (v != null) { any = true; t += v * 1000 / x[1]; } }); return any ? t : null; } };
}
function perDay30(m, lvl, key) { var E = endDay(), a; E = srcLast(m.src, add(E, -9), E) || E; a = add(E, -29); var x = sum(m, lvl, key, a, E); return x == null ? null : x / 30; }
/* the indent sheet's month target for a distributor (cylinders), pro-rata for the period when it lies in one month */
function distTarget(pid, code, P) {
  var P0 = PRODS[pid]; if (!P0.tg || P.F.slice(0, 7) !== P.T.slice(0, 7)) return null;
  var dtg = HI.state.idx && HI.state.idx.dtg, row = dtg && dtg[P.F.slice(0, 7)] && dtg[P.F.slice(0, 7)][code]; if (!row) return null;
  var t = 0, any = false; P0.tg.forEach(function (i) { if (row[i] != null) { t += +row[i]; any = true; } }); if (!any) return null;
  var dim = +mEnd(P.F).slice(8, 10); return { month: t, pro: t * P.days / dim };
}
function bandOf(cy, ly) { if (!ly && !cy) return null; if (!ly) return 'new'; if (!cy) return 'stopped'; var g = (cy - ly) / ly * 100; return g <= -20 ? 'b1' : g <= -5 ? 'b2' : g < 5 ? 'b3' : g < 20 ? 'b4' : 'b5'; }
var BANDS = [['stopped', 'Stopped', 'var(--bad)'], ['b1', '−20% or worse', '#d9534f'], ['b2', '−20% to −5%', '#efa18c'], ['b3', '−5% to +5%', '#cfc6ba'], ['b4', '+5% to +20%', '#8fc7a4'], ['b5', '+20% or better', 'var(--good)'], ['new', 'New this year', 'var(--cy)']];

function deep(pid) {
  var P0 = PRODS[pid], P = period(); if (P0.prev) P = prevMonthMode(P);
  var mks = P.mks.concat(HI.monthsOf(add(P.E, -29), P.E)).concat(HI.monthsOf(fyS(P.T), P.E)).concat(HI.monthsOf(lyOf(fyS(P.T)), lyOf(fyE(P.T))));
  if (!HI.need(mks, S.page)) return loading(P);
  var mC = pm(pid, 'cyl'), mT = pm(pid, 'MT'), main = P0.main === 'MT' ? mT : mC, other = main === mT ? mC : mT; P = capP(mT, P);
  var h = periodBar(P) + errNote() + srcGap(mT, P) + dlBar(pid);
  var fC = figs(mC, 'ro', HOME, P), fT = figs(mT, 'ro', HOME, P), tot = figs(HI.HK.tot, 'ro', HOME, P);
  var dists = homeDists(), act = function (a, b) { return dists.filter(function (k) { var x = sum(mC, 'dist', k, a, b); return x && x > 0.5; }).length; };
  var aCy = act(P.F, P.T), aLy = act(P.lyF, P.lyT), avg = fC.cy != null ? fC.cy / P.days : null;
  var cards = card(main, main === mT ? fT : fC, P, true) + card(other, other === mT ? fT : fC, P, false);
  cards += '<div class="x-card"><div class="l">Distributors selling <span>' + esc(P.label) + '</span></div><div class="v">' + aCy + '<small>of ' + dists.length + '</small></div><div class="c">' + (aLy ? chip({ u: 'nos' }, growth({ u: 'nos' }, aCy, aLy)) + ' vs ' + aLy + ' ' + P.vs : '<span class="x-chip nt">—</span> ' + P.vs) + '</div></div>';
  cards += '<div class="x-card"><div class="l">Average a day <span>cyl</span></div><div class="v">' + fv(mC, avg, 0) + '</div><div class="c">' + (fC.ly != null ? 'vs ' + fv(mC, fC.ly / P.days, 0) + ' a day ' + P.vs : '') + '</div><div class="s">' + (fC.perDay != null && fC.need > 0 ? '<span>Needed: ' + fv(mC, fC.perDay, 0) + (P.left === 1 ? ' on the last day to match ' : ' a day for the ' + P.left + ' days left to match ') + P.vs + '</span>' : '') + '</div></div>';
  if (fT.cy != null && tot.cy) cards += '<div class="x-card"><div class="l">Share of Lucknow RO total LPG</div><div class="v">' + fmt(fT.cy / tot.cy * 100, 2) + '<small>%</small></div><div class="c">' + (fT.ly != null && tot.ly ? fmt(fT.ly / tot.ly * 100, 2) + '% ' + P.vs : '') + '</div></div>';
  var sk = P0.stock, sR = sk ? stk(sk, S.V && S.V.roF) : null;
  if (sR && sR.F != null) { var pdC = perDay30(saleM(sk), 'ro', HOME); cards += '<div class="x-card" data-go="xStock" style="cursor:pointer"><div class="l">' + esc(STK[sk].l) + ' stock with distributors <span>cyl · ' + esc(S.current ? ds(S.current) : '') + '</span></div><div class="v">' + fmt(sR.F, 0) + '<small>filled</small></div><div class="c">' + fmt(sR.E || 0, 0) + ' empty' + (sR.T != null ? ' · ' + fmt(sR.T, 0) + ' total' : '') + '</div><div class="s"><span>' + (pdC ? 'Cover ' + fmt(sR.F / pdC, 1) + ' days at the last 30 days’ sale of all ' + esc(STK[sk].l) + ' cylinders' : '') + '</span></div></div>'; }
  h += '<div class="x-cards">' + cards + '</div>';
  // 1. items
  var items = P0.items().map(function (x) { var mi = pm(pid, 'cyl', [x[0]]), mm = pm(pid, 'MT', [x[0]]), c = figs(mi, 'ro', HOME, P), t = figs(mm, 'ro', HOME, P); return { code: x[0], name: x[2], kg: x[1], c: c, t: t }; }).filter(function (r) { return r.c.cy || r.c.ly || r.c.lyFull; });
  h += H.panel('SAP items', A.tableBlock('xp' + pid + 'It', { search: false, title: P0.l + ' — items ' + P.label, file: 'LLRO_' + pid + '_items_' + P.F + '_' + P.T, cols: [
    { k: 'code', l: 'SAP item' }, { k: 'name', l: 'Item' },
    { k: 'cyl', l: 'Cylinders', num: true, n: 0, get: function (r) { return r.c.cy; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'mt', l: 'MT', num: true, n: 2, get: function (r) { return r.t.cy; }, fmt: function (r, x) { return fv(mT, x, 2); } },
    { k: 'ly', l: P.cmpName + ' cyl', num: true, n: 0, get: function (r) { return r.c.ly; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.c.g; }, fmt: function (r, x) { return gtxt(mC, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } },
    { k: 'lyF', l: P.cmpName + ' ' + P.fullLab, num: true, n: 0, get: function (r) { return r.c.lyFull; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'sh', l: 'Share', num: true, n: 1, get: function (r) { return fC.cy ? (r.c.cy || 0) / fC.cy * 100 : null; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } }], rows: items }), 'Cylinders = MT ÷ cylinder size · returns are negative', null, true);
  // 2. sales areas
  var saRowsX = SAS.map(function (sa) {
    var key = HOME + '|' + sa, c = figs(mC, 'sa', key, P), t = figs(mT, 'sa', key, P), s = sk ? stk(sk, saF(sa)) : null, pdC = s && s.F != null ? perDay30(saleM(sk), 'sa', key) : null;
    var n = dists.filter(function (k) { return distSa(k) === sa; }), sel = n.filter(function (k) { var x = sum(mC, 'dist', k, P.F, P.T); return x && x > 0.5; }).length;
    return { sa: sa, c: c, t: t, s: s, cover: s && pdC ? s.F / pdC : null, nD: n.length, nS: sel };
  });
  var roDelta = (fC.cy || 0) - (fC.ly || 0);
  h += '<div class="x-g2">' + H.panel(esc(P0.short) + ' by sales area', pairBars(SAS.map(function (sa, i) { var r = saRowsX[i]; return { label: cap(sa), cy: main === mT ? r.t.cy : r.c.cy, ly: main === mT ? r.t.ly : r.c.ly, t: main === mT ? r.t.t : null, g: main === mT ? r.t.g : r.c.g }; }).sort(function (a, b) { return (b.cy || 0) - (a.cy || 0); }), main), esc(unit(main) || 'cyl') + ' · this period against ' + P.vs) +
    H.panel(esc(P0.short) + (P.days > 70 ? ' — month by month' : ' — running total'), P.cmpName === 'Last month' && P.days <= 70 ? runChartPrev(main, P) : runChart(main, P), esc(P.label)) + '</div>';
  var saCols = [{ k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa); } },
    { k: 'cyl', l: 'Cylinders', num: true, n: 0, get: function (r) { return r.c.cy; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'mt', l: 'MT', num: true, n: 2, get: function (r) { return r.t.cy; }, fmt: function (r, x) { return fv(mT, x); } },
    { k: 'ly', l: P.cmpName + ' cyl', num: true, n: 0, get: function (r) { return r.c.ly; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.c.g; }, fmt: function (r, x) { return gtxt(mC, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } },
    { k: 'lyF', l: P.cmpName + ' ' + P.fullLab, num: true, n: 0, get: function (r) { return r.c.lyFull; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'need', l: 'Still to match', num: true, n: 0, get: function (r) { return r.c.need; }, fmt: function (r, x) { return x == null ? '—' : x <= 0 ? '<span class="x-chip up">matched</span>' : fv(mC, x); } },
    { k: 'sh', l: 'Share of RO', num: true, n: 1, get: function (r) { return fC.cy ? (r.c.cy || 0) / fC.cy * 100 : null; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } },
    { k: 'con', l: 'Share of RO change', num: true, n: 0, tip: 'This sales area’s gain or loss as a part of the RO’s', get: function (r) { return roDelta ? ((r.c.cy || 0) - (r.c.ly || 0)) / Math.abs(roDelta) * 100 : null; }, fmt: function (r, x) { return x == null ? '—' : (x > 0 ? '+' : '') + fmt(x, 0) + '%'; } },
    { k: 'nS', l: 'Selling / distributors', num: true, n: 0, get: function (r) { return r.nS; }, fmt: function (r) { return r.nS + ' / ' + r.nD; } },
    { k: 'avgD', l: 'Per selling distributor', num: true, n: 0, get: function (r) { return r.nS ? (r.c.cy || 0) / r.nS : null; }, fmt: function (r, x) { return fv(mC, x); } }];
  if (P0.kpi) saCols.push({ k: 't', l: 'Target MT (pro-rata)', num: true, n: 1, get: function (r) { return r.t.t; }, fmt: function (r, x) { return fv(mT, x); } }, { k: 'ach', l: 'Ach.', num: true, n: 0, get: function (r) { return r.t.ach; }, fmt: function (r, x) { return achTxt(x); } });
  if (sk && sR && sR.F != null) saCols.push({ k: 'sF', l: 'Stock filled', num: true, n: 0, get: function (r) { return r.s && r.s.F; } }, { k: 'sE', l: 'Stock empty', num: true, n: 0, get: function (r) { return r.s && r.s.E; } }, { k: 'cov', l: 'Cover (days)', num: true, n: 1, get: function (r) { return r.cover; } });
  var roRow = { sa: 'RO', c: fC, t: fT, s: sR, nD: dists.length, nS: aCy, cover: sR && sR.F != null ? (function () { var x = perDay30(saleM(sk), 'ro', HOME); return x ? sR.F / x : null; })() : null };
  h += H.panel(esc(P0.short) + ' — sales areas in detail', A.tableBlock('xp' + pid + 'Sa', { search: false, title: P0.l + ' by sales area ' + P.label, file: 'LLRO_' + pid + '_SA_' + P.F + '_' + P.T, cols: saCols, rows: saRowsX, sort: { k: 'cyl', dir: 'desc' }, foot: saCols.map(function (c, i) { if (!i) return '<b>Lucknow RO</b>'; var x = c.get(roRow); return c.fmt ? c.fmt(roRow, x) : x == null ? '' : fmt(x, c.n || 0); }) }), null, null, true);
  // 3. distributors
  var saSel = S.ui['xp' + pid + 'DSa'] || '';
  var rows = dists.map(function (k) {
    var sa = distSa(k), c = figs(mC, 'dist', k, P), t = figs(mT, 'dist', k, P); if (c.cy == null && c.ly == null && c.lyFull == null) return null;
    var s = sk ? stk(sk, distF(k)) : null, pdC = s && s.F != null ? perDay30(saleM(sk), 'dist', k) : null, tg = distTarget(pid, k, P), tgC = P0.tgItems ? figs(pm(pid, 'cyl', P0.tgItems), 'dist', k, P).cy : c.cy;
    return { code: k, name: distName(k), sa: sa, c: c, t: t, s: s, cover: s && pdC ? s.F / pdC : null, avg: c.cy != null ? c.cy / P.days : null, tg: tg, tgAch: tg && tg.pro ? (tgC || 0) / tg.pro * 100 : null, band: bandOf(c.cy, c.ly) };
  }).filter(Boolean);
  var rk = {}; SAS.forEach(function (sa) { rows.filter(function (r) { return r.sa === sa; }).sort(function (a, b) { return (b.c.cy || 0) - (a.c.cy || 0); }).forEach(function (r, i) { rk[r.code] = i + 1; }); });
  var saTot = {}; saRowsX.forEach(function (r) { saTot[r.sa] = r.c.cy; });
  var dCols = [{ k: 'name', l: 'Distributor', fmt: function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a>'; } }, { k: 'code', l: 'SAP code' }, { k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa || ''); } },
    { k: 'cyl', l: 'Cylinders', num: true, n: 0, get: function (r) { return r.c.cy; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'mt', l: 'MT', num: true, n: 2, get: function (r) { return r.t.cy; }, fmt: function (r, x) { return fv(mT, x, 2); } },
    { k: 'ly', l: P.cmpName + ' cyl', num: true, n: 0, get: function (r) { return r.c.ly; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.c.g; }, fmt: function (r, x) { return gtxt(mC, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } },
    { k: 'd', l: 'Change cyl', num: true, n: 0, get: function (r) { return (r.c.cy || 0) - (r.c.ly || 0); }, fmt: function (r, x) { return (x > 0 ? '+' : '') + fmt(x, 0); }, cls: function (r, x) { return x > 0 ? 'x-up' : x < 0 ? 'x-dn' : ''; } },
    { k: 'lyF', l: P.cmpName + ' ' + P.fullLab, num: true, n: 0, get: function (r) { return r.c.lyFull; }, fmt: function (r, x) { return fv(mC, x); } },
    { k: 'need', l: 'Still to match', num: true, n: 0, get: function (r) { return r.c.need; }, fmt: function (r, x) { return x == null ? '—' : x <= 0 ? '<span class="x-chip up">matched</span>' : fv(mC, x); } },
    { k: 'avg', l: 'Per day', num: true, n: 1, get: function (r) { return r.avg; } },
    { k: 'shSa', l: 'Share of SA', num: true, n: 1, get: function (r) { return saTot[r.sa] ? (r.c.cy || 0) / saTot[r.sa] * 100 : null; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } },
    { k: 'rk', l: 'Rank in SA', num: true, n: 0, get: function (r) { return rk[r.code]; } }];
  if (P0.tg) dCols.push({ k: 'tgM', l: P0.tgL + ' month target', num: true, n: 0, get: function (r) { return r.tg && r.tg.month; } }, { k: 'tgP', l: 'Target to date', num: true, n: 0, get: function (r) { return r.tg && r.tg.pro; } }, { k: 'tgA', l: 'Ach.', num: true, n: 0, get: function (r) { return r.tgAch; }, fmt: function (r, x) { return achTxt(x); } });
  if (sk && sR && sR.F != null) dCols.push({ k: 'sF', l: STK[sk].l + ' filled', num: true, n: 0, get: function (r) { return r.s && r.s.F; } }, { k: 'sE', l: 'Empty', num: true, n: 0, get: function (r) { return r.s && r.s.E; } }, { k: 'cov', l: 'Cover days', num: true, n: 1, get: function (r) { return r.cover; }, cls: function (r, x) { return x == null ? '' : x < 2 ? 'x-dn' : ''; } });
  var shown = rows.filter(function (r) { return !saSel || r.sa === saSel; });
  h += H.panel(esc(P0.short) + ' — every distributor', '<div class="toolbar">' + H.seg('xp' + pid + 'DSa', [['', 'All sales areas']].concat(SAS.map(function (s) { return [s, cap(s)]; })), saSel) + '</div>' +
    A.tableBlock('xp' + pid + 'D', { title: P0.l + ' by distributor ' + P.label, file: 'LLRO_' + pid + '_distributors_' + P.F + '_' + P.T, cols: dCols, rows: shown, sort: { k: 'cyl', dir: 'desc' }, stick: true }),
    shown.length + ' distributors · click a name for the scorecard' + (P0.tg ? ' · targets from the indent sheet (' + esc(P0.tgL) + ' cylinders)' : '') + (sk ? ' · stock (' + esc(STK[sk].l) + ', domestic and ND together) from the distributor stock report of ' + esc(S.current ? dl(S.current) : '') + '; cover = filled ÷ average sale of all ' + esc(STK[sk].l) + ' cylinders in the last 30 days' : ''), null, true);
  // 4. growth bands
  var bandRows = SAS.concat(['RO']).map(function (sa) { var o = { sa: sa }; BANDS.forEach(function (b) { o[b[0]] = rows.filter(function (r) { return (sa === 'RO' || r.sa === sa) && r.band === b[0]; }).length; }); return o; });
  h += '<div class="x-g2">' + H.panel('Distributors by growth band', bandChart(bandRows), 'How many distributors grew or fell, by sales area') +
    H.panel('Biggest movers', movers(rows, mC), 'Change in cylinders against ' + P.vs) + '</div>';
  h += H.panel('Growth bands — counts', A.tableBlock('xp' + pid + 'Bd', { search: false, title: P0.l + ' growth bands ' + P.label, file: 'LLRO_' + pid + '_bands', cols: [{ k: 'sa', l: 'Sales area', get: function (r) { return r.sa === 'RO' ? 'Lucknow RO' : cap(r.sa); } }].concat(BANDS.map(function (b) { return { k: b[0], l: b[1], num: true, n: 0 }; })), rows: bandRows, rowCls: function (r) { return r.sa === 'RO' ? 'x-home' : ''; } }), null, null, true);
  // 5. day by day and month by month
  if (P.days <= 62) h += H.panel('Day by day — cylinders', dailyTable(pid, mC, P), 'Each day, each sales area · ' + esc(P.cmpName) + ' on the matching day', null, true);
  h += H.panel('Month by month — FY ' + esc(fyLab(P.T)) + ' against FY ' + esc(fyLab(lyOf(P.T))), monthTable(pid, mC, mT, P), 'Cylinders by sales area; last year in full months', null, true);
  if (pid === 'ftl5' || pid === 'ftr5') h += lastBilled(pid, P) + trkCheck(P);
  h += '<p class="x-note">' + esc(P0.l) + '. ' + (P0.kpiNote ? esc(P0.kpiNote) + ' ' : '') + 'Sales = SAP billing as read from Spotfire item-wise sales (' + P0.items().map(function (x) { return x[0]; }).join(', ') + '). ' + (P.cmpName === 'Last month' ? 'Compared with the same days of last month (nothing last year).' : 'Compared with the same days last year.') + ' Every table exports to Excel; “Download this analysis” puts all of them in one workbook.</p>';
  return h;
}
/* when FTL / FTR was last billed (20 Dec 2026: no 5 kg FTL billed since mid-November) */
function lastBilled(pid, P) {
  var m = pm(pid, 'cyl'), d = P.E, start = fyS(lyOf(P.E)), last = null, lastV = 0;
  while (d >= start) { var x = dayV(m, 'ro', HOME, d); if (x && x > 0.5) { last = d; lastV = x; break; } d = add(d, -1); }
  if (!last) return '<p class="note warn">No ' + esc(PRODS[pid].short) + ' billed since ' + esc(dl(start)) + '.</p>';
  var gap = Math.round((pd(P.E) - pd(last)) / 864e5);
  return gap > 3 ? '<p class="note warn">' + esc(PRODS[pid].short) + ' was last billed on ' + esc(dl(last)) + ' (' + fmt(lastV, 0) + ' cylinders) — ' + gap + ' days before the data date.</p>' : '';
}
/* the LPG Tracker's APPU (5 kg ND) month figures against the item-wise sales (FTL + FTR + returns) */
var TRX = { d: null, at: 0, busy: false };
function trkCheck(P) {
  if (!TRX.d && !TRX.busy && Date.now() - TRX.at > 60000) { TRX.busy = true; fetch('data/tracker.bin?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (b) { return Store.unpackFile(new Uint8Array(b), S.key); }).then(function (d) { TRX.d = d; }).catch(function () {}).then(function () { TRX.busy = false; TRX.at = Date.now(); if (/^(xFtl|xFtr)$/.test(S.page)) A.render(); }); }
  var D = TRX.d; if (!D) return '';
  var C = D.cols, byM = {}; D.rows.forEach(function (a) { var o = {}; C.forEach(function (k, i) { o[k] = a[i]; }); if (o.ro === D.home && o.a === o.b && o.product === 'APPU' && o.cy) byM[o.fy + '-' + p2(((o.a + 2) % 12) + 1)] = o.cy; });
  var mk = function (c) { return { k: 'tk' + c.join(''), src: 'sf', f: isum(c, 1) }; };
  var mF = mk(['FTL5KG']), mR = mk(['0948149', 'R0948149']), m2 = mk(['FTL2KG', '2967202']), rows = [], mo = (HI.START || '2025-04-01').slice(0, 7);
  while (mo <= P.E.slice(0, 7)) {
    var y = +mo.slice(0, 4), mm = +mo.slice(5, 7), fy = mm >= 4 ? y : y - 1, tk = byM[fy + '-' + mo.slice(5, 7)];
    if (tk != null) { var a = mo + '-01', e = mEnd(a), f5 = sum(mF, 'ro', HOME, a, e) || 0, r5 = sum(mR, 'ro', HOME, a, e) || 0, k2 = sum(m2, 'ro', HOME, a, e) || 0, iw = f5 + r5 + k2;
      rows.push({ m: MON[mm - 1] + ' ' + mo.slice(2, 4), f5: f5, r5: r5, k2: k2, iw: iw, tk: tk, d: iw - tk }); }
    var ny = y, nm = mm + 1; if (nm > 12) { ny++; nm = 1; } mo = ny + '-' + p2(nm);
  }
  if (!rows.length) return '';
  var same = rows.filter(function (r) { return r.d != null && Math.abs(r.d) < 0.1; }).length;
  return H.panel('Cross-check — item-wise sales against the LPG Tracker (APPU = 5 kg + 2 kg)', A.tableBlock('x5Trk', { search: false, title: '5 kg ND item-wise vs LPG Tracker', file: 'LLRO_5kg_tracker_check', cols: [{ k: 'm', l: 'Month' },
    { k: 'f5', l: '5 kg FTL (MT)', num: true, n: 3 }, { k: 'r5', l: '5 kg FTR (MT)', num: true, n: 3 }, { k: 'k2', l: '2 kg FTL + refill (MT)', num: true, n: 3 },
    { k: 'iw', l: 'Item-wise total (MT)', num: true, n: 3 }, { k: 'tk', l: 'LPG Tracker APPU (MT)', num: true, n: 3 },
    { k: 'd', l: 'Difference (MT)', num: true, n: 3, fmt: function (r, x) { return x == null ? '—' : Math.abs(x) < 0.1 ? '<span class="x-chip up">same</span>' : (x > 0 ? '+' : '−') + fmt(Math.abs(x), 3); }, cls: function (r, x) { return x != null && Math.abs(x) >= 0.1 ? 'x-dn' : ''; } }], rows: rows }),
    same + ' of ' + rows.length + ' months within 0.1 MT. The Tracker\'s APPU line is 5 kg FTL + 5 kg FTR + 2 kg cylinders together; this page counts only the 5 kg items. The Tracker has no figures after ' + (rows.length ? rows[rows.length - 1].m : '—') + '.', null, true);
}
function bandChart(rows) {
  var W = 470, rowH = 30, pl = 92, top = 6, Hh = top + rows.length * rowH + 30, s = '<svg class="x-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Growth bands">';
  rows.forEach(function (r, i) {
    var y = top + i * rowH, tot = BANDS.reduce(function (a, b) { return a + (r[b[0]] || 0); }, 0) || 1, x = pl;
    s += '<text class="lab" x="' + (pl - 8) + '" y="' + (y + 19) + '" text-anchor="end"' + (r.sa === 'RO' ? ' style="fill:var(--brand)"' : '') + '>' + (r.sa === 'RO' ? 'Lucknow RO' : esc(cap(r.sa))) + '</text>';
    BANDS.forEach(function (b) { var n = r[b[0]] || 0; if (!n) return; var w = (W - pl - 8) * n / tot; s += '<rect x="' + x + '" y="' + (y + 6) + '" width="' + Math.max(1, w - 1) + '" height="18" rx="3" fill="' + b[2] + '" data-tip="' + esc((r.sa === 'RO' ? 'Lucknow RO' : cap(r.sa)) + ' · ' + b[1] + ': ' + n + ' distributors') + '"/>' + (w > 16 ? '<text x="' + (x + w / 2) + '" y="' + (y + 19) + '" text-anchor="middle" style="fill:#fff;font-weight:650">' + n + '</text>' : ''); x += w; });
  });
  s += '</svg><div class="x-legend" style="margin-top:6px">' + BANDS.map(function (b) { return '<span><i style="background:' + b[2] + '"></i>' + esc(b[1]) + '</span>'; }).join('') + '</div>';
  return s;
}
function movers(rows, m) {
  var r = rows.map(function (x) { return { n: x.name, code: x.code, sa: x.sa, d: (x.c.cy || 0) - (x.c.ly || 0) }; }).filter(function (x) { return x.d; });
  var up = r.slice().sort(function (a, b) { return b.d - a.d; }).slice(0, 8), dn = r.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 8);
  var li = function (x) { return '<li><a href="#" data-xdist="' + esc(x.code) + '">' + esc(tc(x.n)) + '</a> <span class="muted small">' + esc(cap(x.sa || '')) + '</span><b class="' + (x.d > 0 ? 'x-upT' : 'x-dnT') + '">' + (x.d > 0 ? '+' : '−') + fmt(Math.abs(x.d), 0) + '</b></li>'; };
  return '<div class="x-mov"><div><h4>Most gained</h4><ol>' + up.filter(function (x) { return x.d > 0; }).map(li).join('') + '</ol></div><div><h4>Most lost</h4><ol>' + dn.filter(function (x) { return x.d < 0; }).map(li).join('') + '</ol></div></div>';
}
function dailyTable(pid, m, P) {
  var rows = [], d = P.F, i = 0, cumC = 0, cumL = 0;
  while (d <= P.T) {
    var o = { d: d }, ld = P.cmpName === 'Last month' ? add(P.lyF, i) : lyOf(d); SAS.forEach(function (sa) { o[sa] = dayV(m, 'sa', HOME + '|' + sa, d); });
    o.ro = dayV(m, 'ro', HOME, d); o.ly = ld <= P.lyFullT ? dayV(m, 'ro', HOME, ld) : null; cumC += o.ro || 0; cumL += o.ly || 0; o.cum = cumC; o.cumL = cumL; rows.push(o); d = add(d, 1); i++;
  }
  var cols = [{ k: 'd', l: 'Date', fmt: function (r) { return esc(dl(r.d)) + ' <span class="muted small">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][pd(r.d).getUTCDay()] + '</span>'; } }].concat(SAS.map(function (sa) { return { k: sa, l: cap(sa), num: true, n: 0 }; })).concat([
    { k: 'ro', l: 'Lucknow RO', num: true, n: 0, cls: function () { return 'x-bold'; } }, { k: 'ly', l: P.cmpName, num: true, n: 0 }, { k: 'cum', l: 'Running total', num: true, n: 0 }, { k: 'cumL', l: P.cmpName + ' running', num: true, n: 0 },
    { k: 'gap', l: 'Gap', num: true, n: 0, get: function (r) { return r.cum - r.cumL; }, fmt: function (r, x) { return (x > 0 ? '+' : '') + fmt(x, 0); }, cls: function (r, x) { return x > 0 ? 'x-up' : x < 0 ? 'x-dn' : ''; } }]);
  return A.tableBlock('xp' + pid + 'Day', { search: false, title: PRODS[pid].l + ' day by day ' + P.label, file: 'LLRO_' + pid + '_daily_' + P.F + '_' + P.T, cols: cols, rows: rows });
}
function monthTable(pid, mC, mT, P) {
  var fy0 = fyS(P.T), rows = [], mo = fy0.slice(0, 7);
  for (var i = 0; i < 12; i++) {
    var a = mo + '-01', b = mEnd(a), cur = a <= P.E, bb = b > P.E ? P.E : b;
    var o = { m: MON[+mo.slice(5, 7) - 1] + ' ' + mo.slice(2, 4), part: cur && bb < b };
    SAS.forEach(function (sa) { o[sa] = cur ? sum(mC, 'sa', HOME + '|' + sa, a, bb) : null; });
    o.ro = cur ? sum(mC, 'ro', HOME, a, bb) : null; o.mt = cur ? sum(mT, 'ro', HOME, a, bb) : null; o.ly = sum(mC, 'ro', HOME, lyOf(a), lyOf(b)); o.lySame = o.part ? sum(mC, 'ro', HOME, lyOf(a), lyOf(bb)) : o.ly;
    o.g = o.ro != null && o.lySame ? (o.ro - o.lySame) / o.lySame * 100 : null; rows.push(o);
    var y = +mo.slice(0, 4), n = +mo.slice(5, 7) + 1; if (n > 12) { y++; n = 1; } mo = y + '-' + p2(n);
  }
  var chart = pairCols(rows.map(function (r) { return r.m.slice(0, 3); }), rows.map(function (r) { return r.ro; }), rows.map(function (r) { return r.ly; }), null, mC, { title: 'Month by month', h: 220 });
  var cols = [{ k: 'm', l: 'Month', fmt: function (r) { return esc(r.m) + (r.part ? ' <span class="muted small">to ' + ds(P.E) + '</span>' : ''); } }].concat(SAS.map(function (sa) { return { k: sa, l: cap(sa), num: true, n: 0 }; })).concat([
    { k: 'ro', l: 'Lucknow RO cyl', num: true, n: 0 }, { k: 'mt', l: 'MT', num: true, n: 1 }, { k: 'ly', l: 'Last year (whole month)', num: true, n: 0 }, { k: 'lySame', l: 'Last year (same days)', num: true, n: 0 },
    { k: 'g', l: 'Growth', num: true, n: 1, fmt: function (r, x) { return x == null ? '—' : (x > 0 ? '+' : '−') + fmt(Math.abs(x), 1) + '%'; }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } }]);
  return '<div style="padding:12px 16px 0">' + chart + '</div>' + A.tableBlock('xp' + pid + 'Mo', { search: false, title: PRODS[pid].l + ' month by month FY ' + fyLab(P.T), file: 'LLRO_' + pid + '_months_FY' + fyLab(P.T), cols: cols, rows: rows });
}

/* ---------------- Stock position (every size, every distributor) ---------------- */
var SKS = [['142', '14.2 kg', 'dom', ['0949036', 'R0949036']], ['19', '19 kg', 'k19', null], ['5', '5 kg', null, null], ['10', '10 kg (HP Navya)', null, null], ['47', '47.5 kg', null, null]];
PAGES.xStock = function () {
  var V = S.V; if (!V) return '<p class="x-empty">No day loaded.</p>';
  var E = endDay(), mks = HI.monthsOf(add(E, -29), E); if (!HI.need(mks, S.page)) return loading(period());
  var cur = S.ui.xsK; if (!STK[cur]) cur = '142';
  var def = SKS.filter(function (x) { return x[0] === cur; })[0], sd = STK[cur];
  var mSale = saleM(cur);
  var h = '<div class="x-pbar"><div class="x-plab">Stock with distributors<small>From the distributor stock report of ' + esc(S.current ? dl(S.current) : '—') + ' · sale per day = average of the 30 days to ' + esc(dl(E)) + '</small></div>' + H.seg('xsK', SKS.map(function (x) { return [x[0], x[1]]; }), cur) + '<span class="x-sp"></span>' + freshness(period()) + '</div>' + dlBar('stock');
  var ro = stk(cur, V.roF), roPd = perDay30(mSale, 'ro', HOME);
  h += '<div class="x-cards">' +
    '<div class="x-card"><div class="l">Filled <span>cyl</span></div><div class="v">' + fmt(ro.F || 0, 0) + '</div><div class="c">' + (roPd ? 'Cover ' + fmt((ro.F || 0) / roPd, 1) + ' days · sale ' + fmt(roPd, 0) + '/day' : '') + '</div></div>' +
    '<div class="x-card"><div class="l">Empty <span>cyl</span></div><div class="v">' + fmt(ro.E || 0, 0) + '</div><div class="c">' + (ro.T != null ? 'Total ' + fmt(ro.T, 0) : '') + '</div></div>' +
    (ro.ph != null ? '<div class="x-card"><div class="l">Physical stock <span>cyl</span></div><div class="v">' + fmt(ro.ph, 0) + '</div><div class="c">' + (ro.fl != null ? 'Authorised floor ' + fmt(ro.fl, 0) : 'Total less return pending') + '</div></div>' : '') +
    (ro.rc != null ? '<div class="x-card" data-go="rec" style="cursor:pointer"><div class="l">Recovery due <span>cyl above floor</span></div><div class="v">' + fmt(ro.rc, 0) + '</div><div class="c">' + (ro.sh != null ? fmt(ro.sh, 0) + ' cyl short of the floor at other distributors' : '') + '</div></div>' : '') +
    (ro.snr != null ? '<div class="x-card"><div class="l">Stock not returned <span>cyl</span></div><div class="v">' + fmt(ro.snr, 0) + '</div></div>' : '') + '</div>';
  var saRows = SAS.map(function (sa) { var s = stk(cur, saF(sa)) || {}, p = perDay30(mSale, 'sa', HOME + '|' + sa); s.sa = sa; s.pd = p; s.cov = p ? (s.F || 0) / p : null; return s; });
  var cols = function (first) { var c = [first, { k: 'F', l: 'Filled', num: true, n: 0 }, { k: 'E', l: 'Empty', num: true, n: 0 }, { k: 'T', l: 'Total', num: true, n: 0 }];
    if (sd.fl) c.push({ k: 'fl', l: 'Authorised floor', num: true, n: 0 }); if (sd.ph) c.push({ k: 'ph', l: 'Physical', num: true, n: 0 }); if (sd.ex) c.push({ k: 'ex', l: 'Excess', num: true, n: 0 }); if (sd.rc) c.push({ k: 'rc', l: 'Recovery due', num: true, n: 0, cls: function (r, x) { return x > 0 ? 'x-dn' : ''; } }); if (sd.sh) c.push({ k: 'sh', l: 'Short of floor', num: true, n: 0, cls: function (r, x) { return x > 0 ? 'x-dn' : ''; } }); if (sd.snr) c.push({ k: 'snr', l: 'Not returned', num: true, n: 0 });
    c.push({ k: 'pd', l: 'Sale / day', num: true, n: 1 }, { k: 'cov', l: 'Cover (days)', num: true, n: 1, cls: function (r, x) { return x == null ? '' : x < 2 ? 'x-dn' : x > 10 ? 'x-warnT' : ''; } }); return c; };
  var roR = ro; roR.pd = roPd; roR.cov = roPd ? (ro.F || 0) / roPd : null;
  var sc = cols({ k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa); } });
  h += '<div class="x-g2">' + H.panel(esc(def[1]) + ' — filled stock by sales area', pairBars(saRows.map(function (r) { return { label: cap(r.sa), cy: r.F, ly: r.E, g: undefined }; }), { u: 'cyl', dec: 0 }).replace(/This period|Last year/g, function (x) { return x === 'This period' ? 'Filled' : 'Empty'; }), 'Thick bar = filled · thin bar = empty') +
    H.panel('Days of cover by sales area', pairBars(saRows.map(function (r) { return { label: cap(r.sa), cy: r.cov, ly: null, g: undefined }; }), { u: 'days', dec: 1 }), 'Filled ÷ average sale a day (last 30 days)') + '</div>';
  h += H.panel(esc(def[1]) + ' — sales areas', A.tableBlock('xsSa' + cur, { search: false, title: def[1] + ' stock by sales area ' + (S.current || ''), file: 'LLRO_stock_' + cur + '_SA', cols: sc, rows: saRows, foot: sc.map(function (c, i) { if (!i) return '<b>Lucknow RO</b>'; var x = roR[c.k]; return x == null ? '' : fmt(x, c.n || 0); }) }), null, null, true);
  var sel = S.ui.xsKSa || '', dr = homeDists().map(function (k) { var s = stk(cur, distF(k)); if (!s || (!s.F && !s.E && !s.T)) return null; s.code = k; s.name = distName(k); s.sa = distSa(k); s.pd = perDay30(mSale, 'dist', k); s.cov = s.pd ? (s.F || 0) / s.pd : null; return s; }).filter(Boolean);
  var dc = cols({ k: 'name', l: 'Distributor', fmt: function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a> <span class="muted small">' + esc(r.code) + '</span>'; } }); dc.splice(1, 0, { k: 'sa', l: 'Sales area', get: function (r) { return cap(r.sa); } });
  var lowC = dr.filter(function (r) { return r.cov != null && r.cov < 2; }).length, hiC = dr.filter(function (r) { return r.cov != null && r.cov > 10; }).length;
  h += H.panel(esc(def[1]) + ' — every distributor', '<div class="toolbar">' + H.seg('xsKSa', [['', 'All sales areas']].concat(SAS.map(function (s) { return [s, cap(s)]; })), sel) + '</div>' +
    A.tableBlock('xsD' + cur, { title: def[1] + ' stock by distributor ' + (S.current || ''), file: 'LLRO_stock_' + cur + '_distributors', cols: dc, rows: dr.filter(function (r) { return !sel || r.sa === sel; }), sort: { k: 'cov', dir: 'asc' }, stick: true }),
    lowC + ' distributors under 2 days of cover · ' + hiC + ' over 10 days', null, true);
  h += '<p class="x-note">Stock from the distributor stock report (CDCMS) of ' + esc(S.current ? dl(S.current) : '') + '. Recovery due = physical stock above the authorised floor; short of floor = below it. Sales per day from SAP billing (Spotfire item-wise), last 30 days.</p>';
  return h;
};

/* ---------------- download every table of the page as one workbook ---------------- */
function dlBar(id) { return '<div class="x-dl"><button class="btn sm" type="button" data-xbook="' + esc(id) + '">⬇ Download this analysis (Excel, every table)</button></div>'; }
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-xbook]'); if (!b) return; e.preventDefault();
  try {
    var wb = XLSX.utils.book_new(), used = {}, n = 0, blks = [].slice.call(document.querySelectorAll('#view [data-tid]'));
    // sheet names: the part of each table title that differs from the others (the product name is the same in all)
    var titles = blks.map(function (b0) { var s0 = S.tables[b0.dataset.tid]; return s0 && s0.spec ? String(s0.spec.title || '') : ''; }).filter(Boolean), pre = '';
    if (titles.length > 1) { var w0 = titles[0].split(' '), k = 0; while (k < w0.length && titles.every(function (x) { return x.split(' ')[k] === w0[k]; })) k++; pre = w0.slice(0, k).join(' '); }
    blks.forEach(function (blk) {
      var id = blk.dataset.tid, st = S.tables[id]; if (!st || !st.spec) return; var spec = st.spec, cols = spec.cols.filter(function (c) { return c.xl !== false; });
      var data = (st.rows || []).map(function (r) { return cols.map(function (c) { var v = c.xv ? c.xv(r) : (c.get ? c.get(r) : r[c.k]); if (typeof v === 'string') v = v.replace(/<[^>]+>/g, ''); return v == null ? '' : v; }); });
      var head = cols.map(function (c) { return String(c.l).replace(/<[^>]+>/g, ''); });
      var ws = A.makeSheet([{ title: spec.title || id, sub: 'Lucknow LPG RO · data date ' + (S.current || ''), head: head, rows: data, fmts: cols.map(function (c) { return c.n != null ? (c.n ? '#,##0.' + '0'.repeat(c.n) : '#,##0') : null; }) }]);
      var nm = String(spec.title || id).slice(pre && String(spec.title || '').indexOf(pre) === 0 ? pre.length : 0).replace(/^[\s—–-]+/, '').replace(/[\\\/\?\*\[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || ('Sheet ' + (n + 1)); var base = nm, i = 2; while (used[nm.toLowerCase()]) nm = base.slice(0, 26) + ' ' + (i++); used[nm.toLowerCase()] = 1;
      XLSX.utils.book_append_sheet(wb, ws, nm); n++;
    });
    if (!n) { A.toast('No tables on this page.'); return; }
    var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    A.offerFile('LLRO_' + (A.PAGE_TITLE[S.page] || S.page).replace(/[^\w]+/g, '_') + '_' + (S.current || '') + '.xlsx', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    A.toast(n + ' tables in one workbook.');
  } catch (er) { A.toast('Could not build the workbook: ' + er.message); }
}, true);

PAGES.xDom = function () { return subBar('xDom') + deep('dom'); };
PAGES.xNd = function () { return subBar('xNd') + deep('nd'); };
PAGES.x5d = function () { return subBar('x5d') + deep('dom5'); };
PAGES.x19 = function () { return subBar('x19') + deep('k19'); };
PAGES.xFtl = function () { return subBar('xFtl') + deep('ftl5'); };
PAGES.xFtr = function () { return subBar('xFtr') + deep('ftr5'); };
PAGES.xNvNd = function () { return subBar('xNavya') + deep('nvNd'); };
PAGES.xNvDom = function () { return subBar('xNavya') + deep('nvDom'); };

/* ================= the one-page morning brief (A4, printable; 20 Dec 2026 — draft for Tufiel's approval, not mailed) =================
   Month to date against the same days last year, last year's whole month and the target; the sales areas; Lucknow in NCZ and
   India; what moved. Opened as page "brief" (not in the menu); the data server can print it to PDF the same way. */
var BR = [['Sales', [['tot', 1], ['dom', 1], ['dom14c', 0], ['dom5c', 0], ['nd', 1], ['k19', 1], ['ftl5', 0], ['ftr5', 0]]], ['HP Navya', [['n10', 0], ['nvNd', 0]]], ['Customers & safety', [['ekyc', 0], ['mi', 0]]], ['ARB', [['arb', 2]]], ['Deliveries', [['ref', 0], ['dacPct', 1]]]];
PAGES.brief = function () {
  var P = period(), PN = prevMonthMode(P); if (!HI.need(PN.mks, S.page)) return loading(P);
  var row = function (k, dec) {
    var m = M(k), useP = /^(n10|nvNd)$/.test(k) ? PN : P, f = figs(m, 'ro', HOME, useP), q = useP !== P;
    return '<tr><td>' + esc(sh(m)) + (unit(m) ? ' <i>' + esc(unit(m)) + '</i>' : '') + (q ? ' <i>vs last month</i>' : '') + asOf(m, P) + '</td><td class="n b">' + fv(m, f.cy, dec) + '</td><td class="n">' + fv(m, f.ly, dec) + '</td><td class="n ' + (f.g == null ? '' : f.g >= 0 ? 'up' : 'dn') + '">' + (f.g == null ? '—' : gtxt(m, f.g)) + '</td><td class="n">' + (P.partial ? fv(m, f.lyFull, dec) : '') + '</td><td class="n">' + (f.tFull != null ? fv(m, f.tFull, dec) : '—') + '</td><td class="n">' + (f.ach != null ? '<span class="x-ach ' + achCls(f.ach) + '">' + fmt(f.ach, 0) + '%</span>' : '—') + '</td></tr>';
  };
  var h = '<div class="x-brief"><header><div><b>Lucknow LPG Regional Office</b><span>HPCL · North Central Zone</span></div><div class="t"><b>Daily performance brief</b><span>' + esc(P.label) + ' · ' + esc(dl(P.F)) + ' – ' + esc(dl(P.T)) + ' · against the same days last year</span></div></header>';
  h += '<table class="bt"><thead><tr><th>Parameter</th><th>Month to date</th><th>Last year<br>same days</th><th>Growth</th><th>Last year<br>' + esc(P.fullLab) + '</th><th>Month<br>target</th><th>Ach. of<br>pro-rata</th></tr></thead><tbody>';
  BR.forEach(function (g) { h += '<tr class="g"><td colspan="7">' + esc(g[0]) + '</td></tr>'; g[1].forEach(function (x) { if (M(x[0])) h += row(x[0], x[1]); }); });
  h += '</tbody></table>';
  // sales areas
  var hk = [['dom', 'Domestic'], ['nd', 'ND packed'], ['ftr5', '5 kg FTR'], ['ekyc', 'e-KYC'], ['mi', 'MI'], ['arb', 'ARB ORC'], ['n10', 'Navya NC']];
  h += '<h3>Sales areas — growth against the same days last year</h3><table class="bt sa"><thead><tr><th>Sales area</th>' + hk.map(function (x) { return '<th>' + esc(x[1]) + '</th>'; }).join('') + '</tr></thead><tbody>';
  SAS.concat(['RO']).forEach(function (sa) {
    h += '<tr' + (sa === 'RO' ? ' class="tot"' : '') + '><td>' + (sa === 'RO' ? 'Lucknow RO' : esc(cap(sa))) + '</td>' + hk.map(function (x) {
      var m = M(x[0]), useP = x[0] === 'n10' ? PN : P, f = sa === 'RO' ? figs(m, 'ro', HOME, useP) : figs(m, 'sa', HOME + '|' + sa, useP);
      return '<td class="n ' + (f.g == null ? '' : f.g >= 0 ? 'up' : 'dn') + '">' + (f.g == null ? '—' : gtxt(m, f.g)) + '<small>' + fv(m, f.cy, x[0] === 'arb' ? 2 : 0) + '</small></td>';
    }).join('') + '</tr>';
  });
  h += '</tbody></table><p class="bn">Navya NC against the same days of last month (nothing last year). ARB in ₹ lakh.</p>';
  // NCZ and India
  var pos = ['ekyc', 'mi', 'ref', 'n10'].map(function (k) { var m = M(k), rs = roFigs(m, P), me = rs.filter(function (r) { return r.ro === HOME; })[0] || {}, z = rs.filter(function (r) { return r.zone === MYZONE; }); var byG = me.rgZ != null; return '<div><b>' + esc(sh(m)) + '</b><span>' + (byG ? 'Growth rank ' + me.rgZ + ' of ' + z.length + ' in NCZ · ' + me.rgA + ' of ' + rs.length + ' in India' : 'Volume rank ' + (me.rcyZ || '—') + ' of ' + z.length + ' in NCZ · ' + (me.rcyA || '—') + ' of ' + rs.length + ' in India') + '</span></div>'; }).join('');
  h += '<h3>Lucknow among regional offices</h3><div class="bpos">' + pos + '</div>';
  // what moved
  var ins = insights(P, ['dom', 'ekyc', 'mi']).replace(/^[\s\S]*?<ul class="x-ins">/, '<ul class="x-ins">').replace(/<\/ul>[\s\S]*$/, '</ul>');
  h += '<h3>What moved</h3>' + ins.replace(/<a [^>]*>/g, '').replace(/<\/a>/g, '');
  h += '<footer>Sources: Spotfire item-wise sales (SAP billing), HP Gas web (Vitran, NC release, MI), ARB portal + plant hose billing. Figures up to ' + esc(dl(P.T)) + '. Full detail: LLRO Dashboard.</footer></div>';
  // page 2: every product and every stock size, by sales area
  var prods = [['dom', 'Domestic 14.2 kg (cyl)'], ['dom5', '5 kg domestic (cyl)'], ['nd', 'ND packed (MT)'], ['k19', '19 kg ND (cyl)'], ['ftl5', '5 kg FTL (cyl)'], ['ftr5', '5 kg FTR (cyl)'], ['nvNd', 'Navya ND (cyl)'], ['nvDom', 'Navya domestic (cyl)']];
  var p2h = '<div class="x-brief x-brief2"><header><div><b>Lucknow LPG Regional Office</b><span>HPCL · North Central Zone</span></div><div class="t"><b>Products, stock and distributors</b><span>' + esc(P.label) + ' · page 2</span></div></header>';
  p2h += '<h3>Sales by product and sales area — this period, and growth against ' + esc(P.vs) + '</h3><table class="bt sa"><thead><tr><th>Product</th>' + SAS.map(function (sa) { return '<th>' + esc(cap(sa)) + '</th>'; }).join('') + '<th>Lucknow RO</th><th>' + esc(P.cmpName) + ' ' + esc(P.fullLab) + '</th></tr></thead><tbody>';
  prods.forEach(function (x) {
    var P0 = PRODS[x[0]], useP = P0.prev ? PN : P, m = /MT/.test(x[1]) ? pm(x[0], 'MT') : pm(x[0], 'cyl'), dec = /MT/.test(x[1]) ? 1 : 0;
    var cell = function (lvl, key) { var f = figs(m, lvl, key, useP); return '<td class="n ' + (f.g == null ? '' : f.g >= 0 ? 'up' : 'dn') + '">' + fv(m, f.cy, dec) + '<small>' + (f.g == null ? '—' : gtxt(m, f.g)) + '</small></td>'; };
    var fr = figs(m, 'ro', HOME, useP);
    p2h += '<tr><td>' + esc(x[1]) + (P0.prev ? ' <i>vs last month</i>' : '') + '</td>' + SAS.map(function (sa) { return cell('sa', HOME + '|' + sa); }).join('') + cell('ro', HOME).replace('<td class="n', '<td class="n b') + '<td class="n">' + fv(m, fr.lyFull, dec) + '</td></tr>';
  });
  p2h += '</tbody></table>';
  p2h += '<h3>Stock with distributors — filled cylinders and days of cover (' + esc(S.current ? dl(S.current) : '') + ')</h3><table class="bt sa"><thead><tr><th>Size</th>' + SAS.map(function (sa) { return '<th>' + esc(cap(sa)) + '</th>'; }).join('') + '<th>Lucknow RO</th><th>Empty (RO)</th></tr></thead><tbody>';
  ['142', '19', '5', '10', '47'].forEach(function (sk) {
    var m = saleM(sk), cell = function (F, lvl, key) { var s = stk(sk, F); if (!s || s.F == null) return '<td class="n">—</td>'; var pdv = perDay30(m, lvl, key), cv = pdv ? s.F / pdv : null; return '<td class="n ' + (cv != null && cv < 2 ? 'dn' : '') + '">' + fmt(s.F, 0) + '<small>' + (cv != null ? fmt(cv, 1) + ' d' : '') + '</small></td>'; };
    var r = stk(sk, S.V && S.V.roF); if (!r || r.F == null) return;
    p2h += '<tr><td>' + esc(STK[sk].l) + '</td>' + SAS.map(function (sa) { return cell(saF(sa), 'sa', HOME + '|' + sa); }).join('') + cell(S.V.roF, 'ro', HOME).replace('<td class="n', '<td class="n b') + '<td class="n">' + fmt(r.E || 0, 0) + '</td></tr>';
  });
  var r142 = stk('142', S.V && S.V.roF);
  p2h += '</tbody></table><p class="bn">Cover = filled ÷ average daily sale of that size in the last 30 days; red under 2 days.' + (r142 && r142.rc != null ? ' 14.2 kg recovery due (above authorised floor): ' + fmt(r142.rc, 0) + ' cyl; short of floor: ' + fmt(r142.sh || 0, 0) + ' cyl.' : '') + '</p>';
  // distributors: domestic movers, lowest cover
  var md = pm('dom', 'cyl'), dr = homeDists().map(function (k) { var f = figs(md, 'dist', k, P), s = stk('142', distF(k)), pdv = s && s.F != null ? perDay30(saleM('142'), 'dist', k) : null; return { k: k, n: distName(k), sa: distSa(k), d: (f.cy || 0) - (f.ly || 0), g: f.g, cov: pdv ? s.F / pdv : null, f: s ? s.F : null }; });
  var up = dr.slice().sort(function (a, b) { return b.d - a.d; }).slice(0, 6), dn = dr.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 6), low = dr.filter(function (r) { return r.cov != null && r.f != null; }).sort(function (a, b) { return a.cov - b.cov; }).slice(0, 6);
  var lst = function (L, f) { return '<ol>' + L.map(function (r) { return '<li><span>' + esc(tc(r.n)) + ' <i>' + esc(cap(r.sa || '')) + '</i></span><b>' + f(r) + '</b></li>'; }).join('') + '</ol>'; };
  p2h += '<h3>Distributors — domestic</h3><div class="bcols"><div><h4>Most gained (cyl vs ' + esc(P.vs) + ')</h4>' + lst(up, function (r) { return '+' + fmt(r.d, 0); }) + '</div><div><h4>Most lost</h4>' + lst(dn, function (r) { return '−' + fmt(Math.abs(r.d), 0); }) + '</div><div><h4>Lowest 14.2 kg cover</h4>' + lst(low, function (r) { return fmt(r.cov, 1) + ' d'; }) + '</div></div>';
  p2h += '<footer>Sales: SAP billing (Spotfire item-wise). Stock: distributor stock report (CDCMS) of ' + esc(S.current ? dl(S.current) : '') + '. Navya compared with last month (nothing last year).</footer></div>';
  h += p2h;
  return h;
};

/* ================= menu ================= */
/* ================= v11 (20 Dec 2026, Tufiel): sales areas side by side, live booking ageing ================= */

/* ---------- Sales areas — every parameter side by side ---------- */
var SAK = [['Sales', ['tot', 'dom', 'dom14c', 'dom5c', 'nvDom', 'nd', 'k19', 'ftl5', 'ftr5', 'blk']], ['HP Navya', ['n10', 'n10n', 'nvNd']], ['Customers & safety', ['ekyc', 'mi', 'hose']], ['ARB', ['arb', 'arbP', 'arbN']], ['Deliveries', ['ref', 'dacPct']], ['New connections & DBC', ['nc', 'dbc']]];
var SAKEY = ['tot', 'dom', 'nd', 'k19', 'ftr5', 'n10', 'ekyc', 'mi', 'arb', 'ref'];
function saMatrix(P) {
  var rows = [];
  SAK.forEach(function (g) { g[1].forEach(function (k) {
    var m = M(k); if (!m) return;
    var r = { grp: g[0], k: k, m: m, name: sh(m), ro: figs(m, 'ro', HOME, P), sa: {} };
    SAS.forEach(function (sa) { r.sa[sa] = figs(m, 'sa', HOME + '|' + sa, P); });
    if (r.ro.cy == null && r.ro.ly == null) return;
    // rank by growth (best = 1) and by achievement
    var byG = SAS.filter(function (sa) { return r.sa[sa].g != null; }).sort(function (a, b) { return r.sa[b].g - r.sa[a].g; });
    var byA = SAS.filter(function (sa) { return r.sa[sa].ach != null; }).sort(function (a, b) { return r.sa[b].ach - r.sa[a].ach; });
    r.rg = {}; byG.forEach(function (sa, i) { r.rg[sa] = i + 1; }); r.nG = byG.length;
    r.ra = {}; byA.forEach(function (sa, i) { r.ra[sa] = i + 1; }); r.nA = byA.length;
    rows.push(r);
  }); });
  return rows;
}
function saScore(rows) {
  var sc = {}; SAS.forEach(function (sa) { sc[sa] = { sa: sa, best: 0, worst: 0, up: 0, dn: 0, rs: 0, rn: 0, best1: [], worst1: [] }; });
  rows.forEach(function (r) {
    SAS.forEach(function (sa) {
      var g = r.sa[sa].g, k = r.rg[sa]; if (g == null) return;
      if (g > 0) sc[sa].up++; else if (g < 0) sc[sa].dn++;
      if (k) { sc[sa].rs += k; sc[sa].rn++; }
      if (k === 1 && r.nG > 1) { sc[sa].best++; sc[sa].best1.push(r.name); }
      if (k === r.nG && r.nG > 1) { sc[sa].worst++; sc[sa].worst1.push(r.name); }
    });
  });
  var list = SAS.map(function (sa) { var o = sc[sa]; o.avg = o.rn ? o.rs / o.rn : null; return o; }).sort(function (a, b) { return (a.avg == null) - (b.avg == null) || a.avg - b.avg; });
  list.forEach(function (o, i) { o.pos = i + 1; });
  return list;
}
function saMonthLines(m, P) {
  var a = fyS(P.T), cats = [], ser = SAS.map(function (sa, i) { return { name: cap(sa), color: (A.SA_COLOR && A.SA_COLOR[sa]) || ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'][i], pts: [], w: 2.6 }; });
  var mo = a.slice(0, 7);
  while (mo <= P.T.slice(0, 7)) {
    var f = mo + '-01', t = mEnd(f); if (t > P.T) t = P.T;
    SAS.forEach(function (sa, i) { var x = sum(m, 'sa', HOME + '|' + sa, f, t), ly = sum(m, 'sa', HOME + '|' + sa, lyOf(f), lyOf(t)); var y = isPct(m) ? x : growth(m, x, ly); ser[i].pts.push({ x: f, y: y }); });
    cats.push(f); var y0 = +mo.slice(0, 4), n = +mo.slice(5, 7) + 1; if (n > 12) { y0++; n = 1; } mo = y0 + '-' + p2(n);
  }
  return A.lines(ser, { h: 260, zero: true, yf: function (x) { return isPct(m) ? fmt(x, 1) + '%' : (x > 0 ? '+' : '') + fmt(x, 0) + '%'; }, xf: function (d) { return MON[+d.slice(5, 7) - 1]; } });
}
PAGES.xSa = function () {
  var P = period(); if (!ready(P)) return subBar('xSa') + loading(P);
  var view = S.ui.xsaV || 'g', focus = S.ui.xsaF || '';
  var rows = saMatrix(P), score = saScore(rows);
  var h = subBar('xSa') + periodBar(P) + errNote();
  // one card per sales area: its place on the whole scorecard
  h += '<div class="x-cards x-sacards" data-xsa>' + score.map(function (o) {
    var t = figs(M('tot'), 'sa', HOME + '|' + o.sa, P), d = figs(M('dom'), 'sa', HOME + '|' + o.sa, P);
    return '<div class="x-card x-sacard' + (focus === o.sa ? ' on' : '') + '" data-xsaf="' + esc(o.sa) + '" tabindex="0"><div class="l">' + esc(cap(o.sa)) + ' <span class="x-rank">#' + o.pos + '</span></div>' +
      '<div class="v">' + fmt(t.cy, 0) + '<small>MT</small></div><div class="c">' + chip(M('tot'), t.g) + ' total LPG · domestic ' + chip(M('dom'), d.g) + '</div>' +
      '<div class="x-sabar" title="Parameters up and down against ' + esc(P.vs) + '"><i class="up" style="flex:' + o.up + '"></i><i class="dn" style="flex:' + o.dn + '"></i></div>' +
      '<div class="s"><span><b>' + o.up + '</b> up · <b>' + o.dn + '</b> down</span><span>best on <b>' + o.best + '</b> · last on <b>' + o.worst + '</b></span></div></div>';
  }).join('') + '</div>';
  h += '<p class="x-note">Place = average growth rank across every parameter (1 = grew the most). Click a sales area to see its distributors below.</p>';
  // the matrix
  var segs = [['g', 'Growth vs ' + (P.cmpName === 'Last month' ? 'last month' : 'last year')], ['v', 'Actual'], ['s', 'Share of RO'], ['a', 'Target achieved']];
  var cols = [{ k: 'grp', l: 'Area', get: function (r) { return r.grp; } }, { k: 'name', l: 'Parameter', fmt: function (r) { return '<a href="#" data-go="' + goOf(r.k) + '">' + esc(r.name) + '</a>' + (unit(r.m) ? ' <span class="muted small">' + esc(unit(r.m)) + '</span>' : ''); } }];
  SAS.forEach(function (sa) {
    cols.push({ k: sa, l: cap(sa), num: true, n: 1,
      get: function (r) { var f = r.sa[sa]; return view === 'g' ? f.g : view === 'a' ? f.ach : view === 's' ? (r.ro.cy && f.cy != null && !isPct(r.m) ? f.cy / r.ro.cy * 100 : null) : f.cy; },
      fmt: function (r, x) {
        var f = r.sa[sa], main = view === 'g' ? gtxt(r.m, x) : view === 'a' ? (x == null ? '—' : fmt(x, 0) + '%') : view === 's' ? (x == null ? '—' : fmt(x, 1) + '%') : fv(r.m, x);
        var sub = view === 'v' ? gtxt(r.m, f.g) : fv(r.m, f.cy);
        return '<b>' + main + '</b><br><span class="muted small">' + sub + '</span>';
      },
      cls: function (r) { var k = view === 'a' ? r.ra[sa] : r.rg[sa], n = view === 'a' ? r.nA : r.nG; return k === 1 && n > 1 ? 'x-best' : k === n && n > 1 ? 'x-worst' : ''; } });
  });
  cols.push({ k: 'ro', l: 'Lucknow RO', num: true, n: 1, get: function (r) { return view === 'g' ? r.ro.g : view === 'a' ? r.ro.ach : view === 's' ? 100 : r.ro.cy; },
    fmt: function (r, x) { var main = view === 'g' ? gtxt(r.m, x) : view === 'a' ? (x == null ? '—' : fmt(x, 0) + '%') : view === 's' ? '100%' : fv(r.m, x); return '<b>' + main + '</b><br><span class="muted small">' + (view === 'v' ? gtxt(r.m, r.ro.g) : fv(r.m, r.ro.cy)) + '</span>'; }, cls: function () { return 'x-rocol'; } });
  h += H.panel('Every parameter — sales areas side by side', '<div class="toolbar">' + H.seg('xsaV', segs, view) + '<span class="small muted">Green = best of the five, red = last. Second line: this period’s figure' + (view === 'v' ? ' growth' : '') + '.</span></div>' +
    '<div class="x-heat x-samx">' + A.tableBlock('xsaMx', { search: false, title: 'Sales areas side by side ' + P.label, file: 'LLRO_sales_areas_side_by_side_' + P.F + '_' + P.T, cols: cols, rows: rows }) + '</div>', esc(P.label), null, true);
  // small multiples: each key parameter by sales area
  h += '<h3 class="x-h3">Each parameter by sales area</h3><div class="x-g3">' + SAKEY.map(function (k) { var m = M(k); if (!m) return ''; return H.panel(esc(sh(m)) + (unit(m) ? ' <span class="muted small">' + esc(unit(m)) + '</span>' : ''), saChart(m, P), null, '<a href="#" class="small" data-go="' + goOf(k) + '">Open</a>'); }).join('') + '</div>';
  // month by month growth, the five sales areas as lines
  var lm = S.ui.xsaL || 'dom', lmM = M(lm) || M('dom');
  var fyMk = HI.monthsOf(fyS(P.T), P.T), lyMk = HI.monthsOf(lyOf(fyS(P.T)), lyOf(P.T)), okL = HI.need(P.mks.concat(fyMk, lyMk), 'xSa');
  h += H.panel('Growth month by month — the five sales areas', '<div class="x-mchips" data-xmgrp="xsaL">' + SAKEY.map(function (k) { var m = M(k); return m ? '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === lm) + '">' + esc(sh(m)) + '</button>' : ''; }).join('') + '</div>' + (okL ? saMonthLines(lmM, P) : '<p class="x-empty">Reading the months of the year…</p>'),
    (isPct(lmM) ? sh(lmM) + ' each month' : 'Growth of ' + sh(lmM) + ' against the same month last year') + ' · FY ' + fyS(P.T).slice(0, 4) + '-' + String(+fyS(P.T).slice(2, 4) + 1));
  // best and last on each parameter, in words
  h += H.panel('Where each sales area leads and lags', '<div class="x-sawords">' + score.map(function (o) {
    return '<div><b>' + esc(cap(o.sa)) + '</b> <span class="muted small">place ' + o.pos + '</span><p>' + (o.best1.length ? '<span class="x-chip up">best</span> ' + esc(o.best1.join(', ')) : '<span class="muted">Not first on any parameter.</span>') + '</p><p>' + (o.worst1.length ? '<span class="x-chip dn">last</span> ' + esc(o.worst1.join(', ')) : '<span class="muted">Not last on any parameter.</span>') + '</p></div>';
  }).join('') + '</div>', esc(P.label));
  // distributors of the chosen sales area
  if (focus) {
    var fm = S.ui.xsaM || 'dom', fmM = M(fm) || M('dom');
    S.ui['xsaD' + fm + 'Sa'] = focus;
    h += H.panel(esc(cap(focus)) + ' — distributors', '<div class="x-mchips" data-xmgrp="xsaM">' + SAKEY.map(function (k) { var m = M(k); return m ? '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === fm) + '">' + esc(sh(m)) + '</button>' : ''; }).join('') + '</div>' + distTable(fmM, P, 'xsaD' + fm), esc(sh(fmM)) + ' · ' + esc(P.label), '<button class="btn sm" type="button" data-xsaf="">Close</button>', true);
  }
  return h;
};
document.addEventListener('click', function (e) {
  var c = e.target.closest('[data-xsaf]'); if (!c || S.page !== 'xSa') return;
  e.preventDefault(); var v = c.dataset.xsaf; S.ui.xsaF = S.ui.xsaF === v ? '' : v; A.render();
  if (S.ui.xsaF) setTimeout(function () { var p = document.querySelectorAll('#view .panel'); var last = p[p.length - 1]; if (last) last.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
}, true);

/* ---------- Live booking ageing (the hourly CDCMS booking-status mail: pending by age, day by day) ---------- */
var BKX = { d: null, at: 0, busy: false, err: null };
function bkLoad(force) {
  if (!A.loadBooking || BKX.busy) return; if (!force && BKX.d && Date.now() - BKX.at < 3 * 60000) return;
  BKX.busy = true;
  A.loadBooking(true).then(function (d) { var ch = JSON.stringify(d && d.today && [d.today.date, d.today.hm]) !== JSON.stringify(BKX.d && BKX.d.today && [BKX.d.today.date, BKX.d.today.hm]); BKX.d = d; BKX.err = d ? null : 'none'; if (S.page === 'xAge' && (ch || !BKX.at)) A.render(); })
    .catch(function (e) { BKX.err = e.message; }).then(function () { BKX.busy = false; BKX.at = Date.now(); });
}
function age(o) {
  if (!o) return null;
  var any = false, t = 0, b13 = 0, b47 = 0, b8 = 0;
  for (var i = 1; i <= 8; i++) { var n = o['kn' + i], q = o['kp' + i]; if (n != null || q != null) any = true; var x = (n || 0) + (q || 0); t += x; if (i <= 3) b13 += x; else if (i <= 7) b47 += x; else b8 += x; }
  if (!any && o.b13 != null) { b13 = o.b13 || 0; b47 = o.b47 || 0; b8 = o.b8 || 0; t = b13 + b47 + b8; any = true; }
  var p = o.p || 0;
  if (!any) return { p: p, none: true };
  return { p: p, t0: Math.max(0, p - t), b13: b13, b47: b47, b8: b8, b4: b47 + b8, pk8: o.kp8 != null ? o.kp8 : null, pc4: p ? (b47 + b8) / p * 100 : null, pc8: p ? b8 / p * 100 : null, d: o.d, r: o.r };
}
var AGEC = [['t0', 'Booked today', '#cfd9ea'], ['b13', '1–3 days', '#f2c46b'], ['b47', '4–7 days', '#e5862a'], ['b8', 'Over 7 days', '#b3261e']];
function ageBars(items, todayLbl) {
  var W = 720, rowH = 34, L = 120, R = 70, Hh = items.length * rowH + 34, s = '<svg class="x-svg x-agebars" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Pending bookings by age">';
  items.forEach(function (it, n) {
    var y = 6 + n * rowH, x = L, tot = AGEC.reduce(function (a, c) { return a + (it.a[c[0]] || 0); }, 0) || 1;
    s += '<text x="' + (L - 10) + '" y="' + (y + 17) + '" text-anchor="end" class="lab">' + esc(it.label) + '</text>';
    AGEC.forEach(function (c) { var v = it.a[c[0]] || 0, w = v / tot * (W - L - R); if (w <= 0) return; s += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + Math.max(0, w - 1).toFixed(1) + '" height="22" rx="4" fill="' + c[2] + '"><title>' + esc(it.label + ' — ' + (c[0] === 't0' ? todayLbl : c[1]) + ': ' + fmt(v, 0) + ' (' + fmt(v / tot * 100, 1) + '%)') + '</title></rect>'; if (w > 34) s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + 15) + '" text-anchor="middle" style="fill:' + (c[0] === 'b8' || c[0] === 'b47' ? '#fff' : 'var(--ink)') + ';font-size:11px;font-weight:600">' + fmt(v / tot * 100, 0) + '%</text>'; x += w; });
    s += '<text x="' + (W - R + 8) + '" y="' + (y + 16) + '" class="val">' + fmt(it.a.p, 0) + '</text>';
  });
  var ly = items.length * rowH + 22, lx = L;
  AGEC.forEach(function (c) { s += '<rect x="' + lx + '" y="' + (ly - 9) + '" width="10" height="10" rx="2" fill="' + c[2] + '"/><text x="' + (lx + 14) + '" y="' + ly + '">' + esc(c[0] === 't0' ? todayLbl : c[1]) + '</text>'; lx += c[0] === 't0' ? 150 : 100; });
  return s + '</svg>';
}
function ageCols(first, cmp) {
  var red = function (lim) { return function (r, v) { return v == null ? '' : v > lim ? 'cell-b' : v > lim / 2 ? 'cell-w' : ''; }; };
  var c = first.concat([
    { k: 'p', l: 'Pending', num: true, n: 0, get: function (r) { return r.a.p; } },
    { k: 't0', l: 'Booked today', num: true, n: 0, tip: 'Booked since midnight and not yet delivered', get: function (r) { return r.a.t0; } },
    { k: 'b13', l: '1–3 days', num: true, n: 0, get: function (r) { return r.a.b13; } },
    { k: 'b47', l: '4–7 days', num: true, n: 0, get: function (r) { return r.a.b47; }, cls: function (r, v) { return v > 0 ? 'cell-w' : ''; } },
    { k: 'b8', l: 'Over 7 days', num: true, n: 0, get: function (r) { return r.a.b8; }, cls: function (r, v) { return v > 0 ? 'cell-b' : ''; } },
    { k: 'b4', l: '4 days and older', num: true, n: 0, get: function (r) { return r.a.b4; } },
    { k: 'pc4', l: '% 4+ days', num: true, n: 1, get: function (r) { return r.a.pc4; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; }, cls: red(20) },
    { k: 'pc8', l: '% over 7 days', num: true, n: 1, get: function (r) { return r.a.pc8; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; }, cls: red(4) },
    { k: 'pk8', l: 'PMUY over 7 days', num: true, n: 0, get: function (r) { return r.a.pk8; } },
    { k: 'bl', l: 'Backlog days', num: true, n: 1, tip: 'Pending ÷ a whole day’s deliveries (yesterday)', get: function (r) { return r.bl; }, cls: function (r, v) { return v == null ? '' : v > 3 ? 'cell-b' : v > 2 ? 'cell-w' : ''; } }
  ]);
  if (cmp) c.push({ k: 'd8', l: 'Over 7 days — change', num: true, n: 0, tip: 'Against ' + cmp, get: function (r) { return r.d8; }, fmt: function (r, x) { return x == null ? '—' : x === 0 ? '0' : (x > 0 ? '+' : '−') + fmt(Math.abs(x), 0); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-dn' : x < 0 ? 'x-up' : ''; } });
  return c;
}
PAGES.xAge = function () {
  bkLoad(false);
  var D = BKX.d;
  var h = subBar('xAge');
  if (!D) return h + H.panel('Pending bookings by age — live', '<p class="x-empty">' + esc(BKX.err === 'none' ? 'The booking status has not been published yet.' : BKX.err ? 'Could not read the booking status: ' + BKX.err : 'Reading the hourly booking status…') + '</p>');
  var mode = S.ui.xaV === 'yday' && D.yday ? 'yday' : D.today ? 'today' : 'yday', V = mode === 'today' ? D.today : D.yday;
  var cmpO = mode === 'today' ? D.same : null, cmpLbl = mode === 'today' && D.same ? 'yesterday at ' + D.same.hm : null;
  var yd = D.yday && (mode === 'today' ? D.yday : null), ydist = {}; ((mode === 'today' ? D.yday : D.yday) || {}).dist && D.yday.dist.forEach(function (r) { ydist[r.code] = r; });
  var dayLbl = mode === 'today' ? 'Booked today' : 'Booked that day';
  var A0 = age(V.ro), C0 = cmpO ? age(cmpO.ro) : null;
  if (A0.none) return h + H.panel('Pending bookings by age — live', '<p class="note warn">The booking-status mail has no age columns in this snapshot. They come with every new hourly mail.</p>');
  var segs = []; if (D.today) segs.push(['today', 'Today · to ' + D.today.hm]); if (D.yday) segs.push(['yday', 'Yesterday final · ' + dl(D.yday.date)]);
  h += '<div class="x-pbar x-agebar"><div class="x-plab">Pending bookings by age<small>' + esc(mode === 'today' ? 'Today, midnight to ' + V.hm + ' · from the hourly CDCMS booking-status mail' : dl(V.date) + ', whole day') + '</small></div>' + H.seg('xaV', segs, mode) +
    '<span class="x-sp"></span><span class="x-livedot" title="Refreshes by itself when a new hourly mail is published">Live · refreshes itself</span></div>';
  var dv = function (k) { if (!C0 || C0.none || A0[k] == null || C0[k] == null) return ''; var x = A0[k] - C0[k]; return '<div class="s"><span>' + (x === 0 ? 'same as' : (x > 0 ? '+' : '−') + fmt(Math.abs(x), 0) + ' vs') + ' ' + esc(cmpLbl) + ' (' + fmt(C0[k], 0) + ')</span></div>'; };
  var kc = function (lbl, v, sub, k, cls) { return '<div class="x-card x-agecard' + (cls ? ' ' + cls : '') + '"><div class="l">' + lbl + '</div><div class="v">' + fmt(v, 0) + '</div><div class="c">' + sub + '</div>' + dv(k) + '</div>'; };
  h += '<div class="x-cards">' + kc('Pending now', A0.p, 'all bookings not yet delivered', 'p') + kc(dayLbl, A0.t0, fmt(A0.p ? A0.t0 / A0.p * 100 : 0, 1) + '% of pending', 't0') +
    kc('1–3 days old', A0.b13, fmt(A0.p ? A0.b13 / A0.p * 100 : 0, 1) + '% of pending', 'b13') + kc('4–7 days old', A0.b47, fmt(A0.p ? A0.b47 / A0.p * 100 : 0, 1) + '% of pending', 'b47', 'warn') +
    kc('Over 7 days old', A0.b8, fmt(A0.pc8, 1) + '% of pending · PMUY ' + fmt(A0.pk8, 0), 'b8', 'bad') + kc('4 days and older', A0.b4, fmt(A0.pc4, 1) + '% of pending', 'b4', 'warn') + '</div>';
  // by sales area
  var bl = function (o, base) { var dd = base && base.d; return dd ? (o.p || 0) / dd : null; };
  var sr = SAS.map(function (sa) { var o = V.sa[sa] || {}, a = age(o), c = cmpO && cmpO.sa[sa] ? age(cmpO.sa[sa]) : null; return { name: cap(sa), sa: sa, a: a, bl: bl(o, D.yday && D.yday.sa[sa]), d8: c && !c.none ? a.b8 - c.b8 : null }; });
  var roRow = { name: 'Lucknow RO', a: A0, bl: bl(V.ro, D.yday && D.yday.ro), d8: C0 && !C0.none ? A0.b8 - C0.b8 : null };
  h += '<div class="x-g2">' + H.panel('Age of pending bookings — sales areas', ageBars(sr.map(function (r) { return { label: r.name, a: r.a }; }).concat([{ label: 'Lucknow RO', a: A0 }]), dayLbl), 'Share of each sales area’s pending bookings by age; the figure at the end is the number pending.') +
    H.panel('Bookings over 7 days old — sales areas', pairBars(sr.map(function (r) { return { label: r.name, cy: r.a.b8, ly: cmpO && cmpO.sa[r.sa] ? age(cmpO.sa[r.sa]).b8 : null }; }).sort(function (a, b) { return (b.cy || 0) - (a.cy || 0); }), { k: 'b8', u: 'nos', dec: 0 }), cmpLbl ? 'Bar = now, thin bar = ' + esc(cmpLbl) : null) + '</div>';
  var cols = ageCols([{ k: 'name', l: 'Sales area' }], cmpLbl);
  h += H.panel('Sales areas — pending bookings by age', A.tableBlock('xaSa', { search: false, title: 'Pending booking ageing — sales areas ' + V.date + ' ' + V.hm, file: 'LLRO_booking_ageing_SA_' + V.date, cols: cols, rows: sr, sort: { k: 'b8', dir: 'desc' }, foot: cols.map(function (c, i) { if (!i) return '<b>Lucknow RO</b>'; var x = c.get(roRow); return c.fmt ? c.fmt(roRow, x) : x == null ? '—' : fmt(x, c.n || 0); }) }), esc(mode === 'today' ? 'Today to ' + V.hm : dl(V.date)), null, true);
  // distributors
  var saF = S.ui.xaSa || '';
  var dr = (V.dist || []).filter(function (r) { return !saF || r.sa === saF; }).map(function (r) {
    var a = age(r), y = ydist[r.code], ya = y && mode === 'today' ? age(y) : null;
    return { code: r.code, name: tc(r.name), sa: cap(r.sa), a: a, bl: y && y.d ? (r.p || 0) / y.d : null, d8: ya && !ya.none ? a.b8 - ya.b8 : null };
  });
  var n8 = dr.filter(function (r) { return r.a.b8 > 0; }).length, n4 = dr.filter(function (r) { return r.a.b4 > 0; }).length;
  var dcols = ageCols([{ k: 'name', l: 'Distributor', fmt: function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(r.name) + '</a> <span class="muted small">' + esc(r.code) + '</span>'; } }, { k: 'sa', l: 'Sales area' }], mode === 'today' && D.yday ? 'yesterday’s final' : null);
  h += H.panel('Distributors — pending bookings by age', '<div class="toolbar">' + H.seg('xaSa', [['', 'All sales areas']].concat(SAS.map(function (s) { return [s, cap(s)]; })), saF) + '</div>' +
    A.tableBlock('xaDist', { title: 'Pending booking ageing — distributors ' + V.date + ' ' + V.hm, file: 'LLRO_booking_ageing_distributors_' + V.date, cols: dcols, rows: dr, sort: { k: 'b8', dir: 'desc' }, stick: true }),
    dr.length + ' distributors · ' + n8 + ' with bookings over 7 days old · ' + n4 + ' with bookings 4 days or older. Sorted by over 7 days.', null, true);
  // through today, and day by day
  if (mode === 'today' && D.today.trend && D.today.trend.length > 1) {
    var tr = D.today.trend.filter(function (t) { return t.ro && t.ro.b8 != null; });
    if (tr.length > 1) h += H.panel('Through today — Lucknow RO', A.lines([{ name: '4–7 days', color: '#e5862a', pts: tr.map(function (t) { return { x: t.hm, y: t.ro.b47 }; }), w: 2.6 }, { name: 'Over 7 days', color: '#b3261e', pts: tr.map(function (t) { return { x: t.hm, y: t.ro.b8 }; }), w: 3 }], { h: 220, xf: function (x) { return x; } }), 'Each hourly mail');
  }
  var days = (D.days || []).filter(function (x) { return x.ro && x.ro.b8 != null; });
  if (days.length) {
    h += H.panel('Day by day — Lucknow RO at the end of each day', (days.length > 1 ? A.lines([{ name: '1–3 days', color: '#f2c46b', pts: days.map(function (x) { return { x: x.date, y: x.ro.b13 }; }), w: 2 }, { name: '4–7 days', color: '#e5862a', pts: days.map(function (x) { return { x: x.date, y: x.ro.b47 }; }), w: 2.6 }, { name: 'Over 7 days', color: '#b3261e', pts: days.map(function (x) { return { x: x.date, y: x.ro.b8 }; }), w: 3 }], { h: 240 }) : '') +
      A.tableBlock('xaDays', { search: false, title: 'Pending booking ageing — day by day', file: 'LLRO_booking_ageing_days', cols: [{ k: 'date', l: 'Day', fmt: function (r) { return esc(dl(r.date)) + (r.hm && r.hm !== '24:00' ? ' <span class="muted small">to ' + esc(r.hm) + '</span>' : ''); } }, { k: 'p', l: 'Pending', num: true, n: 0 }, { k: 'b13', l: '1–3 days', num: true, n: 0 }, { k: 'b47', l: '4–7 days', num: true, n: 0 }, { k: 'b8', l: 'Over 7 days', num: true, n: 0 }, { k: 'pc8', l: '% over 7 days', num: true, n: 1, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } }].concat(SAS.map(function (sa) { return { k: 's' + sa, l: cap(sa) + ' >7 d', num: true, n: 0 }; })),
        rows: days.slice().reverse().map(function (x) { var o = { date: x.date, hm: x.hm, p: x.ro.p, b13: x.ro.b13, b47: x.ro.b47, b8: x.ro.b8, pc8: x.ro.p ? x.ro.b8 / x.ro.p * 100 : null }; SAS.forEach(function (sa) { o['s' + sa] = x.sa && x.sa[sa] ? x.sa[sa].b8 : null; }); return o; }) }), null, null, true);
  }
  // all India
  if (V.india && V.india.length) {
    var ir = V.india.map(function (x) { return { ro: tc(x.ro), zone: tc(String(x.zone || '').replace(/^LPG\s*-\s*/i, '')), home: /lucknow/i.test(x.ro), a: age(x) }; }).filter(function (x) { return x.a && !x.a.none && x.a.p; });
    var byP = ir.slice().sort(function (a, b) { return a.a.pc8 - b.a.pc8; }); byP.forEach(function (x, i) { x.rk = i + 1; });
    var me = ir.filter(function (x) { return x.home; })[0];
    h += H.panel('All India — every RO by share over 7 days', A.tableBlock('xaIndia', { title: 'Pending booking ageing — all ROs ' + V.date + ' ' + V.hm, file: 'Booking_ageing_all_ROs_' + V.date, stick: true,
      cols: [{ k: 'rk', l: 'Rank', num: true, n: 0 }, { k: 'ro', l: 'RO' }, { k: 'zone', l: 'Zone' }, { k: 'p', l: 'Pending', num: true, n: 0, get: function (r) { return r.a.p; } }, { k: 'b4', l: '4 days and older', num: true, n: 0, get: function (r) { return r.a.b4; } }, { k: 'b8', l: 'Over 7 days', num: true, n: 0, get: function (r) { return r.a.b8; } }, { k: 'pc4', l: '% 4+ days', num: true, n: 1, get: function (r) { return r.a.pc4; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } }, { k: 'pc8', l: '% over 7 days', num: true, n: 1, get: function (r) { return r.a.pc8; }, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } }],
      rows: byP, sort: { k: 'rk', dir: 'asc' }, rowCls: function (r) { return r.home ? 'x-home' : /north central/i.test(r.zone) ? 'x-zone' : ''; } }),
      me ? 'Lucknow RO is ' + me.rk + ' of ' + byP.length + ' ROs (1 = the smallest share of bookings over 7 days old).' : null, null, true);
  }
  h += '<p class="x-note">"Booked today" = booked since midnight and still pending (the mail gives the age of the older bookings day by day: 1 day … 7 days, over 7 days). The daily ageing report with 8–14, 15–21 and over 21 days is under “Pending booking report”.</p>';
  return h;
};

var GROUPS = [
  ['overview', 'Overview', 'overview', [['overview', 'Summary'], ['aop', 'Targets (AOP)']], 'Summary'],
  ['xSa', 'Sales areas', 'sa', [['xSa', 'Sales areas side by side']], 'Summary'],
  ['live', 'Live today', 'kpi', [['live', 'Live today']], 'Summary'],
  ['xDom', 'Domestic 14.2 kg', 'sales', [['xDom', 'Domestic 14.2 kg']], 'Sales'],
  ['x5d', '5 kg domestic', 'sales', [['x5d', '5 kg domestic']], 'Sales'],
  ['xNd', 'ND packed', 'sales', [['xNd', 'ND packed sales']], 'Sales'],
  ['x19', '19 kg ND', 'sales', [['x19', '19 kg ND']], 'Sales'],
  ['xFtl', '5 kg FTL', 'sales', [['xFtl', '5 kg FTL']], 'Sales'],
  ['xFtr', '5 kg FTR', 'sales', [['xFtr', '5 kg FTR']], 'Sales'],
  ['xNavya', 'HP Navya', 'navya', [['xNavya', 'New connections'], ['xNvNd', 'ND sales'], ['xNvDom', 'Domestic sales'], ['navya', 'Today & month targets']], 'Sales'],
  ['sales', 'All products', 'trends', [['sales', 'All products']], 'Sales'],
  ['xRefill', 'Refill sales', 'trends', [['xRefill', 'Refill sales']], 'Sales'],
  ['xStock', 'Stock position', 'book', [['xStock', 'Stock with distributors'], ['cyl', 'Cylinder stock report']], 'Stock'],
  ['rec', 'Stock recovery', 'rec', [['rec', 'Stock recovery']], 'Stock'],
  ['xAge', 'Bookings & ageing', 'book', [['xAge', 'Ageing — live'], ['booking', 'Booking status'], ['book', 'Bookings & stock'], ['repPb', 'Pending booking report']], 'Stock'],
  ['xEkyc', 'e-KYC', 'ekyc', [['xEkyc', 'Performance'], ['ekyc', 'Coverage & pending'], ['repEkyc', 'Distributor report']], 'Customers & safety'],
  ['xMi', 'MI & safety', 'mi', [['xMi', 'Performance'], ['mi', 'Coverage & exceptions'], ['repMi', 'Distributor report']], 'Customers & safety'],
  ['dac', 'Deliveries & DAC', 'dac', [['dac', 'Deliveries & DAC']], 'Customers & safety'],
  ['digital', 'HP Pay & digital', 'digital', [['digital', 'HP Pay & digital']], 'Customers & safety'],
  ['xArb', 'ARB', 'arb', [['xArb', 'Performance'], ['arb', 'Orders, hose & vendors'], ['arbstk', 'Stock by item']], 'ARB'],
  ['cmp', 'Zone & All-India', 'national', [['cmp', 'RO comparison'], ['tracker', 'Market share (LPG Tracker)']], 'Comparison'],
  ['xDist', 'Distributors', 'dist', [['xDist', 'Scorecard'], ['card', 'Report card']], 'Comparison'],
  ['insp', 'Inspection & MDG', 'insp', [['insp', 'Inspection status'], ['inspPlan', 'Inspection plan'], ['mdg', 'MDG cases'], ['mdgReg', 'MDG register'], ['inspRecon', 'Reports received'], ['distList', 'Distributor list'], ['mail', 'E-mail distributors']], 'Inspection'],
  ['admin', 'Setup', 'admin', [['admin', 'Upload & setup', 1], ['checks', 'Data checks'], ['builder', 'Report builder']], 'Owner']
];
var GI = {}, OF = {};
GROUPS.forEach(function (g) { GI[g[0]] = { id: g[0], label: g[1], icon: g[2], sub: g[3] }; g[3].forEach(function (s) { OF[s[0]] = g[0]; A.PAGE_TITLE[s[0]] = g[1] + (g[3].length > 1 ? ' · ' + s[1] : ''); }); if (A.ICON && !A.ICON[g[0]]) A.ICON[g[0]] = A.ICON[g[2]] || A.ICON.kpi; });
if (A.ICON) { A.ICON.xArb = A.ICON.arb; ['xDom', 'x5d', 'xNd', 'x19', 'xFtl', 'xFtr'].forEach(function (k) { A.ICON[k] = A.ICON.sales; }); A.ICON.xStock = A.ICON.cyl || A.ICON.book; A.ICON.xSa = A.ICON.sa || 'M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6'; A.ICON.xAge = 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'; }
var REDIRECT = { ask: 'overview', command: 'overview', kpi: 'overview', period: 'overview', trends: 'overview', sa: 'xSa', sadash: 'xSa', dist: 'xDist', national: 'cmp' };   // 20 Dec 2026: their own parts now live in the new tabs
/* ---------- 20 Dec 2026 (Tufiel "ok"): the older screens' own parts moved into the new tabs; the older screens go ----------
   Overview gets the day / month / FY table (KPI deep dive), the red flags of the day (Command centre), every parameter month by
   month (Period & history) and the positions at the start and end of the period (Trends). Zone & All-India gets the operational
   ranks of every RO (All-India & NCZ). Distributors gets the composite score, the quadrant and every distributor against AOP. */
var ORIG = { national: PAGES.national, kpi: PAGES.kpi, dist: PAGES.dist, trends: PAGES.trends };
function oldKids(page, keep) {
  if (!ORIG[page] || !S.V) return '';
  var html = ''; try { html = ORIG[page](); } catch (e) { return ''; }
  var box = document.createElement('div'); box.innerHTML = html;
  return [].filter.call(box.children, function (el) { try { return keep(el); } catch (e) { return false; } }).map(function (el) { return el.outerHTML; }).join('');
}
function h2Of(el) { var x = el.querySelector && el.querySelector('.ph h2'); return x ? x.textContent : ''; }
function redFlags() {
  var list = []; try { list = (A.insights ? A.insights() : []).filter(function (i) { return i.s === 'bad' || i.s === 'warn'; }).sort(function (a, b) { return (b.w || 0) - (a.w || 0); }).slice(0, 8); } catch (e) {}
  if (!list.length) return '';
  return H.panel('Red flags — ' + esc(dl(S.V.date)), '<ol class="x-flags">' + list.map(function (i) { return '<li class="' + i.s + '"><a href="#" data-go="' + esc(REDIRECT[i.go] || i.go || 'overview') + '"' + (i.m ? ' data-natmetric="' + esc(i.m) + '"' : '') + '>' + i.t + '</a></li>'; }).join('') + '</ol>', 'From the day’s all-India and distributor files: Lucknow’s weakest ranks and the sales areas and distributors that need a look.');
}
function ovMonthTable(P) {
  var a = fyS(P.T), mks = HI.monthsOf(a, P.T), ly = HI.monthsOf(lyOf(a), lyOf(P.T));
  if (!HI.need(P.mks.concat(mks, ly), S.page)) return H.panel('Month by month — every parameter', '<p class="x-empty">Reading the months of the year…</p>');
  var rows = []; OV.forEach(function (g) { g[1].forEach(function (k) { var m = M(k); if (!m) return; var r = { grp: g[0], k: k, m: m, name: sh(m), v: {} };
    mks.forEach(function (mk) { var f = mk + '-01', t = mEnd(f); if (t > P.T) t = P.T; r.v[mk] = sum(m, 'ro', HOME, f, t); });
    r.fy = sum(m, 'ro', HOME, a, P.T); r.ly = sum(m, 'ro', HOME, lyOf(a), lyOf(P.T)); r.g = growth(m, r.fy, r.ly); rows.push(r); }); });
  var cols = [{ k: 'grp', l: 'Area' }, { k: 'name', l: 'Parameter', fmt: function (r) { return '<a href="#" data-go="' + goOf(r.k) + '">' + esc(r.name) + '</a>' + (unit(r.m) ? ' <span class="muted small">' + esc(unit(r.m)) + '</span>' : ''); } }];
  mks.forEach(function (mk) { cols.push({ k: 'm' + mk, l: MON[+mk.slice(5, 7) - 1] + (mk === P.T.slice(0, 7) && P.T < mEnd(mk + '-01') ? '*' : ''), num: true, n: 1, get: function (r) { return r.v[mk]; }, fmt: function (r, x) { return fv(r.m, x); } }); });
  cols.push({ k: 'fy', l: 'FY to date', num: true, n: 1, get: function (r) { return r.fy; }, fmt: function (r, x) { return '<b>' + fv(r.m, x) + '</b>'; } }, { k: 'ly', l: 'Last year', num: true, n: 1, get: function (r) { return r.ly; }, fmt: function (r, x) { return fv(r.m, x); } },
    { k: 'g', l: 'Growth', num: true, n: 1, get: function (r) { return r.g; }, fmt: function (r, x) { return gtxt(r.m, x); }, cls: function (r, x) { return x == null ? '' : x > 0 ? 'x-up' : 'x-dn'; } });
  return H.panel('Month by month — every parameter, FY ' + a.slice(0, 4) + '-' + String(+a.slice(2, 4) + 1), A.tableBlock('xoMon', { search: false, title: 'Lucknow RO month by month FY ' + a.slice(0, 4), file: 'LLRO_month_by_month_' + a.slice(0, 4), cols: cols, rows: rows }), '* month to date · last year = the same days of last FY', null, true);
}
function positions(P) {
  if (!S.days || !S.days.length || P.F < S.days[0] || P.T > S.days[S.days.length - 1]) return '';
  S.ui.rgFrom = P.F; S.ui.rgTo = P.T;
  var html = oldKids('trends', function (el) { return el.matches('section.panel') && /^Lucknow RO — /.test(h2Of(el)); });
  if (!html) return '';
  var box = document.createElement('div'); box.innerHTML = html;
  [].forEach.call(box.querySelectorAll('tbody tr'), function (tr) { var c = tr.children; if (!c[2] || /^\s*—?\s*$/.test(c[2].textContent)) tr.remove(); });
  if (!box.querySelector('tbody tr')) return '';
  var t = box.querySelector('.ph h2'); if (t) t.textContent = 'Positions at the start and end of the period';
  var s = box.querySelector('.ph .sub'); if (s) s.textContent = 'Pending and stock figures on ' + dl(P.F) + ' (the day before) and ' + dl(P.T) + ', from the saved days. Flows are in the tables above.';
  return box.innerHTML;
}
var ovNew = PAGES.overview;
PAGES.overview = function () {
  var h = ovNew.apply(this, arguments); if (!/x-cards/.test(h)) return h;
  var P = period();
  return h + oldKids('kpi', function (el) { return el.matches('section.panel') && /day, month and FY/.test(h2Of(el)); }).replace('Lucknow RO — day, month and FY against last year and targets', 'Day, month and FY at a glance — against last year, targets and AOP')
    + redFlags() + ovMonthTable(P) + positions(P);
};
var cmpNew = PAGES.cmp;
PAGES.cmp = function () {
  var h = cmpNew.apply(this, arguments); if (!S.V) return h;
  var add = oldKids('national', function (el) { return !el.classList.contains('strip') && !el.classList.contains('note') && !el.classList.contains('setupbar'); });
  return add ? h + '<h3 class="x-h3">Operational measures — every RO on ' + esc(dl(S.V.date)) + '</h3><p class="x-note">DAC, backlog, e-KYC coverage, MI, HP Pay and more from the day’s all-India files: pick a measure, all India or NCZ; the scorecard ranks every RO on all of them.</p>' + add : h;
};
var distNew = PAGES.xDist;
PAGES.xDist = function () {
  var h = distNew.apply(this, arguments); if (!S.V) return h;
  var add = oldKids('dist', function (el) { return !el.classList.contains('strip') && !el.classList.contains('setupbar') && !/^(History|Distributor scorecard)/.test(h2Of(el)); });
  return add ? h + '<h3 class="x-h3">Composite score, quadrant and AOP pace — ' + esc(dl(S.V.date)) + '</h3>' + add : h;
};

// sub pages that were whole pages keep their own drawing; the sub-tab bar goes on top
GROUPS.forEach(function (g) { g[3].forEach(function (s) { var id = s[0]; if (/^(overview|sales|xNavya|xEkyc|xMi|xArb|cmp|xDist|brief|xDom|x5d|xNd|x19|xFtl|xFtr|xNvNd|xNvDom|xSa|xAge)$/.test(id) || !PAGES[id]) return; var orig = PAGES[id]; PAGES[id] = function () { return subBar(g[0]) + orig.apply(this, arguments); }; }); });
// the All-India page's "Open LPG Tracker" note is not needed inside the group
A.NAV.length = 0;
GROUPS.forEach(function (g) { var sec = A.NAV.filter(function (s) { return s[0] === g[4]; })[0]; if (!sec) { sec = [g[4], []]; A.NAV.push(sec); } sec[1].push([g[0], g[1]]); });
var origRender = A.renderPage;
A.renderPage = function () {
  if (REDIRECT[S.page]) S.page = REDIRECT[S.page];
  origRender.apply(this, arguments);
  var gid = OF[S.page] || S.page, rail = document.getElementById('rail');
  if (rail) [].forEach.call(rail.querySelectorAll('.nav[data-page]'), function (b) { if (b.dataset.page === gid) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  var bn = document.getElementById('bnav');
  if (bn && H.icon) bn.innerHTML = [['overview', 'Overview'], ['xDom', 'Domestic'], ['xNavya', 'Navya'], ['xStock', 'Stock'], ['more', 'More']].map(function (p) { return '<button type="button" ' + (p[0] === 'more' ? 'data-act="more"' : 'data-page="' + p[0] + '"') + (gid === p[0] ? ' aria-current="page"' : '') + '>' + H.icon(p[0] === 'more' ? 'more' : GI[p[0]].icon) + '<span>' + p[1] + '</span></button>'; }).join('');
};

/* ================= theme: warm by default, dark on request ================= */
(function () {
  var KEY = 'llro.theme';
  try { if (localStorage.getItem('llro.warm1') !== '1') { localStorage.setItem(KEY, 'warm'); localStorage.setItem('llro.warm1', '1'); } } catch (e) {}
  function apply() {
    var t = null; try { t = localStorage.getItem(KEY); } catch (e) {} if (t !== 'dark') t = 'warm';
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('themeBtn'); if (b) { b.setAttribute('aria-label', t === 'dark' ? 'Switch to the light look' : 'Switch to the dark look'); b.dataset.tip = t === 'dark' ? 'Light look' : 'Dark look'; }
    var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', t === 'dark' ? '#0b1116' : '#1b2a4a');
  }
  A.applyTheme = apply; apply();
  var btn = document.getElementById('themeBtn');
  if (btn) btn.onclick = function () { var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'warm' : 'dark'; try { localStorage.setItem(KEY, t); } catch (e) {} apply(); };
  if (!document.getElementById('x10Font')) { var l = document.createElement('link'); l.id = 'x10Font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&display=swap'; document.head.appendChild(l); }
})();

/* ================= distributor e-mail IDs by SAP code (20 Dec 2026: the official list; the old IDs are dropped) =================
   Every distributor's mailbox is <SAP code>@hpgas.hpcl.in; the copy goes to the sales area's LPG SO mailbox. */
var SO_MAIL = { ETAWAH: 'itaw.lpgso@hpcl.in', SITAPUR: 'stpr.lpgso@hpcl.in', KANPUR: 'kanp.lpgso@hpcl.in', JHANSI: 'jhsi.lpgso@hpcl.in', LUCKNOW: 'lko.lpgso@hpcl.in' };
function officialMail() {
  var M0 = S.settings && S.settings.master; if (!M0 || !M0.list || M0.x10) return;
  M0.list.forEach(function (r) { var c = String(r.code || '').replace(/^0+/, ''); if (/^\d{8}$/.test(c)) { r.email = c + '@hpgas.hpcl.in'; r.cc1 = SO_MAIL[r.sa] || ''; r.cc2 = ''; } else { r.email = ''; r.cc1 = SO_MAIL[r.sa] || ''; r.cc2 = ''; } });
  M0.x10 = 1;
}
A.officialMail = officialMail;
var origMail = PAGES.mail; if (origMail) PAGES.mail = function () { officialMail(); return origMail.apply(this, arguments); };
var origDl = PAGES.distList; if (origDl) PAGES.distList = function () { officialMail(); return origDl.apply(this, arguments); };
setInterval(officialMail, 5000); officialMail();

/* the older detail pages added their own "day, month and FY" and "History" blocks on top: the Performance tab now shows
   these (with last year's whole month), so they are dropped where a Performance tab exists */
['ekyc', 'mi', 'navya'].forEach(function (pg) { if (A.PAGE_KEYS) delete A.PAGE_KEYS[pg]; if (A.PH_KEYS) delete A.PH_KEYS[pg]; });
A.X10 = { period: period, figs: figs, M: M, GROUPS: GROUPS };
})(App);
