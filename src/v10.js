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
  o.mks = P.mks.concat(HI.monthsOf(pm0, mEnd(pm0)));
  return o;
}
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
function srcGap(m, P) { var to = srcTo(m.src === 'sf' ? 'sfy' : m.src); return to && to < P.T ? '<p class="note warn">' + esc(sh(m)) + ': figures only up to ' + esc(dl(to)) + ' — the days after that are not in yet, so this period is short against last year.</p>' : ''; }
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
function niceMax(x) { if (!(x > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log10(x))), r = x / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p; }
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
    s += '<text x="' + (Math.max(X(it.cy || 0), X(it.ly || 0), it.t != null ? X(it.t) : 0) + 6) + '" y="' + (y + 33) + '" style="font-weight:650;fill:' + (it.g == null ? 'var(--muted)' : it.g >= 0 ? 'var(--good)' : 'var(--bad)') + '">' + gtxt(m, it.g) + '</text></g>';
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
  var a = [], b = [], acc = 0, accL = 0, d = P.F, i = 0;
  while (d <= P.T) { acc += dayV(m, 'ro', HOME, d) || 0; var pd0 = add(P.lyF, i); if (pd0 <= P.lyFullT) accL += dayV(m, 'ro', HOME, pd0) || 0; a.push({ x: d, y: acc }); b.push({ x: d, y: accL }); d = add(d, 1); i++; }
  return A.lines([{ name: 'Last month, same days', color: 'var(--lyc)', pts: b, w: 2.4 }, { name: 'This month', color: 'var(--cy)', pts: a, w: 3 }], { h: 240 });
}
function dailyPct(m, P) {
  var pts = [], ly = [], d = P.F; if (P.days > 70) return monthCols(m, P);
  while (d <= P.T) { pts.push({ x: d, y: dayV(m, 'ro', HOME, d) }); ly.push({ x: d, y: dayV(m, 'ro', HOME, lyOf(d)) }); d = add(d, 1); }
  return A.lines([{ name: 'Last year', color: 'var(--lyc)', pts: ly, w: 2 }, { name: 'This period', color: 'var(--cy)', pts: pts, w: 3 }], { h: 230, zero: false, yf: function (x) { return fmt(x, 1) + '%'; } });
}
function monthCols(m, P) {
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
  var bar = '', s1 = '', s2 = '';
  if (!isPct(m) && f.cy != null && (f.lyFull || f.tFull)) {
    var ref = Math.max(f.lyFull || 0, f.tFull || 0, f.cy) || 1, w = Math.min(100, f.cy / ref * 100);
    bar = '<div class="bar"><i style="width:' + w.toFixed(1) + '%"></i>' + (f.tFull ? '<b style="left:' + Math.min(100, f.tFull / ref * 100).toFixed(1) + '%" title="Target for the ' + esc(P.fullLab) + '"></b>' : '') + '</div>';
  }
  if (P.partial && f.lyFull != null) s1 = '<span>' + (P.cmpName === 'Last month' ? 'Last month in full' : 'LY ' + esc(P.fullLab)) + ' <b>' + fv(m, f.lyFull) + '</b></span>';
  if (f.t != null) s2 = '<span>Target ' + fv(m, f.t) + ' · ' + achTxt(f.ach) + '</span>';
  var need = f.perDay != null && f.need > 0 ? '<div class="s"><span>To match ' + (P.cmpName === 'Last month' ? 'last month' : 'LY ' + esc(P.fullLab)) + ': ' + fv(m, f.perDay, f.perDay < 10 ? m.dec : 0) + '/day for ' + P.left + ' days</span></div>' : '';
  return '<div class="x-card' + (on ? ' on' : '') + '" data-xm="' + m.k + '"><div class="l">' + esc(sh(m)) + (unit(m) ? ' <span>' + esc(unit(m)) + '</span>' : '') + '</div>' +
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
  var saFig = {}; SAS.forEach(function (sa) { saFig[sa] = sum(m, 'sa', HOME + '|' + sa, P.lyF, P.lyT); });
  return homeDists().filter(function (k) { return !saF || distSa(k) === saF; }).map(function (k) {
    var sa = distSa(k), lyv = sum(m, 'dist', k, P.lyF, P.lyT), share = sa && saFig[sa] && lyv != null && !isPct(m) ? { sa: sa, share: lyv / saFig[sa] } : { sa: sa, share: null };
    return { code: k, name: distName(k), sa: sa, f: figs(m, 'dist', k, P, share) };
  }).filter(function (r) { return r.f.cy != null || r.f.ly != null; });
}
function distTable(m, P, id) {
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
  var cur = S.ui.xcM; if (CMP.indexOf(cur) < 0) cur = 'ekyc'; var m = M(cur);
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
  var keyM = ['tot', 'ekyc', 'mi', 'arb', 'n10'];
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
var OV = [['Sales (MT)', ['tot', 'dom', 'nd', 'blk', 'k19', 'k5nd']], ['HP Navya', ['n10', 'n10n', 'nvNd']], ['Customers & safety', ['ekyc', 'mi', 'hose']], ['ARB (₹ lakh)', ['arb', 'arbP']], ['Deliveries', ['ref', 'dacPct']], ['New connections & DBC', ['nc', 'dbc']]];
PAGES.overview = function () {
  var P = period(); if (!ready(P)) return subBar('overview') + loading(P);
  var h = subBar('overview') + periodBar(P) + errNote();
  var top = ['tot', 'dom', 'nd', 'n10', 'ekyc', 'mi'];
  h += '<div class="x-cards">' + top.map(function (k) { return card(M(k), figs(M(k), 'ro', HOME, P), P, false).replace('data-xm=', 'data-go="' + goOf(k) + '" data-xmk='); }).join('') + card(M('arb'), figs(M('arb'), 'ro', HOME, P), P, false).replace('data-xm=', 'data-go="xArb" data-xmk=') + '</div>';
  // scorecard: every parameter, one line each
  var rows = []; OV.forEach(function (g) { g[1].forEach(function (k) { var m = M(k); if (m) rows.push({ grp: g[0], k: k, m: m, name: sh(m), f: figs(m, 'ro', HOME, P) }); }); });
  var cols = [{ k: 'grp', l: 'Area', get: function (r) { return r.grp; } }, { k: 'name', l: 'Parameter', fmt: function (r) { return '<a href="#" data-go="' + goOf(r.k) + '">' + esc(r.name) + '</a>' + (unit(r.m) ? ' <span class="muted small">' + esc(unit(r.m)) + '</span>' : ''); } },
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
    if (P.partial && f.perDay != null && f.need > 0) s += ' To reach last year’s ' + P.fullLab + ': ' + fv(m, f.perDay, f.perDay < 10 ? m.dec : 0) + u + ' a day for the ' + P.left + ' days left.';
    out.push({ s: s, bad: f.g < 0 });
  });
  // distributors with the largest domestic fall
  var m = M('dom'), rows = distRows(m, P).filter(function (r) { return r.f.cy != null && r.f.ly; }).map(function (r) { r.d = r.f.cy - r.f.ly; return r; }).sort(function (a, b) { return a.d - b.d; });
  if (rows.length) out.push({ s: '<b>Domestic — largest falls:</b> ' + rows.slice(0, 5).map(function (r) { return '<a href="#" data-xdist="' + esc(r.code) + '">' + esc(tc(r.name)) + '</a> (' + fv(m, r.d) + ' MT)'; }).join(', ') + '.', bad: true });
  if (!out.length) return '';
  return H.panel('What the numbers say', '<ul class="x-ins">' + out.map(function (o) { return '<li class="' + (o.bad ? 'b' : 'g') + '">' + o.s + '</li>'; }).join('') + '</ul>', esc(P.label));
}
function goOf(k) { var m = M(k); if (!m) return 'overview'; if (/^(n10|n10n|n10d|nvNd|nvDom|k10)$/.test(k)) return 'xNavya'; if (k === 'ekyc') return 'xEkyc'; if (/^arb/.test(k)) return 'xArb'; if (/^(mi|hose|insp)$/.test(k)) return 'xMi'; if (m.src === 'sf') return 'sales'; if (/^(ref|dacPct|bk|dc|otp|pay)$/.test(k)) return 'dac'; return 'cmp'; }
function arbCard() {
  var F = S.V && S.V.roF; if (!F || F.arbFy == null) return '';
  var ly = F.arbFyLy, g = ly ? (F.arbFy - ly) / ly * 100 : null;
  return '<div class="x-card" data-go="arb" style="cursor:pointer"><div class="l">ARB ORC <span>₹ lakh · FY to date</span></div><div class="v">' + fmt(F.arbFy / 1e5, 2) + '</div><div class="c">' + (g != null ? chip({ u: '' }, g) + ' vs ' + fmt(ly / 1e5, 2) + ' last year' : 'From the ARB portal + plant hose') + '</div><div class="s"><span>This month ₹' + (F.arbM != null ? fmt(F.arbM / 1e5, 2) : '—') + ' lakh</span><span>' + (F.arbFyOrders != null ? fmt(F.arbFyOrders, 0) + ' orders' : '') + '</span></div></div>';
}

