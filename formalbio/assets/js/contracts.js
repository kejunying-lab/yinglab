(function () {
'use strict';
var FB = window.FB;
var DATA = window.FORMALBIO;
var el = FB.el;
var lib = DATA.library;
var rel = DATA.relations;
var LIBRARY = 'library';
var NARROW = '(max-width: 1099px)';
var familyOrder = rel.families.map(function (f) { return f.id; });
var familyMembers = {};
rel.families.forEach(function (f) { familyMembers[f.id] = f.members; });
var rows = lib.contracts;
rows.forEach(function (c) {
var text = [c.id, c.description, c.aliases.join(' '), c.can_show_at_most || '', c.max_relation_text || '',
c.standing.join(' '), c.defeater_text.join(' '), c.topics.join(' '), c.defeater_topics.join(' '),
c.reporting.join(' '), c.interpretation.join(' '), c.standards.map(function (s) { return s.standard; }).join(' ')];
c.issues.forEach(function (a) { text.push(a.id, a.requirement, a.discharged_by); });
c._text = text.join(' ').toLowerCase().replace(/_/g, ' ');
c._hay = {};
[LIBRARY].forEach(function (p) {
c._hay[p] = c._text + ' ' + c.by_profile[p].licensed.join(' ').toLowerCase().replace(/_/g, ' ');
});
});
var state = { q: '', prefix: '', family: '', relation: '', kind: '', sort: 'id', dir: 1, selected: '' };
var lastId = '';
var $q = FB.$('#q'), $prefix = FB.$('#f-prefix'), $family = FB.$('#f-family'), $relation = FB.$('#f-relation');
var $kind = FB.$('#f-kind'), $sort = FB.$('#f-sort');
var $rows = FB.$('#lib-rows'), $count = FB.$('#lib-count'), $card = FB.$('#card'), $layout = FB.$('#lib-layout');
function cur(c) { return c.by_profile[LIBRARY]; }
lib.prefixes.forEach(function (p) {
$prefix.appendChild(el('option', { value: p.prefix, text: p.prefix + ' (' + p.count + ')' }));
FB.$('#prefix-legend').appendChild(el('li', {}, [FB.code(p.prefix), ' ' + p.gloss + ' (' + p.count + ')']));
});
rel.families.forEach(function (f) { $family.appendChild(el('option', { value: f.id, text: f.label })); });
 
function relationOptions() {
var counts = {};
rows.forEach(function (c) {
if (!c.by_profile[LIBRARY]) return;
c.by_profile[LIBRARY].licensed.forEach(function (r) { counts[r] = (counts[r] || 0) + 1; });
});
if (state.relation && !counts[state.relation]) state.relation = '';
while ($relation.options.length > 1) $relation.remove(1);
Object.keys(counts).sort().forEach(function (r) {
$relation.appendChild(el('option', { value: r, text: FB.Words.relationText(r) + ' (' + counts[r] + ')' }));
});
$relation.value = state.relation;
$kind.value = state.kind;
}
function matches(c) {
if (!c.by_profile[LIBRARY]) return false;
var l = cur(c);
if (state.prefix && c.prefix !== state.prefix) return false;
if (state.family && !(state.family in l.caps)) return false;
if (state.relation && l.licensed.indexOf(state.relation) < 0) return false;
if (state.kind === 'intervention' && !l.intervention) return false;
if (state.kind && state.kind !== 'intervention' && !c[state.kind]) return false;
if (state.q) {
var terms = state.q.toLowerCase().replace(/_/g, ' ').split(/\s+/).filter(Boolean);
var hay = c._hay[LIBRARY] || c._text;
for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
}
return true;
}
function sortValue(c) {
if (state.sort === 'id') return c.id;
if (state.sort === 'licences') {
var l = cur(c).licences;
return l.length ? familyOrder.indexOf(l[0].family) * 100 + l[0].ceiling : 9999;
}
return c.counts[state.sort];
}
function licenceCell(c) {
var licences = cur(c).licences;
if (!licences.length) return el('span', { class: 'cdesc', text: 'no strongest claim in any family' });
return el('div', {}, licences.map(function (l) {
var parts = [el('span', { text: FB.words(l.family) + ': ' })];
l.relations.forEach(function (pair, i) {
if (i) parts.push(', ');
parts.push(FB.Words.relationText(pair[0]), ' ' + pair[1]);
});
parts.push('; strongest claim ' + l.ceiling);
return el('div', { class: 'lic' }, parts);
}));
}
function rowButton(id) { return id ? FB.$('tr[data-id="' + id + '"] .cid-open', $rows) : null; }
function markRows() {
FB.$$('#lib-rows tr[data-id]').forEach(function (tr) {
var on = tr.getAttribute('data-id') === state.selected;
tr.classList.toggle('is-selected', on);
var b = FB.$('.cid-open', tr);
if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
});
}
function renderTable() {
var shown = rows.filter(matches);
shown.sort(function (a, b) {
var x = sortValue(a), y = sortValue(b);
if (x < y) return -state.dir;
if (x > y) return state.dir;
return a.id < b.id ? -1 : 1;
});
FB.clear($rows);
var frag = document.createDocumentFragment();
shown.forEach(function (c) {
var topics = c.counts.defeater_topics;
var tr = el('tr', { 'data-id': c.id, class: c.id === state.selected ? 'is-selected' : null }, [
el('td', {}, [el('button', { type: 'button', class: 'cid-open', 'aria-controls': 'card',
'aria-expanded': c.id === state.selected ? 'true' : 'false' }, [el('code', { class: 'cid', text: c.id })]),
el('span', { class: 'cdesc', text: FB.Words.title(c.id, c.description) })]),
el('td', {}, [licenceCell(c)]),
el('td', { class: 'c-n num', text: String(c.counts.conditions) }),
el('td', { class: 'c-n num', text: String(c.counts.standing) }),
el('td', { class: 'c-n num' }, [String(c.counts.defeaters),
topics ? el('span', { class: 'topic-count', text: '+' + FB.count(topics, 'topic') }) : null]),
el('td', { class: 'c-counts', text: FB.count(c.counts.conditions, 'condition of the rules') + ', ' +
FB.count(c.counts.standing, 'standing assumption') + ', ' + FB.count(c.counts.defeaters, FB.Words.kind('defeater')) +
(topics ? ' +' + FB.count(topics, 'topic') : '') })
]);
frag.appendChild(tr);
});
if (!shown.length) frag.appendChild(el('tr', {}, [el('td', { colspan: '5', class: 'caption', text: 'No technique matches the search and filters.' })]));
$rows.appendChild(frag);
var total = rows.filter(function (c) { return !!c.by_profile[LIBRARY]; }).length;
var pfx = state.prefix ? lib.prefixes.filter(function (p) { return p.prefix === state.prefix; })[0] : null;
$count.textContent = 'Showing ' + shown.length + ' of ' + total + ' techniques.' +
(pfx && pfx.gloss ? ' ' + pfx.prefix + ' marks ' + pfx.gloss + '.' : '');
FB.$$('#lib-table th[data-sort]').forEach(function (th) {
th.setAttribute('aria-sort', th.getAttribute('data-sort') === state.sort ? (state.dir > 0 ? 'ascending' : 'descending') : 'none');
});
if ($sort) $sort.value = state.sort;
}
function section(title, children) {
var nodes = children.filter(Boolean);
if (!nodes.length) return null;
return el('section', {}, [el('h3', { text: title })].concat(nodes));
}
 
function ladder(licensed, licence) {
var members = familyMembers[licence.family] || [];
var byRank = {};
members.forEach(function (r) {
var k = rel.relations[r].rank;
(byRank[k] = byRank[k] || []).push(r);
});
var ranks = Object.keys(byRank).map(Number).sort(function (a, b) { return a - b; });
var rowsOut = ranks.map(function (k) {
var chips = byRank[k].sort().map(function (r) {
var cls = 'rel-chip', word = 'not listed';
if (licensed.indexOf(r) >= 0) { cls += ' is-licensed'; word = FB.Words.status('licensed'); }
else if (k > licence.ceiling) { cls += ' is-above'; word = 'beyond the strongest claim'; }
return el('a', { class: cls, href: 'relations.html#' + r, title: FB.Words.relationText(r) + ', rank ' + k + ', ' + word,
'aria-label': FB.Words.relationText(r) + ', rank ' + k + ', ' + word, text: FB.Words.relationText(r) });
});
var isCeil = k === licence.ceiling;
return el('li', { class: 'rank-row' + (isCeil ? ' is-ceiling' : '') }, [
el('span', { class: 'step-meta', text: 'rank ' + k + (isCeil ? ', strongest claim' : '') }),
el('div', { class: 'step-rels' }, chips)]);
});
return el('div', { class: 'ladder' }, [
el('p', { class: 'ladder-family', text: FB.words(licence.family) + ' family, strongest claim at rank ' + licence.ceiling }),
el('ol', { class: 'rank-rows', 'aria-label': 'Strength ranks increase from top to bottom' }, rowsOut)]);
}
function kindLine(c) {
var parts = [];
if (cur(c).intervention) parts.push('Rules for an intervention.');
if (c.self_identifying) parts.push('A causal claim these rules support needs no separate identification.');
if (c.statistical) parts.push('Rules for a statistical test.');
return parts.join(' ');
}
function sourceLink(c, n) {
return el('a', { href: '#src-' + c.id + '-' + n, text: '[' + n + ']', onclick: function (e) {
e.preventDefault();
var target = document.getElementById('src-' + c.id + '-' + n);
if (target) { target.scrollIntoView({ block: 'nearest' }); target.focus({ preventScroll: true }); }
} });
}
function rangesText(ranges) {
return FB.andList(ranges.map(function (r) { return r[0] === r[1] ? String(r[0]) : r[0] + ' to ' + r[1]; }));
}


var uses = null;
function usedIn(c) {
var items = uses && uses[c.id];
if (!items || !items.length) return null;
var link = function (u) { return el('a', { href: u.href, text: u.title }); };

var item = function (u) { return ['case ' + u.order + ' (', link(u), ')']; };
var cited = items.filter(function (u) { return !u.what_if_only; }), whatIf = items.filter(function (u) { return u.what_if_only; });
var parts = [];
function join(list) {
list.forEach(function (u, i) {
if (i) parts.push(i === list.length - 1 ? ' and ' : ', ');
parts.push.apply(parts, item(u));
});
}
if (cited.length) {
parts.push('Used in ');
join(cited);
if (whatIf.length) parts.push(', and in a what-if record of ');
} else parts.push('Used only in a what-if record of ');
if (whatIf.length) join(whatIf);
parts.push('.');
return el('p', { class: 'card-kind card-used' }, parts);
}
FB.loadScript(FB.base() + 'data/contract_uses.js').then(function () {
uses = (DATA.contract_uses || {}).uses || {};
var c = state.selected ? FB.contract(state.selected) : null, head = c && FB.$('header.section', $card);
if (c && head && !FB.$('.card-used', head)) {
var line = usedIn(c);
if (line) head.appendChild(line);
}
}, function () { uses = {}; });
function renderCard(c) {
FB.clear($card);
var l = cur(c);
$card.appendChild(el('header', { class: 'section' }, [
el('a', { class: 'back-link', href: '#', onclick: function (e) { e.preventDefault(); closeCard(); }, text: 'Back to the library' }),
el('h2', { id: 'card-title', tabindex: '-1', text: FB.Words.title(c.id, c.description) }),
el('p', {}, [FB.code(c.id)]),
c.aliases.length ? el('p', { class: 'card-kind', text: 'Also called ' + c.aliases.join(', ') + '.' }) : null,
el('p', { class: 'card-kind', text: kindLine(c) }),

el('p', { class: 'card-kind' }, [el('a', { href: 'databases.html#rule=' + c.id, text: 'Ontology terms mapped to these rules' })]),
usedIn(c)
]));
var lic = l.licences.map(function (x) { return ladder(l.licensed, x); });
if (lic.length) lic.push(el('p', { class: 'ladder-key', text: 'Filled chips are relations these rules support, grey chips rank beyond the strongest claim, and outlined chips belong to the family but are not listed in these rules. The line under a rank marks the strongest claim.' }));
else lic.push(el('p', { text: 'These rules set no strongest claim in any relation family.' }));
if (c.max_relation_text) {
var mrt = c.max_relation_text.replace(/\s+$/, '');
if (!/[.!?]$/.test(mrt)) mrt += '.';
lic.push(el('h4', { class: 'card-subhead', text: 'Strongest claim it supports' }));
lic.push(el('p', {}, FB.prose(mrt)));
}
Object.keys(c.output_conditions || {}).forEach(function (r) {
var names = c.output_conditions[r];
if (names.length) lic.push(el('p', {}, ['Output conditions for ', FB.Words.relationText(r), ': ' + names.map(function (n) { return FB.nameText(n) || n; }).join('; ') + '.']));
});
$card.appendChild(section('Supported relations', lic));
if (c.can_show_at_most) $card.appendChild(section('What it can show at most', [el('p', {}, FB.prose(c.can_show_at_most))]));
if (c.issues.length) {
$card.appendChild(section('Conditions', c.issues.map(function (a) {
var parts = [el('p', {}, FB.prose(a.requirement))];
if (a.discharged_by) parts.push(el('p', { class: 'issue-meta' }, ['Discharged by: '].concat(FB.prose(a.discharged_by))));
(a.sources || []).forEach(function (item) {
var nodes = ['Source '];
if (item.ref) nodes.push(sourceLink(c, item.ref));
if (item.note) nodes.push((item.ref ? ': ' : '') + item.note);
parts.push(el('p', { class: 'issue-meta' }, nodes));
});
parts.push(FB.pathCode(c.id + '/issue/' + a.id, 'issue-name'));
return el('div', { class: 'issue' }, parts);
})));
}
var topicNodes = [];
if (c.topics.length) topicNodes.push(el('p', { text: 'Control topics: ' + c.topics.map(FB.words).join(', ') + '.' }));
if (c.reporting.length) topicNodes.push(el('p', { text: 'Reporting items: ' + c.reporting.map(FB.words).join(', ') + '.' }));
c.standards.forEach(function (s) {
topicNodes.push(el('p', { text: 'Reporting standard items: ' + s.standard + (s.items.length === 1 ? ' item ' : ' items ') + rangesText(s.ranges) + '.' }));
});
if (c.interpretation.length) topicNodes.push(el('p', { text: 'Interpretation requirements: ' + c.interpretation.map(FB.words).join(', ') + '.' }));
if (topicNodes.length) $card.appendChild(section('Control topics and reporting items', topicNodes));
if (c.standing.length) {
$card.appendChild(section('Standing assumptions', [el('ul', { class: 'tag-list' }, c.standing.map(function (t, i) {
return el('li', {}, [el('span', { class: 'tag-open' }, FB.prose(t)), c.standing_names[i] ? FB.pathCode(c.standing_names[i], 'issue-name') : null]);
})), el('p', { class: 'ladder-key', text: 'No report discharges a standing assumption, so it stays open in every judgement.' })]));
}
var defNodes = [];
if (c.defeater_text.length) defNodes.push(el('ol', { class: 'plain-list' }, c.defeater_text.map(function (t) { return el('li', {}, FB.prose(t)); })));
if (c.defeater_topics.length) defNodes.push(el('p', { text: 'Known-failure topics: ' + c.defeater_topics.map(FB.words).join(', ') + '.' }));
if (defNodes.length) $card.appendChild(section('Known failures', defNodes));
var k = c.kernel || {};
var kn = [];
function nameBlock(title, list) {
if (!list || !list.length) return;
kn.push(el('p', { text: title + ' (' + list.length + ')' }));
kn.push(el('div', {}, list.map(function (n) { return FB.pathCode(n); })));
}
nameBlock('Required', k.required);
nameBlock('Known failures', k.defeaters);
nameBlock('Standing', k.standing);
Object.keys(k.output || {}).forEach(function (r) { nameBlock('Output conditions for ' + FB.Words.relationText(r), k.output[r]); });
if (kn.length) {
$card.appendChild(el('section', {}, [el('details', { class: 'kernel-names' }, [
el('summary', { text: 'Names in the library\'s Lean theory' })].concat(kn))]));
}
if (c.sources.length) {
$card.appendChild(section('Sources', [el('ol', { class: 'source-list' }, c.sources.map(function (s, i) {
return el('li', { id: 'src-' + c.id + '-' + (i + 1), tabindex: '-1' }, [el('span', { class: 'src-n', text: '[' + (i + 1) + ']' }), s]);
}))]));
}
}
function select(cid, fromHash, focusCard) {
var prev = state.selected;
var c = cid ? FB.contract(cid) : null;
state.selected = c ? c.id : '';
markRows();
var narrow = window.matchMedia(NARROW).matches;
if (c) {
lastId = c.id;
renderCard(c);
$card.hidden = false;
$layout.classList.add('has-card');
$card.scrollTop = 0;
if (narrow) $card.scrollIntoView({ block: 'start' });
else if (fromHash) {
var row = FB.$('tr[data-id="' + c.id + '"]', $rows);
if (row) row.scrollIntoView({ block: 'center' });
}

if (focusCard || (narrow && !fromHash)) FB.$('#card-title', $card).focus({ preventScroll: true });
} else {
$card.hidden = true;
$layout.classList.remove('has-card');
if (narrow) {
var back = rowButton(prev || lastId);
if (back) back.closest('tr').scrollIntoView({ block: 'center' });
else $layout.scrollIntoView({ block: 'start' }); 
}
}
FB.setHash(state.selected);
}
function closeCard() {
var id = state.selected || lastId;
select('');
var b = rowButton(id);
if (b) b.focus({ preventScroll: true });
}
$rows.addEventListener('click', function (e) {
var tr = e.target.closest('tr[data-id]');
if (tr) select(tr.getAttribute('data-id'), false, true);
});
$card.addEventListener('keydown', function (e) {
if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
});
FB.$$('#lib-table th[data-sort] button').forEach(function (b) {
b.addEventListener('click', function () {
var key = b.parentNode.getAttribute('data-sort');
if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === 'id' ? 1 : -1; }
renderTable();
});
});
if ($sort) $sort.addEventListener('change', function () {
state.sort = $sort.value;
state.dir = state.sort === 'id' ? 1 : -1;
renderTable();
});
FB.$('#lib-controls').addEventListener('submit', function (e) { e.preventDefault(); });
$q.addEventListener('input', function () { state.q = $q.value.trim(); renderTable(); });
[[$prefix, 'prefix'], [$family, 'family'], [$relation, 'relation'], [$kind, 'kind']].forEach(function (pair) {
pair[0].addEventListener('change', function () { state[pair[1]] = pair[0].value; renderTable(); });
});
function selectHash() {
var t = FB.hashToken(), c = FB.contract(t);
if (!t || !c) { select(''); return; }

if (!matches(c)) {
state.q = state.prefix = state.family = state.relation = state.kind = '';
$q.value = $prefix.value = $family.value = $kind.value = '';
relationOptions();
renderTable();
}
select(t, true, false);
}
window.addEventListener('hashchange', selectHash);
relationOptions();
renderTable();
if (FB.hashToken() || window.location.hash) selectHash();
})();
