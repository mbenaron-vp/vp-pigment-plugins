// Mock Pigment SDK for the Orgvue "A dollar's journey" frame (design.html and harness.html only).
// Same data sources, label order and value order as dollar_journey_config.json. Numbers are live reads of the
// Orgvue POC app on 30 Nov 2026 (FY27 totals for Forecast Dec 26, Forecast Nov 26 and Budget FY27); department
// costs are spread evenly over the twelve months.
//
// Test hooks:
//   window.__errors    page errors and unmapped filters (should stay [])
//   window.__maxSubs   peak live subscriptions (Pigment allows 10)
//   window.__mockMove  set to true before the frame loads to move Account Management to Sales and marketing from Jan 27
window.__errors = window.__errors || [];
window.addEventListener('error', function (e) { window.__errors.push(String(e.message) + ' @' + e.lineno); });
(function () {
  var DEC = 'Forecast Dec 26', NOV = 'Forecast Nov 26', BUD = 'Budget FY27', VERS = [DEC, NOV, BUD];
  var M27 = 'Apr 26,May 26,Jun 26,Jul 26,Aug 26,Sep 26,Oct 26,Nov 26,Dec 26,Jan 27,Feb 27,Mar 27'.split(',');
  var LINES = ['Subscription revenue', 'On-demand revenue', 'Services revenue', 'Total revenue', 'Cost of subscription', 'Cost of services', 'Gross profit', 'Sales and marketing', 'Customer success', 'Research and development', 'General and administrative', 'EBITDA'];
  var SUBT = { 'Total revenue': true, 'Gross profit': true, 'EBITDA': true };
  var PL = {};
  PL[DEC] = [46039677.43168939, 5273975.056646935, 8280950, 59594602.488336325, -6609990.275243334, -4949579.7466, 48035032.466492996, -9540665.255597778, -2898122.962045572, -12258808.41600611, -8392700.693102779, 14944735.13974075];
  PL[NOV] = [46129456.86727028, 5290707.802507254, 8223733.333333334, 59643898.00311087, -6556441.999404918, -4919920.576247436, 48167535.42745852, -9425385.24875889, -2902823.122776746, -12210584.00084889, -8376022.00483115, 15252721.050242849];
  PL[BUD] = [47140987.30719384, 4782254.445995548, 8137616.666666667, 60060858.41985605, -6396684.051573177, -4834861.047866667, 48829313.320416205, -9178051.838058766, -2976847.1614272385, -12147602.966938538, -8223585.161580678, 16303226.192410987];
  var STREAMS = ['Direct SaaS', 'Partner subscriptions', 'Partner on-demand', 'Professional services'];
  var STR = {};
  STR[DEC] = [35470677.43168939, 10569000, 5273975.056646935, 8280950];
  STR[NOV] = [35490456.86727029, 10639000, 5290707.802507254, 8223733.333333334];
  STR[BUD] = [35907653.97386051, 11233333.333333334, 4782254.445995548, 8137616.666666667];
  var DEPTS = [['Direct Sales', 'Sales and marketing'], ['Sales Development', 'Sales and marketing'], ['Solutions Consulting', 'Sales and marketing'], ['Marketing', 'Sales and marketing'], ['Alliances', 'Sales and marketing'], ['Account Management', 'Customer success'], ['Customer Success', 'Customer success'], ['Professional Services', 'Cost of services'], ['Support', 'Cost of subscription'], ['Cloud Operations', 'Cost of subscription'], ['Product', 'Research and development'], ['Engineering', 'Research and development'], ['Finance', 'General and administrative'], ['People and Talent', 'General and administrative'], ['Executive and Facilities', 'General and administrative']];
  var DC = {};
  DC[DEC] = [3639133.2894166666, 665762.517, 838375.4824027776, 3477595.2951533333, 919798.6716250001, 1270127.7404486919, 1627995.2215968804, 4949579.7466, 1153288.204975, 5456702.070268333, 2296295.790861111, 9962512.625145, 1675096.2430744446, 1446180.9020855555, 5271423.547942778];
  DC[NOV] = [3527416.2806666666, 661080.9545, 837421.0122638886, 3484884.394286667, 914582.6070416667, 1275632.5619410628, 1627190.560835683, 4919920.576247436, 1149105.1968449187, 5407336.80256, 2289658.870722222, 9920925.130126668, 1670833.0035911507, 1441157.288316111, 5264031.712923889];
  DC[BUD] = [3454341.550188221, 641431.4353854166, 851332.6020895038, 3329042.51868625, 901903.7317093749, 1336971.3371990107, 1639875.8242282278, 4834861.047866667, 1128852.6178403646, 5267831.433732812, 2261938.3990954864, 9885664.567843053, 1650579.1107596527, 1371872.128782153, 5201133.922038872];
  function lineOf(d, m) { if (window.__mockMove && d[0] === 'Account Management' && M27.indexOf(m) >= 9) return 'Sales and marketing'; return d[1]; }
  function plValue(v, j) {
    var x = PL[v][j];
    if (window.__mockMove) { var am = DC[v][5] * 3 / 12; if (LINES[j] === 'Sales and marketing') x -= am; if (LINES[j] === 'Customer success') x += am; }
    return x;
  }
  var D = {
    dsPL: function () { var o = []; VERS.forEach(function (v) { LINES.forEach(function (l, j) { o.push({ labels: [l, v], values: [plValue(v, j)] }); }); }); return o; },
    dsStream: function () { var o = []; VERS.forEach(function (v) { STREAMS.forEach(function (s, j) { o.push({ labels: [s, v], values: [STR[v][j]] }); }); }); return o; },
    dsLineType: function () { return LINES.map(function (l) { return { labels: [l], values: [!!SUBT[l]] }; }); },
    dsDeptCost: function () { var o = []; VERS.forEach(function (v) { DEPTS.forEach(function (d, j) { M27.forEach(function (m) { o.push({ labels: [d[0], m, v], values: [DC[v][j] / 12] }); }); }); }); return o; },
    dsDeptLine: function () { var o = []; DEPTS.forEach(function (d) { M27.forEach(function (m) { o.push({ labels: [d[0], m], values: [{ name: lineOf(d, m) }] }); }); }); return o; }
  };
  // Which label position each selector filters on; -1 means the selector is not a label (the rows are already FY27
  // totals), so the mock only checks that the frame asks for the twelve FY27 months.
  var POS = { dsPL: { versionList: 1, monthList: -1 }, dsStream: { versionList: 1, monthList: -1 }, dsLineType: {}, dsDeptCost: { versionList: 2, monthList: 1 }, dsDeptLine: { monthList: 1 } };
  function lab(x) { return typeof x === 'string' ? x : (x && x.name) || ''; }
  function filter(rows, f, name) {
    (f || []).forEach(function (x) {
      var p = (POS[name] || {})[x.binding];
      if (p == null) { window.__errors.push('filter on ' + x.binding + ' not mapped for ' + name); return; }
      if (p < 0) { if (x.binding === 'monthList' && x.selection.join(',') !== M27.join(',')) window.__errors.push(name + ' asks for months ' + x.selection.join(',')); return; }
      rows = rows.filter(function (r) { return x.selection.indexOf(lab(r.labels[p])) >= 0; });
    });
    return rows;
  }
  var nActive = 0;
  window.__maxSubs = 0;
  window.PigmentSDK = {
    subscribeToDataSource: function (name, o) {
      nActive++; window.__maxSubs = Math.max(window.__maxSubs, nActive);
      var f = o.dynamicFilters || [], off = 0, dead = false;
      function send() {
        if (dead) return;
        if (!D[name]) { o.onError && o.onError({ message: 'No mock data for ' + name }); return; }
        var rows = filter(D[name](), f, name);
        o.onData({ rows: rows.slice(off, off + 500), totalRowCount: rows.length, rowOffset: off });
      }
      setTimeout(function () { if (!dead) o.onData({ rows: [{ labels: [{ kind: 'loading' }], values: [{ kind: 'loading' }] }], totalRowCount: 1 }); }, 5);
      setTimeout(send, 120 + Math.round(Math.random() * 200));
      return {
        unsubscribe: function () { if (!dead) { dead = true; nActive--; } },
        updateDynamicFilters: function (nf) { f = nf; setTimeout(send, 50); },
        updateScroll: function (s) { off = (s && s.offset) || 0; setTimeout(send, 50); }
      };
    },
    editValue: function () { return Promise.reject({ message: 'A dollar’s journey is read only' }); }
  };
})();
