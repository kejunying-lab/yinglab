(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO = window.FORMALBIO || {}, esc = FB.esc;
var PROFILES = ['library'];
var STATUS_ORDER = ['licensed', 'conditional', 'blocked', 'unlicensed'];
var KINDS = ['tokens', 'contracts', 'conditions', 'defeaters'];
var PREFIX = { tokens: 't', contracts: 'k', conditions: 'c', defeaters: 'd' };
var KIND_OF = { t: 'tokens', k: 'contracts', c: 'conditions', d: 'defeaters' };
 
var CLASSES = ['loses_all_support', 'loses_derivation_keeps_support', 'keeps_support_changed_assumptions'];
var LETTER = { loses_all_support: 'a', loses_derivation_keeps_support: 'd', keeps_support_changed_assumptions: 'c' };
var KEPT = 'Support kept, open assumptions changed';

function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function objects(v) { return Array.isArray(v) ? v.filter(isObj) : []; }
function list(parts) { return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function code(s) { return '<code>' + esc(s) + '</code>'; }
function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
function pad(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }
function canon(v) {
if (v === null || typeof v !== 'object') return JSON.stringify(v);
if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
}
 
function query(identity) {
var i = String(identity).indexOf(':');
return i < 0 ? String(identity) : identity.slice(0, i).toLowerCase() + ':' + identity.slice(i + 1);
}
function unscoped(n) { var i = n.indexOf('|'); return i < 0 ? n : n.slice(i + 1); }
function extraction(record) { return isObj(record) && isObj(record.extraction) ? record.extraction : {}; }
function localOf(key) { return key.slice(key.indexOf(':') + 1); }
function paperOf(key) { return key.slice(0, key.indexOf(':')); }
function shell(v) { return /^[A-Za-z0-9_.:\/+@%=,-]+$/.test(v) ? v : "'" + String(v).replace(/'/g, "'\\''") + "'"; }

function parseRecords(text) {
if (!String(text || '').trim()) {
return { error: 'The record box is empty', hint: 'Paste a whole record, from its first { to its last }, or pick a case or a practice record.' };
}
var value;
try { value = JSON.parse(text); }
catch (err) { return { error: 'The text is not valid JSON: ' + err.message, hint: 'Paste the whole record, from its first { to its last }.' }; }
var records = Array.isArray(value) ? value : [value];
if (!records.length) return { error: 'The list holds no record', hint: 'A record set is one record or a JSON list of records, one per paper.' };
for (var i = 0; i < records.length; i++) {
if (!isObj(records[i])) {
return { error: Array.isArray(value) ? 'Item ' + (i + 1) + ' of the list is not a JSON object' : 'The JSON is not an object',
hint: 'A record is one JSON object with paper_id and extraction fields, as formalbio map writes it.' };
}
}
var seen = {};
for (var j = 0; j < records.length; j++) {
var id = records[j].paper_id;
if (typeof id === 'string' && seen[id]) return { error: 'Two records have the paper_id ' + id, hint: 'A record set holds one record per paper.' };
seen[id] = true;
}
return { records: records };
}


function parseTokens(text) {
var t = String(text || '').trim();
if (!t) return { rows: null };
var value, rows = null;
try { value = JSON.parse(t); }
catch (err) {
try { rows = t.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return JSON.parse(l); }); }
catch (err2) {
return { error: 'The reagent rows are neither JSON nor JSON lines: ' + err.message,
hint: 'formalbio graph --tokens reads a JSON list of rows, an object whose tokens field is that list, or one row per line.' };
}
}
if (!rows) rows = isObj(value) ? ('tokens' in value ? value.tokens : [value]) : value;
if (!Array.isArray(rows)) return { error: 'The tokens field is not a list', hint: 'Give the reagent rows as a JSON list.' };
for (var i = 0; i < rows.length; i++) {
if (!isObj(rows[i])) return { error: 'Reagent row ' + (i + 1) + ' is not a JSON object', hint: 'Each reagent row is one object with paper_id, kind, namespace, identifier and experiment_ids.' };
}
return { rows: rows };
}



function withMenuKeys(record, menu) {
var value = JSON.parse(JSON.stringify(record));
objects(extraction(value).experiments).forEach(function (x) {
if (!Array.isArray(x.reported_controls)) return;
var have = {};
x.reported_controls.forEach(function (c) { if (isObj(c)) have[c.id] = true; });
menu.forEach(function (k) { if (!have[k]) x.reported_controls.push({ id: k, evidence: { start: 0, end: 0, quote: 'what-if' } }); });
});
return value;
}
function openControls(c) {
var kinds = c.open_assumptions_by_kind || {};
if (Object.keys(kinds).length) return (kinds.control || []).slice();
return uniq((c.missing_controls || []).concat(c.missing_conditions || []));
}
 
function stayOpen(full) {
var out = {};
(full.judgements || []).forEach(function (j) {
j.candidates.forEach(function (c) {
var names = openControls(c);
if (names.length) out[j.local_claim_id + '|' + j.experiment_id + '|' + c.contract] = names;
});
});
return out;
}


function certPairs(report, stay) {
var out = {};
(report && report.judgements || []).forEach(function (j) {
var pair = { experiment: j.experiment_id, status: j.status, relation: j.relation_id, rank: j.stated_rank, ceiling: j.ceiling,
gap: j.gap || FB.Words.gapOf(j.status, j.relation_id, j.why, j.exceeds_ceiling && j.ceiling != null), why: j.why, exceeds_ceiling: j.exceeds_ceiling, checklist: j.checklist || {}, candidates: [] };
j.candidates.forEach(function (c) {
var kinds = c.open_assumptions_by_kind || {}, control = openControls(c);
var left = stay ? (stay[j.local_claim_id + '|' + j.experiment_id + '|' + c.contract] || []) : null;
var other = [];
Object.keys(kinds).forEach(function (k) { if (['control', 'auxiliary', 'identification'].indexOf(k) < 0) other = other.concat(kinds[k]); });
var cand = { contract: c.contract, standing: (kinds.auxiliary || []).slice(), identification: (kinds.identification || []).slice(),
reportable: left ? control.filter(function (n) { return left.indexOf(n) < 0; }) : control,
unreportable: left ? control.filter(function (n) { return left.indexOf(n) >= 0; }) : [],
other: other, asserted_defeaters: (c.asserted_defeaters || []).slice(), split: !!left };
cand.total = cand.standing.length + control.length + cand.identification.length;
pair.candidates.push(cand);
});
(out[j.local_claim_id] = out[j.local_claim_id] || []).push(pair);
});
return out;
}
function bestStatus(pairs) {
return pairs.map(function (p) { return p.status; }).filter(Boolean)
.sort(function (a, b) { return STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b); })[0] || null;
}

function spread(rows) {
var out = {}, last = null;
Object.keys(rows).sort(function (a, b) { return rows[a] - rows[b] || (a < b ? -1 : a > b ? 1 : 0); }).forEach(function (k) {
var r = rows[k];
if (last !== null && r < last + 1) r = last + 1;
out[k] = r; last = r;
});
return out;
}


function boardModel(sources, graphs) {
var pkOf = {}, expKey = {}, claimOf = {}, overlayOf = {}, experiments = [], conclusions = [];
sources.forEach(function (s) {
pkOf[s.record.paper_id] = s.pk;
overlayOf[s.pk] = s.overlay || null;
objects(extraction(s.record).experiments).forEach(function (x) {
var k = s.pk + ':' + x.id;
expKey[s.record.paper_id + '/experiment/' + x.id] = k;
if (experiments.indexOf(k) < 0) experiments.push(k);
});
objects(extraction(s.record).claims).forEach(function (c) { claimOf[s.pk + ':' + c.id] = c; });
});
var conclKey = {}, inGraph = {}, details = {};
PROFILES.forEach(function (p) {
var g = graphs[p];
if (!g) return;
Object.keys(g.details).forEach(function (q) {
var d = g.details[q], k = pkOf[d.paper_id] + ':' + d.local_claim_id;
conclKey[q] = k; inGraph[k] = true; details[k] = d;
});
});
sources.forEach(function (s) {
objects(extraction(s.record).claims).forEach(function (c) { var k = s.pk + ':' + c.id; if (inGraph[k] && conclusions.indexOf(k) < 0) conclusions.push(k); });
});
Object.keys(inGraph).forEach(function (k) { if (conclusions.indexOf(k) < 0) conclusions.push(k); });
var terms = [], termIndex = {}, frames = {};
PROFILES.forEach(function (p) {
var g = graphs[p];
if (!g) return;
frames[p] = g.derivations.map(function (d) {
var ck = conclKey[d.conclusion], xk = null;
d.premises.some(function (pr) { if (expKey[pr]) { xk = expKey[pr]; return true; } return false; });
if (!ck || !xk) return null;
var gid = d.graph_derivation_id || '';
var card = gid.indexOf('::candidate:') >= 0 ? gid.split('::candidate:').pop() : d.contracts.join('+');
var key = ck + '|' + xk + '|' + card;
if (!(key in termIndex)) { termIndex[key] = terms.length; terms.push({ key: key, conclusion: ck, experiment: xk, card: card }); }
return { ti: termIndex[key], active: !!d.active, tokens: d.tokens, contracts: d.contracts, conditions: d.conditions, defeaters: d.defeaters };
}).filter(Boolean);
});
var order = sources.map(function (s, i) { return { s: s, key: isFinite(parseFloat(s.paper.year)) ? parseFloat(s.paper.year) : 1e9 + i, i: i }; })
.sort(function (a, b) { return a.key - b.key || a.i - b.i; }).map(function (o) { return o.s; });
var cOrder = {};
conclusions.forEach(function (k, i) { cOrder[k] = i; });
var termRows = {}, expRows = {}, row = 0, paperRows = {};
order.forEach(function (s) {
var start = row;
experiments.filter(function (k) { return paperOf(k) === s.pk; }).forEach(function (xk) {
var mine = terms.map(function (t, i) { return i; }).filter(function (i) { return terms[i].experiment === xk; }).sort(function (a, b) {
return cOrder[terms[a].conclusion] - cOrder[terms[b].conclusion] || (terms[a].card < terms[b].card ? -1 : terms[a].card > terms[b].card ? 1 : 0);
});
mine.forEach(function (ti, j) { termRows[ti] = row + j; });
expRows[xk] = row + (Math.max(1, mine.length) - 1) / 2;
row += Math.max(1, mine.length);
});
paperRows[s.pk] = [start, row - start];
});
var concRows = {};
conclusions.forEach(function (k) {
var mine = terms.map(function (t, i) { return t.conclusion === k ? termRows[i] : null; }).filter(function (r) { return r !== null; });
if (!mine.length) {
var c = claimOf[k];
mine = (c && Array.isArray(c.experiment_ids) ? c.experiment_ids : []).map(function (x) { return expRows[paperOf(k) + ':' + x]; })
.filter(function (r) { return r !== undefined; });
}
if (!mine.length) mine = [paperRows[paperOf(k)] ? paperRows[paperOf(k)][0] : 0];
concRows[k] = mean(mine);
});
concRows = spread(concRows);
var xid = {}, cid = {};
experiments.forEach(function (k, i) { xid[k] = 'x' + i; });
conclusions.forEach(function (k, i) { cid[k] = 'c' + i; });

var rowsIn = ((graphs['library'] || {}).tokens) || [];
var byId = {}, ids = [], unresolved = 0;
rowsIn.forEach(function (r) {
if (!isObj(r)) return;
if (!r.namespace || r.identifier === null || r.identifier === undefined || r.identifier === '') { unresolved++; return; }
var identity = r.namespace + ':' + r.identifier, low = identity.toLowerCase(), pk = pkOf[r.paper_id];
if (!pk) return;
if (!byId[low]) { byId[low] = { identity: identity, rows: [] }; ids.push(low); }
byId[low].rows.push([pk, r]);
});
var reagents = [];
ids.forEach(function (low) {
var g = byId[low], first = g.rows[0][1], exps = [];
g.rows.forEach(function (pr) {
(Array.isArray(pr[1].experiment_ids) ? pr[1].experiment_ids : []).forEach(function (e) {
var x = xid[pr[0] + ':' + e];
if (x && exps.indexOf(x) < 0) exps.push(x);
});
});
if (!exps.length) return;
var comments = Array.isArray(first.problematic_comments) ? first.problematic_comments : [];
var category = comments.length && /^Problematic cell line/.test(comments[0]) ? comments[0].split('.')[0] : null;
var problematic = g.rows.some(function (pr) { return !!pr[1].problematic; });
var named = null;
sources.forEach(function (s) { if (!named && s.overlay && s.overlay.reagents) named = s.overlay.reagents[low] || null; });
var name = named || (typeof first.raw_string === 'string' && first.raw_string) || String(first.identifier);
var words = first.kind === 'cell_line' ? name + (problematic ? ', flagged as problematic in Cellosaurus' : ', not flagged')
: first.decision === 'agent_asserted' ? name + ', an agent-asserted identifier of the antibody clone' : name + ', ' + FB.Words.kind(first.kind || 'reagent');
var xRows = exps.map(function (x) { return expRows[experiments[+x.slice(1)]]; });
reagents.push({ id: 'r' + reagents.length, token: g.identity, name: name, accession: String(first.identifier), namespace: first.namespace,
kind: first.kind || null, decision: first.decision || null, words: words, problematic: problematic, category: category,
iclac: uniq((comments.join(' ').match(/ICLAC-\d+/g) || [])).sort(), control: 't:' + query(g.identity),
experiments: exps, row: mean(xRows), simulated: first.label === 'SIMULATED' });
});
var placed = {};
reagents.forEach(function (r) { placed[r.id] = r.row; });
placed = spread(placed);
reagents.forEach(function (r) { r.row = placed[r.id]; });
var tokenOf = {};
reagents.forEach(function (r) { r.experiments.forEach(function (x) { (tokenOf[x] = tokenOf[x] || []).push(r.id); }); });
var paperMeta = {};
sources.forEach(function (s) { paperMeta[s.pk] = s; });
var outX = experiments.map(function (k) {
var pk = paperOf(k), local = localOf(k), ov = overlayOf[pk];
var x = objects(extraction(paperMeta[pk].record).experiments).filter(function (e) { return String(e.id) === local; })[0] || {};
return { id: xid[k], key: k, paper: pk, text: (ov && ov.experiments && ov.experiments[k]) || local,
contracts: objects(x.technique_contracts).map(function (t) { return t.id; }),
statistics: objects(x.statistical_test_contracts).map(function (t) { return t.id; }),
reagents: tokenOf[xid[k]] || [], row: expRows[k] };
});
var outC = conclusions.map(function (k) {
var pk = paperOf(k), local = localOf(k), ov = overlayOf[pk] && overlayOf[pk].conclusions ? overlayOf[pk].conclusions[k] : null;
var c = claimOf[k] || {}, d = details[k] || {};
var wording = typeof c.author_wording === 'string' && c.author_wording ? c.author_wording : (d.relation_id || c.relation_id || '');
return { id: cid[k], key: k, paper: pk, label: ov ? ov.label : local, text: ov ? ov.text : local + ': ' + wording, note: ov ? ov.note : null, paraphrase: !!ov,
gap: d.gap || null, relation: d.relation_id || c.relation_id || null, family: c.relation_family || null, row: concRows[k] };
});
var outT = terms.map(function (t, i) {
return { id: 't' + i, key: t.key, conclusion: cid[t.conclusion], experiment: xid[t.experiment], card: t.card, row: termRows[i] };
});
var props = {};
PROFILES.forEach(function (p) {
var g = graphs[p];
if (!g) return;
var groups = {};
Object.keys(g.claims || {}).forEach(function (q) {
var key = g.claims[q] && g.claims[q].exact_key;
if (key && conclKey[q]) (groups[key] = groups[key] || []).push(cid[conclKey[q]]);
});
Object.keys(groups).forEach(function (key) {
var m = groups[key].sort(function (a, b) { return +a.slice(1) - +b.slice(1); });
if (m.length > 1) props[m.join(',')] = m;
});
});
var heads = { conclusion: 'Conclusion', experiment: 'Experiment', term: 'Candidate rules' };
var kinds = uniq(reagents.map(function (r) { return r.kind; }));
heads.reagent = kinds.length === 1 && kinds[0] === 'cell_line' ? 'Cell line' : kinds.length === 1 && /antibody/.test(kinds[0] || '') ? 'Antibody clone' : 'Reagent';
var papers = order.map(function (s) {
return { id: s.pk, paper_id: s.record.paper_id, year: s.paper.year === undefined || s.paper.year === null ? '' : s.paper.year,
short: s.paper.short, citation: s.paper.citation, pmid: s.paper.pmid || null, doi: s.paper.doi || null,
row: paperRows[s.pk][0], rows: paperRows[s.pk][1] };
});
var board = { columns: reagents.length ? ['reagent', 'experiment', 'term', 'conclusion'] : ['experiment', 'term', 'conclusion'],
column_heads: heads, papers: papers, reagents: reagents, experiments: outX, terms: outT, conclusions: outC,
propositions: Object.keys(props).sort().map(function (k, i) { return { id: 'p' + i, members: props[k] }; }),
bracket_text: 'one proposition stated by more than one conclusion' };
var conclIndex = {};
outC.forEach(function (c, i) { conclIndex[c.key] = i; conclIndex[c.id] = i; });
return { slug: 'live', board: board, frames: frames, conclKey: conclKey, conclIndex: conclIndex, unresolved: unresolved,
termsOfConcl: outC.map(function (c) { return outT.map(function (t, i) { return t.conclusion === c.id ? i : -1; }).filter(function (i) { return i >= 0; }); }) };
}


function viewOf(M, profile, report, idle) {
var B = M.board, T = B.terms, C = B.conclusions, R = B.reagents;
var present = T.map(function () { return false; }), before = present.slice(), holding = present.slice();
var w = report ? report.withdrawn : {}, sets = {};
KINDS.forEach(function (k) { sets[k] = {}; (w[k] || []).forEach(function (x) { sets[k][x] = true; }); });
(M.frames[profile] || []).forEach(function (d) {
present[d.ti] = true;
if (!d.active) return;
before[d.ti] = true;
var hit = d.tokens.some(function (t) { return sets.tokens[t]; }) || d.contracts.some(function (c) { return sets.contracts[c]; }) ||
d.conditions.some(function (c) { return sets.conditions[c]; }) || d.defeaters.some(function (c) { return sets.defeaters[c]; });
if (!hit) holding[d.ti] = true;
});
var failed = {}, low = {};
(w.tokens || []).forEach(function (t) { low[String(t).toLowerCase()] = true; });
R.forEach(function (r, k) { if (low[r.token.toLowerCase()]) failed[k] = true; });
var supported = {}, cls = {};
T.forEach(function (t, ti) { if (before[ti]) supported[M.conclIndex[t.conclusion]] = true; });
(report ? report.changes : []).forEach(function (ch) {
var k = M.conclKey[ch.conclusion];
if (k !== undefined) cls[M.conclIndex[k]] = LETTER[ch.classification] || 'u';
});
var letters = C.map(function (c, ci) { return !supported[ci] ? 'n' : (cls[ci] || 'u'); });
var concl = C.map(function (c, ci) {
var L = letters[ci], ts = M.termsOfConcl[ci];
var b = ts.filter(function (ti) { return before[ti]; }).length, now = ts.filter(function (ti) { return holding[ti]; }).length;
var label = L === 'n' ? null : idle ? (b === 1 ? '1 term' : b + ' terms') : L === 'a' ? 'No support left' : L === 'd' ? now + ' of ' + b + ' terms left' : L === 'c' ? KEPT : 'Unchanged';
return { cls: L === 'n' ? 'is-none' : idle ? 'is-idle' : L === 'a' ? 'is-lost' : (L === 'd' || L === 'c') ? 'is-thinned' : 'is-same', label: label, out: false };
});
var props = (B.propositions || []).map(function (pr) {
return pr.members.some(function (id) { return M.termsOfConcl[M.conclIndex[id]].some(function (ti) { return holding[ti]; }); });
});
var held = C.filter(function (c, ci) { return M.termsOfConcl[ci].some(function (ti) { return holding[ti]; }); }).length;
return { present: present, before: before, holding: holding, failed: failed, contractsOut: (w.contracts || []).slice(), concl: concl,
letters: letters, props: props, held: held, supported: Object.keys(supported).length, papersOut: {}, reagentsOut: {}, selected: null };
}
 
function baseLabels(M, statusOf) {
var C = M.board.conclusions, T = M.board.terms;
return C.map(function (c, ci) {
var s = {};
PROFILES.forEach(function (p) {
if (!M.frames[p]) return;
var seen = {}, b = 0;
M.frames[p].forEach(function (d) { if (d.active && T[d.ti].conclusion === c.id && !seen[d.ti]) { seen[d.ti] = true; b++; } });
if (b) {
s[b === 1 ? '1 term' : b + ' terms'] = true; s['No support left'] = true; s.Unchanged = true;
for (var k = 1; k < b; k++) s[k + ' of ' + b + ' terms left'] = true;
} else {
var st = statusOf(ci, p);
s[st ? 'No support: ' + FB.Words.status(st, c.gap) + ', so no term' : 'No support, so no term'] = true;
}
});
return s;
});
}

function ordered(value) {
var out = {};
KINDS.forEach(function (k) { out[k] = (value && value[k]) || []; });
return out;
}
 
function withdrawText(v, graph) {
var lines = ['Withdrawn: ' + FB.pyDumps(ordered(v.withdrawn))];
var un = ordered(v.unmatched);
if (KINDS.some(function (k) { return un[k].length; })) lines.push('Not found in the graph: ' + FB.pyDumps(un));
var s = v.summary;
lines.push(s.supported_before + ' supported claim occurrences before, ' + s.supported_after + ' after; ' + s.affected_claims + ' affected, ' +
s.unaffected_supported + ' unaffected.');
CLASSES.forEach(function (k) { lines.push('  ' + k + ': ' + s.classifications[k]); });
v.changes.forEach(function (r) { lines.push('  ' + pad(r.classification, 34) + ' ' + r.paper_id + ' ' + r.local_claim_id); });
['supported', 'unsupported_before'].forEach(function (kind) {
((v.unchanged || {})[kind] || []).forEach(function (q) {
var detail = graph.details[q];
var label = kind === 'supported' ? 'unchanged_supported' : kind;
lines.push('  ' + pad(label, 34) + ' ' + detail.paper_id + ' ' + detail.local_claim_id);
});
});
if (v.outside_l1 && Object.keys(v.outside_l1).length) lines.push('  keep support only outside L1: ' + v.outside_l1.lose_licensed_support_keep_outside_l1.length);
var p = v.propositions;
lines.push('Propositions losing all support: ' + p.lose_all_support.length + '; keeping support through another occurrence: ' +
p.keep_support_through_another_occurrence.length);
return lines.join('\n') + '\n';
}


function judgeText(j) { return FB.pyDumps(j.summary) + '\n'; }
function graphText(g) { return FB.pyDumps(g.counts) + '\n'; }
function checkText(c) {
return c.note + '\n';
}
FB.Live = { parseRecords: parseRecords, parseTokens: parseTokens, withMenuKeys: withMenuKeys, stayOpen: stayOpen, certPairs: certPairs,
boardModel: boardModel, viewOf: viewOf, baseLabels: baseLabels, withdrawText: withdrawText, judgeText: judgeText,
graphText: graphText, checkText: checkText, canon: canon, query: query };

function mount(page) {
var BENCH = DATA.bench, EX = DATA.examples, OUT = DATA.outputs, META = DATA.meta || {};
var REL = (DATA.relations || {}).relations || {}, BC = BENCH.bench_copy, links = DATA.links || {};
var MENU = BENCH.menu_keys;
function $(id) { return document.getElementById(id); }
var $bench = $('lb-bench'), $runtime = $('lb-runtime'), $result = $('lb-result'), $error = $('lb-error'), $retry = $('lb-retry');
var $text = $('lb-record-text'), $tokText = $('lb-token-text');
var phone = window.matchMedia ? window.matchMedia('(max-width: 719px)') : { matches: false };
var S = {
src: null, sources: [], rows: null, profile: 'library', sel: emptySel(), selected: 0, tab: 'cli',
judge: {}, check: {}, stay: {}, graphs: {}, reports: {}, digests: {}, origin: 'none', computedAt: '',
M: null, board: null, labels: null, caseMasks: null, progress: '', unknownInLink: false, pendingHash: null
};
function emptySel() { return { tokens: [], contracts: [], conditions: [], defeaters: [], problematic: false }; }
function selEmpty() { return !S.sel.problematic && KINDS.every(function (k) { return !S.sel[k].length; }); }

var h = [];
h.push('<div class="bench-grid">');
h.push('<div class="b-act"><button type="button" data-act="prob" aria-pressed="false">Fail every line Cellosaurus flags</button>' +
'<button type="button" class="quiet" data-act="reset">Reset the bench</button></div>');
h.push('<div class="b-board-wrap"><p class="tally" aria-hidden="true"></p><div class="lb-board-holder"></div>' +
'<p class="board-key" aria-hidden="true"><span class="sq"></span>term holds<span class="sq is-cut"></span>term removed</p><p class="b-warn" hidden></p></div>');
h.push('<p class="b-summary" aria-live="polite"></p><p class="b-reading"></p><p class="b-link-note" hidden></p>');
h.push('<form class="drawer" aria-label="Elements of the graph to withdraw" onsubmit="return false">' +
'<div class="lb-filter"><label for="lb-search" class="el-note">Filter the elements of the graph by name or text</label>' +
'<input type="search" id="lb-search" autocomplete="off"></div>' +
'<fieldset data-kind="tokens"><legend>Cell lines and other reagents</legend><div class="lb-opts"></div></fieldset>' +
'<fieldset data-kind="contracts"><legend>Rules for techniques</legend><div class="lb-opts el-scroll"></div></fieldset>' +
'<fieldset data-kind="conditions"><legend>Conditions</legend><div class="lb-opts el-scroll"></div></fieldset>' +
'<fieldset data-kind="defeaters"><legend>Known failures</legend><div class="lb-opts el-scroll"></div></fieldset></form>');
h.push('</div>');
h.push('<p class="legend">Each square is one term, which joins an experiment to a conclusion through the rules for the technique that support it. ' +
'A term holds while its rules, its experiment, the experiment\'s reagents and the conditions of its rules hold; its square is filled while it holds and dashed when it does not. ' +
'Each conclusion is one formalized claim, which the command line calls a claim occurrence, and it holds while any of its terms holds. ' +
'The word beside a conclusion is the status judge gives the record, and a withdrawal does not change it; the label after it says what the withdrawal leaves. ' +
'Select a conclusion to read its certificate.<span class="lb-bracket"> The bracket at the right marks one proposition stated by more than one conclusion; it turns dashed once none of them keeps support.</span></p>');
h.push('<details class="aslist"><summary>Read the board as a table</summary><div class="as-table"></div><div class="lb-props"></div></details>');
h.push('<div class="bench-below"><div class="below-limits lb-paper"></div><div class="cert" aria-live="off"></div></div>');
h.push('<div class="commands"><h3>Commands for this state</h3><div class="tabs" role="tablist" aria-label="Show the commands as">' +
['cli', 'py', 'mcp'].map(function (k, i) { return '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (i === 0) + '">' + esc(BC.commands_tabs[i]) + '</button>'; }).join('') +
'</div><div class="codebox"><pre class="log" tabindex="0" aria-label="Commands that reproduce this state"></pre></div><p class="lognote"></p>' +
'<div class="btn-row"><button type="button" class="quiet" data-act="copy">' + esc(BC.copy_button) + '</button></div></div>');
h.push('<div class="runtime"><p class="live-status"></p></div>');
$bench.innerHTML = h.join('');
$bench.classList.add('is-live');
function q(sel) { return $bench.querySelector(sel); }

function isCase() { return S.src && S.src.kind === 'case'; }
function words(n) {
var u = unscoped(n);
if (isCase()) return FB.caseNameWords(u, S.src.paraphrases || {});
return FB.nameText(u) || FB.caseNameWords(u, {});
}
function nameItem(n, tag) {
var u = unscoped(n);
return '<li class="' + (tag ? 'tag-open' : '') + '"><span>' + esc(words(u)) + '</span> <code class="nm" title="' + esc(u) + '">' + esc(u.slice(u.indexOf('/') + 1)).replace(/([\/_])/g, '$1<wbr>') + '</code></li>';
}

function practiceSources(letters) {
return letters.split('').map(function (k) {
return { pk: k, record: EX.records[k], file: 'record_' + k + '_SIMULATED.json', base: canon(EX.records[k]), simulated: true,
paper: { year: k, citation: 'SIMULATED paper ' + k, short: 'Paper ' + k, pmid: null }, overlay: null };
});
}
function caseSources(slug) {
var info = BENCH.cases.filter(function (c) { return c.slug === slug; })[0], live = DATA['live:' + slug], D = DATA['case:' + slug];
var B = D.board, overlay = { conclusions: {}, experiments: {}, reagents: {} };
B.conclusions.forEach(function (c) { overlay.conclusions[c.key] = { text: c.text, label: c.label, note: c.note }; });
B.experiments.forEach(function (x) { overlay.experiments[x.key] = x.text; });
B.reagents.forEach(function (r) { overlay.reagents[r.token.toLowerCase()] = r.name; });
return info.papers.map(function (p) {
var rec = live.records[p.record];
return { pk: p.id, record: rec, file: p.record, base: canon(rec), overlay: overlay,
paper: { year: p.year, citation: p.citation, short: p.short, pmid: p.pmid, doi: p.doi } };
});
}
function sourceLabel() {
var s = S.src;
if (!s) return '';
if (s.kind === 'practice') return (s.letters.length > 1 ? 'SIMULATED papers ' + s.letters.charAt(0) + ' to ' + s.letters.charAt(s.letters.length - 1) : 'SIMULATED record ' + s.letters) + (s.edited ? ', as you edited them' : '');
if (s.kind === 'case') return 'The records of the case “' + s.title + '”' + (s.edited ? ', as you edited them' : '');
return S.sources.length > 1 ? 'Your ' + S.sources.length + ' records' : 'Your record';
}
function unchanged() {
return S.src && S.src.kind !== 'pasted' && S.sources.every(function (s) { return s.unchanged; }) && S.rowsUnchanged;
}
function tokenFile() {
if (!S.rows) return null;
if (S.src.kind === 'practice' && S.rowsUnchanged) return BENCH.practice.tokens;
if (S.src.kind === 'case' && S.rowsUnchanged) return S.src.tokens;
return 'tokens.json';
}

function call(method, args) { return FB.runtime.call(method, args); }
function runtimeText() {
var built = S.origin === 'build';
return FB.runtime.describe(built);
}
function writeRuntime() {
$runtime.textContent = runtimeText();
$retry.hidden = FB.runtime.state !== 'failed';
}
function showError(head, message, hint) {
$error.innerHTML = '';
if (!message) { $error.hidden = true; return; }
var text = String(message);
if (!/[.!?]$/.test(text)) text += '.';
$error.appendChild(FB.el('p', {}, [FB.el('strong', { text: head + ' ' }), text]));
if (hint) $error.appendChild(FB.el('p', { text: hint }));
$error.hidden = false;
}
function fixHint(message) {
var m = String(message);
if (/needs a paper_id/.test(m)) return 'Add a paper_id field at the top level of the record.';
if (/has no extraction/.test(m)) return 'Add the extraction object that formalbio map writes, with its entities, experiments and claims.';
if (/occurrence_id/.test(m)) return 'Each claim needs the occurrence_id that formalbio map assigns when it validates a record.';
if (/absent experiment/.test(m)) return 'Every experiment id that a claim or reagent row cites must appear in extraction.experiments.';
if (/absent entity/.test(m)) return 'Every entity_id in a claim\'s arguments must appear in extraction.entities.';
if (/does not define/.test(m)) return 'Use a relation identifier of the registry; the Relations page lists all of them.';
if (/relation_id/.test(m)) return 'Give each claim a relation_id string from the registry.';
if (/repeated/.test(m)) return 'Give every experiment and every claim a unique id.';
if (/has no attribute 'get'|list indices|not subscriptable/.test(m)) return 'extraction.claims, extraction.experiments and extraction.entities must each be a list of JSON objects.';
if (/token|identifier|namespace/i.test(m)) return 'Check the reagent rows: each row names the paper_id of a record in the set and experiment ids of that record.';
return 'Check the record against its record format; formalbio validate checks it in full on the command line.';
}

function judgeOf(pk, p) { return S.judge[pk] && S.judge[pk][p]; }
function pairsOf(pk, p, local) {
var j = judgeOf(pk, p);
if (!j) return [];
return certPairs(j, S.stay[pk] && S.stay[pk][p])[local] || [];
}
function statusOf(ci, p) {
var c = S.M.board.conclusions[ci];
return bestStatus(pairsOf(c.paper, p, localOf(c.key)));
}
function gapOf(ci) {
var c = S.M.board.conclusions[ci], pairs = pairsOf(c.paper, 'library', localOf(c.key));
if (!pairs.length) return c.gap || null;
return pairs.some(function (j) { return (j.gap || FB.Words.gapOf(j.status, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null)) === 'claim'; }) ? 'claim' : 'library';
}
function statusText(ci) { return FB.Words.status(statusOf(ci, 'library'), gapOf(ci)); }

function setPressed(pick) {
Array.prototype.forEach.call(document.querySelectorAll('[data-pick]'), function (b) {
b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === pick));
});
}
function fillEditor() {
var recs = S.sources.map(function (s) { return s.record; });
$text.value = JSON.stringify(recs.length === 1 ? recs[0] : recs, null, 1);
$tokText.value = S.rows ? JSON.stringify(S.rows, null, 1) : '';
$('lb-paste').textContent = 'Edit the record';
}
var pickSeq = 0;
function pick(spec, opts) {
opts = opts || {};
showError('');
var m = /^(case|practice):(.+)$/.exec(spec);
if (!m) return;
var my = ++pickSeq; 
if (m[1] === 'practice') {
var letters = m[2].split('').filter(function (k) { return 'ABCD'.indexOf(k) >= 0; }).join('');
if (!letters) return;
setPressed(spec);
var rows = EX.tokens.rows;
start({ kind: 'practice', letters: letters, pick: spec }, practiceSources(letters), rows, true, opts);
return;
}
var slug = m[2], info = BENCH.cases.filter(function (c) { return c.slug === slug; })[0];
if (!info) return;
setPressed(spec);
var base = FB.base();
$result.textContent = 'Loading the records of the case.';
Promise.all(['', '.live', '.digests'].map(function (k) { return FB.loadScript(base + 'data/cases/' + slug + k + '.js'); })).then(function () {
if (my !== pickSeq) return;
var D = DATA['case:' + slug], live = DATA['live:' + slug];
var files = info.papers.map(function (p) { return p.id; });
var rows = live.tokens ? live.tokens.filter(function (r) { return info.papers.some(function (p) { return p.paper_id === r.paper_id; }); }) : null;
start({ kind: 'case', slug: slug, title: info.title, pick: spec, tokens: info.tokens, folder: info.folder, paraphrases: D.paraphrases || {},
model: FB.CaseModel(slug), papers: files }, caseSources(slug), rows, true, opts);
}, function (err) { if (my === pickSeq) showError('The case records did not load.', err.message, 'Reload the page to try again.'); });
}
function start(src, sources, rows, fresh, opts) {
S.src = src; S.sources = sources; S.rows = rows;
S.rowsBase = rows ? canon(rows) : 'null';
sources.forEach(function (s) { s.unchanged = true; });
S.rowsUnchanged = true;
S.caseMasks = null;
if (fresh) fillEditor();
$('lb-record-note').hidden = true;
begin(opts);
}
function begin(opts) {
opts = opts || {};
S.judge = {}; S.check = {}; S.stay = {}; S.graphs = {}; S.reports = {}; S.digests = {}; S.compare = {};
S.M = null; S.runId = (S.runId || 0) + 1; S.staleNote = false;
S.drawIn = !opts.link; 
wSeq++;
S.sel = opts.sel || emptySel();
S.profile = 'library';
S.unknownInLink = !!opts.unknown;
S.origin = 'none';
if (!S.pendingSel) writeHash();
if (S.src.kind === 'practice' && unchanged()) useBuild();
if (S.origin === 'build') {
if (S.pendingSel) { applyLink(S.pendingSel); S.pendingSel = null; PROFILES.forEach(function (p) { S.reports[p] = prebuilt(p, request()); }); }
drawAll('instant');
} else hideBench();
compute();
}
 
function useBuild() {
var letters = S.src.letters;
letters.split('').forEach(function (k) {
S.judge[k] = {};
PROFILES.forEach(function (p) { S.judge[k][p] = OUT.judge[k][p]; });
S.check[k] = OUT.check[k]['library'];
S.stay[k] = BENCH.practice.stay_open[k];
});
if (letters === 'ABCD') PROFILES.forEach(function (p) { S.graphs[p] = OUT.graph[p]; });
else return; 
S.origin = 'build';
buildBoard();
PROFILES.forEach(function (p) { S.reports[p] = prebuilt(p, request(p)); });
}
function prebuilt(p, req) {
if (S.src.kind !== 'practice' || S.src.letters !== 'ABCD' || !unchanged()) return null;
var cases = OUT.withdraw[p] || {};
var keys = Object.keys(cases);
for (var i = 0; i < keys.length; i++) {
var r = cases[keys[i]].report.requested;
if (canon([r.tokens, r.contracts, r.conditions, r.defeaters, r.problematic]) === canon([req.tokens, req.contracts, req.conditions, req.defeaters, req.problematic])) {
return { req: canon(args(req)), report: cases[keys[i]].report, digest: OUT.digests['withdraw/' + p + '/' + keys[i]], built: 'withdraw/' + p + '/' + keys[i] };
}
}
return null;
}
var runSeq = 0;
function compute() {
var my = ++runSeq, rt = FB.runtime;
writeRuntime();
if (rt.state === 'failed') { unavailable(); return; }
if (rt.state !== 'ready') {
writeResult();
rt.ready.then(function () { if (my === runSeq) compute(); }, function () { if (my === runSeq) compute(); });
return;
}
var sources = S.sources, rows = S.rows, recs = sources.map(function (s) { return s.record; });
var judge = {}, check = {}, graphs = {}, digests = {}, fail = null, total = sources.length * 4 + 3, done = 0;
var chain = Promise.resolve();
function step(fn) {
chain = chain.then(function () {
if (my !== runSeq || fail) return null;
S.progress = 'Running formalbio in this browser: call ' + (++done) + ' of ' + total + '.';
writeResult();
return fn();
});
}
PROFILES.forEach(function (p) {
sources.forEach(function (s) {
step(function () {
return call('judge', { record: s.record, profile: p }).then(function (o) {
if (!o.ok) { fail = { head: 'The record was not judged.', where: s, message: o.error }; return; }
(judge[s.pk] = judge[s.pk] || {})[p] = o.result;
digests['judge|' + s.pk + '|' + p] = o.digest;
});
});
});
});
sources.forEach(function (s) {
step(function () {
return call('check', { record: s.record, profile: 'library' }).then(function (o) {
if (!o.ok) { fail = { head: 'The record was not checked.', where: s, message: o.error }; return; }
check[s.pk] = o.result;
digests['check|' + s.pk] = o.digest;
});
});
});
PROFILES.forEach(function (p) {
step(function () {
return call('graph', { key: 'bench|' + p, profile: p, records: recs, tokens: rows }).then(function (o) {
if (!o.ok) { fail = { head: 'The support graph was not built.', message: o.error }; return; }
graphs[p] = o.result;
digests['graph|' + p] = o.digest;
});
});
});
chain.then(function () {
if (my !== runSeq) return null;
S.progress = '';
if (fail) {
var where = fail.where && sources.length > 1 ? ' (' + (fail.where.paper.short || fail.where.record.paper_id) + ')' : '';
showError(fail.head, fail.message + where, fixHint(fail.message));
if (S.origin !== 'build') { S.origin = 'error'; S.M = null; hideBench(); }
writeResult();
return null;
}
var keepStay = S.stay;
S.judge = judge; S.check = check; S.graphs = graphs; S.digests = digests; S.stay = keepStay; S.origin = 'browser'; S.computedAt = FB.timeNow();
S.reports = {};
compareBuild();
buildBoard();
if (S.pendingSel) { applyLink(S.pendingSel); S.pendingSel = null; }
drawAll('instant');
withdrawAll('instant');

var stays = {}, splitChain = Promise.resolve();
sources.forEach(function (s) {
PROFILES.forEach(function (p) {
splitChain = splitChain.then(function () {
if (my !== runSeq) return null;
return call('judge', { record: withMenuKeys(s.record, MENU), profile: p }).then(function (o) {
if (o.ok) (stays[s.pk] = stays[s.pk] || {})[p] = stayOpen(o.result);
});
});
});
});
return splitChain.then(function () {
if (my !== runSeq) return;
S.stay = stays;

Object.keys(keepStay).forEach(function (k) { if (!S.stay[k]) S.stay[k] = keepStay[k]; });
writeCert();
});
}).catch(function (err) {
if (my !== runSeq) return;
S.progress = '';
showError('formalbio could not run.', String(err && err.message || err), 'Try again, or reload the page.');
writeRuntime(); writeResult();
});
}
function unavailable() {
writeRuntime();
if (S.origin !== 'build') hideBench();
writeResult();
}

function compareBuild() {
var out = { match: [], differ: [] };
if (!unchanged() && S.src.kind !== 'pasted') {

}
S.sources.forEach(function (s) {
if (!s.unchanged || S.src.kind === 'pasted') return;
PROFILES.forEach(function (p) {
var want = builtDigest('judge', s, p);
if (want) (S.digests['judge|' + s.pk + '|' + p] === want ? out.match : out.differ).push({ kind: 'judge', s: s, p: p, want: want });
});
var wantC = builtDigest('check', s);
if (wantC) (S.digests['check|' + s.pk] === wantC ? out.match : out.differ).push({ kind: 'check', s: s, p: 'library', want: wantC });
});
if (unchanged()) {
PROFILES.forEach(function (p) {
var want = builtDigest('graph', null, p);
if (want) (S.digests['graph|' + p] === want ? out.match : out.differ).push({ kind: 'graph', p: p, want: want });
});
}
S.compare = out;
}
function builtDigest(kind, s, p) {
if (S.src.kind === 'practice') {
if (kind === 'judge') return OUT.digests['judge/' + s.pk + '/' + p];
if (kind === 'check') return OUT.digests['check/' + s.pk + '/library'];
return S.src.letters === 'ABCD' ? OUT.digests['graph/' + p] : null;
}
if (S.src.kind === 'case') {
var d = BENCH.cases.filter(function (c) { return c.slug === S.src.slug; })[0].digests;
if (kind === 'judge') return d.judge[s.file] && d.judge[s.file][p];
if (kind === 'check') return d.check[s.file];
return d.graph[p];
}
return null;
}
function differText(d) {
var what = d.kind === 'graph' ? 'the graph' : d.kind + ' of ' + d.s.file;
var got = d.kind === 'graph' ? S.digests['graph|' + d.p] : d.kind === 'check' ? S.digests['check|' + d.s.pk] : S.digests['judge|' + d.s.pk + '|' + d.p];
var at = '';
if (S.src.kind === 'practice') {
var built = d.kind === 'graph' ? OUT.graph[d.p] : d.kind === 'check' ? OUT.check[d.s.pk]['library'] : OUT.judge[d.s.pk][d.p];
var mine = d.kind === 'graph' ? S.graphs[d.p] : d.kind === 'check' ? S.check[d.s.pk] : S.judge[d.s.pk][d.p];
at = ' at ' + (FB.firstDifference(built, mine) || 'an unknown path');
}
return what + at + ' (sha256 ' + String(got).slice(0, 12) + ' here, ' + d.want.slice(0, 12) + ' in the build)';
}
function writeResult() {
var label = sourceLabel(), parts = [];
FB.clear($result);
if (!S.src) { $result.textContent = ''; return; }
if (S.progress) parts.push(S.progress);
else if (S.origin === 'build') parts.push('Computed by formalbio ' + META.version + ' when the site was built.' +
(FB.runtime.state === 'failed' ? ' The Python runtime did not load, so only the withdrawals the build computed can be shown.' : ' The same calls run in this browser once the Python runtime is ready.'));
else if (S.origin === 'browser') parts.push('Computed in this browser by formalbio ' + META.version + ' at ' + S.computedAt + '.');
else if (S.origin === 'error') parts.push('Not computed; the message below gives the reason.');
else if (FB.runtime.state === 'failed') {
parts.push(S.src.kind === 'case' ? 'It cannot run here, because the Python runtime did not load. The case page shows every state of these records computed when the site was built.'
: 'It cannot run here, because the Python runtime did not load. The command line gives the same output; the commands appear here once the record set has run.');
} else parts.push(FB.runtime.state === 'ready' ? 'It is running in this browser.' : 'It runs when the Python runtime is ready.');
$result.appendChild(document.createTextNode((S.staleNote ? 'Showing the previous record set. ' : '') + label + '. ' + parts.join(' ')));
if (S.origin === 'browser') {
var c = S.compare || { match: [], differ: [] }, n = c.match.length + c.differ.length;
var partial = S.src.kind !== 'pasted' && !unchanged();
var editedFiles = partial ? S.sources.filter(function (s) { return !s.unchanged; }).map(function (s) { return s.file; }) : [];
var liveOnly = partial ? ' ' + (editedFiles.length ? 'Judge and check of ' + list(editedFiles) + ' and the graph' : 'The graph') + ' ran in this browser only; the build has no output for ' + (editedFiles.length ? 'them' : 'it') + '.' : '';
if (S.src.kind === 'pasted') $result.appendChild(document.createTextNode(' The build has no output for this record set to compare.'));
else if (!n) $result.appendChild(document.createTextNode(' The build has no output for this edited record set to compare.'));
else if (!c.differ.length) $result.appendChild(FB.el('strong', { text: ' Matches the build: ' + plural(n, 'output', 'outputs') + ' of ' + (partial ? 'judge and check' : 'judge, check and graph') + ' that the build also computed have its sha256.' }));
else $result.appendChild(FB.el('strong', { text: ' Differs from the build: ' + differText(c.differ[0]) + '.' }));
if (n && liveOnly) $result.appendChild(document.createTextNode(liveOnly));
}
writeLive();
}
 
function writeLive() {
var line = q('.live-status');
if (!S.src || !S.M) { line.textContent = ''; return; }
var w = S.reports[S.profile], key = canon(args(request()));
if (!w || w.req !== key) { line.textContent = S.origin === 'browser' ? 'The withdrawal of this state is running in this browser.' : ''; return; }
if (S.origin === 'build') { line.textContent = 'This withdrawal was computed by formalbio ' + META.version + ' when the site was built.'; return; }
var t = 'Withdrawal computed in this browser by formalbio ' + META.version + ', report sha256 ' + String(w.digest).slice(0, 12) + '. ';
if (!w.built) t += S.src.kind === 'pasted' || !unchanged() ? 'The build has no withdrawal of this record set to compare.' : 'The build did not compute this withdrawal.';
else if (w.digest === w.want) t += 'It matches the build' + (w.state ? '\u2019s withdrawal of the same state on the case page' : '') + '.';
else t += 'It differs from the build' + (w.state ? '\u2019s withdrawal of the same state on the case page' : '') + ', whose sha256 is ' + String(w.want).slice(0, 12) + '.';
line.textContent = t;
}

var boardN = 0;
function buildBoard() {
var M = boardModel(S.sources, S.graphs);
S.M = M;
S.labels = baseLabels(M, statusOf);
var first = M.board.conclusions.map(function (c, ci) { return ci; }).filter(function (ci) { return M.termsOfConcl[ci].length; })[0];
S.selected = first === undefined ? 0 : first;
showBench();
makeBoard();
writeDrawer();
}
function makeBoard() {
var holder = q('.lb-board-holder'), M = S.M, B = M.board;
var div = document.createElement('div');
div.className = 'board';
div.setAttribute('role', 'group');
div.setAttribute('aria-label', 'Support board of this record set: ' + list(B.columns.filter(function (k) { return k !== 'reagent' || B.reagents.length; }).map(function (k) { return B.column_heads[k].toLowerCase(); })) + ', by paper');
holder.innerHTML = '';
holder.appendChild(div);
M.slug = 'live' + (++boardN);
S.board = FB.Board(div, M, {
links: links,
labels: function (ci) { return Object.keys(S.labels[ci]); },
statuses: function (ci) { return STATUS_ORDER.filter(function (st) { return PROFILES.some(function (p) { return statusOf(ci, p) === st; }); }); },
onSelect: function (ci) { select(ci, true); },
onReagent: function (id) { toggle(id); }
});
q('.lb-bracket').hidden = !B.propositions.length;
}


function drawIn() {
if (FB.reducedMotion()) return;
var delays = { rx: 0, rt: 0, xt: 80, tc: 160 };
Array.prototype.forEach.call(q('.lb-board-holder').querySelectorAll('.board-wires path'), function (p) {
if (!p.animate || !p.getTotalLength || p.classList.contains('is-off') || p.classList.contains('is-cut')) return;
var len = p.getTotalLength(), kind = (p.id.split('-w-')[1] || '').slice(0, 2);
p.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }],
{ duration: 240, delay: delays[kind] || 0, easing: 'ease-out', fill: 'backwards' });
});
}
function showBench() { $bench.hidden = false; $('lb-placeholder').hidden = true; $('lb-claims-sec').hidden = false; $('lb-raw-sec').hidden = false; }
function hideBench() {
$bench.hidden = true; $('lb-claims-sec').hidden = true; $('lb-raw-sec').hidden = true;
var p = $('lb-placeholder');
p.hidden = false;
p.innerHTML = !S.src ? 'Open or paste a record to build its board. The six cases above are complete records you can edit.'
: S.origin === 'error' ? 'The board appears once formalbio accepts the record set.'
: FB.runtime.state === 'failed' ? 'The board of this record set needs the Python runtime, which did not load.' +
(isCase() ? ' <a href="' + FB.base() + 'cases/' + esc(S.src.slug) + '.html">The case page</a> shows every state of these records computed when the site was built.' : '')
: 'The board appears when formalbio has judged and graphed the record set in this browser.';
}

