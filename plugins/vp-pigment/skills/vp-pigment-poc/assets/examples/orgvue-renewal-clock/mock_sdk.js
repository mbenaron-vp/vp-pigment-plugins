// Mock Pigment SDK for the renewal clock harness only (build_frame.py inlines it ahead of the frame body).
// Data is the live renewal list read from the Orgvue POC app on 30 Nov 2026 (Contract ARR, AM view, leadership
// override, Is Plan by version). Test hooks: window.__errors, __writes, __refuse, __maxSubs.
window.__errors = [];
window.addEventListener('error', function (e) { window.__errors.push(String(e.message) + ' @' + e.lineno); });
(function () {
  var REG = ['UK and Ireland', 'North America', 'Europe', 'APAC'];
  var VERS = ['Actual', 'Budget FY27', 'Forecast Nov 26', 'Forecast Dec 26'];
  // name, region, renewal month, ARR, AM view (Dec), AM view (Nov), account manager
  var CON = [
    ['Harrowgate Bank', 0, 'Jan 27', 420000, 0.5, 1, 'Sophie Lane'], ['Northline Energy', 0, 'Dec 26', 310000, 1, 1, 'Sophie Lane'], ['Calder Insurance Group', 0, 'Feb 27', 285000, 1, 1, 'James Okafor'],
    ['Pennant Retail', 0, 'Mar 27', 240000, 0.8, 0.8, 'James Okafor'], ['Severn Water', 0, 'Apr 27', 230000, 1, 1, 'Sophie Lane'], ['Ashby Health Trust', 0, 'Jun 27', 205000, 1, 1, 'James Okafor'],
    ['Marlow Telecom', 0, 'Aug 27', 190000, 1, 1, 'Sophie Lane'], ['Kingsway Logistics', 0, 'Oct 27', 175000, 1, 1, 'James Okafor'], ['Thamesmead Council', 0, 'Nov 27', 120000, 1, 1, 'Sophie Lane'],
    ['Redwood Pharma', 1, 'Dec 26', 395000, 1, 1, 'Megan Ross'], ['Halcyon Health', 1, 'Jan 27', 360000, 1, 1, 'Megan Ross'], ['Bayfront Financial', 1, 'Feb 27', 330000, 0.7, 0.7, 'Carlos Diaz'],
    ['Summit Aerospace', 1, 'Mar 27', 300000, 1, 1, 'Carlos Diaz'], ['Delta Ridge Mining', 1, 'Apr 27', 165000, 0, 0, 'Megan Ross'], ['Lakeshore Foods', 1, 'May 27', 255000, 1, 1, 'Megan Ross'],
    ['Cascade Software', 1, 'Jun 27', 125000, 1, 1, 'Carlos Diaz'], ['Prairie Mutual', 1, 'Jul 27', 230000, 1, 1, 'Carlos Diaz'], ['Granite Systems', 1, 'Sep 27', 210000, 1, 1, 'Megan Ross'],
    ['Maple Leaf Utilities', 1, 'Nov 27', 185000, 1, 1, 'Carlos Diaz'], ['Brabant Logistics', 2, 'Dec 26', 115000, 1, 1, 'Pieter Smit'], ['Rhinehaven Chemie', 2, 'Jan 27', 280000, 1, 1, 'Pieter Smit'],
    ['Nordvik Shipping', 2, 'Mar 27', 245000, 1, 1, 'Pieter Smit'], ['Lumen Telecom', 2, 'May 27', 220000, 0.85, 0.85, 'Ines Duarte'], ['Alpenbank', 2, 'Jul 27', 195000, 1, 1, 'Ines Duarte'],
    ['Vireo Energia', 2, 'Sep 27', 170000, 1, 1, 'Pieter Smit'], ['Hanseatic Insurance', 2, 'Nov 27', 150000, 1, 1, 'Ines Duarte'], ['Kiwi Dairy Co-op', 3, 'Dec 26', 95000, 1, 1, 'Olivia Grant'],
    ['Tasman Resources', 3, 'Feb 27', 210000, 1, 1, 'Olivia Grant'], ['Coral Sea Health', 3, 'Jun 27', 160000, 0.9, 0.9, 'Olivia Grant'], ['Southern Cross Telco', 3, 'Oct 27', 140000, 1, 1, 'Olivia Grant']
  ];
  var IN = { am: {}, ovr: {} };
  CON.forEach(function (c) { IN.am['Forecast Dec 26|' + c[0]] = c[4]; IN.am['Forecast Nov 26|' + c[0]] = c[5]; });
  IN.ovr['Forecast Dec 26|Pennant Retail'] = 0.9;
  var MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function months(y, m, n) { var o = []; for (var i = 0; i < n; i++) { var k = m + i; o.push(MN[k % 12] + ' ' + (y + Math.floor(k / 12))); } return o; }
  function fyOf(lbl) { var p = lbl.split(' '), mi = MN.indexOf(p[0]), y = +p[1]; return 'FY ' + (mi >= 3 ? y + 1 : y); }
  var PLAN = { 'Budget FY27': months(26, 3, 12), 'Forecast Nov 26': months(26, 10, 17), 'Forecast Dec 26': months(26, 11, 16) };

  var GEN = {
    dsRenew: function () {
      var rows = [];
      VERS.forEach(function (v) {
        CON.forEach(function (c) {
          var k = v + '|' + c[0], am = IN.am[k], ov = IN.ovr[k];
          var am2 = am == null ? null : am, ov2 = ov == null ? null : ov, fin = ov2 != null ? ov2 : am2;
          rows.push({ labels: [REG[c[1]], c[2], c[0], v], values: [c[3], am2, ov2, fin] });
        });
      });
      return rows;
    },
    dsPlan: function () { var rows = []; Object.keys(PLAN).forEach(function (v) { PLAN[v].forEach(function (m) { rows.push({ labels: [fyOf(m), m, v], values: [true] }); }); }); return rows; },
    dsAM: function () { return CON.map(function (c) { return { labels: [c[0]], values: [c[6]] }; }); }
  };
  var LISTS = { regionList: REG, versionList: VERS };
  var live = {}, nid = 0;
  window.__writes = []; window.__refuse = false; window.__maxSubs = 0;
  window.__subs = function () { return Object.keys(live).map(function (k) { return live[k].name; }); };
  function count() { var n = Object.keys(live).length; if (n > window.__maxSubs) window.__maxSubs = n; if (n > 10) window.__errors.push('more than 10 subscriptions'); }
  function emit(s) { setTimeout(function () { if (!live[s.id]) return; var rows = GEN[s.name](); s.opts.onData({ rows: rows, rowOffset: 0, totalRowCount: rows.length }); }, 60); }
  window.PigmentSDK = {
    subscribeToDataSource: function (name, opts) {
      if (!GEN[name]) { window.__errors.push('no mock for ' + name); return { unsubscribe: function () { }, updateDynamicFilters: function () { }, updateScroll: function () { } }; }
      var s = { id: ++nid, name: name, opts: opts }; live[s.id] = s; count();
      setTimeout(function () { if (live[s.id]) opts.onData({ rows: [{ labels: [{ kind: 'loading' }], values: [{ kind: 'loading' }] }], rowOffset: 0, totalRowCount: 1 }); }, 10);
      emit(s);
      return { unsubscribe: function () { delete live[s.id]; }, updateDynamicFilters: function () { emit(s); }, updateScroll: function () { } };
    },
    subscribeToItems: function (name, opts) {
      setTimeout(function () { if (!LISTS[name]) { opts.onError(new Error('no mock list ' + name)); return; } opts.onData({ items: LISTS[name].slice(), partialResult: false }); }, 30);
      return { unsubscribe: function () { } };
    },
    editValue: function (sink, coords, value) {
      window.__writes.push([sink, coords, value]);
      return new Promise(function (res, rej) {
        setTimeout(function () {
          if (window.__refuse) { rej(new Error('Write refused (mock)')); return; }
          var k = coords.versionList + '|' + coords.contractList;
          if (sink === 'amViewSink') IN.am[k] = value; else if (sink === 'overrideSink') IN.ovr[k] = value; else { rej(new Error('unknown sink ' + sink)); return; }
          res({});
          setTimeout(function () { Object.keys(live).forEach(function (id) { if (live[id].name === 'dsRenew') emit(live[id]); }); }, 300);
        }, 120);
      });
    },
    addItem: function () { return Promise.reject(new Error('not used')); },
    editItem: function () { return Promise.reject(new Error('not used')); }
  };
})();
