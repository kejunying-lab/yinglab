(function () {
'use strict';
var FB = window.FB = window.FB || {};
var NS = 'http://www.w3.org/2000/svg';
var esc = function (s) { return FB.esc ? FB.esc(s) : String(s); };
function phone() { return !!(window.matchMedia && window.matchMedia('(max-width: 719px)').matches); }
function reduced() { return FB.reducedMotion ? FB.reducedMotion() : false; }
function ms(name, fallback) { if (reduced()) return 0; var v = FB.ms ? FB.ms(name) : 0; return v || fallback || 0; }
function FlowStage(root, A, F) {
var svg = root.querySelector('[data-k="wk-svg"]');
var net = root.querySelector('.wk-net');
var panelsEl = root.querySelector('[data-k="panels"]');
var leaders = root.querySelector('[data-k="leaders"]');
var railEl = root.querySelector('[data-k="rail"]');
var callsEl = root.querySelector('[data-k="calls"]');
var lineEl = root.querySelector('[data-k="wk-line"]');
var view = FB.Net.mount(svg, { data: A, layout: 'atlas', interactive: false });
var IX = FB.Net.index(A);
var cam = svg.querySelector('g.net-cam');
var over = document.createElementNS(NS, 'g');
over.setAttribute('class', 'flow-over');
cam.appendChild(over);
var cur = null, timers = [], camBusy = false, pressOn = false, callTimer = null, callIndex = -1;
var pendingResize = false, resizeFrame = null, renderVersion = 0;
var stations = F.stations.map(function (s) { return s.id; });
function at(t, fn) { timers.push(setTimeout(fn, t)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

var rail = { svg: null, ys: [], path: null, ink: null, token: null, len: 0, names: [] };
function drawRail() {
railEl.innerHTML = '';
if (phone()) return;
var h = railEl.clientHeight || 600, w = railEl.clientWidth || 160, x = 28;
var top = 36, bottom = h - 36, n = stations.length, dy = (bottom - top) / (n - 1);
rail.ys = stations.map(function (_, i) { return top + i * dy; });
var s = document.createElementNS(NS, 'svg');
s.setAttribute('class', 'rail-svg');
s.setAttribute('width', w);
s.setAttribute('height', h);
var yP = rail.ys[0], yR = rail.ys[2], yJ = rail.ys[6], yK = rail.ys[8];
var parts = [
'<path class="rl-base" d="M' + x + ' ' + yR + 'V' + rail.ys[n - 1] + '"/>',
'<path class="rl-mapper" d="M' + x + ' ' + yP + 'V' + yR + '"/>',
'<path class="rl-agent" d="M' + x + ' ' + yP + 'C' + (x - 22) + ' ' + (yP + dy * 0.6) + ' ' + (x - 22) + ' ' + (yR - dy * 0.6) + ' ' + x + ' ' + yR + '"/>',
'<path class="rl-hand" d="M4 ' + (yR - dy * 0.7) + 'C4 ' + (yR - 6) + ' ' + (x - 10) + ' ' + yR + ' ' + x + ' ' + yR + '"/>',
'<path class="rl-lean" d="M' + (x - 5) + ' ' + yJ + 'C' + (x - 24) + ' ' + (yJ + dy * 0.6) + ' ' + (x - 24) + ' ' + (yK - dy * 0.6) + ' ' + (x - 5) + ' ' + yK + '"/>',
'<path class="rl-ink" d="M' + x + ' ' + yP + 'V' + rail.ys[n - 1] + '"/>'
];
stations.forEach(function (id, i) {
parts.push('<circle class="rl-st" data-st="' + id + '" cx="' + x + '" cy="' + rail.ys[i] + '" r="4"/>');
});
parts.push('<rect class="rl-token" x="-5" y="-5" width="10" height="10"/>');
s.innerHTML = parts.join('');
railEl.appendChild(s);
rail.svg = s;
rail.ink = s.querySelector('.rl-ink');
rail.token = s.querySelector('.rl-token');
rail.len = rail.ys[n - 1] - yP;
rail.ink.style.strokeDasharray = rail.len + ' ' + (rail.len + 10);
rail.names = [];
F.stations.forEach(function (st, i) {
var b = document.createElement('button');
b.type = 'button';
b.tabIndex = -1;
b.className = 'rl-name';
b.setAttribute('data-st', st.id);
b.style.top = (rail.ys[i] - 10) + 'px';
b.textContent = st.name;
b.addEventListener('click', function () { if (FlowStage.onRail) FlowStage.onRail(st.step); });
railEl.appendChild(b);
rail.names.push(b);
});
var lean = document.createElement('span');
lean.className = 'rl-note';
lean.style.top = ((yJ + yK) / 2 - 9) + 'px';
lean.textContent = 'Lean';
railEl.appendChild(lean);
[['agent', yP - 8, -20], ['by hand', yR - dy * 0.7, -20],
['mapping step, never called here', yR + 12, -20]].forEach(function (note) {
var route = document.createElement('span');
route.className = 'rl-note rl-note-route';
route.style.top = note[1] + 'px';
route.style.left = note[2] + 'px';
route.textContent = note[0];
railEl.appendChild(route);
});
rail.pos = null;
}
function railTo(stationId, step, animate) {
if (!rail.svg) return;
var i = stations.indexOf(stationId), y = rail.ys[i], y0 = rail.ys[0];
Array.prototype.forEach.call(rail.svg.querySelectorAll('.rl-st'), function (c, j) {
c.setAttribute('class', 'rl-st' + (j < i ? ' is-passed' : j === i ? ' is-current' : ''));
});
rail.names.forEach(function (b, j) { b.classList.toggle('is-current', j === i); b.classList.toggle('is-passed', j < i); });
rail.svg.classList.toggle('show-routes', !!step.routes);
rail.svg.classList.toggle('show-lean', !!step.lean);
railEl.classList.toggle('show-routes', !!step.routes);
railEl.classList.toggle('show-lean', !!step.lean);
var from = rail.pos === null ? y : rail.pos, dur = animate ? ms('--t-travel', 900) : 0;
rail.pos = y;
var x = 28;
if (!dur || from === y) {
rail.token.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
rail.ink.style.strokeDashoffset = String(rail.len - (y - y0));
return;
}
var t0 = performance.now();
function frame(now) {
var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
var yy = from + (y - from) * e;
rail.token.setAttribute('transform', 'translate(' + x + ' ' + yy + ')');
rail.ink.style.strokeDashoffset = String(rail.len - (yy - y0));
if (t < 1 && rail.pos === y) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
function railFlash(stationId) {
if (!rail.svg) return;
rail.names.forEach(function (b) { b.classList.toggle('is-call', b.getAttribute('data-st') === stationId); });
}

function bboxOf(spec) {
var pts = (spec.points || []).slice();
if (spec.island) {
var s = A.islands.filter(function (x) { return x.id === spec.island; })[0];
if (s) return [s.box[0], s.box[1], s.box[0] + s.box[2], s.box[1] + s.box[3]];
}
(spec.nodes || []).forEach(function (id) {
var n = IX.node[id];
if (!n) return;
pts.push([n.x, n.y]);
if (n.kind !== 'contract' && n.kind !== 'relation') return;
var row = n.kind === 'contract' ? A.contracts[n.i] : A.relations[n.i];
var length = row.id.length * 7.2 * A.frame.px_units;
var r = n.kind === 'contract' ? A.frame.r_con + 120 + length : A.frame.r_rel - 130 - length;
var angle = row.a / 100 * Math.PI / 180;
pts.push([5000 + r * Math.sin(angle), 5000 - r * Math.cos(angle)]);
});
if (!pts.length) return null;
var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });

var left = 0;
(spec.nodes || []).forEach(function (id) {
var n = IX.node[id];
if (n && n.kind === 'paper') left = Math.max(left, nameWidth(A.papers[n.i].short) + 8);
});
return [x0, y0, x1, y1, left];
}
var measure = null;
function nameWidth(text) {
if (!measure) measure = document.createElement('canvas').getContext('2d');
measure.font = '700 12px Oxygen, system-ui, sans-serif';
return Math.ceil(measure.measureText(text || '').width);
}
function panelWidth() {
var W = net.clientWidth || 600;
return Math.min(320, Math.max(220, Math.round(W * 0.4)));
}
function baseScale() {
var box = svg.viewBox.baseVal;
return Math.min((svg.clientWidth || 1) / (box.width || 10200), (svg.clientHeight || 1) / (box.height || 10200));
}
var STAGE_MIN_K = 0.5;
function cameraTarget(step, res) {
var spec = step.cam;
if (!spec || spec === 'fit') return 'fit';
var b = bboxOf(spec);
if (!b) return 'fit';
res = res || { right: 0, bottom: 0 };
var W = net.clientWidth || 600, H = net.clientHeight || 600, m = phone() ? 48 : 28;
var rR = res.right || 0, rB = res.bottom || 0;
if (step.calls) rB = Math.max(rB, Math.round(H * 0.4));
var lp = b[4] || 0;
var uw = Math.max(80, W - rR - 2 * m - lp), uh = Math.max(80, H - rB - 2 * m);
var bw = Math.max(b[2] - b[0], 260), bh = Math.max(b[3] - b[1], 260);
var base = baseScale();

var s = Math.min(uw / bw, uh / bh), k = Math.max(STAGE_MIN_K, Math.min(9, s / base));
s = k * base;
var ucx = m + lp + uw / 2, ucy = m + uh / 2, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
return { box: [cx - ucx / s, cy - ucy / s, W / s, H / s] };
}
function camScale() {
var t = cam.getAttribute('transform') || '', m = /scale\(([\d.e-]+)/.exec(t);
var k = m ? parseFloat(m[1]) : 1;
var base = baseScale();
return k * base;
}

function clearOver() { over.innerHTML = ''; }
function drawStated(ids, animate) {
var st = A.states[view.state().key];
ids.forEach(function (id) {
var n = IX.node[id];
if (!n || n.kind !== 'conclusion') return;
var e = A.edges.stated[n.i];
if (!e) return;
var carried = 'udc'.indexOf(st.c.charAt(n.i)) >= 0 && A.conclusions[n.i].st['library'] !== 'unlicensed';
var p = document.createElementNS(NS, 'path');
p.setAttribute('d', e[2]);
p.setAttribute('class', 'stated flow-stated' + (carried ? '' : ' none'));
over.appendChild(p);
if (animate && p.getTotalLength && p.animate) drawIn(p, ms('--t-draw', 240));
});
}
function drawIn(p, dur) {
if (!dur) return;
var len = p.getTotalLength() * camScale();
var dash = p.classList.contains('none') ? null : len;
if (!dash) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out' }); return; }
p.style.strokeDasharray = len + ' ' + len;
var a = p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'ease-out', fill: 'both' });
a.onfinish = function () { p.style.strokeDasharray = ''; a.cancel(); };
}
function drawTerms(ids, animate) {
if (!animate) return;
var dur = ms('--t-draw', 240);
ids.forEach(function (id, j) {
var e = svg.querySelector('[data-e="' + id + '"]');
if (!e || !e.getTotalLength || !e.animate) return;
var len = e.getTotalLength() * camScale();
e.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }],
{ duration: dur, delay: j * 80, easing: 'ease-out', fill: 'backwards' });
});
}

var panels = {}; 
function certHTML() {
var c = F.cert['library'];
return c.groups.map(function (g) {
return '<div class="wk-grp"><h4>' + esc(g.title) + '</h4><p class="count">' + g.requirements.length + ' requirements open (' +
g.names.length + ' Lean names).</p><ul class="tags">' + g.requirements.map(function (r) {
var names = r.names.join(' ');
return '<li class="tag-open" data-w="' + esc(r.key) + '" data-name="' + esc(names) + '" title="' + esc(names) + '"><span>' +
esc(r.words) + '</span>' + (r.names.length > 1 ? ' <small class="nm">' + r.names.length + ' Lean names</small>' : '') + '</li>';
}).join('') + '</ul></div>';
}).join('');
}
function fillCert(el, animate) {
var box = el.querySelector('[data-k="cert"]');
if (!box) return;
var old = {};
if (animate) Array.prototype.forEach.call(box.querySelectorAll('[data-w]'), function (t) { old[t.getAttribute('data-w')] = t.getBoundingClientRect(); });
box.innerHTML = certHTML();
el.querySelector('[data-k="cert-total"]').textContent = F.cert['library'].total;
el.querySelector('[data-k="cert-requirements"]').textContent = F.cert['library'].requirements;
var dur = ms('--t-pulse', 360);
if (!animate || !dur) return;
Array.prototype.forEach.call(box.querySelectorAll('[data-w]'), function (t) {
var o = old[t.getAttribute('data-w')], r = t.getBoundingClientRect();
if (!o || !t.animate) { if (t.animate) t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur }); return; }
var dx = o.left - r.left, dy = o.top - r.top;
if (dx || dy) t.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: dur, easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' });
});
}
function syncPanels(step, animate, prevStep) {
var want = {};
(step.panels || []).forEach(function (p) { want[p.id] = p; });
var oldChips = {};
if (animate && step.fly) {
Array.prototype.forEach.call(panelsEl.querySelectorAll('.wk-chip[data-q]'), function (c) {
var r = c.getBoundingClientRect();
oldChips[c.getAttribute('data-q')] = { left: r.left, top: r.top, width: r.width, text: c.textContent };
});
}
Object.keys(panels).forEach(function (id) {
if (!want[id]) { panels[id].remove(); delete panels[id]; }
});
(step.panels || []).forEach(function (p) {
var el = panels[p.id];
if (!el || el.getAttribute('data-html') !== String(p.html.length)) {
if (el) el.remove();
el = document.createElement('div');
el.className = 'pn pn-' + p.kind;
el.setAttribute('data-html', String(p.html.length));
el.innerHTML = p.html;
el.style.opacity = '0';
panelsEl.appendChild(el);
panels[p.id] = el;
if (p.kind === 'cert') fillCert(el, false);
}
el.className = 'pn pn-' + p.kind + ' pn-side-' + p.side + ((step.pclass || {})[p.id] ? ' ' + step.pclass[p.id] : '');
});
return oldChips;
}