function elementsOf(g) {
var terms = g.derivations.concat(g.derivations_with_outside_l1 || []);
var out = { tokens: {}, contracts: {}, conditions: {}, defeaters: {} };
terms.forEach(function (d) {
d.tokens.forEach(function (t) { out.tokens[query(t)] = out.tokens[query(t)] || t; });
d.contracts.forEach(function (c) { out.contracts[c] = c; });
d.conditions.forEach(function (n) { var u = unscoped(n); (out.conditions[u] = out.conditions[u] || []).push(n.split('|')[0]); });
d.defeaters.forEach(function (n) { var u = unscoped(n); (out.defeaters[u] = out.defeaters[u] || []).push(n.split('|')[0]); });
});
(g.tokens || []).forEach(function (r) {
if (isObj(r) && r.namespace && r.identifier !== null && r.identifier !== undefined && r.identifier !== '') {
var id = r.namespace + ':' + r.identifier;
out.tokens[query(id)] = out.tokens[query(id)] || id;
}
});
return out;
}
function writeDrawer() {
var g = S.graphs[S.profile];
if (!g) return;
var e = elementsOf(g), R = S.M.board.reagents;
KINDS.forEach(function (k) {
var box = q('fieldset[data-kind="' + k + '"] .lb-opts'), keys = Object.keys(e[k]).sort(), hh = [];


var absent = S.sel[k].filter(function (v) { return !(v in e[k]); }).sort();
keys.concat(absent).forEach(function (v) {
var id = PREFIX[k] + ':' + v, nm, sub = '';
if (!(v in e[k])) {
nm = k === 'tokens' || k === 'contracts' ? code(v) : esc(words(v));
sub = (k === 'conditions' || k === 'defeaters' ? '<code>' + esc(v.slice(v.indexOf('/') + 1)).replace(/([\/_])/g, '$1<wbr>') + '</code>, ' : '') + 'not in the map';
hh.push('<label class="opt" data-id="' + esc(id) + '" data-search="' + esc((v + ' ' + (k === 'conditions' || k === 'defeaters' ? words(v) : '')).toLowerCase()) + '">' +
'<input type="checkbox" data-id="' + esc(id) + '"><span class="nm">' + nm + '</span><span class="sub">' + sub + '</span></label>');
return;
}
if (k === 'tokens') {
var r = R.filter(function (x) { return x.token.toLowerCase() === e.tokens[v].toLowerCase(); })[0];
nm = esc(r ? r.name : e.tokens[v]);
sub = (r ? (r.problematic ? 'flagged as problematic in Cellosaurus' + (r.category ? ', ' + esc(r.category) : '') + (r.iclac.length ? '; ' + esc(r.iclac.join(', ')) : '')
: r.kind === 'cell_line' ? 'not flagged' : r.decision === 'agent_asserted' ? 'an agent-asserted identifier' : esc(FB.Words.kind(r.kind || 'reagent'))) + (r.simulated ? ', SIMULATED' : '') + '<br>' : '') + code(e.tokens[v]);
} else if (k === 'contracts') {
var card = FB.contract(v);
nm = esc(FB.Words.title(v, card && card.title || v)) + ' (' + code(v) + ')';
sub = card && card.description ? esc(card.description) : '';
} else {
nm = esc(words(v));
var scopes = uniq(e[k][v]);
sub = '<code title="' + esc(v) + '">' + esc(v.slice(v.indexOf('/') + 1)).replace(/([\/_])/g, '$1<wbr>') + '</code>' + (scopes.length > 1 ? ' under ' + scopes.length + ' techniques' : '');
}
hh.push('<label class="opt" data-id="' + esc(id) + '" data-search="' + esc((v + ' ' + (nm + ' ' + sub).replace(/<wbr>/g, '').replace(/<[^>]*>/g, ' ')).toLowerCase()) + '">' +
'<input type="checkbox" data-id="' + esc(id) + '"><span class="nm">' + nm + '</span>' + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</label>');
});
if (!keys.length) hh.push('<p class="el-note">' + (k === 'tokens' ? 'No reagent row names an experiment of this graph.' : 'None in this graph.') + '</p>');
if (k === 'tokens' && S.M.unresolved) hh.push('<p class="el-note">' + plural(S.M.unresolved, 'reagent row has', 'reagent rows have') + ' no identifier, so nothing can fail ' + (S.M.unresolved === 1 ? 'it' : 'them') + '.</p>');
box.innerHTML = hh.join('');
q('fieldset[data-kind="' + k + '"] legend').textContent = { tokens: 'Cell lines and other reagents', contracts: 'Rules for techniques', conditions: 'Conditions', defeaters: 'Known failures' }[k] + ' (' + keys.length + ')';
});
filterDrawer();
}
function filterDrawer() {
var t = q('#lb-search').value.trim().toLowerCase();
KINDS.forEach(function (k) {
var box = q('fieldset[data-kind="' + k + '"] .lb-opts'), shown = 0;
Array.prototype.forEach.call(box.querySelectorAll('label.opt'), function (l) {
l.hidden = !!t && l.getAttribute('data-search').indexOf(t) < 0;
if (!l.hidden) shown++;
});
var note = box.querySelector('.lb-none');
if (!note) { note = FB.el('p', { class: 'el-note lb-none', text: 'None matches the filter.' }); box.appendChild(note); }
note.hidden = shown > 0 || !box.querySelectorAll('label.opt').length;
});
}
function writeDrawerState() {
Array.prototype.forEach.call($bench.querySelectorAll('.drawer label.opt[data-id]'), function (o) {
var id = o.getAttribute('data-id'), k = KIND_OF[id.charAt(0)], v = id.slice(2), on = S.sel[k].indexOf(v) >= 0;
o.querySelector('input').checked = on;
var byFlag = k === 'tokens' && S.sel.problematic && failedByFlag(v);
o.classList.toggle('is-on', on || byFlag);
});
q('[data-act="prob"]').setAttribute('aria-pressed', String(S.sel.problematic));
}
function failedByFlag(v) {
var w = curReport();
return !!(w && w.withdrawn.tokens.some(function (t) { return query(t) === v; }));
}

function caseMasks() {
if (S.caseMasks || !isCase() || !unchanged()) return S.caseMasks;
var M = S.src.model, map = {};
for (var mask = 0; mask < M.perFrame; mask++) {
var a = M.withdrawArgs(mask), key = {};
KINDS.forEach(function (k) { key[k] = a[k].slice().sort(); });
key.problematic = a.problematic;
map[canon(key)] = mask;
}
S.caseMasks = map;
return map;
}


function request() {
var r = {};
KINDS.forEach(function (k) { r[k] = S.sel[k].slice().sort(); });
r.problematic = !!S.sel.problematic;
var masks = caseMasks();
if (masks && canon(r) in masks) {
var mask = masks[canon(r)], a = S.src.model.withdrawArgs(mask);
return { tokens: a.tokens, contracts: a.contracts, conditions: a.conditions, defeaters: a.defeaters, problematic: a.problematic, mask: mask };
}
return r;
}
function args(req) { return { tokens: req.tokens, contracts: req.contracts, conditions: req.conditions, defeaters: req.defeaters, problematic: req.problematic }; }
function curReport() { var r = S.reports[S.profile]; return r && r.req === canon(args(request())) ? r.report : null; }
var wSeq = 0;
function withdrawAll(mode) {
var my = ++wSeq, req = request(), key = canon(args(req));
if (S.origin !== 'browser') {
PROFILES.forEach(function (p) { S.reports[p] = prebuilt(p, args(req)); });
paint(mode);
return Promise.resolve();
}
var cur = 'library';
function one(p) {
if (S.reports[p] && S.reports[p].req === key) return Promise.resolve(S.reports[p]);
return call('withdraw', { key: 'bench|' + p, tokens: req.tokens, contracts: req.contracts, conditions: req.conditions,
defeaters: req.defeaters, problematic: req.problematic }).then(function (o) {
if (!o.ok) throw new Error(o.error);
var entry = { req: key, report: o.result, digest: o.digest };
var built = builtWithdraw(p, req);
if (built) { entry.built = true; entry.want = built.want; entry.state = built.state; }
if (my === wSeq) S.reports[p] = entry;
return entry;
});
}
return one(cur).then(function () {
if (my !== wSeq) return null;
showError('');
paint(mode);
writeLinkNote(); writeResult();
return null;
}).catch(function (err) {
if (my !== wSeq) return;
showError('The withdrawal could not run.', String(err && err.message || err), 'Reset the bench and try a smaller selection, or run formalbio withdraw on the command line.');
paint('instant');
});
}
function builtWithdraw(p, req) {
if (S.src.kind === 'practice') {
var pb = prebuilt(p, args(req));
return pb ? { want: pb.digest, state: null } : null;
}
if (isCase() && unchanged() && req.mask !== undefined) {
var M = S.src.model, i = M.index(p, 'asis', req.mask), dig = DATA['digests:' + S.src.slug];
return i >= 0 && dig ? { want: dig.sha256[i], state: M.key(p, 'asis', req.mask) } : null;
}
return null;
}

function currentView() {
var rep = curReport();
var v = viewOf(S.M, S.profile, rep, selEmpty() || !rep);
v.selected = S.selected;
v.paperShort = {};
S.M.board.papers.forEach(function (p) { v.paperShort[p.id] = p.short; });
S.M.board.conclusions.forEach(function (c, ci) {
var st = statusOf(ci, S.profile);
v.concl[ci].status = st;
v.concl[ci].gap = gapOf(ci);
if (v.letters[ci] === 'n') v.concl[ci].label = st ? 'No support: ' + statusText(ci) + ', so no term' : 'No support, so no term';
});
return v;
}
function paint(mode) {
if (!S.M) return;
var v = currentView(), grow = false;
v.concl.forEach(function (c, ci) { if (c.label && !S.labels[ci][c.label]) { S.labels[ci][c.label] = true; grow = true; } });
if (grow) { makeBoard(); mode = 'instant'; }
S.board.render(v, { mode: mode });

if (S.drawIn) { S.drawIn = false; requestAnimationFrame(function () { requestAnimationFrame(drawIn); }); }
var rep = curReport(), s = rep ? rep.summary : null;
var after = rep ? s.supported_after : v.supported;
var w = q('.b-warn');
w.hidden = v.held === after;
if (!w.hidden) w.textContent = 'The board shows ' + v.held + ' supported conclusions but the report says ' + after + '. Do not rely on this picture.';
q('.b-summary').innerHTML = summaryHTML(v, rep);
q('.b-reading').innerHTML = readingHTML(rep);
q('.tally').textContent = rep && !selEmpty() ? s.supported_before + ' supported, then ' + s.supported_after : v.supported + ' of ' + v.concl.length + ' supported';
writeLinkNote();
writeDrawerState();
writeTable(v);
writeCert();
writeCommands();
writeClaims();
writeRaw();
writeHash();
writeResult();
}
function drawAll(mode) { if (S.M) { writeDrawer(); paint(mode); } }
function elementWords(k, v) {
if (k === 'tokens') {
var r = S.M.board.reagents.filter(function (x) { return query(x.token) === v; })[0];
return r ? esc(r.name) : code(v);
}
if (k === 'contracts') return esc(FB.Words.title(v, v)) + ' (' + code(v) + ')';
return esc(words(v));
}
function supportedText(before, total, profile) {
var t = total === 1 ? (before ? 'The one formalized conclusion has support' : 'The one formalized conclusion has no support')
: before === total ? 'All ' + total + ' formalized conclusions have support'
: before === 0 ? 'None of the ' + total + ' formalized conclusions has support'
: before + ' of the ' + total + ' formalized conclusions ' + (before === 1 ? 'has' : 'have') + ' support';
return t + '.';
}
function noneStatuses(v) {
return S.M.board.conclusions.map(function (c, ci) { return v.letters[ci] === 'n' ? statusText(ci) : null; }).filter(Boolean);
}
function statusCounts(none) {
return none.filter(function (st, i) { return none.indexOf(st) === i; }).map(function (st) { var n = none.filter(function (z) { return z === st; }).length; return n ? n + ' ' + (n === 1 ? 'is ' : 'are ') + st : ''; }).filter(Boolean);
}
function summaryHTML(v, rep) {
var C = S.M.board.conclusions;
if (!C.length) return 'The record set has no claim, so the board has no conclusion.';
if (selEmpty() || !rep) {
var none = noneStatuses(v);
var t = supportedText(v.supported, C.length, S.profile);
if (none.length) {
var by = statusCounts(none);
if (v.supported === 0) t += ' ' + list(by).charAt(0).toUpperCase() + list(by).slice(1) + ', so ' + (none.length === 1 ? 'it has' : 'they have') + ' no term.';
else if (none.length === 1) t += ' The other is ' + none[0] + ', so it has no term.';
else t += ' Of the other ' + none.length + ', ' + list(by) + ', so they have no term.';
}
if (!selEmpty()) {
t += FB.runtime.state === 'ready' ? ' The selected withdrawal is running in this browser.'
: FB.runtime.state === 'failed' ? ' The selected withdrawal needs the Python runtime, which did not load.'
: ' The selected withdrawal runs when the Python runtime is ready.';
}
return t;
}
var parts = [], asserted = [], out = [];
['tokens', 'contracts', 'conditions'].forEach(function (k) { S.sel[k].forEach(function (x) { parts.push(elementWords(k, x)); }); });
if (S.sel.problematic) {

var byFlag = rep.withdrawn.tokens.filter(function (t) { return S.sel.tokens.indexOf(query(t)) < 0; }).map(function (t) { return elementWords('tokens', query(t)); });
var namedFlagged = S.sel.tokens.some(function (x) { return S.M.board.reagents.some(function (r) { return query(r.token) === x && r.problematic; }); });
var anyLine = S.M.board.reagents.some(function (r) { return r.kind === 'cell_line'; });
parts.push(byFlag.length ? 'every line Cellosaurus flags' + (parts.length ? ' (here ' + list(byFlag) + ')' : ', here ' + list(byFlag))
: namedFlagged ? 'every line Cellosaurus flags' : anyLine ? 'every line Cellosaurus flags, and none of the lines on this board is flagged' : 'every line Cellosaurus flags, and this board has no cell lines');
}
S.sel.defeaters.forEach(function (x) { asserted.push(elementWords('defeaters', x)); });
var s = rep.summary, c = s.classifications;
if (parts.length) out.push('Withdrawn from the graph: ' + list(parts) + '.');
if (asserted.length) out.push('Reported: ' + list(asserted) + '.');
var res = [];
if (c.loses_all_support) res.push(plural(c.loses_all_support, 'loses all support', 'lose all support'));
if (c.loses_derivation_keeps_support) res.push(plural(c.loses_derivation_keeps_support, 'loses a term and keeps support', 'lose a term and keep support'));
if (c.keeps_support_changed_assumptions) res.push(plural(c.keeps_support_changed_assumptions, 'keeps support with changed open assumptions', 'keep support with changed open assumptions'));
if (s.unaffected_supported) res.push(plural(s.unaffected_supported, 'is unchanged', 'are unchanged'));
out.push('Supported conclusions ' + (s.supported_before === s.supported_after ? 'stay at ' + s.supported_after : 'go from ' + s.supported_before + ' to ' + s.supported_after) + (res.length ? ': ' + res.join(', ') : '') + '.');
var noneW = noneStatuses(v);
if (noneW.length) out.push('Of the ' + C.length + ' formalized conclusions, ' + list(statusCounts(noneW)) + ', so ' + (noneW.length === 1 ? 'it has' : 'they have') + ' no term before or after the withdrawal.');
var miss = [];
KINDS.forEach(function (k) { miss = miss.concat(rep.unmatched[k] || []); });
if (miss.length) out.push('Not in this graph: ' + miss.map(code).join(', ') + '.');
return out.join(' ');
}
function readingHTML(rep) {
var t = [];
var o = rep && rep.outside_l1;
if (o && (o.supported_only_outside_l1_before.length || o.lose_licensed_support_keep_outside_l1.length || o.supported_only_outside_l1_after.length)) {
t.push('Support without an intervention: ' + plural(o.supported_only_outside_l1_before.length, 'conclusion has', 'conclusions have') + ' support only from terms without the intervention premise before the withdrawal, and ' +
plural(o.lose_licensed_support_keep_outside_l1.length, 'conclusion loses', 'conclusions lose') + ' support with nothing open and ' + (o.lose_licensed_support_keep_outside_l1.length === 1 ? 'keeps' : 'keep') + ' support without an intervention.');
}
return t.join(' ');
}
function writeLinkNote() {
var line = q('.b-link-note');
line.hidden = !S.unknownInLink;
line.textContent = S.unknownInLink ? 'Part of this link names an element this graph does not have.' : '';
}


function writeTable(v) {
var M = S.M, B = M.board, rows = [], reag = {};
B.reagents.forEach(function (r, k) { reag[r.id] = k; });
var shortOf = {};
B.papers.forEach(function (p) { shortOf[p.id] = p.short; });
B.terms.forEach(function (t, ti) {
if (!v.present[ti]) return;
var x = B.experiments.filter(function (e) { return e.id === t.experiment; })[0], ci = M.conclIndex[t.conclusion], c = B.conclusions[ci];
var names = x.reagents.map(function (id) { var k = reag[id]; return B.reagents[k].name + (v.failed[k] ? ', failed' : ''); });
rows.push('<tr><td>' + esc(shortOf[c.paper]) + '</td><td>' + esc(names.join('; ') || 'none') + '</td><td>' + esc(x.text) + '</td><td><code>' + esc(t.card) +
'</code></td><td>' + esc(c.text) + '</td><td>' + (!v.before[ti] ? 'inactive before the withdrawal' : v.holding[ti] ? 'holds' : 'removed') + '; conclusion: ' + esc((v.concl[ci].label || '').toLowerCase()) + '</td></tr>');
});
B.conclusions.forEach(function (c, ci) {
if (v.letters[ci] !== 'n' || M.termsOfConcl[ci].some(function (ti) { return v.present[ti]; })) return;
rows.push('<tr><td>' + esc(shortOf[c.paper]) + '</td><td></td><td></td><td></td><td>' + esc(c.text) + '</td><td>' + esc((v.concl[ci].label || '').toLowerCase()) + '</td></tr>');
});
q('.as-table').innerHTML = '<div class="table-scroll"><table class="board-table stack"><caption>Terms of the board</caption><thead><tr>' +
'<th scope="col">Paper</th><th scope="col">' + esc(B.column_heads.reagent) + '</th><th scope="col">Experiment</th><th scope="col">Technique</th>' +
'<th scope="col">Conclusion</th><th scope="col">Term</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
var g = S.graphs[S.profile], rep = curReport(), lost = {}, kept = {};
if (rep) {
rep.propositions.lose_all_support.forEach(function (p) { lost[p.exact_key] = true; });
rep.propositions.keep_support_through_another_occurrence.forEach(function (p) { kept[p.exact_key] = p.still_supported; });
}
var groups = {};
Object.keys(g.claims || {}).forEach(function (qq) { var k = g.claims[qq] && g.claims[qq].exact_key; if (k) (groups[k] = groups[k] || []).push(qq); });
var keys = Object.keys(groups).sort(), pr = [];
var nameOf = function (qq) { var c = B.conclusions[M.conclIndex[M.conclKey[qq]]]; return shortOf[c.paper] + ' ' + localOf(c.key); };
keys.forEach(function (k, i) {
var supported = groups[k].some(function (qq) { return v.letters[M.conclIndex[M.conclKey[qq]]] !== 'n'; });
var word = !supported ? 'no support before the withdrawal' : !rep || selEmpty() ? 'supported' : lost[k] ? 'loses all support'
: kept[k] ? 'keeps support through ' + kept[k].map(nameOf).join(', ') : 'unchanged';
pr.push('<tr><td data-label="Proposition">' + (i + 1) + ' <code class="nm" title="' + esc(k) + '">' + esc(k.slice(0, 26)) + '…</code></td><td data-label="Conclusions">' +
esc(groups[k].map(nameOf).join(', ')) + '</td><td data-label="After">' + esc(word) + '</td></tr>');
});
q('.lb-props').innerHTML = keys.length ? '<div class="table-scroll"><table class="stack"><caption>Propositions' +
': conclusions with the same relation, entities, direction, sign, contexts and readouts share one key, and a proposition keeps support while any of its conclusions does.</caption>' +
'<thead><tr><th scope="col">Proposition</th><th scope="col">Conclusions</th><th scope="col">After the withdrawal</th></tr></thead><tbody>' + pr.join('') + '</tbody></table></div>' : '';
}

function sourceOf(pk) { return S.sources.filter(function (s) { return s.pk === pk; })[0]; }
function claimOf(s, local) { return objects(extraction(s.record).claims).filter(function (c) { return String(c.id) === local; })[0] || {}; }
function paperLine(s) {
var p = s.paper, url = p.pmid && links.pubmed ? links.pubmed + p.pmid + '/' : null;
return (url ? '<a href="' + esc(url) + '">' + esc(p.citation) + '</a>' : esc(p.citation)) + (p.pmid ? ', PMID ' + esc(p.pmid) : '');
}
function certHTML(ci) {
var M = S.M;
if (!M || !M.board.conclusions[ci]) return '';
var c = M.board.conclusions[ci], s = sourceOf(c.paper), local = localOf(c.key), P = S.profile, h = [];
var claim = claimOf(s, local), rel = claim.relation_id || c.relation;
h.push('<h3 class="cert-title">' + esc(c.text) + '</h3>');
h.push('<p class="cert-src">' + paperLine(s) + '. From <code>formalbio judge</code> ' + (S.origin === 'build' ? 'when the site was built' : 'in this browser') +
' on ' + (s.simulated ? 'the SIMULATED record' : isCase() ? 'the agent-written record' : 'the record') + ' <code>' + esc(s.file) + '</code>' + (s.unchanged || S.src.kind === 'pasted' ? '' : ', as you edited it') + '.</p>');
var pairs = pairsOf(s.pk, P, local);
if (!pairs.length) { h.push('<p>The record has no judgement of this claim because no experiment is bound to it.</p>'); return h.join(''); }
var j = pairs[0], st = bestStatus(pairs), cards = [];
h.push('<div class="cert-marks">' + FB.statusMark(st, j.gap || FB.Words.gapOf(st, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null)).outerHTML + '</div>');
pairs.forEach(function (x) { x.candidates.forEach(function (k) { if (cards.indexOf(k.contract) < 0) cards.push(k.contract); }); });
var r = REL[rel], family = c.family || (r && r.family) || '';
var lead = 'The claim states ' + FB.Words.relationHTML(rel || '') + (j.rank === null || j.rank === undefined ? ', a relation outside the registry. ' : ', rank ' + j.rank + ' in the ' + esc(FB.words(family)) + ' family. ');
if (!cards.length) {
h.push('<p>' + lead + (j.ceiling === null || j.ceiling === undefined ? 'None of the techniques its experiment cites has rules for that family'
: j.exceeds_ceiling ? 'That is above ' + j.ceiling + ', the strongest claim of the cited techniques in that family' : 'No cited technique supports ' + FB.Words.relationHTML(rel)) +
', so no cited technique can support it and the claim has no term.' + (c.note ? ' ' + FB.codeHTML(c.note.charAt(0).toUpperCase() + c.note.slice(1)) + '.' : '') + '</p>');
} else {
var totals = [], asserted = [];
pairs.forEach(function (x) { x.candidates.forEach(function (k) { if (totals.indexOf(k.total) < 0) totals.push(k.total); asserted = asserted.concat(k.asserted_defeaters); }); });
var nTerms = pairs.reduce(function (n, x) { return n + x.candidates.length; }, 0);
totals.sort(function (a, b) { return a - b; });
var gloss = 'the rules of a cited technique that list the claim\'s relation within their strongest claim, on one experiment';
var keeps = nTerms === 1 ? 'its one candidate, ' + gloss + ', keeps ' + totals[0]
: totals.length === 1 ? 'each of its ' + nTerms + ' candidates, each using ' + gloss + ', keeps ' + totals[0]
: 'its ' + nTerms + ' candidates, each using ' + gloss + ', keep ' + list(totals.map(String));
var why = st === 'conditional' ? keeps + ' assumptions open, so the best status is ' + FB.Words.status(st) + ' whatever the experiment reports'
: st === 'blocked' ? 'each candidate names a known failure that the record reports, so the claim is ' + FB.Words.status(st)
: 'the best status is ' + FB.Words.status(st, j.gap || FB.Words.gapOf(st, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null));
h.push('<p>' + lead + list(cards.map(function (id) { return esc(FB.Words.title(id, id)) + ' (' + code(id) + ')'; })) + (cards.length === 1 ? ' supports' : ' support') + ' it up to rank ' + j.ceiling + ', so ' +
(cards.length === 1 ? 'the rules can' : 'the rules of each technique can') + ' support the claim. ' + why + '.</p>');
}
var blocks = [];
pairs.forEach(function (x) {
x.candidates.forEach(function (k) {
var sig = k.contract + '|' + ['standing', 'identification', 'reportable', 'unreportable', 'other', 'asserted_defeaters'].map(function (g) { return k[g].join(','); }).join('|');
var b = blocks.filter(function (y) { return y.sig === sig; })[0];
if (b) b.exps.push(x.experiment); else blocks.push({ sig: sig, k: k, exps: [x.experiment] });
});
});
var G = BC.certificate_groups;
var expText = function (id) {
var x = M.board.experiments.filter(function (e) { return e.key === c.paper + ':' + id; })[0];
if (!x) return id;
var w = x.text.split(' ')[0], authors = {};
M.board.papers.forEach(function (pp) { if (pp.short) authors[String(pp.short).split(' ')[0]] = 1; });
return /^[A-Z][a-z]+(?:-[a-z]+)*$/.test(w) && !authors[w] ? x.text.charAt(0).toLowerCase() + x.text.slice(1) : x.text;
};
blocks.forEach(function (b, i) {
var k = b.k, inner = [];
var grp = function (title, items, tag) {
if (!items.length) return;
inner.push('<div class="grp"><h4>' + esc(title) + ' <span class="count">(' + items.length + ')</span></h4><ul class="' + (tag ? 'tags' : 'plain-names') + '">' +
items.map(function (x) { return nameItem(x, tag); }).join('') + '</ul></div>');
};
grp(G.standing, k.standing, false);
grp(G.identification, k.identification, true);
if (k.split) { grp(G.reportable, k.reportable, true); grp(G.unreportable, k.unreportable, true); }
else {
grp('Open control requirements', k.reportable, true);
if (k.reportable.length) inner.push('<p class="cert-note">' + (FB.runtime.state === 'failed'
? 'Which of these a record could report needs the Python runtime, which did not load.'
: 'Which of these a record could report is computed in this browser after the board is drawn.') + '</p>');
}
grp('Other open assumptions', k.other, true);
grp('Reported failures', k.asserted_defeaters, false);
var head = '<a class="id-link" href="' + FB.base() + 'contracts.html#' + esc(k.contract) + '">' + esc(FB.Words.title(k.contract, k.contract)) + ' (' + code(k.contract) + ')</a> on the ' + esc(list(b.exps.map(expText))) +
(b.exps.length > 1 ? ' experiments' : ' experiment') + ', ' + k.total + ' assumptions open';
if (i === 0) h.push('<div class="cand"><p class="cand-head">' + head + '</p>' + inner.join('') + '</div>');
else h.push('<details class="cand"><summary>' + head + '</summary>' + inner.join('') + '</details>');
});
var ck = S.check[s.pk];
if (ck) {
h.push('<p class="cert-note">' + FB.esc(ck.note || "") + '</p>');
var mine = ck.disagreements.filter(function (d) { return d.claim_id === claim.occurrence_id; });
if (mine.length) h.push('<p class="cert-note">' + mine.map(function (d) { return code(d.contract) + ': ' + esc(d.reason); }).join('; ') + '</p>');
}
return h.join('');
}


function paperHTML(ci) {
var M = S.M, c = M.board.conclusions[ci];
if (!c) return '';
var s = sourceOf(c.paper), claim = claimOf(s, localOf(c.key)), h = ['<h3>Source of the selected claim</h3>'];
var exps = objects(extraction(s.record).experiments).filter(function (x) { return (claim.experiment_ids || []).indexOf(x.id) >= 0; });
if (s.simulated && s.unchanged && EX.papers[s.pk]) {
var text = EX.papers[s.pk].text, marks = [];
if (claim.span) marks.push({ start: claim.span.start, end: claim.span.end, cls: 'm-claim' });
exps.forEach(function (x) { if (x.method_span) marks.push({ start: x.method_span.start, end: x.method_span.end, cls: 'm-method' }); });
h.push('<div class="paper"><p class="paper-label">Paper ' + esc(s.pk) + ' (SIMULATED). Green shading marks the selected claim; grey shading marks its experiment\'s method sentence.</p>');
var offset = 0;
text.split('\n').forEach(function (line) {
var startAt = offset;
offset += line.length + 1;
if (!line.trim()) return;
var head = /^#+\s/.exec(line), from = head ? startAt + head[0].length : startAt, to = startAt + line.length, pos = from, out = [];
marks.filter(function (m) { return m.end > from && m.start < to; }).sort(function (a, b) { return a.start - b.start; }).forEach(function (m) {
var a = Math.max(m.start, from), e = Math.min(m.end, to);
if (a < pos) return;
if (a > pos) out.push(esc(text.slice(pos, a)));
out.push('<mark class="' + m.cls + '">' + esc(text.slice(a, e)) + '</mark>');
pos = e;
});
if (pos < to) out.push(esc(text.slice(pos, to)));
h.push('<p class="' + (head ? 'ph' : 'pl') + '">' + out.join('') + '</p>');
});
h.push('</div>');
return h.join('');
}
h.push('<div class="paper"><p class="paper-label">The record supplies the claim\'s wording and each experiment\'s method sentence' + (isCase() ? ', cut to six words in the served records' : '') + ', without the paper text.</p>');
h.push('<p><code>' + esc(localOf(c.key)) + '</code> ' + (typeof claim.author_wording === 'string' && claim.author_wording ? esc(claim.author_wording)
: 'The record gives no wording for this claim; it states ' + code(claim.relation_id || c.relation || '') + '.') + '</p>');
exps.forEach(function (x) {
h.push('<p><code>' + esc(x.id) + '</code> ' + esc((x.method_span && typeof x.method_span.quote === 'string' && x.method_span.quote) || 'No method sentence supplied.') + '</p>');
});
h.push('</div>');
return h.join('');
}
var sheet = null;
function writeCert() {
if (!S.M) return;
q('.cert').innerHTML = certHTML(S.selected);
q('.lb-paper').innerHTML = paperHTML(S.selected);
if (sheet && sheet.open) sheet.querySelector('.sheet-cert').innerHTML = certHTML(S.selected);
}
function openSheet() {
if (!sheet) {
sheet = document.createElement('dialog');
sheet.className = 'sheet';
sheet.setAttribute('aria-label', 'Certificate of the selected conclusion');
sheet.innerHTML = '<div class="sheet-in"><div class="sheet-bar"><button type="button" class="quiet" data-act="close">Close</button></div><div class="cert sheet-cert"></div></div>';
document.body.appendChild(sheet);
sheet.querySelector('[data-act="close"]').addEventListener('click', function () { sheet.close(); });
}
sheet.querySelector('.sheet-cert').innerHTML = certHTML(S.selected);
if (sheet.showModal && !sheet.open) sheet.showModal();
}

function stem(s) { return s.file.replace(/\.json$/, '').replace(/^.*\//, '').replace(/^record_/, ''); }
function cliFlags(req) {
var out = [];
[['tokens', '--token'], ['contracts', '--contract'], ['conditions', '--condition'], ['defeaters', '--defeater']].forEach(function (k) {
req[k[0]].forEach(function (v) { out.push(k[1] + ' ' + shell(v)); });
});
if (req.problematic) out.push('--problematic');
return out;
}
function folderLine() {
if (S.src.kind === 'case') return '# in the folder ' + S.src.folder + ' of this site' + (unchanged() ? '' : ', with your edits saved over its files');
if (S.src.kind === 'practice') return '# in ' + BENCH.practice.folder + ' of the formalbio source' + (unchanged() ? '' : ', with your edits saved over its files');
var files = S.sources.map(function (s) { return s.file; });
return '# with your records saved as ' + list(files) + (S.rows ? ' and the reagent rows as tokens.json' : '');
}
function commandsText(html) {
var P = S.profile, rep = curReport(), req = request(), lines = [], live = S.origin === 'browser';
var grey = function (t) { return html ? '<span class="out">' + esc(t) + '</span>' : t; };
var e = html ? esc : function (t) { return t; };
var files = S.sources.map(function (s) { return s.file; }), tokens = tokenFile(), l1 = true;
if (S.tab === 'cli') {
lines.push(grey(folderLine()));
S.sources.forEach(function (s) {
lines.push(e('formalbio judge ' + shell(s.file) + ' --out judge_' + stem(s) + '.json'));
var j = judgeOf(s.pk, P);
if (j && live) lines.push(grey(judgeText(j).replace(/\n$/, '')));
});
S.sources.forEach(function (s) {
lines.push(e('formalbio check ' + shell(s.file) + ' --out check_' + stem(s) + '.json'));
if (S.check[s.pk]) lines.push(grey(checkText(S.check[s.pk]).replace(/\n$/, '')));
});
lines.push(e('formalbio graph ' + files.map(shell).join(' ') + (tokens ? ' --tokens ' + shell(tokens) : '') + (l1 ? ' --outside-l1' : '') + ' --out graph.json'));
if (S.graphs[P] && live) lines.push(grey(graphText(S.graphs[P]).replace(/\n$/, '')));
lines.push(e(['formalbio withdraw graph.json'].concat(cliFlags(req)).join(' ')));
if (rep && S.graphs[P]) lines.push(grey(withdrawText(rep, S.graphs[P]).replace(/\n$/, '')));
} else if (S.tab === 'py') {
var a = [];
KINDS.forEach(function (k) { if (req[k].length) a.push(k + '=' + FB.pyDumps(req[k])); });
if (req.problematic) a.push('problematic=True');
lines.push(e('import formalbio'));
if (tokens) lines.push(e('from formalbio.tokens import load_tokens'));
lines.push(e('records = formalbio.load_records(' + FB.pyDumps(files) + ')'));
lines.push(e('for record in records:'), e('    print(formalbio.judge(record).to_json()["summary"]["claims_by_best_status"])'));
if (tokens) lines.push(e('tokens = load_tokens(' + FB.pyDumps(tokens) + ')'));
lines.push(e('graph = formalbio.build_graph(records' + (tokens ? ', tokens=tokens' : '') + (l1 ? ', include_outside_l1=True' : '') + ')'));
lines.push(e('report = formalbio.withdraw(graph' + (a.length ? ', ' + a.join(', ') : '') + ')'));
lines.push(e('print(report.to_json()["summary"]["classifications"])'));
if (rep) {
var cl = rep.summary.classifications;
lines.push(grey('{' + CLASSES.map(function (k) { return "'" + k + "': " + cl[k]; }).join(', ') + '}'));
}
} else {
var names = BENCH.mcp_arguments, folder = S.src.kind === 'case' ? S.src.folder : '';
var g = { record_paths: files.map(function (f) { return folder + f; }) };
if (tokens) g.token_rows_path = folder + tokens;
g.profile = P;
if (l1) g.outside_l1 = true;
var w = { graph_ref: 'the graph_ref of build_graph' };
if (req.tokens.length) w[names.token] = req.tokens;
if (req.contracts.length) w[names.contract] = req.contracts;
if (req.conditions.length) w[names.condition] = req.conditions;
if (req.defeaters.length) w[names.defeater] = req.defeaters;
if (req.problematic) w[names.problematic] = true;
S.sources.forEach(function (s) { lines.push(e('judge_record'), e(JSON.stringify({ profile: P, record_path: folder + s.file }, null, 2)), ''); });
lines.push(e('build_graph'), e(JSON.stringify(g, null, 2)), '', e('withdraw'), e(JSON.stringify(w, null, 2)));
}
return lines.join('\n');
}
function writeCommands() {
q('.log').innerHTML = commandsText(true);
var released = !!(META.agents && META.agents.released);
var note = S.tab === 'cli' ? (S.origin === 'browser' ? 'The command line reproduces this state; its text output follows in grey.'
: 'The command line reproduces this state. The text formalbio prints for judge and graph follows in grey once the record set has run in this browser.')
: S.tab === 'py' ? 'The same calls through the Python API, which this page runs in your browser.'
: (released ? FB.fill(BC.commands_notes.mcp_released, { version: META.version }) : BC.commands_notes.mcp_in_development);
q('.lognote').innerHTML = FB.codeHTML(note);
Array.prototype.forEach.call($bench.querySelectorAll('.tabs button'), function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === S.tab)); });
}

