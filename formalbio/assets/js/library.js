(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO = window.FORMALBIO || {};
var NS = 'http://www.w3.org/2000/svg';
var LIBRARY = 'library', BIT = { 'library': 4 };
var LABEL_PX = 11.5;
function codeEl(s) { return FB.el('code', { text: s }); }
function polar(r, ac) { var a = ac / 100 * Math.PI / 180; return [5000 + r * Math.sin(a), 5000 - r * Math.cos(a)]; }
 
function LibraryMap(svg, panel, L, opts) {
opts = opts || {};
var rel = L.relations, cons = L.contracts, fams = L.families;
var store = opts.store || FB.createStore({ sel: null });
var view = FB.Net.mount(svg, { data: L, layout: 'library', interactive: true, hoverHighlight: true });
var ri = {}, ci = {};
rel.forEach(function (r, i) { ri[r.id] = i; });
cons.forEach(function (c, i) { ci[c.id] = i; });
var k = 1, hover = null;



var CH = 6.6, name = rel.map(function (r) { return FB.Words.relation(r.id); });
var rim = svg.querySelector('g.net-rim');
var labels = document.createElementNS(NS, 'g');
labels.setAttribute('class', 'lib-rl');
var labelOf = rel.map(function (r) {
var p = polar(L.frame.r_rel - 120, r.a), deg = r.a / 100, right = deg < 180;
var t = document.createElementNS(NS, 'text');
t.setAttribute('x', p[0].toFixed(0));
t.setAttribute('y', p[1].toFixed(0));
t.setAttribute('text-anchor', right ? 'end' : 'start');
t.setAttribute('dominant-baseline', 'middle');
t.setAttribute('transform', 'rotate(' + (right ? deg - 90 : deg + 90).toFixed(2) + ' ' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + ')');
t.textContent = name[rel.indexOf(r)];
labels.appendChild(t);
return t;
});
rim.appendChild(labels);

var named = L.named || [], priority = rel.map(function (r, i) { return i; }).sort(function (a, b) {
var ap = named.indexOf(rel[a].id), bp = named.indexOf(rel[b].id);
if (ap >= 0 || bp >= 0) return (ap < 0 ? named.length : ap) - (bp < 0 ? named.length : bp);
return rel[a].a - rel[b].a || a - b;
});
function room() {
var u = parseFloat(getComputedStyle(labels).getPropertyValue('--u')) || 10200 / Math.min(svg.clientWidth || 1, svg.clientHeight || 1) / k;
var R = (L.frame.r_rel - 120) / u;
if (window.innerWidth < 720 && k < 1.5) return {};
function placeAt(radius, pool) {
var open = {}, placed = [];
priority.forEach(function (i) {
if (pool && !pool[i]) return;
var r = rel[i];
if (name[i].length * CH + 4 > 0.7 * radius) return;
var clears = placed.every(function (j) {
var angle = Math.abs(r.a - rel[j].a) / 100;
angle = Math.min(angle, 360 - angle) * Math.PI / 180;
var len = Math.min(name[j].length, name[i].length) * CH + 4;
return angle * Math.max(0, radius - len) >= LABEL_PX;
});
if (clears) { open[i] = true; placed.push(i); }
});
return open;
}
if (k >= 1.5) return placeAt(R);

var wrap = svg.closest('.wrap'), style = wrap && getComputedStyle(wrap);
var content = wrap ? wrap.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) : svg.clientWidth;
var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
var head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head-h')) || 56;
var diameter = window.innerWidth > 1100 ? Math.min(content - 24 * rem - 32,
Math.max(600, Math.min(900, window.innerHeight - head - 64))) : Math.min(45 * rem, content);
return placeAt(R, placeAt((L.frame.r_rel - 120) * diameter / 10200));
}
function paintLabels() {
var sel = store.get().sel, fits = room();
var focus = hover && hover.indexOf('r:') === 0 ? ri[hover.slice(2)] :
sel && sel.indexOf('r:') === 0 ? ri[sel.slice(2)] : null;
rel.forEach(function (r, i) {
var on = !!fits[i] || i === focus;

if (on && focus !== null && i !== focus) {
var a = Math.abs(r.a - rel[focus].a) / 100;
var u = parseFloat(getComputedStyle(labels).getPropertyValue('--u')) || 1;
var radius = (L.frame.r_rel - 120) / u;
on = Math.min(a, 360 - a) * Math.PI / 180 *
Math.max(0, radius - Math.min(name[i].length, name[focus].length) * CH - 4) >= LABEL_PX;
}
labelOf[i].classList.toggle('show', on);
labelOf[i].classList.toggle('lit', i === focus);
labelOf[i].classList.toggle('dim', focus !== null && i !== focus);
});
}

var hoverLine = FB.el('p', { class: 'lib-hover', 'aria-hidden': 'true' });
var body = FB.el('div', { class: 'lib-body' });
var intro = Array.prototype.slice.call(panel.childNodes);
panel.insertBefore(hoverLine, panel.firstChild);
function relationPanel(i) {
var p = LIBRARY, r = rel[i], f = fams[r.f], lic = FB.Licence.licensers(L, p, i);
var out = [FB.el('h3', { id: panel.id + '-h' }, FB.Words.relationNodes(r.id)),
FB.el('p', { class: 'lp-g', text: r.g }),
FB.el('p', { class: 'lp-m', text: 'Rank ' + r.rank + ' of the ' + f.name + ' family. ' + (lic.length ? (lic.length === 1 ? 'The rules for one technique support it.' : 'The rules for ' + lic.length + ' techniques support it.') : 'The current rules do not cover it, so a claim stating it is not supported whatever technique it cites.') })];
if (lic.length) {
out.push(FB.el('ul', { class: 'lp-list' }, lic.map(function (x) {
return FB.el('li', {}, [FB.el('button', { type: 'button', class: 'lp-pick', onclick: function () { select('k:' + cons[x].id, true); } }, [codeEl(cons[x].id)]),
FB.el('span', { class: 'lp-t', text: ' ' + FB.Words.title(cons[x].id, cons[x].title) })]);
})));
}
var box = FB.el('div', { class: 'ladder-box lp-ladder' });
out.push(FB.el('p', { class: 'lp-sub', text: 'The ' + f.name + ' family by strength' }), box);
var anyLic = rel.map(function (x, j) { return j; }).filter(function (j) { return rel[j].f === r.f && FB.Licence.licensers(L, p, j).length; });
return { nodes: out, ladder: function () { FB.Ladder(box, L, r.f, { select: i, stated: i, lic: anyLic }, { label: 'The ' + f.name + ' family by strength, ' + FB.Words.relationText(r.id) + ' outlined' }); } };
}
function contractPanel(x) {
var p = LIBRARY, c = cons[x], t = FB.Licence;
var absent = L.reasons[p].absent.indexOf(x) >= 0;
var caps = L.reasons[p].caps[x], lics = L.reasons[p].lic[x];
var out = [FB.el('h3', { id: panel.id + '-h', text: FB.Words.title(c.id, c.title) }), FB.el('p', { class: 'lp-g' }, [codeEl(c.id)])];
if (absent) {
out.push(FB.el('p', { class: 'lp-m', text: 'These rules are not in the library.' }));
return { nodes: out, ladder: function () {} };
}
var rows = [];
for (var i = 0; i < caps.length; i += 2) {
var fi = caps[i], ceil = caps[i + 1];
var inFam = lics.filter(function (r) { return rel[r].f === fi; }).sort(function (a, b) { return rel[a].rank - rel[b].rank; });
rows.push(FB.el('li', {}, [FB.el('span', { class: 'lp-fam', text: fams[fi].name + ', strongest claim at rank ' + ceil }), ' ',
FB.el('span', { class: 'lp-rels' }, inFam.map(function (r, j) {
return FB.el('button', { type: 'button', class: 'lp-pick', onclick: function () { select('r:' + rel[r].id, true); } }, FB.Words.relationNodes(rel[r].id));
}))]));
}
var n = c.n[p] || [0, 0, 0];
out.push(FB.el('p', { class: 'lp-m', text: 'It supports ' + lics.length + (lics.length === 1 ? ' relation' : ' relations') + ' in ' + (caps.length / 2) + (caps.length === 2 ? ' family' : ' families') + '. Its rules name ' + n[0] + (n[0] === 1 ? ' condition, ' : ' conditions, ') + n[1] + (n[1] === 1 ? ' known failure and ' : ' known failures and ') + n[2] + (n[2] === 1 ? ' standing assumption.' : ' standing assumptions.') }),
FB.el('ul', { class: 'lp-fams' }, rows));
if (c.cases && c.cases.length) out.push(FB.el('p', { class: 'lp-m' }, ['Cited by the records of ' + (c.cases.length === 1 ? 'one case: ' : c.cases.length + ' cases: '),
FB.el('span', {}, c.cases.map(function (s, j) { return FB.el('a', { href: 'cases/' + s + '.html' }, [(j ? ', ' : '') + s]); }))]));
out.push(FB.el('p', { class: 'lp-acts' }, [FB.el('a', { href: 'contracts.html#' + c.id, text: 'Open its rules' }), ' ',
FB.el('a', { href: 'check.html#k=' + c.id + '&r=' + rel[lics[lics.length - 1] !== undefined ? lics[0] : 0].id, text: 'Check it against a relation' })]));
return { nodes: out, ladder: function () {} };
}
function fillPanel() {
var sel = store.get().sel;
FB.clear(body);
if (!sel) {
if (body.parentNode) body.remove();
intro.forEach(function (n) { if (!n.parentNode) panel.appendChild(n); });
return;
}
intro.forEach(function (n) { if (n.parentNode) n.remove(); });
if (!body.parentNode) panel.appendChild(body);
var made = sel.indexOf('r:') === 0 ? relationPanel(ri[sel.slice(2)]) : contractPanel(ci[sel.slice(2)]);
made.nodes.forEach(function (n) { body.appendChild(n); });
made.ladder();
}
function hoverText(id) {
if (!id) return '';
var p = LIBRARY;
if (id.indexOf('r:') === 0) {
var i = ri[id.slice(2)], n = FB.Licence.licensers(L, p, i).length;
return FB.Words.relationText(rel[i].id) + ', rank ' + rel[i].rank + ' of ' + fams[rel[i].f].name + ', ' + (n ? (n === 1 ? 'the rules for one technique support it' : 'the rules for ' + n + ' techniques support it') : 'the current rules do not cover it');
}
if (id.indexOf('k:') === 0) {
var x = ci[id.slice(2)], caps = L.reasons[p].caps[x], parts = [];
for (var j = 0; j < caps.length; j += 2) parts.push(fams[caps[j]].name + ' ' + caps[j + 1]);
return cons[x].id + ', strongest claims ' + (parts.join(', ') || 'none');
}
if (id.indexOf('f:') === 0) return fams[+FB.Net.index(L).node[id].i].name + ' family';
return '';
}
function sector(fi) {
var nodes = view.neighbourhood('f:' + fams[fi].id);
view.camera({ nodes: nodes }, { minK: 1.5 });
}
function select(id) {
store.set({ sel: id || null }, 'map');
if (id && id.indexOf('r:') === 0) sector(rel[ri[id.slice(2)]].f);
}
view.on('hover', function (e) {
hover = e.id && (e.kind === 'relation' || e.kind === 'contract') ? e.id : null;
hoverLine.textContent = hoverText(hover);
if (hover && hover.indexOf('k:') === 0) view.overlay([{ ceil: hover }, { halo: hover }]);
else view.overlay(null);
paintLabels();
});
view.on('select', function (e) {
var id = e.id && (e.kind === 'relation' || e.kind === 'contract') ? e.id : null;
if (e.id && e.kind === 'family') { sector(+FB.Net.index(L).node[e.id].i); return; }
if (store.get().sel !== id) store.set({ sel: id }, 'net');
if (id && id.indexOf('r:') === 0) sector(rel[ri[id.slice(2)]].f);
});
view.on('zoom', function (e) { k = e.k; paintLabels(); });
view.on('camera', function (e) { k = e.k; paintLabels(); });
store.on(function (s, changed, source) {
if (changed.indexOf('sel') >= 0 && source !== 'net') {
view.select(s.sel);
view.highlight(s.sel ? view.neighbourhood(s.sel) : null);
}
fillPanel();
paintLabels();
});
if (window.ResizeObserver) new ResizeObserver(paintLabels).observe(svg);
var s0 = store.get();
if (s0.sel) { view.select(s0.sel); view.highlight(view.neighbourhood(s0.sel)); }
fillPanel();
paintLabels();
svg.classList.add('is-live');
return { view: view, store: store, select: select };
}

