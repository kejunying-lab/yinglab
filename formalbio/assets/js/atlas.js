(function () {
'use strict';
var FB = window.FB, A = (window.FORMALBIO || {}).atlas;
var root = document.querySelector('[data-atlas-root]');
if (!root || !A || !window.d3 || !FB.Net) return;
var svg = root.querySelector('svg.net');
var Net = FB.Net, stateKey = Net.stateKey, parseKey = Net.parseKey;
var resultEl = root.querySelector('[data-k="result"]'), limitEl = root.querySelector('[data-k="limit"]');
var panel = root.querySelector('.net-panel');
var table = root.querySelector('.net-table');
var bylineEl = root.querySelector('.net-byline');
var idleKey = stateKey('library', []);
var controls = {}, single = {};
A.controls.forEach(function (c) {
controls[c.id] = c;
var a = c.args, els = (a.tokens || []).map(function (x) { return 't:' + x; }).concat((a.contracts || []).map(function (x) { return 'k:' + x; }),
(a.conditions || []).map(function (x) { return 'c:' + x; }), (a.defeaters || []).map(function (x) { return 'd:' + x; }));
if (!a.problematic && els.length === 1) single[els[0]] = c.id;
});
var store = FB.createStore({ key: idleKey, sel: null, q: null, job: null, beat: null });
FB.atlasStore = store;
var view = Net.mount(svg, { data: A, layout: 'atlas', phoneCore: true });
FB.atlasView = view;
var userFns = [], hashJobFns = [];

 
function canonical(on) {
var seen = {};
return on.map(function (e) { return single[e] || e; }).filter(function (e) { if (seen[e]) return false; seen[e] = 1; return true; }).sort();
}
var supportReady = null;
function loadSupport() {
if ((window.FORMALBIO || {}).atlasSupport) return Promise.resolve(window.FORMALBIO.atlasSupport);

if (!supportReady) supportReady = (FB.Support ? Promise.resolve() : FB.loadScript(FB.base() + 'assets/js/support.js'))
.then(function () { return FB.loadScript(FB.base() + 'data/atlas.support.js'); })
.then(function () { return window.FORMALBIO.atlasSupport; });
return supportReady;
}


function ensure(key) {
if (A.states[key]) return Promise.resolve(key);
var k = parseKey(key);
return loadSupport().then(function (S) {
var st = FB.Support.evaluate(A, S, k.p, k.on);
st.computed = true;
A.states[key] = st;
return key;
});
}

function words(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function lowerFirst(label) { return label.replace(/^(The|Every|Antibody) /, function (m) { return m.toLowerCase(); }); }
var SUPPORT_WORDS = {};
['u', 'c', 'd', 'a', 'n', '-'].forEach(function (letter) { SUPPORT_WORDS[letter] = FB.Words.support(letter); });
function joinList(items) {
if (items.length < 2) return items.join('');
return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}
function orList(items) { return items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' or ' + items[items.length - 1]; }
function failureLead(on) {
var groups = { Reported: [], Withdrawn: [], Failed: [] };
on.forEach(function (id) {
var kind = controls[id] ? controls[id].kind : id.slice(0, 2);

groups[kind === 'defeater' || kind === 'd:' ? 'Reported' : kind === 'contract' || kind === 'k:' ? 'Withdrawn' : 'Failed'].push(plainName(id));
});
return Object.keys(groups).filter(function (g) { return groups[g].length; }).map(function (g) { return g + ': ' + joinList(groups[g]) + '.'; }).join(' ');
}
function plainName(id) { return elementName(id).replace(/, a what-if$/, ''); }
function elementName(id) {
if (controls[id]) return lowerFirst(controls[id].label);
if (id === 'prob') return 'every line Cellosaurus flags';
var kind = id.slice(0, 2), rest = id.slice(2);
if (kind === 't:') { var t = A.tokens.filter(function (x) { return x.id === rest; })[0]; return t ? t.name + ' (' + t.acc + ')' : rest; }
if (kind === 'k:') { var rule = A.contracts.filter(function (c) { return c.id === rest; })[0]; return 'the rules for ' + FB.Words.title(rest, rule && rule.title || rest) + ' (' + rest + ')'; }
if (kind === 'c:') return 'the condition ' + rest.split('|').slice(1).join('|');
if (kind === 'd:') return 'the known failure ' + rest.split('|').slice(1).join('|');
return id;
}
function ruleTextHTML(text) {
var html = esc(text);
A.contracts.forEach(function (rule) {
var id = esc(rule.id);
html = html.split('(' + id + ')').join('(<code>' + id + '</code>)');
});
return html;
}
function idleLines() {
var result = FB.fill(A.idle_text.result, A.idle_text.fields);


if (window.matchMedia && window.matchMedia('(max-width: 719px), (min-width: 1024px) and (max-width: 1099px)').matches)
result = result.replace(/ and the rules for (\d+) techniques; the core holds the dependency map of (\d+) papers formalized against them\./,
' and the rules for $1 techniques; the core maps $2 formalized papers.');
return { result: result, limit: A.idle_text.limit };
}
 
function stateLines(key) {
var k = parseKey(key), s = A.states[key];
if (!s) return idleLines();
if (!k.on.length) return idleLines();
var unchanged = s.b - s.lost - s.thin - s.chg;
var res = [];
if (s.lost) res.push(words(s.lost, 'loses all support', 'lose all support'));
if (s.thin) res.push(words(s.thin, 'loses a term and keeps support', 'lose a term and keep support'));
if (s.chg) res.push(words(s.chg, 'keeps support with changed assumptions', 'keep support with changed assumptions'));
if (unchanged) res.push(words(unchanged, 'is unchanged', 'are unchanged'));
var counts = (s.b === s.a ? 'stay at ' + s.a : 'go from ' + s.b + ' to ' + s.a) + (res.length ? ': ' + joinList(res) : '') + '.';
var result = failureLead(k.on) + ' Supported conclusions ' + counts;


var short = 'In the selected withdrawal state, supported conclusions ' + counts;
var flagged = k.on.indexOf('prob') >= 0;
var limit = k.on.length === 1 && flagged
? 'formalbio did not find the misidentification; Cellosaurus named it. A failed line leaves a conclusion unestablished, not false.'
: (flagged ? 'formalbio did not find the misidentification; Cellosaurus named it. ' :
'formalbio did not find these failures; the reader enters them. ') +
(k.on.some(function (id) { return controls[id] && controls[id].whatif; }) ? 'MDA-MB-231 is failed here as a what-if; Cellosaurus does not flag it. ' : '') +
'A withdrawal leaves a conclusion unestablished, not false.';
if (k.on.indexOf('c231') >= 0) {


var others = k.on.some(function (id) { return id !== 'c231' && id !== 'prob'; });
var lead = k.on.length === 1 ? 'Failing MDA-MB-231 is a what-if; Cellosaurus does not flag it. ' :
flagged && others ? 'Cellosaurus flags MDA-MB-435, MDA-MB-231 is a what-if, and the reader enters the other failures. ' :
flagged ? 'Cellosaurus flags MDA-MB-435, and MDA-MB-231 is a what-if. ' :
'MDA-MB-231 is a what-if, and the reader enters the other failures. ';


var caveat = controls.c231 && controls.c231.caveat;
if (caveat) {
var shortCaveat = caveat.replace(', not a cost to the paper.', '.');
var phone = window.matchMedia && window.matchMedia('(max-width: 719px)').matches;
if (phone) shortCaveat = shortCaveat.replace(/ on the experiment behind [^,]+,/, ',');
var tightCaveat = caveat.replace(', not a cost to the paper.', '.').replace(/ on the experiment behind [^,]+,/, ',');
limit = k.on.length === 1 ? 'Failing MDA-MB-231 is a what-if. ' + (phone ? shortCaveat : caveat) :
lead + (flagged && others ? tightCaveat : shortCaveat);
} else {
limit = lead + 'A withdrawal leaves a conclusion unestablished, not false.';
}
}
return { result: result, limit: limit, short: short };
}
function writeLines(result, limit, html) {
if (html) {
if (resultEl.innerHTML !== result) resultEl.innerHTML = result;
if (limitEl.innerHTML !== limit) limitEl.innerHTML = limit;
return;
}
var resultHTML = ruleTextHTML(result);
if (resultEl.innerHTML !== resultHTML) resultEl.innerHTML = resultHTML;
if (limitEl.textContent !== limit) limitEl.textContent = limit;
}
function byline(key) {
var k = parseKey(key), s = A.states[key], shown = s ? s.c.replace(/-/g, '').length : A.conclusions.length;
return 'Showing ' + shown + ' of ' + A.conclusions.length + ' conclusions from ' + A.papers.length + ' papers. The site\'s dependency map of the records it serves, EXPLORATORY.';
}

var failButtons = root.querySelectorAll('[data-fail]');
function paintControls(key) {
var k = parseKey(key);
Array.prototype.forEach.call(failButtons, function (b) { b.setAttribute('aria-pressed', String(k.on.indexOf(b.getAttribute('data-fail')) >= 0)); });
}
function userChange() { userFns.forEach(function (fn) { fn(); }); }
function go(key, how) {
var k = parseKey(key);
key = stateKey(k.p, canonical(k.on));
return ensure(key).then(function (key2) {
if (how === 'instant') view.setState(key2); else view.transition(key2);
store.set({ key: key2, q: null }, 'atlas');
return key2;
});
}
function toggle(id) {
var k = parseKey(store.get().key);
id = single[id] || id;
var on = k.on.indexOf(id) >= 0 ? k.on.filter(function (x) { return x !== id; }) : k.on.concat([id]);
userChange();
return go(stateKey(k.p, on), 'transition');
}
Array.prototype.forEach.call(failButtons, function (b) {
b.addEventListener('click', function () { toggle(b.getAttribute('data-fail')); });
});
Array.prototype.forEach.call(root.querySelectorAll('[data-question]'), function (b) {
b.addEventListener('click', function () { userChange(); ask(b.getAttribute('data-question')); closeMenus(); });
});
function ask(id, instant) {
var q = A.questions.filter(function (x) { return x.id === id; })[0];
if (!q) return;
view.setState(q.state);
store.set({ key: q.state, q: id, sel: null }, 'question');
view.highlight(q.hi);
view.camera(q.camera, instant ? { ms: 0 } : undefined);
}
root.querySelector('[data-act="reset"]').addEventListener('click', function () {
userChange();
view.select(null);
view.highlight(null);
view.setState(idleKey);
store.set({ key: idleKey, sel: null, q: null }, 'reset');
view.camera('fit');
closeMenus();
});
var tableBtn = root.querySelector('[data-act="table"]');
tableBtn.addEventListener('click', function () {
var open = table.hidden;

if (!table.firstChild) {
var src = document.querySelector('.first noscript');
if (src) table.innerHTML = src.textContent.replace(/^\s*<div class="net-table-static">|<\/div>\s*$/g, '');
Array.prototype.forEach.call(table.querySelectorAll('tr[data-id]'), function (tr) {
var cell = tr.children[0], button = document.createElement('button');
button.type = 'button'; button.className = 'net-row-sel'; button.textContent = cell.textContent;
cell.textContent = ''; cell.appendChild(button);
});
}
table.hidden = !open;
tableBtn.setAttribute('aria-pressed', String(open));
if (open) paintTable(store.get().key);
});
 
function paintTable(key) {
if (table.hidden) return;
var s = A.states[key], p = parseKey(key).p;
Array.prototype.forEach.call(table.querySelectorAll('tr[data-id]'), function (tr) {
var i = Net.index(A).node[tr.getAttribute('data-id')].i, cells = tr.children;
var st = A.conclusions[i].st[p] || 'none';
cells[2].innerHTML = FB.statusMark(st, conclusionGap(A.conclusions[i])).outerHTML;
cells[3].textContent = SUPPORT_WORDS[s.c.charAt(i)];
tr.classList.toggle('is-sel', store.get().sel === tr.getAttribute('data-id'));
});
}
table.addEventListener('click', function (ev) {
var tr = ev.target.closest('tr[data-id]');
if (tr) {
select(tr.getAttribute('data-id'), true, tr.querySelector('.net-row-sel'));
var heading = panel.querySelector('h3');
if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}
});
root.querySelector('[data-zoom="in"]').addEventListener('click', function () { view.zoomBy(1.6); });
root.querySelector('[data-zoom="out"]').addEventListener('click', function () { view.zoomBy(1 / 1.6); });
root.querySelector('[data-zoom="fit"]').addEventListener('click', function () { view.fit(); });
var zoomSel = root.querySelector('[data-zoom="sel"]');
zoomSel.addEventListener('click', function () { var id = store.get().sel; if (id) view.camera({ nodes: view.neighbourhood(id) }); });
function closeMenus() { Array.prototype.forEach.call(root.querySelectorAll('.net-controls details[open]'), function (d) { d.open = false; }); }
document.addEventListener('click', function (ev) {
Array.prototype.forEach.call(root.querySelectorAll('.net-controls details[open]'), function (d) { if (!d.contains(ev.target)) d.open = false; });
});
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeMenus(); });
 
Array.prototype.forEach.call(root.querySelectorAll('.net-controls details > .net-menu'), function (m) {
var b = document.createElement('button');
b.type = 'button'; b.className = 'menu-close'; b.textContent = 'Close';
b.addEventListener('click', function (ev) {
ev.stopPropagation();
var d = m.parentNode, s = d.querySelector('summary');
d.open = false;
if (s) s.focus();
});
m.insertBefore(b, m.firstChild);
});
 
var moreMenu = root.querySelector('.more-menu .net-menu'), moreCtl = root.querySelector('.more-ctl');
var controlBar = root.querySelector('.net-controls');
var moreItems = Array.prototype.slice.call(moreCtl.children);
function fitBar() {
var narrow = !!(window.matchMedia && window.matchMedia('(max-width: 719px)').matches);
moreItems.forEach(function (e) { moreCtl.appendChild(e); });
controlBar.classList.remove('has-more');
while (moreCtl.lastElementChild && (narrow || controlBar.scrollWidth > controlBar.clientWidth)) {
controlBar.classList.add('has-more');
moreMenu.insertBefore(moreCtl.lastElementChild, moreMenu.firstChild);
}
}
FB.fitBar = fitBar;
fitBar();
if (window.ResizeObserver) new ResizeObserver(fitBar).observe(controlBar);
if (document.fonts) document.fonts.ready.then(fitBar);

var qInput = root.querySelector('#net-q'), qList = root.querySelector('#net-q-list');
var index = [];
A.relations.forEach(function (r) { index.push({ id: 'r:' + r.id, text: FB.Words.relationText(r.id), kind: FB.Words.kind('relation') + ', ' + A.families[r.f].name }); });
A.contracts.forEach(function (c) { index.push({ id: 'k:' + c.id, text: FB.Words.title(c.id, c.title || c.id) + ' (' + c.id + ')', kind: FB.Words.kind('technique'), more: c.title }); });
A.papers.forEach(function (p) { index.push({ id: 'p:' + p.id, text: p.short, kind: FB.Words.kind('paper'), more: p.citation }); });
A.tokens.forEach(function (t) { index.push({ id: 't:' + t.id, text: t.name, kind: FB.Words.kind(t.kind) + (t.kind === 'cell_line' ? ' ' + t.acc : ''), more: t.acc }); });
var hits = [], active = -1;
function search(q) {
q = q.trim().toLowerCase();
if (q.length < 2) return [];
return index.filter(function (e) { return e.text.toLowerCase().indexOf(q) >= 0 || (e.more || '').toLowerCase().indexOf(q) >= 0; })
.sort(function (a, b) { return (a.text.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.text.toLowerCase().indexOf(q) === 0 ? 0 : 1); })
.slice(0, 8);
}
function showHits() {
qList.innerHTML = hits.map(function (h, i) {
return '<li role="option" id="net-q-' + i + '" data-id="' + FB.esc(h.id) + '"' + (i === active ? ' aria-selected="true"' : '') + '>' +
'<span class="h-t">' + FB.esc(h.text) + '</span> <span class="h-k">' + FB.esc(h.kind) + '</span></li>';
}).join('');
qList.hidden = !hits.length;
qInput.setAttribute('aria-expanded', String(!!hits.length));
if (active >= 0) qInput.setAttribute('aria-activedescendant', 'net-q-' + active); else qInput.removeAttribute('aria-activedescendant');
}
function pick(id) {
hits = []; active = -1; showHits();
qInput.value = '';
userChange();
select(id, true);
}
qInput.addEventListener('focus', function () { loadTitles(); });
qInput.addEventListener('input', function () { hits = search(qInput.value); active = hits.length ? 0 : -1; showHits(); });
qInput.addEventListener('keydown', function (ev) {
if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
ev.preventDefault();
if (!hits.length) return;
active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
showHits();
} else if (ev.key === 'Enter') {
ev.preventDefault();
if (hits[active]) pick(hits[active].id);
} else if (ev.key === 'Escape') { hits = []; showHits(); qInput.blur(); }
});
qList.addEventListener('mousedown', function (ev) {
var li = ev.target.closest('li[data-id]');
if (li) { ev.preventDefault(); pick(li.getAttribute('data-id')); }
});
qInput.addEventListener('blur', function () { setTimeout(function () { hits = []; showHits(); }, 120); });
document.addEventListener('keydown', function (ev) {
if (ev.key !== '/' || ev.metaKey || ev.ctrlKey || ev.altKey) return;
var t = ev.target;
if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
var r = root.getBoundingClientRect();
if (r.bottom < 0 || r.top > window.innerHeight) return;
ev.preventDefault();
qInput.focus();
});