function sizePanels(step) {
var W = net.clientWidth, pw = panelWidth(), res = { right: 0, bottom: 0 };
(step.panels || []).forEach(function (p) {
var el = panels[p.id];
if (!el) return;
el.style.maxHeight = phone() ? '' : (34 + Math.max(0, Math.floor((net.clientHeight - 66) / 18)) * 18) + 'px';
if (phone()) { el.style.width = ''; return; }
if (p.kind === 'tag') { el.style.width = 'auto'; return; }
if (p.side === 'dock') { el.style.width = Math.min(W - 32, 560) + 'px'; res.bottom = Math.max(res.bottom, el.offsetHeight + 24); return; }
el.style.width = (p.kind === 'judge' || p.kind === 'card' || p.kind === 'cert' || p.kind === 'prompt' ? Math.min(W - 200, Math.round(pw * 1.25)) : pw) + 'px';
res.right = Math.max(res.right, el.offsetWidth + 32);
});
if (phone()) {
var H = net.clientHeight;
res.bottom = (step.panels || []).length ? Math.min(Math.round(H * 0.42), panelsEl.scrollHeight + 8) : 0;
}
return res;
}
function placePanels(step) {
snapPanelLines();
var W = net.clientWidth, H = net.clientHeight;
var ph = phone();
var list = (step.panels || []).map(function (p) { return { p: p, el: panels[p.id] }; }).filter(function (x) { return x.el; });
leaders.setAttribute('width', W);
leaders.setAttribute('height', H);
leaders.innerHTML = '';
panelsEl.classList.toggle('is-sheet', ph && list.length > 0);
if (ph) {
list.forEach(function (x) { x.el.style.left = ''; x.el.style.top = ''; });
snapTextBox(panelsEl, Math.floor(H * 0.42), panelsEl, 8);
edgeCue(panelsEl);
var first = list.filter(function (x) { return x.p.anchor && x.p.kind !== 'tag'; })[0] || list.filter(function (x) { return x.p.anchor; })[0];
if (first) {
var a = view.nodeScreenXY(first.p.anchor), r = panelsEl.getBoundingClientRect(), n = net.getBoundingClientRect();
var top = r.top - n.top;
if (a && a.y < top) leader(a.x, a.y, Math.max(12, Math.min(W - 12, a.x)), top);
}
coverLabels();
return;
}
panelsEl.style.maxHeight = '';
var column = [];
list.forEach(function (x) {
var el = x.el, p = x.p, w = el.offsetWidth, h = el.offsetHeight;
var a = p.anchor ? view.nodeScreenXY(p.anchor) : null;
if (p.side === 'dock' || !a) {
el.style.left = '16px';
el.style.top = Math.round(H - h - 16) + 'px';
return;
}
if (p.kind === 'tag') {
var l = Math.max(8, Math.min(W - w - 8, a.x - w / 2)), tp = Math.min(H - h - 8, a.y + 14);
el.style.left = Math.round(l) + 'px';
el.style.top = Math.round(tp) + 'px';
leader(a.x, a.y + 6, a.x, tp);
return;
}
column.push({ el: el, a: a, w: w, h: h, top: a.y - h / 2 });
});
column.sort(function (u, v) { return u.a.y - v.a.y; });
var y = 12;
column.forEach(function (c) { c.top = Math.max(y, c.top); y = c.top + c.h + 12; });
if (y - 12 > H - 12) {
var d = y - 12 - (H - 12);
column.forEach(function (c) { c.top = Math.max(8, c.top - d); });
y = 8;
column.forEach(function (c) { c.top = Math.max(y, c.top); y = c.top + c.h + 12; });
}
column.forEach(function (c) {
var left = W - c.w - 16;
c.el.style.left = Math.round(left) + 'px';
c.el.style.top = Math.round(c.top) + 'px';
var ey = Math.max(c.top + 14, Math.min(c.top + c.h - 14, c.a.y));
if (c.a.x < left - 4) leader(c.a.x + 6, c.a.y, left, ey);
});
coverLabels();
}
function snapPanelLines() {
if (phone()) return;
Object.keys(panels).forEach(function (id) {
var el = panels[id];

Array.prototype.forEach.call(el.querySelectorAll('.pn-cands'), function (list) {
list.style.maxHeight = '';
snapTextBox(list, Math.min(list.clientHeight || 224, 224), list, 0);
edgeCue(list);
});
snapTextBox(el, net.clientHeight - 32, el.querySelector('.card-back') || el, 16);
edgeCue(el);
});
}