function searchItems(L) {
return L.contracts.map(function (c) { return { value: 'k:' + c.id, label: c.id, note: FB.Words.title(c.id, c.title), search: (c.id + ' ' + c.title).toLowerCase().replace(/[\s-]+/g, '_') }; })
.concat(L.relations.map(function (r) { return { value: 'r:' + r.id, label: r.id, note: L.families[r.f].name + ', rank ' + r.rank, search: (r.id + ' ' + r.g).toLowerCase().replace(/[\s-]+/g, '_') }; }));
}
function familyList(root, L, store, map) {
root.querySelectorAll('details.fam').forEach(function (d) {
var fi = +d.getAttribute('data-fam'), box = d.querySelector('[data-ladder-f]');
d.addEventListener('toggle', function () {
if (!d.open || box.firstChild) return;
var p = LIBRARY;
var lic = L.relations.map(function (r, j) { return j; }).filter(function (j) { return L.relations[j].f === fi && FB.Licence.licensers(L, p, j).length; });
FB.Ladder(box, L, fi, { lic: lic }, { label: 'The ' + L.families[fi].name + ' family by strength' });
});
d.querySelectorAll('li[data-rel]').forEach(function (li) {
li.classList.add('is-pick');
li.addEventListener('click', function (e) {
if (e.target.closest('a')) return;
map.select('r:' + L.relations[+li.getAttribute('data-rel')].id, true);
});
});
});
}
function ceilings(root, L, store) {
var out = root.querySelector('[data-ceilings]'), input = root.querySelector('#ceil-k');
var ci = {};
L.contracts.forEach(function (c, i) { ci[c.id] = i; });
var current = L.default_contract;
var combo = FB.Combo(input, root.querySelector('#ceil-k-list'), L.contracts.map(function (c, i) {
return { value: i, label: c.id, note: FB.Words.title(c.id, c.title), search: (c.id + ' ' + c.title).toLowerCase().replace(/[\s-]+/g, '_') };
}), function (v) { current = v; render(); });
function render() {
combo.set(current);
var p = LIBRARY, c = L.contracts[current];
FB.clear(out);
if (L.reasons[p].absent.indexOf(current) >= 0) { out.appendChild(FB.el('p', { text: 'These rules are not in the library.' })); return; }
var caps = L.reasons[p].caps[current], lics = L.reasons[p].lic[current], n = c.n[p] || [0, 0, 0];
out.appendChild(FB.el('p', { class: 'ceil-lead' }, [codeEl(c.id), ' ' + FB.Words.title(c.id, c.title) + '. Its strongest claim is set in ' + (caps.length === 2 ? 'one family' : (caps.length / 2) + ' families') +
' and names ' + n[0] + (n[0] === 1 ? ' condition, ' : ' conditions, ') + n[1] + (n[1] === 1 ? ' known failure and ' : ' known failures and ') + n[2] + (n[2] === 1 ? ' standing assumption.' : ' standing assumptions.')]));
for (var i = 0; i < caps.length; i += 2) {
var fi = caps[i], ceil = caps[i + 1], box = FB.el('div', { class: 'ladder-box' });
var lic = lics.filter(function (r) { return L.relations[r].f === fi; });
var above = L.relations.filter(function (r) { return r.f === fi && r.rank > ceil; }).length;
out.appendChild(FB.el('figure', { class: 'ceil-fam' }, [box, FB.el('figcaption', { text: 'The ' + L.families[fi].name + ' family by strength. ' + c.id + ' lists ' + lic.length + (lic.length === 1 ? ' relation' : ' relations') + ' at or below rank ' + ceil +
(above ? '; ' + above + (above === 1 ? ' relation sits' : ' relations sit') + ' beyond the strongest claim.' : ', the strongest rank of the family.') })]));
FB.Ladder(box, L, fi, { lic: lic, bands: [[c.id, ceil]] }, { label: 'The ' + L.families[fi].name + ' family by strength with the strongest claim of ' + c.id });
}
}
store.on(function (s, changed) {
if (changed.indexOf('sel') >= 0 && s.sel && s.sel.indexOf('k:') === 0 && s.sel.slice(2) in ci) { current = ci[s.sel.slice(2)]; render(); }
});
var s0 = store.get();
if (s0.sel && s0.sel.indexOf('k:') === 0 && s0.sel.slice(2) in ci) current = ci[s0.sel.slice(2)];
render();
}