function esc(s) { return FB.esc(s); }
 
var titlesReady = null;
function loadTitles() {
if (!titlesReady) titlesReady = FB.loadScript(FB.base() + 'data/atlas.titles.js').then(function () {
var t = (window.FORMALBIO.atlasTitles || {}).titles || [];
A.contracts.forEach(function (c, i) { c.title = t[i] || ''; });
index.forEach(function (e) { if (e.id.indexOf('k:') === 0) { var c = A.contracts.filter(function (c) { return 'k:' + c.id === e.id; })[0] || {}; e.more = c.title; e.text = FB.Words.title(c.id, c.title || c.id) + ' (' + c.id + ')'; } });
});
return titlesReady;
}
function conclusionGap(c) { return c.gap || FB.Words.gapOf(c.st['library'], A.relations[c.r].id, (c.why['library'] || {}).why); }
function ruleHTML(id) { var c = A.contracts.filter(function (r) { return r.id === id; })[0]; return esc(FB.Words.title(id, c && c.title || id)) + ' (<code>' + esc(id) + '</code>)'; }
var BIT = { 'library': 4 };
function failBtn(id, k) {
var cid = single[id] || id, on = k.on.indexOf(cid) >= 0;
return '<button type="button" class="fail" data-panel-fail="' + esc(id) + '" aria-pressed="' + on + '">' +
(on ? 'Restore this element' : 'Fail this element') + '</button>';
}
function certificateHTML(c, p) {
var paper = A.papers[c.p], slug = A.cases[paper.case];
var data = window.FORMALBIO['certificates:' + slug];
if (!data) return '<p class="pk cert-wait" data-cert="' + esc(slug) + '">Loading the certificate</p>';
var rec = null;
Object.keys(data.by_record).forEach(function (r) { if (r.indexOf(paper.id) >= 0 && !/_(equiv|nodiff|noeffect|variant)/.test(r)) rec = rec || r; });
var js = rec && (data.by_record[rec][p] || {})[c.id.split(':').slice(1).join(':')];
if (!js || !js.length) return '';
var out = [];
js.forEach(function (j) {
j.candidates.forEach(function (cand) {
out.push('<li>' + ruleHTML(cand.contract) + ' on <code>' + esc(j.experiment) + '</code>: ' +
words(cand.reportable.length, 'open requirement a record could report', 'open requirements a record could report') + ', ' +
words(cand.unreportable.length, 'outside the control keys of record format 4', 'outside the control keys of record format 4') +
(cand.standing.length ? ', ' + words(cand.standing.length, 'standing assumption', 'standing assumptions') : '') +
(cand.asserted_defeaters.length ? ', ' + words(cand.asserted_defeaters.length, 'reported failure', 'reported failures') : '') + '</li>');
});
});
return out.length ? '<div class="cert"><p class="pk">Certificate</p><ul>' + out.join('') + '</ul></div>' : '';
}
function needCertificates(slug) {
if (window.FORMALBIO['certificates:' + slug]) return;
FB.loadScript(FB.base() + 'data/cases/' + slug + '.certificates.js').then(function () {
if (store.get().sel) showPanel(store.get().sel);
}, function () {   });
}
function termsHTML(ci, k) {
var S = (window.FORMALBIO || {}).atlasSupport, st = A.states[store.get().key], cut = {};
st.x.forEach(function (i) { cut[i] = 1; });
var rows = [];
A.terms.forEach(function (t, ti) {
if (t.n !== ci || !(t.pm & BIT[k.p])) return;
var x = A.experiments[t.xp];
var ds = S ? S.terms[k.p].filter(function (d) { return d.i === ti; }) : [];
var conds = {}, defs = {}, toks = {};
ds.forEach(function (d) { d.c.forEach(function (i) { conds[i] = 1; }); d.d.forEach(function (i) { defs[i] = 1; }); d.t.forEach(function (i) { toks[i] = 1; }); });
var tokList = Object.keys(toks).length ? Object.keys(toks).map(function (i) { return A.tokens[i]; }) : x.t.map(function (i) { return A.tokens[i]; });
var list = function (obj, prefix, label) {
var ids = Object.keys(obj);
if (!ids.length) return '';
return '<details><summary>' + words(ids.length, label, label.indexOf('condition') === 0 ? label.replace(/^condition/, 'conditions') : label + 's') + '</summary><ul class="els">' + ids.map(function (i) {
var name = S.names[i];
return '<li><code>' + esc(name.split('|').slice(1).join('|')) + '</code> ' + failBtn(prefix + name, k) + '</li>';
}).join('') + '</ul></details>';
};
rows.push('<li class="term' + (cut[ti] ? ' is-cut' : '') + '"><p>' + ruleHTML(t.card) + ' on ' + esc(x.label || x.id) +
(cut[ti] ? ', removed' : '') + '</p><ul class="els">' +
tokList.map(function (tk) { return '<li>' + esc(tk.name) + ' <code>' + esc(tk.acc) + '</code> ' + failBtn('t:' + tk.id, k) + '</li>'; }).join('') +
t.k.map(function (ki) { return '<li>' + ruleHTML(A.contracts[ki].id) + ' ' + failBtn('k:' + A.contracts[ki].id, k) + '</li>'; }).join('') +
'</ul>' + (S ? list(conds, 'c:', FB.Words.kind('condition')) + list(defs, 'd:', FB.Words.kind('defeater')) : '') + '</li>');
});
if (!S && rows.length) loadSupport().then(function () { if (store.get().sel) showPanel(store.get().sel); });
if (rows.length) return '<div class="terms"><p class="pk">Terms</p><ul>' + rows.join('') + '</ul></div>';
var c = A.conclusions[ci];
if (c.st[k.p] === 'blocked') return '<p>No term: the rules of a cited technique support the stated relation, but the record reports a known failure those rules name, so the claim is ' + esc(FB.Words.status('blocked')) + ' and nothing in the map supports it.</p>';
var paper = A.papers[c.p], cert = window.FORMALBIO['certificates:' + A.cases[paper.case]], expIds = [];
if (cert) Object.keys(cert.by_record).forEach(function (record) {
if (record.indexOf(paper.id) < 0 || /_(equiv|nodiff|noeffect|variant)/.test(record)) return;
((cert.by_record[record][k.p] || {})[c.id.split(':').slice(1).join(':')] || []).forEach(function (j) { expIds.push(paper.id + ':' + j.experiment); });
});
var cited = uniq(A.experiments.reduce(function (ids, x) { return expIds.indexOf(x.id) >= 0 ? ids.concat(x.k) : ids; }, []));
var names = cited.map(function (ki) { return A.contracts[ki].id; });
var why = Net.reason(A, ci, k.p), detail = why;
if (names.length && (c.why[k.p] || {}).why === 'no_family_license') detail = (names.length === 1 ? 'the rules of the cited technique ' + names[0] + ' cover no relation of the ' :
'none of the cited techniques (' + joinList(names) + ') has rules for the ') + A.families[A.relations[c.r].f].name + ' family';
else if (names.length) detail += ' in ' + joinList(names);
return '<p>' + esc(FB.Words.statusCap(c.st[k.p], conclusionGap(c))) + ': ' + esc(detail || 'no cited technique supports the stated relation') +
', so no term can reach ' + FB.Words.relationHTML(A.relations[c.r].id) + '.</p>';
}
function panelHTML(id) {
var ix = Net.index(A), n = ix.node[id];
if (!n) return '';
if (A.contracts.some(function (c) { return c.title === undefined; })) loadTitles().then(function () { if (store.get().sel === id) showPanel(id); });
var key = store.get().key, k = parseKey(key), s = A.states[key];
var out = ['<button type="button" class="close" data-act="close">Close</button>'];
if (n.kind === 'conclusion') {
var c = A.conclusions[n.i], p = A.papers[c.p], rel = A.relations[c.r], slug = A.cases[p.case];
out.push('<p class="pk">' + esc(FB.Words.kind('conclusion', true)) + ', ' + esc(p.short) + '</p><h3>' + esc(c.text) + '</h3>');
out.push('<dl><dt>States</dt><dd>' + FB.Words.relationHTML(rel.id) + ', rank ' + rel.rank + ' of the ' + esc(A.families[rel.f].name) + ' family</dd>');
out.push('<dt>Status</dt><dd>' + FB.statusMark(c.st['library'], conclusionGap(c)).outerHTML + '</dd>');
out.push('<dt>Support</dt><dd>' + esc(SUPPORT_WORDS[s.c.charAt(n.i)]) + '</dd></dl>');
var why = Net.reason(A, n.i, k.p);
if (why) out.push('<p>' + esc(why.charAt(0).toUpperCase() + why.slice(1)) + '.</p>');
var sets = (A.minimal_sets[k.p] || {})[String(n.i)];
if (sets && sets.length) {
var setName = function (id) { return elementName(id).replace(/, a what-if$/, ''); }, line;
if (sets.length === 1 && sets[0].length === 1) line = 'It loses all support if ' + setName(sets[0][0]) + ' fails.';
else if (sets.length === 1) line = 'It loses all support only if ' + joinList(sets[0].map(setName)) + ' all fail together.';
else line = 'It loses all support if any one of these fails: ' + orList(sets.map(function (set) {
return set.length === 1 ? setName(set[0]) : joinList(set.map(setName)) + ' together';
})) + '.';
out.push('<p>' + ruleTextHTML(line) + '</p>');
}
out.push(termsHTML(n.i, k));
needCertificates(slug);
out.push(certificateHTML(c, k.p));
out.push('<p class="links"><a href="#workflow">Follow this kind of claim through the workflow</a> <a href="cases/' + esc(slug) + '.html">Open the case</a></p>');
if (slug === 'p53-chip') out.push('<p><a href="cases/p53-chip.html#limits">The case page states this limit</a></p>');
out.push('<p class="pk">' + esc(p.citation) + (p.pmid ? ', PMID ' + esc(p.pmid) : '') + '. Read from the ' + esc(p.read || 'record') + '. An agent-written reconstruction, EXPLORATORY.</p>');
if (c.st[k.p] === 'unlicensed') out.push('<p>A judgement concerns the cited techniques and the reported controls, not whether the biology is true.</p>');
} else if (n.kind === 'token') {
var t = A.tokens[n.i];
out.push('<p class="pk">' + FB.Words.kind(t.kind, true) + '</p><h3>' + esc(t.name) + '</h3>');
out.push('<dl><dt>Identifier</dt><dd><code>' + esc(t.acc) + '</code></dd><dt>Row</dt><dd>' +
esc(t.dec === 'resolved' ? 'resolved from Cellosaurus ' + A.versions.cellosaurus : 'agent-asserted') + '</dd>' +
(t.flag ? '<dt>Registry</dt><dd>' + esc(t.words || 'flagged') + (t.iclac.length ? ', ' + esc(t.iclac.join(', ')) : '') + '</dd>' : '') +
'<dt>Papers</dt><dd>' + esc(joinList(uniq(t.exps.map(function (xi) { return A.papers[A.experiments[xi].p].short; })))) + '</dd></dl>');
out.push('<div class="acts">' + failBtn('t:' + t.id, k) + '</div>');
} else if (n.kind === 'contract') {
var cc = A.contracts[n.i];
out.push('<p class="pk">' + esc(FB.Words.kind('technique', true)) + '</p><h3>' + esc(FB.Words.title(cc.id, cc.title || cc.id)) + '</h3><p><code>' + esc(cc.id) + '</code></p>');
var ceil = cc.ceil['library'];
out.push('<dl>' + Object.keys(ceil || {}).map(function (fi) {
return '<dt>' + esc(A.families[+fi].name) + '</dt><dd>strongest claim at rank ' + ceil[fi] + '</dd>';
}).join('') + (cc.n[k.p] ? '<dt>Rules</dt><dd>' + words(cc.n[k.p][0], 'condition', 'conditions') + ', ' + words(cc.n[k.p][1], 'known failure', 'known failures') +
(cc.n[k.p][2] ? ', ' + words(cc.n[k.p][2], 'standing assumption', 'standing assumptions') : '') + '</dd>' : '') + '</dl>');
var lic = ((ix.licOfCon[BIT[k.p]] || {})[n.i] || []).map(function (r) { return A.relations[r].id; });
out.push('<p>Supports ' + (lic.length ? lic.map(function (r) { return FB.Words.relationHTML(r); }).join(', ') : 'no relation') + '.</p>');
out.push('<div class="acts">' + (cc.cited ? failBtn('k:' + cc.id, k) : '') + '<a href="contracts.html#' + esc(cc.id) + '">Open in the library</a></div>');
} else if (n.kind === 'relation') {
var r = A.relations[n.i], f = A.families[r.f];
var licR = ((ix.licOfRel[BIT[k.p]] || {})[n.i] || []).map(function (ki) { return A.contracts[ki].id; });
var ladder = A.relations.filter(function (x) { return x.f === r.f; }).sort(function (a, b) { return a.rank - b.rank || (a.id < b.id ? -1 : 1); });
out.push('<p class="pk">' + esc(FB.Words.kind('relation', true)) + ', ' + esc(f.name) + ' family, rank ' + r.rank + '</p><h3>' + esc(FB.Words.relation(r.id)) + '</h3><p><code>' + esc(r.id) + '</code></p>');
out.push('<ol class="ladder" aria-label="' + esc(f.name) + ' family, weakest first">' + uniq(ladder.map(function (x) { return x.rank; })).map(function (rk) {
return '<li><span class="rk">' + rk + '</span> ' + ladder.filter(function (x) { return x.rank === rk; }).map(function (x) {
return x.id === r.id ? '<strong>' + FB.Words.relationHTML(x.id) + '</strong>' : FB.Words.relationHTML(x.id);
}).join(' ') + '</li>';
}).join('') + '</ol>');
out.push('<p>' + (licR.length ? 'The rules for ' + words(licR.length, 'technique', 'techniques') + ' support it: ' +
licR.map(ruleHTML).join(', ') + '.' :
'The current rules do not cover it, so a claim stating it is not supported whatever technique it cites.') + '</p>');
} else if (n.kind === 'experiment') {
var x = A.experiments[n.i];
out.push('<p class="pk">' + esc(FB.Words.kind('experiment', true)) + ', ' + esc(A.papers[x.p].short) + '</p><h3>' + esc(x.label || x.id) + '</h3>');
out.push('<p>Cites ' + joinList(x.k.map(function (ki) { return ruleHTML(A.contracts[ki].id); })) + '.</p>');
} else if (n.kind === 'paper') {
var pp = A.papers[n.i];
out.push('<p class="pk">' + esc(FB.Words.kind('paper', true)) + '</p><h3>' + esc(pp.citation) + '</h3><p>Read from the ' + esc(pp.read || 'record') + '. ' +
'The record is an agent-written reconstruction, EXPLORATORY.</p><p class="links"><a href="cases/' + esc(A.cases[pp.case]) + '.html">Open the case</a>' +
wholeLink(A.cases[pp.case]) + '</p>');
} else if (n.kind === 'island') {
var isl = A.islands[n.i];
out.push('<p class="pk">Case</p><h3>' + esc(isl.title) + '</h3><p class="links"><a href="cases/' + esc(isl.id) + '.html">Open the case</a>' +
wholeLink(isl.id) + '</p>');
} else {
out.push('<h3>' + esc(Net.describe(A, id, key)) + '</h3>');
}
if (k.on.length) out.push(recomputeHTML(key));
return out.join('');
}
 