function edgeCue(el) {
if (!el) return;
function update() {
var more = el.scrollHeight - el.clientHeight;
el.classList.toggle('is-more-above', more > 1 && el.scrollTop > 1);
el.classList.toggle('is-more-below', more > 1 && el.scrollTop < more - 1);
}
if (!el._edgeCue) { el._edgeCue = true; el.addEventListener('scroll', update, { passive: true }); }
update();
}
 
function textLines(el, body) {
var top = el.getBoundingClientRect().top - el.scrollTop, rows = [];
var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT), node;
while ((node = walker.nextNode())) {
if (!node.textContent.trim() || !node.parentElement.getClientRects().length) continue;
var range = document.createRange();
range.selectNodeContents(node);
Array.prototype.forEach.call(range.getClientRects(), function (r) { if (r.height) rows.push({ t: r.top - top, b: r.bottom - top }); });
}
rows.sort(function (a, b) { return a.t - b.t; });
var lines = [];
rows.forEach(function (r) {
var last = lines[lines.length - 1];
if (last && r.t < last.b - 2) { last.t = Math.min(last.t, r.t); last.b = Math.max(last.b, r.b); } else lines.push({ t: r.t, b: r.b });
});
return lines;
}


function snapTextBox(el, limit, body, padding) {
el.style.maxHeight = limit + 'px';
if (el.scrollHeight <= el.clientHeight + 1) return;
var cs = getComputedStyle(el), border = (parseFloat(cs.borderBottomWidth) || 0);
var edgeMax = limit - border, lines = textLines(el, body), best = 0, block = 0;
for (var i = 0; i < lines.length; i++) {
var b = lines[i].b, next = i + 1 < lines.length ? lines[i + 1].t : Infinity;
var edge = Math.min(b + padding, next);
if (b > edgeMax) break;
edge = Math.min(edge, edgeMax);
if (edge < b) continue;
best = Math.max(best, edge);
if (next - b >= 6) block = Math.max(block, edge);
}
var chosen = block >= 0.75 * edgeMax ? block : best;
if (chosen > 0) el.style.maxHeight = Math.floor(chosen + border) + 'px';
}