function caseClaims(root, L) {
var svg = root.querySelector('#claims-net'), btn = root.querySelector('[data-place]'), note = root.querySelector('.claims-note');
if (!svg) return;
FB.whenNear(svg, function () {
FB.loadScript(FB.base() + 'data/atlas.js', 'atlas-data').then(function () {
var A = DATA.atlas;
if (!A) return;
var view = FB.Net.mount(svg, { data: A, layout: 'atlas', interactive: true });
var group = null, placed = false;
var details = root.querySelector('[data-claims-details]');
view.on('select', function (e) {
if (!details) return;
FB.clear(details);
var node = e.id && FB.Net.index(A).node[e.id];
if (!node || node.kind !== 'conclusion') {
details.appendChild(FB.el('p', { text: 'Select a conclusion to read its record and support.' }));
return;
}
var c = A.conclusions[node.i], paper = A.papers[c.p], relation = A.relations[c.r];
details.appendChild(FB.el('h3', { text: c.text }));
details.appendChild(FB.el('p', { text: paper.short + ', an agent-written reconstruction, EXPLORATORY.' }));
details.appendChild(FB.el('p', {}, [FB.Words.relationText(relation.id), relation.g ? ': ' + relation.g : '']));
details.appendChild(FB.el('p', { text: FB.Words.status(c.st[LIBRARY], c.gap || FB.Words.gapOf(c.st[LIBRARY], relation.id, (c.why || {})[LIBRARY])) + '.' }));
var contracts = {};
A.terms.forEach(function (t) { if (t.n === node.i && t.pm & BIT['library']) t.k.forEach(function (ki) { contracts[A.contracts[ki].id] = true; }); });
var ids = Object.keys(contracts);
details.appendChild(FB.el('p', { text: ids.length ? 'Support runs through ' + ids.join(', ') + '.' :
c.st['library'] === 'blocked' ? 'The rules of a cited technique support this relation, but the record reports a known failure they name.' : 'No cited technique supports this relation.' }));
details.appendChild(FB.el('a', { href: 'cases/' + A.cases[paper.case] + '.html', text: 'Open the case' }));
});
function terms() {
var g = document.createElementNS(NS, 'g');
g.setAttribute('class', 'map-terms');
var lic = {};
A.edges.licence.forEach(function (e) { lic[e[0] + ':' + e[1]] = e[3]; });
A.terms.forEach(function (t) {
if (!(t.pm & BIT['library'])) return;
var x = A.experiments[t.xp], c = A.conclusions[t.n], k = t.k[0], kc = A.contracts[k];
var seg = lic[k + ':' + c.r], to = A.layouts.map.n[t.n];
if (!seg || !to) return;
var pull = polar(A.frame.r_con - 700, kc.a);
var d = 'M' + x.x + ' ' + x.y + 'C' + x.x + ' ' + x.y + ' ' + Math.round(pull[0]) + ' ' + Math.round(pull[1]) + ' ' + kc.x + ' ' + kc.y +
seg.replace(/^M[-\d.]+ [-\d.]+/, '') + 'L' + to[0] + ' ' + to[1];
var p = document.createElementNS(NS, 'path');
p.setAttribute('d', d);
g.appendChild(p);
});
return g;
}
function place(on) {
placed = on;
btn.setAttribute('aria-pressed', on ? 'true' : 'false');
view.setLayout(on ? 'map' : 'atlas');
if (group) { group.remove(); group = null; }
if (on) {
group = terms();
svg.querySelector('g.net-cam').insertBefore(group, svg.querySelector('g.net-over'));
var wait = FB.ms('--t-morph'), draw = FB.ms('--t-draw') || 240;
if (wait && !FB.reducedMotion()) {
Array.prototype.forEach.call(group.querySelectorAll('path'), function (p) {
if (!p.animate || !p.getTotalLength) return;
var matrix = p.getScreenCTM();
if (!matrix) return;
var len = p.getTotalLength() * Math.sqrt(matrix.a * matrix.a + matrix.b * matrix.b);
p.style.strokeDasharray = len + ' ' + len;
p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: draw, delay: wait, easing: 'ease-out', fill: 'both' })
.onfinish = function () { p.style.strokeDasharray = ''; };
});
}
}
}
var wide = window.matchMedia ? window.matchMedia('(min-width: 720px)') : { matches: true };
function gate() { btn.disabled = !wide.matches; if (note) note.hidden = wide.matches; if (!wide.matches && placed) place(false); }
if (wide.addEventListener) wide.addEventListener('change', gate);
gate();
btn.addEventListener('click', function () { place(!placed); });
});
});
}
 