function wholeLink(slug) { return slug === 'melk' ? ' <a href="whole.html">Open the 2014 and 2017 papers formalized whole</a>' : ''; }
function uniq(a) { var seen = {}; return a.filter(function (x) { if (seen[x]) return false; seen[x] = 1; return true; }); }
var panelOrigin = null, pickIds = null, selectingOrigin = false;
panel.tabIndex = -1;
function showPanel(id) {
if (!id) { panel.hidden = true; panel.innerHTML = ''; zoomSel.hidden = true; return; }
pickIds = null;
var active = document.activeElement, had = panel.contains(active), attr = null, value, at = 0;
if (had && active !== panel) {
['data-panel-fail', 'data-act', 'href'].some(function (name) {
if (!active.hasAttribute(name)) return false;
attr = name; value = active.getAttribute(name);
at = Array.prototype.filter.call(panel.querySelectorAll('[' + attr + ']'), function (e) { return e.getAttribute(attr) === value; }).indexOf(active);
return true;
});
}
var open = panel.querySelectorAll('details[open]').length;
panel.innerHTML = panelHTML(id);
panel.hidden = false;
zoomSel.hidden = false;
if (open) Array.prototype.forEach.call(panel.querySelectorAll('.terms details'), function (d, i) { if (i < open) d.open = true; });
if (had) {
var matches = attr ? Array.prototype.filter.call(panel.querySelectorAll('[' + attr + ']'), function (e) { return e.getAttribute(attr) === value; }) : [];
(matches[at] || panel).focus({ preventScroll: true });
}
}
function closePanel() { if (store.get().sel) view.select(null); pickIds = null; showPanel(null); }
function dismissPanel() {
var id = store.get().sel || (pickIds && pickIds[0]), origin = panelOrigin;
closePanel(); view.highlight(null); panelOrigin = null;
if (origin && origin.isConnected) origin.focus({ preventScroll: true });
else if (view.focus) view.focus(id);
}
panel.addEventListener('keydown', function (ev) {
if (ev.key !== 'Escape' || panel.hidden) return;
ev.preventDefault(); dismissPanel();
});
panel.addEventListener('click', function (ev) {
if (ev.target.closest('[data-act="close"]')) { dismissPanel(); return; }
if (ev.target.closest('[data-act="pick-zoom"]')) { if (pickIds) view.camera({ nodes: pickIds }); return; }
var choice = ev.target.closest('[data-pick-id]');
if (choice) { select(choice.getAttribute('data-pick-id')); var heading = panel.querySelector('h3'); if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); } return; }
var f = ev.target.closest('[data-panel-fail]');
if (f) { toggle(f.getAttribute('data-panel-fail')); return; }
if (ev.target.closest('[data-act="recompute"]')) recompute();
});
function select(id, camera, origin) {
panelOrigin = origin || null;
selectingOrigin = true;
try { view.select(id); } finally { selectingOrigin = false; }
if (camera && id) view.camera({ nodes: view.neighbourhood(id) });
}
view.on('select', function (e) {
if (!selectingOrigin) panelOrigin = null;
if (store.get().job) userChange();
store.set({ sel: e.id }, 'atlas');
view.highlight(e.id ? view.neighbourhood(e.id) : null);
if (e.id && e.kind === 'island') view.camera({ island: A.islands[Net.index(A).node[e.id].i].id });
});
view.on('pick', function (e) {
userChange(); view.select(null); pickIds = e.ids.slice(); panelOrigin = null;
panel.innerHTML = '<button type="button" class="close" data-act="close">Close</button><h3 tabindex="-1">Nodes under your finger</h3>' +
'<button type="button" class="net-pick" data-act="pick-zoom">Zoom in here</button><ul class="net-picks">' + e.ids.map(function (id) {
var n = Net.index(A).node[id], item = n.kind === 'conclusion' ? A.conclusions[n.i].text : n.kind === 'token' ? A.tokens[n.i].name :
n.kind === 'experiment' ? A.experiments[n.i].label || A.experiments[n.i].id : n.kind === 'paper' ? A.papers[n.i].short : n.kind === 'relation' ? FB.Words.relationText(id.slice(2)) : n.kind === 'contract' ? FB.Words.title(id.slice(2), A.contracts[n.i].title || id.slice(2)) : id.slice(2);
return '<li><button type="button" class="net-pick" data-pick-id="' + esc(id) + '" aria-label="' + esc(Net.describe(A, id, store.get().key)) + '">' +
esc(FB.Words.kind(n.kind === 'contract' ? 'technique' : n.kind === 'token' ? A.tokens[n.i].kind : n.kind, true) + ', ' + item) + '</button></li>';
}).join('') + '</ul>';
panel.hidden = false; zoomSel.hidden = true;
panel.querySelector('h3').focus({ preventScroll: true });
});