function writeClaims() {
var M = S.M, table = $('lb-claims'), rows = [];
M.board.conclusions.forEach(function (c, ci) {
var s = sourceOf(c.paper), claim = claimOf(s, localOf(c.key)), on = ci === S.selected;
var wording = typeof claim.author_wording === 'string' && claim.author_wording ? claim.author_wording : c.paraphrase ? c.text : '';
rows.push('<tr data-ci="' + ci + '"' + (on ? ' class="is-selected"' : '') + '><td><button type="button" class="claim-open" aria-pressed="' + on + '" aria-label="Show the certificate of claim ' +
esc(localOf(c.key)) + ', ' + esc(s.paper.short) + '"><code>' + esc(localOf(c.key)) + '</code></button> <span class="wording">' + esc(s.paper.short) + '. ' +
esc(wording) + '</span></td><td class="st-inline"><a class="id-link" href="' + FB.base() + 'relations.html#' +
esc(c.relation || '') + '">' + FB.Words.relationHTML(c.relation || '') + '</a></td>' + '<td class="st-inline" data-label="Status">' + FB.statusMark(statusOf(ci, 'library'), gapOf(ci)).outerHTML + '</td>' + '</tr>');
});
table.innerHTML = '<thead><tr><th scope="col">Claim</th><th scope="col">Relation</th>' + '<th scope="col">Status</th>' +
'</tr></thead><tbody>' + rows.join('') + '</tbody>';
}
function writeRaw() {
var box = $('lb-raw'), items = [], when = S.origin === 'build' ? ', computed when the site was built' : '';
S.sources.forEach(function (s) {
PROFILES.forEach(function (p) { if (judgeOf(s.pk, p)) items.push(['judge ' + s.file + when, function () { return judgeOf(s.pk, p); }]); });
if (S.check[s.pk]) items.push(['check ' + s.file + when, function () { return S.check[s.pk]; }]);
});
PROFILES.forEach(function (p) { if (S.graphs[p]) items.push(['graph' + when, function () { return S.graphs[p]; }]); });
var rep = curReport();
if (rep) items.push(['withdraw' + (S.reports[S.profile] && S.origin === 'build' ? when : ''), function () { return rep; }]);
var sig = S.runId + '|' + S.origin + '|' + S.computedAt + '|' + items.map(function (x) { return x[0]; }).join('|') + '|' + (rep ? canon(rep.requested) : '');
if (box.getAttribute('data-sig') === sig) return;
box.setAttribute('data-sig', sig);
FB.clear(box);
items.forEach(function (x) {
var d = FB.el('details', {}, [FB.el('summary', { text: x[0] })]);
d.addEventListener('toggle', function () {
if (d.open && d.children.length === 1) {
var text = JSON.stringify(x[1](), function (key, value) {
return key === 'label' && value === 'DEVELOPMENT' && this.profile_id === 'library' ? undefined : value;
}, 1);
d.appendChild(FB.el('pre', {}, [FB.el('code', { text: text })]));
}
});
box.appendChild(d);
});
}

