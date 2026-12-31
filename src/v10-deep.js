/* ================= product deep dives (20 Dec 2026, Tufiel: "separate tabs for each parameter, as detailed as before, every
   analysis downloadable") — Domestic, ND packed, 19 kg ND, 5 kg FTL, 5 kg FTR, HP Navya ND, HP Navya domestic.
   Sales from the history by SAP item code (MT and cylinders); stock from the day's distributor stock report; targets from the
   month targets (RO / SA) and the indent sheet's distributor targets (14.2 kg, 19 kg + Flame Plus). ================= */
function famItems(test) { var I = (HI.state.idx && HI.state.idx.items) || (window.Parse && Parse.ITEMS) || {}, out = []; for (var c in I) if (test(I[c])) out.push([c, I[c][3] || null, I[c][2]]); return out; }
var PRODS = {
  dom: { l: 'Domestic sales', short: 'Domestic', items: function () { return famItems(function (it) { return it[0] === '14' || it[0] === '5dom'; }); }, kpi: 'dom', main: 'MT', stock: '142', tg: [0], tgL: '14.2 kg', tgItems: ['0949036', 'R0949036'] },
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
function stk(sk, F) { var d = STK[sk], o = {}; if (!F || !d) return null; ['F', 'E', 'T', 'fl', 'ph', 'ex', 'rc', 'sh', 'snr'].forEach(function (k) { o[k] = d[k] && F[d[k]] != null ? +F[d[k]] : null; }); if (o.T == null && (o.F != null || o.E != null)) o.T = (o.F || 0) + (o.E || 0); return o; }
function distF(code) { var V = S.V; if (!V) return null; if (!V._x10dix) { V._x10dix = {}; V.dists.forEach(function (r) { V._x10dix[String(r.code).replace(/^0+/, '')] = r; }); } var r = V._x10dix[code]; return r ? r.F : null; }
function saF(sa) { return S.V && S.V.saF ? S.V.saF[sa] : null; }
/* average cylinders a day over the 30 days to the data date (for days of stock cover) */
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
  cards += '<div class="x-card"><div class="l">Average a day <span>cyl</span></div><div class="v">' + fv(mC, avg, 0) + '</div><div class="c">' + (fC.ly != null ? 'vs ' + fv(mC, fC.ly / P.days, 0) + ' a day ' + P.vs : '') + '</div><div class="s">' + (fC.perDay != null && fC.need > 0 ? '<span>Needed: ' + fv(mC, fC.perDay, 0) + ' a day for the ' + P.left + ' days left to match ' + P.vs + '</span>' : '') + '</div></div>';
  if (fT.cy != null && tot.cy) cards += '<div class="x-card"><div class="l">Share of Lucknow RO total LPG</div><div class="v">' + fmt(fT.cy / tot.cy * 100, 2) + '<small>%</small></div><div class="c">' + (fT.ly != null && tot.ly ? fmt(fT.ly / tot.ly * 100, 2) + '% ' + P.vs : '') + '</div></div>';
  var sk = P0.stock, sR = sk ? stk(sk, S.V && S.V.roF) : null;
  if (sR && sR.F != null) { var pdC = perDay30(mC, 'ro', HOME); cards += '<div class="x-card" data-go="xStock" style="cursor:pointer"><div class="l">' + esc(STK[sk].l) + ' stock with distributors <span>cyl · ' + esc(S.current ? ds(S.current) : '') + '</span></div><div class="v">' + fmt(sR.F, 0) + '<small>filled</small></div><div class="c">' + fmt(sR.E || 0, 0) + ' empty' + (sR.T != null ? ' · ' + fmt(sR.T, 0) + ' total' : '') + '</div><div class="s"><span>' + (pdC ? 'Cover ' + fmt(sR.F / pdC, 1) + ' days at the last 30 days’ sale' : '') + '</span></div></div>'; }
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
    var key = HOME + '|' + sa, c = figs(mC, 'sa', key, P), t = figs(mT, 'sa', key, P), s = sk ? stk(sk, saF(sa)) : null, pdC = s && s.F != null ? perDay30(mC, 'sa', key) : null;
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
  var roRow = { sa: 'RO', c: fC, t: fT, s: sR, nD: dists.length, nS: aCy, cover: sR && sR.F != null ? (function () { var x = perDay30(mC, 'ro', HOME); return x ? sR.F / x : null; })() : null };
  h += H.panel(esc(P0.short) + ' — sales areas in detail', A.tableBlock('xp' + pid + 'Sa', { search: false, title: P0.l + ' by sales area ' + P.label, file: 'LLRO_' + pid + '_SA_' + P.F + '_' + P.T, cols: saCols, rows: saRowsX, sort: { k: 'cyl', dir: 'desc' }, foot: saCols.map(function (c, i) { if (!i) return '<b>Lucknow RO</b>'; var x = c.get(roRow); return c.fmt ? c.fmt(roRow, x) : x == null ? '' : fmt(x, c.n || 0); }) }), null, null, true);
  // 3. distributors
  var saSel = S.ui['xp' + pid + 'DSa'] || '';
  var rows = dists.map(function (k) {
    var sa = distSa(k), c = figs(mC, 'dist', k, P), t = figs(mT, 'dist', k, P); if (c.cy == null && c.ly == null && c.lyFull == null) return null;
    var s = sk ? stk(sk, distF(k)) : null, pdC = s && s.F != null ? perDay30(mC, 'dist', k) : null, tg = distTarget(pid, k, P), tgC = P0.tgItems ? figs(pm(pid, 'cyl', P0.tgItems), 'dist', k, P).cy : c.cy;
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
    shown.length + ' distributors · click a name for the scorecard' + (P0.tg ? ' · targets from the indent sheet (' + esc(P0.tgL) + ' cylinders)' : '') + (sk ? ' · stock from the distributor stock report of ' + esc(S.current ? dl(S.current) : '') + '; cover = filled ÷ average sale of the last 30 days' : ''), null, true);
  // 4. growth bands
  var bandRows = SAS.concat(['RO']).map(function (sa) { var o = { sa: sa }; BANDS.forEach(function (b) { o[b[0]] = rows.filter(function (r) { return (sa === 'RO' || r.sa === sa) && r.band === b[0]; }).length; }); return o; });
  h += '<div class="x-g2">' + H.panel('Distributors by growth band', bandChart(bandRows), 'How many distributors grew or fell, by sales area') +
    H.panel('Biggest movers', movers(rows, mC), 'Change in cylinders against ' + P.vs) + '</div>';
  h += H.panel('Growth bands — counts', A.tableBlock('xp' + pid + 'Bd', { search: false, title: P0.l + ' growth bands ' + P.label, file: 'LLRO_' + pid + '_bands', cols: [{ k: 'sa', l: 'Sales area', get: function (r) { return r.sa === 'RO' ? 'Lucknow RO' : cap(r.sa); } }].concat(BANDS.map(function (b) { return { k: b[0], l: b[1], num: true, n: 0 }; })), rows: bandRows, rowCls: function (r) { return r.sa === 'RO' ? 'x-home' : ''; } }), null, null, true);
  // 5. day by day and month by month
  if (P.days <= 62) h += H.panel('Day by day — cylinders', dailyTable(pid, mC, P), 'Each day, each sales area · ' + esc(P.cmpName) + ' on the matching day', null, true);
  h += H.panel('Month by month — FY ' + esc(fyLab(P.T)) + ' against FY ' + esc(fyLab(lyOf(P.T))), monthTable(pid, mC, mT, P), 'Cylinders by sales area; last year in full months', null, true);
  h += '<p class="x-note">' + esc(P0.l) + '. Sales = SAP billing as read from Spotfire item-wise sales (' + P0.items().map(function (x) { return x[0]; }).join(', ') + '). ' + (P.cmpName === 'Last month' ? 'Compared with the same days of last month (nothing last year).' : 'Compared with the same days last year.') + ' Every table exports to Excel; “Download this analysis” puts all of them in one workbook.</p>';
  return h;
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
  var mSale = def[2] === 'dom' ? pm('dom', 'cyl', def[3]) : def[2] === 'k19' ? pm('k19', 'cyl') : cur === '5' ? { k: 's5', u: 'cyl', dec: 0, src: 'sf', f: function (o) { var t = 0, any = false; [['FTL5KG', 5], ['0948149', 5], ['R0948149', 5], ['0949109', 5], ['R0949109', 5]].forEach(function (x) { var v = o['i:' + x[0]]; if (v != null) { any = true; t += v * 1000 / x[1]; } }); return any ? t : null; } } :
    cur === '10' ? { k: 's10', u: 'cyl', dec: 0, src: 'sf', f: isum(['3223210', '10KGNAVYAFTLCOMP', '5141210', '0949210', 'FTLCOMP10KG'], 100) } : { k: 's47', u: 'cyl', dec: 0, src: 'sf', f: function (o) { var t = 0, any = false; ['3223042', '0948042', 'R0948042', 'R3223042'].forEach(function (c) { var v = o['i:' + c]; if (v != null) { any = true; t += v * 1000 / 47.5; } }); return any ? t : null; } };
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
  h += '<div class="x-g2">' + H.panel(esc(def[1]) + ' — filled stock by sales area', pairBars(saRows.map(function (r) { return { label: cap(r.sa), cy: r.F, ly: r.E, g: null }; }), { u: 'cyl', dec: 0 }).replace(/This period|Last year/g, function (x) { return x === 'This period' ? 'Filled' : 'Empty'; }), 'Thick bar = filled · thin bar = empty') +
    H.panel('Days of cover by sales area', pairBars(saRows.map(function (r) { return { label: cap(r.sa), cy: r.cov, ly: null, g: null }; }), { u: 'days', dec: 1 }), 'Filled ÷ average sale a day (last 30 days)') + '</div>';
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
    var wb = XLSX.utils.book_new(), used = {}, n = 0;
    [].forEach.call(document.querySelectorAll('#view [data-tid]'), function (blk) {
      var id = blk.dataset.tid, st = S.tables[id]; if (!st || !st.spec) return; var spec = st.spec, cols = spec.cols.filter(function (c) { return c.xl !== false; });
      var data = (st.rows || []).map(function (r) { return cols.map(function (c) { var v = c.xv ? c.xv(r) : (c.get ? c.get(r) : r[c.k]); if (typeof v === 'string') v = v.replace(/<[^>]+>/g, ''); return v == null ? '' : v; }); });
      var head = cols.map(function (c) { return String(c.l).replace(/<[^>]+>/g, ''); });
      var ws = A.makeSheet([{ title: spec.title || id, sub: 'Lucknow LPG RO · data date ' + (S.current || ''), head: head, rows: data, fmts: cols.map(function (c) { return c.n != null ? (c.n ? '#,##0.' + '0'.repeat(c.n) : '#,##0') : null; }) }]);
      var nm = String(spec.title || id).replace(/[\\\/\?\*\[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || ('Sheet ' + (n + 1)); var base = nm, i = 2; while (used[nm.toLowerCase()]) nm = base.slice(0, 26) + ' ' + (i++); used[nm.toLowerCase()] = 1;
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
PAGES.x19 = function () { return subBar('x19') + deep('k19'); };
PAGES.xFtl = function () { return subBar('xFtl') + deep('ftl5'); };
PAGES.xFtr = function () { return subBar('xFtr') + deep('ftr5'); };
PAGES.xNvNd = function () { return subBar('xNavya') + deep('nvNd'); };
PAGES.xNvDom = function () { return subBar('xNavya') + deep('nvDom'); };