function snapFromEnd(el) {
el.style.maxHeight = '';
el.scrollTop = el.scrollHeight;
if (el.scrollHeight <= el.clientHeight + 1) return;
var view = el.scrollHeight - el.clientHeight, lines = textLines(el, el), start = null;
var bt = parseFloat(getComputedStyle(el).borderTopWidth) || 0, top = el.getBoundingClientRect().top - el.scrollTop + bt;
lines.forEach(function (l) { var t = l.t - bt; if (start === null && t >= view - 0.5) start = t; });

Array.prototype.some.call(el.children, function (item) {
var t = item.getBoundingClientRect().top - top;
if (t >= view - 0.5) { if (t - view <= 0.4 * el.clientHeight) start = t; return true; }
return false;
});
if (start === null) return;
el.style.maxHeight = Math.floor(el.offsetHeight - (start - view)) + 'px';
el.scrollTop = el.scrollHeight;
}
function coverLabels() {
var rects = Object.keys(panels).map(function (id) { return panels[id].getBoundingClientRect(); });
Array.prototype.forEach.call(svg.querySelectorAll('text.il, text.fam'), function (t) {
t.classList.remove('is-panel-covered');
var r = t.getBoundingClientRect();
t.classList.toggle('is-panel-covered', rects.some(function (p) {
return r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top;
}));
});
}
function leader(x0, y0, x1, y1) {
var l = document.createElementNS(NS, 'path');
l.setAttribute('d', 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'L' + x1.toFixed(1) + ' ' + y1.toFixed(1));
leaders.appendChild(l);
}
function showPanels(on, animate) {
Object.keys(panels).forEach(function (id) {
var el = panels[id];
el.style.transition = animate ? 'opacity ' + ms('--t-state', 160) + 'ms ease-out' : 'none';
el.style.opacity = on ? '1' : '0';
});
leaders.style.opacity = on ? '1' : '0';
}
function flyChips(old, animate) {
if (!animate) return;
var dur = ms('--t-fly', 480);
if (!dur) return;
Object.keys(old).forEach(function (q, j) {
var target = panelsEl.querySelector('[data-q-target="' + q + '"]');
if (!target) return;
var r = target.getBoundingClientRect(), o = old[q], host = net.getBoundingClientRect();
var c = document.createElement('span');
c.className = 'wk-chip wk-chipfly';
c.textContent = (old[q].text || '');
c.style.left = (o.left - host.left) + 'px';
c.style.top = (o.top - host.top) + 'px';
c.style.width = o.width + 'px';
net.appendChild(c);
var a = c.animate([{ transform: 'translate(0,0)', opacity: 1 },
{ transform: 'translate(' + (r.left - o.left) + 'px,' + (r.top - o.top) + 'px)', opacity: 0.2 }],
{ duration: dur, delay: j * 80, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)', fill: 'both' });
a.onfinish = function () { c.remove(); };
});
}

function callHTML(c, i) {
return '<li class="wk-call" data-i="' + i + '"><p class="wk-call-head"><code>' + esc(c.tool) + '</code> <span class="wk-call-sum">' + (c.summary_html || '') +
'</span></p><p class="wk-call-meta">' + (c.cli ? '<code>' + esc(c.cli) + '</code> ' : '') +
'Equals the build output, sha256 <code title="' + esc(c.digest) + '">' + esc(c.digest.slice(0, 12)) + '</code></p></li>';
}
function showCalls(upto) {
callsEl.hidden = false;
var ol = callsEl.querySelector('ol');
if (!ol) {
callsEl.innerHTML = '<p class="wk-calls-q">' + esc(F.question || '') + ' <span class="wk-calls-lab">written for this page</span></p><ol></ol>';
ol = callsEl.querySelector('ol');
}
ol.innerHTML = F.calls.slice(0, upto + 1).map(callHTML).join('');
snapFromEnd(ol);
edgeCue(ol);
var c = F.calls[upto];
if (c) {
railFlash(c.station);
view.highlight(c.hi, { dim: true });
var key = view.state().key;
if (c.state !== key) { if (callTimer && !reduced()) view.transition(c.state); else view.setState(c.state); }
}
}
function playCalls() {
stopCalls();
callIndex = -1;
view.setState('p=library&on=');
var dt = reduced() ? 0 : (FB.ms ? FB.ms('--t-travel') : 900) || 900;
function next() {
callIndex += 1;
if (callIndex >= F.calls.length) { stopCalls(); return; }
showCalls(callIndex);
callTimer = setTimeout(next, dt || 900);
}
callTimer = setTimeout(next, 10);
if (FlowStage.onCalls) FlowStage.onCalls(true);
}
function stopCalls() {
if (callTimer) clearTimeout(callTimer);
callTimer = null;
if (FlowStage.onCalls) FlowStage.onCalls(false);
flushResize();
}

function render(step, o) {
o = o || {};
renderVersion += 1;
var version = renderVersion;
var animate = !!o.animate && !reduced();
clearTimers();
camBusy = false;
stopCalls();
var prev = cur;
cur = step;
if (lineEl) lineEl.textContent = step.line;
railTo(step.station, step, animate);
railFlash(null);
clearOver();
callsEl.hidden = !step.calls;
if (!step.calls) callsEl.innerHTML = '';
var oldChips = syncPanels(step, animate, prev);
showPanels(false, false);
if (step.n !== 12 && step.n !== 13) pressOn = false;
var key = step.press && pressOn ? step.press : step.state;
var stateNow = view.state().key;
var target = cameraTarget(step, sizePanels(step));
var camMs = animate ? ms('--t-camera', 700) : 0;
view.select(step.sel || null);
if (!animate) {
view.camera(target, { ms: 0, free: true, minK: STAGE_MIN_K });
if (stateNow !== key) view.setState(key);
view.highlight(step.hi && step.hi.length ? step.hi : null, { dim: true });
finishStep(step, false);
if (step.calls) showCalls(F.calls.length - 1);
return;
}
camBusy = true;
view.highlight(step.hi && step.hi.length && !step.rows ? step.hi : null, { dim: true });
if (step.rows) rowsIn(step);
view.camera(target, { ms: camMs, free: true, minK: STAGE_MIN_K }).then(function () {
if (version !== renderVersion) return;
camBusy = false;
if (cur !== step) return;
if (stateNow !== key) {
if (step.n === 12 && stateNow === 'p=library&on=') view.transition(key); else view.setState(key);
}
finishStep(step, true);
flyChips(oldChips, step.fly);
if (step.calls) playCalls();
flushResize();
});
}
function rowsIn(step) {
var acc = [];
var seraj = F.steps[1].hi;
acc = acc.concat(seraj);
view.highlight(acc, { dim: true });
step.rows.forEach(function (ids, j) {
at(ms('--t-draw', 240) * (j + 1), function () { acc = acc.concat(ids); view.highlight(acc, { dim: true }); });
});
}


function focalLabels(step) {
var on = phone() && camScale() / baseScale() <= 1.2, keep = {};
if (on) {
(step.hi || []).forEach(function (id) {
var n = IX.node[id];
if (!n) return;
var pi = n.kind === 'paper' ? n.i : n.kind === 'experiment' ? A.experiments[n.i].p : n.kind === 'conclusion' ? A.conclusions[n.i].p : -1;
A.islands.forEach(function (s) { if (pi >= 0 && s.papers.indexOf(pi) >= 0) keep[s.id] = 1; });
});
if (step.cam && step.cam.island) keep[step.cam.island] = 1;

var idle = A.states['p=library&on='];
[step.state, step.press].forEach(function (k) {
var st = k && A.states[k];
if (!st || !idle) return;
for (var i = 0; i < st.c.length; i++) {
if (st.c.charAt(i) === idle.c.charAt(i)) continue;
var pi = A.conclusions[i].p;
A.islands.forEach(function (s) { if (s.papers.indexOf(pi) >= 0) keep[s.id] = 1; });
}
});
var art = document.getElementById('walk-' + step.n), text = art ? art.textContent : '';
A.islands.forEach(function (s) { if (s.label && text.indexOf(s.label) >= 0) keep[s.id] = 1; });
}

if (!focalStyle) { focalStyle = document.createElement('style'); document.head.appendChild(focalStyle); }
focalStyle.textContent = on ? '[data-k="wk-svg"] text.il' + Object.keys(keep).map(function (id) {
return ':not([data-id="i:' + id + '"])';
}).join('') + ' { display: none; }' : '';
}
var focalStyle = null;
function finishStep(step, animate) {
Array.prototype.forEach.call(svg.querySelectorAll('.rl'), function (label) {
label.classList.toggle('show', (step.labels || step.hi || []).indexOf(label.getAttribute('data-for')) >= 0);
});
focalLabels(step);
view.showLabels(step.labels || []);
placePanels(step);
showPanels(true, animate);
if (step.stated) drawStated(step.stated, animate);
if (step.draw) drawTerms(step.draw.map(function (id) { return id; }), animate);
Object.keys(panels).forEach(function (id) {
var el = panels[id];
if (el.classList.contains('pn-card')) {
var flip = el.querySelector('.card-flip');
if (!flip) return;
if (animate && ms('--t-pulse', 360)) { flip.classList.remove('is-back'); at(ms('--t-camera', 700) / 2, function () { flip.classList.add('is-back'); placePanels(cur); }); }
else flip.classList.add('is-back');
}
});
if (step.n === 13) writePress();
}
function writePress() { if (FlowStage.onPress) FlowStage.onPress(pressOn, A.states[pressOn ? cur.press : cur.state]); }
function press(on) {
if (!cur || !cur.press) return;
pressOn = on;
var key = on ? cur.press : cur.state;
if (view.busy() || camBusy || reduced()) view.setState(key); else view.transition(key);
writePress();
}
function resize() {
pendingResize = true;
flushResize();
}
function running() { return camBusy || view.busy() || callTimer !== null; }
function flushResize() {
if (!pendingResize || resizeFrame !== null) return;
resizeFrame = requestAnimationFrame(function () {
resizeFrame = null;
if (running()) { flushResize(); return; }
pendingResize = false;
applyResize();
});
}
function applyResize() {
drawRail();
if (cur) { rail.pos = null; render(cur, { animate: false }); }
}
drawRail();
return {
render: render, press: press, resize: resize, calls: playCalls, stopCalls: stopCalls,
busy: function () { return camBusy || view.busy(); }, view: view, current: function () { return cur; },
running: running,
paintedSupported: function () { return view.paintedSupported(); }
};
}
FB.FlowStage = FlowStage;
})();