function enc(id) { return encodeURIComponent(id).replace(/%3A/gi, ':').replace(/%2F/gi, '/'); }
function writeHash() {
if (!S.src || S.src.kind === 'pasted' || !unchanged()) { if (location.hash) FB.setHash(''); return; }
var on = [];
KINDS.forEach(function (k) { S.sel[k].forEach(function (v) { on.push(PREFIX[k] + ':' + v); }); });
if (S.sel.problematic) on.push('prob');
var c = S.M && S.M.board.conclusions[S.selected];
var h = '#src=' + S.src.pick + (on.length ? '&on=' + on.sort().map(enc).join(',') : '') + (c ? '&sel=' + enc(c.key) : '');
try { if (location.hash !== h && history.replaceState) history.replaceState(null, '', h); } catch (err) {   }
}
function parseHash() {
var kv = {};
String(location.hash || '').replace(/^#/, '').split('&').forEach(function (part) {
var i = part.indexOf('=');
if (i > 0) { try { kv[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)); } catch (err) { kv[part.slice(0, i)] = part.slice(i + 1); } }
});
return kv;
}
 
function applyLink(kv) {
var g = S.graphs[S.profile], e = g ? elementsOf(g) : null, sel = emptySel(), unknown = false;
String(kv.on || '').split(',').filter(Boolean).forEach(function (raw) {
var id; try { id = decodeURIComponent(raw); } catch (err) { id = raw; }
if (id === 'prob') { sel.problematic = true; return; }
var k = KIND_OF[id.charAt(0)], v = id.slice(2);
if (k && id.charAt(1) === ':' && e && v in e[k]) sel[k].push(v); else unknown = true;
});
if (kv.sel) { if (kv.sel in S.M.conclIndex) S.selected = S.M.conclIndex[kv.sel]; else unknown = true; }
S.sel = sel;
S.unknownInLink = S.unknownInLink || unknown;
}
function readHash() {
var kv = parseHash();
if (!kv.src) return false;
var known = /^practice:(ABCD|[ABCD])$/.test(kv.src) || BENCH.cases.some(function (c) { return 'case:' + c.slug === kv.src; });
if (!known) { S.unknownInLink = true; return false; }
var p = PROFILES.indexOf(kv.p) >= 0 ? kv.p : null;
S.pendingSel = kv;
pick(kv.src, { unknown: kv.p !== undefined && !p, link: true });
return true;
}