/* ================= the one-page morning brief (A4, printable; 20 Dec 2026 — draft for Tufiel's approval, not mailed) =================
   Month to date against the same days last year, last year's whole month and the target; the sales areas; Lucknow in NCZ and
   India; what moved. Opened as page "brief" (not in the menu); the data server can print it to PDF the same way. */
var BR = [['Sales', [['tot', 1], ['dom', 1], ['nd', 1], ['k19', 1], ['k5nd', 2]]], ['HP Navya', [['n10', 0], ['nvNd', 0]]], ['Customers & safety', [['ekyc', 0], ['mi', 0]]], ['ARB', [['arb', 2]]], ['Deliveries', [['ref', 0], ['dacPct', 1]]]];
PAGES.brief = function () {
  var P = period(), PN = prevMonthMode(P); if (!HI.need(PN.mks, S.page)) return loading(P);
  var row = function (k, dec) {
    var m = M(k), useP = /^(n10|nvNd)$/.test(k) ? PN : P, f = figs(m, 'ro', HOME, useP), q = useP !== P;
    return '<tr><td>' + esc(sh(m)) + (unit(m) ? ' <i>' + esc(unit(m)) + '</i>' : '') + (q ? ' <i>vs last month</i>' : '') + '</td><td class="n b">' + fv(m, f.cy, dec) + '</td><td class="n">' + fv(m, f.ly, dec) + '</td><td class="n ' + (f.g == null ? '' : f.g >= 0 ? 'up' : 'dn') + '">' + (f.g == null ? '—' : gtxt(m, f.g)) + '</td><td class="n">' + (P.partial ? fv(m, f.lyFull, dec) : '') + '</td><td class="n">' + (f.tFull != null ? fv(m, f.tFull, dec) : '—') + '</td><td class="n">' + (f.ach != null ? '<span class="x-ach ' + achCls(f.ach) + '">' + fmt(f.ach, 0) + '%</span>' : '—') + '</td></tr>';
  };
  var h = '<div class="x-brief"><header><div><b>Lucknow LPG Regional Office</b><span>HPCL · North Central Zone</span></div><div class="t"><b>Daily performance brief</b><span>' + esc(P.label) + ' · ' + esc(dl(P.F)) + ' – ' + esc(dl(P.T)) + ' · against the same days last year</span></div></header>';
  h += '<table class="bt"><thead><tr><th>Parameter</th><th>Month to date</th><th>Last year<br>same days</th><th>Growth</th><th>Last year<br>' + esc(P.fullLab) + '</th><th>Month<br>target</th><th>Ach. of<br>pro-rata</th></tr></thead><tbody>';
  BR.forEach(function (g) { h += '<tr class="g"><td colspan="7">' + esc(g[0]) + '</td></tr>'; g[1].forEach(function (x) { if (M(x[0])) h += row(x[0], x[1]); }); });
  h += '</tbody></table>';
  // sales areas
  var hk = [['dom', 'Domestic'], ['nd', 'ND packed'], ['k5nd', '5 kg FTL+FTR'], ['ekyc', 'e-KYC'], ['mi', 'MI'], ['arb', 'ARB ORC'], ['n10', 'Navya NC']];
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
  var ins = insights(P, ['dom', 'nd', 'ekyc', 'mi']).replace(/^[\s\S]*?<ul class="x-ins">/, '<ul class="x-ins">').replace(/<\/ul>[\s\S]*$/, '</ul>');
  h += '<h3>What moved</h3>' + ins.replace(/<a [^>]*>/g, '').replace(/<\/a>/g, '');
  h += '<footer>Sources: Spotfire item-wise sales (SAP billing), HP Gas web (Vitran, NC release, MI), ARB portal + plant hose billing. Figures up to ' + esc(dl(P.T)) + '. Full detail: LLRO Dashboard.</footer></div>';
  return h;
};

