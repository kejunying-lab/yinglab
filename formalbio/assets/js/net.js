(function () {
'use strict';
var FB = window.FB = window.FB || {};
var LIBRARY = 'library', BIT = { 'library': 4 };
var VIEWBOX = [-100, -100, 10200, 10200];
var HEX = 'M0 -4.5L3.9 -2.25L3.9 2.25L0 4.5L-3.9 2.25L-3.9 -2.25Z';
var NOTCH = 'M-2.4 -5.9L2.4 -5.9L2.4 -3.5L-2.4 -3.5Z';
var SUP = { u: 'sup-full', c: 'sup-full', d: 'sup-half', a: 'sup-lost', n: 'sup-none', '-': 'is-absent' };
var SUP_CLASSES = ['sup-full', 'sup-half', 'sup-lost', 'sup-none', 'is-absent'];
var ST_CLASSES = ['st-licensed', 'st-conditional', 'st-blocked', 'st-unlicensed', 'st-none'];
var ZOOM = { rel: 1.5, paper: 1.6, contract: 2.5 };




var PHONE_CORE = { R: 139, left: 0, col: 100, vpad: 21 };
 
function esc(s) {
return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function stateKey(profile, on) { return 'p=' + LIBRARY + '&on=' + (on || []).slice().sort().join(','); }
function parseKey(key) {
var out = { p: LIBRARY, on: [], unknown: [] };
String(key || '').split('&').forEach(function (part) {
var i = part.indexOf('=');
if (i < 0) return;
var k = part.slice(0, i), v = part.slice(i + 1);
if (k === 'p' && v !== LIBRARY) out.unknown.push(part);
if (k === 'on') out.on = v ? v.split(',').sort() : [];
});
return out;
}



function complete(A) {
['papers', 'islands', 'tokens', 'experiments', 'terms', 'conclusions', 'propositions', 'controls', 'questions']
.forEach(function (k) { if (!A[k]) A[k] = []; });
A.edges = A.edges || {};
['citation', 'reagent', 'stated', 'licence'].forEach(function (k) { if (!A.edges[k]) A.edges[k] = []; });
A.layouts = A.layouts || { map: { n: [], q: [] } };
if (!A.states) {
A.states = {};
A.states[stateKey(LIBRARY, [])] = { c: '', b: 0, a: 0, lost: 0, thin: 0, chg: 0, w: [], x: [] };
}
A.minimal_sets = A.minimal_sets || {};
return A;
}
function index(A) {
if (A.__ix) return A.__ix;
complete(A);
var ix = { node: {}, segs: {}, tokenOf: {}, termsOfCon: [], termsOfExp: [], expsOfPaper: [], consOfPaper: [],
citingExps: {}, licOfRel: {}, licOfCon: {}, propOf: {} };
function put(id, kind, i, x, y) { ix.node[id] = { id: id, kind: kind, i: i, x: x, y: y }; }
A.families.forEach(function (f, i) { put('f:' + f.id, 'family', i, f.label.x, f.label.y); });
A.relations.forEach(function (r, i) { put('r:' + r.id, 'relation', i, r.x, r.y); });
A.contracts.forEach(function (c, i) { put('k:' + c.id, 'contract', i, c.x, c.y); });
A.papers.forEach(function (p, i) { put('p:' + p.id, 'paper', i, p.x, p.y); ix.expsOfPaper[i] = []; ix.consOfPaper[i] = []; });
A.islands.forEach(function (s, i) { put('i:' + s.id, 'island', i, s.lx, s.ly); });
A.tokens.forEach(function (t, i) { put('t:' + t.id, 'token', i, t.x, t.y); ix.tokenOf[t.id] = i; });
A.experiments.forEach(function (x, i) {
put('x:' + x.id, 'experiment', i, x.x, x.y); ix.termsOfExp[i] = []; ix.expsOfPaper[x.p].push(i);
x.k.forEach(function (k) { (ix.citingExps[k] = ix.citingExps[k] || []).push(i); });
});
A.conclusions.forEach(function (c, i) { put('n:' + c.id, 'conclusion', i, c.x, c.y); ix.termsOfCon[i] = []; ix.consOfPaper[c.p].push(i); });
A.terms.forEach(function (t, i) { put('m:' + t.id, 'term', i, t.x, t.y); ix.termsOfCon[t.n].push(i); ix.termsOfExp[t.xp].push(i); });
A.propositions.forEach(function (q, i) { put('q:' + q.id, 'proposition', i, q.x, q.y); q.n.forEach(function (n) { ix.propOf[n] = i; }); });
A.edges.licence.forEach(function (e) {
var k = e[0], r = e[1], mask = e[2];
[4].forEach(function (b) {
if (!(mask & b)) return;
((ix.segs[b] = ix.segs[b] || {})[k] = ix.segs[b][k] || []).push(e[3]);
((ix.licOfRel[b] = ix.licOfRel[b] || {})[r] = ix.licOfRel[b][r] || []).push(k);
((ix.licOfCon[b] = ix.licOfCon[b] || {})[k] = ix.licOfCon[b][k] || []).push(r);
});
});
Object.defineProperty(A, '__ix', { value: ix, enumerable: false });
return ix;
}
function conclusionClass(c, letter) {
return 'nd con-n ' + SUP[letter] + ' st-' + (c.st[LIBRARY] || 'none');
}

function markup(A, profile, key) {
profile = LIBRARY;
key = stateKey(LIBRARY, parseKey(key).on);
var ix = index(A), st = A.states[key], bit = BIT[profile], o = [];
var segs = ix.segs[bit] || {};
o.push('<g class="net-cam">', '<g class="net-rim">');
o.push('<path class="sector" d="' + A.families.map(function (f) { return f.arc; }).join('') + '"/>');
o.push('<path class="ticks" d="' + A.families.map(function (f) { return f.ticks; }).join('') + '"/>');
o.push('<g class="lic">');
A.contracts.forEach(function (c, k) { o.push('<path class="le" d="' + (segs[k] || []).join('') + '"/>'); });
o.push('</g>', '<g class="rels">');
var holes = [], licensed = ix.licOfRel[bit] || {};
A.relations.forEach(function (r, ri) {
var unl = !licensed[ri];
if (unl) holes.push('M' + r.x + ' ' + r.y + 'h0');
o.push('<path class="nd rel' + (unl ? ' unl' : '') + '" d="M' + r.x + ' ' + r.y + 'h0"/>');
});
o.push('</g>');
o.push('<path class="rel-hole" d="' + holes.join('') + '"/>');
o.push('<path class="cited-o" d="' + A.contracts.filter(function (c) { return c.cited; })
.map(function (c) { return 'M' + c.x + ' ' + c.y + 'h0'; }).join('') + '"/>');
o.push('<g class="cons">');
A.contracts.forEach(function (c) {
o.push('<path class="nd con' + (c.cited ? ' cited' : '') + '" d="M' + c.x + ' ' + c.y + 'h0"/>');
});
o.push('</g>', '<g class="fams">');
A.families.forEach(function (f) {
var lab = f.label;
var base = lab.v === 'top' && lab.anchor === 'middle' ? 'auto' : (lab.anchor === 'middle' ? 'hanging' : 'middle');
o.push('<text class="fam" data-id="f:' + esc(f.id) + '" x="' + lab.x + '" y="' + lab.y + '" text-anchor="' + lab.anchor +
'" dominant-baseline="' + base + '">' + esc(f.name) + '</text>');
});
o.push('</g>', '</g>', '<g class="net-core">', '<g class="cit">');
A.edges.citation.forEach(function (e) {
o.push('<path class="ce" d="' + e[2] + '"/>');
});
o.push('</g>');
var cut = {}, failed = {};
st.x.forEach(function (i) { cut[i] = 1; });
st.w.forEach(function (w) { failed[w] = 1; });
o.push('<g class="wires">');
A.edges.reagent.forEach(function (e) {
var tid = A.tokens[e[0]].id;
o.push('<path class="w rx' + (failed['t:' + tid] ? ' is-cut' : '') + '" d="' + e[2] + '"/>');
});
A.terms.forEach(function (t, i) {
var cls = 'w xt' + (t.pm & bit ? '' : ' is-absent') + (cut[i] ? ' is-cut' : '');
o.push('<path class="' + cls + '" d="' + t.w + '"/>');
});
A.propositions.forEach(function (q) { o.push('<path class="w qn" data-e="q:' + esc(q.id) + '" d="' + q.w + '"/>'); });
o.push('</g>', '<g class="nodes">');
A.islands.forEach(function (s) {



var below = s.edge === 'bottom', lines = s.lines || (below ? [s.label] : null);
var text = lines ? lines.map(function (t, i) {
return '<tspan x="' + s.lx + '" dy="' + (i === 0 ? (below ? 0.8 : -1.25 * (lines.length - 1)) : 1.25) + 'em">' + esc(t) + '</tspan>';
}).join('') : esc(s.label);
o.push('<text class="il' + (s.edge === 'bottom' ? ' il-below' : '') + (s.stay ? ' il-stay' : '') + '" data-id="i:' + esc(s.id) + '" x="' + s.lx + '" y="' + s.ly +
'" text-anchor="' + (s.anchor || 'start') + '">' + text + '</text>');
});
A.papers.forEach(function (p) {
o.push('<text class="pl" data-id="p:' + esc(p.id) + '" x="' + p.x + '" y="' + p.y + '" text-anchor="' + (p.pa || 'end') + '">' + esc(p.short) + '</text>');
});
A.experiments.forEach(function (x) { o.push('<path class="nd exp" data-id="x:' + esc(x.id) + '" d="M' + x.x + ' ' + x.y + 'h0"/>'); });
A.terms.forEach(function (t, i) {
var cls = 'nd term' + (t.pm & bit ? '' : ' is-absent') + (cut[i] ? ' is-cut' : '');


o.push('<rect class="' + cls + ' mk" data-id="m:' + esc(t.id) + '" x="' + (t.x - 4.5) + '" y="' + (t.y - 4.5) + '" width="9" height="9"/>');
});
A.tokens.forEach(function (t) {
var cls = 'nd tok' + (t.flag ? ' flag' : '') + (failed['t:' + t.id] ? ' is-failed' : '');
o.push('<g class="' + cls + '" data-id="t:' + esc(t.id) + '" transform="translate(' + t.x + ' ' + t.y + ')">' +
'<g class="mk"><path class="hex" d="' + HEX + '"/>' + (t.flag ? '<path class="notch" d="' + NOTCH + '"/>' : '') +
'<text class="tl" x="-9" y="4" text-anchor="end">' + esc(t.name) + '</text></g></g>');
});
A.conclusions.forEach(function (c, i) {
o.push('<g class="' + conclusionClass(c, st.c.charAt(i)) + '" data-id="n:' + esc(c.id) + '" transform="translate(' +
c.x + ' ' + c.y + ')"><circle class="mk ring" r="6.5"/><circle class="mk disc" r="4"/>' +
'<path class="mk half" d="M0 -4A4 4 0 0 0 0 4Z"/></g>');
});
A.propositions.forEach(function (q) {
o.push('<g class="nd prop" data-id="q:' + esc(q.id) + '" transform="translate(' + q.x + ' ' + q.y + ')"><circle class="mk" r="5"/></g>');
});
o.push('</g>', '</g>', '<g class="net-over"></g>', '</g>');
return o.join('');
}

function polar(r, ac) {
var a = ac / 100 * Math.PI / 180;
return [Math.round(5000 + r * Math.sin(a)), Math.round(5000 - r * Math.cos(a))];
}
function arc(r, a0, a1) {
var p0 = polar(r, a0), p1 = polar(r, a1), large = ((a1 - a0) % 36000 + 36000) % 36000 > 18000 ? 1 : 0;
return 'M' + p0[0] + ' ' + p0[1] + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p1[0] + ' ' + p1[1];
}
 
function ceilingArc(A, fi, ceiling) {
var f = A.families[fi], inside = f.bands.filter(function (b) { return b[0] <= ceiling; });
if (!inside.length) return null;
var span = ((inside[inside.length - 1][2] - f.a0) % 36000 + 36000) % 36000;
return span ? arc(A.halo.r_ceil, f.a0, f.a0 + span) : null;
}
 
function haloPath(A, c, counts) {
if (!counts) return '';
var R = A.frame.r_con, PX = A.frame.px_units, parts = [];
[[counts[1], A.halo.r_def], [counts[0], A.halo.r_cond]].forEach(function (pair) {
var count = pair[0];
if (!(count > 0)) return;
var radius = R + pair[1] * PX, step = A.halo.step_px * PX / radius * 180 / Math.PI * 100;
var start = c.a - step * (count - 1) / 2;
for (var i = 0; i < count; i++) { var p = polar(radius, start + i * step); parts.push('M' + p[0] + ' ' + p[1] + 'h0'); }
});
if (parts.length) {
var p0 = polar(R + 3 * PX, c.a), p1 = polar(R + (A.halo.r_def - 2) * PX, c.a);
parts.push('M' + p0[0] + ' ' + p0[1] + 'L' + p1[0] + ' ' + p1[1]);
}
return parts.join('');
}
function ceilFor(c) {
return (c.ceil && c.ceil['library']) || {};
}

function mount(svg, opts) {
opts = opts || {};
var A = opts.data, ix = index(A), d3 = window.d3;
var NS = 'http://www.w3.org/2000/svg';
var hydrated = svg.getAttribute('data-net') === 'atlas' && !!svg.querySelector('g.net-cam');
var cur = { key: hydrated ? (svg.getAttribute('data-state') || stateKey('library', [])) : stateKey(LIBRARY, []),
layout: 'atlas', selected: null, lit: null, hover: null };
cur.key = stateKey(LIBRARY, parseKey(cur.key).on);
if (!A.states[cur.key]) cur.key = stateKey('library', []);
if (!hydrated) {
svg.setAttribute('viewBox', VIEWBOX.join(' '));
svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
svg.setAttribute('data-net', 'atlas');
svg.innerHTML = markup(A, parseKey(cur.key).p, cur.key);
}
svg.classList.add('net', 'is-live');
var cam = svg.querySelector('g.net-cam'), over = svg.querySelector('g.net-over');
var rimG = svg.querySelector('g.net-rim');


function restoreIds(selector, attr, rows, id) {
Array.prototype.forEach.call(svg.querySelectorAll(selector), function (n, i) {
n.setAttribute(attr, id(rows[i]));
});
}
restoreIds('g.lic > path.le', 'data-e', A.contracts, function (c) { return 'k:' + c.id; });
restoreIds('g.cons > path.con', 'data-id', A.contracts, function (c) { return 'k:' + c.id; });
restoreIds('g.rels > path.rel', 'data-id', A.relations, function (r) { return 'r:' + r.id; });
restoreIds('g.cit > path.ce', 'data-e', A.edges.citation, function (e) {
return 'x:' + A.experiments[e[0]].id + '>k:' + A.contracts[e[1]].id;
});
restoreIds('g.wires > path.rx', 'data-e', A.edges.reagent, function (e) {
return 't:' + A.tokens[e[0]].id + '>x:' + A.experiments[e[1]].id;
});
restoreIds('g.wires > path.xt', 'data-e', A.terms, function (t) { return 'm:' + t.id; });
var el = {}, edge = {};
Array.prototype.forEach.call(svg.querySelectorAll('[data-id]'), function (n) { el[n.getAttribute('data-id')] = n; });
Array.prototype.forEach.call(svg.querySelectorAll('[data-e]'), function (n) { edge[n.getAttribute('data-e')] = n; });
var hole = svg.querySelector('path.rel-hole');
var listeners = {}, timers = [], seq = { running: false }, camBusy = false, pendingKey = null, destroyed = false;
var pos = {}; 
function emit(type, value) { (listeners[type] || []).slice().forEach(function (fn) { fn(value); }); }
function on(type, fn) {
(listeners[type] = listeners[type] || []).push(fn);
return function () { listeners[type] = (listeners[type] || []).filter(function (f) { return f !== fn; }); };
}
function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
function stopTimers() { timers.forEach(clearTimeout); timers = []; }
function reduced() { return FB.reducedMotion ? FB.reducedMotion() : false; }
function ms(name, fallback) { var v = FB.ms ? FB.ms(name) : fallback; return reduced() ? 0 : (v || 0); }

var transform = d3.zoomIdentity, zoomTiers = '', lastUnit = 0, cameraTarget = null, mergedRim = null;
var size = { w: svg.clientWidth, h: svg.clientHeight }, phoneViewWidth = 18000;


function phoneCoreGeometry() {
if (!opts.phoneCore || !size.w || size.w >= 560) return null;
var R = Math.max(80, Math.min(PHONE_CORE.R, size.h / 2 - PHONE_CORE.vpad, (size.w - PHONE_CORE.left - PHONE_CORE.col) / 2));
var u = A.frame.r_rel / R;
return { R: R, u: u, cx: PHONE_CORE.left + R, cy: size.h / 2 };
}
function frameBox() {
var g = phoneCoreGeometry();
if (g) return [5000 - g.cx * g.u, 5000 - g.cy * g.u, size.w * g.u, size.h * g.u];
return size.w < 560 ? [5000 - phoneViewWidth / 2, -100, phoneViewWidth, 10200] : VIEWBOX;
}
function panBox() {
var b = frameBox();
if (!phoneCoreGeometry()) return VIEWBOX;
var x0 = Math.min(b[0], VIEWBOX[0]), y0 = Math.min(b[1], VIEWBOX[1]);
return [x0, y0, Math.max(b[0] + b[2], VIEWBOX[0] + VIEWBOX[2]) - x0, Math.max(b[1] + b[3], VIEWBOX[1] + VIEWBOX[3]) - y0];
}
function baseScale() {
var b = frameBox();
return Math.max(1e-6, Math.min(size.w / b[2], size.h / b[3]));
}
function visible() {
var s = baseScale(), w = (size.w || 1) / s, h = (size.h || 1) / s, b = frameBox();
return { cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2, w: w, h: h };
}
var coreView = true;
function paintCoreMode() {
var on = !!phoneCoreGeometry() && coreView && cur.layout === 'atlas';
svg.classList.toggle('core-only', on);
return on;
}
function setUnits(force) {
var u = 1 / (baseScale() * transform.k);
if (force) mergeRim();

svg.classList.toggle('small', size.w < 560 && transform.k < ZOOM.paper);
var tiers = (transform.k >= ZOOM.rel ? 'z15 ' : '') + (transform.k >= ZOOM.paper ? 'z16 ' : '') + (transform.k >= ZOOM.contract ? 'z25' : '');
if (tiers !== zoomTiers) {
zoomTiers = tiers;
svg.classList.toggle('z15', transform.k >= ZOOM.rel);
svg.classList.toggle('z16', transform.k >= ZOOM.paper);
svg.classList.toggle('z25', transform.k >= ZOOM.contract);
}
if (size.w < 560 || transform.k < ZOOM.rel) { if (relLabels) relLabels.remove(); relLabels = null; }
if (size.w < 560 || transform.k < ZOOM.contract) { if (conLabels) conLabels.remove(); conLabels = null; }
if (size.w >= 560 && (!camBusy || force)) {
if (transform.k >= ZOOM.rel && (force || !relLabels)) ensureRelationLabels();
if (transform.k >= ZOOM.contract && (force || !conLabels)) ensureContractLabels();
}
if (!force && camBusy && lastUnit && Math.abs(u / lastUnit - 1) < 0.1) return;
lastUnit = u;
Array.prototype.forEach.call(svg.querySelectorAll('g.nodes, g.fams, g.rel-labels, g.con-labels, g.lib-rl, g.net-over'), function (g) {
g.style.setProperty('--u', u.toFixed(4));
});
}


function mergeRim() {
var narrow = size.w < 720;
svg.classList.toggle('merged-rim', narrow);
if (mergedRim) { mergedRim.remove(); mergedRim = null; }
if (!narrow) return;
mergedRim = document.createElementNS(NS, 'g');
mergedRim.setAttribute('class', 'merged-marks');
var paths = {};
function collect(id, f, cl) {
var e = el[id];
if (!e || e.classList.contains('is-absent')) return;
var individual = e.classList.contains('lit') || e.classList.contains('sel') || e.classList.contains('is-failed');
e.classList.toggle('rim-individual', individual);
if (individual) return;
var key = f + ':' + cl;
(paths[key] = paths[key] || { cl: cl, d: [] }).d.push(e.getAttribute('d'));
}
A.relations.forEach(function (r) { collect('r:' + r.id, r.f, 'rel' + (el['r:' + r.id] && el['r:' + r.id].classList.contains('unl') ? ' unl' : '')); });
A.contracts.forEach(function (c) { collect('k:' + c.id, c.f, 'con' + (c.cited ? ' cited' : '')); });
Object.keys(paths).forEach(function (key) {
var p = document.createElementNS(NS, 'path');
p.setAttribute('class', 'rim-merged ' + paths[key].cl);
p.setAttribute('d', paths[key].d.join('')); mergedRim.appendChild(p);
});
var rels = rimG.querySelector('g.rels');
rimG.insertBefore(mergedRim, rels || rimG.firstChild);
}
var zoom = d3.zoom().scaleExtent([1, 16]).clickDistance(4)
.filter(function (ev) {
if (opts.interactive === false) return false;
if (ev.type === 'wheel') return opts.wheel === true || ev.ctrlKey || ev.metaKey;
if (ev.type === 'dblclick') return false;
if (ev.type && ev.type.indexOf('touch') === 0) return ev.touches && ev.touches.length >= 2;
return !ev.button;
})
.on('start', function () { svg.classList.add('is-panning'); })
.on('zoom', function (ev) {
transform = ev.transform;
cam.setAttribute('transform', transform.toString());
setUnits();
if (cur.selected) drawSelection();
emit('zoom', { k: transform.k, x: transform.x, y: transform.y });
})
.on('end', function () { svg.classList.remove('is-panning'); setUnits(true); fitLabels(); emit('camera', { k: transform.k, x: transform.x, y: transform.y }); });
var zsel = d3.select(svg);
zsel.call(zoom);
zoom.extent([[VIEWBOX[0], VIEWBOX[1]], [VIEWBOX[0] + VIEWBOX[2], VIEWBOX[1] + VIEWBOX[3]]]);
function boxOf(target) {
if (!target || target === 'fit') return [VIEWBOX[0], VIEWBOX[1], VIEWBOX[2], VIEWBOX[3]];
if (target.box) return target.box.slice();
if (target.island) {
var s = A.islands.filter(function (x) { return x.id === target.island; })[0];
return s ? s.cam.slice() : boxOf('fit');
}
if (target.nodes) {
var pts = target.nodes.map(xy).filter(Boolean);
if (!pts.length) return boxOf('fit');
var x0 = Math.min.apply(null, pts.map(function (p) { return p[0]; })), x1 = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
var y0 = Math.min.apply(null, pts.map(function (p) { return p[1]; })), y1 = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
var pad = Math.max(120, 0.06 * Math.max(x1 - x0, y1 - y0));
return [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
}
return boxOf('fit');
}
function transformFor(box, o) {
o = o || {};
var v = visible(), s = baseScale(), rect = svg.getBoundingClientRect();
var inset = { left: 8, right: 8, top: 8, bottom: 8 }, host = svg.parentElement;
if (o.inset) Object.keys(inset).forEach(function (side) { if (isFinite(o.inset[side])) inset[side] = Math.max(inset[side], +o.inset[side]); });
if (host) Array.prototype.forEach.call(host.querySelectorAll('.net-search, .net-zoom, .net-panel:not([hidden]), .net-tags pre'), function (e) {
var r = e.getBoundingClientRect();
if (!r.width || !r.height || r.right <= rect.left || r.left >= rect.right || r.bottom <= rect.top || r.top >= rect.bottom) return;
if (e.matches('.net-search, .net-zoom')) inset.top = Math.max(inset.top, r.bottom - rect.top + 8);
else if ((r.left <= rect.left + 1 && r.right >= rect.right - 1) || (getComputedStyle(e).position === 'fixed' && r.bottom >= window.innerHeight - 1)) {


inset.bottom = Math.max(inset.bottom, Math.min(rect.height * 0.75, rect.bottom - r.top + 8));
} else {
var side = o.insetSide || (r.left + r.right < rect.left + rect.right ? 'left' : 'right');
inset[side] = Math.max(inset[side], Math.min(rect.width * 0.6, r.width + 16));
}
});
var w = Math.max(size.w * 0.25, size.w - inset.left - inset.right) / s;
var h = Math.max(size.h * 0.25, size.h - inset.top - inset.bottom) / s;
var k = Math.min(w / box[2], h / box[3]);
k = Math.min(16, Math.max(o.minK || 1, k));
var cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
var tx = v.cx + (inset.left - inset.right) / (2 * s) - k * cx;
var ty = v.cy + (inset.top - inset.bottom) / (2 * s) - k * cy;
function clamp(t, centre, extent, start, length) {
if (extent / k >= length) return centre - k * (start + length / 2);
return Math.max(centre + extent / 2 - k * (start + length), Math.min(centre - extent / 2 - k * start, t));
}

if (!o.free) {
var pb = panBox();
tx = clamp(tx, v.cx, v.w, pb[0], pb[2]);
ty = clamp(ty, v.cy, v.h, pb[1], pb[3]);
}
return d3.zoomIdentity.translate(tx, ty).scale(k);
}
function camera(target, o) {
if (seq.running) setState(cur.key);
cameraTarget = target;
coreView = !target || target === 'fit';
paintCoreMode();
var t = !target || target === 'fit' ? d3.zoomIdentity : transformFor(boxOf(target), o);
var dur = o && o.ms !== undefined ? (reduced() ? 0 : o.ms) : ms('--t-camera', 700);
return new Promise(function (resolve) {
if (!dur) { zsel.interrupt('camera').call(zoom.transform, t); resolve(); return; }
camBusy = true;
zsel.interrupt('camera').transition('camera').duration(dur).ease(d3.easeCubicInOut).call(zoom.transform, t)
.on('end interrupt', function () {
camBusy = false;
resolve();
if (pendingKey) { var k = pendingKey; pendingKey = null; transition(k); }
});
});
}
function zoomBy(f) { zsel.interrupt('camera').transition('camera').duration(ms('--t-state', 160) || 0).call(zoom.scaleBy, f); }

function xy(id) {
var n = ix.node[id];
if (!n) return null;
if (pos[id]) return pos[id];
return [n.x, n.y];
}
function nodeScreenXY(id) { var p = xy(id); return p ? frameXY(p[0], p[1]) : null; }
function frameXY(x, y) {
var p = [x, y];
var m = svg.getScreenCTM();
if (!m) return null;
var ux = transform.x + transform.k * p[0], uy = transform.y + transform.k * p[1];
var cx = m.a * ux + m.c * uy + m.e, cy = m.b * ux + m.d * uy + m.f;
var r = svg.getBoundingClientRect();
return { x: cx - r.left, y: cy - r.top, clientX: cx, clientY: cy };
}

function cls(node, on, name) { if (node) node.classList.toggle(name, !!on); }
function setOnly(node, list, name) {
if (!node) return;
list.forEach(function (c) { if (c !== name) node.classList.remove(c); });
node.classList.add(name);
}
function paintLibrary() {
var p = LIBRARY;
var bit = BIT[p], segs = ix.segs[bit] || {}, lic = ix.licOfRel[bit] || {}, holes = [];
A.contracts.forEach(function (c, k) { var e = edge['k:' + c.id]; if (e) e.setAttribute('d', (segs[k] || []).join('')); });
A.relations.forEach(function (r, ri) {
var unl = !lic[ri];
cls(el['r:' + r.id], unl, 'unl');
if (unl) holes.push('M' + r.x + ' ' + r.y + 'h0');
});
if (hole) hole.setAttribute('d', holes.join(''));
A.terms.forEach(function (t) {
var present = !!(t.pm & bit);
cls(el['m:' + t.id], !present, 'is-absent');
cls(edge['m:' + t.id], !present, 'is-absent');
});
A.conclusions.forEach(function (c) { setOnly(el['n:' + c.id], ST_CLASSES, 'st-' + (c.st[p] || 'none')); });
}
function paintPremises(st) {
var failed = {};
st.w.forEach(function (w) { failed[w] = 1; });
A.tokens.forEach(function (t) {
var f = !!failed['t:' + t.id];
cls(el['t:' + t.id], f, 'is-failed');
t.exps.forEach(function (xi) { cls(edge['t:' + t.id + '>x:' + A.experiments[xi].id], f, 'is-cut'); });
});
A.contracts.forEach(function (c, k) {
var f = !!failed['k:' + c.id];
cls(el['k:' + c.id], f, 'is-failed');
(ix.citingExps[k] || []).forEach(function (xi) { cls(edge['x:' + A.experiments[xi].id + '>k:' + c.id], f, 'is-cut'); });
});
}
function paintTerms(st) {
var cut = {};
st.x.forEach(function (i) { cut[i] = 1; });
A.terms.forEach(function (t, i) { cls(el['m:' + t.id], cut[i], 'is-cut'); cls(edge['m:' + t.id], cut[i], 'is-cut'); });
}
function paintConclusions(st, p) {
A.conclusions.forEach(function (c, i) { setOnly(el['n:' + c.id], SUP_CLASSES, SUP[st.c.charAt(i)]); });
}
function paintProps(st) {
A.propositions.forEach(function (q) {
var before = q.n.some(function (n) { return st.c.charAt(n) !== 'n' && st.c.charAt(n) !== '-'; });
var lost = before && q.n.every(function (n) { var ch = st.c.charAt(n); return ch === 'a' || ch === 'n' || ch === '-'; });
cls(el['q:' + q.id], lost, 'is-lost');
cls(edge['q:' + q.id], lost, 'is-cut');
});
}


var warnEl = null;
function selfCheck() {
var st = A.states[cur.key];
if (!st) return true;
var wrong = 0, painted = 0;
A.conclusions.forEach(function (c, i) {
var n = el['n:' + c.id];
if (!n || !n.classList.contains(SUP[st.c.charAt(i)])) wrong += 1;
if (n && !n.classList.contains('is-absent') && (n.classList.contains('sup-full') || n.classList.contains('sup-half'))) painted += 1;
});
var ok = !wrong && painted === st.a;
if (!warnEl && svg.parentNode) {
warnEl = document.createElement('p');
warnEl.className = 'net-warn';
warnEl.setAttribute('role', 'alert');
warnEl.hidden = true;
svg.parentNode.insertBefore(warnEl, svg.nextSibling);
}
if (warnEl) {
warnEl.hidden = ok;
warnEl.textContent = ok ? '' : 'The network shows ' + painted + ' supported conclusions but the stored state says ' + st.a + '. Do not rely on this picture.';
}
return ok;
}
function finish(key) {
var k = parseKey(key), st = A.states[key];
svg.setAttribute('data-state', key);
if (cur.selected) drawSelection();
selfCheck();
mergeRim();
refreshFocus();
emit('state', { key: key, profile: k.p, on: k.on, supported_before: st.b, supported_after: st.a });
}
function setState(key, o) {
var parsed = parseKey(key);
if (parsed.unknown.length) return false;
key = stateKey(LIBRARY, parsed.on);
var st = A.states[key];
if (!st) return false;
stopTimers();
clearPulses();
seq.running = false;
var prev = parseKey(cur.key), next = parseKey(key);
var instant = !(o && o.fade) || reduced();
if (instant) svg.classList.add('is-instant');
if (!cur.painted) paintLibrary();
paintPremises(st); paintTerms(st); paintConclusions(st, next.p); paintProps(st);
cur.key = key; cur.painted = true;
if (instant) { void svg.getBoundingClientRect(); svg.classList.remove('is-instant'); }
finish(key);
return true;
}
function clearPulses() { Array.prototype.forEach.call(over.querySelectorAll('.pulse'), function (p) { p.remove(); }); }
function pulseOne(src, delay, dur) {
if (!src || !src.animate || !src.getTotalLength) return;
var p = document.createElementNS(NS, 'path');
p.setAttribute('d', src.getAttribute('d'));
p.setAttribute('class', 'pulse');
var len = src.getTotalLength() * baseScale() * transform.k; 
p.style.strokeDasharray = '26 ' + Math.ceil(len + 26);
p.style.strokeDashoffset = '26';
p.style.opacity = '0';
over.appendChild(p);
var anim = p.animate([{ strokeDashoffset: 26, opacity: 1 }, { strokeDashoffset: -len, opacity: 1 }],
{ duration: dur, delay: delay, easing: 'linear', fill: 'both' });
anim.onfinish = function () { p.remove(); };
anim.oncancel = function () { p.remove(); };
}
function pulse(edges, o) {
if (reduced()) return;
var delay = (o && o.delay) || 0, dur = (o && o.ms) || ms('--t-pulse', 360);
(edges || []).forEach(function (e) { pulseOne(edge[e], delay, dur); });
}


function transition(key) {
var parsed = parseKey(key);
if (parsed.unknown.length) return false;
key = stateKey(LIBRARY, parsed.on);
var st = A.states[key];
if (!st) return false;
if (camBusy) { pendingKey = key; return true; }
var prev = parseKey(cur.key), next = parseKey(key);
var added = next.on.filter(function (x) { return prev.on.indexOf(x) < 0; });
var removed = prev.on.filter(function (x) { return next.on.indexOf(x) < 0; });
if (seq.running || reduced() || !cur.painted) return setState(key);
if (added.length + removed.length !== 1) return setState(key);
if (removed.length) return setState(key, { fade: true });
var old = A.states[cur.key];
var step = ms('--t-step', 120), pulseMs = ms('--t-pulse', 360);
var newlyCut = st.x.filter(function (i) { return old.x.indexOf(i) < 0; });
var newlyFailed = st.w.filter(function (w) { return old.w.indexOf(w) < 0; });
seq.running = true;
stopTimers();
clearPulses();
paintPremises(st);
mergeRim();
var wires = [];
newlyFailed.forEach(function (w) {
if (w.indexOf('t:') === 0) {
var t = A.tokens[ix.tokenOf[w.slice(2)]];
if (t) t.exps.forEach(function (xi) { wires.push(w + '>x:' + A.experiments[xi].id); });
} else if (w.indexOf('k:') === 0) {
var k = ix.node[w] && ix.node[w].i;
(ix.citingExps[k] || []).forEach(function (xi) { wires.push('x:' + A.experiments[xi].id + '>' + w); });
}
});
newlyCut.forEach(function (i) { wires.push('m:' + A.terms[i].id); });
pulse(wires, { delay: step, ms: pulseMs });
at(4 * step, function () { paintTerms(st); });
at(4 * step + ms('--t-state', 160), function () { paintConclusions(st, next.p); });
at(4 * step + ms('--t-state', 160) + step, function () { paintProps(st); });
at(800, function () { seq.running = false; cur.key = key; finish(key); });
cur.key = key;
refreshFocus();
return true;
}

function neighbourhood(id) {
var n = ix.node[id];
if (!n) return [];
var p = parseKey(cur.key).p, bit = BIT[p], out = [id];
function addTerm(ti) {
var t = A.terms[ti];
if (!(t.pm & bit)) return;
out.push('m:' + t.id, 'n:' + A.conclusions[t.n].id, 'x:' + A.experiments[t.xp].id);
t.k.forEach(function (k) { out.push('k:' + A.contracts[k].id); });
A.experiments[t.xp].t.forEach(function (ti2) { out.push('t:' + A.tokens[ti2].id); });
if (ix.propOf[t.n] !== undefined) out.push('q:' + A.propositions[ix.propOf[t.n]].id);
}
if (n.kind === 'token') {
A.tokens[n.i].exps.forEach(function (xi) { out.push('x:' + A.experiments[xi].id); ix.termsOfExp[xi].forEach(function (ti) {
var t = A.terms[ti];
if (!(t.pm & bit)) return;
out.push('m:' + t.id, 'n:' + A.conclusions[t.n].id);
if (ix.propOf[t.n] !== undefined) out.push('q:' + A.propositions[ix.propOf[t.n]].id);
}); });
} else if (n.kind === 'experiment') {
var x = A.experiments[n.i];
x.t.forEach(function (ti) { out.push('t:' + A.tokens[ti].id); });
x.k.forEach(function (k) { out.push('k:' + A.contracts[k].id); });
ix.termsOfExp[n.i].forEach(addTerm);
out.push('p:' + A.papers[x.p].id);
} else if (n.kind === 'term') {
addTerm(n.i);
} else if (n.kind === 'conclusion') {
ix.termsOfCon[n.i].forEach(addTerm);
out.push('r:' + A.relations[A.conclusions[n.i].r].id, 'p:' + A.papers[A.conclusions[n.i].p].id);
if (ix.propOf[n.i] !== undefined) {
var q = A.propositions[ix.propOf[n.i]];
out.push('q:' + q.id);
q.n.forEach(function (m) { out.push('n:' + A.conclusions[m].id); });
}
} else if (n.kind === 'proposition') {
A.propositions[n.i].n.forEach(function (m) { out.push('n:' + A.conclusions[m].id); ix.termsOfCon[m].forEach(addTerm); });
} else if (n.kind === 'contract') {
((ix.licOfCon[bit] || {})[n.i] || []).forEach(function (r) { out.push('r:' + A.relations[r].id); });
(ix.citingExps[n.i] || []).forEach(function (xi) { out.push('x:' + A.experiments[xi].id); });
} else if (n.kind === 'relation') {
((ix.licOfRel[bit] || {})[n.i] || []).forEach(function (k) { out.push('k:' + A.contracts[k].id); });
A.conclusions.forEach(function (c) { if (c.r === n.i) out.push('n:' + c.id); });
} else if (n.kind === 'paper') {
ix.expsOfPaper[n.i].forEach(function (xi) { out.push('x:' + A.experiments[xi].id); A.experiments[xi].t.forEach(function (ti) { out.push('t:' + A.tokens[ti].id); }); ix.termsOfExp[xi].forEach(addTerm); });
} else if (n.kind === 'island') {
A.islands[n.i].papers.forEach(function (pi) { out = out.concat(neighbourhood('p:' + A.papers[pi].id)); });
} else if (n.kind === 'family') {
A.relations.forEach(function (r) { if (A.families[r.f].id === A.families[n.i].id) out.push('r:' + r.id); });
A.contracts.forEach(function (c) { if (c.f === n.i) out.push('k:' + c.id); });
}
var seen = {};
return out.filter(function (x) { if (seen[x]) return false; seen[x] = 1; return true; });
}
var litEls = [];
function highlight(ids, o) {
cur.base = ids && ids.length ? ids.slice() : null;
cur.baseOpts = { dim: o && o.dim };

var instant = (o && o.instant) || reduced();
if (instant) svg.classList.add('is-instant');
try { lightUp(ids, o); fitLabels(); } finally {
if (instant) { void svg.getBoundingClientRect(); svg.classList.remove('is-instant'); }
}
}
function hoverLight(ids) {
lightUp(ids && ids.length ? ids : cur.base, ids && ids.length ? undefined : cur.baseOpts);
fitLabels();
}
function lightUp(ids, o) {
litEls.forEach(function (n) { n.classList.remove('lit'); });
litEls = [];
Array.prototype.forEach.call(over.querySelectorAll('.hl'), function (n) { n.remove(); });
cur.lit = ids && ids.length ? ids.slice() : null;
svg.classList.toggle('has-lit', !!cur.lit && !(o && o.dim === false));
if (!cur.lit) { mergeRim(); return; }
var set = {};
ids.forEach(function (id) { set[id] = 1; });
function lite(n) { if (n) { n.classList.add('lit'); litEls.push(n); } }
ids.forEach(function (id) { lite(el[id]); });
Array.prototype.forEach.call(svg.querySelectorAll('[data-for]'), function (n) { if (set[n.getAttribute('data-for')]) lite(n); });

Object.keys(edge).forEach(function (e) {
var i = e.indexOf('>');
if (i > 0) { if (set[e.slice(0, i)] && set[e.slice(i + 1)]) lite(edge[e]); return; }
if (e.indexOf('m:') === 0 || e.indexOf('q:') === 0) { if (set[e]) lite(edge[e]); }
});

var bit = BIT[parseKey(cur.key).p], d = [];
A.edges.licence.forEach(function (e) {
if (e[2] & bit && set['k:' + A.contracts[e[0]].id] && set['r:' + A.relations[e[1]].id]) d.push(e[3]);
});
if (d.length) {
var path = document.createElementNS(NS, 'path');
path.setAttribute('class', 'hl le-lit');
path.setAttribute('d', d.join(''));
over.appendChild(path);
}
mergeRim();
}
function drawSelection() {
Array.prototype.forEach.call(over.querySelectorAll('.sel-o'), function (n) { n.remove(); });
var id = cur.selected, n = id && ix.node[id];
if (!n) return;
var p = parseKey(cur.key).p, st = A.states[cur.key];
function add(tag, attrs, cl) {
var e = document.createElementNS(NS, tag);
Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
e.setAttribute('class', 'sel-o ' + cl);
over.appendChild(e);
return e;
}
if (n.kind === 'conclusion') {
var s = A.edges.stated[n.i], carried = 'udc'.indexOf(st.c.charAt(n.i)) >= 0;
add('path', { d: s[2] }, 'stated' + (carried ? '' : ' none'));
}
if (n.kind === 'contract') {
var c = A.contracts[n.i], ceil = ceilFor(c, p);
Object.keys(ceil).forEach(function (fi) { var d = ceilingArc(A, +fi, ceil[fi]); if (d) add('path', { d: d }, 'ceil'); });
var h = haloPath(A, c, c.n[p]);
if (h) add('path', { d: h }, 'halo');
}
var q = xy(id);
var g = add('g', { transform: 'translate(' + q[0] + ' ' + q[1] + ')' }, 'selmark');
var mk = document.createElementNS(NS, 'g');
mk.setAttribute('class', 'mk');
var ring = document.createElementNS(NS, 'circle');
ring.setAttribute('r', n.kind === 'island' || n.kind === 'paper' || n.kind === 'family' ? 0 : 11);
mk.appendChild(ring);
g.appendChild(mk);
}
function select(id) {
if (id && !ix.node[id]) id = null;
if (cur.selected && el[cur.selected]) el[cur.selected].classList.remove('sel');
cur.selected = id || null;
if (id && el[id]) el[id].classList.add('sel');
drawSelection();
mergeRim();
emit('select', { id: cur.selected, kind: id ? ix.node[id].kind : null });
}

var relLabels = null, conLabels = null;
function radialText(cl, id, text, r, a, inward) {
var p = polar(r, a), deg = a / 100;
var t = document.createElementNS(NS, 'text');
var right = deg < 180;
var rot = inward ? (right ? deg - 90 : deg + 90) : (right ? deg - 90 : deg + 90);
var anchor = inward ? (right ? 'end' : 'start') : (right ? 'start' : 'end');
t.setAttribute('class', cl);
t.setAttribute('data-for', id);
t.setAttribute('x', p[0]);
t.setAttribute('y', p[1]);
t.setAttribute('text-anchor', anchor);
t.setAttribute('dominant-baseline', 'middle');
t.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ' ' + p[0] + ' ' + p[1] + ')');
t.textContent = text;
return t;
}
function ensureRelationLabels() {
if (relLabels) relLabels.remove();
relLabels = document.createElementNS(NS, 'g');
relLabels.setAttribute('class', 'rel-labels');
A.relations.forEach(function (r) { if (inView(polar(A.frame.r_rel - 130, r.a))) relLabels.appendChild(radialText('rl', 'r:' + r.id, r.id, A.frame.r_rel - 130, r.a, true)); });
rimG.appendChild(relLabels);
markLitLabels(relLabels);
}
function ensureContractLabels() {
if (conLabels) conLabels.remove();
conLabels = document.createElementNS(NS, 'g');
conLabels.setAttribute('class', 'con-labels');
A.contracts.forEach(function (c) { if (inView(polar(A.frame.r_con + 120, c.a))) conLabels.appendChild(radialText('cl', 'k:' + c.id, c.id, A.frame.r_con + 120, c.a, false)); });
rimG.appendChild(conLabels);
markLitLabels(conLabels);
}
function inView(p) {
var v = visible(), x = transform.x + transform.k * p[0], y = transform.y + transform.k * p[1];
return x >= v.cx - v.w / 2 && x <= v.cx + v.w / 2 && y >= v.cy - v.h / 2 && y <= v.cy + v.h / 2;
}
function markLitLabels(g) {
Array.prototype.forEach.call(g.children, function (t) {
if (cur.lit && cur.lit.indexOf(t.getAttribute('data-for')) >= 0) { t.classList.add('lit'); litEls.push(t); }
});
}

var delaunay = null, pts = [], ids = [], lastPointer = '';
function rebuildIndex() {
pts = []; ids = [];
Object.keys(ix.node).forEach(function (id) {
var n = ix.node[id];
if (n.kind === 'family') return;
if (cur.layout === 'library' && /^(island|paper|token|experiment|term|conclusion|proposition)$/.test(n.kind)) return;
var p = xy(id);
pts.push(p[0], p[1]); ids.push(id);
});
delaunay = new d3.Delaunay(Float64Array.from(pts));
}
function nearest(ev) {
var hits = near(ev, (ev.pointerType || lastPointer) === 'touch' ? 22 : 12);
return hits.length ? hits[0] : null;
}
function near(ev, radius) {
if (!delaunay) rebuildIndex();
var m = d3.pointer(ev, cam), scale = baseScale() * transform.k, hits = [];
ids.forEach(function (id, i) {
if (ix.node[id].kind === 'term' && transform.k < ZOOM.paper) return;
if (el[id] && el[id].classList.contains('is-absent')) return;
var dx = (pts[2 * i] - m[0]) * scale, dy = (pts[2 * i + 1] - m[1]) * scale;
var d = dx * dx + dy * dy;
if (d <= radius * radius) hits.push({ id: id, d: d });
});
return hits.sort(function (a, b) { return a.d - b.d; }).map(function (h) { return h.id; });
}
function onDown(ev) { lastPointer = ev.pointerType || ''; }
function onMove(ev) {
if (svg.classList.contains('is-panning')) return;
var id = nearest(ev);
if (id === cur.hover) return;
cur.hover = id;
svg.style.cursor = id ? 'pointer' : '';
if (opts.hoverHighlight !== false) hoverLight(id ? neighbourhood(id) : null);
emit('hover', { id: id, kind: id ? ix.node[id].kind : null });
}
function onLeave() {
if (cur.hover === null) return;
cur.hover = null;
svg.style.cursor = '';
if (opts.hoverHighlight !== false) hoverLight(null);
emit('hover', { id: null, kind: null });
}
function onClick(ev) {
if (ev.defaultPrevented) return;
var touch = (ev.pointerType || lastPointer) === 'touch' || (!(ev.pointerType || lastPointer) && window.matchMedia('(pointer: coarse)').matches);
var hits = touch ? near(ev, 22) : null;
if (hits && hits.length > 1 && listeners.pick && listeners.pick.length) { emit('pick', { ids: hits }); return; }
var id = hits ? (hits[0] || null) : nearest(ev);
select(id);
focusNode(id, false);
}

var focusId = null, focusProxy = null, keyHint = null;
function firstFocus() { return A.papers.length && cur.layout !== 'library' ? 'p:' + A.papers[A.islands[0].papers[0]].id : 'r:' + A.relations[0].id; }
function refreshFocus() {
if (!focusProxy) return;
if (el[focusId] && el[focusId].classList.contains('is-absent')) { focusNode(firstFocus(), svg.contains(document.activeElement)); return; }
focusProxy.setAttribute('aria-label', FB.Net.describe(A, focusId, cur.key));
}
function focusNode(id, show) {
focusId = id && ix.node[id] ? id : (focusId || firstFocus());
var q = xy(focusId);
if (!q) return;
var old = focusProxy;
var g = document.createElementNS(NS, 'g');
g.setAttribute('class', 'focus-o');
g.setAttribute('role', 'button');
g.setAttribute('tabindex', '0');
g.setAttribute('aria-label', FB.Net.describe(A, focusId, cur.key));
if (keyHint) g.setAttribute('aria-describedby', keyHint.id);
g.setAttribute('transform', 'translate(' + q[0] + ' ' + q[1] + ')');
g.innerHTML = '<g class="mk"><circle r="10"/></g>';
over.appendChild(g);
focusProxy = g;
if (show !== false) g.focus({ preventScroll: true });
if (old) old.remove();
}
function onKey(ev) {
if (opts.interactive === false) return;
var k = ev.key;
if (k === '+' || k === '=') { zoomBy(1.5); ev.preventDefault(); return; }
if (k === '-' || k === '_') { zoomBy(1 / 1.5); ev.preventDefault(); return; }
if (k === '0') { camera('fit'); ev.preventDefault(); return; }
if (k === 'Escape') { select(null); highlight(null); return; }
if (k === 'Enter' || k === ' ') { if (focusId) { select(focusId); highlight(neighbourhood(focusId)); ev.preventDefault(); } return; }
var dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[k];
if (!dir) return;
ev.preventDefault();
if (!focusId) { focusNode(firstFocus()); return; }
var here = xy(focusId), best = null, bestScore = Infinity;
if (!delaunay) rebuildIndex();
var cand = neighbourhood(focusId).filter(function (x) { return x !== focusId && ix.node[x].kind !== 'family' && !(el[x] && el[x].classList.contains('is-absent')); });
if (!cand.length) cand = ids;
cand.forEach(function (c) {
var q = xy(c);
if (!q || (el[c] && el[c].classList.contains('is-absent'))) return;
var dx = q[0] - here[0], dy = q[1] - here[1], along = dx * dir[0] + dy * dir[1];
if (along <= 0) return;
var across = Math.abs(dx * dir[1] - dy * dir[0]);
var score = along + 2 * across;
if (score < bestScore) { bestScore = score; best = c; }
});
if (best) { focusNode(best); emit('hover', { id: best, kind: ix.node[best].kind }); }
}
function onFocusIn() {
svg.classList.add('has-focus');
if (opts.hoverHighlight !== false && focusId) hoverLight(neighbourhood(focusId));
}
function onFocusOut(ev) { if (!svg.contains(ev.relatedTarget)) { svg.classList.remove('has-focus'); if (opts.hoverHighlight !== false) hoverLight(null); } }
if (opts.interactive !== false) {
svg.removeAttribute('tabindex');
svg.setAttribute('role', 'group');
keyHint = document.createElement('span');
keyHint.className = 'sr-only';
keyHint.id = 'net-keys-' + (mount.keySerial = (mount.keySerial || 0) + 1);
keyHint.textContent = 'Arrow keys move along edges. Enter selects. Escape closes.';
svg.parentElement.appendChild(keyHint);
focusNode(firstFocus(), false);
svg.addEventListener('pointerdown', onDown);
svg.addEventListener('pointermove', onMove);
svg.addEventListener('pointerleave', onLeave);
svg.addEventListener('click', onClick);
svg.addEventListener('keydown', onKey);
svg.addEventListener('focusin', onFocusIn);
svg.addEventListener('focusout', onFocusOut);
}



var overGroup = null;
function overlay(items, o) {
if (overGroup) { overGroup.remove(); overGroup = null; }
if (!items || !items.length) return;
overGroup = document.createElementNS(NS, 'g');
overGroup.setAttribute('class', 'job-o');
over.insertBefore(overGroup, over.firstChild);
var p = parseKey(cur.key).p, st = A.states[cur.key], draw = [];
function path(d, cl) {
if (!d) return null;
var e = document.createElementNS(NS, 'path');
e.setAttribute('d', d);
e.setAttribute('class', cl);
overGroup.appendChild(e);
draw.push(e);
return e;
}
items.forEach(function (it) {
if (it.stated) {
var n = ix.node[it.stated];
if (!n || n.kind !== 'conclusion') return;
var s = A.edges.stated[n.i], carried = 'udc'.indexOf(st.c.charAt(n.i)) >= 0 && termsHold(n.i, p, st);
var e = path(s[2], 'stated' + (carried ? '' : ' none'));
if (e && pos[it.stated]) e.setAttribute('d', s[2]);
} else if (it.ceil) {
var kn = ix.node[it.ceil];
if (!kn) return;
var ceil = ceilFor(A.contracts[kn.i], p);
Object.keys(ceil).forEach(function (fi) {
if (it.f !== undefined && +fi !== +it.f) return;
path(ceilingArc(A, +fi, ceil[fi]), 'ceil');
});
} else if (it.halo) {
var hn = ix.node[it.halo];
if (!hn) return;
var hp = haloPath(A, A.contracts[hn.i], A.contracts[hn.i].n[p]);
if (hp) { var h = path(hp, 'halo'); draw.splice(draw.indexOf(h), 1); }
} else if (it.ring) {
var q = xy(it.ring);
if (!q) return;
var g = document.createElementNS(NS, 'g');
g.setAttribute('class', 'selmark');
g.setAttribute('transform', 'translate(' + q[0] + ' ' + q[1] + ')');
g.innerHTML = '<g class="mk"><circle r="11"/></g>';
overGroup.appendChild(g);
}
});
var dur = o && o.instant ? 0 : ms('--t-draw', 240);
if (!dur) return;
draw.forEach(function (e) {
if (!e.animate || !e.getTotalLength) return;
var len = e.getTotalLength() * baseScale() * transform.k;
var dash = e.classList.contains('none') ? null : len;
if (dash === null) {
e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out' });
return;
}
e.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }],
{ duration: dur, easing: 'ease-out' });
});
}
function termsHold(ci, p, st) {
var bit = BIT[p], cut = {};
st.x.forEach(function (i) { cut[i] = 1; });
return ix.termsOfCon[ci].some(function (ti) { return (A.terms[ti].pm & bit) && !cut[ti]; });
}
 
var shown = [];
function showLabels(list) {
shown.forEach(function (n) { n.classList.remove('show'); });
shown = [];
(list || []).forEach(function (id) { var n = el[id]; if (n) { n.classList.add('show'); shown.push(n); } });
A.islands.forEach(function (s) {
cls(el['i:' + s.id], s.papers.some(function (pi) { return (list || []).indexOf('p:' + A.papers[pi].id) >= 0; }), 'lift');
});
fitLabels();
}


function sweep(o) {
o = o || {};
var total = o.ms || ms('--t-sweep', 1600);
if (!total || reduced()) { if (o.done) o.done(); return function () {}; }
var g = document.createElementNS(NS, 'g');
g.setAttribute('class', 'sweep');
over.appendChild(g);
var phases = [
A.edges.reagent.map(function (e) { return edge['t:' + A.tokens[e[0]].id + '>x:' + A.experiments[e[1]].id]; }),
A.edges.citation.map(function (e) { return edge['x:' + A.experiments[e[0]].id + '>k:' + A.contracts[e[1]].id]; }),
A.terms.map(function (t) { return edge['m:' + t.id]; })
];
var slot = total / (phases.length + 1), anims = [], timers2 = [];
phases.forEach(function (list, pi) {
list.forEach(function (src) {
if (!src || src.classList.contains('is-absent') || !src.getTotalLength) return;
var e = document.createElementNS(NS, 'path');
e.setAttribute('d', src.getAttribute('d'));
e.setAttribute('class', 'sweep-line');
g.appendChild(e);
var len = src.getTotalLength() * baseScale() * transform.k;
anims.push(e.animate([{ strokeDasharray: len + ' ' + (len + 4), strokeDashoffset: len, opacity: 1 },
{ strokeDasharray: len + ' ' + (len + 4), strokeDashoffset: 0, opacity: 1 },
{ strokeDasharray: len + ' ' + (len + 4), strokeDashoffset: 0, opacity: 0 }],
{ duration: slot * 2, delay: pi * slot, easing: 'ease-in-out', fill: 'both' }));
});
timers2.push(setTimeout(function () { if (o.onPhase) o.onPhase(pi); }, (pi + 1) * slot));
});
var end = setTimeout(stop, total + slot);
function stop() {
clearTimeout(end);
timers2.forEach(clearTimeout);
anims.forEach(function (a) { try { a.cancel(); } catch (e) {   } });
if (g.parentNode) g.remove();
if (o.done) { var d = o.done; o.done = null; d(); }
}
return stop;
}

function setLayout(name, o) {
if (['atlas', 'map', 'library'].indexOf(name) < 0 || name === cur.layout) return;
var dur = o && o.ms !== undefined ? (reduced() ? 0 : o.ms) : ms('--t-morph', 600);
var toMap = name === 'map', moving = [];
A.conclusions.forEach(function (c, i) {
var id = 'n:' + c.id, to = toMap ? A.layouts.map.n[i] : [c.x, c.y];
moving.push([el[id], to]);
if (toMap) pos[id] = to; else delete pos[id];
});
A.propositions.forEach(function (q, i) {
var id = 'q:' + q.id, to = toMap ? A.layouts.map.q[i] : [q.x, q.y];
moving.push([el[id], to]);
if (toMap) pos[id] = to; else delete pos[id];
});
svg.classList.remove('layout-' + cur.layout);
cur.layout = name;
svg.classList.add('layout-' + name);
moving.forEach(function (m) {
if (!m[0]) return;
var t = 'translate(' + m[1][0] + ' ' + m[1][1] + ')';
if (!dur) m[0].setAttribute('transform', t);
else d3.select(m[0]).transition('morph').duration(dur).ease(d3.easeCubicInOut).attr('transform', t);
});
delaunay = null;
if (cur.selected) drawSelection();
}



var famText = Array.prototype.slice.call(svg.querySelectorAll('text.fam'));
famText.forEach(function (t) { t.setAttribute('data-x', t.getAttribute('x')); t.setAttribute('data-y', t.getAttribute('y')); t.setAttribute('data-anchor', t.getAttribute('text-anchor')); t.setAttribute('data-label', t.textContent); t.setAttribute('data-base', t.getAttribute('dominant-baseline') || 'auto'); });
function fitLabels() {
if (!famText || !size.w) return;
var phone = size.w < 560, whole = transform.k < 1.01;
var rect = svg.getBoundingClientRect(), sides = [[], []];
Array.prototype.forEach.call(svg.querySelectorAll('.fam-leader'), function (p) { p.remove(); });
famText.forEach(function (t) {
var x = t.getAttribute('data-x'), label = t.getAttribute('data-label');
t.classList.remove('is-edge', 'is-collision'); t._leader = null;
t.setAttribute('x', x);
t.setAttribute('y', t.getAttribute('data-y'));
t.setAttribute('text-anchor', t.getAttribute('data-anchor'));
t.setAttribute('dominant-baseline', t.getAttribute('data-base'));
t.textContent = label;
var words = label.split(' ');
if (phone && words.length > 1) {
var best = 1, bestDiff = Infinity;
for (var i = 1; i < words.length; i++) {
var d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
if (d < bestDiff) { bestDiff = d; best = i; }
}
t.textContent = '';
[words.slice(0, best).join(' '), words.slice(best).join(' ')].forEach(function (line, j) {
var ts = document.createElementNS(NS, 'tspan');
ts.setAttribute('x', x);
ts.setAttribute('dy', j ? '1.2em' : '-0.6em');
ts.textContent = line;
t.appendChild(ts);
});
}
if (t.getAttribute('data-anchor') !== 'middle') sides[+x >= 5000 ? 1 : 0].push(t);
});
if (phone && whole && paintCoreMode()) placeCoreFamilies();
else if (phone) {
var widths = sides.map(function (list) { return Math.max.apply(null, [0].concat(list.map(function (t) { return t.getBoundingClientRect().width; }))); });
var ring = 2 * A.frame.r_con;
var labelWidth = Math.max(widths[0], widths[1]);
var wanted = Math.max(10200, ring * size.w / Math.max(size.w * 0.3, size.w - 2 * labelWidth - 32),
2 * A.frame.r_fam * size.w / Math.max(size.w * 0.3, size.w - 2 * labelWidth - 16));
if (Math.abs(wanted - phoneViewWidth) > 10) {
phoneViewWidth = wanted;
svg.setAttribute('viewBox', frameBox().join(' '));
var fb = frameBox(); zoom.extent([[fb[0], fb[1]], [fb[0] + fb[2], fb[1] + fb[3]]]);
setUnits(true);
}
if (whole) sides.forEach(function (list, side) {
list.sort(function (a, b) { return +a.getAttribute('data-y') - +b.getAttribute('data-y'); });
var scale = baseScale(), cursor = (visible().cy - visible().h / 2) + 8 / scale;
list.forEach(function (t) {
if (cur.layout === 'library') { t.classList.add('is-edge'); return; }
var b = t.getBBox(), half = b.height / 2;
var y = Math.max(+t.getAttribute('data-y'), cursor + half);
var x = 5000 + (side ? 1 : -1) * Math.max(A.frame.r_fam, A.frame.r_con + 8 / scale);
t.setAttribute('x', x); t.setAttribute('y', y);
t.setAttribute('text-anchor', side ? 'start' : 'end');
Array.prototype.forEach.call(t.querySelectorAll('tspan'), function (ts) { ts.setAttribute('x', x); });
cursor = y + Math.max(14 / scale, half + 4 / scale);
var f = A.families[ix.node[t.getAttribute('data-id')].i];
var angle = (f.a0 + f.a1) / 2;
if (!isFinite(angle)) angle = Math.atan2(+t.getAttribute('data-x') - 5000, 5000 - +t.getAttribute('data-y')) * 18000 / Math.PI;
var p = polar(A.frame.r_con, angle), line = document.createElementNS(NS, 'path');
line.setAttribute('class', 'fam-leader');
line.setAttribute('d', 'M' + p[0] + ' ' + p[1] + 'L' + x + ' ' + y);
t.parentNode.insertBefore(line, t);
t._leader = line;
});
});
}
var placed = [], labels = Array.prototype.slice.call(svg.querySelectorAll('text.fam, text.il, text.pl, text.tl, text.rl, text.cl'));
function labelId(t) { var n = t.closest('[data-id]'); return t.getAttribute('data-for') || (n && n.getAttribute('data-id')); }
function priority(t) { return t.closest('.lit, .show') ? 0 : t.matches('.il') ? 1 : t.matches('.pl') ? 2 : t.matches('.tl') ? 3 : 4; }
labels.forEach(function (t) {
if (!t.matches('.fam')) t.classList.remove('is-edge', 'is-collision');
if (t.hasAttribute('data-shifted')) { t.removeAttribute('transform'); t.removeAttribute('data-shifted'); }
});
labels.sort(function (a, b) { return priority(a) - priority(b); }).forEach(function (t) {
if (!t.getClientRects().length || getComputedStyle(t).display === 'none') return;
var r = t.getBoundingClientRect(), id = labelId(t);
if (!r.width || !r.height) return;
var target = cameraTarget && ((cameraTarget.nodes && cameraTarget.nodes.indexOf(id) >= 0) ||
(cameraTarget.island && (id === 'i:' + cameraTarget.island || (ix.node[id] && ix.node[id].kind === 'paper' && A.islands.filter(function (s) { return s.id === cameraTarget.island; }).some(function (s) { return s.papers.indexOf(ix.node[id].i) >= 0; })))));
var exempt = !t.matches('.fam') && (target || (cur.lit && cur.lit.indexOf(id) >= 0) || t.closest('.show'));
var edge = r.left < rect.left + 1 || r.right > rect.right - 1 || r.top < rect.top + 1 || r.bottom > rect.bottom - 1;
if (t.matches('.fam') && phone && whole && cur.layout === 'library') edge = true;
if (edge && !exempt) { t.classList.add('is-edge'); return; }


if (edge && t.matches('.pl, .tl') && r.top >= rect.top && r.bottom <= rect.bottom) {
var over = r.left < rect.left + 4 ? rect.left + 4 - r.left : r.right > rect.right - 4 ? rect.right - 4 - r.right : 0;
var bw = t.getBBox ? t.getBBox().width : 0;
if (over && bw && Math.abs(over) <= 64) {
t.setAttribute('transform', 'translate(' + (over * bw / r.width).toFixed(1) + ' 0)');
t.setAttribute('data-shifted', '1');
r = t.getBoundingClientRect();
}
}
if (edge && (r.left < rect.left || r.right > rect.right || r.top < rect.top || r.bottom > rect.bottom)) {
t.classList.add('is-edge'); return;
}
if (placed.some(function (p) { return r.left < p.right + 2 && r.right > p.left - 2 && r.top < p.bottom + 2 && r.bottom > p.top - 2; })) { t.classList.add('is-collision'); return; }
placed.push(r);
});
famText.forEach(function (t) { if (t._leader && (t.classList.contains('is-edge') || t.classList.contains('is-collision'))) t._leader.remove(); });
}


function placeCoreFamilies() {
var g = phoneCoreGeometry(), fb = frameBox(), u = g.u, H = size.h, W = size.w;
function frame(px, py) { return [fb[0] + px * u, fb[1] + py * u]; }
function arcPoint(a, extra) {
var r = g.R + (extra || 0), rad = a / 18000 * Math.PI;
return [g.cx + r * Math.sin(rad), g.cy - r * Math.cos(rad)];
}
function setText(t, x, y, anchor, lines) {
var p = frame(x, y);
t.setAttribute('x', p[0]); t.setAttribute('y', p[1]); t.setAttribute('text-anchor', anchor);
t.setAttribute('dominant-baseline', 'auto');
t.textContent = '';
lines.forEach(function (line, j) {
var ts = document.createElementNS(NS, 'tspan');
ts.setAttribute('x', p[0]);
ts.setAttribute('dy', j ? '1.25em' : (-(lines.length - 1) * 0.625) + 'em');
ts.textContent = line; t.appendChild(ts);
});
}
function lead(t, from, to) {
var a = frame(from[0], from[1]), b = frame(to[0], to[1]), line = document.createElementNS(NS, 'path');
line.setAttribute('class', 'fam-leader');
line.setAttribute('d', 'M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1]);
t.parentNode.insertBefore(line, t); t._leader = line;
}
function width(t) { return t.getBoundingClientRect().width; }

var M = 16, colX = g.cx + g.R + 14, colW = W - colX - M, column = [];
famText.forEach(function (t) {
var f = A.families[ix.node[t.getAttribute('data-id')].i], a1 = f.a1 < f.a0 ? f.a1 + 36000 : f.a1;
var mid = ((f.a0 + a1) / 2) % 36000, deg = mid / 100, label = t.getAttribute('data-label'), p = arcPoint(mid);
setText(t, 0, 0, 'start', [label]);
if (deg > 20 && deg < 160) { column.push({ t: t, f: f, mid: mid, y: p[1], label: label }); return; }
var w = width(t);
if (deg >= 340 || deg <= 20) setText(t, Math.max(M + w / 2, Math.min(W - M - w / 2, p[0])), g.cy - g.R - 7, 'middle', [label]);
else if (deg >= 160 && deg <= 200) setText(t, Math.max(M + w / 2, Math.min(W - M - w / 2, p[0])), g.cy + g.R + 16, 'middle', [label]);
else {

var upper = deg >= 270, end = arcPoint(upper ? a1 - 150 : f.a0 + 150, 3);
var y = upper ? 14 : H - 6;
setText(t, M, y, 'start', [label]);
lead(t, end, [Math.min(M + w + 2, end[0]), y + (upper ? 4 : -14)]);
}
});
column.sort(function (a, b) { return a.y - b.y; });
var cursor = 4;
column.forEach(function (c) {
var words = c.label.split(' '), lines = [c.label];
setText(c.t, colX, 0, 'start', lines);
if (width(c.t) > colW && words.length > 1) {

lines = []; var cur = '';
words.forEach(function (wd) {
var trial = cur ? cur + ' ' + wd : wd;
setText(c.t, colX, 0, 'start', [trial]);
if (cur && width(c.t) > colW) { lines.push(cur); cur = wd; } else cur = trial;
});
lines.push(cur);
}
c.lines = lines; c.h = 15 * lines.length;
c.top = Math.max(cursor, c.y - c.h / 2);
cursor = c.top + c.h + 4;
});
var over = cursor - 4 - (H - 4);
if (over > 0) { cursor = H - 4; for (var k = column.length - 1; k >= 0; k--) { column[k].top = Math.min(column[k].top - over, cursor - column[k].h); cursor = column[k].top - 4; } }
column.forEach(function (c) {
var base = c.top + c.h / 2 + 4;
setText(c.t, colX, base, 'start', c.lines);
lead(c.t, arcPoint(c.mid, 3), [colX - 3, c.top + c.h / 2]);
});
}
function onResize(entries) {
var r = entries && entries[0] && entries[0].contentRect;
size.w = r ? r.width : svg.clientWidth; size.h = r ? r.height : svg.clientHeight;
svg.setAttribute('viewBox', frameBox().join(' '));
if (phoneCoreGeometry()) { var cb = frameBox(); zoom.extent([[cb[0], cb[1]], [cb[0] + cb[2], cb[1] + cb[3]]]); }
paintCoreMode();
setUnits(true); fitLabels(); delaunay = null; if (cur.selected) drawSelection();
}
var ro = window.ResizeObserver ? new ResizeObserver(onResize) : null;
if (ro) ro.observe(svg); else window.addEventListener('resize', onResize);
onResize();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!destroyed) fitLabels(); });
if (opts.layout && opts.layout !== 'atlas') setLayout(opts.layout, { ms: 0 });
cur.painted = true;
if (opts.island) camera({ island: opts.island }, { ms: 0 });
var view = {
setState: function (key) { return setState(key); },
transition: transition,
camera: camera,
highlight: highlight,
hoverLight: hoverLight,
focus: function (id) { focusNode(id || focusId || firstFocus()); },
neighbourhood: neighbourhood,
select: select,
pulse: pulse,
on: on,
setLayout: setLayout,
overlay: overlay,
showLabels: showLabels,
sweep: sweep,
nodeScreenXY: nodeScreenXY,
frameXY: frameXY,
selected: function () { return cur.selected; },
selfCheck: selfCheck,
paintedSupported: function () {
return A.conclusions.filter(function (c) {
var n = el['n:' + c.id];
return n && !n.classList.contains('is-absent') && (n.classList.contains('sup-full') || n.classList.contains('sup-half'));
}).length;
},
state: function () { var k = parseKey(cur.key); return { key: cur.key, profile: k.p, on: k.on, layout: cur.layout, selected: cur.selected }; },
zoomBy: zoomBy,
fit: function () { return camera('fit'); },
busy: function () { return seq.running || camBusy; },
element: function (id) { return el[id] || null; },
destroy: function () {
if (destroyed) return;
destroyed = true;
stopTimers(); clearPulses(); overlay(null);
zsel.interrupt('camera').on('.zoom', null);
if (ro) ro.disconnect(); else window.removeEventListener('resize', onResize);
if (keyHint) keyHint.remove();
if (focusProxy) focusProxy.remove();
svg.removeEventListener('pointerdown', onDown);
svg.removeEventListener('focusin', onFocusIn);
svg.removeEventListener('focusout', onFocusOut);
svg.removeEventListener('pointermove', onMove);
svg.removeEventListener('pointerleave', onLeave);
svg.removeEventListener('click', onClick);
svg.removeEventListener('keydown', onKey);
listeners = {};
}
};
return view;
}
function reason(A, ci) {
var c = A.conclusions[ci], why = c.why[LIBRARY] || {}, rel = A.relations[c.r];
return why.why === 'above_ceiling' ? 'rank ' + why.rank + ' is beyond the strongest claim its technique supports, rank ' + why.ceiling :
why.why === 'no_family_license' ? 'no cited technique has rules for the ' + A.families[rel.f].name + ' family' :
why.why === 'not_listed' ? 'not in the list of relations the cited rules support' : '';
}
 
