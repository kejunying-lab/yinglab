(function () {
'use strict';
var W = window, FB = W.FB || {}, WP = FB.WP, PJ = W.FORMALBIO && W.FORMALBIO.wpp, d3 = W.d3, CORE = FB.ProjCore;
if (!WP || !PJ || !d3 || !CORE) return;
var D = WP.D, S = WP.S, NS = 'http://www.w3.org/2000/svg';
var $ = function (id) { return document.getElementById(id); };
var host = $('wp-pj'), svg = $('wp-pj-svg'), tip = $('wp-pj-tip');
if (!host || !svg) return;
var ctxP = CORE.prepare(D, PJ), NA = PJ.anchors.length, anchorOf = {};
PJ.anchors.forEach(function (c, i) { anchorOf[c] = i; });
var REPS = PJ.groups, G = D.G['library'];
var members = REPS.map(function () { return []; });
D.el.forEach(function (e, i) { if (G[i] >= 0 && e.k !== 'prob') members[G[i]].push(i); });
function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
function groupName(g) {
var rep = REPS[g], e = D.el[rep];
if (e.k === 't') { var t = members[g].filter(function (i) { return D.el[i].k === 't'; }); return t.length > 1 ? e.n + ' and ' + (t.length - 1) + ' more' : e.n; }
if (e.k === 'k') return FB.Words.title(e.n, e.ds || e.n);
return 'conditions of ' + FB.Words.title(D.el[e.card].n, D.el[e.card].ds || D.el[e.card].n);
}
function clusterName(ci) { return PJ.clusters[ci].g.slice(0, 2).map(groupName).join(' and '); }
function sunflower(k, sp) { if (!k) return [0, 0]; var r = sp * 0.62 * Math.sqrt(k), a = k * 2.399963229728653; return [r * Math.cos(a), r * Math.sin(a)]; }
var L = null, nodes = null, cur = null, disp = null, anim = null, visible = false, res = null, levels = null, lastFrames = [];
function layout() {
var w = Math.max(300, Math.round(host.getBoundingClientRect().width)), ph = w < 720;
var h = ph ? Math.round(w * 1.25) : Math.round(Math.min(640, Math.max(460, w * 0.52)));
var R = ph ? 3.6 : 4.6, stripH = ph ? 70 : 52, padX = ph ? 12 : 40, padTop = ph ? 16 : 24, padBot = ph ? 26 : 34;

var bx0 = d3.min(PJ.xy, function (q) { return q[0]; }), bx1 = d3.max(PJ.xy, function (q) { return q[0]; });
var by0 = d3.min(PJ.xy, function (q) { return q[1]; }), by1 = d3.max(PJ.xy, function (q) { return q[1]; });
var mxp = Math.max((bx1 - bx0) * 0.06, 1e-6), myp = Math.max((by1 - by0) * 0.06, 1e-6);
bx0 -= mxp; bx1 += mxp; by0 -= myp; by1 += myp;
var plotW = w - 2 * padX, plotH = h - stripH - padTop - padBot;
var s = Math.min(plotW / (bx1 - bx0), plotH / (by1 - by0));
var cx = padX + plotW / 2, cy = padTop + plotH / 2, mx = (bx0 + bx1) / 2, my = (by0 + by1) / 2;
var X = function (x) { return cx + (x - mx) * s; }, Y = function (y) { return cy - (y - my) * s; };
var sp = 2 * R + 4, byKey = {}, base = [];
PJ.xy.forEach(function (p, i) { var k = p[0].toFixed(6) + ',' + p[1].toFixed(6); (byKey[k] = byKey[k] || []).push(i); });
Object.keys(byKey).forEach(function (k) {
byKey[k].sort(function (a, b) { return PJ.anchors[a] - PJ.anchors[b]; }).forEach(function (i, j) { var o = sunflower(j, sp); base[i] = [X(PJ.xy[i][0]) + o[0], Y(PJ.xy[i][1]) + o[1]]; });
});
L = { w: w, h: h, R: R, X: X, Y: Y, base: base, ph: ph, stripH: stripH, bw: Math.max(9, 0.045 * Math.min(plotW, plotH)),
mapBottom: h - stripH - 8 };
svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
svg.setAttribute('width', w); svg.setAttribute('height', h);
levels = null;
build();
}
function build() {
while (svg.firstChild) svg.removeChild(svg.firstChild);
var defs = el('defs', {}, svg), cp = el('clipPath', { id: 'pj-clip' }, defs);
el('rect', { x: 0, y: 0, width: L.w, height: L.mapBottom }, cp);
nodes = { dens: el('g', { 'class': 'pj-dens', 'clip-path': 'url(#pj-clip)' }, svg), leads: el('g', { 'class': 'pj-leads' }, svg), con: [], labs: el('g', {}, svg) };
el('line', { 'class': 'pj-rule', x1: 0, x2: L.w, y1: L.mapBottom + 0.5, y2: L.mapBottom + 0.5 }, svg);
var cg = el('g', {}, svg);
for (var i = 0; i < NA; i++) {
var c = PJ.anchors[i], g = el('g', { 'class': 'pj-c', 'data-c': c, 'data-cls': 'u' }, cg);
var disc = el('circle', { 'class': 'disc', r: L.R }, g);
var half = el('path', { 'class': 'half', d: 'M0 ' + (-L.R) + 'A' + L.R + ' ' + L.R + ' 0 0 0 0 ' + L.R + 'Z' }, g);
nodes.con.push({ g: g, disc: disc, half: half });
}

var strip = el('g', { 'class': 'pj-u' }, svg), y0 = L.mapBottom + 6, per = [0, 0];
PJ.unrouted.forEach(function (c) { per[D.claims[c].p]++; });
var t = el('text', { 'class': 'pj-strip', x: 4, y: y0 + 4 }, svg);
t.textContent = L.ph ? "No derivation under the current rules: " + per[0] + ' of 2014, ' + per[1] + ' of 2017'
: "No derivation under the current rules, because none of the techniques they cite supports their relation: " + per[0] + ' conclusions of the 2014 paper and ' + per[1] + ' of the 2017 paper';
t.setAttribute('y', (y0 + 10).toFixed(1));
var step = Math.min(9, (L.w - 8) / Math.max(1, PJ.unrouted.length / (L.ph ? 2 : 1)));
PJ.unrouted.forEach(function (c, j) {
var row = L.ph ? Math.floor(j / Math.ceil(PJ.unrouted.length / 2)) : 0, col = L.ph ? j % Math.ceil(PJ.unrouted.length / 2) : j;
el('circle', { r: 2.5, cx: (8 + col * step).toFixed(1), cy: (y0 + 26 + row * 12).toFixed(1), 'data-c': c, 'data-cls': 'n' }, strip);
});
placeLabels();
}
function placeLabels() {
var boxes = [], top = 4, bounds = [2, top, L.w - 2, L.mapBottom - 4];
function free(b) {
if (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3]) return false;
for (var i = 0; i < boxes.length; i++) { var o = boxes[i]; if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false; }
return true;
}
L.base.forEach(function (p) { boxes.push([p[0] - L.R - 3, p[1] - L.R - 3, p[0] + L.R + 3, p[1] + L.R + 3]); });
var gx = d3.mean(L.base, function (p) { return p[0]; }), gy = d3.mean(L.base, function (p) { return p[1]; });
L.clab = [];
PJ.clusters.forEach(function (cl, ci) {
if (cl.m.length < (L.ph ? 6 : 3)) return;
var pts = cl.m.map(function (c) { return L.base[anchorOf[c]]; });
var cx = d3.mean(pts, function (p) { return p[0]; }), cy = d3.mean(pts, function (p) { return p[1]; });
var ext = d3.max(pts, function (p) { return Math.hypot(p[0] - cx, p[1] - cy); }) + L.R;
var name = clusterName(ci), wN = Math.min(L.ph ? 170 : 260, name.length * 6.4 + 6), lines = name.length * 6.4 + 6 > wN ? 2 : 1, hh = 15 * lines + 15;
var out = Math.atan2(cy - gy, cx - gx), pick = null;
for (var rad = ext + 6; rad < ext + 240 && !pick; rad += 8) {
for (var k = 0; k < 16 && !pick; k++) {
var a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, dx = Math.cos(a), dy = Math.sin(a), ax = cx + dx * rad, ay = cy + dy * rad;
var x0 = dx > 0.35 ? ax : dx < -0.35 ? ax - wN : ax - wN / 2, y0 = dy > 0.35 ? ay : dy < -0.35 ? ay - hh : ay - hh / 2;
var b = [x0, y0, x0 + wN, y0 + hh];
if (free(b)) pick = b;
}
}
if (!pick) return;
boxes.push(pick);
var best = null;
pts.forEach(function (p) { var qx = Math.max(pick[0], Math.min(p[0], pick[2])), qy = Math.max(pick[1], Math.min(p[1], pick[3])), d = Math.hypot(qx - p[0], qy - p[1]); if (!best || d < best.d) best = { d: d, p: p, q: [qx, qy] }; });
if (best && best.d > L.R + 10) {
var ux = (best.q[0] - best.p[0]) / best.d, uy = (best.q[1] - best.p[1]) / best.d;
el('line', { 'class': 'pj-lead', x1: (best.p[0] + ux * (L.R + 4)).toFixed(1), y1: (best.p[1] + uy * (L.R + 4)).toFixed(1), x2: (best.q[0] - ux * 3).toFixed(1), y2: (best.q[1] - uy * 3).toFixed(1) }, nodes.leads);
}
var tx = el('text', { 'class': 'pj-lab', x: pick[0].toFixed(1), y: (pick[1] + 12).toFixed(1) }, nodes.labs);
if (lines === 1) tx.textContent = name;
else {
var words = name.split(' '), a1 = '', i = 0;
while (i < words.length && (a1 + ' ' + words[i]).length * 6.4 < wN) { a1 += (a1 ? ' ' : '') + words[i]; i++; }
el('tspan', { x: pick[0].toFixed(1) }, tx).textContent = a1;
el('tspan', { x: pick[0].toFixed(1), dy: 15 }, tx).textContent = words.slice(i).join(' ');
}
var cnt = el('tspan', { 'class': 'n', x: pick[0].toFixed(1), dy: 15 }, tx);
L.clab.push({ ci: ci, t: cnt });
});
}

function targets(r) {
var st = CORE.state(ctxP, r), out = [];
for (var i = 0; i < NA; i++) {
var c = PJ.anchors[i], cls = r.cls[c], p = L.base[i];
if (st.kind[i] === 'd') p = [Math.max(L.R + 2, Math.min(L.w - L.R - 2, L.X(st.xy[i][0]))), Math.max(L.R + 2, Math.min(L.mapBottom - L.R - 3, L.Y(st.xy[i][1])))];
out.push({ x: p[0], y: p[1], f: cls === 'a' ? 0 : 1, cls: cls, cl: st.cl[i], moved: st.kind[i] === 'd' });
}
return out;
}
function paint(force) {
for (var i = 0; i < NA; i++) {
var d = disp[i], n = nodes.con[i], tx = 'translate(' + d.x.toFixed(1) + ' ' + d.y.toFixed(1) + ')';
if (force || n.tx !== tx) { n.g.setAttribute('transform', tx); n.tx = tx; }
}
}
function setClasses(tgt) {
for (var i = 0; i < NA; i++) nodes.con[i].g.setAttribute('data-cls', tgt[i].cls);
var active = WP.eff().length > 0 || !!WP.whatif(), now = {}, base = {};
PJ.cluster.forEach(function (ci) { base[ci] = (base[ci] || 0) + 1; });
tgt.forEach(function (t) { if (t.cls !== 'a') now[t.cl] = (now[t.cl] || 0) + 1; });
L.clab.forEach(function (o) { var b = base[o.ci] || 0, n = now[o.ci] || 0; o.t.textContent = active ? n + " with a derivation, " + b + ' before' : WP.nv(b, 'conclusion', 'conclusions'); });
}
function drawDensity(tgt) {
var pts = [];
tgt.forEach(function (t) { if (t.cls !== 'a') pts.push([t.x, t.y]); });
var cd = function () { return d3.contourDensity().x(function (p) { return p[0]; }).y(function (p) { return p[1]; }).size([L.w, L.h]).bandwidth(L.bw); };
if (!levels) {
var probe = cd().thresholds(40)(L.base), vmax = d3.max(probe, function (c) { return c.value; });
levels = [0.03, 0.09, 0.18, 0.3, 0.46, 0.66].map(function (f) { return f * vmax; });
}
while (nodes.dens.firstChild) nodes.dens.removeChild(nodes.dens.firstChild);
var path = d3.geoPath(), op = getComputedStyle(document.documentElement).getPropertyValue('color-scheme').trim() === 'dark' ? 0.07 : 0.045;
cd().thresholds(levels)(pts).forEach(function (c) { if (c.coordinates.length) el('path', { d: path(c), 'fill-opacity': op }, nodes.dens); });
}
function apply(r, animate) {
res = r;
var tgt = targets(r);
if (anim) { cancelAnimationFrame(anim); anim = null; }
if (!animate || !disp) {
disp = tgt.map(function (t) { return { x: t.x, y: t.y }; });
cur = tgt; setClasses(tgt); paint(true); drawDensity(tgt);
return;
}
var from = disp.map(function (d) { return { x: d.x, y: d.y }; }), t0 = null, DUR = 900;
cur = tgt;
lastFrames = [];

var switched = false;
function step(ts) {
if (t0 === null) t0 = ts;
var u = Math.min(1, (ts - t0) / DUR), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
for (var i = 0; i < NA; i++) disp[i] = { x: from[i].x + (tgt[i].x - from[i].x) * e, y: from[i].y + (tgt[i].y - from[i].y) * e };
if (!switched && u >= 0.5) { switched = true; setClasses(tgt); }
paint(false);
lastFrames.push(ts);
if (u < 1) anim = requestAnimationFrame(step); else { anim = null; drawDensity(tgt); }
}
anim = requestAnimationFrame(step);
}

var CLSW = { a: 'has no support left', d: "lost a derivation and keeps another", c: 'keeps support with changed assumptions', u: 'holds', n: "has no derivation under the current rules" };
function tipText(c) {
var cl = D.claims[c], i = anchorOf[c], ci = cur && i !== undefined ? cur[i].cl : null;
return '<b>' + WP.esc(cl.w) + '</b><code>' + WP.esc(S.typed(D, c)) + '</code><span class="q">' + (cl.p ? '2017' : '2014') + ' paper, '
+ CLSW[res.cls[c]] + (ci !== null ? '. In the cluster of ' + WP.esc(clusterName(ci)) : '') + '.' + (cl.tp ? " Formalization problem in the record, found outside the science-check sample." : '') + '</span>';
}
function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return Array.prototype.map.call(d.childNodes, function (n) { return n.textContent; }).join('. ').replace(/\.\./g, '.'); }
function light(c) {
host.classList.toggle('hov', c !== null);
nodes.con.forEach(function (n, i) { n.g.classList.toggle('hot', PJ.anchors[i] === c); });
}
function place(x, y) {
tip.style.left = Math.max(4, Math.min(L.w - tip.offsetWidth - 4, x + 12)) + 'px';
tip.style.top = Math.max(4, y - tip.offsetHeight - 10) + 'px';
}
function hover(c, ev) {
light(c);
if (c === null) { tip.hidden = true; return; }
tip.innerHTML = tipText(c); tip.hidden = false;
var r = host.getBoundingClientRect();
place(ev.clientX - r.left, ev.clientY - r.top);
}
svg.addEventListener('pointermove', function (ev) {
if (ev.pointerType !== 'mouse' || (nav && nav.pinned())) return;
var g = ev.target.closest('[data-c]');
hover(g ? +g.getAttribute('data-c') : null, ev);
});
svg.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !(nav && nav.pinned())) hover(null); });
var nav = null, kbMark = null;
function marks() {
return Array.prototype.map.call(svg.querySelectorAll('.pj-c, .pj-u circle'), function (e) { var c = +e.getAttribute('data-c'); return { key: 'c' + c, c: c, el: e }; });
}
 
