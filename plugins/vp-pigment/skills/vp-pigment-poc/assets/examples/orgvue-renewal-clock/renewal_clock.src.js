(function () {
  'use strict';
  // Orgvue renewal clock. Source of truth: specs/orgvue/frames/renewal-clock/renewal_clock.src.js
  // The next 12 months of renewals on a clock face: one dot per contract, in its region's ring, sized by ARR,
  // coloured by the renewal view. Click a contract to preview a different view and save it to the forecast.
  var root = document.getElementById('app');
  if (root.__cleanup) root.__cleanup();
  root.innerHTML = '';
  root.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;overflow:hidden;';
  var SDK = window.PigmentSDK;
  var disposed = false, timers = [], subs = {}, listeners = [], ro = null, tip = null;
  var USD = '$', DASH = '–';

  // ---------- BRAND ----------
  var C = { purple: '#482A7D', purple2: '#7A5BB8', purple3: '#B9A6E0', purpleSoft: '#F0EBF8', ink: '#1F1533', mut: '#6A6380', line: '#E5E0EE', bg: '#F6F4FA', white: '#FFFFFF',
    coral: '#EA5D5F', coralSoft: '#FDE3E3', coralInk: '#C2373A', amber: '#E8A200', amberInk: '#8A5A00', green: '#22B07D', greenInk: '#0E7A52' };
  var FONT = "Inter, 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";
  // The real Orgvue wordmark (paths from orgvue.com): the mark in coral, the word in `fill`
  function logo(h, fill) {
    var w = Math.round(h * 10792 / 2556);
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 10792 2556" role="img" aria-label="Orgvue">' +
      '<path fill="' + C.coral + '" d="m9695 612-299 187c69 124 108 267 108 418 0 152-39 294-108 418l299 187 956-552c41-24 41-82 0-106l-956-552zm-159-92L8768 77c-31-18-70-6-85 26-41 82-78 167-110 253-99 268-153 558-153 861l1116-697z"/>' +
      '<path fill="' + C.coral + '" d="M8420 1216c0 303 54 593 153 861 32 87 69 171 110 253 16 32 55 43 85 26l768-443-1116-697z"/>' +
      '<path fill="' + fill + '" d="M7299 832c173 0 294 102 324 269h-637c33-173 146-269 313-269zm19 755c-173 0-302-110-332-286h994l3-69c0-409-283-695-689-695-393 0-670 280-670 678 0 395 288 681 692 681 263 0 481-134 609-371l-312-104c-55 102-165 165-294 165zm-6503 0c-203 0-340-148-340-368 0-222 137-368 343-368 209 0 338 143 338 373 0 211-140 362-340 362zm3-1049c-412 0-695 277-695 681 0 395 288 678 689 678 390 0 695-294 695-667 0-401-288-692-689-692zm5326 849c0 135-77 217-206 217-126 0-211-96-211-239V582h-349v804c0 168 44 288 135 371 99 91 250 140 426 140 168 0 310-47 412-132 104-88 143-192 143-379V582h-349v804zm-1556-47-280-758h-362l458 1271h360l464-1271h-357zm-1186 129c-63 74-162 118-264 118-200 0-343-157-343-376 0-211 140-362 340-362 88 0 176 38 239 99 63 66 93 159 93 297 0 96-25 176-66 225zm71-730c-110-140-233-200-412-200-382 0-637 277-637 689 0 387 253 670 601 670 184 0 332-71 448-217v129c0 239-134 376-368 376-159 0-280-55-393-176l-217 220c173 170 376 253 623 253 217 0 404-69 527-192 121-118 170-269 170-530V583h-343v156zM2111 599c-52 38-77 77-113 170V582h-349v1271h349v-612c0-121 11-176 52-233 49-71 137-115 233-115 19 0 47 3 74 5V541c-19-3-33-3-41-3-77 0-151 22-206 60z"/></svg>';
  }

  // ---------- STATE ----------
  // ren[version][contract] = { region, month, arr, am, ovr, pct }; plan[version] = [{ m, y }]; prev['version|contract'] = previewed %
  var S = { ren: {}, am: {}, plan: {}, regions: [], versions: [], V: null, sel: null, prev: {}, saving: false, toast: null, loaded: {}, errors: {}, partial: false, drag: false };
  var MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function nz(v) { return isNum(v) ? v : null; }
  function lab(x) { return typeof x === 'string' ? x : (x && typeof x === 'object' && typeof x.name === 'string' ? x.name : ''); }
  function timer(fn, ms) { var t = setTimeout(function () { if (!disposed) fn(); }, ms); timers.push(t); return t; }
  function on(el, ev, fn, cap) { el.addEventListener(ev, fn, cap); listeners.push([el, ev, fn, cap]); }
  function commas(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function money(v) { if (!isNum(v)) return DASH; return (v < 0 ? '-' : '') + USD + commas(Math.abs(v).toFixed(0)); }
  function mshort(v) { if (!isNum(v)) return DASH; var a = Math.abs(v), s = a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : a.toFixed(0); return (v < 0 ? '-' : '') + USD + s; }
  function pct(v) { return isNum(v) ? Math.round(v * 100) + '%' : DASH; }
  function MKEY(s) { var m = /^([A-Za-z]{3})\w*\s+(\d{2,4})$/.exec(s || ''); if (!m) return 0; var y = +m[2]; if (y < 100) y += 2000; var i = MN.indexOf(m[1].charAt(0).toUpperCase() + m[1].slice(1, 3).toLowerCase()); return i < 0 ? 0 : y * 12 + i; }
  function MLAB(k) { return MN[k % 12] + ' ' + String(Math.floor(k / 12) % 100).padStart(2, '0'); }

  // ---------- data ----------
  var renderQueued = false;
  function scheduleRender() { if (renderQueued || disposed) return; renderQueued = true; timer(function () { renderQueued = false; if (dragging()) { scheduleRender(); return; } render(); }, 40); }
  function hasLoad(a) { for (var i = 0; i < (a || []).length; i++) { var x = a[i]; if (x && typeof x === 'object' && x.kind === 'loading') return true; } return false; }
  function ready(d) { if (!d || !d.rows) return false; for (var r = 0; r < d.rows.length; r++) { if (hasLoad(d.rows[r].labels) || hasLoad(d.rows[r].values)) return false; } return true; }
  function sub(name, cb) {
    return SDK.subscribeToDataSource(name, {
      dynamicFilters: [],
      onData: function (d) {
        if (disposed || !ready(d)) return;
        delete S.errors[name];
        if (d.totalRowCount > 1000) S.errors[name + '_size'] = 'Only the first 1,000 rows of ' + name + ' are shown.';
        try { cb(d); } catch (e) { S.errors[name] = name + ': ' + String((e && e.message) || e); }
        S.loaded[name] = true;
        scheduleRender();
      },
      onError: function (e) { if (disposed) return; S.errors[name] = name + ': ' + ((e && e.message) || 'could not load'); scheduleRender(); }
    });
  }
  function items(name, key) {
    return SDK.subscribeToItems(name, {
      onData: function (d) { if (disposed) return; S[key] = (d.items || []).map(lab).filter(Boolean); if (d.partialResult) S.partial = true; S.loaded[name] = true; scheduleRender(); },
      onError: function (e) { if (disposed) return; S.errors[name] = name + ': ' + ((e && e.message) || 'could not load'); scheduleRender(); }
    });
  }
  // dsRenew rows: [region, renewal month, contract, version] -> [contract ARR, AM view, leadership override, renewal % used]
  function onRenew(d) {
    var o = {};
    d.rows.forEach(function (r) {
      var g = lab(r.labels[0]), m = lab(r.labels[1]), c = lab(r.labels[2]), v = lab(r.labels[3]); if (!c || !v) return;
      var x = r.values; (o[v] = o[v] || {})[c] = { region: g, month: m, arr: nz(x[0]), am: nz(x[1]), ovr: nz(x[2]), pct: nz(x[3]) };
    });
    S.ren = o;
    // a saved preview is done once the model reads back the value we wrote
    Object.keys(S.prev).forEach(function (k) {
      var p = k.split('|'), rec = (o[p[0]] || {})[p.slice(1).join('|')];
      if (rec && S.prev[k].saved && isNum(rec.pct) && Math.abs(rec.pct - S.prev[k].v) < 1e-6) delete S.prev[k];
    });
  }
  // dsPlan rows: [year, month, version] -> [is plan month]
  function onPlan(d) {
    var o = {};
    d.rows.forEach(function (r) { var y = lab(r.labels[0]), m = lab(r.labels[1]), v = lab(r.labels[2]); if (!m || !v || r.values[0] !== true) return; (o[v] = o[v] || []).push({ m: m, y: y, k: MKEY(m) }); });
    Object.keys(o).forEach(function (v) { o[v].sort(function (a, b) { return a.k - b.k; }); });
    S.plan = o;
  }
  function onAM(d) { var o = {}; d.rows.forEach(function (r) { var c = lab(r.labels[0]); if (c) o[c] = lab(r.values[0]); }); S.am = o; }
  function startData() {
    subs.dsRenew = sub('dsRenew', onRenew);
    subs.dsPlan = sub('dsPlan', onPlan);
    subs.dsAM = sub('dsAM', onAM);
    subs.regionList = items('regionList', 'regions');
    subs.versionList = items('versionList', 'versions');
  }

  // ---------- derived ----------
  // versions with a renewal view, in the Version list's order; the default is the one whose plan starts latest (the newest forecast)
  function versionsWithViews() {
    var have = Object.keys(S.ren).filter(function (v) { var r = S.ren[v]; return Object.keys(r).some(function (c) { return isNum(r[c].pct); }) && (S.plan[v] || []).length; });
    var order = S.versions.length ? S.versions : have;
    return order.filter(function (v) { return have.indexOf(v) >= 0; }).concat(have.filter(function (v) { return order.indexOf(v) < 0; }));
  }
  function pickVersion() {
    var vs = versionsWithViews();
    if (S.V && vs.indexOf(S.V) >= 0) return;
    var best = null, bk = -1;
    vs.forEach(function (v) { var k = S.plan[v][0].k; if (k >= bk) { bk = k; best = v; } });
    S.V = best;
  }
  function win() {
    var p = S.plan[S.V] || []; if (!p.length) return null;
    var k0 = p[0].k, yr = {}; p.forEach(function (x) { yr[x.k] = x.y; });
    var fy = p[0].y, months = [], fyN = 0;
    for (var i = 0; i < 12; i++) { months.push(MLAB(k0 + i)); if (fy && yr[k0 + i] === fy && fyN === i) fyN = i + 1; }
    return { k0: k0, months: months, fy: fy, fyN: fyN };
  }
  function key(c) { return S.V + '|' + c; }
  function rec(c) { return (S.ren[S.V] || {})[c]; }
  function eff(c) { var p = S.prev[key(c)]; return p ? p.v : rec(c).pct; }
  function leave(c, saved) { var r = rec(c), p = saved ? r.pct : eff(c); return isNum(r.arr) && isNum(p) ? r.arr * (1 - p) : 0; }
  function field(c) { return isNum(rec(c).ovr) ? 'ovr' : 'am'; }
  function contracts(W) {
    var r = S.ren[S.V] || {};
    return Object.keys(r).filter(function (c) { return isNum(r[c].arr) && isNum(r[c].pct); }).map(function (c) {
      var i = MKEY(r[c].month) - W.k0; return { c: c, i: i, inWin: i >= 0 && i < 12, fy: i >= 0 && i < W.fyN };
    });
  }
  function totals(W, saved) {
    var t = { all: 0, risk: 0, fyRisk: 0, n: 0, out: 0 };
    contracts(W).forEach(function (x) { if (!x.inWin) { t.out++; return; } var l = leave(x.c, saved); t.n++; t.all += rec(x.c).arr; t.risk += l; if (x.fy) t.fyRisk += l; });
    return t;
  }
  function regionIndex(g) { var i = S.regions.indexOf(g); return i < 0 ? S.regions.length : i; }
  function ringCount() { return Math.max(S.regions.length, 1); }
  function colourOf(p) { return p >= 1 - 1e-9 ? C.green : p >= 0.8 - 1e-9 ? C.amber : C.coral; }
  function dragging() { return S.drag; }

  // ---------- CLOCK ----------
  function arcPath(cx, cy, r0, r1, a0, a1) {
    var big = a1 - a0 > Math.PI ? 1 : 0;
    function P(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }
    return 'M' + P(r0, a0) + 'A' + r0 + ',' + r0 + ' 0 ' + big + ' 1 ' + P(r0, a1) + 'L' + P(r1, a1) + 'A' + r1 + ',' + r1 + ' 0 ' + big + ' 0 ' + P(r1, a0) + 'Z';
  }
  // the clock keeps room for its month labels; the legend sits left of it when there is space, else in the panel
  function geom(Wd, Ht) { var R = Math.max(120, Math.min(Ht / 2 - 6, Wd / 2 - 50)), fit = Wd - R - 50 >= R + 260; return { R: R, cx: fit ? Math.max(Wd / 2, R + 260) : Wd / 2, legendIn: fit }; }
  function clockSvg(Wd, Ht, W) {
    var G = geom(Wd, Ht), R = G.R, cx = G.cx, cy = Ht / 2, outer = R * 0.83, k = outer / 250;
    var fs = function (n) { return Math.max(9, n * Math.min(1.25, Math.max(0.8, k))).toFixed(1); };
    var n = ringCount(), ring = function (i) { return outer * (0.928 - (n > 1 ? i * 0.504 / (n - 1) : 0)); };
    var A = function (m) { return (m / 12) * 2 * Math.PI - Math.PI / 2; };
    var list = contracts(W).filter(function (x) { return x.inWin; });
    var o = '<svg id="rcClock" width="' + Wd + '" height="' + Ht + '" viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="Renewal clock">';
    // month sectors, the months left in this financial year shaded
    for (var m = 0; m < 12; m++) {
      var a0 = A(m), a1 = A(m + 1), inFy = m < W.fyN;
      o += '<path d="M' + cx + ',' + cy + 'L' + (cx + outer * Math.cos(a0)).toFixed(1) + ',' + (cy + outer * Math.sin(a0)).toFixed(1) + 'A' + outer + ',' + outer + ' 0 0 1 ' + (cx + outer * Math.cos(a1)).toFixed(1) + ',' + (cy + outer * Math.sin(a1)).toFixed(1) + 'Z" fill="' + (inFy ? C.purpleSoft : C.white) + '" stroke="' + C.line + '"/>';
      var am = (a0 + a1) / 2, lr = outer + 38 * k, ca = Math.cos(am), anc = ca > 0.3 ? 'start' : ca < -0.3 ? 'end' : 'middle';
      o += '<text x="' + (cx + lr * ca).toFixed(1) + '" y="' + (cy + lr * Math.sin(am) + 4).toFixed(1) + '" text-anchor="' + anc + '" font-size="' + fs(11) + '" font-weight="' + (inFy ? 700 : 500) + '" fill="' + (inFy ? C.purple : C.mut) + '">' + esc(W.months[m]) + '</text>';
      var lost = 0; list.forEach(function (x) { if (x.i === m) lost += leave(x.c); });
      if (lost > 0.5) {
        var r0 = outer + 5 * k, r1 = r0 + Math.min(24, 4 + lost / 9000) * k;
        o += '<path class="rc-hit" d="' + arcPath(cx, cy, r0, r1, a0 + 0.02, a1 - 0.02) + '" fill="' + C.coral + '" opacity=".85" data-tip="' + esc(W.months[m] + ': ARR expected to leave') + '" data-tip2="' + esc(money(lost)) + '"/>';
      }
    }
    for (var i = 0; i < n; i++) o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ring(i).toFixed(1) + '" fill="none" stroke="' + C.line + '" stroke-dasharray="2 4"/>';
    if (W.fyN > 0 && W.fyN < 12) {
      var ab = A(W.fyN);
      o += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + outer * Math.cos(ab)).toFixed(1) + '" y2="' + (cy + outer * Math.sin(ab)).toFixed(1) + '" stroke="' + C.purple + '" stroke-width="2" stroke-dasharray="5 4"/>';
      var tr = outer * 0.76;
      o += '<text class="halo" x="' + (cx + tr * Math.cos(ab) + 8).toFixed(1) + '" y="' + (cy + tr * Math.sin(ab) - 6).toFixed(1) + '" font-size="' + fs(11) + '" font-weight="700" fill="' + C.purple + '">' + esc((W.fy || 'Year') + ' ends') + '</text>';
    }
    // contracts: two in the same month and ring sit side by side
    var slot = {}, top = list.slice().sort(function (a, b) { return rec(b.c).arr - rec(a.c).arr; }).slice(0, 4).map(function (x) { return x.c; });
    var dots = '', labels = '';
    list.sort(function (a, b) { return a.i - b.i || regionIndex(rec(a.c).region) - regionIndex(rec(b.c).region) || rec(b.c).arr - rec(a.c).arr; }).forEach(function (x) {
      var r = rec(x.c), gi = Math.min(regionIndex(r.region), n - 1), sk = x.i + '|' + gi, s = slot[sk] || 0; slot[sk] = s + 1;
      var ang = A(x.i + 0.5) + (s ? 0.14 * (s % 2 ? 1 : -1) * Math.ceil(s / 2) : 0), rr = ring(gi) - (s ? 12 * k : 0);
      var px = cx + rr * Math.cos(ang), py = cy + rr * Math.sin(ang), p = eff(x.c), rad = (5 + Math.sqrt(r.arr / 1e4) * 1.6) * k;
      var sel = S.sel === x.c, pv = !!S.prev[key(x.c)];
      dots += '<g class="rc-dot" tabindex="0" role="button" aria-label="' + esc(x.c + ', ' + money(r.arr) + ', renews ' + r.month + ', ' + pct(p)) + '" data-c="' + esc(x.c) + '" data-tip="' + esc(x.c) + '" data-tip2="' + esc(money(r.arr) + ' · ' + r.month + ' · ' + pct(p) + (pv ? ' (preview)' : '')) + '">';
      if (pv) dots += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (rad + 5 * k).toFixed(1) + '" fill="none" stroke="' + C.coral + '" stroke-width="1.5" stroke-dasharray="3 3"/>';
      dots += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + rad.toFixed(1) + '" fill="' + colourOf(p) + '" stroke="' + (sel ? C.ink : C.white) + '" stroke-width="' + (sel ? 3 : 1.5) + '"/>';
      if (p > 0 && p < 1) {
        var f = (1 - p) * 0.999, ex = px + rad * Math.sin(2 * Math.PI * f), ey = py - rad * Math.cos(2 * Math.PI * f);
        dots += '<path d="M' + px.toFixed(1) + ',' + (py - rad).toFixed(1) + 'A' + rad.toFixed(1) + ',' + rad.toFixed(1) + ' 0 ' + (f > 0.5 ? 1 : 0) + ' 1 ' + ex.toFixed(1) + ',' + ey.toFixed(1) + 'L' + px.toFixed(1) + ',' + py.toFixed(1) + 'Z" fill="' + C.coralSoft + '" opacity=".9" pointer-events="none"/>';
      }
      dots += '</g>';
      if (sel || p < 0.8 || top.indexOf(x.c) >= 0) labels += '<text class="halo" x="' + px.toFixed(1) + '" y="' + (py - rad - 4).toFixed(1) + '" text-anchor="middle" font-size="' + fs(10) + '" font-weight="600" fill="' + C.ink + '" pointer-events="none">' + esc(x.c) + '</text>';
    });
    o += dots + labels;
    // centre: what is renewing, what is at risk, and the preview's effect
    var t = totals(W), ts = totals(W, true), cr = 80 * k;
    o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + cr.toFixed(1) + '" fill="' + C.white + '" stroke="' + C.line + '"/>';
    o += '<text x="' + cx + '" y="' + (cy - 36 * k).toFixed(1) + '" text-anchor="middle" font-size="' + fs(9.5) + '" font-weight="700" fill="' + C.mut + '" letter-spacing=".06em">RENEWING IN 12 MONTHS</text>';
    o += '<text id="rcTotal" x="' + cx + '" y="' + (cy - 10 * k).toFixed(1) + '" text-anchor="middle" font-size="' + fs(22) + '" font-weight="700" fill="' + C.ink + '">' + mshort(t.all) + '</text>';
    o += '<text id="rcRisk" x="' + cx + '" y="' + (cy + 15 * k).toFixed(1) + '" text-anchor="middle" font-size="' + fs(14) + '" font-weight="700" fill="' + C.coralInk + '">' + mshort(t.risk) + ' at risk</text>';
    o += '<text id="rcFy" x="' + cx + '" y="' + (cy + 34 * k).toFixed(1) + '" text-anchor="middle" font-size="' + fs(11) + '" fill="' + C.mut + '">' + mshort(t.fyRisk) + ' of it in ' + esc(W.fy || 'this year') + '</text>';
    var dlt = t.risk - ts.risk;
    if (Math.abs(dlt) >= 1) o += '<text x="' + cx + '" y="' + (cy + 52 * k).toFixed(1) + '" text-anchor="middle" font-size="' + fs(10.5) + '" font-weight="700" fill="' + (dlt < 0 ? C.greenInk : C.coralInk) + '">' + (dlt < 0 ? '▼ ' : '▲ ') + mshort(Math.abs(dlt)) + ' in preview</text>';
    return o + '</svg>';
  }

  // ---------- PANEL ----------
  function row(a, b, cls, id) { return '<div class="rc-row"><span>' + a + '</span><span' + (id ? ' id="' + id + '"' : '') + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</span></div>'; }
  function panelHome(W) {
    var t = totals(W), list = contracts(W).filter(function (x) { return x.inWin && leave(x.c) > 0.5; }).sort(function (a, b) { return leave(b.c) - leave(a.c); });
    var o = '<div class="rc-k">' + esc(S.V) + ' · next 12 months</div><h2>At risk</h2><div class="rc-v">' + money(t.risk) + '</div>';
    o += row('Renewing in 12 months', money(t.all)) + row('At risk in ' + esc(W.fy || 'this year'), money(t.fyRisk), 'dn') + row('Contracts on the clock', String(t.n));
    o += '<div class="rc-sub">Where the risk is</div>';
    if (!list.length) o += '<p class="rc-p">Every contract on the clock is expected to renew in full.</p>';
    var mx = list.length ? leave(list[0].c) : 1;
    list.forEach(function (x) {
      var r = rec(x.c), l = leave(x.c);
      o += '<button class="rc-risk" data-c="' + esc(x.c) + '"><span class="rc-rn"><b>' + esc(x.c) + '</b><i>' + esc(r.region + ' · ' + r.month + ' · ' + pct(eff(x.c))) + '</i></span><span class="rc-rv">-' + mshort(l) + '<span class="rc-bar"><span style="width:' + Math.max(4, Math.round(100 * l / mx)) + '%"></span></span></span></button>';
    });
    if (t.out) o += '<p class="rc-p">' + t.out + ' contract' + (t.out > 1 ? 's renew' : ' renews') + ' outside these 12 months.</p>';
    o += '<p class="rc-p">Click a contract on the clock or in this list to try a different renewal view.</p>';
    return o;
  }
  function panelContract(W, c) {
    var r = rec(c), f = field(c), p = eff(c), pv = S.prev[key(c)], saved = r.pct;
    var o = '<button class="rc-back" data-act="back">← All at-risk contracts</button>';
    o += '<div class="rc-k">' + esc((r.region || 'No region') + ' · renews ' + r.month) + '</div><h2>' + esc(c) + '</h2>';
    if (S.am[c]) o += '<div class="rc-am">Account manager: ' + esc(S.am[c]) + '</div>';
    o += '<div class="rc-v">' + money(r.arr) + '</div>';
    o += row('AM view', pct(f === 'am' && pv ? p : r.am), '', 'rcAm') + row('Leadership override', f === 'ovr' ? pct(pv ? p : r.ovr) : 'None', '', 'rcOvr');
    o += row('Renewal % used', pct(p), '', 'rcPct') + row('ARR expected to leave', money(leave(c)), leave(c) > 0.5 ? 'dn' : '', 'rcLeave');
    o += '<label class="rc-sl" for="rcSlider"><span id="rcSlLab">Try a renewal view: ' + pct(p) + '</span><input id="rcSlider" type="range" min="0" max="100" step="5" value="' + Math.round(p * 100) + '"></label>';
    o += '<div class="rc-note" id="rcNote">' + noteText(c) + '</div>';
    o += '<div class="rc-acts"><button class="rc-btn" id="rcSave" data-act="save"' + (pv && !pv.saved && !S.saving ? '' : ' disabled') + '>' + saveLabel(c) + '</button>';
    o += '<button class="rc-btn ghost" id="rcUndo" data-act="undo"' + (pv && !pv.saved ? '' : ' disabled') + '>Undo preview</button></div>';
    o += '<p class="rc-p">' + (f === 'ovr' ? 'Leadership has overridden this renewal, so the slider changes the override.' : 'The slider changes the account manager’s view, the same input as on Board 1.') + ' Nothing is saved until you press Save.</p>';
    if (!isNum(saved)) o += '<p class="rc-p">No renewal view is saved for this contract yet.</p>';
    return o;
  }
  function saveLabel(c) { var pv = S.prev[key(c)]; if (pv && pv.saved) return 'Saved, recalculating…'; return 'Save ' + pct(eff(c)) + ' as the ' + (field(c) === 'ovr' ? 'leadership override' : 'AM view'); }
  function noteText(c) {
    var pv = S.prev[key(c)]; if (!pv) return 'Saved value shown.';
    if (pv.saved) return 'Saved. Waiting for Pigment to recalculate the forecast.';
    var d = leave(c) - leave(c, true);
    return 'Preview only: ' + (Math.abs(d) < 1 ? 'no change to ARR at risk.' : (d < 0 ? '▼ ' : '▲ ') + money(Math.abs(d)) + (d < 0 ? ' less' : ' more') + ' ARR at risk.');
  }
  function legend(inPanel) {
    var o = '<div class="rc-leg' + (inPanel ? ' rc-leg-p' : '') + '"><div class="rc-lt">Rings, outside in</div>';
    S.regions.forEach(function (g, i) { o += '<div>' + (i + 1) + '. ' + esc(g) + '</div>'; });
    o += '<div class="rc-lt">Dots</div><div><i style="background:' + C.green + '"></i>Renewing in full</div><div><i style="background:' + C.amber + '"></i>80–99%</div><div><i style="background:' + C.coral + '"></i>Below 80%</div>';
    o += '<div class="rc-ln">Size is ARR; the pale slice is the share expected to leave. The coral arc is ARR leaving that month. Shaded months are left in this financial year.</div></div>';
    return o;
  }

  // ---------- RENDER ----------
  function sizes() { var w = window.innerWidth, h = window.innerHeight, pw = w < 900 ? 290 : 340; return { pw: pw, sw: Math.max(320, w - pw - 40), sh: Math.max(320, h - 56 - 28) }; }
  function header() {
    var vs = versionsWithViews(), o = '<header class="rc-top"><div class="rc-brand">' + logo(22, '#FFFFFF') + '<span class="rc-sep"></span><span class="rc-ttl">Renewal clock</span><span class="rc-sub2">The next 12 months of renewals</span></div><div class="rc-vs" role="group" aria-label="Version">';
    vs.forEach(function (v) { o += '<button data-v="' + esc(v) + '" aria-pressed="' + (v === S.V) + '">' + esc(v) + '</button>'; });
    var np = Object.keys(S.prev).filter(function (k) { return !S.prev[k].saved; }).length;
    if (np) o += '<button class="rc-clear" data-act="clear">Clear ' + np + ' preview' + (np > 1 ? 's' : '') + '</button>';
    return o + '</div></header>';
  }
  function render() {
    if (disposed) return;
    hideTip();
    var z = sizes(), errs = Object.keys(S.errors).map(function (k) { return S.errors[k]; });
    var core = S.loaded.dsRenew && S.loaded.dsPlan && S.loaded.regionList;
    if (core) pickVersion();
    var W = core && S.V ? win() : null;
    var o = '<style>' + CSS + '</style>' + header();
    if (errs.length) o += '<div class="rc-err">' + errs.map(esc).join('<br>') + '</div>';
    if (S.partial) o += '<div class="rc-err">Some lists were too long to load in full.</div>';
    o += '<main class="rc-main" style="height:calc(100% - 56px)"><section class="rc-stage" style="width:' + z.sw + 'px">';
    if (!core) o += '<div class="rc-empty">Loading the renewal list…</div>';
    else if (!W) o += '<div class="rc-empty">No version has renewal views and plan months yet.</div>';
    else o += (geom(z.sw, z.sh).legendIn ? legend() : '') + '<div id="rcClockWrap">' + clockSvg(z.sw, z.sh, W) + '</div>';
    o += '</section><aside class="rc-panel" style="width:' + z.pw + 'px" aria-live="polite">';
    if (W) o += (S.sel && rec(S.sel) ? panelContract(W, S.sel) : panelHome(W)) + (geom(z.sw, z.sh).legendIn ? '' : legend(true));
    o += '</aside></main>';
    if (S.toast) o += '<div class="rc-toast ' + (S.toast.bad ? 'bad' : '') + '" role="status">' + esc(S.toast.t) + '</div>';
    var ae = document.activeElement, focusC = ae && root.contains(ae) && ae.getAttribute ? ae.getAttribute('data-c') : null, focusS = ae && ae.id === 'rcSlider';
    root.innerHTML = o;
    if (focusS && $('rcSlider')) $('rcSlider').focus();
    else if (focusC) { var el = root.querySelector('.rc-dot[data-c="' + cssq(focusC) + '"]'); if (el) el.focus(); }
  }
  function cssq(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  // the slider redraws the clock and the panel numbers only, so the thumb keeps its drag
  function refreshLive() {
    var W = win(); if (!W) return;
    var z = sizes(), wrap = $('rcClockWrap'); if (wrap) wrap.innerHTML = clockSvg(z.sw, z.sh, W);
    var c = S.sel; if (!c || !rec(c)) return;
    var r = rec(c), f = field(c), p = eff(c), pv = S.prev[key(c)];
    var set = function (id, t) { var e = $(id); if (e) e.textContent = t; };
    set('rcAm', pct(f === 'am' && pv ? p : r.am)); if (f === 'ovr') set('rcOvr', pct(pv ? p : r.ovr));
    set('rcPct', pct(p)); set('rcLeave', money(leave(c))); set('rcSlLab', 'Try a renewal view: ' + pct(p)); set('rcNote', noteText(c));
    var sv = $('rcSave'); if (sv) { sv.textContent = saveLabel(c); sv.disabled = !(pv && !pv.saved) || S.saving; }
    var un = $('rcUndo'); if (un) un.disabled = !(pv && !pv.saved);
    var lv = $('rcLeave'); if (lv) lv.className = leave(c) > 0.5 ? 'dn' : '';
  }

  // ---------- ACTIONS ----------
  function toast(t, bad) { S.toast = { t: t, bad: !!bad }; var id = {}; S.toast.id = id; timer(function () { if (S.toast && S.toast.id === id) { S.toast = null; scheduleRender(); } }, bad ? 7000 : 4500); }
  function select(c) { S.sel = c; render(); }
  function preview(c, v) {
    var r = rec(c); if (!r) return;
    if (isNum(r.pct) && Math.abs(v - r.pct) < 1e-9) delete S.prev[key(c)]; else S.prev[key(c)] = { v: v, saved: false };
    refreshLive();
  }
  function save(c) {
    var pv = S.prev[key(c)]; if (!pv || pv.saved || S.saving) return;
    var f = field(c), sink = f === 'ovr' ? 'overrideSink' : 'amViewSink', v = Math.round(pv.v * 100) / 100, V = S.V;
    S.saving = true; refreshLive();
    SDK.editValue(sink, { contractList: c, versionList: V }, v).then(function () {
      if (disposed) return; S.saving = false;
      var cur = S.prev[V + '|' + c]; if (cur) cur.saved = true;
      toast('Saved: ' + (f === 'ovr' ? 'leadership override' : 'AM view') + ' for ' + c + ' is now ' + pct(v) + ' in ' + V + '. Pigment is recalculating the forecast.');
      timer(function () { var k = V + '|' + c; if (S.prev[k] && S.prev[k].saved) { delete S.prev[k]; scheduleRender(); } }, 20000);
      render();
    }, function (e) {
      if (disposed) return; S.saving = false;
      toast('Pigment did not save the change: ' + ((e && e.message) || 'unknown error'), true); render();
    });
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-c],[data-v]') : null; if (!t || !root.contains(t)) return;
    var act = t.getAttribute('data-act');
    if (act === 'back') { S.sel = null; render(); return; }
    if (act === 'save') { save(S.sel); return; }
    if (act === 'undo') { delete S.prev[key(S.sel)]; render(); return; }
    if (act === 'clear') { Object.keys(S.prev).forEach(function (k) { if (!S.prev[k].saved) delete S.prev[k]; }); render(); return; }
    var v = t.getAttribute('data-v'); if (v) { if (v !== S.V) { S.V = v; S.sel = null; render(); } return; }
    var c = t.getAttribute('data-c'); if (c) select(c);
  }
  function onInput(e) { if (e.target && e.target.id === 'rcSlider' && S.sel) preview(S.sel, Number(e.target.value) / 100); }
  function onChange(e) { if (e.target && e.target.id === 'rcSlider') { S.drag = false; timer(render, 0); } }
  function onDown(e) { if (e.target && e.target.id === 'rcSlider') S.drag = true; }
  function onUp() { if (S.drag) { S.drag = false; scheduleRender(); } }
  function onKey(e) {
    if (e.key === 'Escape') { if (S.sel) { S.sel = null; render(); } return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-c') && e.target.classList.contains('rc-dot')) { e.preventDefault(); select(e.target.getAttribute('data-c')); }
  }
  function showTip(e) {
    var t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t || !root.contains(t)) { hideTip(); return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'rc-tip'; tip.style.cssText = 'position:fixed;pointer-events:none;z-index:50;background:' + C.ink + ';color:#fff;font:12px/1.35 ' + FONT + ';padding:7px 10px;border-radius:8px;max-width:280px;'; document.body.appendChild(tip); }
    tip.innerHTML = '<b style="display:block">' + esc(t.getAttribute('data-tip')) + '</b>' + esc(t.getAttribute('data-tip2') || '');
    tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 300) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }
  var resizeT = null;
  function onResize() { if (resizeT) clearTimeout(resizeT); resizeT = setTimeout(function () { if (!disposed && !dragging()) render(); }, 120); }

  // ---------- STYLES ----------
  var CSS = [
    '#app{font-family:' + FONT + ';color:' + C.ink + ';background:' + C.bg + ';font-size:14px;line-height:1.45}',
    '#app *{box-sizing:border-box}',
    '.rc-top{height:56px;background:' + C.purple + ';color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 20px;gap:16px}',
    '.rc-brand{display:flex;align-items:center;gap:12px;min-width:0}',
    '.rc-sep{width:1px;height:22px;background:rgba(255,255,255,.35)}',
    '.rc-ttl{font-weight:700;font-size:17px;white-space:nowrap}',
    '.rc-sub2{font-size:13px;opacity:.8;white-space:nowrap}',
    '.rc-vs{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}',
    '.rc-vs button{font:600 13px ' + FONT + ';border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff;border-radius:999px;padding:5px 12px;cursor:pointer}',
    '.rc-vs button[aria-pressed="true"]{background:#fff;color:' + C.purple + '}',
    '.rc-vs .rc-clear{border-color:' + C.coral + ';background:' + C.coral + '}',
    '.rc-main{display:flex;gap:14px;padding:14px}',
    '.rc-stage{position:relative;background:#fff;border:1px solid ' + C.line + ';border-radius:14px;overflow:hidden}',
    '.rc-panel{background:#fff;border:1px solid ' + C.line + ';border-radius:14px;padding:18px;overflow:auto;display:flex;flex-direction:column;gap:8px}',
    '.rc-panel h2{margin:0;font-size:19px;line-height:1.25}',
    '.rc-k{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:' + C.mut + '}',
    '.rc-v{font-size:30px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}',
    '.rc-am{font-size:13px;color:' + C.mut + '}',
    '.rc-row{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;border-bottom:1px dashed ' + C.line + ';padding:4px 0;font-variant-numeric:tabular-nums}',
    '.rc-row span:first-child{color:' + C.mut + '}',
    '.dn{color:' + C.coralInk + ';font-weight:600}',
    '.rc-sub{margin-top:8px;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:' + C.purple + '}',
    '.rc-risk{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid ' + C.line + ';border-radius:10px;padding:8px 10px;cursor:pointer}',
    '.rc-risk:hover{background:' + C.purpleSoft + '}',
    '.rc-rn{display:flex;flex-direction:column;min-width:0}',
    '.rc-rn i{font-style:normal;font-size:12px;color:' + C.mut + '}',
    '.rc-rv{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-weight:700;color:' + C.coralInk + ';white-space:nowrap}',
    '.rc-bar{display:block;width:70px;height:5px;background:' + C.coralSoft + ';border-radius:3px;overflow:hidden}',
    '.rc-bar span{display:block;height:100%;background:' + C.coral + '}',
    '.rc-p{margin:4px 0 0;font-size:12.5px;color:' + C.mut + '}',
    '.rc-back{align-self:flex-start;font:600 13px ' + FONT + ';color:' + C.purple + ';background:none;border:0;padding:0;cursor:pointer}',
    '.rc-sl{display:flex;flex-direction:column;gap:6px;margin-top:8px;font-size:13px;font-weight:600}',
    '.rc-sl input{width:100%;accent-color:' + C.coral + '}',
    '.rc-note{font-size:12.5px;color:' + C.purple + ';font-weight:600;min-height:18px}',
    '.rc-acts{display:flex;gap:8px;flex-wrap:wrap}',
    '.rc-btn{font:600 13px ' + FONT + ';background:' + C.purple + ';color:#fff;border:1px solid ' + C.purple + ';border-radius:8px;padding:8px 12px;cursor:pointer}',
    '.rc-btn.ghost{background:#fff;color:' + C.purple + '}',
    '.rc-btn:disabled{opacity:.45;cursor:default}',
    '.rc-leg{position:absolute;top:14px;left:16px;font-size:12px;color:' + C.ink + ';display:flex;flex-direction:column;gap:3px;max-width:190px;pointer-events:none}',
    '.rc-lt{margin-top:6px;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:' + C.purple + '}',
    '.rc-leg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px}',
    '.rc-ln{margin-top:6px;color:' + C.mut + '}',
    '.rc-leg-p{position:static;max-width:none;pointer-events:auto;margin-top:10px;padding-top:8px;border-top:1px solid ' + C.line + '}',
    '.rc-dot{cursor:pointer;outline:none}',
    '.rc-dot:focus circle:last-of-type{stroke:' + C.ink + ';stroke-width:3}',
    '.rc-hit{cursor:default}',
    '#rcClock text{font-family:' + FONT + '}',
    '#rcClock text.halo{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}',
    '.rc-empty{padding:40px;color:' + C.mut + ';font-size:15px}',
    '.rc-err{margin:10px 14px 0;padding:8px 12px;border-radius:8px;background:' + C.coralSoft + ';color:' + C.coralInk + ';font-size:13px}',
    '.rc-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:' + C.ink + ';color:#fff;padding:10px 16px;border-radius:10px;font-size:13.5px;max-width:560px;box-shadow:0 6px 24px rgba(31,21,51,.25)}',
    '.rc-toast.bad{background:' + C.coralInk + '}',
    'button:focus-visible,input:focus-visible,.rc-dot:focus-visible{outline:2px solid ' + C.coral + ';outline-offset:2px}'
  ].join('\n');

  // ---------- START ----------
  on(root, 'click', onClick);
  on(root, 'input', onInput);
  on(root, 'change', onChange);
  on(root, 'keydown', onKey);
  on(root, 'pointerdown', onDown);
  on(window, 'pointerup', onUp);
  on(root, 'mousemove', showTip);
  on(root, 'mouseleave', hideTip);
  on(window, 'resize', onResize);
  if (window.ResizeObserver) { ro = new ResizeObserver(onResize); ro.observe(document.documentElement); }
  render();
  startData();

  root.__cleanup = function () {
    disposed = true;
    Object.keys(subs).forEach(function (k) { try { subs[k].unsubscribe(); } catch (e) { } });
    subs = {};
    timers.forEach(function (t) { clearTimeout(t); }); timers = [];
    if (resizeT) clearTimeout(resizeT);
    listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); }); listeners = [];
    if (ro) { ro.disconnect(); ro = null; }
    if (tip && tip.parentNode) tip.parentNode.removeChild(tip); tip = null;
  };
})();