function change(fn, kindOfChange) {
var before = canon(args(request()));
fn();
if (!S.M) return;
var mode = S.board && !S.board.busy() ? (kindOfChange === 'add' ? 'sequence' : 'fade') : 'instant';
if (canon(args(request())) === before) { paint('fade'); return; }
withdrawAll(mode);
}
function toggle(id) {
var k = KIND_OF[id.charAt(0)], v = id.slice(2);
if (!k) return;
var at = S.sel[k].indexOf(v);
change(function () { if (at >= 0) S.sel[k].splice(at, 1); else S.sel[k].push(v); }, at >= 0 ? 'remove' : 'add');
}
function select(ci, user) {
if (!S.M) return;
S.selected = ci;
S.board.render(currentView(), { mode: 'fade' });
writeCert();
writeClaims();
writeHash();
if (user && phone.matches) openSheet();
}
$bench.querySelector('.drawer').addEventListener('change', function (ev) {
var id = ev.target.getAttribute('data-id');
if (!id) return;
var k = KIND_OF[id.charAt(0)], v = id.slice(2);
change(function () {
var at = S.sel[k].indexOf(v);
if (ev.target.checked && at < 0) S.sel[k].push(v);
if (!ev.target.checked && at >= 0) S.sel[k].splice(at, 1);
}, ev.target.checked ? 'add' : 'remove');
});
q('#lb-search').addEventListener('input', filterDrawer);
$bench.addEventListener('click', function (ev) {
var b = ev.target.closest('button[data-act], .tabs button');
if (!b || !$bench.contains(b)) return;
if (b.getAttribute('data-tab')) { S.tab = b.getAttribute('data-tab'); writeCommands(); return; }
var act = b.getAttribute('data-act');
if (act === 'prob') change(function () { S.sel.problematic = !S.sel.problematic; }, S.sel.problematic ? 'remove' : 'add');
else if (act === 'reset') { S.sel = emptySel(); S.unknownInLink = false; q('#lb-search').value = ''; filterDrawer(); withdrawAll('instant'); }
else if (act === 'copy') {
var text = commandsText(false);
var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = BC.copy_button; }, 1500); };
try { navigator.clipboard.writeText(text).then(done, function () {}); } catch (err) {   }
}
});
$('lb-claims').addEventListener('click', function (ev) {
if (ev.target.closest('a')) return;
var tr = ev.target.closest('tr[data-ci]');
if (tr) select(+tr.getAttribute('data-ci'), false);
});
Array.prototype.forEach.call(document.querySelectorAll('[data-pick]'), function (b) {
b.addEventListener('click', function () { S.unknownInLink = false; S.pendingSel = null; pick(b.getAttribute('data-pick')); });
});
var $pasteBox = $('lb-paste-box'), $tokBox = $('lb-token-box'), $runRow = $('lb-run-row');
function boxes() { $runRow.hidden = $pasteBox.hidden && $tokBox.hidden; }
$('lb-paste').addEventListener('click', function () {
$pasteBox.hidden = !$pasteBox.hidden;
$('lb-paste').setAttribute('aria-expanded', String(!$pasteBox.hidden));
boxes();
if (!$pasteBox.hidden) $text.focus();
});
$('lb-tokens').addEventListener('click', function () {
$tokBox.hidden = !$tokBox.hidden;
$('lb-tokens').setAttribute('aria-expanded', String(!$tokBox.hidden));
boxes();
if (!$tokBox.hidden) $tokText.focus();
});
function readFile(input, then) {
var f = input.files && input.files[0];
if (!f) return;
var reader = new FileReader();
reader.onload = function () { then(String(reader.result), f.name); };
reader.onerror = function () { showError('The file was not read.', 'The browser could not read ' + f.name, 'Choose a .json file.'); };
reader.readAsText(f);
input.value = '';
}
$('lb-open').addEventListener('click', function () { $('lb-file').click(); });
$('lb-file').addEventListener('change', function () {
readFile($('lb-file'), function (text) {
$text.value = text;
$pasteBox.hidden = false; $('lb-paste').setAttribute('aria-expanded', 'true'); boxes();
runText();
});
});
$('lb-token-open').addEventListener('click', function () { $('lb-token-file').click(); });
$('lb-token-file').addEventListener('change', function () {
readFile($('lb-token-file'), function (text) { $tokText.value = text; runText(); });
});
$('lb-run').addEventListener('click', runText);