function recomputeHTML(key) {
return '<div class="recompute"><button type="button" data-act="recompute">Recompute in this browser</button>' +
'<p class="pk" data-k="rc">' + esc(rcText[key] || 'Loads Python and the formalbio package build of this site, then rebuilds the graph and withdraws the same elements.') + '</p></div>';
}
var rcText = {};
function recompute() {
var key = store.get().key, k = parseKey(key), st = A.states[key];
function say(t) { rcText[key] = t; var e = panel.querySelector('[data-k="rc"]'); if (e) e.textContent = t; }
say('Loading Python and the package build');
var base = FB.base();
var steps = [loadSupport()];
if (!FB.runtime) steps.push(FB.loadScript(base + 'assets/js/runtime.js'));
if (!(window.FORMALBIO || {}).atlasLive) steps.push(FB.loadScript(base + 'data/atlas.live.js'));
Promise.all(steps).then(function () {
if (!document.getElementById('wheel-data')) {
var w = document.createElement('script');
w.id = 'wheel-data';
w.src = base + 'wheels/formalbio_wheel.js';
document.body.appendChild(w);
}
return FB.runtime.start();
}).then(function () {
say('Building the graph and withdrawing');
var live = window.FORMALBIO.atlasLive, a = FB.Support.args(A, k.on);
return FB.runtime.call('case_withdraw', { key: 'atlas-' + k.p, records: live.records, tokens: live.tokens, profile: k.p,
outside_l1: true, withdraw: a });
}).then(function (out) {
if (!out || !out.ok) { say('formalbio stopped: ' + (out && out.error || 'no answer')); return; }
var h = st.computed ? null : st.h;
if (h) say(out.digest === h ? 'formalbio in this browser gives the same report, sha256 ' + out.digest.slice(0, 12) + ', in ' + out.ms + ' ms.' :
'The report differs from the stored one: sha256 ' + out.digest.slice(0, 12) + ' against ' + h.slice(0, 12) + '.');
else {
var summary = out.summary, classes = summary.classifications || {}, differences = [];
[['supported_before', summary.supported_before, st.b], ['supported_after', summary.supported_after, st.a],
['loses_all_support', classes.loses_all_support, st.lost], ['loses_derivation_keeps_support', classes.loses_derivation_keeps_support, st.thin],
['keeps_support_changed_assumptions', classes.keeps_support_changed_assumptions, st.chg]].forEach(function (row) {
if (row[1] !== row[2]) differences.push(row[0] + ': formalbio ' + row[1] + ', page ' + row[2]);
});
say(differences.length ? 'The computed state differs: ' + differences.join('; ') + '.' :
'formalbio in this browser gives the same supported counts and all three classification counts.');
}
}).catch(function (err) { say('Python did not start: ' + (err && err.message || err)); });
}

