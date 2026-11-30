(function () {
  'use strict';
  // A dollar’s journey: one dollar of FY revenue as 100 cents. Where it comes from (revenue streams), where it goes
  // (the SaaS P&L cost lines) and what is left (EBITDA), for one version against another. Read only.
  // Hover a line or a coin to light its cents; click to pin it and see the departments behind it.
  // Source of truth: specs/orgvue/frames/dollar-journey/dollar_journey.src.js; build_frame.py writes dollar_journey.js.

  // ======================================================================
  // BRAND: the look of one customer. Another customer = this block + CFG + bindings.
  // ======================================================================
  // The Orgvue logo (orgvue.com header SVG) as inline SVG; frames can't load image files. h = height in px.
  function orgvueLogo(h, fill, mark) {
    var w = Math.round(h * 10792 / 2556);
    return '<svg class="ov-logo" width="' + w + '" height="' + h + '" viewBox="0 0 10792 2556" role="img" aria-label="Orgvue" fill-rule="evenodd">' +
      '<path fill="' + mark + '" d="m9695 612-299 187c69 124 108 267 108 418 0 152-39 294-108 418l299 187 956-552c41-24 41-82 0-106l-956-552zm-159-92L8768 77c-31-18-70-6-85 26-41 82-78 167-110 253-99 268-153 558-153 861l1116-697z"/>' +
      '<path fill="' + mark + '" d="M8420 1216c0 303 54 593 153 861 32 87 69 171 110 253 16 32 55 43 85 26l768-443-1116-697z"/>' +
      '<path fill="' + fill + '" d="M7299 832c173 0 294 102 324 269h-637c33-173 146-269 313-269zm19 755c-173 0-302-110-332-286h994l3-69c0-409-283-695-689-695-393 0-670 280-670 678 0 395 288 681 692 681 263 0 481-134 609-371l-312-104c-55 102-165 165-294 165zm-6503 0c-203 0-340-148-340-368 0-222 137-368 343-368 209 0 338 143 338 373 0 211-140 362-340 362zm3-1049c-412 0-695 277-695 681 0 395 288 678 689 678 390 0 695-294 695-667 0-401-288-692-689-692zm5326 849c0 135-77 217-206 217-126 0-211-96-211-239V582h-349v804c0 168 44 288 135 371 99 91 250 140 426 140 168 0 310-47 412-132 104-88 143-192 143-379V582h-349v804zm-1556-47-280-758h-362l458 1271h360l464-1271h-357zm-1186 129c-63 74-162 118-264 118-200 0-343-157-343-376 0-211 140-362 340-362 88 0 176 38 239 99 63 66 93 159 93 297 0 96-25 176-66 225zm71-730c-110-140-233-200-412-200-382 0-637 277-637 689 0 387 253 670 601 670 184 0 332-71 448-217v129c0 239-134 376-368 376-159 0-280-55-393-176l-217 220c173 170 376 253 623 253 217 0 404-69 527-192 121-118 170-269 170-530V583h-343v156zM2111 599c-52 38-77 77-113 170V582h-349v1271h349v-612c0-121 11-176 52-233 49-71 137-115 233-115 19 0 47 3 74 5V541c-19-3-33-3-41-3-77 0-151 22-206 60z"/></svg>';
  }
  var BRAND = {
    kicker: 'A dollar’s journey',
    font: "Inter, 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif",
    C: { purple: '#482A7D', lav: '#EEE8F7', lav2: '#DCD0EF', coral: '#EA5D5F', coralInk: '#C43E40', green: '#2E9E6B', greenInk: '#1F7A50', ink: '#1F1A2B', mut: '#6B6478', line: '#E2DCEA', bg: '#F6F4FA', white: '#FFFFFF' },
    costs: ['#EA5D5F', '#F29A8E', '#D9773B', '#E9A23B', '#C25A8A', '#9A6BC9', '#E07C7E', '#B98A3E'],
    profit: '#482A7D',
    streams: ['#C9BBE6', '#B39DDD', '#9B80CF', '#8466C1', '#6E50B0', '#5A3D92'],
    logo: function (h) { return orgvueLogo(h, '#482A7D', '#EA5D5F'); }
  };
  // ======================================================================
  // CFG: what the frame reads from this model (version names, fiscal year).
  // ======================================================================
  var CFG = {
    versions: [{ name: 'Forecast Dec 26', short: 'December' }, { name: 'Forecast Nov 26', short: 'November' }, { name: 'Budget FY27', short: 'Budget' }],
    show: 'Forecast Dec 26', against: 'Budget FY27',
    fy: 27, firstMonth: 'Apr'
  };

  var root = document.getElementById('app');
  if (root.__cleanup) root.__cleanup();
  root.innerHTML = '';
  root.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;overflow:hidden;';
  var SDK = window.PigmentSDK, C = BRAND.C;
  var MINUS = '−', MID = '·', ELL = '…';
  var MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function fyMonths(fy) { var s = MN.indexOf(CFG.firstMonth), o = []; for (var i = 0; i < 12; i++) { var k = (s + i) % 12; o.push(MN[k] + ' ' + (s > 0 && k >= s ? fy - 1 : fy)); } return o; }
  var FYM = fyMonths(CFG.fy), FYL = 'FY' + CFG.fy;
  var VERS = CFG.versions.map(function (v) { return v.name; });
  var disposed = false, timers = [], subs = {}, raf = 0;
  var S = { ver: CFG.show, vs: CFG.against, pin: null, hover: null, prevOwner: null,
    pl: {}, plOrd: [], subtotal: {}, stream: {}, streamOrd: [], cost: {}, deptOrd: [], line: {}, loaded: {}, errors: {} };

  // ---------- helpers ----------
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function lab(x) { return typeof x === 'string' ? x : (x && typeof x === 'object' && typeof x.name === 'string' ? x.name : ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function money(v) { return (v < 0 ? MINUS + '$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US'); }
  function smoney(v) { return (v > 0.5 ? '+' : v < -0.5 ? MINUS : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US'); }
  function ct(v, dp) { return v.toFixed(dp == null ? 1 : dp) + 'c'; }
  function sct(v, dp) { var d = dp == null ? 1 : dp, t = Math.pow(10, -d) / 2; return (v >= t ? '+' : v <= -t ? MINUS : '') + Math.abs(v).toFixed(d) + 'c'; }
  function short(v) { for (var i = 0; i < CFG.versions.length; i++) if (CFG.versions[i].name === v) return CFG.versions[i].short; return v; }
  function get(o, ks) { var x = o; for (var i = 0; i < ks.length; i++) { if (!x) return undefined; x = x[ks[i]]; } return x; }
  function put(o, ks, v) { var x = o; for (var i = 0; i < ks.length - 1; i++) x = x[ks[i]] = x[ks[i]] || {}; x[ks[ks.length - 1]] = v; }
  function order(a, v) { if (v && a.indexOf(v) < 0) a.push(v); }
  function timer(fn, ms) { var t = setTimeout(function () { timers = timers.filter(function (x) { return x !== t; }); if (!disposed) fn(); }, ms); timers.push(t); }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function fit(s, px, size) { var per = size * 0.56, n = Math.floor(px / per); if (n < 3) return ''; return s.length <= n ? s : s.slice(0, Math.max(1, n - 1)) + ELL; }
  // good (green) or bad (coral) for a change in cents: costs should fall, profit should rise
  function tone(d, profit) { return Math.abs(d) < 0.05 ? C.mut : ((d > 0) === profit ? C.greenInk : C.coralInk); }

  // ---------- data ----------
  function hasLoad(a) { for (var i = 0; i < (a || []).length; i++) { var x = a[i]; if (x && typeof x === 'object' && x.kind === 'loading') return true; } return false; }
  function ready(d) { if (!d || !d.rows) return false; for (var r = 0; r < d.rows.length; r++) if (hasLoad(d.rows[r].labels) || hasLoad(d.rows[r].values)) return false; return true; }
  var queued = false;
  function schedule() { if (queued || disposed) return; queued = true; timer(function () { queued = false; render(); }, 30); }
  // Subscribe and gather every page (Pigment sends 500 rows at a time) before reading the rows.
  function sub(name, cb, filters) {
    var acc = [], want = 0, h = null;
    h = SDK.subscribeToDataSource(name, {
      dynamicFilters: filters || [],
      onData: function (d) {
        if (disposed || !ready(d)) return;
        delete S.errors[name];
        var off = isNum(d.rowOffset) ? d.rowOffset : want;
        acc = acc.slice(0, off).concat(d.rows);
        if (acc.length < d.totalRowCount && d.rows.length && h && h.updateScroll) { want = acc.length; h.updateScroll({ offset: want }); return; }
        try { cb(acc); } catch (e) { S.errors[name] = name + ': ' + String((e && e.message) || e); }
        S.loaded[name] = true; schedule();
      },
      onError: function (e) { if (disposed) return; S.errors[name] = (e && e.message) || 'could not load'; schedule(); }
    });
    return h;
  }
  function onPL(rows) { var o = {}, ord = []; rows.forEach(function (r) { var l = lab(r.labels[0]), v = lab(r.labels[1]); if (!l || !v) return; order(ord, l); put(o, [v, l], isNum(r.values[0]) ? r.values[0] : 0); }); S.pl = o; S.plOrd = ord; }
  function onStream(rows) { var o = {}, ord = []; rows.forEach(function (r) { var s = lab(r.labels[0]), v = lab(r.labels[1]); if (!s || !v) return; order(ord, s); put(o, [v, s], isNum(r.values[0]) ? r.values[0] : 0); }); S.stream = o; S.streamOrd = ord; }
  function onCost(rows) { var o = {}, ord = []; rows.forEach(function (r) { var d = lab(r.labels[0]), m = lab(r.labels[1]), v = lab(r.labels[2]); if (!d || !m || !v || !isNum(r.values[0])) return; order(ord, d); put(o, [v, d, m], r.values[0]); }); S.cost = o; S.deptOrd = ord; }
  function onLine(rows) { var o = {}; rows.forEach(function (r) { var d = lab(r.labels[0]), m = lab(r.labels[1]), l = lab(r.values[0]); if (d && m && l) put(o, [d, m], l); }); S.line = o; }
  function onType(rows) { var o = {}; rows.forEach(function (r) { var l = lab(r.labels[r.labels.length - 1]); if (l) o[l] = r.values[0] === true; }); S.subtotal = o; }
  var VF = [{ binding: 'versionList', selection: VERS }, { binding: 'monthList', selection: FYM }];
  var SOURCES = [
    ['dsPL', onPL, VF], ['dsStream', onStream, VF], ['dsLineType', onType, []],
    ['dsDeptCost', onCost, VF], ['dsDeptLine', onLine, [{ binding: 'monthList', selection: FYM }]]
  ];

  // One version as a dollar: revenue lines (positive) make the dollar, cost lines (negative) and the last subtotal
  // (EBITDA) spend it. Subtotal lines are found from the line list's Is Subtotal property, never by name.
  function signOf(l) { var t = 0; VERS.forEach(function (v) { t += get(S.pl, [v, l]) || 0; }); return t; }
  function model(v) {
    if (!S.loaded.dsPL || !S.loaded.dsLineType || !S.loaded.dsStream) return null;
    var real = S.plOrd.filter(function (l) { return !S.subtotal[l]; }), tots = S.plOrd.filter(function (l) { return S.subtotal[l]; });
    if (!tots.length || !S.pl[v]) return null;
    var rev = 0; real.forEach(function (l) { if (signOf(l) > 0) rev += get(S.pl, [v, l]) || 0; });
    if (!(rev > 0)) return null;
    var items = real.filter(function (l) { return signOf(l) < 0; }).map(function (l) { return { name: l, amt: -(get(S.pl, [v, l]) || 0), profit: false }; });
    var eb = tots[tots.length - 1];
    items.push({ name: eb, amt: get(S.pl, [v, eb]) || 0, profit: true });
    items.forEach(function (x, i) { x.c = x.amt / rev * 100; x.i = i; x.col = x.profit ? BRAND.profit : BRAND.costs[i % BRAND.costs.length]; });
    var streams = S.streamOrd.map(function (s) { return { name: s, amt: get(S.stream, [v, s]) || 0 }; }).filter(function (x) { return x.amt > 0; });
    return { v: v, rev: rev, items: items, streams: streams, owner: deal(items) };
  }
  // 100 coins by largest remainder, so whole cents always add up to the dollar
  function deal(items) {
    var pos = items.map(function (x) { return Math.max(0, x.amt); }), tot = pos.reduce(function (a, b) { return a + b; }, 0), own = [];
    if (!(tot > 0)) return own;
    var raw = pos.map(function (p) { return p / tot * 100; }), fl = raw.map(Math.floor), left = 100 - fl.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, i) { return [r - fl[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (p) { fl[p[1]]++; });
    fl.forEach(function (n, i) { for (var j = 0; j < n; j++) own.push(i); });
    return own;
  }
  function find(m, name) { if (!m) return null; for (var i = 0; i < m.items.length; i++) if (m.items[i].name === name) return m.items[i]; return null; }
  // Department costs on a line for the year, following each department's line month by month (so a move counts)
  function depts(v, line) {
    var o = []; S.deptOrd.forEach(function (d) { var t = 0; FYM.forEach(function (m) { if (get(S.line, [d, m]) === line) t += get(S.cost, [v, d, m]) || 0; }); if (Math.abs(t) >= 0.5) o.push({ name: d, amt: t }); });
    return o.sort(function (a, b) { return b.amt - a.amt; });
  }

  // ---------- shell ----------
  var css = '.dj{position:absolute;inset:0;display:flex;flex-direction:column;background:' + C.bg + ';color:' + C.ink + ';font-family:' + BRAND.font + ';font-size:14px;line-height:1.45}' +
    '.dj *{box-sizing:border-box}.top{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:12px 22px;background:' + C.white + ';border-bottom:1px solid ' + C.line + '}' +
    '.brand{display:flex;align-items:center;gap:12px}.brand .k{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:' + C.coral + '}' +
    '.brand h1{margin:0;font-size:19px;font-weight:700;letter-spacing:-.01em}.ctrls{margin-left:auto;display:flex;gap:14px;align-items:center;flex-wrap:wrap}' +
    '.cl{font-size:12px;color:' + C.mut + ';font-weight:600;margin-right:6px}.seg{display:inline-flex;border:1px solid ' + C.line + ';border-radius:10px;overflow:hidden;background:' + C.white + '}' +
    '.seg button{font:inherit;font-size:13px;font-weight:600;padding:6px 12px;border:0;background:transparent;color:' + C.mut + ';cursor:pointer}' +
    '.seg button[aria-pressed="true"]{background:' + C.purple + ';color:' + C.white + '}.seg button:disabled{opacity:.35;cursor:default}' +
    '.dj button:focus-visible,.dj [tabindex]:focus-visible{outline:2px solid ' + C.coral + ';outline-offset:2px}' +
    '.main{flex:1;min-height:0;display:flex;gap:16px;padding:16px 22px}.stage{flex:1;min-width:0;background:' + C.white + ';border:1px solid ' + C.line + ';border-radius:14px;padding:8px;display:flex;align-items:center;justify-content:center;position:relative}' +
    '.stage svg{width:100%;height:100%;display:block}.side{width:330px;flex:none;background:' + C.white + ';border:1px solid ' + C.line + ';border-radius:14px;padding:18px;overflow:auto}' +
    '.side .pk{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:' + C.mut + '}.side h2{margin:2px 0 4px;font-size:18px}' +
    '.side .big{font-size:30px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums}.side .row{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:5px 0;border-bottom:1px dashed ' + C.line + ';font-variant-numeric:tabular-nums}' +
    '.side .row span:first-child{color:' + C.mut + '}.side .row span:last-child{text-align:right;white-space:nowrap}.side p{margin:10px 0 0;font-size:13px;color:' + C.mut + '}' +
    '.side .where{color:' + C.purple + ';font-weight:600;font-size:12px}.side .dept{padding:6px 0;border-bottom:1px dashed ' + C.line + '}.side .dept .t{display:flex;justify-content:space-between;gap:8px;font-size:13px}' +
    '.side .dept .t span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}.side .bar{height:5px;border-radius:3px;background:' + C.lav + ';margin-top:4px;overflow:hidden}.side .bar i{display:block;height:100%;border-radius:3px}' +
    '.side .dd{font-size:11px;text-align:right}.side .sec{margin-top:14px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:' + C.purple + '}' +
    '.foot{padding:0 22px 12px;font-size:12px;color:' + C.mut + '}.err{position:absolute;top:10px;left:10px;right:10px;background:#FDEDED;color:' + C.coralInk + ';border-radius:8px;padding:8px 12px;font-size:12px}' +
    '.msg{color:' + C.mut + ';font-size:15px}.tip{position:fixed;z-index:9;pointer-events:none;background:' + C.ink + ';color:' + C.white + ';font-size:12px;line-height:1.35;padding:7px 10px;border-radius:8px;max-width:280px}' +
    '.tip b{display:block}.coin,.rowg,.strip{cursor:pointer}.rowg:focus{outline:none}' +
    '@media (max-width:900px){.main{flex-direction:column;overflow:auto}.side{width:auto}.stage{flex:none}.ctrls{margin-left:0}}';
  var shell = document.createElement('div'); shell.className = 'dj';
  var seg = function (id, label) { return '<span><span class="cl">' + label + '</span><span class="seg" id="' + id + '">' + CFG.versions.map(function (v) { return '<button type="button" data-v="' + esc(v.name) + '">' + esc(v.short) + '</button>'; }).join('') + '</span></span>'; };
  shell.innerHTML = '<style>' + css + '</style>' +
    '<div class="top"><div class="brand">' + BRAND.logo(26) + '<div><div class="k">' + esc(BRAND.kicker) + '</div><h1>Where each dollar of ' + FYL + ' revenue goes</h1></div></div>' +
    '<div class="ctrls">' + seg('segShow', 'Show') + seg('segVs', 'Against') + '</div></div>' +
    '<div class="main"><div class="stage" id="stage"></div><div class="side" id="side" aria-live="polite"></div></div>' +
    '<div class="foot">Live from the SaaS P&amp;L, revenue by stream and cost by department, ' + esc(FYM[0]) + ' to ' + esc(FYM[11]) + '. Hover a line or a coin to light its cents; click to pin it and see the departments behind it. Esc clears.</div>';
  root.appendChild(shell);
  var tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; shell.appendChild(tip);
  var stage = shell.querySelector('#stage'), side = shell.querySelector('#side');

  function showTip(e, t, l) { tip.hidden = false; tip.innerHTML = '<b>' + esc(t) + '</b>' + esc(l || ''); var x = Math.min(e.clientX + 14, window.innerWidth - 290); tip.style.left = x + 'px'; tip.style.top = Math.min(e.clientY + 14, window.innerHeight - 60) + 'px'; }
  function hideTip() { tip.hidden = true; }

  // ---------- render ----------
  var W = 1000, last = null;
  function svgText(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 12) + '" font-weight="' + (o.w || 500) + '" text-anchor="' + (o.a || 'start') + '" fill="' + (o.fill || C.mut) + '"' + (o.pe ? '' : ' pointer-events="none"') + '>' + esc(s) + '</text>'; }
  function render() {
    if (disposed) return;
    syncButtons();
    var errs = Object.keys(S.errors).map(function (k) { return S.errors[k]; });
    var D = model(S.ver), B = model(S.vs);
    if (!D) {
      stage.innerHTML = (errs.length ? '<div class="err">Could not load: ' + esc(errs.join('; ')) + '</div>' : '') + '<div class="msg">' + (errs.length ? 'No P&amp;L to show.' : 'Loading the ' + FYL + ' P&amp;L' + ELL) + '</div>';
      side.innerHTML = ''; last = null; return;
    }
    var n = D.items.length, rowH = Math.min(40, Math.floor(300 / n)), rx = 470, ry = 104, rh = 62 + n * rowH + 34, H = Math.max(500, ry + rh + 10);
    var o = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="One dollar of revenue split into cents">';
    // where it comes from
    o += svgText(40, 22, 'WHERE THE DOLLAR COMES FROM', { w: 700, size: 11, fill: C.purple });
    var sx = 40, stot = D.streams.reduce(function (a, s) { return a + s.amt; }, 0), sc = deal(D.streams.map(function (s) { return { amt: s.amt }; }));
    D.streams.forEach(function (s, j) {
      var w = 920 * s.amt / stot, cents = sc.filter(function (k) { return k === j; }).length, fill = BRAND.streams[j % BRAND.streams.length];
      o += '<rect class="strip" data-stream="' + j + '" x="' + sx.toFixed(1) + '" y="32" width="' + Math.max(1, w - 3).toFixed(1) + '" height="44" rx="6" fill="' + fill + '"></rect>';
      var nm = fit(s.name, w - 16, 11);
      if (nm) { o += svgText(sx + 8, 50, nm, { w: 700, size: 11, fill: C.ink }); o += svgText(sx + 8, 67, cents + ' cents', { size: 11, fill: C.ink }); }
      sx += w;
    });
    // where it goes: 100 coins
    o += svgText(40, 100, 'WHERE IT GOES ' + MID + ' each coin is one cent', { w: 700, size: 11, fill: C.purple });
    var gx = 40, gy = 110, sz = 34, gap = 4;
    for (var k = 0; k < D.owner.length; k++) {
      var it = D.items[D.owner[k]], cx = gx + (k % 10) * (sz + gap) + sz / 2, cy = gy + Math.floor(k / 10) * (sz + gap) + sz / 2;
      o += '<circle class="coin" data-coin="' + k + '" data-o="' + it.i + '" cx="' + cx + '" cy="' + cy + '" r="' + (sz / 2 - 1) + '" fill="' + it.col + '"></circle>';
      if (it.profit) o += svgText(cx, cy + 4, '¢', { a: 'middle', size: 13, w: 700, fill: C.white });
    }
    // the receipt
    o += '<rect x="' + rx + '" y="' + ry + '" width="490" height="' + rh + '" rx="12" fill="' + C.white + '" stroke="' + C.line + '"></rect>';
    o += svgText(rx + 20, ry + 28, 'Per dollar of ' + FYL + ' revenue', { w: 700, size: 13, fill: C.ink });
    o += svgText(rx + 470, ry + 28, short(S.ver) + '   vs ' + short(S.vs), { a: 'end', size: 11 });
    D.items.forEach(function (x, i) {
      var y = ry + 62 + i * rowH, b = find(B, x.name), dl = b ? x.c - b.c : null;
      o += '<g class="rowg" data-row="' + i + '" tabindex="0" role="button" aria-label="' + esc(x.name + ', ' + ct(x.c) + ' per dollar') + '">';
      o += '<rect data-bg="' + i + '" x="' + (rx + 10) + '" y="' + (y - rowH + 12) + '" width="470" height="' + (rowH - 4) + '" rx="6" fill="transparent"></rect>';
      o += '<circle cx="' + (rx + 28) + '" cy="' + (y - 5) + '" r="7" fill="' + x.col + '" pointer-events="none"></circle>';
      o += svgText(rx + 44, y, fit(x.name, 290, 13), { size: 13, w: x.profit ? 700 : 500, fill: C.ink });
      o += svgText(rx + 380, y, ct(x.c), { a: 'end', size: 14, w: 700, fill: x.profit ? C.purple : C.ink });
      o += svgText(rx + 466, y, dl == null ? MINUS : sct(dl), { a: 'end', size: 12, w: 600, fill: dl == null ? C.mut : tone(dl, x.profit) }) + '</g>';
    });
    var ly = ry + 62 + n * rowH - 16, eb = D.items[n - 1];
    o += '<line x1="' + (rx + 20) + '" x2="' + (rx + 470) + '" y1="' + ly + '" y2="' + ly + '" stroke="' + C.line + '" stroke-dasharray="4 4"></line>';
    o += svgText(rx + 44, ly + 22, 'Revenue ' + money(D.rev) + ' ' + MID + ' ' + eb.name + ' margin ' + eb.c.toFixed(1) + '%', { size: 12 });
    o += '</svg>';
    stage.innerHTML = (errs.length ? '<div class="err">Could not load: ' + esc(errs.join('; ')) + '</div>' : '') + o;
    // re-deal: coins that changed hands grow back in
    if (S.prevOwner && !reduced()) {
      var moved = [];
      D.owner.forEach(function (ow, k) { if (S.prevOwner[k] !== ow) { var c = stage.querySelector('[data-coin="' + k + '"]'); if (c) { c.setAttribute('r', '3'); moved.push(c); } } });
      if (moved.length) { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { raf = requestAnimationFrame(function () { moved.forEach(function (c) { c.style.transition = 'r .45s ease'; c.setAttribute('r', String(sz / 2 - 1)); }); }); }); }
    }
    S.prevOwner = D.owner.slice();
    last = { D: D, B: B };
    highlight(); panel();
  }
  function selected() { return S.hover != null ? S.hover : S.pin; }
  function highlight() {
    var sel = selected();
    Array.prototype.forEach.call(stage.querySelectorAll('.coin'), function (c) { var o = +c.getAttribute('data-o'); c.setAttribute('opacity', sel == null || sel === o ? '0.95' : '0.15'); });
    Array.prototype.forEach.call(stage.querySelectorAll('[data-bg]'), function (r) { var i = +r.getAttribute('data-bg'); r.setAttribute('fill', i === sel ? C.lav : 'transparent'); r.setAttribute('stroke', i === S.pin ? C.lav2 : 'none'); });
  }
  function rows(list) { return list.map(function (r) { return '<div class="row"><span>' + esc(r[0]) + '</span><span' + (r[2] ? ' style="color:' + r[2] + '"' : '') + '>' + esc(r[1]) + '</span></div>'; }).join(''); }
  function panel() {
    if (!last) return;
    var D = last.D, B = last.B, h = '';
    var head = '<div class="pk">' + esc(S.ver) + ' ' + MID + ' ' + FYL + '</div>';
    if (S.pin == null) {
      var eb = D.items[D.items.length - 1], be = find(B, eb.name), costs = D.items.filter(function (x) { return !x.profit; }).slice().sort(function (a, b) { return b.amt - a.amt; });
      h = head + '<h2>' + esc(eb.name) + ' per dollar of revenue</h2><div class="big">' + ct(eb.c) + '</div>' +
        rows([['Against ' + short(S.vs), be ? sct(eb.c - be.c) : MINUS, be ? tone(eb.c - be.c, true) : ''], ['Revenue', money(D.rev)], [eb.name, money(eb.amt)]].concat(costs.length ? [['Biggest cost', costs[0].name + ' ' + ct(costs[0].c)]] : [])) +
        '<p>Hover a line or a coin to light its cents; click it to see the departments behind it.</p>';
    } else {
      var x = D.items[S.pin]; if (!x) { S.pin = null; return panel(); }
      var b = find(B, x.name), dl = b ? x.c - b.c : null;
      h = head + '<h2>' + esc(x.name) + '</h2><div class="big">' + ct(x.c, 2) + '</div>' +
        rows([['Amount', money(x.amt)], ['Against ' + short(S.vs), b ? sct(dl, 2) + '  ' + smoney(x.amt - b.amt) : MINUS, b ? tone(dl, x.profit) : '']]);
      if (x.profit) {
        h += '<p>What is left of each dollar after every cost line. ' + esc(short(S.vs)) + (b ? ' keeps ' + ct(b.c) + '.' : '.') + '</p><p class="where">Revenue changes on Board 1; costs on Boards 2 and 3</p>';
      } else if (!S.loaded.dsDeptCost || !S.loaded.dsDeptLine) {
        h += '<p>Loading departments' + ELL + '</p>';
      } else {
        var ds = depts(S.ver, x.name), dv = depts(S.vs, x.name), dsum = ds.reduce(function (a, d) { return a + d.amt; }, 0);
        h += '<div class="sec">Departments on this line</div>';
        ds.forEach(function (d) {
          var o = null; dv.forEach(function (z) { if (z.name === d.name) o = z; });
          var dd = o ? d.amt - o.amt : null;
          h += '<div class="dept"><div class="t"><span>' + esc(d.name) + '</span><span>' + ct(d.amt / D.rev * 100, 2) + ' ' + MID + ' ' + money(d.amt) + '</span></div>' +
            '<div class="bar"><i style="width:' + Math.max(2, Math.min(100, d.amt / x.amt * 100)).toFixed(1) + '%;background:' + x.col + '"></i></div>' +
            (dd != null && Math.abs(dd) >= 1 ? '<div class="dd" style="color:' + tone(dd, false) + '">' + smoney(dd) + ' vs ' + esc(short(S.vs)) + '</div>' : '') + '</div>';
        });
        if (Math.abs(x.amt - dsum) >= 1) h += '<div class="dept"><div class="t"><span>Not held by a department</span><span>' + money(x.amt - dsum) + '</span></div></div>';
        h += '<p class="where">Costs change on Board 3 (cost lines) and Board 2 (positions)</p>';
      }
    }
    side.innerHTML = h;
  }
  function syncButtons() {
    [['segShow', S.ver], ['segVs', S.vs]].forEach(function (p) {
      Array.prototype.forEach.call(shell.querySelectorAll('#' + p[0] + ' button'), function (b) { var v = b.getAttribute('data-v'); b.setAttribute('aria-pressed', String(v === p[1])); b.disabled = p[0] === 'segVs' && v === S.ver; });
    });
  }

  // ---------- events ----------
  function itemAt(t) { var el = t && t.closest ? t.closest('[data-o],[data-row],[data-stream]') : null; if (!el) return null; if (el.hasAttribute('data-stream')) return { stream: +el.getAttribute('data-stream') }; return { i: +(el.getAttribute('data-o') != null ? el.getAttribute('data-o') : el.getAttribute('data-row')), el: el }; }
  function onMove(e) {
    var a = itemAt(e.target); if (!last) return;
    if (!a) { hideTip(); if (S.hover != null) { S.hover = null; highlight(); } return; }
    if (a.stream != null) { var s = last.D.streams[a.stream]; if (s) showTip(e, s.name, money(s.amt) + ' ' + MID + ' ' + ct(s.amt / last.D.rev * 100) + ' of every dollar'); return; }
    var x = last.D.items[a.i]; if (!x) return;
    if (a.el.classList.contains('coin')) { var nC = last.D.owner.filter(function (o) { return o === a.i; }).length; showTip(e, x.name, nC + ' of 100 coins ' + MID + ' ' + money(x.amt)); } else hideTip();
    if (S.hover !== a.i) { S.hover = a.i; highlight(); }
  }
  function onFocus(e) { var a = itemAt(e.target); if (a && a.i != null && S.hover !== a.i) { S.hover = a.i; highlight(); } }
  function onLeave() { hideTip(); if (S.hover != null) { S.hover = null; highlight(); } }
  function pick(i) { S.pin = S.pin === i ? null : i; S.hover = null; highlight(); panel(); }
  function onClick(e) { var a = itemAt(e.target); if (a && a.i != null && last && last.D.items[a.i]) pick(a.i); }
  function onKeyStage(e) { if (e.key !== 'Enter' && e.key !== ' ') return; var a = itemAt(e.target); if (a && a.i != null) { e.preventDefault(); pick(a.i); } }
  function onTop(e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-v]') : null; if (!b || b.disabled) return;
    var v = b.getAttribute('data-v'), seg = b.parentNode.id;
    if (seg === 'segShow') { if (v === S.ver) return; S.ver = v; if (S.vs === v) S.vs = VERS.filter(function (z) { return z !== v; })[v === CFG.show ? 1 : 0] || S.vs; }
    else S.vs = v;
    render();
  }
  function onKey(e) { if (e.key === 'Escape') { S.pin = null; S.hover = null; hideTip(); highlight(); panel(); } }
  stage.addEventListener('mousemove', onMove); stage.addEventListener('mouseleave', onLeave); stage.addEventListener('click', onClick); stage.addEventListener('keydown', onKeyStage); stage.addEventListener('focusin', onFocus);
  shell.querySelector('.ctrls').addEventListener('click', onTop);
  window.addEventListener('keydown', onKey);

  SOURCES.forEach(function (s) { subs[s[0]] = sub(s[0], s[1], s[2]); });
  render();

  root.__cleanup = function () {
    disposed = true;
    Object.keys(subs).forEach(function (k) { try { subs[k].unsubscribe(); } catch (e) { } });
    subs = {}; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    last = null; root.innerHTML = '';
  };
})();