function describe(A, id, key) {
var ix = index(A), n = ix.node[id];
if (!n) return '';
var k = parseKey(key), st = A.states[stateKey(LIBRARY, k.on)] || A.states[stateKey(LIBRARY, [])];
if (n.kind === 'conclusion') {
var c = A.conclusions[n.i], why = reason(A, n.i, k.p);
return c.text + ', ' + A.papers[c.p].short + ', ' + FB.Words.status(c.st[LIBRARY], c.gap || FB.Words.gapOf(c.st[LIBRARY], A.relations[c.r].id, (c.why[LIBRARY] || {}).why)) + (why ? ', ' + why : '') + ', ' + FB.Words.support(st.c.charAt(n.i));
}
if (n.kind === 'token') {
var t = A.tokens[n.i];
return t.name + ', ' + FB.Words.kind(t.kind) + ' ' + t.acc +
(t.flag ? ', ' + (t.words || 'flagged by the registry') : t.dec === 'agent_asserted' ? ', agent-asserted identifier' : ', not flagged') +
(st.w.indexOf(id) >= 0 ? ', failed' : '');
}
if (n.kind === 'experiment') { var x = A.experiments[n.i]; return FB.Words.kind('experiment', true) + ', ' + (x.label || x.id) + ', ' + A.papers[x.p].short; }
if (n.kind === 'term') { var tm = A.terms[n.i]; return 'Derivation term through ' + FB.Words.title(tm.card, tm.card) + ' for ' + A.conclusions[tm.n].text + (st.x.indexOf(n.i) >= 0 ? ', removed' : ''); }
if (n.kind === 'contract') { var cc = A.contracts[n.i]; return 'Rules for ' + FB.Words.title(cc.id, cc.title || cc.id) + ', ' + cc.id + (st.w.indexOf(id) >= 0 ? ', withdrawn' : ''); }
if (n.kind === 'relation') { var r = A.relations[n.i]; return FB.Words.kind('relation', true) + ' ' + FB.Words.relationText(r.id) + ', ' + A.families[r.f].name + ' family, rank ' + r.rank; }
if (n.kind === 'paper') { var p = A.papers[n.i]; return p.citation + ', read from the ' + (p.read || 'record'); }
if (n.kind === 'island') { return 'Case ' + A.islands[n.i].title; }
if (n.kind === 'proposition') { return FB.Words.kind('proposition', true) + ' held by ' + A.propositions[n.i].n.length + ' conclusions of different papers'; }
if (n.kind === 'family') { return A.families[n.i].name + ' ' + FB.Words.kind('family'); }
return id;
}
FB.Net = { mount: mount, markup: markup, index: index, stateKey: stateKey, parseKey: parseKey, describe: describe, reason: reason,
ceilingArc: ceilingArc, haloPath: haloPath, version: 1 };
})();