var lastHash = null;
store.on(function (st, changed) {
if (changed.indexOf('key') >= 0 || changed.indexOf('q') >= 0 || changed.indexOf('job') >= 0) {
paintControls(st.key);
if (!st.job) {
if (st.q) {
var q = A.questions.filter(function (x) { return x.id === st.q; })[0];
writeLines(q.answer, stateLines(st.key).limit);
} else {
var lines = stateLines(st.key);
writeLines(lines.result, lines.limit);

resultEl.removeAttribute('title');
if (lines.short && resultEl.scrollHeight > resultEl.clientHeight + 1) {
resultEl.textContent = lines.short;
resultEl.title = lines.result;
}
}
}
var byCount = bylineEl.querySelector('.by-count');
if (byCount) byCount.textContent = byline(st.key);
paintTable(st.key);
}
if (changed.indexOf('sel') >= 0 || changed.indexOf('key') >= 0) { if (!st.job || st.sel) showPanel(st.sel); paintTable(st.key); }
var k = parseKey(st.key), params = {};
if (st.job) { params.job = st.job; params.beat = st.beat; }
else if (st.q) params.q = st.q;
else {
if (k.on.length) params.on = k.on.join(',');
if (st.sel) params.sel = st.sel;
}
FB.setHashParams(params);
lastHash = window.location.hash;
});
 
