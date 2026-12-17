(function () {
'use strict';
var FB = (typeof window !== 'undefined' ? window : globalThis).FB = (typeof window !== 'undefined' ? window : globalThis).FB || {};
function prepare(D, PJ) {
var T = D.T['library'], ng = PJ.groups.length;
var byClaim = {};
for (var t = 0; t < T.length; t++) {
var row = T[t], c = row[0];
var rs = byClaim[c] || (byClaim[c] = { order: [], map: {} });
if (!rs.map[row[2]]) { rs.map[row[2]] = []; rs.order.push(row[2]); }
rs.map[row[2]].push(t);
}
var anchors = PJ.anchors, routes = [], W = [], idx = {};
for (var i = 0; i < anchors.length; i++) {
var rr = byClaim[anchors[i]], list = [];
idx[anchors[i]] = i;
for (var k = 0; k < rr.order.length; k++) {
var ts = rr.map[rr.order[k]], v = new Float64Array(ng);
for (var j = 0; j < ts.length; j++) { var gs = T[ts[j]][1]; for (var q = 0; q < gs.length; q++) v[gs[q]] += 1; }
for (q = 0; q < ng; q++) v[q] /= ts.length;
list.push({ id: rr.order[k], terms: ts, v: v });
}
routes.push(list);
W.push(mean(list.map(function (r) { return r.v; }), ng));
}
var C = PJ.clusters.map(function (c) { return Float64Array.from(c.c); });
return { D: D, PJ: PJ, ng: ng, routes: routes, W: W, C: C, idx: idx, xy: PJ.xy, scale: PJ.method.scale };
}
function mean(vs, ng) {
var m = new Float64Array(ng);
for (var i = 0; i < vs.length; i++) for (var g = 0; g < ng; g++) m[g] += vs[i][g];
for (g = 0; g < ng; g++) m[g] /= vs.length;
return m;
}
function dist(a, b) { var s = 0; for (var g = 0; g < a.length; g++) { var d = a[g] - b[g]; s += d * d; } return Math.sqrt(s); }
 
function place(Y, deltas, start) {
var x0 = start[0], x1 = start[1], n = Y.length;
for (var it = 0; it < 4000; it++) {
var a0 = 0, a1 = 0;
for (var j = 0; j < n; j++) {
var d0 = x0 - Y[j][0], d1 = x1 - Y[j][1], d = Math.sqrt(d0 * d0 + d1 * d1);
if (d > 1e-12) { a0 += Y[j][0] + deltas[j] * d0 / d; a1 += Y[j][1] + deltas[j] * d1 / d; }
else { a0 += Y[j][0]; a1 += Y[j][1]; }
}
var n0 = a0 / n, n1 = a1 / n;
if (Math.max(Math.abs(n0 - x0), Math.abs(n1 - x1)) < 1e-12) { x0 = n0; x1 = n1; break; }
x0 = n0; x1 = n1;
}
return [x0, x1];
}
function nearest(C, w) {
var best = 0, bd = Infinity;
for (var c = 0; c < C.length; c++) { var d = dist(C[c], w); if (d < bd - 1e-12) { bd = d; best = c; } }
return best;
}
var memo = typeof WeakMap === 'function' ? new WeakMap() : null;
function state(ctx, res) {
var hit = memo && memo.get(res);
if (hit && hit.ctx === ctx) return hit.st;
var n = ctx.routes.length, xy = new Array(n), cl = new Array(n), kind = new Array(n), wv = new Array(n);
for (var i = 0; i < n; i++) {
var rs = ctx.routes[i], alive = [];
for (var k = 0; k < rs.length; k++) {
var ts = rs[k].terms, live = false;
for (var j = 0; j < ts.length; j++) if (!res.off[ts[j]]) { live = true; break; }
if (live) alive.push(rs[k].v);
}
if (!alive.length) { kind[i] = 'a'; xy[i] = ctx.xy[i]; cl[i] = ctx.PJ.cluster[i]; wv[i] = null; continue; }
if (alive.length === rs.length) { kind[i] = 'u'; xy[i] = ctx.xy[i]; cl[i] = ctx.PJ.cluster[i]; wv[i] = ctx.W[i]; continue; }
var w = mean(alive, ctx.ng), deltas = new Array(n);
for (j = 0; j < n; j++) deltas[j] = dist(ctx.W[j], w) * ctx.scale;
kind[i] = 'd'; wv[i] = w;
xy[i] = place(ctx.xy, deltas, ctx.xy[i]);
cl[i] = nearest(ctx.C, w);
}
var st = { xy: xy, cl: cl, kind: kind, w: wv };
if (memo) memo.set(res, { ctx: ctx, st: st });
return st;
}
FB.ProjCore = { prepare: prepare, state: state, place: place, nearest: nearest };
if (typeof module !== 'undefined' && module.exports) module.exports = FB.ProjCore;
})();
