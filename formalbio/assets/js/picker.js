(function () {
'use strict';
var root = typeof window !== 'undefined' ? window : globalThis;
var FB = root.FB = root.FB || {};
var LIBRARY = 'library', PROFILES = [LIBRARY];
var WORDS = { licensable: 'can support', rank_above_ceiling: 'beyond the strongest claim', no_ceiling_in_family: 'no rules for this family',
relation_not_in_licensed_list: "not in the list of relations its rules support" };
function expand(L) {
if (L.__t) return L.__t;
var t = {};
PROFILES.forEach(function (p) {
var R = L.reasons[p], absent = {};
R.absent.forEach(function (ci) { absent[ci] = true; });
t[p] = {
absent: absent,
caps: R.caps.map(function (flat) { var o = {}; for (var i = 0; i < flat.length; i += 2) o[flat[i]] = flat[i + 1]; return o; }),
lic: R.lic.map(function (list) { var o = {}; list.forEach(function (ri) { o[ri] = true; }); return o; })
};
});
Object.defineProperty(L, '__t', { value: t, enumerable: false });
return t;
}
function verdict(L, p, ci, ri) {
var t = expand(L)[LIBRARY], rel = L.relations;
var r = rel[ri], ceiling = Object.prototype.hasOwnProperty.call(t.caps[ci], r.f) ? t.caps[ci][r.f] : null;
var listed = !!t.lic[ci][ri], reason;
if (ceiling === null) reason = 'no_ceiling_in_family';
else if (r.rank > ceiling) reason = 'rank_above_ceiling';
else if (!listed) reason = 'relation_not_in_licensed_list';
else reason = 'licensable';
var licensable = ceiling === null ? [] : Object.keys(t.lic[ci]).map(Number).filter(function (x) {
return rel[x].f === r.f && rel[x].rank <= ceiling;
}).sort(function (a, b) { return rel[b].rank - rel[a].rank || (rel[a].id < rel[b].id ? -1 : rel[a].id > rel[b].id ? 1 : 0); });
return { reason: reason, ceiling: ceiling, candidate: reason === 'licensable', licensable: licensable };
}
 
function licensers(L, p, ri) {
var t = expand(L)[LIBRARY];
return L.contracts.map(function (c, ci) { return ci; }).filter(function (ci) { return !t.absent[ci] && t.lic[ci][ri]; })
.sort(function (a, b) { return L.contracts[a].id < L.contracts[b].id ? -1 : 1; });
}
 
function cliText(L, p, ci, ri) {
p = LIBRARY;
var r = L.relations[ri], v = verdict(L, p, ci, ri);
return r.id + ' (' + L.families[r.f].id + ', rank ' + r.rank + ') under ' + p + '\n' +
'  ' + L.contracts[ci].id + ' ' + v.reason + '; ceiling ' + (v.ceiling === null ? 'None' : v.ceiling) +
'; licensable in the family: ' + (v.licensable.map(function (x) { return L.relations[x].id; }).join(', ') || '-') + '\n';
}


function attach(L) {
var D = (root.FORMALBIO || {}).library_detail;
if (!L || !D || L.__detail) return L;
L.ladders = D.ladders;
L.relations.forEach(function (r, i) { r.g = D.glosses[i]; });
Object.defineProperty(L, '__detail', { value: true, enumerable: false });
return L;
}
FB.Licence = { verdict: verdict, licensers: licensers, cliText: cliText, attach: attach, WORDS: WORDS, PROFILES: PROFILES };
if (!root.document) return;
var NS = 'http://www.w3.org/2000/svg', NODE_H = 24;
function svgEl(tag, attrs, text) {
var e = document.createElementNS(NS, tag);
Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]); });
if (text !== undefined) e.textContent = text;
return e;
}