function hashParams() {
var out = {};
(window.location.hash || '').replace(/^#/, '').split('&').forEach(function (part) {
var i = part.indexOf('=');
if (i < 1) return;
var key = part.slice(0, i), v = part.slice(i + 1);
try { v = decodeURIComponent(v); } catch (e) { return; }
if (/^[a-z]+$/.test(key) && /^[A-Za-z0-9._~:|,+\/\-]*$/.test(v)) out[key] = v;
});
return out;
}
 
function fromHash() {
if (window.location.hash === lastHash) return;
var h = hashParams();
if (h.job) { hashJobFns.forEach(function (fn) { fn(); }); return; }

if (lastHash !== null) userChange();
if (h.q) { ask(h.q, true); return; }
var on = (h.on || '').split(',').filter(Boolean);
var key = stateKey('library', canonical(on));
var after = function () {
if (h.sel && h.sel !== store.get().sel && Net.index(A).node[h.sel]) {
view.select(h.sel);
if (/^i:/.test(h.sel)) view.camera({ island: h.sel.slice(2) }, { ms: 0 });
else view.camera({ nodes: view.neighbourhood(h.sel) }, { ms: 0 });
}
};
if (key !== store.get().key) ensure(key).then(function (k2) { view.setState(k2); store.set({ key: k2, q: null }, 'hash'); after(); }, after);
else after();
}
window.addEventListener('hashchange', function () { fromHash(); lastHash = window.location.hash; });
 
