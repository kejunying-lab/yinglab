(function () {
'use strict';
var W = window, FB = W.FB || {}, WP = FB.WP, d3 = W.d3;
if (!WP || !d3) return;
var D = WP.D, S = WP.S;
var $ = function (id) { return document.getElementById(id); };
var PROF = 'library', T11 = D.T[PROF], G11 = D.G[PROF];
var HOP = 400;
var stage = $('wp-stage'), host = $('wp-canvas-host'), canvas = $('wp-canvas');
if (!stage || !canvas) return;
var ctx = canvas.getContext('2d');
var named = {};
D.named.forEach(function (n) { named[n.id] = n; });
 
var nodes = [], K = { t: [], r: [], k: [], x: [], m: [], q: [] }, nodeOfEl = {}, reagKey = {};
var edges = [], mqEdges = [], adj = [], xMembers = [], xRoutes = [], qRoutes = [], xOfEl = {}, hubNodes = {};
var labelKey = [], labelCount = {};
function buildGraph(LY0) {
function addNodes(kind, refs) {
refs.forEach(function (ref, i) { var n = { i: nodes.length, kind: kind, ref: ref, j: i, x: 0, y: 0, fx: 0, fy: 0, papers: [] }; nodes.push(n); K[kind].push(n); });
}
addNodes('t', LY0.tok); addNodes('r', LY0.reag); addNodes('k', LY0.card);
addNodes('x', D.x.map(function (_, i) { return i; })); addNodes('m', D.m.map(function (_, i) { return i; }));
addNodes('q', D.claims.map(function (_, i) { return i; }));
K.t.forEach(function (n) { n.papers = D.el[n.ref].p; nodeOfEl[n.ref] = n; });
K.k.forEach(function (n) { n.papers = D.el[n.ref].p; nodeOfEl[n.ref] = n; });
K.r.forEach(function (n) { n.papers = [n.ref[2]]; reagKey[n.ref.join('|')] = n; });
K.x.forEach(function (n) { n.papers = [D.x[n.ref].p]; });
K.m.forEach(function (n) { n.papers = [D.x[D.m[n.ref].x].p]; });
K.q.forEach(function (n) { n.papers = [D.claims[n.ref].p]; });
LY0.hubs.forEach(function (h) { var n = h[0] === 'r' ? reagKey[h[1].join('|')] : nodeOfEl[h[1]]; if (n) hubNodes[n.i] = true; });
var termsOfMQ = {}, routedXQ = {};
T11.forEach(function (row, t) { var key = row[4] + '|' + row[0]; (termsOfMQ[key] = termsOfMQ[key] || []).push(t); });
function edge(a, b, kind, terms) { var e = { a: a, b: b, kind: kind, terms: terms || null, hub: !!(hubNodes[a.i] || hubNodes[b.i]) }; edges.push(e); return e; }
D.x.forEach(function (x, xi) {
xMembers.push([]); xRoutes.push([]);
var xn = K.x[xi];
x.tok.forEach(function (t) { edge(nodeOfEl[t], xn, 'tx'); xMembers[xi].push(nodeOfEl[t]); });
x.un.forEach(function (u) { var r = reagKey[u[0] + '|' + u[1] + '|' + x.p]; edge(r, xn, 'rx'); xMembers[xi].push(r); });
x.k.concat(x.sk).forEach(function (k) { edge(nodeOfEl[k], xn, 'kx'); xMembers[xi].push(nodeOfEl[k]); });
x.tok.concat(x.k, x.sk).forEach(function (e) { (xOfEl[e] = xOfEl[e] || []).push(xi); });
});
D.claims.forEach(function () { qRoutes.push([]); });
D.m.forEach(function (m, mi) {
edge(K.x[m.x], K.m[mi], 'xm');
xRoutes[m.x].push(mi);
var qs = {};
m.sup.forEach(function (q) { qs[q] = 1; });
T11.forEach(function (row) { if (row[4] === mi) qs[row[0]] = 1; });
Object.keys(qs).map(Number).sort(function (a, b) { return a - b; }).forEach(function (q) {
mqEdges.push(edge(K.m[mi], K.q[q], 'mq', termsOfMQ[mi + '|' + q] || []));
qRoutes[q].push(mi);
routedXQ[m.x + '|' + q] = 1;
});
});
D.claims.forEach(function (c, qi) { c.x.forEach(function (xi) { if (!routedXQ[xi + '|' + qi]) edge(K.x[xi], K.q[qi], 'xq'); }); });
adj = nodes.map(function () { return []; });
edges.forEach(function (e) { adj[e.a.i].push(e); adj[e.b.i].push(e); });

var stackOf = {};
D.stacks.forEach(function (s, si) { s.c.forEach(function (c) { stackOf[c] = si; }); });
D.claims.forEach(function (c, qi) { var key = (stackOf[qi] === undefined ? 'q' + qi : stackOf[qi]) + '|' + c.w; labelKey[qi] = key; labelCount[key] = (labelCount[key] || 0) + 1; });
}
 
var LAYOUTS = {}, orient = null, LY = null, HX = [], HQ = [], NEB = [], quad = null, frame = null, islands = [], shared = null, figs = [];
function loadLayout(o, done) {
var key = 'wph_' + o;
if (W.FORMALBIO[key]) { LAYOUTS[o] = W.FORMALBIO[key]; done(); return; }
var s = document.createElement('script');
s.src = 'data/wp/hero_' + o + '.js';
s.onload = function () { LAYOUTS[o] = W.FORMALBIO[key]; done(); };
s.onerror = function () { $('wp-result').textContent = 'The network layout did not load. The table under Records and checks lists every conclusion.'; };
document.head.appendChild(s);
}
function hullPath(loops, u) {
var path = new Path2D();
loops.forEach(function (arr) {
var n = arr.length / 2, pts = [], x = 0, y = 0;
for (var i = 0; i < n; i++) { x += arr[2 * i]; y += arr[2 * i + 1]; pts.push([x * u, y * u]); }
var a = pts[n - 1], b = pts[0];
path.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; path.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
path.closePath();
});
return path;
}
function buildGeometry() {
LY = LAYOUTS[orient];
var u = 1 / LY.unit, hu = LY.hullq / LY.unit;
nodes.forEach(function (n) { var xy = LY.pos[n.kind][n.j]; n.fx = xy[0] * u; n.fy = xy[1] * u; n.x = n.fx; n.y = n.fy; });
HX = LY.hx.map(function (l) { return hullPath(l, hu); });
HQ = LY.hc.map(function (l) { return hullPath(l, hu); });
NEB = [0, 1].map(function (p) { var path = new Path2D(); D.x.forEach(function (x, xi) { if (x.p === p) path.addPath(HX[xi]); }); return path; });
quad = d3.quadtree().x(function (n) { return n.fx; }).y(function (n) { return n.fy; }).addAll(nodes);
frame = { w: LY.frame[0] * u, h: LY.frame[1] * u };
islands = LY.islands.map(function (b) { return { x0: b[0] * u, y0: b[1] * u, x1: b[2] * u, y1: b[3] * u }; });
var sh = nodes.filter(function (n) { return (n.kind === 't' || n.kind === 'k') && n.papers.length > 1; });
shared = { n: sh, cx: d3.mean(sh, function (n) { return n.fx; }), y0: d3.min(sh, function (n) { return n.fy; }), y1: d3.max(sh, function (n) { return n.fy; }),
x0: d3.min(sh, function (n) { return n.fx; }), x1: d3.max(sh, function (n) { return n.fx; }) };
figs = LY.figs.map(function (f) { return { lab: f[0], x: f[1] * u, y: f[2] * u }; });
paperPts = null;
if (typeof kb !== 'undefined') kb.cols = null;
}
 
var res = null;
var V = { cls: [], off: null, hold: null, hit: null, failedNodes: new Set(), partial: new Set(), focus: null, active: false };
var REST = null; 
var dimA = { from: 1, to: 1, t0: 0 };


function focusOf(to) {
var f = new Set();
V.failedNodes.forEach(function (i) { f.add(i); });
V.partial.forEach(function (i) { f.add(i); });
for (var x = 0; x < D.x.length; x++) if (to.hit[x]) f.add(K.x[x].i);
for (var m = 0; m < D.m.length; m++) if (REST && to.hold[m] !== REST.hold[m]) f.add(K.m[m].i);
for (var q = 0; q < D.claims.length; q++) { var c = to.cls[q]; if (c === 'a' || c === 'd' || c === 'c') f.add(K.q[q].i); }
return f;
}
function dimLevel(now) {
var u = Math.max(0, Math.min(1, (now - dimA.t0) / 420));
return dimA.from + (dimA.to - dimA.from) * (1 - Math.pow(1 - u, 3));
}
function setDim(active, now) {
var cur = dimLevel(now || performance.now()), to = active ? 0.3 : 1;
if (Math.abs(to - dimA.to) < 1e-6) return;
dimA = { from: REDUCED ? to : cur, to: to, t0: now || performance.now() };
}
function hitOf(r) {
var hit = new Uint8Array(D.x.length), fg = {};
for (var t = 0; t < r.off.length; t++) if (r.off[t]) hit[D.m[T11[t][4]].x] = 1;
r.groups.forEach(function (g) { fg[g] = 1; });
D.el.forEach(function (e, i) { if (G11[i] >= 0 && fg[G11[i]] && xOfEl[i]) xOfEl[i].forEach(function (x) { hit[x] = 1; }); });
return hit;
}
function failedNodesOf(r) {
var fg = {}, s = new Set();
r.groups.forEach(function (g) { fg[g] = 1; });
WP.eff().forEach(function (e) { if (nodeOfEl[e]) s.add(nodeOfEl[e].i); });
nodes.forEach(function (n) { if ((n.kind === 't' || n.kind === 'k') && G11[n.ref] >= 0 && fg[G11[n.ref]]) s.add(n.i); });
return s;
}
function partialOf() {
var s = new Set(), w = WP.whatif();
if (w === 'otssp' || w === 'both') s.add(nodeOfEl[D.rule.otssp_card].i);
WP.eff().forEach(function (e) { var el = D.el[e]; if ((el.k === 'c' || el.k === 'd') && nodeOfEl[el.card]) s.add(nodeOfEl[el.card].i); });
return s;
}
function snapshot(r) { return { cls: r.cls.slice(), off: Uint8Array.from(r.off), hold: Uint8Array.from(r.hold), hit: hitOf(r) }; }
function applyFinal(to) { V.cls = to.cls; V.off = to.off; V.hold = to.hold; V.hit = to.hit; }
 
var cw = 0, ch = 0, dpr = 1, Tz = d3.zoomIdentity, fitT = d3.zoomIdentity;
var REDUCED = WP.reduced();
var zoom = d3.zoom().scaleExtent([0.2, 9]).clickDistance(4).filter(function (ev) {
if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;
if (ev.type === 'dblclick') return false;
if (ev.type && ev.type.indexOf('touch') === 0) return !!ev.touches && ev.touches.length >= 2;
return !ev.button;
}).on('zoom', function (ev) { Tz = ev.transform; kick(); hideTip(); });
var csel = d3.select(canvas);
csel.call(zoom).on('dblclick.zoom', null);
function phone() { return cw < 720; }
function drawerW() { var d = $('wp-drawer'); return d.hidden || phone() ? 0 : d.offsetWidth; }
 
function menuW() {
var m = $('wp-menu');
if (!m || m.hidden || W.innerWidth < 900) return 0;
var hr = host.getBoundingClientRect(), r = m.getBoundingClientRect();
return Math.max(0, r.right - hr.left + 12);
}
function barReserve() { var b = $('wp-bar'); return (b ? b.offsetHeight : 44) + 6; }
function safeArea() {
var hr = host.getBoundingClientRect();
var top = 8;
if (!phone()) top = Math.max(top, resultBox().getBoundingClientRect().bottom - hr.top + 8);
else { var kc = host.querySelector('.wp-corner'); if (kc) top = Math.max(top, kc.getBoundingClientRect().bottom - hr.top + 4); }


var bottom = phone() ? ch - barReserve() : $('wp-bar').getBoundingClientRect().top - hr.top - 6;
var left = 12 + menuW();
var right = cw - 12 - drawerW();
return { x: left, y: top, w: Math.max(120, right - left), h: Math.max(120, bottom - top) };
}


function fitArea() {
var a = safeArea();
if (!phone()) return a;
var vh = W.visualViewport ? W.visualViewport.height : W.innerHeight;
var seen = vh - (host.getBoundingClientRect().top + W.scrollY) - barReserve();
if (seen > 160 && a.y + a.h > seen) a.h = Math.max(120, seen - a.y);
return a;
}
function fitTransform(b, pad, kmax, padY, area) {
var a = area || safeArea(), py = padY === undefined ? pad : padY;
var k = Math.min(kmax || 9, (a.w - 2 * pad) / (b.x1 - b.x0), (a.h - 2 * py) / (b.y1 - b.y0));
return d3.zoomIdentity.translate(a.x + a.w / 2 - k * (b.x0 + b.x1) / 2, a.y + a.h / 2 - k * (b.y0 + b.y1) / 2).scale(k);
}

function fitFrame() { return fitTransform({ x0: 0, y0: 0, x1: frame.w, y1: frame.h }, 4, 9, phone() ? 40 : 4, fitArea()); }


function pickOrient() {
var fr = D.frames, a = fitArea();
if (!fr) return cw / Math.max(1, ch) < 0.95 ? 'P' : 'L';
var py = phone() ? 40 : 4;
var k = function (f) { return Math.min((a.w - 8) / f[0], (a.h - 2 * py) / f[1]); };
return k(fr.P) > k(fr.L) * 1.02 ? 'P' : 'L';
}
var stripH = 0;


function sizeStage() {
var top = stage.getBoundingClientRect().top + W.scrollY, vh = W.visualViewport ? W.visualViewport.height : W.innerHeight;
if (W.innerWidth >= 720) stage.style.height = Math.max(520, Math.round(vh - top)) + 'px';
else if (W.innerWidth < 560) {
var rb = resultBox().offsetHeight || 0, bar = $('wp-bar') ? $('wp-bar').offsetHeight : 45;
stage.style.height = Math.round(rb + bar + Math.max(440, 0.6 * vh)) + 'px';
} else stage.style.height = Math.max(400, Math.round(Math.min(vh - top, vh * 0.9))) + 'px';
}
function measure() {
var r = host.getBoundingClientRect();
cw = Math.max(200, Math.round(r.width)); ch = Math.max(200, Math.round(r.height));
}
function resize(keepView) {
sizeStage();
placeKey();
measure();
dpr = Math.min(2, W.devicePixelRatio || 1);
canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
var o = pickOrient();
if (o !== orient) {
if (!LAYOUTS[o]) { loadLayout(o, function () { resize(false); }); if (!LY) return; }
else { orient = o; buildGeometry(); keepView = false; }
}
fitT = fitFrame();
refreshStrip();
zoom.scaleExtent([fitT.k * 0.7, Math.max(9, fitT.k * 14)]).translateExtent([[-frame.w * 0.6, -frame.h * 0.6], [frame.w * 1.6, frame.h * 1.6]]);
if (!keepView) csel.call(zoom.transform, fitT);
kick();
}
function resultBox() { return stage.querySelector('.wp-result-box') || $('wp-result'); }


function placeKey() {
var key = $('wp-key'), moved = $('wp-key-moved'), open = key && key.querySelector('.wp-key-open');
if (!key || !moved || !open) return;
var small = W.innerWidth < 720;
Array.prototype.forEach.call(document.querySelectorAll('.wp-key-row'), function (row) {
if (small && row.parentNode !== moved) moved.appendChild(row);
else if (!small && row.parentNode !== key) key.insertBefore(row, open);
});
}
function refreshStrip() { stripH = phone() ? 0 : Math.max(0, resultBox().getBoundingClientRect().bottom - host.getBoundingClientRect().top + 4); }
var flying = 0;
function fly(t, ms, done) {
if (REDUCED || !ms) { csel.call(zoom.transform, t); if (done) done(); return; }
flying++;
var fin = function () { flying = Math.max(0, flying - 1); if (done) done(); };
csel.transition().duration(ms).ease(d3.easeCubicInOut).call(zoom.transform, t).on('end', fin).on('interrupt', fin);
}
 
var C = {};
function readColours() {
var cs = getComputedStyle(document.documentElement);
['ground', 'panel', 'ink', 'ink-2', 'ink-3', 'rule', 'licensed', 'withheld', 'highlight', 'wp-a', 'wp-b', 'wp-lost'].forEach(function (k) { C[k] = cs.getPropertyValue('--' + k).trim(); });
C.tint = parseFloat(cs.getPropertyValue('--wp-tint')) || 0.08;
C.paper = [C['wp-a'], C['wp-b']];
C.dark = cs.getPropertyValue('color-scheme').trim() === 'dark';
labelW.clear();
}
function alpha(hex, a) {
var h = hex.replace('#', '');
var v = h.length === 3 ? h.split('').map(function (c) { return parseInt(c + c, 16); }) : [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')';
}
 
var raf = 0, dirty = true, visible = true, wave = null, pulse = null, pending = null, lastWave = null, lostPulse = null;
var meter = { on: false, times: [] };
function kick() { dirty = true; if (!raf && visible && LY) raf = requestAnimationFrame(frameTick); }
function frameTick(now) {
raf = 0;
var anim = false;
if (wave) { anim = true; if (now - wave.t0 > wave.end) finishWave(); }
if (pulse) { anim = true; if (now - pulse.t0 > 1900) pulse = null; }
if (now - dimA.t0 < 440) anim = true;
if (lostPulse && now - lostPulse.t0 < lostPulse.end) anim = true; else lostPulse = null;
if (meter.on) meter.times.push(now);
if (dirty || anim) {
var d0 = performance.now();
draw(now);
dirty = false;
if (wave) (wave.drawMs = wave.drawMs || []).push(performance.now() - d0);
}
if ((anim || meter.on) && visible) raf = requestAnimationFrame(frameTick);
}
 
var labelW = new Map();
function tw(font, s) { var key = font + '\u0000' + s, w = labelW.get(key); if (w === undefined) { ctx.font = font; w = ctx.measureText(s).width; labelW.set(key, w); } return w; }
var F_LAB = '11px Oxygen, "Helvetica Neue", Arial, sans-serif', F_LAB_B = '700 11px Oxygen, "Helvetica Neue", Arial, sans-serif';
var F_CARD = '10.5px Oxygen, "Helvetica Neue", Arial, sans-serif', F_ISL = '700 15px Oxygen, "Helvetica Neue", Arial, sans-serif';
var F_ISL2 = '12px Oxygen, "Helvetica Neue", Arial, sans-serif', F_FIG = '700 12px Oxygen, "Helvetica Neue", Arial, sans-serif';
function cut(s, n) { return WP.cut(s, n); }
function easeOut(u) { return 1 - Math.pow(1 - u, 3); }
function nodeScale() { return Math.max(0.55, Math.min(1.9, Math.sqrt(Tz.k / Math.max(0.3, fitT.k)) * 0.95)); }
function swCls(c, now) { if (wave && wave.sw.q[c] !== undefined) return now - wave.t0 >= wave.sw.q[c] ? wave.to.cls[c] : wave.from.cls[c]; return V.cls[c]; }
function swHold(m, now) { if (wave && wave.sw.m[m] !== undefined) return now - wave.t0 >= wave.sw.m[m] ? wave.to.hold[m] : wave.from.hold[m]; return V.hold[m]; }
function swHit(x, now) { if (wave && wave.sw.x[x] !== undefined) return now - wave.t0 >= wave.sw.x[x] ? wave.to.hit[x] : wave.from.hit[x]; return V.hit[x]; }
function edgeOff(e, r) { return e.terms.length > 0 && e.terms.every(function (t) { return r.off[t]; }); }
function swEdgeOff(e, now) {
if (wave && wave.sw.e.has(e)) return now - wave.t0 >= wave.sw.e.get(e) ? edgeOff(e, wave.to) : edgeOff(e, wave.from);
return edgeOff(e, V);
}


function hubLinkShown(e, hl, now) {
var hub = hubNodes[e.a.i] ? e.a : e.b, other = hub === e.a ? e.b : e.a;
if (hl && (hl.nodes.has(hub.i) && hl.nodes.has(other.i))) return true;
if (V.failedNodes.has(hub.i) || V.partial.has(hub.i)) return true;
return other.kind === 'x' && !!swHit(other.ref, now);
}


function draw(now) {
var k = Tz.k, sc = nodeScale(), fade = 1, ph = phone();
var dim = dimLevel(now), F = V.focus && dim < 0.999 ? V.focus : null;
var inF = function (n) { return !F || F.has(n.i); };
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
ctx.fillStyle = C.ground; ctx.fillRect(0, 0, cw, ch);
ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * Tz.x, dpr * Tz.y);
var px = 1 / k, hl = highlightSet();
if (fade > 0) {

ctx.globalAlpha = fade * (0.55 + 0.45 * dim);
NEB.forEach(function (path, p) { ctx.fillStyle = alpha(C.paper[p], C.tint * (C.dark ? 1.25 : 1.7)); ctx.fill(path, 'nonzero'); });

ctx.globalAlpha = fade * dim;
[0, 1].forEach(function (p) {
var sup = new Path2D(), any = false;
K.q.forEach(function (n) { if (n.papers[0] !== p) return; var c = swCls(n.ref, now); if (c === 'u' || c === 'c' || c === 'd') { sup.addPath(HQ[n.ref]); any = true; } });
if (!any) return;
ctx.fillStyle = alpha(C.paper[p], C.dark ? 0.07 : 0.08); ctx.fill(sup, 'nonzero');
ctx.lineWidth = 0.75 * px; ctx.strokeStyle = alpha(C.paper[p], C.dark ? 0.38 : 0.5); ctx.stroke(sup);
});
ctx.globalAlpha = fade;
ctx.fillStyle = alpha(C.withheld, C.dark ? 0.2 : 0.26);
K.x.forEach(function (n) { if (swHit(n.ref, now)) ctx.fill(HX[n.ref], 'nonzero'); });
ctx.lineWidth = 1.1 * px;
K.q.forEach(function (n) {
var c = swCls(n.ref, now);
if (c === 'a') { ctx.setLineDash([3 * px, 2.5 * px]); ctx.strokeStyle = alpha(C['ink-3'], 0.75); ctx.stroke(HQ[n.ref]); }
});
ctx.setLineDash([]);
if (hl) {
ctx.lineWidth = 1 * px;
ctx.fillStyle = alpha(C.ink, C.dark ? 0.09 : 0.05);
hl.xh.forEach(function (xi) { ctx.fill(HX[xi]); });
ctx.strokeStyle = alpha(C['ink-2'], 0.45);
hl.xh.forEach(function (xi) { ctx.stroke(HX[xi]); });
ctx.lineWidth = 1.5 * px; ctx.strokeStyle = alpha(C.ink, 0.7);
hl.qh.forEach(function (qi) { ctx.stroke(HQ[qi]); });
}
ctx.globalAlpha = 1;
}

var P = {}, names = ['idle', 'route', 'off', 'hub', 'lit'];
names.forEach(function (nm) { P[nm] = new Path2D(); P[nm + 'D'] = new Path2D(); });
edges.forEach(function (e) {
var hubShown = e.hub && hubLinkShown(e, hl, now);
if (e.hub && !hubShown) return;
var target;
if (e.kind === 'mq' && swEdgeOff(e, now)) target = 'off';
else if (hl && hl.nodes.has(e.a.i) && hl.nodes.has(e.b.i)) target = 'lit';
else if (hubShown) target = 'hub';
else target = (e.kind === 'mq' || e.kind === 'xm') ? 'route' : 'idle';
var path = (target === 'lit' || (inF(e.a) && inF(e.b))) ? P[target] : P[target + 'D'];
path.moveTo(e.a.x, e.a.y); path.lineTo(e.b.x, e.b.y);
});
ctx.lineCap = 'round';
[[1, ''], [dim, 'D']].forEach(function (pass) {
var a = pass[0], sfx = pass[1];
ctx.globalAlpha = a;
ctx.lineWidth = 0.55 * px; ctx.strokeStyle = alpha(C['ink-3'], C.dark ? 0.28 : 0.2); ctx.stroke(P['idle' + sfx]);
ctx.lineWidth = 0.8 * px; ctx.strokeStyle = alpha(C.licensed, C.dark ? 0.7 : 0.6); ctx.stroke(P['route' + sfx]);
ctx.lineWidth = 0.6 * px; ctx.strokeStyle = alpha(C['ink-3'], 0.4); ctx.stroke(P['hub' + sfx]);
ctx.setLineDash([2 * px, 2.5 * px]); ctx.lineWidth = 0.9 * px; ctx.strokeStyle = alpha(C['ink-3'], 0.7); ctx.stroke(P['off' + sfx]); ctx.setLineDash([]);
});
ctx.globalAlpha = 1;
ctx.lineWidth = 0.9 * px; ctx.strokeStyle = alpha(C['ink-2'], 0.55); ctx.stroke(P.lit);
var r = function (v) { return v * sc * px; };
function each(list) { list.forEach(function (n) { ctx.globalAlpha = inF(n) ? 1 : dim; drawNode(n, r, px, now, ph); }); }
each(K.r); each(K.x); each(K.m); each(K.k); each(K.t);

each(K.q.filter(function (n) { return !F || !F.has(n.i); }));
if (F) each(K.q.filter(function (n) { return F.has(n.i); }));
ctx.globalAlpha = 1;
if (wave) drawWave(now, px);
if (pulse) drawPulse(now, px, r);
if (lostPulse) drawLostPulse(now, px, r);
[state.hover, state.sel].forEach(function (fn, j) {
if (!fn) return;
ctx.beginPath(); ctx.arc(fn.x, fn.y, r(fn.kind === 'q' ? 9 : 10), 0, Math.PI * 2);
ctx.lineWidth = (j ? 2 : 1.4) * px; ctx.strokeStyle = C.ink; ctx.stroke();
});
if (kb.node && kb.on) {

ctx.beginPath(); ctx.arc(kb.node.x, kb.node.y, r(glyphR(kb.node, 1) + 2) + 2 * px, 0, Math.PI * 2);
ctx.lineWidth = 2 * px; ctx.strokeStyle = C.ink; ctx.stroke();
}
if (wave) drawRipples(now, px);

ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
if (stripH > 0) {
var g = ctx.createLinearGradient(0, stripH - 14, 0, stripH + 6);
g.addColorStop(0, alpha(C.ground, 0.92)); g.addColorStop(1, alpha(C.ground, 0));
ctx.fillStyle = alpha(C.ground, 0.92); ctx.fillRect(0, 0, cw, stripH - 14);
ctx.fillStyle = g; ctx.fillRect(0, stripH - 14, cw, 20);
}
drawLabels(now, fade, dim);
}


function glyphR(n, sc) {
if (n.kind === 'q') return (V.cls[n.ref] === 'a' ? 5.8 : V.cls[n.ref] === 'n' ? 2.8 : 4.4) * sc;
if (n.kind === 't') return 6 * sc;
if (n.kind === 'k') return 6.2 * sc;
if (n.kind === 'x') return 2.2 * sc;
if (n.kind === 'm') return 2 * sc;
return 1.8 * sc;
}
function drawNode(n, r, px, now, ph) {
var s, w, h;
if (n.kind === 'r') {
if (ph) return;
ctx.beginPath(); ctx.arc(n.x, n.y, r(1.5), 0, Math.PI * 2); ctx.fillStyle = alpha(C['ink-3'], 0.45); ctx.fill();
} else if (n.kind === 'x') {
if (ph) return;
var hit = swHit(n.ref, now);
ctx.beginPath(); ctx.arc(n.x, n.y, r(hit ? 2.4 : 1.9), 0, Math.PI * 2);
if (hit) { ctx.fillStyle = C.ground; ctx.fill(); ctx.lineWidth = 1.1 * px; ctx.strokeStyle = C['ink-2']; ctx.stroke(); }
else { ctx.fillStyle = alpha(C['ink-3'], C.dark ? 0.85 : 0.7); ctx.fill(); }
} else if (n.kind === 'm') {
if (ph) return;
ctx.beginPath(); ctx.arc(n.x, n.y, r(1.6), 0, Math.PI * 2);
if (swHold(n.ref, now)) { ctx.fillStyle = alpha(C.licensed, 0.9); ctx.fill(); }
else { ctx.fillStyle = C.ground; ctx.fill(); ctx.lineWidth = 0.9 * px; ctx.strokeStyle = C['ink-3']; ctx.stroke(); }
} else if (n.kind === 'q') {
drawConclusion(n, swCls(n.ref, now), r, px, now);
} else if (n.kind === 'k') {
w = r(4.2); h = r(5.6);
var onRoute = G11[n.ref] >= 0, failed = V.failedNodes.has(n.i), part = V.partial.has(n.i);
roundRect(n.x - w, n.y - h, 2 * w, 2 * h, r(1.4));
ctx.fillStyle = failed ? C['wp-lost'] : C.ground; ctx.fill();
ctx.lineWidth = (failed || part ? 1.6 : D.el[n.ref].ck === 's' ? 1 : 1.3) * px;
ctx.strokeStyle = failed || part ? C['wp-lost'] : onRoute ? C['ink-2'] : C['ink-3']; ctx.stroke();
ctx.beginPath(); ctx.moveTo(n.x - w * 0.5, n.y - h * 0.35); ctx.lineTo(n.x + w * 0.5, n.y - h * 0.35);
ctx.moveTo(n.x - w * 0.5, n.y + h * 0.05); ctx.lineTo(n.x + w * 0.2, n.y + h * 0.05);
ctx.lineWidth = 0.8 * px; ctx.strokeStyle = failed ? C.ground : part ? C['wp-lost'] : onRoute ? C['ink-2'] : C['ink-3']; ctx.stroke();
} else if (n.kind === 't') {
var tf = V.failedNodes.has(n.i), tr = G11[n.ref] >= 0;
hex(n.x, n.y, r(5.6)); ctx.fillStyle = tf ? C['wp-lost'] : C.ground; ctx.fill();
ctx.lineWidth = 1.5 * px; ctx.strokeStyle = tf ? C['wp-lost'] : tr ? C.ink : C['ink-3']; ctx.stroke();
if (tf) { ctx.beginPath(); ctx.moveTo(n.x - r(3.4), n.y + r(3.4)); ctx.lineTo(n.x + r(3.4), n.y - r(3.4)); ctx.lineWidth = 1.5 * px; ctx.strokeStyle = C.ground; ctx.stroke(); }
}
}
function hex(x, y, s) {
ctx.beginPath();
for (var j = 0; j < 6; j++) { var a = Math.PI / 6 + j * Math.PI / 3, X = x + s * Math.cos(a), Y = y + s * Math.sin(a); if (j) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
ctx.closePath();
}
function roundRect(x, y, w, h, rr) {
ctx.beginPath();
ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath();
}


function drawConclusion(n, cls, r, px, now) {
var pop = 1;
if (wave && wave.sw.q[n.ref] !== undefined) {
var dt = now - wave.t0 - wave.sw.q[n.ref];
if (dt >= 0 && dt < 320) pop = 1 + 0.45 * Math.sin(Math.PI * dt / 320);
}
if (cls === 'n') {
ctx.beginPath(); ctx.arc(n.x, n.y, r(2.6), 0, Math.PI * 2);
ctx.fillStyle = C.ground; ctx.fill(); ctx.lineWidth = 1 * px; ctx.strokeStyle = C['ink-3']; ctx.stroke();
return;
}
var rd = r(cls === 'a' ? 5.8 : 4.4) * pop;
ctx.beginPath(); ctx.arc(n.x, n.y, rd, 0, Math.PI * 2);
if (cls === 'a') {
ctx.fillStyle = C.ground; ctx.fill(); ctx.setLineDash([2 * px, 1.6 * px]); ctx.lineWidth = 1.5 * px;
ctx.strokeStyle = C['ink-2']; ctx.stroke(); ctx.setLineDash([]);
} else if (cls === 'd') {
ctx.fillStyle = C.ground; ctx.fill(); ctx.lineWidth = 1.3 * px; ctx.strokeStyle = C.ink; ctx.stroke();
ctx.beginPath(); ctx.moveTo(n.x, n.y - rd); ctx.arc(n.x, n.y, rd, -Math.PI / 2, Math.PI / 2, true); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill();
} else {
ctx.fillStyle = C.ink; ctx.fill();
if (cls === 'c') { ctx.beginPath(); ctx.arc(n.x, n.y, rd * 0.42, 0, Math.PI * 2); ctx.fillStyle = C.ground; ctx.fill(); }
}
}
 
function drawLostPulse(now, px, r) {
ctx.strokeStyle = C.ink;
lostPulse.qs.forEach(function (q) {
var u = (now - lostPulse.t0 - (lostPulse.at[q] || 0)) / 700;
if (u < 0 || u > 1) return;
var n = K.q[q];
ctx.globalAlpha = 0.8 * (1 - u); ctx.lineWidth = 1.8 * px;
ctx.beginPath(); ctx.arc(n.x, n.y, r(6 + 16 * easeOut(u)), 0, Math.PI * 2); ctx.stroke();
});
ctx.globalAlpha = 1;
}
 
function pulseNodes(kind) {
if (kind === 'x') return K.x;
if (kind === 'q') return K.q;
if (kind === 'qs') return K.q.filter(function (n) { return D.T[PROF].some(function (row) { return row[0] === n.ref; }); });
if (kind === 't') return K.t.concat(K.r);
if (kind === 'k') return K.k;
if (kind === 'm') return K.m;
return [];
}
function drawPulse(now, px, r) {
var t = now - pulse.t0;
ctx.lineWidth = 1.6 * px; ctx.strokeStyle = C.ink;
for (var j = 0; j < 2; j++) {
var u = (t - j * 420) / 1100;
if (u < 0 || u > 1) continue;
ctx.globalAlpha = 0.85 * (1 - u);
ctx.beginPath();
pulse.nodes.forEach(function (n) { var rr = r(5 + 12 * easeOut(u)); ctx.moveTo(n.x + rr, n.y); ctx.arc(n.x, n.y, rr, 0, Math.PI * 2); });
ctx.stroke();
}
ctx.globalAlpha = 1;
}


var grid = { cell: 24, map: new Map() };
function hits(x0, y0, x1, y1) {
var g = grid.cell, gx, gy, list, b, i;
for (gx = Math.floor(x0 / g); gx <= Math.floor(x1 / g); gx++) for (gy = Math.floor(y0 / g); gy <= Math.floor(y1 / g); gy++) {
list = grid.map.get(gx * 10007 + gy);
if (list) for (i = 0; i < list.length; i++) { b = list[i]; if (b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0) return true; }
}
return false;
}
function put(x0, y0, x1, y1) {
var g = grid.cell, gx, gy, key, list;
for (gx = Math.floor(x0 / g); gx <= Math.floor(x1 / g); gx++) for (gy = Math.floor(y0 / g); gy <= Math.floor(y1 / g); gy++) {
key = gx * 10007 + gy; list = grid.map.get(key);
if (!list) { list = []; grid.map.set(key, list); }
list.push([x0, y0, x1, y1]);
}
}
function occupy(x0, y0, x1, y1) { if (hits(x0, y0, x1, y1)) return false; put(x0, y0, x1, y1); return true; }
var overlayBoxes = [];
function blockOverlays() {
overlayBoxes = [];
if (stripH > 0) { put(0, 0, cw, stripH); overlayBoxes.push([0, 0, cw, stripH]); }
var sr = host.getBoundingClientRect();
if (phone()) { var fb = [0, ch - barReserve(), cw, ch]; put(fb[0], fb[1], fb[2], fb[3]); overlayBoxes.push(fb); }
['wp-bar', 'wp-drawer', 'wp-corner', 'wp-menu'].forEach(function (id) {
var el = id === 'wp-corner' ? host.querySelector('.wp-corner') : $(id);
if (!el || el.hidden) return;
if (id === 'wp-bar' && phone()) return;
var parts = id === 'wp-bar' ? el.querySelectorAll('button, label') : id === 'wp-corner' ? el.querySelectorAll('.wp-key, .wp-zoom') : [el];
Array.prototype.forEach.call(parts, function (b) {
var rr = b.getBoundingClientRect();
if (!rr.width || getComputedStyle(b).display === 'none') return;
var bx = [rr.left - sr.left - 4, rr.top - sr.top - 4, rr.right - sr.left + 4, rr.bottom - sr.top + 4];
put(bx[0], bx[1], bx[2], bx[3]); overlayBoxes.push(bx);
});
});
}
var nodeLog = [];
 
function blockNodes(ph) {
nodeLog = [];
var sc = nodeScale() * Tz.k / Tz.k;
nodes.forEach(function (n) {
if (ph && (n.kind === 'x' || n.kind === 'm' || n.kind === 'r')) return;
if (n.kind === 'r' && !ph) {   return; }
var sx = Tz.x + Tz.k * n.x, sy = Tz.y + Tz.k * n.y;
if (sx < -20 || sy < -20 || sx > cw + 20 || sy > ch + 20) return;
var rr = glyphR(n, nodeScale()) + 1;
if (n.kind === 'k') { put(sx - 4.4 * nodeScale() - 1, sy - rr, sx + 4.4 * nodeScale() + 1, sy + rr); nodeLog.push([sx - 4.4 * nodeScale(), sy - rr + 1, sx + 4.4 * nodeScale(), sy + rr - 1, n.i]); return; }
put(sx - rr, sy - rr, sx + rr, sy + rr);
nodeLog.push([sx - rr + 1, sy - rr + 1, sx + rr - 1, sy + rr - 1, n.i]);
});
}
var labelLog = [], islandBoxes = [], leaderLog = [], labelText = [];
 
function segBox(x1, y1, x2, y2, b) {
var t0 = 0, t1 = 1, dx = x2 - x1, dy = y2 - y1, p = [-dx, dx, -dy, dy], q = [x1 - b[0], b[2] - x1, y1 - b[1], b[3] - y1];
for (var i = 0; i < 4; i++) {
if (p[i] === 0) { if (q[i] < 0) return false; continue; }
var t = q[i] / p[i];
if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
}
return t0 <= t1;
}
function drawLabels(now, fade, dim) {
grid.map.clear();
blockOverlays();
var ph = phone();
blockNodes(ph);
labelLog = []; islandBoxes = []; leaderLog = []; labelText = [];
var rel = Tz.k / fitT.k, items = [], sc = nodeScale();
var active = WP.eff().length > 0 || !!WP.whatif();
islandLabels().forEach(function (it) { items.push(it); });
if (fade > 0.2) {
if (rel < 2.2 && !active && !ph) figs.forEach(function (f) { items.push({ fig: true, f: f, pri: 120 }); });
K.t.forEach(function (n) {
var f = V.failedNodes.has(n.i);
items.push({ n: n, s: D.el[n.ref].n, font: f ? F_LAB_B : F_LAB, pri: f ? 450 : 90 + n.papers.length * 5, col: f ? C['wp-lost'] : G11[n.ref] >= 0 ? C.ink : C['ink-3'],
r: glyphR(n, sc), lead: f, dimmed: !!(V.focus && !V.focus.has(n.i)) });
});
K.k.forEach(function (n) {
var onR = G11[n.ref] >= 0, f = V.failedNodes.has(n.i), pa = V.partial.has(n.i);
var show = f || pa || (ph ? rel >= 1.6 : (onR ? rel >= 0.95 : rel >= 1.8));
if (show) items.push({ n: n, s: rel >= 2.4 ? cut(WP.elName(n.ref), 60) : WP.cardShort(n.ref), font: f || pa ? F_LAB_B : F_CARD,
pri: f || pa ? 440 : 70 + (onR ? 10 : 0), col: f || pa ? C['wp-lost'] : onR ? C['ink-2'] : C['ink-3'], r: glyphR(n, sc), lead: f || pa,
dimmed: !!(V.focus && !V.focus.has(n.i)) });
});

var seenX = {};
if (!ph) K.x.forEach(function (n) {
var inv = V.hit[n.ref] && !wave, xs;
if (!(rel >= 2.6 || (inv && rel >= 1.6))) return;
xs = cut(D.x[n.ref].lab, 30);
if (seenX[xs]) return;
seenX[xs] = 1;
items.push({ n: n, s: xs, font: F_LAB, pri: inv ? 62 : 50, col: C['ink-2'], r: glyphR(n, sc) });
});
if (rel >= 2.6 && !ph) K.r.forEach(function (n) { items.push({ n: n, s: n.ref[1], font: F_LAB, pri: 30, col: C['ink-3'], r: 2 }); });


var budget = ph && rel < 2 ? 0 : 40, seen = {}, seenText = {};
var qs = K.q.slice().sort(function (a, b) { var ca = swCls(a.ref, now), cb = swCls(b.ref, now); return (ca === 'a' ? 0 : 1) - (cb === 'a' ? 0 : 1) || a.ref - b.ref; });
qs.forEach(function (n) {
var c = swCls(n.ref, now), changed = c === 'a' || c === 'd' || c === 'c';
var want = (changed && !wave) || rel >= 3.0;
if (!want) return;
var key = labelKey[n.ref];
if (seen[key]) return;
if (changed && rel < 3.0 && budget-- <= 0) return;
seen[key] = 1;
var cnt = labelCount[key], s = cut(D.claims[n.ref].w, rel >= 4.5 ? 76 : ph ? 34 : 52) + (cnt > 1 ? ', ' + cnt + ' conclusions' : '');

if (seenText[s]) return;
seenText[s] = 1;
items.push({ n: n, s: s, font: changed ? F_LAB_B : F_LAB, pri: c === 'a' ? 500 : changed ? 300 : 40, col: C.ink,
lcol: C['ink-3'], r: glyphR(n, sc), lead: c === 'a' });
});
}
items.sort(function (a, b) { return b.pri - a.pri; });
ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
for (var i = 0; i < items.length; i++) {
var it = items[i];
if (it.island) { drawIsland(it); continue; }
if (it.fig) { drawFig(it.f, fade); continue; }
placeLabel(it, fade, dim);
}
ctx.globalAlpha = 1;
}
function placeLabel(it, fade, dim) {
var sx = Tz.x + Tz.k * it.n.x, sy = Tz.y + Tz.k * it.n.y;
if (sx < -80 || sy < -20 || sx > cw + 20 || sy > ch + 20) return;
var w = tw(it.font, it.s), gap = it.r + 4, H = 7;

var floor = phone() ? ch - barReserve() : ch - 2;
var cands = [[sx + gap, sy], [sx - gap - w, sy], [sx - w / 2, sy - it.r - 10], [sx - w / 2, sy + it.r + 10],
[sx + gap * 0.6, sy - it.r - 9], [sx + gap * 0.6, sy + it.r + 9], [sx - gap * 0.6 - w, sy - it.r - 9], [sx - gap * 0.6 - w, sy + it.r + 9]];
var leads = [];
if (it.lead) {
[[1, 0], [-1, 0], [0.7, -0.7], [0.7, 0.7], [-0.7, -0.7], [-0.7, 0.7], [0, -1], [0, 1]].forEach(function (d) {
[26, 44, 66, 92, 124].forEach(function (L) {
var ex = sx + d[0] * (it.r + L), ey = sy + d[1] * (it.r + L);
leads.push([d[0] < -0.1 ? ex - w - 3 : d[0] > 0.1 ? ex + 3 : ex - w / 2, ey, ex, ey]);
});
});
}
var all = cands.map(function (c) { return [c[0], c[1], null, null]; }).concat(leads);
for (var j = 0; j < all.length; j++) {
var x0 = all[j][0], y = all[j][1];
if (x0 < 4 || x0 + w > cw - 4 || y - H < 2 || y + H > floor) continue;
if (hits(x0 - 2, y - H, x0 + w + 2, y + H)) continue;
var lx = all[j][2], ly = all[j][3];
if (lx !== null) {


var ang = Math.atan2(ly - sy, lx - sx), ax = sx + Math.cos(ang) * (it.r + 2), ay = sy + Math.sin(ang) * (it.r + 2);
if (islandBoxes.some(function (b) { return segBox(ax, ay, lx, ly, b); })) continue;
ctx.globalAlpha = Math.min(1, fade * 1.2);
ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lx, ly); ctx.lineWidth = 1; ctx.strokeStyle = it.lcol || it.col; ctx.stroke();
leaderLog.push([ax, ay, lx, ly, it.n.i]);
}
put(x0 - 2, y - H, x0 + w + 2, y + H);
ctx.font = it.font; ctx.globalAlpha = Math.min(1, fade * 1.2) * (it.dimmed ? Math.max(0.45, dim) : 1);
ctx.lineWidth = 4; ctx.strokeStyle = C.ground; ctx.strokeText(it.s, x0, y);
ctx.fillStyle = it.col; ctx.fillText(it.s, x0, y);
labelLog.push([x0, y - H, x0 + w, y + H, it.n.i]);
labelText.push(it.s);
return;
}
}
function drawFig(f, fade) {
var sx = Tz.x + Tz.k * f.x, sy = Tz.y + Tz.k * f.y, w = tw(F_FIG, f.lab);
var x0 = sx - w / 2;
if (sx < 0 || sx > cw || sy < stripH || sy > ch) return;
if (!occupy(x0 - 3, sy - 8, x0 + w + 3, sy + 8)) return;
ctx.globalAlpha = 0.9 * fade; ctx.font = F_FIG; ctx.lineWidth = 4; ctx.strokeStyle = C.ground; ctx.strokeText(f.lab, x0, sy);
ctx.fillStyle = C['ink-3']; ctx.fillText(f.lab, x0, sy); ctx.globalAlpha = 1;
labelLog.push([x0, sy - 8, x0 + w, sy + 8, -1]);
}


function islandLabels() {
var out = [];
if (!islands.length || Tz.k / fitT.k > 2.2) return out;
[0, 1].forEach(function (p) {
var b = islands[p], paper = D.papers[p], key = paper.key || (p ? 'lin2017' : 'wang2014');
var pc = D.claims.filter(function (c) { return c.p === p; }).length, pxn = D.x.filter(function (x) { return x.p === p; }).length;
var per = D.num && D.num.per && D.num.per[key];
out.push({ island: true, p: p, pri: 1000, b: b, a: paper.short + ', ' + paper.journal, l2: pc + ' claims and ' + pxn + ' experiments',
l3: per && !phone() ? 'claims cite ' + per.panels_filled[0] + ' of its ' + per.panels[0] + ' figure panels' : null });
});
if (!phone()) {
var nl = shared.n.filter(function (n) { return n.kind === 't'; }).length, nk = shared.n.filter(function (n) { return n.kind === 'k'; }).length;
out.push({ island: true, center: true, pri: 990, b: { x0: shared.x0, x1: shared.x1, y0: shared.y0, y1: shared.y1 }, a: null,
l2: nl + ' cell lines and ' + nk + " techniques in both records", l3: null });
}
return out;
}


var paperPts = null;
function ownNearer(p, cx, cy) {
if (!paperPts) {
paperPts = [[], []];
K.x.forEach(function (n) { paperPts[n.papers[0]].push(n); });
K.q.forEach(function (n) { paperPts[n.papers[0]].push(n); });
}
var best = [Infinity, Infinity];
[0, 1].forEach(function (q) {
paperPts[q].forEach(function (n) {
var x = Tz.x + Tz.k * n.x, y = Tz.y + Tz.k * n.y;
if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20) return;
var d = Math.hypot(x - cx, y - cy);
if (d < best[q]) best[q] = d;
});
});
return best[p] <= 0.7 * best[1 - p];
}
function drawIsland(it) {
var lines = [it.a, it.l2, it.l3].filter(Boolean), fonts = lines.map(function (l, j) { return j === 0 && it.a ? F_ISL : F_ISL2; });
var w = Math.max.apply(null, lines.map(function (l, j) { return tw(fonts[j], l); })), h = lines.length * 17 + (it.a ? 4 : 0);
var b = it.b, X = function (x) { return Tz.x + Tz.k * x; }, Y = function (y) { return Tz.y + Tz.k * y; };
var cxs = X((b.x0 + b.x1) / 2) - w / 2, cands;
if (it.center) cands = [[cxs, Y(b.y1) + 22], [cxs, Y(b.y0) - h - 18], [cxs - 90, Y(b.y1) + 22], [cxs + 90, Y(b.y1) + 22], [cxs, Y(b.y1) + 44]];
else {
var above = [[X(b.x0), Y(b.y0) - h - 8], [X(b.x1) - w, Y(b.y0) - h - 8]], below = [[X(b.x0), Y(b.y1) + 10], [X(b.x1) - w, Y(b.y1) + 10]];
var outer = it.p === 0 ? [[X(b.x0) - w - 12, Y(b.y0)]] : [[X(b.x1) + 12, Y(b.y0)]];
var inner = it.p === 0 ? [[X(b.x1) + 12, Y(b.y0)]] : [[X(b.x0) - w - 12, Y(b.y0)]];

if (orient === 'P') cands = (it.p === 0 ? above.concat(below) : below.concat(above)).concat(outer, inner);
else cands = above.concat(below, outer);
var sa = safeArea();
cands = cands.concat([[sa.x + 4, sa.y], [sa.x + sa.w - w - 4, sa.y], [sa.x + 4, sa.y + sa.h - h], [sa.x + sa.w - w - 4, sa.y + sa.h - h]]);
}


var top = Math.max(stripH + 4, 4), bottom = phone() ? ch - barReserve() : ch - 8, best = null, gut = phone() ? 16 : 8;
var gutR = gut;
if (!phone()) {
var wrap = document.querySelector('.wp-top'), hr0 = host.getBoundingClientRect();
if (wrap) {
var wr = wrap.getBoundingClientRect(), ws = getComputedStyle(wrap);
gut = Math.max(8, Math.round(wr.left + parseFloat(ws.paddingLeft) - hr0.left));
gutR = Math.max(8, Math.round(hr0.right - wr.right + parseFloat(ws.paddingRight)));
}
}
var free = false;

var guts = gut > 16 ? [[gut, gutR], [16, 16]] : [[gut, gutR]];
for (var gi = 0; gi < guts.length && !free; gi++) {
for (var j = 0; j < cands.length; j++) {
var x = Math.max(guts[gi][0], Math.min(cw - w - guts[gi][1] - drawerW(), cands[j][0])), y = Math.max(top, Math.min(bottom - h, cands[j][1]));
if (x < 12 + menuW() - 4 && menuW()) continue;
if (hits(x - 4, y - 2, x + w + 4, y + h)) continue;
if (!it.center && !ownNearer(it.p, x + w / 2, y + h / 2)) continue;
best = [x, y]; free = true; break;
}
}
if (!best && !it.center) {

var g0 = guts[guts.length - 1];
var x1 = Math.max(g0[0], Math.min(cw - w - g0[1] - drawerW(), cands[0][0])), y1 = Math.max(top, Math.min(bottom - h, cands[0][1]));
best = [x1, y1];
}
if (!free && (it.center || Tz.k / fitT.k > 1.15)) return;
var x0 = best[0], y0 = best[1];
put(x0 - 4, y0 - 2, x0 + w + 4, y0 + h);
islandBoxes.push([x0 - 4, y0 - 2, x0 + w + 4, y0 + h]);
ctx.lineWidth = 4; ctx.strokeStyle = C.ground; ctx.globalAlpha = 1;
var yy = y0 + 8;
lines.forEach(function (l, j) {
ctx.font = fonts[j]; ctx.strokeText(l, x0, yy);
ctx.fillStyle = j === 0 && it.a ? (it.p !== undefined ? C.paper[it.p] : C.ink) : C['ink-2']; ctx.fillText(l, x0, yy);
yy += j === 0 && it.a ? 21 : 17;
});
labelLog.push([x0, y0 - 2, x0 + w, y0 + h, it.p !== undefined ? -2 - it.p : -4]);
}
 
var state = { hover: null, sel: null };
function highlightSet() {
var f = state.hover || state.sel;
if (!f) return null;
if (V.failedNodes.has(f.i) || V.partial.has(f.i)) return null;
var s = { nodes: new Set([f.i]), xh: [], qh: [] };
function addX(xi) { s.xh.push(xi); s.nodes.add(K.x[xi].i); xMembers[xi].forEach(function (n) { s.nodes.add(n.i); }); xRoutes[xi].forEach(function (m) { s.nodes.add(K.m[m].i); }); }
if (f.kind === 't' || f.kind === 'k' || f.kind === 'r') adj[f.i].forEach(function (e) { var o = e.a === f ? e.b : e.a; if (o.kind === 'x') addX(o.ref); });
else if (f.kind === 'x') {
addX(f.ref);
adj[f.i].forEach(function (e) { var o = e.a === f ? e.b : e.a; if (o.kind === 'q') s.nodes.add(o.i); });
xRoutes[f.ref].forEach(function (m) { adj[K.m[m].i].forEach(function (e) { if (e.b.kind === 'q') s.nodes.add(e.b.i); }); });
} else if (f.kind === 'm') {
addX(D.m[f.ref].x);
adj[f.i].forEach(function (e) { var o = e.a === f ? e.b : e.a; s.nodes.add(o.i); if (o.kind === 'q') s.qh.push(o.ref); });
} else if (f.kind === 'q') {
s.qh.push(f.ref);
D.claims[f.ref].x.forEach(function (xi) { s.nodes.add(K.x[xi].i); });
qRoutes[f.ref].forEach(function (m) { s.nodes.add(K.m[m].i); });
}
return s;
}
function pick(ev) {
var rect = canvas.getBoundingClientRect(), sx = ev.clientX - rect.left, sy = ev.clientY - rect.top;
var lx = (sx - Tz.x) / Tz.k, ly = (sy - Tz.y) / Tz.k, rad = (ev.pointerType === 'touch' ? 18 : 11) / Tz.k;
var best = null, bd = Infinity;
quad.visit(function (nd, x0, y0, x1, y1) {
if (!nd.length) {
var d = nd;
do {
var n = d.data, dist = Math.hypot(n.fx - lx, n.fy - ly) - (n.kind === 't' || n.kind === 'k' ? 3 / Tz.k : 0);
if (dist < rad && dist < bd) { bd = dist; best = n; }
} while ((d = d.next));
}
return x0 > lx + rad || x1 < lx - rad || y0 > ly + rad || y1 < ly - rad;
});
return best;
}
var tip = $('wp-tip');
function hideTip() { tip.hidden = true; }


function showTip(n, ev) {
var rect = host.getBoundingClientRect();
tip.innerHTML = tipHtml(n);
tip.hidden = false;
var x = ev.clientX - rect.left, y = ev.clientY - rect.top, w = tip.offsetWidth, h = tip.offsetHeight;
var avoid = islandBoxes.concat(overlayBoxes), right = cw - 8 - drawerW();
var cands = [[x + 14, y - h - 10], [x + 14, y + 18], [x - w - 14, y - h - 10], [x - w - 14, y + 18]], pick = null;
for (var j = 0; j < cands.length && !pick; j++) {
var cx = cands[j][0], cy = cands[j][1];
if (cx < 8 || cx + w > right || cy < 8 || cy + h > ch - 8) continue;
if (!avoid.some(function (b) { return cx < b[2] && cx + w > b[0] && cy < b[3] && cy + h > b[1]; })) pick = cands[j];
}
if (!pick) pick = [Math.max(8, Math.min(right - w, x + 14)), Math.max(8, y - h - 10 < 8 ? y + 18 : y - h - 10)];
tip.style.left = pick[0] + 'px'; tip.style.top = pick[1] + 'px';
}
var CLS = { a: 'has no support left', d: "lost a derivation and keeps another", c: 'keeps support with changed assumptions', u: 'holds', n: "has no derivation under the current rules" };
var NR = { L: "the current rules do not cover the relation it states", K: 'none of the techniques its experiments cite supports the relation it states', x: 'it cites no formalized experiment' };
var esc = WP.esc;
function pressHint(e, i) { return G11[e] >= 0 ? (V.failedNodes.has(i) ? 'Press to restore it.' : 'Press to withdraw it.') : 'It enters no derivation under the current rules.'; }
function tipHtml(n) {
var e, el;
if (n.kind === 't') { el = D.el[n.ref]; return '<b>' + esc(el.n) + '</b><span class="q">Cell line in ' + WP.recordsOf(el.p) + ', ' + WP.nv((xOfEl[n.ref] || []).length, 'experiment', 'experiments') + '. ' + pressHint(n.ref, n.i) + '</span>'; }
if (n.kind === 'k') { el = D.el[n.ref]; return '<b>' + esc(FB.Words.title(el.n, el.ds || el.n)) + '</b><code>' + esc(el.n) + '</code><span class="q">' + FB.Words.kind(el.ck === 's' ? 'statistics' : 'technique', true) + ', ' + WP.nv((xOfEl[n.ref] || []).length, 'experiment', 'experiments') + (hubNodes[n.i] ? ', links shown on hover' : '') + '. ' + pressHint(n.ref, n.i) + '</span>'; }
if (n.kind === 'r') return '<b>' + esc(n.ref[1]) + '</b><span class="q">' + esc(n.ref[0].replace(/_/g, ' ')) + ' the registry did not resolve, so formalbio cannot withdraw it.</span>';
if (n.kind === 'x') return '<b>' + esc(D.x[n.ref].lab) + '</b><span class="q">Experiment with ' + WP.nv(xRoutes[n.ref].length, "derivation", "derivations") + '. Press to open it.</span>';
if (n.kind === 'm') return '<b>Derivation</b><span class="q">A derivation is one technique\'s rules applied to one experiment. It holds while that experiment\'s cell lines and the conditions of the rules hold. This one is ' + esc(D.m[n.ref].k.map(function (k) { return WP.elName(k); }).join(' and ')) + ' on ' + esc(D.x[D.m[n.ref].x].lab) + '.</span>';
var cq = D.claims[n.ref];
return '<b>' + esc(cq.w) + '</b><span class="q">Conclusion of ' + WP.recordsOf([cq.p]) + ', ' + CLS[V.cls[n.ref]] + (V.cls[n.ref] === 'n' && cq.nr ? ', because ' + NR[cq.nr] : '') + '.'
+ (cq.tp ? ' Formalization problem in the record, found outside the science-check sample.' : '') + '</span>';
}
canvas.addEventListener('pointermove', function (ev) {
if (!LY || ev.pointerType === 'touch' || (ev.buttons & 1)) return;
var n = pick(ev);
if (n !== state.hover) { state.hover = n; kick(); }
canvas.style.cursor = n ? 'pointer' : 'grab';
if (n) showTip(n, ev); else hideTip();
});
canvas.addEventListener('pointerleave', function () { state.hover = null; hideTip(); kick(); });
canvas.addEventListener('click', function (ev) {
if (!LY) return;
var n = pick(ev);
hideTip();
if (!n) { select(null); return; }
if ((n.kind === 't' || n.kind === 'k') && G11[n.ref] >= 0) { select(n); WP.toggle(n.ref, 'hero'); return; }
select(n);
});


var kb = { node: null, on: false, cols: null };

var proxy = $('wp-focus'), proxy2 = $('wp-focus2') || proxy, pActive = proxy;
var LEVEL = { t: 0, k: 0, r: 0, x: 1, m: 2, q: 3 };
function zoneOf(n) { return n.papers.length > 1 ? 1 : n.papers[0] === 0 ? 0 : 2; }
function kbCols() {
if (kb.cols) return kb.cols;
var cols = {};
nodes.forEach(function (n) { if (n.kind === 'r') return; var key = zoneOf(n) * 4 + LEVEL[n.kind]; (cols[key] = cols[key] || []).push(n); });
var keys = Object.keys(cols).map(Number).sort(function (a, b) { return a - b; });
keys.forEach(function (k) { cols[k].sort(function (a, b) { return a.fy - b.fy || a.fx - b.fx; }); });
kb.cols = { keys: keys, cols: cols };
return kb.cols;
}
function colKey(n) { return zoneOf(n) * 4 + LEVEL[n.kind]; }
function nameOf(n) {
var el, t;
if (n.kind === 't' || n.kind === 'k') {
el = D.el[n.ref];
var nm = n.kind === 'k' ? FB.Words.title(el.n, el.ds || el.n) : el.n, kind = n.kind === 't' ? FB.Words.kind('cell_line') : FB.Words.kind(el.ck === 's' ? 'statistics' : 'technique');
var out = nm + ', ' + kind + ' in ' + WP.recordsOf(el.p.length ? el.p : n.papers) + '. ';
if (G11[n.ref] < 0) return out + 'It enters no derivation under the current rules.';
out += V.failedNodes.has(n.i) ? 'Withdrawn now. ' : '';
t = S.tally(D, S.evaluate(D, PROF, [n.ref], null));
return out + 'Withdrawn alone, it leaves ' + WP.nv(t.a, 'conclusion', 'conclusions') + ' without support and costs ' + WP.nv(t.d, 'other conclusion a derivation', 'others a derivation') + '. Press F to ' + (V.failedNodes.has(n.i) ? 'restore' : 'withdraw') + ' it.';
}
if (n.kind === 'x') return 'Experiment ' + D.x[n.ref].lab + ' of ' + WP.recordsOf([D.x[n.ref].p]) + ', ' + WP.nv(xRoutes[n.ref].length, "derivation", "derivations") + (V.hit[n.ref] ? '; a withdrawn element reaches it' : '') + '.';
if (n.kind === 'm') return 'Derivation, ' + D.m[n.ref].k.map(function (k) { return WP.elName(k); }).join(' and ') + ' on ' + D.x[D.m[n.ref].x].lab + ', ' + (V.hold[n.ref] ? 'holds' : 'no longer holds') + '.';
var c = D.claims[n.ref], left = 0, seen = {};
T11.forEach(function (row, ti) { if (row[0] === n.ref && !V.off[ti] && !seen[row[2]]) { seen[row[2]] = 1; left++; } });
var ms = (c.ms && c.ms[PROF]) || [], singles = ms.filter(function (x) { return x.length === 1; }).map(function (x) { return WP.elName(x[0]); });
return c.w + ', conclusion of ' + WP.recordsOf([c.p]) + '. It ' + CLS[V.cls[n.ref]] + (V.cls[n.ref] === 'n' ? '' : ', with ' + WP.nv(left, "derivation", "derivations") + ' left')
+ '.' + (singles.length ? ' Any one of these removes all its support: ' + WP.listNames(singles, 4) + '.' : '') + (c.tp ? ' Formalization problem in the record, found outside the science-check sample.' : '');
}
function kbFocus(n, move) {
if (!n) return;
kb.node = n; kb.on = true;
var name = nameOf(n), target = move && proxy2 !== proxy ? (pActive === proxy ? proxy2 : proxy) : pActive;
target.setAttribute('aria-label', name); target.textContent = name;
if (target !== pActive) { target.tabIndex = 0; pActive.tabIndex = -1; pActive = target; kb.moving = true; target.focus({ preventScroll: true }); kb.moving = false; }
var a = safeArea(), sx = Tz.x + Tz.k * n.fx, sy = Tz.y + Tz.k * n.fy;
if (sx < a.x || sx > a.x + a.w || sy < a.y || sy > a.y + a.h) centerOn(n);
kick();
}
function kbMove(dir) {
var C0 = kbCols(), n = kb.node;
if (!n) { kbFocus(C0.cols[C0.keys[0]][0], true); return; }
var list = C0.cols[colKey(n)], i = list.indexOf(n);
if (dir === 'up' || dir === 'down') { kbFocus(list[Math.max(0, Math.min(list.length - 1, i + (dir === 'down' ? 1 : -1)))], true); return; }
var ki = C0.keys.indexOf(colKey(n)), nk = C0.keys[ki + (dir === 'right' ? 1 : -1)];
if (nk === undefined) return;
var target = C0.cols[nk], linked = adj[n.i].map(function (e) { return e.a === n ? e.b : e.a; }).filter(function (o) { return colKey(o) === nk; });
var pool = linked.length ? linked : target;
var best = pool.reduce(function (b, o) { return !b || Math.abs(o.fy - n.fy) < Math.abs(b.fy - n.fy) ? o : b; }, null);
kbFocus(best, true);
}
function onProxyFocus() {
if (kb.moving) return;
kb.on = true;
if (!kb.node) { var C0 = kbCols(); kbFocus(C0.cols[C0.keys[0]][0], false); } else kick();
}
function onProxyBlur() { setTimeout(function () { if (document.activeElement !== proxy && document.activeElement !== proxy2) { kb.on = false; kick(); } }, 0); }
function onProxyKey(ev) {
var step = 60, k = ev.key;
if (ev.shiftKey && /^Arrow/.test(k)) {
var d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[k];
csel.call(zoom.translateBy, d[0] / Tz.k, d[1] / Tz.k);
} else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight') kbMove(k.slice(5).toLowerCase());
else if (k === '+' || k === '=') csel.transition().duration(REDUCED ? 0 : 250).call(zoom.scaleBy, 1.4);
else if (k === '-' || k === '_') csel.transition().duration(REDUCED ? 0 : 250).call(zoom.scaleBy, 1 / 1.4);
else if (k === '0') fly(fitT, 500);
else if (k === 'Enter' && kb.node) { select(kb.node); var hh = $('wp-drawer-h'); if (!$('wp-drawer').hidden && hh) hh.focus(); }
else if ((k === 'f' || k === 'F' || k === ' ') && kb.node && (kb.node.kind === 't' || kb.node.kind === 'k') && G11[kb.node.ref] >= 0) WP.toggle(kb.node.ref, 'hero');
else if (k === 'Escape') { if (state.sel) select(null); }
else return;
ev.preventDefault();
}
[proxy, proxy2].forEach(function (p) {
if (!p || (p === proxy2 && proxy2 === proxy)) return;
p.addEventListener('focus', onProxyFocus); p.addEventListener('blur', onProxyBlur); p.addEventListener('keydown', onProxyKey);
});
 
function selectClaim(qi) { var n = K.q[qi]; if (!n) return; select(n); centerOn(n); var hh = $('wp-drawer-h'); if (hh && !$('wp-drawer').hidden) hh.focus(); }
 
function sourcesOf(els, replay) {
var out = [];
els.forEach(function (e) {
var el = D.el[e], n = nodeOfEl[e] || ((el.k === 'c' || el.k === 'd') ? nodeOfEl[el.card] : null);
if (n && out.indexOf(n) < 0) out.push(n);
});
if (replay === 'otssp') out.push(nodeOfEl[D.rule.otssp_card]);
return out;
}
function update(r, info) {
res = r;
if (!LY) return;
refreshStrip();
if (pending) { var p = pending; pending = null; csel.interrupt(); wave = { t0: -1e9, from: p.from, to: p.to, frames: [], sw: p.plan.sw, end: 0 }; }
if (wave) finishWave();
var from = { cls: V.cls.slice(), off: Uint8Array.from(V.off), hold: Uint8Array.from(V.hold), hit: Uint8Array.from(V.hit) };
var to = snapshot(r);
V.failedNodes = failedNodesOf(r);
V.partial = partialOf();
V.active = WP.eff().length > 0 || !!WP.whatif();
V.focus = V.active ? focusOf(to) : null;
setDim(V.active && info.animate !== false ? true : V.active, performance.now());
if (!info.animate) dimA = { from: V.active ? 0.3 : 1, to: V.active ? 0.3 : 1, t0: 0 };
if (state.sel) renderDrawer();
if (kb.node) { pActive.setAttribute('aria-label', nameOf(kb.node)); pActive.textContent = nameOf(kb.node); }
var sources = sourcesOf(info.sources || [], info.replay);
if (!info.animate || !sources.length || !visible) {
applyFinal(to); kick();
if (info.kind === 'reset') { select(null); fly(fitT, REDUCED ? 0 : 700); }
else if (info.animate && visible && !info.restore) frameOutcome(from, to, null);
return;
}
var plan = planWave(from, to, sources, info.replay, info.restore);

if (info.restore) { startWave(plan, from, to); return; }
frameOutcome(from, to, function () { startWave(plan, from, to); }, plan);
}


function frameOutcome(from, to, then, plan) {
var pts = [], q;
for (q = 0; q < D.claims.length; q++) if (to.cls[q] === 'a' && from.cls[q] !== 'a') pts.push(K.q[q]);
if (!pts.length) for (q = 0; q < D.claims.length; q++) if (to.cls[q] !== from.cls[q] && to.cls[q] !== 'u') pts.push(K.q[q]);
var target = fitT;
if (pts.length && !phone()) {
var b = { x0: d3.min(pts, function (n) { return n.fx; }), y0: d3.min(pts, function (n) { return n.fy; }),
x1: d3.max(pts, function (n) { return n.fx; }), y1: d3.max(pts, function (n) { return n.fy; }) };
var span = Math.max(b.x1 - b.x0, b.y1 - b.y0, frame.w * 0.18);
var cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2;
b = { x0: cxm - span * 0.75, x1: cxm + span * 0.75, y0: cym - span * 0.5, y1: cym + span * 0.5 };
var t = fitTransform(b, 60, fitT.k * 2.2);
if (t.k > fitT.k * 1.05) target = t;
}
var near = Math.abs(target.k - Tz.k) < target.k * 0.08 && Math.abs(target.x - Tz.x) < 40 && Math.abs(target.y - Tz.y) < 40;

if (!near && target !== fitT && target.k < Tz.k * 1.25) {
var a = safeArea();
near = pts.every(function (n) { var x = Tz.x + Tz.k * n.fx, y = Tz.y + Tz.k * n.fy; return x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h; });
}
if (near || !then) { if (!near) fly(target, 700); if (then) then(); return; }
pending = { plan: plan, from: from, to: to };
fly(target, 700, function () { if (pending && pending.plan === plan) { pending = null; then(); } });
}
function planWave(from, to, sources, replay, restore) {
var changedTerms = [], t;
for (t = 0; t < T11.length; t++) if (from.off[t] !== to.off[t]) changedTerms.push(t);
var xs = new Set(), ms = new Set(), mq = new Map();
changedTerms.forEach(function (t2) { var m = T11[t2][4]; ms.add(m); xs.add(D.m[m].x); mq.set(m + '|' + T11[t2][0], [m, T11[t2][0]]); });
for (var x = 0; x < D.x.length; x++) if (from.hit[x] !== to.hit[x]) xs.add(x);
if (replay === 'otssp') D.rule.otssp_experiments.forEach(function (x2) { xs.add(x2); });
var pulses = [], sw = { x: {}, m: {}, q: {}, e: new Map() };
var t1 = 120, t2 = t1 + HOP, t3 = t2 + HOP;
xs.forEach(function (xi) {
var xn = K.x[xi];
var src = sources.filter(function (s) { return (xOfEl[s.ref] || []).indexOf(xi) >= 0 && (s.kind === 't' || s.kind === 'k'); })[0];
if (!src) src = sources.reduce(function (b, s) { return Math.hypot(s.fx - xn.fx, s.fy - xn.fy) < Math.hypot(b.fx - xn.fx, b.fy - xn.fy) ? s : b; }, sources[0]);
pulses.push({ a: src, b: xn, t: t1, d: HOP });
sw.x[xi] = t2;
});
ms.forEach(function (m) { pulses.push({ a: K.x[D.m[m].x], b: K.m[m], t: t2, d: HOP * 0.7 }); sw.m[m] = t2 + HOP * 0.7; });
mq.forEach(function (v) {
var e = mqEdges.filter(function (ed) { return ed.a.ref === v[0] && ed.b.ref === v[1]; })[0];
pulses.push({ a: K.m[v[0]], b: K.q[v[1]], t: t3 - HOP * 0.3, d: HOP });
if (e) sw.e.set(e, t3 + HOP * 0.7);
});
var qs = [];
for (var q = 0; q < D.claims.length; q++) if (from.cls[q] !== to.cls[q]) { sw.q[q] = t3 + HOP * 0.7; qs.push(q); }
var pts = sources.concat(Array.from(xs).map(function (xi) { return K.x[xi]; }), Array.from(ms).map(function (m) { return K.m[m]; }), qs.map(function (q2) { return K.q[q2]; }));
var bbox = pts.length ? { x0: d3.min(pts, function (n) { return n.fx; }) - 10, y0: d3.min(pts, function (n) { return n.fy; }) - 10, x1: d3.max(pts, function (n) { return n.fx; }) + 10, y1: d3.max(pts, function (n) { return n.fy; }) + 10 } : null;
var inv = new Set(pts);
return { pulses: pulses, ripples: sources.map(function (s) { return { n: s, t: 0 }; }), sw: sw, restore: !!restore, end: t3 + HOP * 0.7 + 600, bbox: bbox, xs: Array.from(xs), qs: qs, inv: Array.from(inv) };
}
function startWave(plan, from, to) {
if (!visible) { applyFinal(to); kick(); return; }
wave = { t0: performance.now(), from: from, to: to, frames: [], pulses: plan.pulses, ripples: plan.ripples, sw: plan.sw, restore: plan.restore, end: plan.end, xs: plan.xs, qs: plan.qs, inv: plan.inv };
var lost = plan.qs.filter(function (q) { return to.cls[q] === 'a' && from.cls[q] !== 'a'; });
if (lost.length && !REDUCED) lostPulse = { t0: wave.t0, qs: lost, at: plan.sw.q, end: d3.max(lost, function (q) { return plan.sw.q[q]; }) + 720 };
kick();
}
function finishWave() {
if (!wave) return;
applyFinal(wave.to);
var f = wave.frames;
if (f.length > 2) {
var dts = [];
for (var i = 1; i < f.length; i++) dts.push(f[i] - f[i - 1]);
dts.sort(function (a, b) { return a - b; });
lastWave = { frames: f.length, ms: Math.round(f[f.length - 1] - f[0]), meanFps: +(1000 * (f.length - 1) / (f[f.length - 1] - f[0])).toFixed(1),
p95FrameMs: +dts[Math.floor(dts.length * 0.95)].toFixed(1), worstFrameMs: +dts[dts.length - 1].toFixed(1),
drawMsMean: +((d3.mean(wave.drawMs || [0]) || 0)).toFixed(2), drawMsMax: +((d3.max(wave.drawMs || [0]) || 0)).toFixed(2) };
}
wave = null;
kick();
}
function drawWave(now, px) {
var t = now - wave.t0;
wave.frames.push(now);
if (!wave.pulses) return;
var col = wave.restore ? C.licensed : C['ink-2'], trail = new Path2D(), heads = [];
ctx.lineCap = 'round';
wave.pulses.forEach(function (p) {
if (t < p.t) return;
var u = Math.min(1, (t - p.t) / p.d), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
var hx = p.a.x + (p.b.x - p.a.x) * e, hy = p.a.y + (p.b.y - p.a.y) * e;
trail.moveTo(p.a.x, p.a.y); trail.lineTo(hx, hy);
if (u < 1) heads.push(hx, hy);
});
ctx.globalAlpha = 0.6 * Math.max(0, Math.min(1, (wave.end - t) / 380));
ctx.lineWidth = 1.1 * px; ctx.strokeStyle = col; ctx.stroke(trail);
ctx.globalAlpha = 0.9; ctx.fillStyle = col; ctx.beginPath();
for (var i = 0; i < heads.length; i += 2) { ctx.moveTo(heads[i] + 2.4 * px, heads[i + 1]); ctx.arc(heads[i], heads[i + 1], 2.4 * px, 0, Math.PI * 2); }
ctx.fill();
}
function drawRipples(now, px) {
if (!wave.ripples) return;
var t = now - wave.t0, col = wave.restore ? C.licensed : C['wp-lost'];
wave.ripples.forEach(function (rp) {
for (var j = 0; j < 2; j++) {
var u = (t - rp.t - j * 260) / 900;
if (u < 0 || u > 1) continue;
ctx.beginPath(); ctx.arc(rp.n.x, rp.n.y, (8 + 46 * easeOut(u)) * px, 0, Math.PI * 2);
ctx.globalAlpha = 0.7 * (1 - u); ctx.lineWidth = 1.6 * px; ctx.strokeStyle = col; ctx.stroke();
}
});
ctx.globalAlpha = 1;
}
 
function btnEl(e) {
var on = WP.eff().indexOf(e) >= 0, onRoute = G11[e] >= 0;
return '<button type="button" class="' + (onRoute ? '' : 'off-route') + '" data-el="' + e + '" aria-pressed="' + on + '"' + (onRoute ? '' : ' title="It enters no derivation under the current rules"') + '>' + esc(WP.elName(e)) + '</button>';
}
function select(n) {
var was = !$('wp-drawer').hidden;
state.sel = n;
renderDrawer();
var now = !$('wp-drawer').hidden;
stage.classList.toggle('drawer-open', now && !phone());
if (was !== now && !phone()) {
var atFit = Math.abs(Tz.k - fitT.k) < fitT.k * 0.06;
fitT = fitFrame();
zoom.scaleExtent([fitT.k * 0.7, Math.max(9, fitT.k * 14)]);
if (atFit) fly(fitT, REDUCED ? 0 : 450);
else if (n && now) {
var a = safeArea(), sx = Tz.x + Tz.k * n.fx;
if (sx > a.x + a.w - 24) csel.transition().duration(REDUCED ? 0 : 450).ease(d3.easeCubicInOut).call(zoom.translateBy, (a.x + a.w - 60 - sx) / Tz.k, 0);
}
}
kick();
}
function renderDrawer() {
var dr = $('wp-drawer'), n = state.sel, h = '', title = '';
if (!n) { dr.hidden = true; return; }
var nv = WP.nv;
if (n.kind === 't' || n.kind === 'k') {
var e = n.ref, el = D.el[e], xs = xOfEl[e] || [], onRoute = G11[e] >= 0;
var routes = D.m.filter(function (m) { return m.all.indexOf(e) >= 0; }).length;
title = n.kind === 'k' ? FB.Words.title(el.n, el.ds || el.n) : el.n;
h += '<p>' + (n.kind === 't' ? 'Cell line, Cellosaurus ' + esc(el.acc) + (el.f ? ', flagged by the registry' : '') : FB.Words.kind(el.ck === 's' ? 'statistics' : 'technique', true) + ' ' + '<code>' + esc(el.n) + '</code>') + ', in ' + WP.recordsOf(el.p) + '. Named by ' + nv(xs.length, 'experiment', 'experiments')
+ (onRoute ? ' and part of ' + nv(routes, "derivation node", "derivation nodes") + ' under the current rules.' : "; it enters no derivation under the current rules, so withdrawing it changes nothing.") + '</p>';
if (onRoute) {
var t = S.tally(D, S.evaluate(D, PROF, [e], null));
h += '<p>Withdrawn alone, it leaves ' + nv(t.a, 'conclusion', 'conclusions') + ' without support and costs ' + nv(t.d, "other conclusion a derivation", "others a derivation") + '.</p>';
var on = WP.eff().indexOf(e) >= 0;
h += '<p><button type="button" data-el="' + e + '" aria-pressed="' + on + '">' + (on ? 'Restore it' : 'Withdraw it') + '</button></p>';
}
h += '<h3>Experiments</h3><ul class="wp-list">' + xs.map(function (x) { return '<li><button type="button" data-sel="x:' + x + '">' + esc(D.x[x].lab) + '</button></li>'; }).join('') + '</ul>';
} else if (n.kind === 'x') {
var x = D.x[n.ref];
title = x.lab;
h += '<p>Experiment of ' + WP.recordsOf([x.p]) + ', with ' + nv(xRoutes[n.ref].length, "derivation", "derivations") + ' under the current rules.' + (V.hit[n.ref] ? ' A withdrawn element reaches it.' : '') + '</p>';
h += '<h3>Cell lines</h3>' + (x.tok.length ? '<p class="wp-els">' + x.tok.map(btnEl).join('') + '</p>' : '<p class="wp-note">none</p>');
if (x.un.length) h += '<h3>Reagents the registry did not resolve</h3><p>' + esc(x.un.map(function (u) { return u[1]; }).join(', ')) + '</p>';
h += '<h3>Techniques</h3>' + (x.k.length + x.sk.length ? '<p class="wp-els">' + x.k.concat(x.sk).map(btnEl).join('') + '</p>' : '<p class="wp-note">none; the record gives a reason</p>');
var qs = D.claims.map(function (_, i) { return i; }).filter(function (q) { return D.claims[q].x.indexOf(n.ref) >= 0; });
h += '<h3>Conclusions citing it</h3><ul class="wp-list">' + qs.map(function (q) { return '<li><button type="button" data-sel="q:' + q + '" aria-label="' + esc(D.claims[q].w) + '">' + esc(cut(D.claims[q].w, 64)) + '</button></li>'; }).join('') + '</ul>';
} else if (n.kind === 'm') {
var m = D.m[n.ref];
title = 'Derivation';
h += '<p>' + esc(m.k.map(function (k) { return WP.elName(k); }).join(' and ')) + ' on the experiment ' + esc(D.x[m.x].lab) + '. It ' + (V.hold[n.ref] ? 'holds' : 'no longer holds') + ". A derivation is one technique's rules applied to one experiment, and it holds while that experiment's cell lines and the conditions of the rules hold.</p>";
h += '<h3>Conclusions it supports</h3><ul class="wp-list">' + m.sup.map(function (q) { return '<li><button type="button" data-sel="q:' + q + '" aria-label="' + esc(D.claims[q].w) + '">' + esc(cut(D.claims[q].w, 64)) + '</button></li>'; }).join('') + '</ul>';
} else if (n.kind === 'q') {
var c = D.claims[n.ref], st = { c: 'conditional', u: 'unlicensed', r: 'unassessed representation', l: 'licensed', b: 'blocked' }[c.st[c.st.length - 1]] || c.st[c.st.length - 1];
st = FB.Words.status(st, c.gap || FB.Words.gapOf(st, D.rels[c.r].id));
title = c.w;
h += '<p><code>' + esc(S.typed(D, n.ref)) + '</code></p>';
h += '<p>Conclusion of ' + WP.recordsOf([c.p]) + ', judged ' + st + ' under the current rules. ' + (V.cls[n.ref] === 'n'
? 'It has no derivation, because ' + NR[c.nr || 'K'] + '. That says nothing about the strength of its evidence.'
: 'Now it <span class="' + (V.cls[n.ref] === 'a' ? 'lost' : '') + '">' + CLS[V.cls[n.ref]] + '</span>.') + '</p>'
+ (c.tp ? '<p class="wp-note">Formalization problem in the record, found outside the science-check sample: a role holds a word that cannot fill it, so this wording reads wrongly as formalized.</p>' : '');

var byRoute = {}, order = [];
T11.forEach(function (row, t) {
if (row[0] !== n.ref) return;
if (!byRoute[row[2]]) { byRoute[row[2]] = { m: row[4], off: true }; order.push(row[2]); }
if (!V.off[t]) byRoute[row[2]].off = false;
});
if (order.length) {
h += "<h3>Derivations</h3><ul class=\"wp-list wp-routes\">" + order.map(function (rid) {
var rr = byRoute[rid], m = D.m[rr.m];
return '<li' + (rr.off ? ' class="off"' : '') + '>' + esc(m.k.map(function (k2) { return WP.elName(k2); }).join(' and ')) + ' on '
+ esc(D.x[m.x].lab) + (rr.off ? ', withdrawn' : ', holds') + '</li>';
}).join('') + '</ul>';
}
var ms = (c.ms && c.ms[PROF]) || [], singles = ms.filter(function (s) { return s.length === 1; }).map(function (s) { return s[0]; });
if (singles.length) h += '<h3>Any one of these removes all its support</h3><p class="wp-els">' + singles.map(btnEl).join('') + '</p>';
var joint = ms.filter(function (s) { return s.length > 1; });
if (joint.length) h += '<p class="wp-note">' + nv(joint.length, 'set', 'sets') + ' of two or more elements remove it together.</p>';
h += '<h3>Experiments it cites</h3><ul class="wp-list">' + c.x.map(function (xx) { return '<li><button type="button" data-sel="x:' + xx + '">' + esc(D.x[xx].lab) + '</button></li>'; }).join('') + '</ul>';
} else { dr.hidden = true; return; }
$('wp-drawer-h').textContent = title;
$('wp-drawer-body').innerHTML = h;
dr.hidden = false;
}
$('wp-drawer').addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { select(null); pActive.focus(); ev.preventDefault(); } });
$('wp-drawer').addEventListener('click', function (ev) {
var b = ev.target.closest('button');
if (!b) return;
if (b.getAttribute('data-act') === 'close') { select(null); pActive.focus(); return; }
if (b.hasAttribute('data-el')) { WP.toggle(+b.getAttribute('data-el'), 'hero'); return; }
var s = b.getAttribute('data-sel');
if (s) { var p = s.split(':'), n = K[p[0]][+p[1]]; select(n); centerOn(n); }
});
function centerOn(n) {
var a = safeArea(), k = Math.max(Tz.k, fitT.k * 2.2);
fly(d3.zoomIdentity.translate(a.x + a.w / 2 - k * n.fx, a.y + a.h / 2 - k * n.fy).scale(k), 650);
}
host.addEventListener('click', function (ev) {
var b = ev.target.closest('[data-act]');
if (!b) return;
var a = b.getAttribute('data-act');
if (a === 'zin') csel.transition().duration(REDUCED ? 0 : 300).call(zoom.scaleBy, 1.5);
else if (a === 'zout') csel.transition().duration(REDUCED ? 0 : 300).call(zoom.scaleBy, 1 / 1.5);
else if (a === 'fit') fly(fitT, 600);
});

