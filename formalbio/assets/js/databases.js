(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO || {};
var D = DATA.databases;
var root = document.getElementById('lookup');
if (!FB || !D || !root) return;
var el = FB.el;
var T = null, lowLabels = null, ruleIds = Object.keys(D.rules).sort(), termIndex = null;
var controls = root.querySelector('.db-controls'), noscript = root.querySelector('.db-noscript');
var input = document.getElementById('db-q'), qlabel = document.getElementById('db-q-label');
var countLine = document.getElementById('db-count'), list = document.getElementById('db-matches');
var out = document.getElementById('db-result'), said = document.getElementById('db-said');
var radios = Array.prototype.slice.call(root.querySelectorAll('input[name="db-mode"]'));
var state = { mode: 'term', term: null, rule: null, q: { term: '', rule: '' } };
var SHOW = 12;
var MATCH = { x: 'exact', n: 'narrower', b: 'broader', r: 'related' };
var ASSIGN = {
without_warning: 'assigned without a warning',
with_warning: 'assigned with a warning and an open assumption that the entry is one of the cases the rule or relation covers',
only_with_allow_related: 'used only when related matches are allowed',
never: 'shown and never used'
};
var ASSIGNMENT = {
a: 'One item is assigned, without a warning.',
w: 'One item is assigned, with a warning and an open assumption.',
c: 'Several candidates are reached; a database entry would be judged against each of them separately, with the open assumption that its technique was one the rule covers.',
n: 'No rule, relation or sort is assigned.'
};
var HOST = { cells: '; applies to entries from cells', cell_free: '; applies to cell-free entries' };
var NAMES = { MI: 'PSI-MI' };
var ROLE = { p: 'primary', s: 'secondary', c: 'candidate' };
function ontology(prefix) { return NAMES[prefix] || prefix; }
function versionText(v) {
if (!v) return 'none recorded';
return v.indexOf('sha256:') === 0 ? 'pinned file, sha256 ' + v.slice(7, 15) : v;
}
function quoted(text) { return el('span', { 'data-quoted': 'ontology', text: text }); }
function relationNodes(id) {
var label = (D.labels || {})[id];
return label ? [label + ' (', FB.code(id), ')'] : [FB.code(id)];
}
function lowerFirst(title) {
var first = title.split(' ')[0];
return /[A-Z].*[A-Z]|\d/.test(first) ? title : title.charAt(0).toLowerCase() + title.slice(1);
}
function matchWords(code) { var m = MATCH[code]; return m + ', ' + ASSIGN[D.uses[m].assigns]; }
 
var loading = null;
function loadTerms() {
if (T) return Promise.resolve(T);
if (!loading) {
loading = FB.loadScript(FB.base() + 'data/databases_terms.js', 'db-terms').then(function () {
T = DATA.databaseTerms;
lowLabels = T.labels.map(function (s) { return s.toLowerCase(); });
termIndex = {};
T.ids.forEach(function (id, i) { termIndex[id.toLowerCase()] = i; });
return T;
});
}
return loading;
}
function fileOf(i) {
for (var k = 0; k < T.files.length; k++) if (i >= T.files[k][1] && i < T.files[k][2]) return T.files[k][0];
return '';
}
function nodeId(n) { return typeof n === 'number' ? T.ids[n] : n[0]; }
function nodeLabel(n) { return typeof n === 'number' ? T.labels[n] : n[1]; }


function pathToRoot(i) {
var prev = {}, seen = {}, frontier = [i];
seen[i] = true;
while (frontier.length) {
frontier.sort(function (a, b) { return T.ids[a] < T.ids[b] ? -1 : 1; });
for (var k = 0; k < frontier.length; k++) {
if (!T.parents[frontier[k]].length) {
var path = [frontier[k]], at = frontier[k];
while (at !== i) { at = prev[at]; path.push(at); }
return path.reverse();
}
}
var next = [];
frontier.forEach(function (c) {
T.parents[c].slice().sort(function (a, b) { return T.ids[a] < T.ids[b] ? -1 : 1; }).forEach(function (p) {
if (!seen[p]) { seen[p] = true; prev[p] = c; next.push(p); }
});
});
frontier = next;
}
return [i];
}
 
function normalize(q) {
q = String(q || '').trim();
var m = /purl\.obolibrary\.org\/obo\/([A-Za-z][A-Za-z0-9]*)_([^\s\/#?]+)/.exec(q);
if (m) return m[1] + ':' + m[2];
m = /^psi-mi:\s*"?(MI:\d+)"?/i.exec(q);
if (m) return m[1];
return q.replace(/^psi-mi:/i, 'MI:');
}
function searchTerms(q) {
var n = normalize(q).toLowerCase();
if (!n) return [];
var exact = [], idStart = [], labelStart = [], wordStart = [], inside = [];
if (Object.prototype.hasOwnProperty.call(termIndex, n)) exact.push(termIndex[n]);
for (var i = 0; i < T.ids.length; i++) {
if (exact[0] === i) continue;
var id = T.ids[i].toLowerCase(), l = lowLabels[i], at = l.indexOf(n);
if (id.indexOf(n) === 0) idStart.push(i);
else if (at === 0) labelStart.push(i);
else if (at > 0 && /[\s(\/-]/.test(l.charAt(at - 1))) wordStart.push(i);
else if (at > 0) inside.push(i);
}
var byLength = function (a, b) { return lowLabels[a].length - lowLabels[b].length || (T.ids[a] < T.ids[b] ? -1 : 1); };
labelStart.sort(byLength); wordStart.sort(byLength); inside.sort(byLength);
return exact.concat(idStart, labelStart, wordStart, inside);
}
function searchRules(q) {
var n = String(q || '').trim().toLowerCase();
if (!n) return ruleIds.slice();
var first = [], other = [];
ruleIds.forEach(function (id) {
var t = D.rules[id].t.toLowerCase(), lid = id.toLowerCase();
if (lid === n || lid.indexOf(n) === 0 || t.indexOf(n) === 0) first.push(id);
else if (lid.indexOf(n) > 0 || t.indexOf(n) > 0) other.push(id);
});
return first.concat(other);
}
function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function renderMatches() {
var q = input.value;
state.q[state.mode] = q;
FB.clear(list);
if (state.mode === 'term') {
if (!T) { countLine.textContent = 'Loading the term table.'; loadTerms().then(renderMatches); return; }
if (!normalize(q)) { countLine.textContent = 'Type an identifier or part of a label.'; return; }
var found = searchTerms(q);
countLine.textContent = found.length ? (found.length === 1 ? 'One term matches.'
: found.length + ' terms match' + (found.length > SHOW ? '; the first ' + SHOW + ' are listed.' : '.'))
: 'No ECO, OBI or PSI-MI term matches.';
found.slice(0, SHOW).forEach(function (i) {
var a = el('a', { href: '#term=' + T.ids[i] }, [el('span', { class: 'db-m-label' }, [quoted(T.labels[i])]), ' ', FB.code(T.ids[i])]);
if (state.term === T.ids[i]) a.setAttribute('aria-current', 'true');
list.appendChild(el('li', {}, [a]));
});
} else {
if (!String(q).trim()) { countLine.textContent = 'The library holds ' + ruleIds.length + ' rules; type part of a title or an identifier.'; return; }
var rules = searchRules(q);
countLine.textContent = rules.length ? (rules.length === 1 ? 'One rule matches.' : rules.length + ' rules match'
+ (rules.length > SHOW ? '; the first ' + SHOW + ' are listed.' : '.')) : 'No rule matches.';
rules.slice(0, SHOW).forEach(function (id) {
var a = el('a', { href: '#rule=' + id }, [el('span', { class: 'db-m-label db-title', text: D.rules[id].t }), ' ', FB.code(id)]);
if (state.rule === id) a.setAttribute('aria-current', 'true');
list.appendChild(el('li', {}, [a]));
});
}
}
 
function pathList(nodes, step, notesOf) {
 
var top = null, parent = null;
nodes.forEach(function (n, depth) {
var notes = notesOf(depth, n);
var node = el('span', { class: 'db-node' }, [el('span', { class: 'db-label', 'data-quoted': 'ontology', text: nodeLabel(n) }), ' ', FB.code(nodeId(n))]
.concat(notes.map(function (t) { return el('span', { class: 'db-note', text: t }); })
.reduce(function (acc, x) { acc.push(' ', x); return acc; }, [])));
var li = el('li', {}, [node]);
var ul = el('ul', { class: 'db-path' }, [li]);
if (parent) parent.appendChild(ul); else top = ul;
parent = li;
});
return top;
}
function itemNodes(kind, item) {
if (kind === 'r') {
return ['the rules for ', el('a', { href: '#rule=' + item, class: 'db-title', text: lowerFirst(D.rules[item].t) }), ' (', FB.code(item), ')'];
}
if (kind === 'l') {
var label = (D.labels || {})[item] || item;
return ['the relation ', el('a', { href: FB.base() + 'relations.html#' + item, text: label }), ' (', FB.code(item), ')'];
}
return ['the sort ', FB.code(item), ', a kind of entity a claim names'];
}
function showTerm(id) {
return loadTerms().then(function () {
var i = termIndex[String(id).toLowerCase()];
if (i === undefined) { countLine.textContent = 'This link names a term the table does not hold.'; return false; }
state.mode = 'term'; state.term = T.ids[i];
syncMode();
var prefix = fileOf(i), entry = T.lookups[String(i)];
var box = el('div', { class: 'db-result', 'data-term': T.ids[i] }, [
el('p', { class: 'db-head' }, [quoted(T.labels[i]), ' ', FB.code(T.ids[i])]),
el('p', { class: 'db-meta', text: (T.ids[i].split(':')[0] !== prefix ? T.ids[i].split(':')[0] + ' term shipped with ' : '')
+ ontology(prefix) + ', version ' + versionText(T.versions[prefix].version)
+ (T.obsolete.indexOf(i) >= 0 ? '; obsolete in the ontology' : '') })
]);
if (!entry) {
var path = pathToRoot(i).reverse();
box.appendChild(el('p', { text: path.length > 1 ? 'No rule is linked at or above this term. Its parents up to the root of the ontology:'
: 'No rule is linked at or above this term, which is a root of its ontology.' }));
if (path.length > 1) {
box.appendChild(el('div', { class: 'db-reach-row', 'data-item': '', 'data-path': path.slice().reverse().map(nodeId).join(',') }, [
pathList(path, 'a', function (depth) { return depth === path.length - 1 ? ['the term looked up'] : depth === 0 ? ['root'] : []; })
]));
}
} else {
box.appendChild(el('p', { class: 'db-assign', text: ASSIGNMENT[entry[0]] }));
entry[1].forEach(function (row) {
var item = T.items[row[0]], nodes = row[3].slice().reverse();
var reached = row[2] === 'd' ? 'linked directly' : 'the linked term';
var host = row[6] ? (HOST[row[6]] || '') : '';
box.appendChild(el('div', { class: 'db-reach-row', 'data-item': item[0] + ':' + item[1], 'data-match': row[1],
'data-step': row[2], 'data-path': row[3].map(nodeId).join(',') }, [
pathList(nodes, row[2], function (depth) {
var notes = [];
if (depth === 0) notes.push(reached);
if (depth === nodes.length - 1) notes.push('the term looked up');
if (depth && row[2] === 'e') notes.push('a reviewed equivalence of the term above');
return notes;
}),
el('p', { class: 'db-item' }, ['Reaches '].concat(itemNodes(item[0], item[1]), [': ' + matchWords(row[1]) + host + '.'])),
item[0] === 'r' ? el('p', { class: 'db-item db-adds' }, ruleSummary(item[1])) : null
]));
});
if (entry[2].length) {
box.appendChild(el('p', { class: 'db-sub', text: 'Candidates shown but never used' }));
box.appendChild(el('ul', { class: 'db-cand' }, entry[2].map(function (row) {
var item = T.items[row[0]];
return el('li', { 'data-item': item[0] + ':' + item[1], 'data-match': row[1] },
itemNodes(item[0], item[1]).concat([': a candidate whose match has not been reviewed']));
})));
}
entry[3].forEach(function (k) { box.appendChild(el('p', { class: 'caption', text: T.texts[k] })); });
}
FB.clear(out).appendChild(box);
if (said) said.textContent = 'Showing the term ' + T.labels[i] + ', ' + T.ids[i] + '. ' + (entry ? ASSIGNMENT[entry[0]] : 'No rule is linked at or above this term.');
renderMatches();
return true;
});
}
function linkTable(links, candidates) {
var rows = links.filter(function (l) { return (l[4] === 'c') === candidates; });
if (!rows.length) return null;
var head = el('thead', {}, [el('tr', {}, ['Ontology', 'Identifier', 'Label as the ontology writes it', 'Match and its use', 'Role']
.map(function (h) { return el('th', { scope: 'col', text: h }); }))]);
var body = el('tbody', {}, rows.map(function (l) {
var m = MATCH[l[3]], use = l[4] === 'c' ? 'shown and never used' : ASSIGN[D.uses[m].assigns];
return el('tr', { 'data-term': l[0], 'data-match': l[3], 'data-role': l[4] }, [
el('td', { 'data-label': 'Ontology', text: ontology(l[2]) }),
el('td', {}, [FB.code(l[0])]),
el('td', {}, [quoted(l[1])]),
el('td', { 'data-label': 'Match', text: m + ', ' + use + (l[6] ? (HOST[l[6]] || '') : '') }),
el('td', { 'data-label': 'Role', text: ROLE[l[4]] })
]);
}));
var caption = candidates ? 'Terms whose match has not been reviewed; they never assign a database entry and are never written in exported evidence.'
: 'Public terms of these rules, each checked against its ontology.';
return el('div', { class: 'table-scroll' }, [el('table', { class: 'db-terms stack' }, [el('caption', { text: caption }), head, body])]);
}
 
function ruleSummary(id) {
var rule = D.rules[id], claims = [];
rule.s.forEach(function (s, k) {
if (k) claims.push('; ');
if (!s[2].length) claims.push('no relation listed');
s[2].forEach(function (r, j) { if (j) claims.push(', '); claims.push.apply(claims, relationNodes(r)); });
claims.push(', rank ' + s[1] + ' of the ' + s[0] + ' family');
});
return ['The strongest claim the technique can support: '].concat(claims.length ? claims : ['none listed'],
['. Its rules name ' + count(rule.k[0], 'required control', 'required controls') + ', ' + count(rule.k[1], 'known failure', 'known failures')
+ ' and ' + count(rule.k[2], 'standing assumption', 'standing assumptions') + '.']);
}
function showRule(id) {
var rule = D.rules[id];
if (!rule) { countLine.textContent = 'This link names a rule the library does not hold.'; return Promise.resolve(false); }
state.mode = 'rule'; state.rule = id;
syncMode();
var box = el('div', { class: 'db-result', 'data-rule': id }, [
el('p', { class: 'db-head' }, [el('span', { class: 'db-title', text: rule.t }), ' ', FB.code(id)]),
el('p', {}, ruleSummary(id).concat([' ', el('a', { href: FB.base() + 'contracts.html#' + id, text: 'Read the rules for this technique' }), '.']))
]);
if (rule.lt) box.appendChild(el('p', { class: 'db-meta', text: 'The library titles this rule "' + rule.lt + '".' }));
var typed = linkTable(rule.l, false), cand = linkTable(rule.l, true);
if (typed) box.appendChild(typed);
else if (rule.np) box.appendChild(el('p', { text: 'No public term fits these rules. ' + rule.np }));
if (cand) { box.appendChild(el('p', { class: 'db-sub', text: 'Candidates shown but never used' })); box.appendChild(cand); }
FB.clear(out).appendChild(box);
if (said) said.textContent = 'Showing the rules for ' + rule.t + ', ' + id + '.';
renderMatches();
return Promise.resolve(true);
}
 
function syncMode() {
radios.forEach(function (r) { r.checked = r.value === state.mode; });
if (state.mode === 'term') {
qlabel.textContent = 'ECO, OBI or PSI-MI term';
input.placeholder = 'Identifier or label, such as MI:0006';
} else {
qlabel.textContent = 'Rule';
input.placeholder = 'Identifier or title, such as flow cytometry';
}
if (input.value !== state.q[state.mode]) input.value = state.q[state.mode];
}
function fromHash() {
var h = FB.hashParams();
if (h.term) return showTerm(h.term);
if (h.rule) return showRule(h.rule);
return null;
}
radios.forEach(function (r) {
r.addEventListener('change', function () {
if (!r.checked) return;
state.mode = r.value;
syncMode();
renderMatches();
});
});


function go(href) {
var m = /^#(term|rule)=(.+)$/.exec(href || '');
if (!m) return false;
var params = {};
params[m[1]] = decodeURIComponent(m[2]);
FB.setHashParams(params);
if (m[1] === 'term') showTerm(params.term); else showRule(params.rule);
return true;
}
root.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a[href^="#term="], a[href^="#rule="]');
if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
if (go(a.getAttribute('href'))) e.preventDefault();
});
input.addEventListener('input', renderMatches);
input.addEventListener('keydown', function (e) {
if (e.key !== 'Enter') return;
e.preventDefault();
var first = list.querySelector('a');
if (first) go(first.getAttribute('href'));
});


window.addEventListener('hashchange', function () {
var h = FB.hashParams(), mode = h.term ? 'term' : h.rule ? 'rule' : null, id = h.term || h.rule;
if (mode && mode === state.mode && input.value && !list.querySelector('a[href="#' + mode + '=' + id + '"]')) {
input.value = id; state.q[mode] = id; renderMatches();
}
fromHash();
});
controls.hidden = false;
noscript.hidden = true;
syncMode();
var ready = fromHash() || showTerm(document.querySelector('.db-result[data-term]') ?
document.querySelector('.db-result[data-term]').getAttribute('data-term') : 'MI:0019');
FB.whenNear(root, loadTerms);
 
FB.databases = { ready: Promise.resolve(ready), showTerm: showTerm, showRule: showRule, loadTerms: loadTerms,
search: function (q) { return loadTerms().then(function () { return searchTerms(q).slice(0, SHOW).map(function (i) { return T.ids[i]; }); }); },
state: function () { return { mode: state.mode, term: state.term, rule: state.rule }; } };
})();
