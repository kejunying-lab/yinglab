(function () {
'use strict';
var W = window, FB = W.FB || {}, WP = FB.WP, XR = W.FORMALBIO && W.FORMALBIO.wpx;
if (!WP || !XR) return;
var D = WP.D, S = WP.S, T = D.T['library'], M = D.m, G = D.G['library'];
var $ = function (id) { return document.getElementById(id); };
var NP = XR.panels.length, NL = XR.lanes.length, NG = XR.groups.length, NLN = XR.lines.length;
var root = $('wp-xr'), body = $('wp-xr-body'), cv = $('wp-xr-cv'), ov = $('wp-xr-ov'), tip = $('wp-xr-tip');
var m14 = $('wp-xr-m14'), m17 = $('wp-xr-m17'), rowsHost = $('wp-xr-rows'), laneHost = $('wp-xr-lanes'), head = $('wp-xr-head');
if (!root || !cv) return;
var LANE_T = 680, RIB_T = 140, ARC_T = 280;
var esc = WP.esc;

var laneOf = {};
XR.lanes.forEach(function (L, i) { laneOf[L.e] = i; });
var lanePanels = XR.lanes.map(function () { return []; }), laneGroups = XR.lanes.map(function () { return []; });
XR.panels.forEach(function (p, q) { p.ln.forEach(function (l) { lanePanels[l].push(q); }); });
XR.groups.forEach(function (g, gi) { (g.ln || []).forEach(function (l) { laneGroups[l].push(gi); }); });
var lineOf = [];
XR.lines.forEach(function (L, i) { L.c.forEach(function (c) { lineOf[c] = i; }); });
var hasRoute = D.claims.map(function (_, c) { return S.termsOf(D, 'library', c).length > 0; });
var KO = {};
XR.ko.x.forEach(function (x) { KO[x] = 1; });
var koPanels = XR.panels.map(function (p) { return p.x.some(function (x) { return KO[x]; }); });
var sharedLane = {};
XR.shared.forEach(function (e) { if (laneOf[e] !== undefined) sharedLane[laneOf[e]] = 1; });
function laneName(e) { return D.el[e].k === 'k' ? WP.cardShort(e) : WP.elName(e); }

var view = null, anim = null, hot = null, sel = null, visible = false, lastFrames = [];
function compute(res) {
var hitP = new Uint8Array(NP), hitG = new Uint8Array(NG), hitArc = new Array(NLN), alive = {}, t, key;
for (t = 0; t < T.length; t++) { key = T[t][0] + '|' + T[t][2]; if (!res.off[t]) alive[key] = 1; else if (!(key in alive)) alive[key] = 0; }
for (t = 0; t < T.length; t++) {
if (!res.off[t] || alive[T[t][0] + '|' + T[t][2]]) continue;
var c = T[t][0], x = M[T[t][4]].x, ln = lineOf[c], h = hitArc[ln] || (hitArc[ln] = {});
XR.xp[x].forEach(function (q) { hitP[q] = 1; h['p' + q] = 1; });
XR.xg[x].forEach(function (g) { hitG[g] = 1; h['g' + g] = 1; });
}
var els = WP.eff(), w = WP.whatif(), lit = {};
els.forEach(function (e) { if (laneOf[e] !== undefined) lit[laneOf[e]] = null; });
if (w === 'otssp' || w === 'both') {
var l = laneOf[D.rule.otssp_card];
if (l !== undefined && !(l in lit)) { var xs = {}; D.rule.otssp_experiments.forEach(function (x2) { xs[x2] = 1; }); lit[l] = xs; }
}
function ribsOf(pn) {
return pn.ln.filter(function (l) { return (l in lit) && (!lit[l] || pn.x.some(function (x2) { return lit[l][x2]; })); });
}
var ribs = XR.panels.map(ribsOf), gribs = XR.groups.map(function (g) { return g.ln ? ribsOf({ ln: g.ln, x: g.x || [] }) : []; });
var active = els.length > 0 || !!w;
var lineLit = new Uint8Array(NLN);
XR.lines.forEach(function (L, i) { lineLit[i] = L.c.some(function (c2) { var k = res.cls[c2]; return k === 'a' || k === 'd' || k === 'c'; }) ? 1 : 0; });
return { res: res, cls: res.cls, hitP: hitP, hitG: hitG, hitArc: hitArc, lit: lit, ribs: ribs, gribs: gribs, active: active, lineLit: lineLit, w: w };
}

var g = {}, col = {}, dpr = 1;
function readColors() {
var cs = getComputedStyle(document.documentElement);
['ink', 'ink-2', 'ink-3', 'rule', 'licensed', 'withheld', 'ground', 'panel', 'wp-a', 'wp-b', 'wp-lost'].forEach(function (k) { col[k] = cs.getPropertyValue('--' + k).trim(); });
col.dark = cs.getPropertyValue('color-scheme').trim() === 'dark';
}


function rowMaps() {
var prow = XR.panels.map(function (p) { return p.row; }), grow = XR.groups.map(function (gr) { return gr.lrow; }), hide = XR.panels.map(function () { return false; });
if (g.phone) {
var routed = XR.groups.map(function (gr, gi) {
return XR.panels.some(function (p) { return p.g === gi && p.x.some(function (x) { return D.x[x].rt; }); }) || (gr.x || []).some(function (x) { return D.x[x].rt; });
});
XR.panels.forEach(function (p, q) {
var gr = XR.groups[p.g];
if (!routed[p.g] && p.k !== 't' && gr.lrow !== null && gr.lrow !== undefined) { hide[q] = true; prow[q] = gr.lrow; }
});
}
var lrow = XR.lines.map(function (L) { return L.y; });
if (g.phone) {
[0, 1].forEach(function (pp) {
var keep = {};
XR.panels.forEach(function (p, q) { if (p.p === pp) keep[prow[q]] = 1; });
XR.groups.forEach(function (gr, gi) { if (gr.p === pp && grow[gi] !== null && grow[gi] !== undefined) keep[grow[gi]] = 1; });
var rows = Object.keys(keep).map(Number).sort(function (a, b) { return a - b; });
var map = function (y) {
if (!rows.length) return y;
if (y <= rows[0]) return y - rows[0];
for (var j = 1; j < rows.length; j++) if (y <= rows[j]) return (j - 1) + (y - rows[j - 1]) / (rows[j] - rows[j - 1]);
return rows.length - 1 + (y - rows[rows.length - 1]);
};
XR.panels.forEach(function (p, q) { if (p.p === pp) prow[q] = map(prow[q]); });
XR.groups.forEach(function (gr, gi) { if (gr.p === pp && grow[gi] !== null && grow[gi] !== undefined) grow[gi] = map(grow[gi]); });
var idx = XR.lines.map(function (L, i) { return i; }).filter(function (i) { return XR.lines[i].p === pp; });
idx.forEach(function (i) { lrow[i] = map(lrow[i]); });
idx.sort(function (a, b) { return lrow[a] - lrow[b]; });
for (var k = 1; k < idx.length; k++) if (lrow[idx[k]] < lrow[idx[k - 1]] + 1) lrow[idx[k]] = lrow[idx[k - 1]] + 1;
});
}
g.lh = XR.lines.map(function () { return 1; });
if (!g.phone) {
var wd = measureLines();
[0, 1].forEach(function (pp) {
var avail = (pp ? g.mr : g.ml) - 14;
var idx = XR.lines.map(function (L, i) { return i; }).filter(function (i) { return XR.lines[i].p === pp; });

idx.sort(function (a, b) { return lrow[a] - lrow[b] || a - b; });
idx.forEach(function (i, k) {
var long = wd[i] + 9 * XR.lines[i].c.length + 6 > avail, next = k + 1 < idx.length ? lrow[idx[k + 1]] : Infinity;
g.lh[i] = long && next - lrow[i] >= 2 ? 2 : 1;
});
if (idx.length && lrow[idx[0]] < 0) { var sh = -lrow[idx[0]]; idx.forEach(function (i) { lrow[i] += sh; }); }
});
}
g.prow = prow; g.grow = grow; g.lrow = lrow; g.hideP = hide;
}
function layout() {
var Wd = root.clientWidth;
g.W = Wd; g.phone = Wd < 720;
root.classList.toggle('phone', g.phone);
g.RP = 14; g.LP = 14;
g.vis = [];
for (var l = 0; l < NL; l++) if (!g.phone || D.el[XR.lanes[l].e].k === 't') g.vis.push(l);
if (g.phone) {


g.ml = 3 + Math.max.apply(null, XR.lines.map(function (L) {
var routed = L.c.filter(function (c) { return hasRoute[c]; }).length;
return L.c.length * 6 + (L.c.length - 1) * 4 + routed;
}));

var room = Math.floor((Wd - g.ml - 24 - 40 - 8 - 4) / g.LP);
if (g.vis.length > room) {
var keep = g.vis.slice().sort(function (a, b) { return (lanePanels[b].length + laneGroups[b].length) - (lanePanels[a].length + laneGroups[a].length) || a - b; }).slice(0, room);
g.vis = g.vis.filter(function (x) { return keep.indexOf(x) >= 0; });
}
var note = document.getElementById('wp-xr-phone');
if (note) note.textContent = 'On a phone the lanes show the ' + g.vis.length + " cell lines on the most rows; the techniques and the other cell lines are in the network and the table, and a cell line or technique is withdrawn from Withdraw a cell line or technique or from the reach rows.";
}
g.lw = g.vis.length * g.LP;
if (g.phone) { g.aw = 24; g.pw = 40; g.gl = 8; g.mr = 0; }
else {
g.aw = 46; g.pw = 40; g.gl = 10;

var free = Wd - (2 * g.aw + 2 * g.pw + 2 * g.gl + g.lw), need = [0, 0];
measureLines().forEach(function (w, i) { var L = XR.lines[i]; need[L.p] = Math.max(need[L.p], w + 9 * L.c.length + 10); });

var share = Math.max(0.5, Math.min(0.62, need[0] / Math.max(1, need[0] + need[1]) + 0.05));
g.ml = Math.round(Math.min(need[0], Math.max(free * share, free - need[1])));
g.mr = free - g.ml;
}
rowMaps();
g.xT14 = g.ml + g.aw;
g.xL = g.xT14 + g.pw + g.gl;
g.xT17 = g.phone ? g.xT14 : g.xL + g.lw + g.gl;
g.xM17 = g.xT17 + g.pw + g.aw;
g.laneX = new Array(NL);
g.vis.forEach(function (l2, i) { g.laneX[l2] = g.xL + i * g.LP + g.LP / 2; });
g.top = 10;
var maxR = [0, 0];
XR.panels.forEach(function (p, q) { maxR[p.p] = Math.max(maxR[p.p], g.prow[q] + 1); });
XR.groups.forEach(function (gr, gi) { if (g.grow[gi] !== null && g.grow[gi] !== undefined) maxR[gr.p] = Math.max(maxR[gr.p], g.grow[gi] + 1); });
XR.lines.forEach(function (L, i) { maxR[L.p] = Math.max(maxR[L.p], g.lrow[i] + (g.lh ? g.lh[i] : 1)); });
g.off = [g.top, g.phone ? g.top + (maxR[0] + 2) * g.RP : g.top];
g.H = Math.ceil(g.phone ? g.off[1] + maxR[1] * g.RP + 12 : g.top + Math.max(maxR[0], maxR[1]) * g.RP + 12);
dpr = Math.min(W.devicePixelRatio || 1, 2);
[cv, ov].forEach(function (k) { k.width = Math.round(Wd * dpr); k.height = Math.round(g.H * dpr); k.style.width = Wd + 'px'; k.style.height = g.H + 'px'; });
body.style.height = g.H + 'px';
root.style.setProperty('--xr-xl', g.xL + 'px'); root.style.setProperty('--xr-lw', g.lw + 'px');
m14.style.left = '0px'; m14.style.width = g.ml + 'px';
m17.style.left = g.phone ? '0px' : g.xM17 + 'px'; m17.style.width = (g.phone ? g.ml : g.mr) + 'px';
placeLanes(); placeLines(); placeRows();
}
var lineW = null;
function measureLines() {
if (lineW) return lineW;
var c = document.createElement('canvas').getContext('2d');
c.font = '11px Oxygen, "Helvetica Neue", Arial, sans-serif';
lineW = XR.lines.map(function (L) { return c.measureText(D.claims[L.c[0]].w).width; });
return lineW;
}
function py(q) { var p = XR.panels[q]; return g.off[p.p] + g.prow[q] * g.RP + g.RP / 2; }
function gy(gi) { var gr = XR.groups[gi]; return g.off[gr.p] + g.grow[gi] * g.RP + g.RP / 2; }
function ly(i) { var L = XR.lines[i]; return g.off[L.p] + g.lrow[i] * g.RP + g.RP / 2; }
function tx(p) { return p === 0 ? g.xT14 : g.xT17; }
function targetY(t, k) { return k < 2 ? py(t) : gy(t); }
function targetP(t, k) { return k < 2 ? XR.panels[t].p : XR.groups[t].p; }

var laneBtns = [], lineEls = [], discEls = [], rowBtns = [];
function buildDom() {
XR.lanes.forEach(function (L, l) {
var el = D.el[L.e], b = document.createElement('button');
b.type = 'button'; b.className = 'wp-xr-lane'; b.setAttribute('data-l', l); b.setAttribute('data-fam', el.k);
b.setAttribute('aria-pressed', 'false');
b.setAttribute('aria-label', 'Withdraw ' + WP.elName(L.e) + (el.k === 't' ? ', cell line' : ", technique " + el.n));
b.textContent = laneName(L.e);
laneHost.appendChild(b); laneBtns[l] = b;
});
[['2014 only', [0, 1], '2014'], ['Both papers', [2, 3], 'Both'], ['2017 only', [4, 5], '2017']].forEach(function (s) {
var d = document.createElement('span'); d.className = 'wp-xr-sec'; d.textContent = s[0]; d.setAttribute('data-secs', s[1].join(','));
d.setAttribute('data-full', s[0]); d.setAttribute('data-short', s[2]);
laneHost.appendChild(d);
});
['Wang et al. 2014', 'Lin et al. 2017'].forEach(function (t, p) {
var s = document.createElement('span'); s.className = 'wp-xr-plab'; s.textContent = t; s.setAttribute('data-p', p); head.appendChild(s);
});
XR.lines.forEach(function (L, i) {
var e = document.createElement('div');
e.className = 'wp-xr-l'; e.setAttribute('role', 'listitem'); e.setAttribute('data-i', i);
e.tabIndex = i === 0 ? 0 : -1;
e.setAttribute('data-route', L.c.some(function (c) { return hasRoute[c]; }) ? '1' : '0');
if (L.c.some(function (c) { return D.claims[c].tp; })) e.setAttribute('data-tp', '1');
var t = document.createElement('span'); t.className = 'wp-xr-t'; t.textContent = D.claims[L.c[0]].w;
var ds = document.createElement('span'); ds.className = 'wp-xr-ds'; ds.setAttribute('aria-hidden', 'true');
L.c.forEach(function (c) { var d = document.createElement('span'); d.className = 'wp-xr-d'; d.setAttribute('data-c', c); d.setAttribute('data-cls', hasRoute[c] ? 'u' : 'n'); ds.appendChild(d); discEls[c] = d; });
e.appendChild(t); e.appendChild(ds);
(L.p === 0 ? m14 : m17).appendChild(e);
lineEls[i] = e;
});

var order = [];
XR.groups.forEach(function (gr, gi) { if (gr.lrow !== null && gr.lrow !== undefined) order.push({ k: 'g', i: gi, p: gr.p, row: gr.lrow }); });
XR.panels.forEach(function (p, q) { order.push({ k: 'p', i: q, p: p.p, row: p.row }); });
order.sort(function (a, b) { return a.p - b.p || a.row - b.row; });
order.forEach(function (o, j) {
var b = document.createElement('button');
b.type = 'button'; b.className = 'wp-xr-row'; b.setAttribute('role', 'listitem'); b.tabIndex = j === 0 ? 0 : -1;
b.setAttribute('data-k', o.k); b.setAttribute('data-i', o.i);
b.setAttribute('aria-label', rowLabel(o.k, o.i));
rowsHost.appendChild(b); rowBtns.push(b);
});
}
function tileLabel(q) {
var p = XR.panels[q], gr = XR.groups[p.g];
if (p.k === 't') return 'in text';
if (gr.kind === 'v') return gr.sup;
return gr.num + (gr.sup ? ' ' + gr.sup : '') + p.l;
}
function rowLabel(k, i) {
if (k === 'g') { var gr = XR.groups[i]; return 'Figure ' + gr.num + ' of the ' + (gr.p ? '2017' : '2014') + ' paper, cited whole'; }
var p = XR.panels[i], g2 = XR.groups[p.g];
return (p.k === 't' ? 'Experiment on no figure panel' : g2.lab + (p.l ? ', panel ' + p.l : '')) + ', ' + (p.p ? '2017' : '2014') + ' paper';
}
function placeLanes() {
XR.lanes.forEach(function (L, l) {
var b = laneBtns[l], vis = g.laneX[l] !== undefined;
b.hidden = !vis;


b.tabIndex = g.phone ? -1 : 0;
b.classList.toggle('inert', !!g.phone);
if (vis) b.style.left = (g.laneX[l] - g.xL - g.LP / 2) + 'px';
});
Array.prototype.forEach.call(laneHost.querySelectorAll('.wp-xr-sec'), function (s) {
var secs = s.getAttribute('data-secs').split(',').map(Number), xs = [];
g.vis.forEach(function (l) { if (secs.indexOf(XR.lanes[l].sec) >= 0) xs.push(g.laneX[l]); });
if (!xs.length) { s.hidden = true; return; }
s.hidden = false;
var a = Math.min.apply(null, xs) - g.LP / 2 - g.xL, b = Math.max.apply(null, xs) + g.LP / 2 - g.xL;
s.style.left = (a + 1) + 'px'; s.style.width = (b - a - 2) + 'px';

s.textContent = s.getAttribute('data-full');
if (s.scrollWidth > s.clientWidth) s.textContent = s.getAttribute('data-short');
});
Array.prototype.forEach.call(head.querySelectorAll('.wp-xr-plab'), function (s) {
var p = +s.getAttribute('data-p');
s.hidden = g.phone && p === 1;
s.style.left = (tx(p) + g.pw / 2 - 7) + 'px';
});
}
function placeLines() {
XR.lines.forEach(function (L, i) {
var e = lineEls[i], two = g.lh && g.lh[i] === 2;
e.style.top = (ly(i) - g.RP / 2) + 'px'; e.style.height = (two ? 2 * g.RP : g.RP) + 'px';
e.classList.toggle('two', !!two);
});


var cut = lineEls.map(function (e) { var t = e.classList.contains('two') && e.querySelector('.wp-xr-t'); return !!t && t.scrollHeight > t.clientHeight + 1; });
lineEls.forEach(function (e, i) { e.classList.toggle('cut', cut[i]); });
}
function placeRows() {
rowBtns.forEach(function (b) {
var k = b.getAttribute('data-k'), i = +b.getAttribute('data-i');
var p = k === 'g' ? XR.groups[i].p : XR.panels[i].p, y = k === 'g' ? gy(i) : py(i);
b.hidden = k === 'p' && !!g.hideP[i];
b.style.left = tx(p) + 'px'; b.style.top = (y - g.RP / 2 + 1) + 'px'; b.style.width = g.pw + 'px'; b.style.height = (g.RP - 2) + 'px';
});
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function laneSpan(l, filter) {
var a = Infinity, b = -Infinity;
lanePanels[l].forEach(function (q) { if (filter && !filter('p', q)) return; var y = py(q); if (y < a) a = y; if (y > b) b = y; });
laneGroups[l].forEach(function (gi) { if (filter && !filter('g', gi)) return; var y = gy(gi); if (y < a) a = y; if (y > b) b = y; });
return a <= b ? [a, b] : null;
}
function ribEnd(p, lanes) {
var xs = lanes.map(function (l) { return g.laneX[l]; }).filter(function (x) { return x !== undefined; });
if (!xs.length) return null;
if (p === 0 || g.phone) return [tx(p) + g.pw, Math.max.apply(null, xs)];
return [tx(p), Math.min.apply(null, xs)];
}
function arcPath(ctx, i, t, k, frac) {
var L = XR.lines[i], y0 = ly(i), y1 = targetY(t, k), x0, x1, kk = g.aw * 0.55;
if (L.p === 0 || g.phone) { x0 = g.ml; x1 = g.xT14; } else { x0 = g.xM17; x1 = g.xT17 + g.pw; kk = -kk; }
ctx.beginPath();
if (frac === undefined || frac >= 1) { ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + kk, y0, x1 - kk, y1, x1, y1); return; }
var u = 1 - frac, P = [[x0, y0], [x0 + kk, y0], [x1 - kk, y1], [x1, y1]];
var lerp = function (a, b, s) { return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; };
var a1 = lerp(P[0], P[1], u), b1 = lerp(P[1], P[2], u), c1 = lerp(P[2], P[3], u), a2 = lerp(a1, b1, u), b2 = lerp(b1, c1, u), m = lerp(a2, b2, u);
ctx.moveTo(P[3][0], P[3][1]); ctx.bezierCurveTo(c1[0], c1[1], b2[0], b2[1], m[0], m[1]);
}
function roundRect(ctx, x, y, w, h, r) {
ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function drawTile(ctx, q, mode) {
if (g.hideP[q]) return;
var p = XR.panels[q], x = tx(p.p), y = py(q) - g.RP / 2 + 1, w = g.pw, h = g.RP - 2, empty = !p.x.length;
ctx.globalAlpha = mode === 3 ? 0.45 : 1;
if (empty) { ctx.setLineDash([2, 2]); ctx.strokeStyle = col['ink-3']; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.setLineDash([]); }
else {
ctx.fillStyle = mode === 1 ? col.ink : col.panel; roundRect(ctx, x, y, w, h, 1.5); ctx.fill();
if (mode === 2) { ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 1.5); ctx.stroke(); }
}
ctx.fillStyle = mode === 1 ? col.ground : (empty ? col['ink-3'] : col['ink-2']);
ctx.font = '11px Oxygen, "Helvetica Neue", Arial, sans-serif';
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.fillText(tileLabel(q), x + w / 2, y + h / 2 + 0.5);
ctx.globalAlpha = 1;
}
function drawFigRow(ctx, gi, mode) {
var gr = XR.groups[gi], x = tx(gr.p), y = gy(gi);
ctx.globalAlpha = mode === 3 ? 0.45 : 1;
ctx.font = '700 11px Oxygen, "Helvetica Neue", Arial, sans-serif';
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
if (mode === 1) { ctx.fillStyle = col.ink; roundRect(ctx, x, y - g.RP / 2 + 1, g.pw, g.RP - 2, 1.5); ctx.fill(); ctx.fillStyle = col.ground; }
else { ctx.strokeStyle = col.rule; ctx.lineWidth = 1; line(ctx, x - 6, Math.round(y - g.RP / 2) + 0.5, x + g.pw + 6, Math.round(y - g.RP / 2) + 0.5); ctx.fillStyle = col['ink-2']; }
ctx.fillText('Fig. ' + gr.num, x + g.pw / 2, y + 0.5);
ctx.globalAlpha = 1;
}
function drawBase(animating) {
var ctx = cv.getContext('2d'), v = view, act = v && v.active, q, i, l;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
ctx.clearRect(0, 0, g.W, g.H);
g.vis.forEach(function (l2) {
var sp = laneSpan(l2); if (!sp) return;
ctx.strokeStyle = col['ink-3']; ctx.lineWidth = 1;
ctx.globalAlpha = (D.el[XR.lanes[l2].e].k === 't' ? 0.6 : 0.32) * (act ? 0.6 : 1);
var x = Math.round(g.laneX[l2]) + 0.5;
line(ctx, x, sp[0] - 4, x, sp[1] + 4);
});
ctx.globalAlpha = 1;
function ribRow(p, y, ln) {
var e = ribEnd(p, ln); if (!e) return;
y = Math.round(y) + 0.5;
ctx.strokeStyle = col['ink-3']; ctx.lineWidth = 1; ctx.globalAlpha = act ? 0.16 : 0.34;
line(ctx, e[0], y, e[1], y);
ctx.fillStyle = col['ink-2']; ctx.globalAlpha = act ? 0.3 : 0.85;
ln.forEach(function (l2) { var x = g.laneX[l2]; if (x === undefined) return; ctx.beginPath(); ctx.arc(x, y, 1.75, 0, 6.2832); ctx.fill(); });
}
for (q = 0; q < NP; q++) if (XR.panels[q].ln.length) ribRow(XR.panels[q].p, py(q), XR.panels[q].ln);
XR.groups.forEach(function (gr, gi) { if (gr.ln && gr.ln.length && gr.lrow !== null) ribRow(gr.p, gy(gi), gr.ln); });
ctx.globalAlpha = 1;
ctx.lineWidth = 0.75; ctx.strokeStyle = col['ink-3'];
for (i = 0; i < NLN; i++) {
var aa = XR.lines[i].a, lit = v && v.hitArc[i];
for (var j = 0; j < aa.length; j++) {
var key = (aa[j][1] < 2 ? 'p' : 'g') + aa[j][0];
if (lit && lit[key] && !animating) continue;
ctx.globalAlpha = act ? 0.05 : (col.dark ? 0.2 : 0.13);
arcPath(ctx, i, aa[j][0], aa[j][1]); ctx.stroke();
}
}
ctx.globalAlpha = 1;
for (q = 0; q < NP; q++) {
var mode = 0;
if (act) mode = v.hitP[q] && !animating ? 1 : (v.ribs[q].length && !(koOn() && koPanels[q]) ? 2 : 3);
drawTile(ctx, q, mode);
}
XR.groups.forEach(function (gr, gi) {
if (gr.lrow === null || gr.lrow === undefined) return;
var mode2 = 0;
if (act) mode2 = v.hitG[gi] && !animating ? 1 : (v.gribs[gi].length ? 0 : 3);
drawFigRow(ctx, gi, mode2);
});
if (act && !animating) drawLit(ctx, null);
if (koOn()) drawKO(ctx);
}
function drawLit(ctx, k) {
var v = view, q, i;
ctx.strokeStyle = col['wp-lost']; ctx.fillStyle = col['wp-lost'];
Object.keys(v.lit).forEach(function (ls) {
var l = +ls, part = v.lit[l]; if (g.laneX[l] === undefined) return;
var sp = laneSpan(l, part ? function (kind, j) { var xs = kind === 'p' ? XR.panels[j].x : (XR.groups[j].x || []); return xs.some(function (x) { return part[x]; }); } : null);
if (!sp) return;
var y0 = sp[0] - 4, y1 = sp[1] + 4, yf = k ? Math.min(y1, k.front) : y1;
if (yf <= y0) return;
ctx.globalAlpha = 1; ctx.lineWidth = 2.5;
var x = Math.round(g.laneX[l]);
line(ctx, x, y0, x, yf);
if (k && yf < y1) { ctx.lineWidth = 3; line(ctx, x, Math.max(y0, yf - 26), x, yf); }
});
function litRib(p, y, on, fell, kk) {
if (!on.length) return;
var tq = k ? k.ribAt[kk] : 0;
if (k && (tq === undefined || k.t < tq)) return;
var f = k ? Math.min(1, (k.t - tq) / RIB_T) : 1, e = ribEnd(p, on); if (!e) return;
y = Math.round(y) + 0.5;
ctx.strokeStyle = ctx.fillStyle = fell ? col.ink : col['ink-3']; ctx.lineWidth = fell ? 1.25 : 1;
line(ctx, e[1], y, e[1] + (e[0] - e[1]) * f, y);
on.forEach(function (l) { var x = g.laneX[l]; if (x === undefined) return; ctx.beginPath(); ctx.arc(x, y, fell ? 2.75 : 2, 0, 6.2832); ctx.fill(); });
}
for (q = 0; q < NP; q++) litRib(XR.panels[q].p, py(q), v.ribs[q], v.hitP[q], 'p' + q);
XR.groups.forEach(function (gr, gi) { if (gr.lrow !== null && gr.lrow !== undefined) litRib(gr.p, gy(gi), v.gribs[gi], v.hitG[gi], 'g' + gi); });
if (k) {
for (q = 0; q < NP; q++) if (v.hitP[q] && k.tileAt['p' + q] !== undefined && k.t >= k.tileAt['p' + q]) drawTile(ctx, q, 1);
XR.groups.forEach(function (gr, gi) { if (v.hitG[gi] && k.tileAt['g' + gi] !== undefined && k.t >= k.tileAt['g' + gi]) drawFigRow(ctx, gi, 1); });
}
ctx.strokeStyle = col.ink; ctx.lineWidth = 1.1;
for (i = 0; i < NLN; i++) {
var lit = v.hitArc[i]; if (!lit) continue;
XR.lines[i].a.forEach(function (a) {
var key = (a[1] < 2 ? 'p' : 'g') + a[0];
if (!lit[key]) return;
var f2 = 1;
if (k) { var t0 = k.tileAt[key]; if (t0 === undefined || k.t < t0) return; f2 = Math.min(1, (k.t - t0) / ARC_T); if (f2 <= 0) return; }
ctx.globalAlpha = 0.8; arcPath(ctx, i, a[0], a[1], f2); ctx.stroke();
});
}
ctx.globalAlpha = 1;
}
function koOn() { return !!(view && view.active && (view.w === 'hairpin' || view.w === 'both')); }
function syncKey() { var k = document.querySelector('#wp-xr-key .xk-ko-item'); if (k) k.hidden = !koOn(); }


function drawKO(ctx) {
ctx.strokeStyle = col['wp-b']; ctx.fillStyle = col['wp-b'];
for (var q = 0; q < NP; q++) {
if (!koPanels[q] || g.hideP[q]) continue;
var p = XR.panels[q], x = tx(p.p), y = py(q);
ctx.lineWidth = 2; roundRect(ctx, x + 1, y - g.RP / 2 + 2, g.pw - 2, g.RP - 4, 1.5); ctx.stroke();
var on = p.ln.filter(function (l) { return sharedLane[l]; }), e = ribEnd(p.p, on); if (!e) continue;
var yy = Math.round(y) + 0.5;
ctx.lineWidth = 1.25; line(ctx, e[0], yy, e[1], yy);
on.forEach(function (l) { var xx = g.laneX[l]; if (xx === undefined) return; ctx.beginPath(); ctx.arc(xx, yy, 2.5, 0, 6.2832); ctx.fill(); });
}
}
function outline(ctx, k, i) {
var p = k === 'g' ? XR.groups[i].p : XR.panels[i].p, x = tx(p), y = (k === 'g' ? gy(i) : py(i)) - g.RP / 2 + 1.5;
ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = col.ink; roundRect(ctx, x - 0.25, y - 0.25, g.pw + 0.5, g.RP - 2.5, 1.5); ctx.stroke(); ctx.restore();
}
var lop = null;
function linesOf(k, i) {
if (!lop) { lop = {}; XR.lines.forEach(function (L, li) { L.a.forEach(function (a) { var key = (a[1] < 2 ? 'p' : 'g') + a[0]; (lop[key] = lop[key] || []).push([li, a[0], a[1]]); }); }); }
return lop[k + i] || [];
}
function drawOverlay(k) {
var ctx = ov.getContext('2d');
ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, g.W, g.H);
if (k) drawLit(ctx, k);
var h = hot || sel;
if (!h) return;
ctx.strokeStyle = col.ink; ctx.fillStyle = col.ink; ctx.globalAlpha = 0.9;
if (h.k === 'l') {
var sp = laneSpan(h.i); if (!sp || g.laneX[h.i] === undefined) return;
ctx.lineWidth = 1.5; var x = Math.round(g.laneX[h.i]); line(ctx, x, sp[0] - 4, x, sp[1] + 4);
lanePanels[h.i].forEach(function (q) { var e = ribEnd(XR.panels[q].p, [h.i]); if (!e) return; var y = Math.round(py(q)) + 0.5; ctx.lineWidth = 1; line(ctx, e[0], y, e[1], y); outline(ctx, 'p', q); });
} else if (h.k === 'c') {
ctx.lineWidth = 1.25;
XR.lines[h.i].a.forEach(function (a) { arcPath(ctx, h.i, a[0], a[1]); ctx.stroke(); outline(ctx, a[1] < 2 ? 'p' : 'g', a[0]); });
} else {
ctx.lineWidth = 1.25;
linesOf(h.k, h.i).forEach(function (r) { arcPath(ctx, r[0], r[1], r[2]); ctx.stroke(); });
outline(ctx, h.k, h.i);
}
ctx.globalAlpha = 1;
}

var CLSW = { a: 'has no support left', d: "loses a derivation and keeps another", c: 'keeps support with changed assumptions', u: 'holds', n: "has no derivation" };
function lineName(i) {
var L = XR.lines[i], v = view;
return D.claims[L.c[0]].w + ', ' + (L.p ? '2017' : '2014') + ' paper; ' + (L.c.length > 1 ? L.c.length + ' conclusions worded this way: ' : '')
+ L.c.map(function (c) { return CLSW[v ? v.cls[c] : (hasRoute[c] ? 'u' : 'n')]; }).join(', ') + '.'
+ (L.c.some(function (c) { return D.claims[c].tp; }) ? " Formalization problem in the record, found outside the science-check sample." : '');
}
function paintLines(arrived) {
var v = view;
root.classList.toggle('on', !!(v && v.active));
for (var c = 0; c < discEls.length; c++) {
if (arrived && !arrived[c]) continue;
discEls[c].setAttribute('data-cls', v.cls[c]);
}
for (var i = 0; i < NLN; i++) {
if (arrived && !XR.lines[i].c.some(function (c2) { return arrived[c2]; })) continue;
if (v.active && v.lineLit[i]) lineEls[i].setAttribute('data-lit', '1'); else lineEls[i].removeAttribute('data-lit');
if (XR.lines[i].c.some(function (c3) { return v.cls[c3] === 'a'; })) lineEls[i].setAttribute('data-lost', '1'); else lineEls[i].removeAttribute('data-lost');
lineEls[i].setAttribute('aria-label', lineName(i));
}
}

function bringIntoView(v) {
var ys = [], q;
for (q = 0; q < NP; q++) if (v.hitP[q]) ys.push(py(q));
XR.groups.forEach(function (gr, gi) { if (v.hitG[gi]) ys.push(gy(gi)); });
if (!ys.length) for (q = 0; q < NP; q++) if (v.ribs[q].length) ys.push(py(q));
if (!ys.length) return 0;
var br = body.getBoundingClientRect(), top = head.getBoundingClientRect().bottom;
if (ys.some(function (y) { var s = br.top + y; return s > top + 10 && s < W.innerHeight - 30; })) return 0;
var first = Math.min.apply(null, ys), target = W.scrollY + br.top + first - (top + (W.innerHeight - top) * 0.25);
W.scrollTo({ top: Math.max(0, target), behavior: WP.reduced() ? 'auto' : 'smooth' });
return WP.reduced() ? 0 : 520;
}
function play(v, old, scroll) {
if (anim) { cancelAnimationFrame(anim.raf); clearTimeout(anim.timer); anim = null; }
view = v;
if (!v.active) { settle(); return; }
var lo = Infinity, hi = -Infinity, already = {};
Object.keys(v.lit).forEach(function (ls) {
var sp = laneSpan(+ls); if (sp) { lo = Math.min(lo, sp[0]); hi = Math.max(hi, sp[1]); }
if (old && old.active && (ls in old.lit)) already[ls] = 1;
});
if (lo > hi) { lo = g.top; hi = g.H - 12; }
var span = Math.max(1, hi - lo), ribAt = {}, tileAt = {}, claimAt = new Float64Array(D.claims.length).fill(-1), dur = 0;
function plan(key, y, ribs, hit, oldHit) {
var tq = LANE_T * (y - lo) / span, fresh = ribs.some(function (l) { return !already[l]; });
if (ribs.length) ribAt[key] = fresh ? tq : 0;
if (hit) tileAt[key] = oldHit ? 0 : (ribs.length && fresh ? tq + RIB_T : (ribs.length ? 0 : tq));
}
for (var q = 0; q < NP; q++) plan('p' + q, py(q), v.ribs[q], v.hitP[q], old && old.active && old.hitP[q]);
XR.groups.forEach(function (gr, gi) { if (gr.lrow !== null && gr.lrow !== undefined) plan('g' + gi, gy(gi), v.gribs[gi], v.hitG[gi], old && old.active && old.hitG[gi]); });
for (var c = 0; c < D.claims.length; c++) {
var was = old ? old.cls[c] : null;
if (was === v.cls[c]) { claimAt[c] = 0; continue; }
var best = Infinity, lit = v.hitArc[lineOf[c]];
if (lit) for (var key in lit) if (tileAt[key] !== undefined) best = Math.min(best, tileAt[key] + ARC_T);
claimAt[c] = best === Infinity ? LANE_T + RIB_T + ARC_T : best;
dur = Math.max(dur, claimAt[c]);
}
dur = Math.max(dur, LANE_T + RIB_T + ARC_T);
root.classList.add('on');
drawBase(true);
var arrived = new Uint8Array(D.claims.length), t0 = null, delay = scroll ? bringIntoView(v) : 0;
lastFrames = [];
function step(ts) {
if (t0 === null) t0 = ts;
var t = ts - t0, front = lo - 4 + (span + 8) * Math.min(1, t / LANE_T), any = false;
for (var c2 = 0; c2 < D.claims.length; c2++) if (!arrived[c2] && claimAt[c2] >= 0 && t >= claimAt[c2]) { arrived[c2] = 1; any = true; }
if (any) paintLines(arrived);
drawOverlay({ t: t, front: front, ribAt: ribAt, tileAt: tileAt });
lastFrames.push(ts);
if (t < dur) anim.raf = requestAnimationFrame(step); else { anim = null; settle(); }
}
anim = { raf: 0, timer: 0 };
if (delay) anim.timer = setTimeout(function () { if (anim) anim.raf = requestAnimationFrame(step); }, delay);
else anim.raf = requestAnimationFrame(step);
}
function settle() { if (!g.W) return; drawBase(false); paintLines(null); drawOverlay(null); syncKey(); }

function showTip(h, px, py0) {
if (!h) { tip.hidden = true; return; }
var html = '', v = view;
if (h.k === 'l') {
var e = XR.lanes[h.i].e, el = D.el[e], r = S.tally(D, S.evaluate(D, 'library', [e], null));
html = '<b>' + esc(WP.elName(e)) + '</b>' + (el.k === 'k' ? '<code>' + esc(el.n) + '</code>' : '') + '<span class="q">' + (el.k === 't' ? 'Cell line, Cellosaurus ' + esc(el.acc) + '. ' : '')
+ 'On ' + WP.nv(lanePanels[h.i].length + laneGroups[h.i].length, 'row', 'rows') + '. Withdrawn alone, ' + WP.nv(r.a, 'conclusion loses', 'conclusions lose') + ' all support and ' + WP.nv(r.d, 'loses', 'lose') + " a derivation.</span>";
} else if (h.k === 'c') {
var L = XR.lines[h.i];
html = '<b>' + esc(D.claims[L.c[0]].w) + '</b>' + L.c.map(function (c) { return '<code>' + esc(S.typed(D, c)) + '</code>'; }).slice(0, 3).join('')
+ '<span class="q">' + (L.c.length > 1 ? L.c.length + ' conclusions worded this way: ' : '') + L.c.map(function (c) { return CLSW[v.cls[c]]; }).join(', ') + '.'
+ (L.c.some(function (c) { return D.claims[c].tp; }) ? " Formalization problem in the record, found outside the science-check sample." : '') + '</span>';
} else {
var xs, title;
if (h.k === 'g') { var gr = XR.groups[h.i]; title = gr.lab + ', cited whole'; xs = gr.x || []; if (gr.t6) title += '. ' + gr.t6; }
else { var p = XR.panels[h.i], g2 = XR.groups[p.g]; title = p.k === 't' ? 'Experiment on no figure panel' : g2.lab + (p.l ? ', panel ' + p.l : ''); xs = p.x; }
html = '<b>' + esc(title) + '</b><span class="q">' + (xs.length ? WP.nv(xs.length, 'experiment', 'experiments') + ': ' + xs.map(function (x) { return esc(D.x[x].lab); }).join('; ') : "No formalized experiment sits on this panel") + '.</span>';
}
tip.innerHTML = html; tip.hidden = false;
var bw = body.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
if (px === undefined) { var a = anchorOf(h); px = a[0]; py0 = a[1]; }
var x = Math.min(Math.max(4, px + 14), bw - tw - 4);
if (px + 14 + tw > bw - 4) x = Math.max(4, px - tw - 14);
tip.style.left = x + 'px'; tip.style.top = Math.min(Math.max(4, py0 + 14), g.H - th - 4) + 'px';
}
function anchorOf(h) {
if (h.k === 'l') { var sp = laneSpan(h.i) || [g.top, g.top]; return [g.laneX[h.i] || g.xL, sp[0]]; }
if (h.k === 'c') return [XR.lines[h.i].p && !g.phone ? g.xM17 : Math.max(0, g.ml - 300), ly(h.i)];
if (h.k === 'g') return [tx(XR.groups[h.i].p) + g.pw, gy(h.i)];
return [tx(XR.panels[h.i].p) + g.pw, py(h.i)];
}
function setHot(h, px, py0) {
var same = (h && hot && h.k === hot.k && h.i === hot.i) || (!h && !hot);
hot = h;
if (!same) {
lineEls.forEach(function (e) { e.removeAttribute('data-hot'); });
laneBtns.forEach(function (b) { b.removeAttribute('data-hot'); });
if (h && h.k === 'c') lineEls[h.i].setAttribute('data-hot', '1');
if (h && h.k === 'l') laneBtns[h.i].setAttribute('data-hot', '1');
if (h && (h.k === 'p' || h.k === 'g')) linesOf(h.k, h.i).forEach(function (r) { lineEls[r[0]].setAttribute('data-hot', '1'); });
root.classList.toggle('hov', !!h && h.k !== 'l' && !(view && view.active));
if (!anim) drawOverlay(null);
}
if (h) showTip(h, px, py0); else if (sel) showTip(sel); else tip.hidden = true;
}
function hitTest(x, y) {
if (x >= g.xL - 2 && x <= g.xL + g.lw + 2) {
var i = Math.max(0, Math.min(g.vis.length - 1, Math.floor((x - g.xL) / g.LP))), l = g.vis[i], sp = laneSpan(l);
return sp && y >= sp[0] - 10 && y <= sp[1] + 10 ? { k: 'l', i: l } : null;
}
var p = -1;
if (x >= g.xT14 - 3 && x <= g.xT14 + g.pw + 3) p = g.phone ? (y >= g.off[1] - g.RP ? 1 : 0) : 0;
else if (!g.phone && x >= g.xT17 - 3 && x <= g.xT17 + g.pw + 3) p = 1;
if (p < 0) return null;
var best = null, bd = g.RP / 2 + 1;
XR.panels.forEach(function (pn, q) { if (pn.p !== p || g.hideP[q]) return; var d = Math.abs(py(q) - y); if (d < bd) { bd = d; best = { k: 'p', i: q }; } });
XR.groups.forEach(function (gr, gi) { if (gr.p !== p || gr.lrow === null || gr.lrow === undefined) return; var d = Math.abs(gy(gi) - y); if (d < bd) { bd = d; best = { k: 'g', i: gi }; } });
return best;
}
function bodyXY(ev) { var r = body.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
function bind() {
cv.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'touch') return; var p = bodyXY(ev), h = hitTest(p[0], p[1]); cv.style.cursor = h ? 'pointer' : 'default'; setHot(h, p[0], p[1]); });
cv.addEventListener('pointerleave', function () { setHot(null); });
cv.addEventListener('click', function (ev) {
var p = bodyXY(ev), h = hitTest(p[0], p[1]);
if (!h) { sel = null; setHot(null); return; }
if (h.k === 'l') { WP.toggle(XR.lanes[h.i].e, 'xray'); return; }
sel = sel && sel.k === h.k && sel.i === h.i ? null : h;
setHot(h, p[0], p[1]);
});
[m14, m17].forEach(function (m) {
m.addEventListener('pointerover', function (ev) { if (ev.pointerType !== 'mouse') return; var e = ev.target.closest('.wp-xr-l'); if (!e) return; var p = bodyXY(ev); setHot({ k: 'c', i: +e.getAttribute('data-i') }, p[0], p[1]); });
m.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') setHot(null); });

m.addEventListener('click', function (ev) {
var e = ev.target.closest('.wp-xr-l'); if (!e) return;
var h = { k: 'c', i: +e.getAttribute('data-i') };
sel = sel && sel.k === 'c' && sel.i === h.i ? null : h;
setHot(sel);
});
m.addEventListener('focusin', function (ev) { var e = ev.target.closest('.wp-xr-l'); if (e) setHot({ k: 'c', i: +e.getAttribute('data-i') }); });
m.addEventListener('focusout', function () { if (!sel) setHot(null); });
m.addEventListener('keydown', function (ev) {
var i = lineEls.indexOf(document.activeElement); if (i < 0) return;
var j = ev.key === 'ArrowDown' ? i + 1 : ev.key === 'ArrowUp' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? lineEls.length - 1 : null;
if (ev.key === 'Escape') { sel = null; setHot(null); return; }
if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); sel = { k: 'c', i: i }; setHot(sel); return; }
if (j === null) return;
ev.preventDefault();
j = Math.max(0, Math.min(lineEls.length - 1, j));
lineEls[i].tabIndex = -1; lineEls[j].tabIndex = 0; lineEls[j].focus();
});
});
document.addEventListener('click', function (ev) { if (sel && sel.k === 'c' && !ev.target.closest('.wp-xr-l') && !ev.target.closest('#wp-xr-tip')) { sel = null; setHot(null); } });
laneHost.addEventListener('click', function (ev) { var b = ev.target.closest('.wp-xr-lane'); if (b) WP.toggle(XR.lanes[+b.getAttribute('data-l')].e, 'xray'); });
laneHost.addEventListener('pointerover', function (ev) { var b = ev.target.closest('.wp-xr-lane'); if (b) setHot({ k: 'l', i: +b.getAttribute('data-l') }); });
laneHost.addEventListener('pointerleave', function () { setHot(null); });
laneHost.addEventListener('focusin', function (ev) { var b = ev.target.closest('.wp-xr-lane'); if (b) setHot({ k: 'l', i: +b.getAttribute('data-l') }); });
laneHost.addEventListener('focusout', function () { setHot(null); });
rowsHost.addEventListener('focusin', function (ev) { var b = ev.target.closest('.wp-xr-row'); if (b) setHot({ k: b.getAttribute('data-k'), i: +b.getAttribute('data-i') }); });
rowsHost.addEventListener('focusout', function () { setHot(null); });
rowsHost.addEventListener('click', function (ev) { var b = ev.target.closest('.wp-xr-row'); if (!b) return; var h = { k: b.getAttribute('data-k'), i: +b.getAttribute('data-i') }; sel = h; setHot(h); });
rowsHost.addEventListener('keydown', function (ev) {
var vis = rowBtns.filter(function (b) { return !b.hidden; }), i = vis.indexOf(document.activeElement); if (i < 0) return;
var j = ev.key === 'ArrowDown' ? i + 1 : ev.key === 'ArrowUp' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? vis.length - 1 : null;
if (ev.key === 'Escape') { sel = null; setHot(null); return; }
if (j === null) return;
ev.preventDefault();
j = Math.max(0, Math.min(vis.length - 1, j));
vis[i].tabIndex = -1; vis[j].tabIndex = 0; vis[j].focus({ preventScroll: false });
});
var rz = null;
W.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { layout(); if (visible) settle(); }, 140); });
var re = function () { readColors(); if (visible) settle(); };
if (W.matchMedia) W.matchMedia('(prefers-color-scheme: never-dark)').addEventListener('change', re);
new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
WP.register({
id: 'xray', el: root, animates: true,
init: function (res) { buildDom(); readColors(); layout(); view = compute(res); paintLines(null); bind(); settle(); },
update: function (res, info) {
var old = view, v = compute(res);
if (info.animate && visible) play(v, old, info.origin === 'xray');
else { if (anim) { cancelAnimationFrame(anim.raf); clearTimeout(anim.timer); anim = null; } view = v; paintLines(null); if (visible) settle(); }
laneBtns.forEach(function (b, l) { b.setAttribute('aria-pressed', String(WP.eff().indexOf(XR.lanes[l].e) >= 0)); });
if (hot || sel) showTip(hot || sel);
},
render: function () { settle(); },
onVisible: function (v) { visible = v; if (v) settle(); },
busy: function () { return !!anim; },
painted: function () { return discEls.map(function (d) { return d.getAttribute('data-cls'); }).join(''); },
paintedPanels: function () { return { hitP: Array.from(view.hitP).join(''), hitG: Array.from(view.hitG).join('') }; },
frames: function () { return lastFrames.slice(); },
geometry: function () { return { W: g.W, H: g.H, phone: g.phone, lines: NLN, arcs: XR.lines.reduce(function (s, L) { return s + L.a.length; }, 0) }; }
});
})();
