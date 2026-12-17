(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO || {};
if (!FB) return;

(function routeHash() {
var hash = window.location.hash;
if (!hash || hash.indexOf('=') < 0 || !FB.CaseModel) return;
var targets = [];
Array.prototype.forEach.call(document.querySelectorAll('[data-bench]'), function (sec) {
var slug = sec.getAttribute('data-bench'), M = FB.CaseModel(slug);
if (!M) return;
var k = M.parseKey(hash);
if (k.any && !k.unknown) targets.push({ slug: slug, section: sec, key: k });
});
try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { return; }
if (!targets.length) return;
document.addEventListener('DOMContentLoaded', function () {
targets.forEach(function (t, i) {
var bench = FB.benches && FB.benches[t.slug];
if (!bench) return;
bench.go(hash.replace(/^#/, ''), { quiet: false });
if (t.key.sel !== null) {
var node = t.section.querySelector('[data-ci="' + t.key.sel + '"]');
if (node) node.click();
}
if (i === 0) (t.section.closest('.tr-sec') || t.section).scrollIntoView({ block: 'start' });
});
});
})();

var root = document.querySelector('[data-trace-reach]'), A = DATA.atlas;
if (!root || !A || !window.d3 || !FB.Net) return;
var Net = FB.Net, svg = root.querySelector('svg[data-role="trace-atlas"]');
Array.prototype.forEach.call(root.querySelectorAll('.tr-stage [hidden], .tr-stage'), function (n) {
if (!n.classList.contains('tr-sel')) n.hidden = false;
});
var view = Net.mount(svg, { data: A, layout: 'atlas' });
var resultEl = root.querySelector('[data-k="result"]'), limitEl = root.querySelector('[data-k="limit"]');
var idleResult = resultEl.innerHTML, idleLimit = limitEl.textContent;
var selEl = root.querySelector('.tr-sel');
var buttons = root.querySelectorAll('[data-fail]');
var controls = {};
A.controls.forEach(function (c) { controls[c.id] = c; });
var islandOf = A.cases.map(function (slug) { return A.islands.filter(function (s) { return s.id === slug; })[0]; });
var on = [];
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function joinList(items) { return items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]; }


function lowerFirst(label) {
return label.replace(/, a what-if$/, '').replace(/^(The|Every|Antibody) /, function (m) { return m.toLowerCase(); });
}
function key() { return Net.stateKey('library', on); }
 
function reached(s) {
var seen = {};
for (var i = 0; i < s.c.length; i++) {
var L = s.c.charAt(i);
if (L === 'a' || L === 'd' || L === 'c') seen[A.papers[A.conclusions[i].p].case] = true;
}
return Object.keys(seen).map(Number).sort(function (a, b) { return a - b; }).map(function (ci) { return islandOf[ci] ? islandOf[ci].label : A.cases[ci]; });
}
function lines(k) {
var s = A.states[k];
if (!on.length || !s) return null;
var unchanged = s.b - s.lost - s.thin - s.chg;
var groups = { Reported: [], Withdrawn: [], Failed: [] };
on.forEach(function (id) {
var kind = controls[id] ? controls[id].kind : id.slice(0, 2);
groups[kind === 'defeater' || kind === 'd:' ? 'Reported' : kind === 'contract' || kind === 'k:' ? 'Withdrawn' : 'Failed'].push(controls[id] ? lowerFirst(controls[id].label) : id);
});
var lead = Object.keys(groups).filter(function (g) { return groups[g].length; }).map(function (g) { return g + ': ' + joinList(groups[g]) + '.'; }).join(' ');
var cases = reached(s);
var res = [];
if (s.lost) res.push(plural(s.lost, 'loses all support', 'lose all support'));
if (s.thin) res.push(plural(s.thin, 'loses a term and keeps support', 'lose a term and keep support'));
if (s.chg) res.push(plural(s.chg, 'keeps support with changed assumptions', 'keep support with changed assumptions'));
if (unchanged) res.push(plural(unchanged, 'is unchanged', 'are unchanged'));
var result = lead + ' Supported conclusions ' + (s.b === s.a ? 'stay at ' + s.a : 'go from ' + s.b + ' to ' + s.a) +
(res.length ? ': ' + joinList(res) : '') + '. ' +
(cases.length ? 'The withdrawal reaches ' + (cases.length === 1 ? 'one case, ' : cases.length + ' cases, ') + joinList(cases) + '.'
: 'It reaches no supported conclusion here.');
var whatif = on.some(function (id) { return controls[id] && controls[id].whatif; });
var flagged = on.indexOf('prob') >= 0;
var limit = on.length === 1 && flagged ?
'formalbio did not find the misidentification; Cellosaurus named it. A failed line leaves a conclusion unestablished, not false.' :
(flagged ? 'formalbio did not find the misidentification; Cellosaurus named it. ' : 'formalbio did not find these failures; the reader enters them. ') +
(whatif ? 'MDA-MB-231 is failed here as a what-if; Cellosaurus does not flag it. ' : '') +
'A withdrawal leaves a conclusion unestablished, not false.';
return { result: result, limit: limit };
}
function write() {
var l = lines(key());
if (!l) { resultEl.innerHTML = idleResult; limitEl.textContent = idleLimit; return; }
resultEl.textContent = l.result;
limitEl.textContent = l.limit;
}
function paintButtons() {
Array.prototype.forEach.call(buttons, function (b) { b.setAttribute('aria-pressed', String(on.indexOf(b.getAttribute('data-fail')) >= 0)); });
}


function lightChanged(k) {
var s = A.states[k];
if (!s || !on.length) { view.highlight(null); return; }
var ids = s.w.slice();
for (var i = 0; i < s.c.length; i++) {
var L = s.c.charAt(i);
if (L === 'a' || L === 'd' || L === 'c') ids.push('n:' + A.conclusions[i].id, 'p:' + A.papers[A.conclusions[i].p].id);
}
view.highlight(ids);
}
function toggle(id) {
on = on.indexOf(id) >= 0 ? on.filter(function (x) { return x !== id; }) : on.concat([id]);
view.highlight(null);
view.transition(key());
paintButtons();
write();
describeSelection();
}
Array.prototype.forEach.call(buttons, function (b) {
b.addEventListener('click', function () { toggle(b.getAttribute('data-fail')); });
});
view.on('state', function (e) { if (e.key === key()) lightChanged(e.key); });
root.querySelector('[data-act="reset"]').addEventListener('click', function () {
on = [];
view.select(null);
view.highlight(null);
view.setState(key());
view.camera('fit');
paintButtons();
write();
});
root.querySelector('[data-zoom="in"]').addEventListener('click', function () { view.zoomBy(1.6); });
root.querySelector('[data-zoom="out"]').addEventListener('click', function () { view.zoomBy(1 / 1.6); });
root.querySelector('[data-zoom="fit"]').addEventListener('click', function () { view.fit(); });

var selected = null;
function controlFor(id) {
if (id.indexOf('t:') === 0) return A.controls.filter(function (c) { return (c.args.tokens || []).indexOf(id.slice(2)) >= 0; })[0];
if (id.indexOf('k:') === 0) return A.controls.filter(function (c) { return (c.args.contracts || []).indexOf(id.slice(2)) >= 0; })[0];
return null;
}
function describeSelection() {
if (!selected) { selEl.hidden = true; selEl.innerHTML = ''; return; }
var text = FB.esc(Net.describe(A, selected, key()));
var c = controlFor(selected), extra = '';
if (c) extra = ' <button type="button" class="quiet" data-sel-fail="' + FB.esc(c.id) + '">' + (on.indexOf(c.id) >= 0 ? 'Restore this element' : 'Fail this element') + '</button>';
if (selected.indexOf('i:') === 0) extra = ' <a href="cases/' + FB.esc(selected.slice(2)) + '.html">Open the case</a>';
selEl.innerHTML = '<span class="tr-sel-k">Selected</span> ' + text + '.' + extra;
selEl.hidden = false;
}
view.on('select', function (e) {
selected = e.id;
if (e.id) view.highlight(view.neighbourhood(e.id)); else lightChanged(key());
describeSelection();
});
selEl.addEventListener('click', function (ev) {
var b = ev.target.closest('[data-sel-fail]');
if (b) toggle(b.getAttribute('data-sel-fail'));
});
paintButtons();
})();