document.addEventListener('click', function (ev) {
var a = ev.target.closest && ev.target.closest('a[data-island]');
if (!a) return;
ev.preventDefault();
userChange();
root.scrollIntoView({ behavior: FB.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
view.select('i:' + a.getAttribute('data-island'));
});
FB.atlasUI = {
view: view, store: store, data: A, writeLines: writeLines, stateLines: stateLines, go: go, ensure: ensure,
closePanel: closePanel, select: select, elementName: elementName, plainName: plainName, supportWords: SUPPORT_WORDS,
stopSweep: function () {},
onUserChange: function (fn) { userFns.push(fn); },
onHashJob: function (fn) { hashJobFns.push(fn); },
start: function () {
var h = hashParams();
if (!h.job) fromHash();
lastHash = window.location.hash;
paintControls(store.get().key);
}
};
FB.atlasUI.start();


var papers = document.querySelector('.papers');
if (papers && FB.whenNear) FB.whenNear(papers, function () { FB.loadScript(FB.base() + 'assets/js/ledger.js'); }, '150% 0px 150% 0px');


function chain(list) {
return list.reduce(function (p, src) { return p.then(function () { return FB.loadScript(FB.base() + src); }); }, Promise.resolve());
}
var walkSec = document.getElementById('workflow');
if (walkSec && FB.whenNear) {

var walkGo = function () {
FB.styleReady = FB.styleReady || {};
FB.styleReady.flow = FB.loadStyle(FB.base() + 'assets/flow.css');
chain(['assets/js/stage.js', 'assets/js/flow.js']);
};
if (/walk[=-]\d+/.test(window.location.hash)) walkGo(); else FB.whenNear(walkSec, walkGo);
}
var libSec = document.querySelector('[data-lib-home]');
if (libSec && FB.whenNear) FB.whenNear(libSec, function () {
FB.styleReady = FB.styleReady || {};
FB.styleReady.library = FB.loadStyle(FB.base() + 'assets/library.css');
chain(['assets/js/picker.js', 'assets/js/library.js']);
});
})();
