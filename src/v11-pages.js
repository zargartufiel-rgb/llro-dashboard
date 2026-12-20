/* ================= v11 (20 Dec 2026, Tufiel): sales areas side by side, live booking ageing ================= */

/* ---------- Sales areas — every parameter side by side ---------- */
var SAK = [['Sales', ['tot', 'dom', 'dom14c', 'dom5c', 'nd', 'k19', 'ftl5', 'ftr5', 'blk']], ['HP Navya', ['n10', 'n10n', 'nvNd', 'nvDom']], ['Customers & safety', ['ekyc', 'mi', 'hose']], ['ARB', ['arb', 'arbP', 'arbN']], ['Deliveries', ['ref', 'dacPct']], ['New connections & DBC', ['nc', 'dbc']]];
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
  h += H.panel('Growth month by month — the five sales areas', '<div class="x-mchips" data-xmgrp="xsaL">' + SAKEY.map(function (k) { var m = M(k); return m ? '<button type="button" data-xm="' + k + '" aria-pressed="' + (k === lm) + '">' + esc(sh(m)) + '</button>' : ''; }).join('') + '</div>' + saMonthLines(lmM, P),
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
      A.tableBlock('xaDays', { search: false, title: 'Pending booking ageing — day by day', file: 'LLRO_booking_ageing_days', cols: [{ k: 'date', l: 'Day', fmt: function (r) { return esc(dl(r.date)); } }, { k: 'p', l: 'Pending', num: true, n: 0 }, { k: 'b13', l: '1–3 days', num: true, n: 0 }, { k: 'b47', l: '4–7 days', num: true, n: 0 }, { k: 'b8', l: 'Over 7 days', num: true, n: 0 }, { k: 'pc8', l: '% over 7 days', num: true, n: 1, fmt: function (r, x) { return x == null ? '—' : fmt(x, 1) + '%'; } }].concat(SAS.map(function (sa) { return { k: 's' + sa, l: cap(sa) + ' >7 d', num: true, n: 0 }; })),
        rows: days.slice().reverse().map(function (x) { var o = { date: x.date, p: x.ro.p, b13: x.ro.b13, b47: x.ro.b47, b8: x.ro.b8, pc8: x.ro.p ? x.ro.b8 / x.ro.p * 100 : null }; SAS.forEach(function (sa) { o['s' + sa] = x.sa && x.sa[sa] ? x.sa[sa].b8 : null; }); return o; }) }), null, null, true);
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