/* ================= menu ================= */
var GROUPS = [
  ['overview', 'Overview', 'overview', [['overview', 'Summary'], ['aop', 'Targets (AOP)']]],
  ['sales', 'Sales', 'sales', [['sales', 'Sales']]],
  ['xNavya', 'HP Navya', 'navya', [['xNavya', 'Performance'], ['navya', 'Today & month targets']]],
  ['xEkyc', 'e-KYC', 'ekyc', [['xEkyc', 'Performance'], ['ekyc', 'Coverage & pending'], ['repEkyc', 'Distributor report']]],
  ['xMi', 'MI & safety', 'mi', [['xMi', 'Performance'], ['mi', 'Coverage & exceptions'], ['repMi', 'Distributor report']]],
  ['arb', 'ARB', 'arb', [['xArb', 'Performance'], ['arb', 'Orders, hose & vendors'], ['arbstk', 'Stock by item']]],
  ['cmp', 'Zone & All-India', 'national', [['cmp', 'RO comparison'], ['tracker', 'Market share (LPG Tracker)']]],
  ['xDist', 'Distributors', 'dist', [['xDist', 'Scorecard'], ['card', 'Report card']]],
  ['live', 'Operations', 'book', [['live', 'Live today'], ['booking', 'Booking status'], ['book', 'Bookings & stock'], ['dac', 'Deliveries & DAC'], ['digital', 'HP Pay & digital'], ['cyl', 'Cylinder stock'], ['rec', 'Stock recovery'], ['repPb', 'Pending bookings']]],
  ['insp', 'Inspection & MDG', 'insp', [['insp', 'Inspection status'], ['inspPlan', 'Inspection plan'], ['mdg', 'MDG cases'], ['mdgReg', 'MDG register'], ['inspRecon', 'Reports received'], ['distList', 'Distributor list'], ['mail', 'E-mail distributors']]],
  ['admin', 'Setup', 'admin', [['admin', 'Upload & setup', 1], ['checks', 'Data checks'], ['builder', 'Report builder']]]
];
var GI = {}, OF = {};
GROUPS.forEach(function (g) { GI[g[0]] = { id: g[0], label: g[1], icon: g[2], sub: g[3] }; g[3].forEach(function (s) { OF[s[0]] = g[0]; A.PAGE_TITLE[s[0]] = g[1] + (g[3].length > 1 ? ' · ' + s[1] : ''); }); if (A.ICON && !A.ICON[g[0]]) A.ICON[g[0]] = A.ICON[g[2]] || A.ICON.kpi; });
if (A.ICON) A.ICON.xArb = A.ICON.arb;
var REDIRECT = { command: 'overview', ask: 'overview', kpi: 'overview', sa: 'overview', dist: 'xDist', national: 'cmp', period: 'overview', trends: 'overview', sadash: 'overview' };
// sub pages that were whole pages keep their own drawing; the sub-tab bar goes on top
GROUPS.forEach(function (g) { g[3].forEach(function (s) { var id = s[0]; if (/^(overview|sales|xNavya|xEkyc|xMi|xArb|cmp|xDist|brief)$/.test(id) || !PAGES[id]) return; var orig = PAGES[id]; PAGES[id] = function () { return subBar(g[0]) + orig.apply(this, arguments); }; }); });
// the All-India page's "Open LPG Tracker" note is not needed inside the group
A.NAV.length = 0;
A.NAV.push(['Lucknow LPG RO', GROUPS.slice(0, 9).map(function (g) { return [g[0] === 'arb' ? 'xArb' : g[0], g[1]]; })]);
A.NAV.push(['Inspection', [['insp', 'Inspection & MDG']]]);
A.NAV.push(['Owner', [['admin', 'Setup']]]);
var origRender = A.renderPage;
A.renderPage = function () {
  if (REDIRECT[S.page]) S.page = REDIRECT[S.page];
  origRender.apply(this, arguments);
  var gid = OF[S.page] || S.page; if (gid === 'arb') gid = 'xArb'; var rail = document.getElementById('rail');
  if (rail) [].forEach.call(rail.querySelectorAll('.nav[data-page]'), function (b) { if (b.dataset.page === gid) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  var bn = document.getElementById('bnav');
  if (bn && H.icon) bn.innerHTML = [['overview', 'Overview'], ['sales', 'Sales'], ['xNavya', 'Navya'], ['xDist', 'Distributors'], ['more', 'More']].map(function (p) { return '<button type="button" ' + (p[0] === 'more' ? 'data-act="more"' : 'data-page="' + p[0] + '"') + (gid === p[0] ? ' aria-current="page"' : '') + '>' + H.icon(p[0] === 'more' ? 'more' : GI[p[0]].icon) + '<span>' + p[1] + '</span></button>'; }).join('');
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
['ekyc', 'mi', 'navya', 'dist', 'sa', 'kpi', 'national'].forEach(function (pg) { if (A.PAGE_KEYS) delete A.PAGE_KEYS[pg]; if (A.PH_KEYS) delete A.PH_KEYS[pg]; });
A.X10 = { period: period, figs: figs, M: M, GROUPS: GROUPS };
})(App);
