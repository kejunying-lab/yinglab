(function () {
'use strict';
var FB = window.FB;
var el = FB.el;
var rel = window.FORMALBIO.relations;
var selected = '';
FB.$$('.rnode').forEach(function (g) {
var r = rel.relations[g.getAttribute('data-rel')];
if (r && r.licensed_by.length) {
g.classList.add('is-licensed');
g.setAttribute('aria-label', g.getAttribute('aria-label') + ', supported by the rules for ' + FB.count(r.licensed_by.length, 'technique'));
}
});


function fit() {
FB.$$('.graph-scroll').forEach(function (box) {
var h = box.querySelector('.sgraph-h');
box.classList.toggle('is-narrow', !!h && parseFloat(h.getAttribute('width')) > box.clientWidth);
});
}
window.addEventListener('resize', fit);
fit();
function sentence(r) {
var parts = [];
var re = /\{([A-Za-z_]+)\}/g, last = 0, m;
while ((m = re.exec(r.sentence))) {
parts.push(r.sentence.slice(last, m.index));
parts.push(FB.code(m[1]));
last = m.index + m[0].length;
}
parts.push(r.sentence.slice(last));
return el('dd', {}, parts);
}
function panelFor(rid) {
var r = rel.relations[rid];
var fam = rel.families.filter(function (f) { return f.id === r.family; })[0];
var rows = [el('dt', { text: 'Family' }), el('dd', {}, [el('a', { href: '#' + r.family, text: FB.words(r.family) })])];
if (fam && fam.pairs.length) rows.push(el('dt', { text: 'Rank' }), el('dd', { text: String(r.rank) }));
if (r.sentence) rows.push(el('dt', { text: 'Sentence form' }), sentence(r));
if (r.roles.length) {
rows.push(el('dt', { text: 'Roles' }), el('dd', {}, r.roles.map(function (a) {
return el('p', {}, [FB.code(a.role), ': ' + (a.required ? 'required' : 'optional') +
(a.multiple ? ', one or more entities' : ', one entity') +
(a.sorts.length ? (a.sorts.length === 1 ? ', of sort ' : ', of sorts ') + a.sorts.join(', ') : '')]);
})));
}
var def = r.definition || r.composition;
if (def) {
rows.push(el('dt', { text: r.definition ? 'Definition' : 'Composition' }), el('dd', {}, Object.keys(def).sort().map(function (k) {
var v = def[k];
return el('p', { text: FB.words(k) + ': ' + (Array.isArray(v) ? v.join(', ') : String(v)) });
})));
}
if (r.incomparable_with.length) {
rows.push(el('dt', { text: 'Incomparable with' }), el('dd', {}, r.incomparable_with.map(function (x, i) {
return el('span', {}, [i ? ', ' : '', el('a', { href: '#' + x }, FB.Words.relationNodes(x))]);
})));
}
var lic = r.licensed_by.length
? el('ul', { class: 'lic-list' }, r.licensed_by.map(function (cid) { return el('li', {}, [FB.contractLink(cid)]); }))
: el('p', { text: 'The current rules do not cover this relation directly.' });
return [el('h3', { text: FB.Words.relation(rid) }), el('p', {}, [FB.code(rid)]), r.gloss ? el('p', { text: r.gloss }) : null, el('dl', {}, rows),
r.licensed_by.length ? el('p', { text: 'Supported by the rules for ' + FB.count(r.licensed_by.length, 'technique') + ':' }) : null, lic];
}
function select(rid, scroll) {
var r = rel.relations[rid];
if (!r) return;
selected = rid;
FB.$$('.rnode').forEach(function (g) {
var on = g.getAttribute('data-rel') === rid;
g.classList.toggle('is-selected', on);
g.setAttribute('aria-pressed', on ? 'true' : 'false');
});
FB.$$('.redge').forEach(function (p) {
p.classList.toggle('is-near', p.getAttribute('data-a') === rid || p.getAttribute('data-b') === rid);
});
var panel = FB.$('.rel-panel[data-family="' + r.family + '"]');
FB.$$('.rel-panel').forEach(function (p) {
if (p !== panel && p.getAttribute('data-filled')) {
FB.clear(p);
p.removeAttribute('data-filled');
}
});
FB.clear(panel);
panelFor(rid).forEach(function (n) { if (n) panel.appendChild(n); });
panel.setAttribute('data-filled', '1');
FB.setHash(rid);
if (scroll) {
var section = document.getElementById(r.family);
if (section) section.scrollIntoView({ block: 'start' });
}
}
document.addEventListener('click', function (e) {
var g = e.target.closest && e.target.closest('.rnode');
if (g) select(g.getAttribute('data-rel'), false);
});
document.addEventListener('keydown', function (e) {
if (e.key !== 'Enter' && e.key !== ' ') return;
var g = e.target.closest && e.target.closest('.rnode');
if (g) { e.preventDefault(); select(g.getAttribute('data-rel'), false); }
});
function fromHash() {
var t = FB.hashToken();
if (t && rel.relations[t] && t !== selected) select(t, true);
else if (t && !rel.relations[t] && !document.getElementById(t)) FB.setHash(selected || '');
}
window.addEventListener('hashchange', fromHash);
fromHash();
})();
