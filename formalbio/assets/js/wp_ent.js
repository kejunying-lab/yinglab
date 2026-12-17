(function () {
'use strict';
var W = window, FB = W.FB || {}, WP = FB.WP, E = W.FORMALBIO && W.FORMALBIO.wpe, d3 = W.d3;
if (!WP || !E || !d3) return;
var D = WP.D, S = WP.S, NS = 'http://www.w3.org/2000/svg';
var $ = function (id) { return document.getElementById(id); };
var host = $('wp-en'), svg = $('wp-en-svg'), tip = $('wp-en-tip');
if (!host || !svg) return;
function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
var spokes = []; 
D.claims.forEach(function (c, ci) { c.a.forEach(function (a) { spokes.push([ci, D.ents[a[1]].g]); }); });
var claimsOfGroup = D.egs.map(function () { return []; });
spokes.forEach(function (s) { if (claimsOfGroup[s[1]].indexOf(s[0]) < 0) claimsOfGroup[s[1]].push(s[0]); });
var sortOf = [];
D.ents.forEach(function (e) { sortOf[e.g] = e.so; });
var famOf = D.claims.map(function (c) { return D.rels[c.r].f; });
var FAMW = { association: 'association', defined_composites: 'defined composites', explanatory: 'explanatory', intervention: 'intervention',
measurement: 'measurement', negative: 'negative', model: 'model', population_causal: 'population causal', relations_among_causes: 'relations among causes' };
function gAngle(gi) { return E.g[gi][0] / 1000; } 
function circMean(degs) {
var x = 0, y = 0;
degs.forEach(function (a) { x += Math.sin(a * Math.PI / 180); y += Math.cos(a * Math.PI / 180); });
return Math.atan2(x, y) * 180 / Math.PI;
}
 
var famList = [], hubAng = [], hubRow = [], famArc = {};
(function () {
var byFam = {};
D.claims.forEach(function (c, ci) { (byFam[famOf[ci]] = byFam[famOf[ci]] || []).push(ci); });
var claimAng = D.claims.map(function (c) { return circMean(c.a.map(function (a) { return gAngle(D.ents[a[1]].g); })); });
famList = Object.keys(byFam).map(function (f) {
return { f: f, cs: byFam[f].slice().sort(function (a, b) { return claimAng[a] - claimAng[b] || a - b; }), mean: circMean(byFam[f].map(function (c) { return claimAng[c]; })) };
}).sort(function (a, b) { return a.mean - b.mean || (a.f < b.f ? -1 : 1); });
var gap = 7, total = 360 - gap * famList.length, n = D.claims.length, a0 = famList.length ? famList[0].mean - (famList[0].cs.length / n) * total / 2 : 0;
famList.forEach(function (F) {
var span = F.cs.length / n * total, per = Math.ceil(F.cs.length / 2);
F.a0 = a0; F.a1 = a0 + span; famArc[F.f] = F;
F.cs.forEach(function (c, j) {
var col = Math.floor(j / 2), row = j % 2, step = span / Math.max(1, per);
hubAng[c] = a0 + step * (col + 0.5) + (row ? step * 0.25 : -step * 0.25) * (per > 1 ? 1 : 0);
hubRow[c] = row;
});
a0 += span + gap;
});
})();
var L = null, hubEls = [], spokeEls = [], groupEls = [], res = null, flabCount = 0;
function layout() {
var w = Math.max(300, Math.round(host.getBoundingClientRect().width)), ph = w < 600;
var size = Math.min(w, Math.max(ph ? 340 : 520, (W.innerHeight || 800) - 120));
var margin = ph ? 22 : 132, top = ph ? 58 : margin, bottom = ph ? 46 : margin, R = Math.max(110, Math.min(w / 2 - margin, size / 2 - margin));
var h = Math.round(2 * R + top + bottom), cx = w / 2, cy = R + top;
L = { w: w, h: h, R: R, cx: cx, cy: cy, ph: ph, maxLab: ph ? 0 : Math.floor((margin - 18) / 5.9) };
svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('width', w); svg.setAttribute('height', h);
build();
}
function polar(aDeg, r) { var a = aDeg * Math.PI / 180; return [L.cx + r * Math.sin(a), L.cy - r * Math.cos(a)]; }
function hubXY(c) { return polar(hubAng[c], L.R * (hubRow[c] ? 0.46 : 0.54)); }
var bundle = null;
function build() {
while (svg.firstChild) svg.removeChild(svg.firstChild);
hubEls = []; spokeEls = []; groupEls = [];
var R = L.R, gBlk = el('g', {}, svg), gSp = el('g', { 'class': 'en-sps' }, svg), gFam = el('g', {}, svg), gHub = el('g', {}, svg), gG = el('g', {}, svg), gLab = el('g', {}, svg);
bundle = d3.line().curve(d3.curveBundle.beta(0.82));

E.blocks.forEach(function (b) {
var a0 = b[1] / 1000, a1 = b[2] / 1000, r0 = R - 7;
var e0 = a0 - 0.6 * Math.sign(a1 - a0 || 1), e1 = a1 + 0.6 * Math.sign(a1 - a0 || 1);
var p0 = polar(e0, r0), p1 = polar(e1, r0), large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 >= a0 ? 1 : 0;
var t0 = polar(e0, r0 + 4), t1 = polar(e1, r0 + 4);
el('path', { 'class': 'en-blk', d: 'M' + t0[0].toFixed(1) + ' ' + t0[1].toFixed(1) + 'L' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1)
+ 'A' + r0 + ' ' + r0 + ' 0 ' + large + ' ' + sweep + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + t1[0].toFixed(1) + ' ' + t1[1].toFixed(1) }, gBlk);
if (!L.ph && b[3] !== 'top' && Math.abs(a1 - a0) >= 9 && Math.abs((a0 + a1) / 2) > 30) {
var am = (a0 + a1) / 2, pm = polar(am, R - 16), t = el('text', { 'class': 'en-blab', x: pm[0].toFixed(1), y: pm[1].toFixed(1), 'dominant-baseline': 'middle',
'text-anchor': Math.abs(Math.sin(am * Math.PI / 180)) < 0.3 ? 'middle' : (am > 0 ? 'end' : 'start') }, gBlk);
t.textContent = b[0];
}
});

spokes.forEach(function (s) {
var c = s[0], g = s[1], F = famArc[famOf[c]], fm = (F.a0 + F.a1) / 2, ga = gAngle(g);
var pts = [hubXY(c), polar(fm, R * 0.7), polar(ga, R * 0.86), polar(ga, R)];
spokeEls.push(el('path', { 'class': 'en-sp', 'data-c': c, 'data-cls': 'u', d: bundle(pts) }, gSp));
});

var famBoxes = [], hubPts = D.claims.map(function (c, ci) { return hubXY(ci); });

[['2014 record only', -90, 'pa'], ['2017 record only', 90, 'pb'], ['both records', 0, 'sh']].forEach(function (sd) {

var p = sd[1] === 0 ? polar(0, L.R - 30) : [L.cx + sd[1] / 90 * (L.R + 100), L.cy], anchor = sd[1] < 0 ? 'end' : sd[1] > 0 ? 'start' : 'middle';
var roomOut = L.cx - L.R - 100 - 118 >= 0;
if (sd[1] !== 0 && (L.ph || !roomOut)) { p = [sd[1] < 0 ? 4 : L.w - 4, L.ph ? L.cy + L.R + 30 : L.h - 10]; anchor = sd[1] < 0 ? 'start' : 'end'; }
if (L.ph && sd[1] === 0) return;
var t = el('text', { 'class': 'en-side ' + sd[2], x: p[0].toFixed(1), y: p[1].toFixed(1), 'dominant-baseline': 'middle', 'text-anchor': anchor }, gLab);
t.textContent = sd[0];
var wd2 = sd[0].length * 7.2, x0 = anchor === 'start' ? p[0] : anchor === 'end' ? p[0] - wd2 : p[0] - wd2 / 2;
famBoxes.push([x0 - 4, p[1] - 9, x0 + wd2 + 4, p[1] + 9]);
});



var rb = R * 0.41;
flabCount = 0;
famList.forEach(function (F) {
var b0 = polar(F.a0 + 0.4, rb), b1 = polar(F.a1 - 0.4, rb), big = (F.a1 - F.a0) > 180 ? 1 : 0;
el('path', { 'class': 'en-fam', d: 'M' + b0[0].toFixed(1) + ' ' + b0[1].toFixed(1) + 'A' + rb.toFixed(1) + ' ' + rb.toFixed(1) + ' 0 ' + big + ' 1 ' + b1[0].toFixed(1) + ' ' + b1[1].toFixed(1) }, gFam);
if (L.ph && F.cs.length < 20) return;
var am = (F.a0 + F.a1) / 2, word = FAMW[F.f] || F.f.replace(/_/g, ' '), label = word + ' ' + F.cs.length, wd = label.length * 6.6 + 6;
function anchorAt(a) { var sn = Math.sin(a * Math.PI / 180); return sn > 0.3 ? 'end' : sn < -0.3 ? 'start' : 'middle'; }
function boxAt(p, anc) { var x0 = anc === 'end' ? p[0] - wd : anc === 'start' ? p[0] : p[0] - wd / 2; return [x0, p[1] - 8, x0 + wd, p[1] + 8]; }
function free(box) {
return box[0] > 2 && box[2] < L.w - 2 && famBoxes.every(function (o) { return box[0] > o[2] || box[2] < o[0] || box[1] > o[3] || box[3] < o[1]; })
&& hubPts.every(function (h) { return h[0] < box[0] - 4 || h[0] > box[2] + 4 || h[1] < box[1] - 4 || h[1] > box[3] + 4; });
}
var placed = null, anc = anchorAt(am);
for (var rr = rb - 10; rr > R * 0.06 && !placed; rr -= 6) { var p = polar(am, rr), bx = boxAt(p, anc); if (free(bx)) placed = [p, bx, anc, false]; }
for (var da = 6; da <= 30 && !placed; da += 6) {
[am + da, am - da].forEach(function (aa) {
for (var r2 = rb - 10; r2 > R * 0.06 && !placed; r2 -= 8) { var a2 = anchorAt(aa), q = polar(aa, r2), bx2 = boxAt(q, a2); if (free(bx2)) placed = [q, bx2, a2, true]; }
});
}
if (!placed) {

var mid = polar(am, rb), bestD = Infinity;
for (var gx = L.cx - rb; gx <= L.cx + rb; gx += 12) for (var gy = L.cy - rb; gy <= L.cy + rb; gy += 10) {
var bx3 = boxAt([gx, gy], 'middle'), d = Math.hypot(gx - mid[0], gy - mid[1]);
if (d < bestD && free(bx3)) { bestD = d; placed = [[gx, gy], bx3, 'middle', true]; }
}
}
if (!placed) placed = [polar(am, rb - 12), boxAt(polar(am, rb - 12), anc), anc, false];
famBoxes.push(placed[1]);
var bm = polar(am, rb);
if (placed[3]) {
var lx = placed[2] === 'end' ? placed[1][2] : placed[2] === 'start' ? placed[1][0] : placed[0][0];
el('line', { 'class': 'en-lead', x1: bm[0].toFixed(1), y1: bm[1].toFixed(1), x2: lx.toFixed(1), y2: placed[0][1].toFixed(1) }, gFam);
}
var t = el('text', { 'class': 'en-flab', x: placed[0][0].toFixed(1), y: placed[0][1].toFixed(1), 'text-anchor': placed[2], 'dominant-baseline': 'middle' }, gFam);
t.textContent = label;
flabCount++;
});

var hr = L.ph ? 2.4 : 3;
D.claims.forEach(function (c, ci) {
var p = hubXY(ci), g = el('g', { 'class': 'en-hub', 'data-c': ci, 'data-cls': 'u', transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }, gHub);
el('circle', { r: hr }, g);
el('path', { d: 'M0 ' + (-hr) + 'A' + hr + ' ' + hr + ' 0 0 0 0 ' + hr + 'Z' }, g);
hubEls.push(g);
});


var minA = 13 / L.R * 180 / Math.PI, taken = [], labelled = {};
E.g.map(function (gv, gi) { return gi; })
.filter(function (gi) { return L.ph ? D.egs[gi].sh : (E.g[gi][1] >= E.label_min || D.egs[gi].sh); })
.sort(function (a, b) { return (D.egs[b].sh - D.egs[a].sh) || E.g[b][1] - E.g[a][1] || a - b; })
.forEach(function (gi) { var a = gAngle(gi); if (taken.every(function (t) { return Math.abs(t - a) >= minA; })) { taken.push(a); labelled[gi] = 1; } });
var phoneLabs = [];
E.g.forEach(function (gv, gi) {
var a = gAngle(gi), p = polar(a, R), shared = D.egs[gi].sh, pap = D.egs[gi].p;
var r = Math.min(7, 1.8 + Math.sqrt(gv[1]) * 0.75);
var g = el('g', { 'class': 'en-g' + (shared ? ' sh' : pap[0] ? ' pb' : ' pa'), 'data-g': gi, transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }, gG);
el('circle', { r: r.toFixed(1) }, g);
groupEls.push(g);
if (!labelled[gi]) return;
if (L.ph) { phoneLabs.push({ gi: gi, a: a, x: p[0], y: p[1] - r }); return; }

if (D.egs[gi].h.length > L.maxLab || /…$/.test(D.egs[gi].h)) return;
var q = polar(a, R + r + 6), right = a >= 0 && a < 180, rot = right ? a - 90 : a + 90;
var t = el('text', { 'class': 'en-glab' + (shared ? ' sh' : ''), x: q[0].toFixed(1), y: q[1].toFixed(1), 'dominant-baseline': 'middle', 'text-anchor': right ? 'start' : 'end',
transform: 'rotate(' + rot.toFixed(2) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')' }, gLab);
t.textContent = D.egs[gi].h;
});



var placedL = [], leaders = [];
phoneLabs.sort(function (a, b) { return a.a - b.a; }).forEach(function (o) {
var txt = WP.cut(D.egs[o.gi].h, 24), wd = txt.length * 6.4;
var anc = Math.abs(o.x - L.cx) < 12 ? 'middle' : o.x < L.cx ? 'end' : 'start';
var x0 = anc === 'end' ? o.x - 3 - wd : anc === 'start' ? o.x + 3 : o.x - wd / 2;
if (x0 < 4) { x0 = 4; anc = 'start'; }
if (x0 + wd > L.w - 4) { x0 = L.w - 4 - wd; anc = 'end'; }
for (var row = 0; row < 8; row++) {
var ty = L.cy - R - 14 - row * 15, box = [x0 - 2, ty - 11, x0 + wd + 2, ty + 4];
var clash = placedL.some(function (b) { return box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]; })
|| placedL.some(function (b) { return o.x > b[0] && o.x < b[2] && b[1] > ty; })
|| leaders.some(function (l) { return l[0] > box[0] && l[0] < box[2] && l[2] < box[3] && l[1] > box[1]; });
if (clash) continue;
placedL.push(box); leaders.push([o.x, o.y - 2, ty + 4]);
el('line', { 'class': 'en-lead', x1: o.x.toFixed(1), y1: (o.y - 2).toFixed(1), x2: o.x.toFixed(1), y2: (ty + 4).toFixed(1) }, gLab);
var tx = anc === 'end' ? x0 + wd : anc === 'start' ? x0 : x0 + wd / 2;
var t1 = el('text', { 'class': 'en-glab sh', x: tx.toFixed(1), y: ty.toFixed(1), 'text-anchor': anc }, gLab);
t1.textContent = txt;
break;
}
});
}
function paint(r) {
res = r;
hubEls.forEach(function (g, ci) { g.setAttribute('data-cls', r.cls[ci]); });
spokeEls.forEach(function (p, j) { p.setAttribute('data-cls', r.cls[spokes[j][0]]); });
host.classList.toggle('on', WP.eff().length > 0 || !!WP.whatif());
}

