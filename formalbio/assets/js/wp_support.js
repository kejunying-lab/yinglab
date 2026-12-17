(function () {
'use strict';
var FB = window.FB = window.FB || {};
var cache = typeof WeakMap === 'function' ? new WeakMap() : null;
function index(D) {
var ix = cache && cache.get(D);
if (ix) return ix;
ix = { byClaim: {}, ids: null, idOf: {} };
['library'].forEach(function (p) {
var rows = D.T[p], by = [];
for (var c = 0; c < D.claims.length; c++) by.push([]);
for (var t = 0; t < rows.length; t++) by[rows[t][0]].push(t);
ix.byClaim[p] = by;
});
ix.ids = D.el.map(function (e, i) { return elementId(D, i); });
ix.ids.forEach(function (id, i) { ix.idOf[id] = i; });
if (cache) cache.set(D, ix);
return ix;
}
function elementId(D, i) {
var e = D.el[i];
if (e.id) return e.id;
var card = D.el[e.card].n;
return e.k + ':' + card + '|' + card + '/' + e.n;
}
function evaluate(D, profile, failed, terms) {
profile = 'library';
var ix = index(D);
var G = D.G[profile], rows = D.T[profile];
var gfail = {};
var groups = [];
function failElement(e) {
var g = G[e];
if (g >= 0 && !gfail[g]) { gfail[g] = true; groups.push(g); }
}
(failed || []).forEach(function (e) {
if (D.el[e].k === 'prob') {
D.el.forEach(function (element, i) {
if (element.k === 't' && element.f) failElement(i);
});
} else {
failElement(e);
}
});
var off = new Uint8Array(rows.length);
var extra = {};
(terms || []).forEach(function (t) { extra[t] = true; });
for (var t = 0; t < rows.length; t++) {
if (extra[t]) { off[t] = 1; continue; }
var gs = rows[t][1];
for (var j = 0; j < gs.length; j++) { if (gfail[gs[j]]) { off[t] = 1; break; } }
}
var by = ix.byClaim[profile];
var cls = new Array(D.claims.length);
for (var c = 0; c < D.claims.length; c++) {
var ts = by[c];
if (!ts.length) { cls[c] = 'n'; continue; }
var alive = 0, rBefore = {}, rAfter = {}, aBefore = {}, aAfter = {}, k;
for (k = 0; k < ts.length; k++) {
var row = rows[ts[k]];
rBefore[row[2]] = 1; aBefore[row[3]] = 1;
if (!off[ts[k]]) { alive++; rAfter[row[2]] = 1; aAfter[row[3]] = 1; }
}
if (!alive) { cls[c] = 'a'; continue; }
if (Object.keys(rBefore).length !== Object.keys(rAfter).length) { cls[c] = 'd'; continue; }
cls[c] = Object.keys(aBefore).length !== Object.keys(aAfter).length ? 'c' : 'u';
}
var hold = null;
if (D.m) {
hold = new Uint8Array(D.m.length);
for (t = 0; t < rows.length; t++) { if (!off[t]) hold[rows[t][4]] = 1; }
}
return { cls: cls, off: off, hold: hold, groups: groups, profile: profile };
}
function tally(D, res, claimIdx) {
var out = { before: 0, after: 0, a: 0, d: 0, c: 0, u: 0, n: 0, total: 0 };
(claimIdx || D.claims.map(function (_, i) { return i; })).forEach(function (c) {
var ch = res.cls[c];
out.total++;
out[ch]++;
if (ch !== 'n') out.before++;
if (ch === 'd' || ch === 'c' || ch === 'u') out.after++;
});
return out;
}
 
function typed(D, c) {
var cl = D.claims[c];
return D.rels[cl.r].id + '(' + cl.a.map(function (a) { return a[0] + ': ' + D.ents[a[1]].h; }).join(', ') + ')'
+ (cl.dir && cl.dir !== 'not_directional' ? ' ' + cl.dir.replace(/_/g, ' ') : '');
}
 
function short(D, c) {
var cl = D.claims[c];
return D.rels[cl.r].id + '(' + cl.a.map(function (a) { return D.ents[a[1]].h; }).join(', ') + ')';
}
FB.WPSupport = {
evaluate: evaluate, tally: tally, typed: typed, short: short,
elementId: elementId,
find: function (D, id) { var i = index(D).idOf[id]; return i === undefined ? -1 : i; },
ids: function (D) { return index(D).ids; },
termsOf: function (D, profile, c) { return index(D).byClaim['library'][c]; }
};
if (typeof module !== 'undefined' && module.exports) module.exports = FB.WPSupport;
})();