FB.Ladder = function (box, L, fi, marks, opts) {
marks = marks || {};
opts = opts || {};
attach(L);
var lad = L.ladders && L.ladders[fi], rel = L.relations;
if (!lad || !box) return null;
var lic = {}, above = {};
(marks.lic || []).forEach(function (ri) { lic[ri] = true; });
var maxCeil = null;
(marks.bands || []).forEach(function (b) { maxCeil = maxCeil === null ? b[1] : Math.max(maxCeil, b[1]); });
function draw() {
FB.clear(box);
var wide = opts.form ? opts.form === 'h' : (box.clientWidth || 0) >= lad.h.w || !lad.v.n.length;
var lay = wide ? lad.h : lad.v;
var bandRows = wide ? (marks.bands || []).length : 0;
var extra = wide ? 0 : 64;
var top = wide && lad.ordered ? 0 : 0;
var H = lay.h + (bandRows ? 12 + bandRows * 30 : 0) + top, W = lay.w + extra;
var svg = svgEl('svg', { class: 'ladder ' + (wide ? 'ladder-h' : 'ladder-v'), viewBox: '0 0 ' + W + ' ' + H,
width: W, height: H, role: 'img', 'aria-label': opts.label || ('Relations of the ' + L.families[fi].name + ' family by strength') });
if (wide && lad.ordered) lay.cols.forEach(function (c) { svg.appendChild(svgEl('text', { class: 'rk', x: c[1], y: 14 }, 'rank ' + c[0])); });
var nodeOf = {};
lay.n.forEach(function (n) { nodeOf[n[0]] = n; });
lay.e.forEach(function (e) {
svg.appendChild(svgEl('path', { class: 'le', d: e[2], 'data-a': e[0], 'data-b': e[1] }));
});
lay.n.forEach(function (n) {
var ri = n[0], r = rel[ri];
var cls = 'ln';
if (lic[ri]) cls += ' is-lic';
if (maxCeil !== null && r.rank > maxCeil) cls += ' is-above';
if (marks.stated === ri) cls += ' is-stated';
if (marks.select === ri) cls += ' is-sel';
if (marks.nocapAll) cls += ' is-nocap';
var g = svgEl('g', { class: cls, 'data-r': ri });
g.appendChild(svgEl('rect', { class: 'lb', x: n[1], y: n[2], width: n[3], height: NODE_H, rx: 4 }));
g.appendChild(svgEl('text', { x: n[1] + 8, y: n[2] + 16 }, r.id));
if (!wide) g.appendChild(svgEl('text', { class: 'rk', x: n[1] + n[3] + 8, y: n[2] + 16 }, 'rank ' + r.rank));
if (opts.onPick) {
g.setAttribute('tabindex', '-1');
g.addEventListener('click', function () { opts.onPick(ri); });
}
svg.appendChild(g);
});
if (bandRows) {
var colRight = function (ceiling) {
var x = null;
lay.cols.forEach(function (c) { if (c[0] <= ceiling) x = c[1] + c[2]; });
return x;
};
(marks.bands || []).forEach(function (b, i) {
var y0 = lay.h + 12 + i * 30, x1 = colRight(b[1]);
if (x1 === null) return;
svg.appendChild(svgEl('text', { class: 'bl', x: 8, y: y0 + 10 }, b[0] + ", strongest claim at rank " + b[1]));
svg.appendChild(svgEl('path', { class: 'band', d: 'M8 ' + (y0 + 20) + 'H' + x1 }));
svg.appendChild(svgEl('path', { class: 'band-end', d: 'M' + x1 + ' ' + (y0 + 14) + 'V' + (y0 + 26) }));
});
}
box.appendChild(svg);
box.classList.toggle('is-narrow', !wide);
}
draw();
var ro = window.ResizeObserver ? new ResizeObserver(function () {
var wide = (box.clientWidth || 0) >= lad.h.w;
var shown = box.querySelector('svg');
if (!opts.form && shown && shown.classList.contains('ladder-h') !== wide) draw();
}) : null;
if (ro) ro.observe(box);
return { redraw: draw, destroy: function () { if (ro) ro.disconnect(); } };
};