var CLSW = { a: 'has no support left', d: "lost a derivation and keeps another", c: 'keeps support with changed assumptions', u: 'holds', n: "has no derivation under the current rules" };
function tipText(kind, i) {
if (kind === 'c') {
var c = D.claims[i];
return '<b>' + WP.esc(c.w) + '</b><code>' + WP.esc(S.typed(D, i)) + '</code><span class="q">' + (c.p ? '2017' : '2014') + ' paper, relation ' + WP.esc(FB.Words.relationText(D.rels[c.r].id))
+ ' (' + WP.esc(D.rels[c.r].f.replace(/_/g, ' ')) + '); ' + CLSW[res.cls[i]] + '.' + (c.tp ? " Formalization problem in the record, found outside the science-check sample." : '') + '</span>';
}
var eg = D.egs[i], cs = claimsOfGroup[i], hold = cs.filter(function (c2) { var k = res.cls[c2]; return k === 'u' || k === 'c' || k === 'd'; }).length;
return '<b>' + WP.esc(eg.h) + '</b><span class="q">' + WP.esc(sortOf[i] || '') + ', named by ' + (eg.p.length > 1 ? 'both records' : eg.p[0] ? 'the 2017 record' : 'the 2014 record') + '. '
+ WP.nv(cs.length, 'claim binds', 'claims bind') + ' it, and ' + hold + ' of them keep support now.</span>';
}
function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return Array.prototype.map.call(d.childNodes, function (n) { return n.textContent; }).join('. ').replace(/\.\./g, '.'); }
function light(kind, i) {
host.classList.toggle('hov', kind !== null);
var hotC = {}, hotG = {};
if (kind === 'c') { hotC[i] = 1; D.claims[i].a.forEach(function (a) { hotG[D.ents[a[1]].g] = 1; }); }
if (kind === 'g') { hotG[i] = 1; claimsOfGroup[i].forEach(function (c) { hotC[c] = 1; }); }
hubEls.forEach(function (g, ci) { g.classList.toggle('hot', !!hotC[ci]); });
spokeEls.forEach(function (p, j) { p.classList.toggle('hot', kind === 'c' ? spokes[j][0] === i : kind === 'g' ? spokes[j][1] === i : false); });
groupEls.forEach(function (g, gi) { g.classList.toggle('hot', !!hotG[gi]); });
}
function place(x, y) {
var r = host.getBoundingClientRect();
tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, x + 12)) + 'px';
tip.style.top = Math.max(4, y - tip.offsetHeight - 12) + 'px';
}
function hover(kind, i, ev) {
light(kind, i);
if (kind === null) { tip.hidden = true; return; }
tip.innerHTML = tipText(kind, i); tip.hidden = false;
var r = host.getBoundingClientRect();
place(ev.clientX - r.left, ev.clientY - r.top);
}
svg.addEventListener('pointermove', function (ev) {
if (ev.pointerType !== 'mouse' || (nav && nav.pinned())) return;
var h = ev.target.closest('.en-hub'), g = ev.target.closest('.en-g');
if (h) hover('c', +h.getAttribute('data-c'), ev); else if (g) hover('g', +g.getAttribute('data-g'), ev); else hover(null);
});
svg.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !(nav && nav.pinned())) hover(null); });
var nav = null, kbMark = null;
function marks() {
return hubEls.map(function (g, ci) { return { key: 'c' + ci, kind: 'c', i: ci, el: g }; })
.concat(groupEls.map(function (g, gi) { return { key: 'g' + gi, kind: 'g', i: gi, el: g }; }));
}
function order() {
var hubs = hubEls.map(function (g, ci) { return ci; }).sort(function (a, b) { return ((hubAng[a] + 360) % 360) - ((hubAng[b] + 360) % 360) || a - b; })
.map(function (ci) { return { key: 'c' + ci, kind: 'c', i: ci, el: hubEls[ci], ang: (hubAng[ci] + 360) % 360 }; });
var gs = groupEls.map(function (g, gi) { return gi; }).sort(function (a, b) { return ((gAngle(a) + 360) % 360) - ((gAngle(b) + 360) % 360) || a - b; })
.map(function (gi) { return { key: 'g' + gi, kind: 'g', i: gi, el: groupEls[gi], ang: (gAngle(gi) + 360) % 360 }; });
return hubs.concat(gs);
}
function initNav() {
nav = WP.markNav({
host: host, svg: svg, role: 'claim or entity group',
summary: 'Hypergraph of entity groups and claims; use the arrow keys to move from mark to mark',
marks: marks, order: order,
label: function (m) { return plain(tipText(m.kind, m.i)); },
show: function (m, x, y) { light(m.kind, m.i); tip.innerHTML = tipText(m.kind, m.i); tip.hidden = false; place(x, y); },
hide: function () { light(null); tip.hidden = true; },

step: function (list, cur, key) {
var m = list[cur];
if (key === 'ArrowLeft' || key === 'ArrowRight') {
var ring = list.map(function (x, j) { return j; }).filter(function (j) { return list[j].kind === m.kind; }), at = ring.indexOf(cur);
return ring[(at + (key === 'ArrowRight' ? 1 : -1) + ring.length) % ring.length];
}
var other = list.map(function (x, j) { return j; }).filter(function (j) { return list[j].kind !== m.kind; });
return other.reduce(function (b, j) { var d = Math.abs(((list[j].ang - m.ang + 540) % 360) - 180); return b === null || d < b[1] ? [j, d] : b; }, null)[0];
},
activate: function (m) { if (m.kind === 'c' && WP.select) WP.select(m.i); },
kb: function (m) {
if (kbMark) kbMark.classList.remove('kb');
kbMark = m ? m.el : null;
if (kbMark) kbMark.classList.add('kb');
}
});
}
WP.register({
id: 'ent', el: host, animates: false,
init: function (r) {
layout(); paint(r); initNav();
var rz;
W.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { var w = Math.round(host.getBoundingClientRect().width); if (w !== L.w || Math.abs((W.innerHeight - 120) - L.h) > 40) { if (nav) nav.clear(); layout(); paint(res); } }, 150); });
},
update: function (r) { paint(r); if (nav) nav.refresh(); },
familyLabels: function () { return { drawn: flabCount, families: famList.length, phone: L.ph, big: famList.filter(function (F) { return F.cs.length >= 20; }).length }; },
painted: function () { return hubEls.map(function (g) { return g.getAttribute('data-cls'); }).join(''); },
spokesPainted: function () { return spokeEls.every(function (p, j) { return p.getAttribute('data-cls') === hubEls[spokes[j][0]].getAttribute('data-cls'); }); },
geometry: function () { var b = svg.getBoundingClientRect(); return { w: b.width, h: b.height, R: L.R }; }
});
})();