function runText() {
pickSeq++;
showError('');
S.staleNote = false;
var parsed = parseRecords($text.value);
var stale = function () { if (S.src && S.M) { S.staleNote = true; writeResult(); } };
if (parsed.error) { showError('The record was not read.', parsed.error, parsed.hint); stale(); return; }
var tok = parseTokens($tokText.value);
if (tok.error) { showError('The reagent rows were not read.', tok.error, tok.hint); stale(); return; }
var old = S.src && S.src.kind !== 'pasted' ? S.sources : [];
var byPaper = {};
old.forEach(function (s) { byPaper[s.record.paper_id] = s; });
var sameSet = old.length && parsed.records.length === old.length && parsed.records.every(function (r) { return byPaper[r.paper_id]; });
var sources;
if (sameSet) {
sources = parsed.records.map(function (r) {
var b = byPaper[r.paper_id];
return { pk: b.pk, record: r, file: b.file, base: b.base, simulated: b.simulated, overlay: canon(r) === b.base ? b.overlay : null, paper: b.paper, unchanged: canon(r) === b.base };
});
S.sources = sources; S.rows = tok.rows;
S.rowsUnchanged = canon(tok.rows) === S.rowsBase;
S.src.edited = !(sources.every(function (s) { return s.unchanged; }) && S.rowsUnchanged);
S.caseMasks = null;
} else {
var known = {};
BENCH.cases.forEach(function (c) { c.papers.forEach(function (p) { known[p.paper_id] = p; }); });
sources = parsed.records.map(function (r, i) {
var p = typeof r.paper_id === 'string' ? known[r.paper_id] : null;
var name = parsed.records.length > 1 ? 'record_' + (i + 1) + '.json' : 'record.json';
return { pk: 'p' + (i + 1), record: r, file: name, base: null, overlay: null, unchanged: false,
paper: p ? { year: p.year, citation: p.citation, short: p.short, pmid: p.pmid, doi: p.doi }
: { year: '', citation: typeof r.paper_id === 'string' ? r.paper_id : 'Record ' + (i + 1), short: parsed.records.length > 1 ? 'Record ' + (i + 1) : 'Your record', pmid: null } };
});
S.src = { kind: 'pasted', pick: null };
S.sources = sources; S.rows = tok.rows; S.rowsUnchanged = false;
setPressed(null);
$('lb-record-note').hidden = true;
}
begin({ profile: S.profile });
}
$retry.addEventListener('click', function () {
FB.runtime.retry();
writeRuntime();
if (S.src) compute();
});
FB.runtime.onState(function () { writeRuntime(); if (S.src) writeResult(); });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && sheet && sheet.open) sheet.close(); });
window.addEventListener('hashchange', function () { if (parseHash().src) { S.unknownInLink = false; readHash(); } });
if (phone.addEventListener) phone.addEventListener('change', function () { if (S.board) S.board.layout(); });
writeRuntime();
hideBench();
if (!readHash() && S.unknownInLink) $result.textContent = 'Part of this link names a record set this page does not have.';
FB.runtime.start();
FB.liveBench = {
state: function () { return S; }, pick: pick, runText: runText, view: function () { return S.M ? currentView() : null; },
toggle: toggle, request: request, commands: commandsText,
 
go: function (sel) {
S.sel = { tokens: (sel.tokens || []).slice(), contracts: (sel.contracts || []).slice(), conditions: (sel.conditions || []).slice(),
defeaters: (sel.defeaters || []).slice(), problematic: !!sel.problematic };
S.profile = 'library';
writeDrawer();
return withdrawAll('instant');
}
};
}
if (typeof document !== 'undefined' && document.querySelector && document.querySelector('[data-livebench]')) mount(document.querySelector('[data-livebench]'));
})();