FB.Combo = function (input, list, items, onPick) {
var open = false, active = -1, shown = [], value = null;
function render(q) {
q = (q || '').toLowerCase().replace(/[\s-]+/g, '_');
shown = items.filter(function (it) { return !q || it.search.indexOf(q) >= 0; }).slice(0, 60);
FB.clear(list);
shown.forEach(function (it, i) {
var li = FB.el('li', { role: 'option', id: input.id + '-o' + i, 'aria-selected': i === active ? 'true' : 'false', class: 'opt' },
[FB.el('code', { text: it.label }), it.note ? FB.el('span', { class: 'opt-n', text: it.note }) : null]);
li.addEventListener('mousedown', function (e) { e.preventDefault(); choose(it); });
list.appendChild(li);
});
if (!shown.length) list.appendChild(FB.el('li', { class: 'opt-none', text: 'No match' }));
}
function setOpen(on) {
open = on;
list.hidden = !on;
input.setAttribute('aria-expanded', on ? 'true' : 'false');
if (!on) { active = -1; input.removeAttribute('aria-activedescendant'); }
}
function choose(it) {
value = it.value;
input.value = it.label;
setOpen(false);
onPick(it.value);
}
function move(d) {
if (!open) { render(input.value === (current() || {}).label ? '' : input.value); setOpen(true); }
if (!shown.length) return;
active = (active + d + shown.length) % shown.length;
Array.prototype.forEach.call(list.children, function (li, i) { li.setAttribute('aria-selected', i === active ? 'true' : 'false'); });
input.setAttribute('aria-activedescendant', input.id + '-o' + active);
var li = list.children[active];
if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
}
function current() { return items.filter(function (it) { return it.value === value; })[0]; }
input.addEventListener('input', function () { active = -1; render(input.value); setOpen(true); });
input.addEventListener('focus', function () { if (input.select) input.select(); });
input.addEventListener('keydown', function (e) {
if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
else if (e.key === 'Enter') { if (open && active >= 0 && shown[active]) { e.preventDefault(); choose(shown[active]); } }
else if (e.key === 'Escape') { setOpen(false); var c = current(); if (c) input.value = c.label; }
});
input.addEventListener('blur', function () { setOpen(false); var c = current(); if (c) input.value = c.label; });
return {
set: function (v) { value = v; var c = current(); input.value = c ? c.label : ''; },
get: function () { return value; }
};
};