function edgeCue(box) {
if (!box) return;
function upd() {
box.classList.toggle('is-more-below', box.scrollHeight - box.scrollTop - box.clientHeight > 2);
box.classList.toggle('is-more-above', box.scrollTop > 2);
}
box.addEventListener('scroll', upd, { passive: true });
if (window.MutationObserver) new MutationObserver(upd).observe(box, { childList: true, subtree: true, characterData: true });
if (window.ResizeObserver) new ResizeObserver(upd).observe(box);
upd();
}
function libraryPage(L) {
var hp = FB.hashParams();
var sel = hp.sel && FB.Net.index(L).node[hp.sel] && /^(r|k):/.test(hp.sel) ? hp.sel : null;
var store = FB.createStore({ sel: sel });
var map = LibraryMap(document.getElementById('lib-net'), document.getElementById('lib-panel'), L, { store: store, full: true });
edgeCue(document.getElementById('lib-panel'));
var zoom = document.querySelector('.lib-zoom');
if (zoom) {
zoom.hidden = false;
zoom.addEventListener('click', function (e) {
var b = e.target.closest('button');
if (!b) return;
var z = b.getAttribute('data-zoom');
if (z === 'in') map.view.zoomBy(1.5); else if (z === 'out') map.view.zoomBy(1 / 1.5); else map.view.fit();
});
}
FB.Combo(document.getElementById('lib-q'), document.getElementById('lib-q-list'), searchItems(L), function (v) { map.select(v, true); });
familyList(document, L, store, map);
ceilings(document.getElementById('ceilings'), L, store);
caseClaims(document.getElementById('claims'), L);
store.on(function (s) { FB.setHashParams({ sel: s.sel }); });
}
function homeSection(sec) {
var svg = sec.querySelector('svg.lib-net'), panel = sec.querySelector('.lib-panel');
FB.whenNear(sec, function () {
var go = function () { if (DATA.library_map) LibraryMap(svg, panel, FB.Licence.attach(DATA.library_map), { full: false }); };
Promise.all([FB.loadScript(FB.base() + 'data/library_map.js', 'library-map-data'),
FB.loadScript(FB.base() + 'data/library_detail.js', 'library-detail-data'),
FB.styleReady && FB.styleReady.library]).then(go);
});
}
function start() {
if (!FB.Net || !window.d3) return;
var home = document.querySelector('[data-lib-home]');
if (home) homeSection(home);
if (document.querySelector('[data-lib-map]') && DATA.library_map) libraryPage(FB.Licence.attach(DATA.library_map));
}
FB.LibraryMap = LibraryMap;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
