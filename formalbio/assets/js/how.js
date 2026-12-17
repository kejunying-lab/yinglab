(function () {
'use strict';
var DATA = window.FORMALBIO || {}, H = DATA.how;
if (!H || !H.figures) return;
var F = H.figures;
document.documentElement.classList.add('how-js');
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function text(node, value) { if (node && node.textContent !== value) node.textContent = value; }
function enable(fig) { $$('fieldset.fig-ctl', fig).forEach(function (f) { f.disabled = false; }); }
function checked(fig, name) {
return $$('input[name="' + name + '"]', fig).filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
}

(function () {
var fig = $('#fig-coip');
if (!fig || !F.coip) return;
var buttons = $$('button[data-pick]', fig);
function pick(rel) {
buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick') === rel ? 'true' : 'false'); });
$$('.verdict', fig).forEach(function (v) { v.classList.toggle('is-current', v.getAttribute('data-rel') === rel); });
}
buttons.forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-pick')); }); });
pick(F.coip.target);
})();

(function () {
var fig = $('#fig-cert'), C = F.cert;
if (!fig || !C) return;
enable(fig);
function show(id) {
var v = C.variants.filter(function (x) { return x.id === id; })[0];
if (!v) return;
var open = {};
Object.keys(v.open).forEach(function (g) { v.open[g].forEach(function (n) { open[n] = true; }); });
$$('.otag', fig).forEach(function (li) {
li.classList.toggle('is-closed', !li.getAttribute('data-name').split(' ').some(function (n) { return open[n]; }));
});
C.groups.forEach(function (g) {
text($('[data-cg="' + g + '"]', fig), String(v.open[g].length));
text($('[data-cg-requirements="' + g + '"]', fig), String(v.requirements[g]));
});
text($('[data-live="cert"]', fig), v.line);
}
$$('input[name="how-cert-variant"]', fig).forEach(function (i) {
i.addEventListener('change', function () { if (i.checked) show(i.value); });
});
var first = checked(fig, 'how-cert-variant')[0];
if (first) show(first);
})();

(function () {
var fig = $('#fig-terms'), T = F.terms;
if (!fig || !T) return;
enable(fig);
function paint() {
var variant = checked(fig, 'how-terms-variant')[0] || T.default_variant;
var on = checked(fig, 'how-terms-def');
var ids = T.controls.map(function (c) { return c.id; }).filter(function (id) { return on.indexOf(id) >= 0; });
var s = T.states[variant + '|' + ids.join(',')];
if (!s) return;
T.terms.forEach(function (t) {
var el = $('[data-term="' + t.id + '"]', fig);
if (!el) return;
var present = s.present.indexOf(t.id) >= 0, holds = s.holding.indexOf(t.id) >= 0, asserted = ids.indexOf(t.control) >= 0;
el.classList.toggle('is-absent', !present);
el.classList.toggle('is-cut', present && !holds);
$('.rule', el).classList.toggle('is-cut', present && !holds);
var def = $('.prem-def', el);
def.classList.toggle('is-failed', asserted);
text($('.def-state', def), asserted ? 'false' : 'true');
text($('.term-state', el), holds ? 'holds' : 'fails');
});
var disj = $('.disj', fig);
disj.classList.toggle('is-lost', s.letter === 'a');
$('.rule', disj).classList.toggle('is-cut', s.letter === 'a');
text($('[data-live="terms-label"]', fig), s.label);
text($('[data-live="terms"]', fig), s.summary);
}
$$('input', fig).forEach(function (i) { i.addEventListener('change', paint); });
paint();
})();

(function () {
var fig = $('#fig-prop'), P = F.prop;
if (!fig || !P) return;
enable(fig);
function paint() {
var on = checked(fig, 'how-prop');
var ids = P.controls.map(function (c) { return c.id; }).filter(function (id) { return on.indexOf(id) >= 0; });
var s = P.states[ids.join(',')];
if (!s) return;
var failed = {};
P.controls.forEach(function (c) { if (ids.indexOf(c.id) >= 0) failed[c.reagent] = true; });
$$('.chip', fig).forEach(function (c) { c.classList.toggle('is-failed', !!failed[c.getAttribute('data-reagent')]); });
P.order.forEach(function (cid) {
var row = $('.prow[data-c="' + cid + '"]', fig), cl = s.cls[cid];
if (!row || !cl) return;
row.classList.toggle('is-lost', cl.letter === 'a');
text($('[data-cl="' + cid + '"]', row), cl.label);
});
$('.prop-group', fig).classList.toggle('is-lost', !s.prop_holds);
text($('[data-live="prop-state"]', fig), s.prop_text);
text($('[data-live="prop"]', fig), s.summary);
}
$$('input', fig).forEach(function (i) { i.addEventListener('change', paint); });
paint();
})();

(function () {
var fig = $('#fig-wd'), W = F.wd;
if (!fig || !W) return;
enable(fig);
function paint() {
var opt = checked(fig, 'how-wd')[0] || '', s = W.states[opt];
if (!s) return;
W.rows.forEach(function (r) {
var tr = $('tr[data-c="' + r.id + '"]', fig), cl = s.rows[r.id];
if (!tr || !cl) return;
tr.classList.toggle('is-lost', cl.letter === 'a');
text($('[data-cl="' + r.id + '"]', tr), cl.label);
});
var start = $('[data-live="wd-start"]', fig);
if (start.innerHTML !== s.start) start.innerHTML = s.start; 
text($('[data-live="wd"]', fig), s.summary);
}
$$('input', fig).forEach(function (i) { i.addEventListener('change', paint); });
paint();
})();
})();