function picker(rootEl, L) {
var rel = L.relations, cons = L.contracts;
var ci = {}, ri = {};
cons.forEach(function (c, i) { ci[c.id] = i; });
rel.forEach(function (r, i) { ri[r.id] = i; });
var st = { k: L.presets[0].k, r: L.presets[0].r };
var hp = FB.hashParams();
if (hp.k && hp.k in ci) st.k = ci[hp.k];
if (hp.r && hp.r in ri) st.r = ri[hp.r];
var $ = function (s) { return rootEl.querySelector(s); };
var out = { verdict: $('[data-pk="verdict"]'), cmd: $('[data-pk="cmd"]'), ladder: $('[data-pk="ladder"]'),
cap: $('[data-pk="cap"]'), own: $('[data-pk="own"]'), others: $('[data-pk="others"]'), limit: $('[data-pk="limit"]'),
ownH: $('[data-pk="own-h"]'), othersH: $('[data-pk="others-h"]') };
var kCombo = FB.Combo($('#pk-k'), $('#pk-k-list'), cons.map(function (c, i) {
return { value: i, label: c.id, note: FB.Words.title(c.id, c.title), search: (c.id + ' ' + c.title).toLowerCase().replace(/[\s-]+/g, '_') };
}), function (v) { st.k = v; render(true); });
var rCombo = FB.Combo($('#pk-r'), $('#pk-r-list'), rel.map(function (r, i) {
return { value: i, label: r.id, note: FB.Words.relation(r.id) + ' (' + L.families[r.f].name + ', rank ' + r.rank + ')', search: (r.id + ' ' + r.g + ' ' + L.families[r.f].id).toLowerCase().replace(/[\s-]+/g, '_') };
}), function (v) { st.r = v; render(true); });
rootEl.querySelectorAll('[data-preset]').forEach(function (b) {
b.addEventListener('click', function () {
var pr = L.presets.filter(function (x) { return x.id === b.getAttribute('data-preset'); })[0];
if (!pr) return;
st.k = pr.k; st.r = pr.r;
render(true);
});
});
function codeEl(s) { return FB.el('code', { text: s }); }
function relItem(x) {
return FB.el('li', {}, [FB.el('button', { type: 'button', class: 'pk-rel', 'data-r': x, onclick: function () { st.r = x; render(true); } },
FB.Words.relationNodes(rel[x].id)), FB.el('span', { class: 'pk-rk', text: ' rank ' + rel[x].rank })]);
}
function render(user) {
kCombo.set(st.k); rCombo.set(st.r);
var c = cons[st.k], r = rel[st.r], fam = L.families[r.f], v = verdict(L, LIBRARY, st.k, st.r);
var s = [FB.el('span', { class: 'pk-v pk-v-' + v.reason, text: v.reason === 'rank_above_ceiling' ? "Beyond the strongest claim of " + v.ceiling : WORDS[v.reason].charAt(0).toUpperCase() + WORDS[v.reason].slice(1) }), '. '];
if (v.reason === 'no_ceiling_in_family') s.push(codeEl(c.id), " has no rules for the " + fam.name + " family, so it supports no relation there, and ", FB.Words.relationText(r.id), ' is a ' + fam.name + ' relation of rank ' + r.rank + '.');
else if (v.reason === 'rank_above_ceiling') s.push(FB.Words.relationText(r.id), ' is rank ' + r.rank + ' in the ' + fam.name + ' family and ', codeEl(c.id), ' reaches rank ' + v.ceiling + " there, so a claim formalized as ", FB.Words.relationText(r.id), " and citing it is not supported.");
else if (v.reason === 'relation_not_in_licensed_list') s.push(FB.Words.relationText(r.id), ' is rank ' + r.rank + ", within the strongest claim of " + v.ceiling + ', but ', codeEl(c.id), " does not list it, so it cannot support it alone.");
else {
s.push(codeEl(c.id), ' lists ', FB.Words.relationText(r.id), ' within its ' + fam.name + " strongest claim at rank " + v.ceiling +
', so a record citing it for this relation has a candidate rule, and its status depends on the controls the record reports.');
if (c.n[LIBRARY] && c.n[LIBRARY][2] > 0) s.push(' ' + FB.Words.best());
}
s.push(' ', FB.Words.relationText(r.id), ': ' + r.g);
FB.clear(out.verdict); s.forEach(function (x) { out.verdict.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
FB.clear(out.cmd);
out.cmd.appendChild(codeEl('formalbio explain --contract ' + c.id + ' --relation ' + r.id));
out.cmd.appendChild(document.createTextNode(' prints the same verdict.'));
FB.Ladder(out.ladder, L, r.f, { stated: st.r, lic: v.licensable, bands: v.ceiling === null ? [] : [[c.id, v.ceiling]],
nocapAll: v.ceiling === null }, { label: 'The ' + fam.name + " family by strength, with the strongest claim of " + c.id,
onPick: function (x) { st.r = x; render(true); } });
out.cap.textContent = 'The ' + fam.name + ' family, weakest relation on the left. The outlined relation is the one you picked; filled relations are those ' + c.id +
(v.ceiling === null ? " would support here if it had rules for this family; it has none." : " lists within its strongest claim; the band under the graph runs to that rank.");
FB.clear(out.own);
out.ownH.textContent = 'Relations ' + c.id + ' supports in this family';
if (!v.licensable.length) out.own.appendChild(FB.el('li', { class: 'none', text: v.ceiling === null ? "None, it has no rules for this family" : "None within its strongest claim" }));
v.licensable.slice().reverse().forEach(function (x) { out.own.appendChild(relItem(x)); });
FB.clear(out.others);
var lic = licensers(L, LIBRARY, st.r);
out.othersH.textContent = (lic.length === 1 ? 'The technique that supports ' : lic.length ? 'The ' + lic.length + ' techniques that support ' : 'Techniques that support ') + FB.Words.relationText(r.id);
if (!lic.length) out.others.appendChild(FB.el('li', { class: 'none', text: 'None in the library, so a claim formalized as ' + FB.Words.relationText(r.id) + ' is not supported whatever technique it cites' }));
lic.forEach(function (k) {
out.others.appendChild(FB.el('li', {}, [FB.el('button', { type: 'button', class: 'pk-con', onclick: function () { st.k = k; render(true); } }, [codeEl(cons[k].id)]),
FB.el('span', { class: 'pk-ct', text: ' ' + FB.Words.title(cons[k].id, cons[k].title) })]));
});
out.limit.textContent = v.candidate
? "Support from the rules is not a proof: the status still depends on the controls a record reports and on the standing assumptions of the rules."
: 'This check concerns how the sentence was formalized and the rules of the cited technique, not whether the biology is true.';
if (user) FB.setHashParams({ k: c.id, r: r.id });
}
render(false);
rootEl.classList.add('is-live');
}
function start() {
var L = attach((root.FORMALBIO || {}).library_map);
var el = document.querySelector('[data-picker]');
if (el && L) picker(el, L);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