function order() {
var list = nodes.con.map(function (n, i) { return { key: 'c' + PJ.anchors[i], c: PJ.anchors[i], el: n.g, cl: cur ? cur[i].cl : 0, x: disp ? disp[i].x : 0 }; });
list.sort(function (a, b) { return a.cl - b.cl || a.x - b.x || a.c - b.c; });
return list.concat(Array.prototype.map.call(svg.querySelectorAll('.pj-u circle'), function (e) { var c = +e.getAttribute('data-c'); return { key: 'c' + c, c: c, el: e }; }));
}
function initNav() {
nav = WP.markNav({
host: host, svg: svg, role: 'conclusion',
summary: 'Map of the conclusions placed by what they rest on; use the arrow keys to move from disc to disc',
marks: marks, order: order,
label: function (m) { return plain(tipText(m.c)); },
show: function (m, x, y) { light(m.c); tip.innerHTML = tipText(m.c); tip.hidden = false; place(x, y); },
hide: function () { light(null); tip.hidden = true; },
activate: function (m) { if (WP.select) WP.select(m.c); },
kb: function (m) {
if (kbMark) kbMark.classList.remove('kb');
kbMark = m ? m.el : null;
if (kbMark) kbMark.classList.add('kb');
}
});
}
WP.register({
id: 'proj', el: host, animates: true,
init: function (r) { res = r; layout(); apply(r, false); initNav(); var rz; W.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { var w = Math.round(host.getBoundingClientRect().width); if (!L || w !== L.w) { if (nav) nav.clear(); layout(); disp = null; apply(res, false); } }, 150); }); },
update: function (r, info) { apply(r, info.animate && visible); if (nav) setTimeout(function () { nav.refresh(); }, info.animate && visible ? 950 : 0); },
render: function () { if (disp) paint(true); },
onVisible: function (v) { visible = v; },
busy: function () { return !!anim; },
frames: function () { return lastFrames.slice(); },
painted: function () {
var out = D.claims.map(function () { return '?'; });
svg.querySelectorAll('[data-c][data-cls]').forEach(function (n) { out[+n.getAttribute('data-c')] = n.getAttribute('data-cls'); });
return out.join('');
}
});
})();
