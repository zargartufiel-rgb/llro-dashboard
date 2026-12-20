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
function monthTable(P) {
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
    + redFlags() + monthTable(P) + positions(P);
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