sizeStage(); placeKey();
 
function init(r) {
res = r;
readColours();
sizeStage();
placeKey();
measure();
var o0 = pickOrient();
loadLayout(o0, function () {
buildGraph(LAYOUTS[o0]);
orient = o0; buildGeometry();
REST = snapshot(S.evaluate(D, PROF, [], null));
var s0 = snapshot(res);
applyFinal(s0);
V.active = WP.eff().length > 0 || !!WP.whatif();
V.failedNodes = failedNodesOf(res); V.partial = partialOf();
V.focus = V.active ? focusOf(s0) : null;
dimA = { from: V.active ? 0.3 : 1, to: V.active ? 0.3 : 1, t0: 0 };
resize(false);
kick();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { labelW.clear(); kick(); });
});
W.addEventListener('resize', function () { clearTimeout(resize.t); resize.t = setTimeout(function () { if (LY) resize(false); }, 120); });


if (W.ResizeObserver) {
var lastH = 0, lastW = 0;
new ResizeObserver(function () {
if (!LY) return;
var rr = host.getBoundingClientRect();
if (Math.abs(rr.height - lastH) < 1 && Math.abs(rr.width - lastW) < 1) return;
var first = !lastH; lastH = rr.height; lastW = rr.width;
if (first || Math.round(rr.width) === cw && Math.round(rr.height) === ch) return;
var atFit = Math.abs(Tz.k - fitT.k) < fitT.k * 0.02 && Math.abs(Tz.x - fitT.x) < 2 && Math.abs(Tz.y - fitT.y) < 2;
var a0 = safeArea();
if (atFit) { resize(false); return; }
resize(true);
var a1 = safeArea();
csel.call(zoom.translateBy, ((a1.x + a1.w / 2) - (a0.x + a0.w / 2)) / Tz.k, ((a1.y + a1.h / 2) - (a0.y + a0.h / 2)) / Tz.k);
}).observe(host);
}
var re = function () { readColours(); kick(); };
if (W.matchMedia) W.matchMedia('(prefers-color-scheme: never-dark)').addEventListener('change', re);
new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
var view = {
id: 'hero', el: stage, animates: true,
init: init,
update: update,
render: function () { kick(); },

onVisible: function (v) {
visible = v;
if (v) { kick(); return; }
if (pending) { var p = pending; pending = null; csel.interrupt(); applyFinal(p.to); }
if (wave) finishWave();
},
busy: function () { return !!(wave || pending || flying || !LY); },
pulse: function (kind) {
if (!LY) return 0;
if (kind === 'fig') { pulse = { t0: performance.now(), nodes: [] }; fly(fitT, 500); var fx = figs.map(function (f) { return { x: f.x, y: f.y, kind: 'f' }; }); pulse.nodes = fx; kick(); return fx.length; }
pulse = { t0: performance.now(), nodes: pulseNodes(kind) };
if (Tz.k > fitT.k * 1.4) fly(fitT, 500);
kick();
return pulse.nodes.length;
},
painted: function () {
if (!LY) return null;
return { cls: V.cls.join(''), hold: Array.from(V.hold).join(''), off: Array.from(V.off).join(''), hit: Array.from(V.hit).join('') };
},
expectedHit: function () { return Array.from(hitOf(res)).join(''); },

focusNode: function () { return kb.node ? [kb.node.kind, kb.node.j, kb.node.ref] : null; },

paperPoints: function () {
var out = [];
K.x.concat(K.q).forEach(function (n) { var x = Tz.x + Tz.k * n.x, y = Tz.y + Tz.k * n.y; if (x >= -20 && y >= -20 && x <= cw + 20 && y <= ch + 20) out.push([x, y, n.papers[0]]); });
return out;
},
lastWave: function () { return lastWave; },
screenOf: function (kind, i) { var n = K[kind][i], rr = canvas.getBoundingClientRect(); return [rr.left + Tz.x + Tz.k * n.fx, rr.top + Tz.y + Tz.k * n.fy]; },
nodeOfEl: function (e) { return nodeOfEl[e] ? [nodeOfEl[e].kind, nodeOfEl[e].j] : null; },

crowded: function (e, px) {
var n = nodeOfEl[e]; if (!n) return true;
return nodes.some(function (m) { return m !== n && Math.hypot(m.fx - n.fx, m.fy - n.fy) * Tz.k < px; });
},
labels: function () { return labelLog.slice(); },
leaders: function () { return leaderLog.slice(); },
labelTexts: function () { return labelText.slice(); },
islandBoxes: function () { return islandBoxes.slice(); },
floor: function () { var hr = host.getBoundingClientRect(); return { canvasTop: hr.top, barReserve: phone() ? barReserve() : 0, ch: ch }; },
selectClaim: selectClaim,

selectKind: function (kind, j) { var n = K[kind] && K[kind][j]; if (n) select(n); },
 
menuChanged: function () {
if (!LY) return;
var atFit = Math.abs(Tz.k - fitT.k) < fitT.k * 0.04;
fitT = fitFrame();
zoom.scaleExtent([fitT.k * 0.7, Math.max(9, fitT.k * 14)]);
if (atFit) fly(fitT, REDUCED ? 0 : 450); else kick();
},
nodeBoxes: function () { return nodeLog.slice(); },
transform: function () { return { x: Tz.x, y: Tz.y, k: Tz.k, fit: fitT.k, orient: orient }; },
zoomRel: function (z) {
var a = safeArea(), cx = a.x + a.w / 2, cy = a.y + a.h / 2, lx = (cx - fitT.x) / fitT.k, ly = (cy - fitT.y) / fitT.k, k = fitT.k * z;
csel.interrupt(); csel.call(zoom.transform, d3.zoomIdentity.translate(cx - k * lx, cy - k * ly).scale(k));
},
meterStart: function () { meter.times = []; meter.on = true; kick(); },
meterStop: function () {
meter.on = false;
var f = meter.times, dts = [];
for (var i = 1; i < f.length; i++) dts.push(f[i] - f[i - 1]);
dts.sort(function (a, b) { return a - b; });
return { frames: f.length, meanFps: f.length > 1 ? +(1000 * (f.length - 1) / (f[f.length - 1] - f[0])).toFixed(1) : 0,
p95FrameMs: dts.length ? +dts[Math.floor(dts.length * 0.95)].toFixed(1) : 0, worstFrameMs: dts.length ? +dts[dts.length - 1].toFixed(1) : 0 };
},
drawCost: function (n) { var t0 = performance.now(); for (var i = 0; i < n; i++) draw(performance.now()); return +((performance.now() - t0) / n).toFixed(2); }
};
WP.register(view);
})();
