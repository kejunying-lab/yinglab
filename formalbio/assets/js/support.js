(function () {
'use strict';
var root = typeof window !== 'undefined' ? window : globalThis;
var FB = root.FB = root.FB || {};
function lowerNs(id) { var i = id.indexOf(':'); return i < 0 ? id : id.slice(0, i).toLowerCase() + id.slice(i); }
 
function args(A, elements) {
var out = { tokens: [], contracts: [], conditions: [], defeaters: [], problematic: false };
var controls = {};
(A.controls || []).forEach(function (c) { controls[c.id] = c; });
(elements || []).forEach(function (e) {
if (controls[e]) {
var a = controls[e].args;
if (a.problematic) out.problematic = true;
['tokens', 'contracts', 'conditions', 'defeaters'].forEach(function (k) { (a[k] || []).forEach(function (v) { out[k].push(v); }); });
} else if (e === 'prob') out.problematic = true;
else if (e.indexOf('t:') === 0) out.tokens.push(e.slice(2));
else if (e.indexOf('k:') === 0) out.contracts.push(e.slice(2));
else if (e.indexOf('c:') === 0) out.conditions.push(e.slice(2));
else if (e.indexOf('d:') === 0) out.defeaters.push(e.slice(2));
});
return out;
}
function index(A, S) {
if (S.__ix && S.__ix.A === A) return S.__ix;
var ix = { A: A, tok: {}, name: {}, con: {} };
A.tokens.forEach(function (t, i) { ix.tok[lowerNs(t.id)] = i; });
S.names.forEach(function (n, i) { ix.name[n] = i; });
A.contracts.forEach(function (c, i) { ix.con[c.id] = i; });
Object.defineProperty(S, '__ix', { value: ix, enumerable: false, configurable: true });
return ix;
}
 
function scoped(S, query, known) {
var hits = [];
if (query.indexOf('|') >= 0) {
var i = S.names.indexOf(query);
if (i >= 0 && known.indexOf(i) >= 0) hits.push(i);
return hits;
}
known.forEach(function (i) { if (S.names[i].split('|').slice(1).join('|') === query) hits.push(i); });
return hits;
}
function evaluate(A, S, profile, elements) {
profile = 'library';
var ix = index(A, S), a = args(A, elements), terms = S.terms[profile], known = S.known[profile];
var failedTok = {}, failedCon = {}, failedCond = {}, asserted = {}, un = [];
a.tokens.forEach(function (q) {
var i = ix.tok[lowerNs(q)];
if (i === undefined) un.push(q); else failedTok[i] = 1;
});
if (a.problematic) (S.prob[profile] || []).forEach(function (i) { failedTok[i] = 1; });
a.contracts.forEach(function (q) {
var i = ix.con[q];
if (i === undefined || known.k.indexOf(i) < 0) un.push(q); else failedCon[i] = 1;
});
a.conditions.forEach(function (q) {
var hits = scoped(S, q, known.c);
if (!hits.length) un.push(q);
hits.forEach(function (i) { failedCond[i] = 1; });
});
a.defeaters.forEach(function (q) {
var hits = scoped(S, q, known.d);
if (!hits.length) un.push(q);
hits.forEach(function (i) { asserted[i] = 1; });
});


var before = {}, after = {}, termHolds = {}, termSeen = {}, cut = [];
function add(map, n, d) {
var m = map[n] || (map[n] = { g: {}, s: {}, any: false });
m.g[d.g] = 1; m.s[d.s] = 1; m.any = true;
}
(terms || []).forEach(function (d) {
var n = A.terms[d.i].n;
add(before, n, d);
termSeen[d.i] = 1;
var off = d.t.some(function (i) { return failedTok[i]; }) || d.k.some(function (i) { return failedCon[i]; }) ||
d.c.some(function (i) { return failedCond[i]; }) || d.d.some(function (i) { return asserted[i]; });
if (!off) { add(after, n, d); termHolds[d.i] = 1; }
});
Object.keys(termSeen).forEach(function (i) { if (!termHolds[i]) cut.push(+i); });
function sameKeys(x, y) {
var a = Object.keys(x), b = Object.keys(y);
return a.length === b.length && a.every(function (k) { return y[k]; });
}
var present = {}, supported = {};
A.frames[profile].present.forEach(function (i) { present[i] = 1; });
A.frames[profile].supported.forEach(function (i) { supported[i] = 1; });
var c = '', b = 0, kept = 0, lost = 0, thin = 0, chg = 0;
A.conclusions.forEach(function (_, i) {
var ch, was = before[i], now = after[i];
if (!present[i]) ch = '-';
else if (!supported[i]) ch = 'n';
else if (!now) ch = 'a';
else if (Object.keys(was.g).some(function (g) { return !now.g[g]; })) ch = 'd';
else if (!sameKeys(was.s, now.s)) ch = 'c';
else ch = 'u';
if (supported[i] && present[i]) b++;
if (ch === 'u' || ch === 'd' || ch === 'c') kept++;
if (ch === 'a') lost++;
if (ch === 'd') thin++;
if (ch === 'c') chg++;
c += ch;
});
var w = [];
Object.keys(failedTok).forEach(function (i) { w.push('t:' + A.tokens[i].id); });
Object.keys(failedCon).forEach(function (i) { w.push('k:' + A.contracts[i].id); });
Object.keys(failedCond).forEach(function (i) { w.push('c:' + S.names[i]); });
Object.keys(asserted).forEach(function (i) { w.push('d:' + S.names[i]); });
w.sort();
cut.sort(function (x, y) { return x - y; });
return { c: c, b: b, a: kept, lost: lost, thin: thin, chg: chg, w: w, x: cut, un: un.sort() };
}


function key(profile, elements) {
var seen = {}, list = (elements || []).filter(function (e) { if (seen[e]) return false; seen[e] = 1; return true; });
return 'p=library&on=' + list.sort().join(',');
}
FB.Support = { evaluate: evaluate, args: args, key: key, version: 1 };
})();
