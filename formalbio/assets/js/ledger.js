(function () {
'use strict';
var FB = window.FB, UI = FB.atlasUI, L = (window.FORMALBIO || {}).ledger;
var sec = document.querySelector('.papers');
if (!UI || !sec) return;
var A = UI.data, store = UI.store, view = UI.view, Net = FB.Net;
var tbody = sec.querySelector('.ledger-table tbody');
var plot = sec.querySelector('.tl-plot');
var NS = 'http://www.w3.org/2000/svg';
var SUP = { u: 'sup-full', c: 'sup-full', d: 'sup-half', a: 'sup-lost', n: 'sup-none', '-': 'sup-none' };
var BIT = { 'library': 4 };
var paperIndex = {};
A.papers.forEach(function (p, i) { paperIndex[p.id] = i; });
var consOf = A.papers.map(function () { return []; });
A.conclusions.forEach(function (c, i) { consOf[c.p].push(i); });

function markClass(i, key) {
var k = Net.parseKey(key), s = A.states[key] || A.states[Net.stateKey(k.p, [])];
return SUP[s.c.charAt(i)] + ' st-' + (A.conclusions[i].st[k.p] || 'none');
}
function markWords(i, key) {
var k = Net.parseKey(key), s = A.states[key];
var why = Net.reason(A, i, k.p);
return A.conclusions[i].text + ', ' + FB.Words.status(A.conclusions[i].st['library'], A.conclusions[i].gap || FB.Words.gapOf(A.conclusions[i].st['library'], A.relations[A.conclusions[i].r].id, (A.conclusions[i].why['library'] || {}).why)) + (why ? ', ' + why : '') + ', ' + UI.supportWords[s.c.charAt(i)];
}
function paint(key) {

Array.prototype.forEach.call(sec.querySelectorAll('[data-id^="n:"]'), function (m) {
var i = Net.index(A).node[m.getAttribute('data-id')].i, w = markWords(i, key);
if (m.tagName.toLowerCase() === 'li' || m.tagName.toLowerCase() === 'span') {
m.className = 'cm ' + markClass(i, key);
m.title = w;
var vh = m.querySelector('.visually-hidden');
if (vh) vh.textContent = w;
} else {
m.setAttribute('class', 'nd con-n ' + markClass(i, key));
var t = m.querySelector('title');
if (t) t.textContent = w;
}
});
var failed = {};
(A.states[key] || { w: [] }).w.forEach(function (w) { failed[w] = 1; });
Array.prototype.forEach.call(sec.querySelectorAll('.lchip[data-id]'), function (c) { c.classList.toggle('is-failed', !!failed[c.getAttribute('data-id')]); });
Array.prototype.forEach.call(sec.querySelectorAll('tr.detail'), function (tr) { fillDetail(tr, +tr.getAttribute('data-i'), key); });
sec.querySelector('[data-k="byline"]').textContent = byline(key);
}
function byline(key) {
var k = Net.parseKey(key), s = A.states[key], shown = s.c.replace(/-/g, '').length;
return 'Showing ' + shown + ' of ' + A.conclusions.length + ' conclusions from ' + A.papers.length + ' papers. The site\'s dependency map of the records it serves, EXPLORATORY.';
}

var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr[data-paper]'));
var atlasCanvas = document.querySelector('.first svg.net'), pendingCamera = null, selectedIsland = null;
var timelineLink = document.createElement('button');
timelineLink.type = 'button'; timelineLink.className = 'tl-show-network'; timelineLink.textContent = 'Show on the network'; timelineLink.hidden = true;
(sec.querySelector('.timeline') || plot.parentNode).appendChild(timelineLink);
function atlasVisible() {
if (!atlasCanvas) return false;
var r = atlasCanvas.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
return cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight;
}
function runPending() {
if (!pendingCamera || !atlasVisible()) return;
var island = pendingCamera; pendingCamera = null;
view.camera({ island: island }); timelineLink.hidden = true;
}
var cameraObserver = window.IntersectionObserver && atlasCanvas ? new IntersectionObserver(function (entries) {
if (entries.some(function (entry) { return entry.isIntersecting; })) runPending();
timelineLink.hidden = !selectedIsland || atlasVisible();
}, { threshold: 0.5 }) : null;
if (cameraObserver) cameraObserver.observe(atlasCanvas);
function clearPending() { pendingCamera = null; }
UI.onUserChange(clearPending);
view.on('select', clearPending);
function showNetwork(island) {
pendingCamera = island || selectedIsland;
var first = document.querySelector('.first');
if (first) first.scrollIntoView({ behavior: FB.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
if (cameraObserver) runPending();
else if (pendingCamera) { view.camera({ island: pendingCamera }, { ms: 0 }); pendingCamera = null; }
}
timelineLink.addEventListener('click', function () { showNetwork(); });
tbody.addEventListener('click', function (ev) {
var button = ev.target.closest('[data-show-network]');
if (button) showNetwork(button.getAttribute('data-show-network'));
});
function selectPaper(pid, from) {
if (!pid) return;
var x = window.scrollX, y = window.scrollY;
UI.select('p:' + pid, false);
var isl = A.islands[A.papers[paperIndex[pid]].case];
selectedIsland = isl.id;
if (atlasVisible()) { pendingCamera = null; view.camera({ island: isl.id }); }
else if (cameraObserver) pendingCamera = isl.id;
else view.camera({ island: isl.id }, { ms: 0 });
timelineLink.hidden = atlasVisible();
if (from !== 'scroll') window.scrollTo(x, y);
}
function markSelected(sel) {
var pid = sel && sel.indexOf('p:') === 0 ? sel.slice(2) : null;
if (sel && sel.indexOf('n:') === 0) pid = A.papers[A.conclusions[Net.index(A).node[sel].i].p].id;
selectedIsland = pid ? A.cases[A.papers[paperIndex[pid]].case] : null;
timelineLink.hidden = !selectedIsland || atlasVisible();
rows.forEach(function (tr) { tr.classList.toggle('is-sel', tr.getAttribute('data-paper') === pid); tr.setAttribute('aria-selected', String(tr.getAttribute('data-paper') === pid)); });
Array.prototype.forEach.call(plot.querySelectorAll('g.col'), function (g) { g.classList.toggle('is-sel', g.getAttribute('data-paper') === pid); });
}
function fillDetail(tr, i, key) {
var k = Net.parseKey(key), p = A.papers[i], slug = A.cases[p.case];
var items = consOf[i].map(function (ci) {
var c = A.conclusions[ci], n = A.terms.filter(function (t) { return t.n === ci && t.pm & BIT[k.p]; }).length;
return '<li><span class="cm ' + markClass(ci, key) + '" aria-hidden="true"></span><span class="cd-t">' + FB.esc(c.text) + '</span>' +
'<span class="cd-s">' + FB.statusMark(c.st['library'], c.gap || FB.Words.gapOf(c.st['library'], A.relations[c.r].id, (c.why['library'] || {}).why)).outerHTML + '; ' + n + ' ' + (n === 1 ? 'term' : 'terms') + '; ' + FB.esc(UI.supportWords[A.states[key].c.charAt(ci)]) + '</span></li>';
});
tr.firstChild.innerHTML = '<ul class="cdetail">' + items.join('') + '</ul><p class="cd-links"><a href="cases/' + FB.esc(slug) +
'.html">Open the case</a> <button type="button" data-show-network="' + FB.esc(slug) + '">Show on the network</button></p>';
}
function toggleRow(tr) {
var next = tr.nextElementSibling, open = next && next.classList.contains('detail');
if (open) { next.remove(); tr.setAttribute('aria-expanded', 'false'); return; }
var i = paperIndex[tr.getAttribute('data-paper')];
var d = document.createElement('tr');
d.className = 'detail';
d.setAttribute('data-i', i);
d.innerHTML = '<td colspan="6"></td>';
tr.parentNode.insertBefore(d, tr.nextSibling);
fillDetail(d, i, store.get().key);
tr.setAttribute('aria-expanded', 'true');
}
rows.forEach(function (tr) {
tr.tabIndex = 0;
tr.setAttribute('aria-expanded', 'false');
tr.addEventListener('click', function (ev) {
if (ev.target.closest('a')) return;
toggleRow(tr);
selectPaper(tr.getAttribute('data-paper'));
});
tr.addEventListener('keydown', function (ev) {
if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleRow(tr); selectPaper(tr.getAttribute('data-paper')); }
});
});
var sortCtl = sec.querySelector('.ledger-controls');
sortCtl.hidden = false;
Array.prototype.forEach.call(sortCtl.querySelectorAll('[data-sort]'), function (b) {
b.addEventListener('click', function () {
var by = b.getAttribute('data-sort');
Array.prototype.forEach.call(sortCtl.querySelectorAll('[data-sort]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
var sorted = rows.slice().sort(function (a, c) {
var ka = by === 'case' ? A.cases.indexOf(a.getAttribute('data-slug')) : 0, kc = by === 'case' ? A.cases.indexOf(c.getAttribute('data-slug')) : 0;
return ka - kc || (+a.getAttribute('data-year')) - (+c.getAttribute('data-year')) || paperIndex[a.getAttribute('data-paper')] - paperIndex[c.getAttribute('data-paper')];
});
sorted.forEach(function (tr) {
var d = tr.nextElementSibling && tr.nextElementSibling.classList.contains('detail') ? tr.nextElementSibling : null;
tbody.appendChild(tr);
if (d) tbody.appendChild(d);
});
});
});

var years = A.papers.map(function (p) { return p.year; });
var rules = (L && L.corrections) || [];
rules.forEach(function (r) { years.push(r.year); });
var y0 = Math.min.apply(null, years), y1 = Math.max.apply(null, years);
function drawTimeline() {
var W = plot.clientWidth || 600, narrow = W < 560;
plot.innerHTML = '';
if (narrow) { drawList(); return; }

var axis = 22, pad = 16;
var x = function (y) { return pad + (y - y0) / Math.max(1, y1 - y0) * (W - 2 * pad - 140); };
var placed = [], ruleRows = [], maxRow = 0, byYear = {};
rules.forEach(function (r) { if ((byYear[r.year] = byYear[r.year] || []).indexOf(r.cite) < 0) byYear[r.year].push(r.cite); });
Object.keys(byYear).sort().forEach(function (yr) {
var rx = Math.round(x(+yr)) + 0.5, r0 = 0;
while (placed.some(function (b) { return b.row >= r0 && rx >= b.x && rx <= b.x + b.w; })) r0++;
byYear[yr].forEach(function (cite) {
var w = cite.length * 6.6 + 8, lx = rx + 4, row = r0;
while (placed.some(function (b) { return b.row === row && lx < b.x + b.w && b.x < lx + w; }) ||
ruleRows.some(function (r) { return r.top <= row && r.x > lx && r.x < lx + w; })) row++;
placed.push({ x: lx, w: w, row: row, cite: cite }); maxRow = Math.max(maxRow, row);
});
ruleRows.push({ x: rx, top: r0 });
});
var top = 13 + maxRow * 18 + 6;
var markRows = Math.max.apply(null, consOf.map(function (ids) { return Math.min(6, ids.length); }));
var H = Math.max(156, 13 + maxRow * 18 + 8 + axis, top + axis + markRows * 14 + 4);
var svg = document.createElementNS(NS, 'svg');
svg.setAttribute('class', 'net tl-svg');
svg.setAttribute('width', W);
svg.setAttribute('height', H);
svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
svg.style.setProperty('--u', '1');
svg.setAttribute('role', 'group');
svg.setAttribute('aria-label', 'Papers by year from ' + y0 + ' to ' + y1 + '; the ledger below lists the same papers');
var g = function (cls) { var e = document.createElementNS(NS, 'g'); if (cls) e.setAttribute('class', cls); svg.appendChild(e); return e; };
var axisG = g('tl-axis');
var base = document.createElementNS(NS, 'path');
base.setAttribute('d', 'M' + pad + ' ' + (H - axis) + 'H' + x(y1));
axisG.appendChild(base);
for (var yr = y0; yr <= y1; yr++) {
var t = document.createElementNS(NS, 'path');
t.setAttribute('d', 'M' + x(yr) + ' ' + (H - axis) + 'v' + ((yr % 5 === 0) ? 6 : 3));
axisG.appendChild(t);
if (yr === y0 || yr === y1 || yr % 5 === 0) {
var tx = document.createElementNS(NS, 'text');
tx.setAttribute('x', x(yr));
tx.setAttribute('y', H - 4);
tx.setAttribute('text-anchor', 'middle');
tx.textContent = yr;
axisG.appendChild(tx);
}
}

var ruleG = g('tl-rules'), paths = document.createElementNS(NS, 'g'), texts = document.createElementNS(NS, 'g');
ruleG.appendChild(paths); ruleG.appendChild(texts);
ruleRows.forEach(function (r) {
var line = document.createElementNS(NS, 'path');
line.setAttribute('d', 'M' + r.x + ' ' + (2 + r.top * 18) + 'V' + (H - axis));
paths.appendChild(line);
});
placed.forEach(function (b) {
var lt = document.createElementNS(NS, 'text');
lt.setAttribute('x', b.x); lt.setAttribute('y', 13 + b.row * 18); lt.textContent = b.cite;
texts.appendChild(lt);
});

var colG = g('tl-cols'), sameYear = {};
var order = A.papers.map(function (p, i) { return i; }).sort(function (a, b) { return A.papers[a].year - A.papers[b].year || a - b; });
var key = store.get().key;
order.forEach(function (i) {
var p = A.papers[i], k = sameYear[p.year] = (sameYear[p.year] || 0) + 1;
var cx = Math.round(x(p.year)) + 9 + (k - 1) * 18;
var col = document.createElementNS(NS, 'g');
col.setAttribute('class', 'col');
col.setAttribute('data-paper', p.id);
col.setAttribute('tabindex', '0');
col.setAttribute('role', 'button');
col.setAttribute('aria-label', p.short + ', ' + consOf[i].length + ' ' + (consOf[i].length === 1 ? 'conclusion' : 'conclusions'));
var hit = document.createElementNS(NS, 'rect');
hit.setAttribute('class', 'hit');
hit.setAttribute('x', cx - 8);
hit.setAttribute('y', top);
hit.setAttribute('width', consOf[i].length > 6 ? 29 : 16);
hit.setAttribute('height', H - axis - top);
col.appendChild(hit);
consOf[i].forEach(function (ci, j) {
var m = document.createElementNS(NS, 'g');
m.setAttribute('data-id', 'n:' + A.conclusions[ci].id);
var colj = Math.floor(j / 6), rowj = j % 6;
m.setAttribute('transform', 'translate(' + (cx + colj * 13) + ' ' + (H - axis - 10 - rowj * 14) + ')');
m.innerHTML = '<title></title><g class="mk"><circle class="ring" r="6.5"/><circle class="disc" r="4"/><path class="half" d="M0 -4A4 4 0 0 0 0 4Z"/></g>';
col.appendChild(m);
});
col.addEventListener('click', function () { selectPaper(p.id); });
col.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectPaper(p.id); } });
col.addEventListener('pointerenter', function () { (view.hoverLight || view.highlight)(view.neighbourhood('p:' + p.id)); });
col.addEventListener('pointerleave', function () { if (view.hoverLight) view.hoverLight(null); else { var s = store.get().sel; view.highlight(s ? view.neighbourhood(s) : null); } });
colG.appendChild(col);
});
plot.appendChild(svg);
paint(key);
markSelected(store.get().sel);
}
 
function drawList() {
var byYear = {};
A.papers.forEach(function (p, i) { (byYear[p.year] = byYear[p.year] || []).push(i); });
var ul = document.createElement('ul');
ul.className = 'tl-list';
Object.keys(byYear).sort().forEach(function (yr) {
var n = byYear[yr].reduce(function (s, i) { return s + consOf[i].length; }, 0);
var li = document.createElement('li');
li.innerHTML = '<button type="button" data-paper="' + FB.esc(A.papers[byYear[yr][0]].id) + '">' + yr + ', ' + n + ' ' + (n === 1 ? 'conclusion' : 'conclusions') + '</button>';
ul.appendChild(li);
});
ul.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-paper]'); if (b) selectPaper(b.getAttribute('data-paper')); });
plot.appendChild(ul);
}
var lastW = 0;
function onResize() { var w = plot.clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w; drawTimeline(); }
if (window.ResizeObserver) new ResizeObserver(onResize).observe(plot); else window.addEventListener('resize', onResize);
onResize();

 
function drawIsland(svg2) {
var slug = svg2.getAttribute('data-island'), ci = A.cases.indexOf(slug), papers = {}, o = [];
if (ci < 0) return;
A.papers.forEach(function (p, i) { if (p.case === ci) papers[i] = 1; });

var vb = svg2.getAttribute('viewBox').split(' ').map(Number);
var u = Math.max(vb[2] / (svg2.clientWidth || 240), vb[3] / (svg2.clientHeight || 200));
svg2.style.setProperty('--u', u.toFixed(3));
var idle = A.states[Net.stateKey('library', [])];
o.push('<g class="wires">');
A.edges.reagent.forEach(function (e) { if (papers[A.experiments[e[1]].p]) o.push('<path class="w rx" d="' + e[2] + '"/>'); });
A.terms.forEach(function (t) { if (papers[A.conclusions[t.n].p] && t.pm & 4) o.push('<path class="w xt" d="' + t.w + '"/>'); });
A.propositions.forEach(function (q) { if (q.n.some(function (m) { return papers[A.conclusions[m].p]; })) o.push('<path class="w qn" d="' + q.w + '"/>'); });
o.push('</g><g class="nodes">');
A.experiments.forEach(function (x2) { if (papers[x2.p]) o.push('<path class="nd exp" d="M' + x2.x + ' ' + x2.y + 'h0"/>'); });
A.tokens.forEach(function (t) {
if (t.cases.indexOf(ci) < 0) return;
o.push('<g class="nd tok" transform="translate(' + t.x + ' ' + t.y + ')"><g class="mk"><path class="hex" d="M0 -4.5L3.9 -2.25L3.9 2.25L0 4.5L-3.9 2.25L-3.9 -2.25Z"/>' +
(t.flag ? '<path class="notch" d="M-2.4 -5.9L2.4 -5.9L2.4 -3.5L-2.4 -3.5Z"/>' : '') + '</g></g>');
});
A.conclusions.forEach(function (c, i) {
if (!papers[c.p]) return;
o.push('<g class="nd con-n ' + SUP[idle.c.charAt(i)] + ' st-' + (c.st['library'] || 'none') + '" transform="translate(' + c.x + ' ' + c.y + ')"><g class="mk">' +
'<circle class="ring" r="6.5"/><circle class="disc" r="4"/><path class="half" d="M0 -4A4 4 0 0 0 0 4Z"/></g></g>');
});
o.push('</g>');
svg2.innerHTML = '<g class="net-core">' + o.join('') + '</g>';
}
Array.prototype.forEach.call(document.querySelectorAll('svg.isl-mini[data-island]'), function (svg2) {
if (FB.whenNear) FB.whenNear(svg2, function () { drawIsland(svg2); }); else drawIsland(svg2);
});
store.on(function (st, changed) {
if (changed.some(function (field) { return ['sel', 'job', 'beat', 'q'].indexOf(field) >= 0; })) clearPending();
if (changed.indexOf('key') >= 0) paint(st.key);
if (changed.indexOf('sel') >= 0) markSelected(st.sel);
});
paint(store.get().key);
})();
