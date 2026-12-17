(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO = window.FORMALBIO || {}, esc = FB.esc;
var STATUS_ORDER = ['licensed', 'conditional', 'blocked', 'unlicensed'];
var STEP_MS = 3500;


var STANDING = {
'MEAS-COIP-PULLDOWN/assumption/0': 'lysis and washing leave the complex intact',
'MEAS-COIP-PULLDOWN/assumption/1': 'tagged and untagged proteins associate with the same partners',
'MEAS-COIP-PULLDOWN/assumption/2': 'the association is neither induced nor broken by detergent',
'MEAS-CHIP-CHROMATIN/assumption/0': 'crosslinking records occupancy in living cells rather than proximity alone',
'MEAS-CHIP-CHROMATIN/assumption/1': 'sequencing depth meets the guidance for the mark and organism assayed',
'MEAS-CHIP-CHROMATIN/assumption/2': 'occupancy alone does not establish regulation of a neighbouring gene',
'MEAS-TRANSCRIPTIONAL-REPORTER/assumption/0': 'the construct, episomal or integrated, is regulated as the endogenous chromatin is',
'MEAS-TRANSCRIPTIONAL-REPORTER/assumption/1': 'the reporter turns over on the time scale that is read',
'MEAS-TRANSCRIPTIONAL-REPORTER/assumption/2': 'the arms are transfected about equally well',
'PERT-CHEM-INHIBITOR/assumption/0': 'targets of the compound that are not listed do not cause the phenotype',
'PERT-CHEM-INHIBITOR/assumption/1': 'treatment leaves the overall state of the cells unchanged',
'PERT-CHEM-INHIBITOR/assumption/2': 'the compound does not degrade during treatment',
'PERT-SECOND-REAGENT/assumption/0': 'the two reagents have no unrecognised off-target in common',
'PERT-SECOND-REAGENT/assumption/1': 'the two reagents do not both set off one unspecific stress response',
'PERT-SHRNA/assumption/0': 'the site where the construct integrates does not cause the phenotype',
'PERT-SHRNA/assumption/1': 'what is read is the acute effect of depletion and not a later adaptation to it',
'PERT-SHRNA/assumption/2': 'the selection marker causes no phenotype by itself',
'MEAS-IMMUNOBLOT/assumption/0': 'the antibody recognises the denatured epitope of the isoform or modified form the claim names',
'MEAS-IMMUNOBLOT/assumption/1': 'the target is extracted equally well from every condition',
'MEAS-IMMUNOBLOT/assumption/2': 'band intensity rises in proportion to the amount over the range that is read',
'STAT-STUDENT-T/assumption/0': 'the stated sampling and error model holds for the units assayed',
'STAT-STUDENT-T/assumption/1': 'each p value of the underlying test is valid under its null hypothesis',
'STAT-EQUIVALENCE-NONINFERIORITY/assumption/0': 'the stated sampling and error model holds for the units assayed',
'STAT-EQUIVALENCE-NONINFERIORITY/assumption/1': 'each p value of the underlying test is valid under its null hypothesis',
'MEAS-PROLIFERATION-DEATH/assumption/0': 'the marker shows the state of the cells at the time of measurement',
'MEAS-IMMUNOSTAINING/assumption/0': 'the antibody can be traced through its RRID or its catalogue and lot numbers',
'MEAS-IMMUNOSTAINING/assumption/1': 'images of the compared conditions were taken with the same settings',
'MEAS-IMMUNOSTAINING/assumption/2': 'the fields imaged are representative of the sample',
'ASSOC-EPIDEMIOLOGY/assumption/0': 'the sample is representative of the population it is said to describe',
'STAT-LOG-RANK/assumption/0': 'the test and the conclusion concern the same units, follow-up window and comparison group',
'STAT-LOG-RANK/assumption/1': 'every reporting, control or interpretation item that is not met stays an explicit assumption, and a contradiction stops admission',
'PERT-OVEREXPRESSION/assumption/0': 'the construct works only through the protein it encodes',
'PERT-OVEREXPRESSION/assumption/1': 'the level and pattern of expression fall in a range that informs the claim',
'PERT-OVEREXPRESSION/assumption/2': 'a tag leaves the interactions and valence of the protein unchanged',
'PERT-OVEREXPRESSION/assumption/3': 'transfection alone produces no phenotype',


'ASSOC-COMPARATIVE-PHYLOGENETIC/assumption/0': 'the tree and the model of trait evolution are correct',
'ASSOC-COMPARATIVE-PHYLOGENETIC/assumption/1': 'the analysis pipeline is neutral with respect to the species set',
'ASSOC-CORRELATION/assumption/0': 'the relationship is monotone where the claim says it is',
'ASSOC-GENETIC-ASSOCIATION/assumption/0': 'linkage disequilibrium has the structure of the reference panel',
'ASSOC-GROUP-COMPARISON/assumption/0': 'no unmeasured confounder affects the comparison',
'ASSOC-TIME-ORDER/assumption/0': 'the events whose order is read are detected with equal sensitivity',
'DESIGN-ASSIGNED-REGIME-CONTROL/assumption/0': 'the outcome observed under the assigned regime is the outcome that regime produces',
'DESIGN-ASSIGNED-REGIME-CONTROL/assumption/1': 'the treatment of one unit does not affect the outcome of another',
'MEAS-ANTIBODY-VALIDATION-IMAGING/assumption/0': 'signal left after a knockdown reflects incomplete depletion rather than off-target binding, unless a null is used',
'MEAS-ANTIBODY-VALIDATION-IMAGING/assumption/1': 'the epitope is equally accessible in the validation samples and the samples of the claim',
'MEAS-FRACTIONATION/assumption/0': 'the protein neither redistributes nor leaks during lysis and separation',
'MEAS-FRACTIONATION/assumption/1': 'each fraction keeps its identity across the compared conditions',
'MEAS-LIVE-IMAGING-KINETICS/assumption/0': 'the cells imaged represent the population, with no selection of healthy-looking or bright cells',
'MEAS-LIVE-IMAGING-KINETICS/assumption/1': 'the label leaves the measured dynamics unchanged',
'MEAS-LIVE-IMAGING-KINETICS/assumption/2': 'temperature and CO2 were controlled on the stage',
'MEAS-PHYSIOLOGY-BIOASSAY/assumption/0': 'the bioassay readout tracks the function the claim names',
'MEAS-RNA-AFFINITY-CAPTURE/assumption/0': 'the RNA label or tag does not change the partner set beyond the tested controls',
'MEAS-RNA-AFFINITY-CAPTURE/assumption/1': 'lysis and washing preserve the complexes assayed',
'MEAS-RNA-AFFINITY-CAPTURE/assumption/2': 'protein or RNA bridges that were not excluded remain possible',
'PERT-POINT-MUTANT/assumption/0': 'the substitution removes the stated activity and nothing else',
'PERT-POINT-MUTANT/assumption/1': 'the substitution creates no new interaction',
'PERT-POINT-MUTANT/assumption/2': 'the expression level of the construct does not itself drive the phenotype',
'PERT-RESCUE/assumption/0': 'the construct acts only through the product it is named for',
'PERT-RESCUE/assumption/1': 'the rescue is read in the same cell state in which the phenotype was measured',
'PERT-RESCUE/assumption/2': 'overexpression does not bypass the pathway'
};
function list(parts) { return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function code(s) { return '<code>' + esc(s) + '</code>'; }
var loadScript = FB.loadScript;


function standingText(n) {
var own = FB.nameText && FB.nameText(n);
if (own) return own;
var slash = n.indexOf('/');
return FB.words(n.slice(0, slash)) + ' ' + FB.words(n.slice(slash + 1));
}
 
function nameWords(n, paraphrases) {
if (paraphrases[n]) return paraphrases[n];
if (/^(ctl|def):typed:/.test(n)) return FB.words(n.split(':').slice(2).join(':'));
var slash = n.indexOf('/'), card = n.slice(0, slash), rest = n.slice(slash + 1), m;
if ((m = /^assumption\/(\d+)$/.exec(rest))) return STANDING[n] || standingText(n);
if ((m = /^schema\/ASM:(\d+)$/.exec(rest))) {
var a = card + '/assumption/' + (parseInt(m[1], 10) - 1);
return (paraphrases[a] || STANDING[a] || standingText(a)) + ', as a record format item';
}
if ((m = /^issue\/(.+)$/.exec(rest))) return paraphrases[n] || FB.words(m[1]);
if ((m = /^schema\/ISSUE:(.+)$/.exec(rest))) return (paraphrases[card + '/issue/' + m[1]] || FB.words(m[1])) + ', as a record format item';
if ((m = /^(?:topic|defeater-topic)\/(.+)$/.exec(rest))) return FB.words(m[1]);
if ((m = /^schema\/(?:R13_)?REPORTING:(.+)$/.exec(rest))) return 'reporting item: ' + FB.words(m[1]);
if ((m = /^schema\/R13_STANDARD:(.+):(\d+)$/.exec(rest))) return FB.standardLabel(m[1]) + ' item ' + m[2];
if ((m = /^schema\/(?:R13_INTERPRETATION|SCHEMA):(.+)$/.exec(rest))) return 'interpretation requirement: ' + FB.words(m[1]);
if ((m = /^defeater\/(\d+)$/.exec(rest))) return 'known failure ' + m[1] + ' of the rules';
if (rest === 'identification') return 'identification of the causal claim';
return FB.words(rest);
}
 
FB.caseNameWords = function (n, paraphrases) { return nameWords(n, paraphrases || {}); };
function mount(section) {
var slug = section.getAttribute('data-bench'), place = section.getAttribute('data-place') || 'case';
var M = FB.CaseModel(slug);
var holder = section.querySelector('.bench[data-case]');
if (!M || !holder) return null;
var D = M.data, B = M.board, C = B.conclusions, T = B.terms, R = B.reagents, copy = D.copy, BC = D.bench_copy;
var meta = DATA.meta || {}, links = DATA.links || {}, base = FB.base();
var paraphrases = D.paraphrases || {};
var groups = M.groups.filter(function (g) { return !g.pages || g.pages.indexOf(place) >= 0; });
var hidden = M.groups.filter(function (g) { return groups.indexOf(g) < 0; });
var primary = D.controls.filter(function (c) { return c.primary; })[0];
var steps = (place === 'home' && D.play_home) ? D.play_home : (D.play || []);
var paperShort = {}, paperById = {};
B.papers.forEach(function (p) { paperShort[p.id] = p.short; paperById[p.id] = p; });
var termsOfConcl = C.map(function (c) { return T.map(function (t, i) { return t.conclusion === c.id ? i : -1; }).filter(function (i) { return i >= 0; }); });
var released = !!(meta.agents && meta.agents.released);

var state = { profile: 'library', sel: {}, mask: 0, selected: 0, tab: 'cli', reading: null };
M.groups.forEach(function (g) { state.sel[g.id] = g['default']; });
var defaultSelected = { 'mda-mb-435': 'seraj2000:c_brms1_breast' }[slug];
state.selected = defaultSelected && defaultSelected in M.conclIndex ? M.conclIndex[defaultSelected] : 0;
var unknownInLink = false;
function vspec() { return M.vspec(state.sel); }
function current() { return M.state(state.profile, vspec(), state.mask); }
var probKey = (D.controls.filter(function (c) { return c.kind === 'problematic'; })[0] || {}).id;
function on(id) { return id in M.ctlIndex && !!(state.mask >> M.ctlIndex[id] & 1); }

function statusOf(s, ci) { return s.frame.status[C[ci].key] || null; }
function gapOf(s, ci) {
var c = C[ci], rel = recordOf(s, c.paper);
var pairs = M.cert && (((M.cert.by_record[rel] || {})['library'] || {})[c.key.split(':')[1]] || []);
if (!pairs || !pairs.length) return c.gap || null;
return pairs.some(function (j) { return (j.gap || FB.Words.gapOf(j.status, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null)) === 'claim'; }) ? 'claim' : 'library';
}
function statusText(s, ci) { return FB.Words.status(statusOf(s, ci), gapOf(s, ci)); }
function labelOf(s, ci) {
var L = s.letters.charAt(ci);
if (L === '-') return null;
var ts = termsOfConcl[ci];
var before = ts.filter(function (ti) { return s.before[ti]; }).length, now = ts.filter(function (ti) { return s.holding[ti]; }).length;
var cl = B.class_labels || {};
if (L === 'n') {
var st = statusOf(s, ci) || 'unlicensed';
return 'No support: ' + statusText(s, ci) + ', so no term';
}
if (!s.mask) return before === 1 ? '1 term' : before + ' terms';
if (L === 'a') return cl.a || 'No support left';
if (L === 'd') return now + ' of ' + before + ' terms left';
if (L === 'c') return 'Support kept, open assumptions changed';
return cl.u || 'Unchanged';
}
var labelSets = C.map(function () { return {}; }), statusSets = C.map(function () { return {}; });
M.variants.forEach(function (v) {
['library'].forEach(function (p) {
for (var mask = 0; mask < M.perFrame; mask++) {
var s = M.state(p, v, mask);
C.forEach(function (c, ci) {
var l = labelOf(s, ci), st = statusOf(s, ci);
if (l) labelSets[ci][l] = 1;
if (st) statusSets[ci][st] = 1;
});
}
});
});

var h = [];
h.push('<div class="bench-grid">');
h.push('<div class="b-act">');
if (primary) h.push('<button type="button" class="primary" data-act="primary" aria-pressed="false">' + primary.label_html + '</button>');
if (steps.length > 1) h.push('<span class="play-ctl"><button type="button" data-act="play">' + esc(BC.play.play) + '</button>' +
'<button type="button" data-act="stop" hidden>' + esc(BC.play.stop) + '</button></span>');
h.push('</div>');
var key = BC.board_key || { holds: 'term holds', removed: 'term removed' };
h.push('<div class="b-board-wrap"><p class="tally" aria-hidden="true"></p><div class="board" role="group" aria-label="Support board of this case: ' +
esc(list(B.columns.filter(function (k) { return k !== 'reagent' || B.reagents.length; }).map(function (k) { return (B.column_heads[k] || k).toLowerCase(); }))) + ', by paper"></div>' +
'<p class="board-key" aria-hidden="true"><span class="sq"></span>' + esc(key.holds) + '<span class="sq is-cut"></span>' + esc(key.removed) + '</p>' +
'<p class="b-warn" hidden></p></div>');
h.push('<p class="b-summary" aria-live="polite"></p><p class="b-reading"></p><p class="b-link-note" hidden></p>');
h.push('<form class="drawer" aria-label="Bench controls" onsubmit="return false">');
var byGroup = [];
D.controls.forEach(function (c) {
if (c.primary) return;
var g = byGroup.filter(function (x) { return x.name === c.group; })[0];
if (!g) byGroup.push(g = { name: c.group, items: [] });
g.items.push(c);
});
byGroup.forEach(function (g) {
var legend = g.items.every(function (c) { return c.kind === 'token' && /cell line/i.test(g.name); }) && copy.drawer_heading ? copy.drawer_heading.html : esc(g.name);
h.push('<fieldset><legend>' + legend + '</legend>');
g.items.forEach(function (c) {
var r = R.filter(function (x) { return x.control === c.id; })[0], sub = '';
if (r) {
var acc = links.cellosaurus && r.namespace === 'Cellosaurus' ? '<a href="' + esc(links.cellosaurus + r.accession) + '">' + code(r.accession) + '</a>' : code(r.accession);
sub = (r.problematic ? 'flagged as problematic in Cellosaurus, ' + esc(r.category || 'problematic') + (r.iclac.length ? '; ' + esc(r.iclac.join(', ')) : '')
: r.decision === 'agent_asserted' ? 'an agent-asserted identifier of the antibody clone' : 'not flagged') + '<br>' + acc;
} else if (c.value && c.label.indexOf(c.value) < 0) sub = FB.idHTML(c.value);

var via = r && r.problematic ? '<span class="via is-off">failed by the Cellosaurus flag</span>' : '<span class="via" hidden></span>';
h.push('<label class="opt" data-id="' + esc(c.id) + '" data-kind="' + esc(c.kind) + '"><input type="checkbox" data-id="' + esc(c.id) + '"><span class="nm">' +
c.label_html + '</span>' + (sub ? '<span class="sub">' + sub + '</span>' : '') + via + '</label>');
});
h.push('</fieldset>');
});
groups.forEach(function (g) {
h.push('<fieldset><legend>' + esc(g.label) + '</legend>');
g.variants.forEach(function (v) {
h.push('<label class="opt radio"><input type="radio" name="' + esc(slug + '-' + g.id) + '" value="' + esc(v.id) + '" data-group="' + esc(g.id) + '">' +
'<span class="nm">' + v.label_html + '</span></label>');
});
h.push('</fieldset>');
});
h.push('<div class="btn-row"><button type="button" class="quiet" data-act="reset">' + esc(BC.reset) + '</button></div>');
h.push('</form></div>');
h.push('<p class="legend">' + (B.legend ? esc(B.legend) : 'Each square is one term, which joins an experiment to a conclusion through the rules for the technique that support it. ' +
'A term holds while its rules, its experiment, the experiment\'s reagents and the conditions of its rules hold; its square is filled while it holds and dashed when it does not. ' +
'Each conclusion is one formalized claim, which the command line calls a claim occurrence, and it holds while any of its terms holds. ' +
'The word beside a conclusion is the status judge gives the record, and a withdrawal does not change it; the label after it says what the withdrawal leaves. ' +
'Select a conclusion to read its certificate.') +
(B.propositions && B.propositions.length ? ' The bracket at the right marks ' + esc(B.bracket_text || 'one proposition') + '; it turns dashed once none of its conclusions keeps support.' : '') + '</p>');
h.push('<details class="aslist"><summary>' + esc(B.list_toggle || 'Read the board as a table') + '</summary><div class="as-table"></div></details>');
h.push('<div class="b-extra" hidden></div>');
h.push('<div class="bench-below"><div class="below-limits"></div><div class="cert" aria-live="off"></div></div>');
var tabId = 'b-' + slug + '-' + place + '-tab-', panelId = 'b-' + slug + '-' + place + '-cmds';
h.push('<div class="commands"><h3>' + esc(BC.commands_heading) + '</h3><div class="tabs" role="tablist" aria-label="Show the commands as">' +
['cli', 'py', 'mcp'].map(function (k, i) { return '<button type="button" role="tab" id="' + tabId + k + '" aria-controls="' + panelId + '" data-tab="' + k + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(BC.commands_tabs[i]) + '</button>'; }).join('') +
'</div><div class="codebox" role="tabpanel" id="' + panelId + '" aria-labelledby="' + tabId + 'cli"><pre class="log" tabindex="0" aria-label="Commands that reproduce this state"></pre></div><p class="lognote"></p>' +
'<div class="btn-row"><button type="button" class="quiet" data-act="copy">' + esc(BC.copy_button) + '</button></div></div>');
h.push('<div class="runtime"><button type="button" data-act="live">' + esc(BC.runtime.button) + '</button><p class="live-status" role="status" tabindex="-1"></p></div>');
var table = holder.innerHTML;
holder.innerHTML = h.join('');
holder.classList.add('is-live');
holder.querySelector('.as-table').innerHTML = table;
function $(sel) { return holder.querySelector(sel); }
var limits = section.querySelector('[data-role="limits"]');
if (limits) $('.below-limits').appendChild(limits); else $('.below-limits').remove();
var phone = window.matchMedia('(max-width: 719px)');

var reachable = M.variants.filter(function (v) {
var sel = M.selection(v);
return sel && hidden.every(function (g) { return sel[g.id] === g['default']; });
});
var shownTerms = [];
D.frames.forEach(function (f) { if (f.profile === 'library' && reachable.indexOf(f.variant) >= 0) f.terms.forEach(function (ti) { if (shownTerms.indexOf(ti) < 0) shownTerms.push(ti); }); });
var board = FB.Board($('.board'), M, {
links: links, terms: shownTerms,
labels: function (ci) { return Object.keys(labelSets[ci]); },
statuses: function (ci) { return STATUS_ORDER.filter(function (s) { return statusSets[ci][s]; }); },
onSelect: function (ci) { userPress(); select(ci, true); },
onReagent: function (id) { userPress(); toggle(id); },
onPainted: function () { selfCheck(current()); }
});

function viewOf(s) {
var files = M.recordFiles(s.vspec), inSet = {};
files.forEach(function (f) { inSet[f[0]] = true; });
var a = M.withdrawArgs(s.mask), failed = {};
var tokens = a.tokens.map(function (t) { return t.toLowerCase(); });
R.forEach(function (r, k) {
var present = r.experiments.some(function (x) { return inSet[B.experiments.filter(function (e) { return e.id === x; })[0].paper]; });
if (!present) return;
if (tokens.indexOf(r.token.toLowerCase()) >= 0 || (a.problematic && r.problematic)) failed[k] = true;
});
var papersOut = {};
B.papers.forEach(function (p) { if (!inSet[p.id]) papersOut[p.id] = true; });
var reagentsOut = {};
R.forEach(function (r, k) {
if (r.experiments.every(function (x) { return papersOut[B.experiments.filter(function (e) { return e.id === x; })[0].paper]; })) reagentsOut[k] = true;
});
var concl = C.map(function (c, ci) {
var L = s.letters.charAt(ci);
var cls = L === '-' ? 'is-out' : L === 'n' ? 'is-none' : !s.mask ? 'is-idle' : L === 'a' ? 'is-lost' : (L === 'd' || L === 'c') ? 'is-thinned' : 'is-same';
return { cls: cls, label: labelOf(s, ci), status: statusOf(s, ci), gap: gapOf(s, ci), out: L === '-' };
});
var props = (B.propositions || []).map(function (pr) {
return pr.members.some(function (id) { var ci = M.conclIndex[id]; return termsOfConcl[ci].some(function (ti) { return s.holding[ti]; }); });
});
return { present: s.present, holding: s.holding, failed: failed, contractsOut: a.contracts, concl: concl,
selected: state.selected, papersOut: papersOut, reagentsOut: reagentsOut, props: props, paperShort: paperShort };
}
 
function selfCheck(s) {
var p = board.painted(), w = $('.b-warn');
var ok = p.held === s.sum.after && p.termHeld === s.sum.after && p.lost === s.sum.lost;
if (!ok) { w.hidden = false; w.textContent = 'The board shows ' + p.held + ' supported conclusions but the stored report says ' + s.sum.after + '. Do not rely on this picture.'; }
else w.hidden = true;
return ok;
}

function controlWords(c) {
var label = c.label.replace(/\s*\([^)]*\)\s*$/, '');
if (c.kind === 'token') { var r = R.filter(function (x) { return x.control === c.id; })[0]; return r ? r.name : c.value; }
if (c.kind === 'contract') return label.replace(/^Withdraw\s+/, '').split(',')[0];
if (c.kind === 'condition') return label.replace(/^Fail\s+/, '');
if (c.kind === 'defeater') return label.replace(/^Assert\s+/, '');
return label;
}
 
function supportedText(before, total, profile) {
var t = total === 1 ? (before ? 'The one formalized conclusion has support' : 'The one formalized conclusion has no support')
: before === total ? 'All ' + total + ' formalized conclusions have support'
: before === 0 ? 'None of the ' + total + ' formalized conclusions has support'
: before + ' of the ' + total + ' formalized conclusions ' + (before === 1 ? 'has' : 'have') + ' support';
return t + '.';
}
function statusCounts(none) {
return none.filter(function (st, i) { return none.indexOf(st) === i; }).map(function (st) { var n = none.filter(function (z) { return z === st; }).length; return n ? n + ' ' + (n === 1 ? 'is ' : 'are ') + st : ''; }).filter(Boolean);
}
function whatIfNote(s) {
var sel = M.selection(s.vspec) || {}, n = 0;
M.groups.forEach(function (g) { g.variants.forEach(function (v) { if (v.what_if && sel[g.id] === v.id) n += 1; }); });
return n ? ' ' + esc(BC.what_if_note || 'This board is judged on a what-if record, a sensitivity run, not the paper.') : '';
}
function summaryHTML(s) {
var parts = [], asserted = [];
var flagged = R.filter(function (r, k) { return r.problematic && !viewOf(s).reagentsOut[k]; }).map(function (r) { return r.name; });
var probId = (D.controls.filter(function (c) { return c.kind === 'problematic'; })[0] || {}).id;
var byFlag = on(probId) ? flagged : [];
var others = D.controls.filter(function (c) { return on(c.id) && c.kind !== 'problematic' && c.kind !== 'defeater'; });
others.forEach(function (c) {
var w = controlWords(c);
if (c.kind === 'token' && byFlag.indexOf(w) >= 0) return;
parts.push(esc(w));
});
if (on(probId)) {
var lines = R.some(function (r) { return r.namespace === 'Cellosaurus'; });
var flagWords = flagged.length ? (parts.length ? 'every line Cellosaurus flags (here ' + esc(list(flagged)) + ')' : 'every line Cellosaurus flags, here ' + esc(list(flagged)))
: lines ? 'every line Cellosaurus flags, and none of the lines on this board is flagged' : 'every line Cellosaurus flags, and this board has no cell lines';
parts.push(flagWords);
}
D.controls.forEach(function (c) { if (on(c.id) && c.kind === 'defeater') asserted.push(esc(controlWords(c))); });
var x = s.sum, out = [];
var none = C.map(function (c, ci) { return s.letters.charAt(ci) === 'n' ? statusText(s, ci) : null; }).filter(Boolean);
if (!s.mask) {
if (copy.summary_idle && s.vspec === 'asis' && D.facts && x.before === D.facts.idle_supported && x.conclusions === D.facts.idle_conclusions) return copy.summary_idle.html;
var t = supportedText(x.before, x.conclusions, s.profile);
if (none.length) {
var by = statusCounts(none);
if (x.before === 0) t += ' ' + list(by).charAt(0).toUpperCase() + list(by).slice(1) + ', so ' + (none.length === 1 ? 'it has' : 'they have') + ' no term.';
else if (none.length === 1) t += ' The other is ' + none[0] + ', so it has no term.';
else t += ' Of the other ' + none.length + ', ' + list(by) + ', so they have no term.';
}
return t + whatIfNote(s);
}
if (parts.length) out.push('Withdrawn from the graph: ' + list(parts) + '.');
if (asserted.length) out.push('Reported: ' + list(asserted) + '.');
var res = [];
if (x.lost) res.push(plural(x.lost, 'loses all support', 'lose all support'));
if (x.thinned) res.push(plural(x.thinned, 'loses a term and keeps support', 'lose a term and keep support'));
if (x.changed) res.push(plural(x.changed, 'keeps support with changed open assumptions', 'keep support with changed open assumptions'));
if (x.unaffected) res.push(plural(x.unaffected, 'is unchanged', 'are unchanged'));
out.push('Supported conclusions ' + (x.before === x.after ? 'stay at ' + x.after : 'go from ' + x.before + ' to ' + x.after) + (res.length ? ': ' + res.join(', ') : '') + '.');

if (none.length) out.push('Of the ' + x.conclusions + ' formalized conclusions, ' + list(statusCounts(none)) + ', so ' + (none.length === 1 ? 'it has' : 'they have') + ' no term before or after the withdrawal.');
var miss = [];
['tokens', 'contracts', 'conditions', 'defeaters'].forEach(function (k) { miss = miss.concat(s.unmatched[k] || []); });
if (miss.length) out.push('Not in this graph: ' + miss.map(code).join(', ') + '.');
return out.join(' ') + whatIfNote(s);
}
function readingHTML(s) {
var lines = D.reading_lines || {};
if (state.reading && lines[state.reading] && lines[state.reading].states.indexOf(s.key) >= 0) return lines[state.reading].html;
var k = Object.keys(lines).filter(function (n) { return lines[n].states.indexOf(s.key) >= 0; })[0];
return k ? lines[k].html : '';
}

function recordOf(s, paper) {
var f = M.recordFiles(s.vspec).filter(function (x) { return x[0] === paper; })[0];
return f ? f[1] : null;
}
function bestOf(pairs) {
return pairs.map(function (p) { return p.status; }).sort(function (a, b) { return STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b); })[0];
}
function nameItem(n, tag) {
var short = n.slice(n.indexOf('/') + 1);
return '<li class="' + (tag ? 'tag-open' : '') + '"><span>' + esc(nameWords(n, paraphrases)) + '</span> <code class="nm" title="' + esc(n) + '">' + esc(short).replace(/([\/_])/g, '$1<wbr>') + '</code></li>';
}
function certHTML(ci) {
var s = current(), c = C[ci], p = paperById[c.paper], rel = recordOf(s, c.paper), h = [];
h.push('<h3 class="cert-title">' + esc(c.text) + '</h3>');
var url = p.pmid && links.pubmed ? links.pubmed + p.pmid + '/' : null;
h.push('<p class="cert-src">' + (url ? '<a href="' + esc(url) + '">' + esc(p.citation) + '</a>' : esc(p.citation)) + (p.pmid ? ', PMID ' + esc(p.pmid) : '') +
'. ' + FB.codeHTML(BC.certificate_from) + '</p>');
if (!rel || !M.cert) { h.push('<p>This paper is not in the record set of this state.</p>'); return h.join(''); }
var edits = [];
M.groups.forEach(function (g) {
g.variants.forEach(function (v) { if (v.what_if && state.sel[g.id] === v.id && v.set && v.set[c.paper]) edits.push(v.label.replace(/\s*\(what-if[^)]*\)$/, '')); });
});
if (edits.length) h.push('<p class="cert-src">Judged on the what-if record <code>' + esc(rel) + '</code>, made by the record edit' + (edits.length > 1 ? 's' : '') + ' ' +
list(edits.map(function (t) { return '\u201c' + esc(t) + '\u201d'; })) + '. It is a sensitivity run, not the paper.</p>');
var local = c.key.split(':')[1], byProfile = M.cert.by_record[rel] || {}, names = M.cert.names;
var pairs = (byProfile[s.profile] || {})[local] || [];
if (!pairs.length) { h.push('<p>The record has no judgement of this claim.</p>'); return h.join(''); }
var j = pairs[0], st = bestOf(pairs);
h.push('<div class="cert-marks">' + FB.statusMark(st, j.gap || FB.Words.gapOf(st, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null)).outerHTML + '</div>');
var cards = [];
pairs.forEach(function (q) { q.candidates.forEach(function (k) { if (cards.indexOf(k.contract) < 0) cards.push(k.contract); }); });
var lead = 'The claim states ' + FB.Words.relationHTML(j.relation) + ', rank ' + j.rank + ' in the ' + esc(c.family) + ' family. ';
if (D.selection_lines && D.selection_lines[c.key]) {
h.push('<p>' + D.selection_lines[c.key].html + '</p>');
} else if (!cards.length && copy.unlicensed_certificate && s.vspec === 'asis' && c.family === 'negative') {
h.push('<p>' + copy.unlicensed_certificate.html + '</p>');
} else if (!cards.length) {
h.push('<p>' + lead + (j.ceiling === null || j.ceiling === undefined ? 'None of the techniques its experiment cites has rules for that family'
: j.exceeds_ceiling ? 'That is above ' + j.ceiling + ', the strongest claim of the cited techniques in that family' : 'No cited technique supports ' + FB.Words.relationHTML(j.relation)) +
', so no cited technique can support it and the claim has no term.' + (c.note ? ' ' + FB.codeHTML(c.note.charAt(0).toUpperCase() + c.note.slice(1)) + '.' : '') + '</p>');
} else {
var totals = [];
pairs.forEach(function (q) { q.candidates.forEach(function (k) { if (totals.indexOf(k.total) < 0) totals.push(k.total); }); });
var nTerms = pairs.reduce(function (n, q) { return n + q.candidates.length; }, 0);
totals.sort(function (a, b) { return a - b; });
var gloss = 'the rules of a cited technique that list the claim\'s relation within their strongest claim, on one experiment';
var keeps = nTerms === 1 ? 'its one candidate, ' + gloss + ', keeps ' + totals[0]
: totals.length === 1 ? 'each of its ' + nTerms + ' candidates, each using ' + gloss + ', keeps ' + totals[0]
: 'its ' + nTerms + ' candidates, each using ' + gloss + ', keep ' + list(totals.map(String));
var why = st === 'conditional' ? keeps + ' assumptions open, so the best status is ' + FB.Words.status('conditional') + ' whatever the experiment reports'
: st === 'blocked' ? 'each candidate names a known failure that the record reports, so the claim is ' + FB.Words.status(st) : 'the best status is ' + FB.Words.status(st, j.gap || FB.Words.gapOf(st, j.relation, j.why, j.exceeds_ceiling && j.ceiling != null));
h.push('<p>' + lead + list(cards.map(function (id) { return esc(FB.Words.title(id, id)) + ' (' + code(id) + ')'; })) + (cards.length === 1 ? ' supports' : ' support') + ' it up to rank ' + j.ceiling + ', so ' +
(cards.length === 1 ? 'the rules can' : 'the rules of each technique can') + ' support the claim. ' + why + '.</p>');
}

var blocks = [];
pairs.forEach(function (q) {
q.candidates.forEach(function (k) {
var sig = k.contract + '|' + ['standing', 'identification', 'reportable', 'unreportable', 'asserted_defeaters'].map(function (g) { return k[g].join(','); }).join('|');
var b = blocks.filter(function (x) { return x.sig === sig; })[0];
if (b) b.exps.push(q.experiment); else blocks.push({ sig: sig, k: k, exps: [q.experiment] });
});
});

var authors = {};
B.papers.forEach(function (pp) { authors[pp.short.split(' ')[0]] = 1; });
var expOf = function (id) { return B.experiments.filter(function (e) { return e.key === c.paper + ':' + id; })[0]; };
var expText = function (id) { var x = expOf(id); if (!x) return id; var w = x.text.split(' ')[0]; return /^[A-Z][a-z]+(?:-[a-z]+)*$/.test(w) && !authors[w] ? x.text.charAt(0).toLowerCase() + x.text.slice(1) : x.text; };

var expPhrase = function (ids) {
var tx = ids.map(expText), u = tx.filter(function (z, j) { return tx.indexOf(z) === j; });
if (u.length === tx.length) return esc(list(tx)) + (ids.length > 1 ? ' experiments' : ' experiment');
var cells = [];
ids.forEach(function (id) { var x = expOf(id); (x ? x.reagents : []).forEach(function (rid) { var r = R.filter(function (z) { return z.id === rid; })[0]; if (r && cells.indexOf(r.name) < 0) cells.push(r.name); }); });
return esc(list(u)) + ' experiments' + (cells.length ? ' in ' + esc(list(cells)) : '');
};
var G = BC.certificate_groups;
blocks.forEach(function (b, i) {
var k = b.k, inner = [];
var grp = function (title, items, tag) {
if (!items.length) return;
inner.push('<div class="grp"><h4>' + esc(title) + ' <span class="count">(' + items.length + ')</span></h4><ul class="' + (tag ? 'tags' : 'plain-names') + '">' +
items.map(function (x) { return nameItem(names[x], tag); }).join('') + '</ul></div>');
};
grp(G.standing, k.standing, false);
grp(G.identification, k.identification, true);
grp(G.reportable, k.reportable, true);
grp(G.unreportable, k.unreportable, true);
if (k.added_field && G.added_field) grp(G.added_field, k.added_field, false);
grp('Reported failures', k.asserted_defeaters, false);
var head = '<a class="id-link" href="' + base + 'contracts.html#' + esc(k.contract) + '">' + esc(FB.Words.title(k.contract, k.contract)) + ' (' + code(k.contract) + ')</a> on the ' + expPhrase(b.exps) +
', ' + k.total + ' assumptions open';
if (i === 0) h.push('<div class="cand"><p class="cand-head">' + head + '</p>' + inner.join('') + '</div>');
else h.push('<details class="cand"><summary>' + head + '</summary>' + inner.join('') + '</details>');
});
if (copy.certificate_source_note) h.push('<p class="cert-note">' + copy.certificate_source_note.html + '</p>');
var ck = D.check && D.check[rel];
if (ck) h.push('<p class="cert-note">' + FB.esc(ck.note || "") + '</p>');
if (!cards.length && copy.what_if && s.vspec === 'asis' && c.family === 'negative') {
h.push('<details class="whatif"><summary>' + (copy.what_if_heading ? copy.what_if_heading.html : 'What would support a weaker claim') + '</summary><p>' + copy.what_if.html + '</p></details>');
}
return h.join('');
}

function commandLine(text) { return String(text).replace(/ --profile P1\.1/g, '').replace(/_P1\.1(?=\.json)/g, ''); }
function commandsText(html) {
var s = current(), v = s.vspec, a = M.withdrawArgs(s.mask), cmd = D.commands, out = [];
var grey = function (t) { return html ? '<span class="out">' + esc(t) + '</span>' : t; };
var e = html ? esc : function (t) { return t; };
var files = M.recordFiles(v).map(function (f) { return f[1]; });
var rows = D.tokens && D.tokens.served_rows;
var l1 = (cmd.graph[v + '|' + s.profile] || '').indexOf('--outside-l1') >= 0;
if (state.tab === 'cli') {
out.push(grey('# in the folder ' + cmd.folder + ' of this site'));
out.push(e(commandLine(cmd.graph[v + '|library'])));
out.push(e(commandLine([FB.fill(cmd.withdraw, { variant: v, profile: 'library' })].concat(M.cliFlags(s.mask)).join(' '))));
out.push(grey(M.cli ? M.withdrawText(s).replace(/\n$/, '') : ''));
} else if (state.tab === 'py') {
var args = [];
if (a.tokens.length) args.push('tokens=' + FB.pyDumps(a.tokens));
if (a.contracts.length) args.push('contracts=' + FB.pyDumps(a.contracts));
if (a.conditions.length) args.push('conditions=' + FB.pyDumps(a.conditions));
if (a.defeaters.length) args.push('defeaters=' + FB.pyDumps(a.defeaters));
if (a.problematic) args.push('problematic=True');
out.push(e('import formalbio'));
if (rows) out.push(e('from formalbio.tokens import load_tokens'));
out.push(e('records = formalbio.load_records(' + FB.pyDumps(files) + ')'));
if (rows) out.push(e('tokens = load_tokens(' + FB.pyDumps(rows) + ')'));
out.push(e('graph = formalbio.build_graph(records' + (rows ? ', tokens=tokens' : '') + (l1 ? ', include_outside_l1=True' : '') + ')'));
out.push(e('report = formalbio.withdraw(graph' + (args.length ? ', ' + args.join(', ') : '') + ')'));
out.push(e('print(report.to_json()["summary"]["classifications"])'));
out.push(grey("{'loses_all_support': " + s.sum.lost + ", 'loses_derivation_keeps_support': " + s.sum.thinned + ", 'keeps_support_changed_assumptions': " + s.sum.changed + '}'));
} else {
var names = cmd.mcp_arguments, g = { record_paths: files.map(function (f) { return cmd.folder + f; }) };
if (rows) g.token_rows_path = cmd.folder + rows;
g.profile = s.profile;
if (l1) g.outside_l1 = true;
var w = { graph_ref: 'the graph_ref of build_graph' };
if (a.tokens.length) w[names.token] = a.tokens;
if (a.contracts.length) w[names.contract] = a.contracts;
if (a.conditions.length) w[names.condition] = a.conditions;
if (a.defeaters.length) w[names.defeater] = a.defeaters;
if (a.problematic) w[names.problematic] = true;
out.push(e('build_graph'), e(JSON.stringify(g, null, 2)), '', e('withdraw'), e(JSON.stringify(w, null, 2)));
}
return out.join('\n');
}
function noteFor(tab) {
if (tab === 'cli') return BC.commands_notes.cli;
if (tab === 'py') return BC.commands_notes.python;
return released ? FB.fill(BC.commands_notes.mcp_released, { version: meta.version }) : BC.commands_notes.mcp_in_development;
}

var sheet = null;
function paint(mode) {
var s = current(), v = viewOf(s);
board.render(v, { mode: mode });
$('.b-summary').innerHTML = summaryHTML(s);
$('.b-reading').innerHTML = readingHTML(s);
$('.b-link-note').hidden = !unknownInLink;
$('.b-link-note').textContent = unknownInLink ? BC.unknown_hash : '';
$('.tally').textContent = s.mask ? s.sum.before + ' supported, then ' + s.sum.after : s.sum.before + ' of ' + s.sum.conclusions + ' supported';
var pb = $('[data-act="primary"]');
if (pb) pb.setAttribute('aria-pressed', String(on(primary.id)));
Array.prototype.forEach.call(holder.querySelectorAll('.drawer .opt[data-id]'), function (o) {
var id = o.getAttribute('data-id'), checked = on(id);
o.querySelector('input').checked = checked;
var r = R.filter(function (x) { return x.control === id; })[0];
var byFlag = !!(r && on(probKey) && r.problematic);
o.classList.toggle('is-on', checked || byFlag);
var via = o.querySelector('.via');
if (r && r.problematic) via.classList.toggle('is-off', !byFlag || checked);
});
Array.prototype.forEach.call(holder.querySelectorAll('.drawer input[type="radio"][data-group]'), function (r) { r.checked = state.sel[r.getAttribute('data-group')] === r.value; });
var extra = $('.b-extra');
var added = M.recordFiles(s.vspec).some(function (f) { return D.papers.filter(function (p) { return p.id === f[0]; })[0]['default'] === false; });
extra.hidden = !(copy.certificates_side_by_side && added);
if (!extra.hidden) extra.innerHTML = '<p>' + copy.certificates_side_by_side.html + '</p>';
writeTable(s, v);
writeCert();
writeCommands();
writeHash();
if (FB.runtime && FB.runtime.state === 'ready' && live.on) liveCheck();
section.dispatchEvent(new CustomEvent('benchstate', { detail: { key: s.key } }));
}
 
function writeTable(s, v) {
var rows = [], reag = {};
R.forEach(function (r) { reag[r.id] = r; });
T.forEach(function (t, ti) {
if (!s.present[ti]) return;
var x = B.experiments.filter(function (e) { return e.id === t.experiment; })[0], ci = M.conclIndex[t.conclusion], c = C[ci];
var names = x.reagents.map(function (id) { var r = reag[id], k = R.indexOf(r); return r.name + (v.failed[k] ? ', failed' : ''); });
rows.push('<tr><td>' + esc(paperShort[c.paper]) + '</td><td>' + esc(names.join('; ') || 'none') + '</td><td>' + esc(x.text) + '</td><td><code>' + esc(t.card) +
'</code></td><td>' + esc(c.text) + '</td><td>' + (s.holding[ti] ? 'holds' : 'removed') + '; conclusion: ' + esc((v.concl[ci].label || '').toLowerCase()) + '</td></tr>');
});
C.forEach(function (c, ci) {
if (s.letters.charAt(ci) !== 'n') return;
rows.push('<tr><td>' + esc(paperShort[c.paper]) + '</td><td></td><td></td><td></td><td>' + esc(c.text) + '</td><td>' + esc((v.concl[ci].label || '').toLowerCase()) + '</td></tr>');
});
var caption = 'Terms of the board' + (s.vspec !== 'asis' ? ' on the what-if records' : '') + (s.mask ? ' with the controls set above' : '');
$('.as-table').innerHTML = '<div class="table-scroll"><table class="board-table stack"><caption>' + esc(caption) + '</caption><thead><tr>' +
'<th scope="col">Paper</th><th scope="col">' + esc(B.column_heads.reagent || 'Reagent') + '</th><th scope="col">Experiment</th><th scope="col">Technique</th>' +
'<th scope="col">Conclusion</th><th scope="col">Term</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
}
function writeCert() {
$('.cert').innerHTML = certHTML(state.selected);
if (sheet && sheet.open) sheet.querySelector('.sheet-cert').innerHTML = certHTML(state.selected);
}
function writeCommands() {
$('.log').innerHTML = commandsText(true);
var s = current(), l1 = (D.commands.graph[s.vspec + '|' + s.profile] || '').indexOf('--outside-l1') >= 0;
$('.lognote').innerHTML = FB.codeHTML(noteFor(state.tab)) + (l1 && BC.commands_notes.outside_l1 ?
' <a href="' + base + 'how.html#terms"><code>--outside-l1</code></a> ' + esc(BC.commands_notes.outside_l1) + '.' : '');
Array.prototype.forEach.call(holder.querySelectorAll('.tabs button'), function (b) {
var sel = b.getAttribute('data-tab') === state.tab;
b.setAttribute('aria-selected', String(sel));
b.tabIndex = sel ? 0 : -1;
if (sel) $('.codebox').setAttribute('aria-labelledby', b.id);
});
}
var quietHash = false;
function writeHash() {
if (quietHash) return;
var s = current(), h = '#' + M.hash(s) + '&sel=' + C[state.selected].key;
try { if (location.hash !== h && history.replaceState) history.replaceState(null, '', h); } catch (e) {   }
}
var lastRender = 0;
 
function change(next, opts) {
opts = opts || {};
var added = next.mask & ~state.mask, removed = state.mask & ~next.mask;
var sameRecord = M.vspec(next.sel) === vspec();
var oneControl = sameRecord && ((added && !(added & (added - 1)) && !removed) || (removed && !(removed & (removed - 1)) && !added));
var otherOnly = !added && !removed && M.vspec(next.sel) !== vspec();
var mode = 'instant';
if (!board.busy() && !opts.instant) {
if (oneControl && added) mode = 'sequence';
else if (oneControl || otherOnly) mode = 'fade';
}
state.profile = 'library'; state.sel = next.sel; state.mask = next.mask;
state.reading = opts.reading || null;
unknownInLink = false;
lastRender = Date.now();
paint(mode);
}
function toggle(id) {
change({ profile: state.profile, sel: state.sel, mask: state.mask ^ (1 << M.ctlIndex[id]) });
}
function select(ci, user) {
if (current().letters.charAt(ci) === '-') return;
state.selected = ci;
board.render(viewOf(current()), { mode: 'fade' });
writeCert();
writeHash();
if (user && phone.matches) openSheet();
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
sheet.querySelector('.sheet-cert').innerHTML = certHTML(state.selected);
if (sheet.showModal && !sheet.open) sheet.showModal();
}

var play = { running: false, paused: false, step: 0, timer: null };
function playButtons() {
var pb = $('[data-act="play"]'), sb = $('[data-act="stop"]');
if (!pb) return;
pb.textContent = play.running && !play.paused ? BC.play.pause : BC.play.play;
pb.setAttribute('aria-pressed', String(play.running && !play.paused));

if (!play.running && document.activeElement === sb) pb.focus({ preventScroll: true });
sb.hidden = !play.running;
section.classList.toggle('is-playing', play.running && !play.paused);
}
function applyStep(i) {
var st = steps[i], k = M.parseKey(st.state);
change({ profile: k.profile, sel: M.selection(k.vspec), mask: k.mask }, { reading: st.reading });
}
function tick() {
if (!play.running || play.paused) return;
applyStep(play.step);
play.step += 1;
if (play.step >= steps.length) { play.timer = setTimeout(function () { stopPlay(); }, STEP_MS); return; }
play.timer = setTimeout(tick, STEP_MS);
}
function startPlay() {
if (play.running && !play.paused) { play.paused = true; clearTimeout(play.timer); playButtons(); return; }
var resume = play.running;
if (!play.running) { play.running = true; play.step = 0; }
play.paused = false;
playButtons();

if (resume) play.timer = setTimeout(play.step >= steps.length ? stopPlay : tick, STEP_MS);
else tick();
}
function stopPlay() {
clearTimeout(play.timer);
play.running = false; play.paused = false; play.step = 0;
playButtons();
}
function userPress() { if (play.running) stopPlay(); }

function ownCtl(t) { return !!(t && t.closest && section.contains(t) && t.closest('.play-ctl')); }
document.addEventListener('pointerdown', function (ev) { if (play.running && !ownCtl(ev.target)) stopPlay(); }, true);
document.addEventListener('keydown', function (ev) {
if (play.running && !ownCtl(ev.target) && ['Tab', 'Shift', 'Alt', 'Control', 'Meta'].indexOf(ev.key) < 0) stopPlay();
}, true);


var wide = window.matchMedia('(min-width: 720px)'), texts = null, reservedW = 0;
function reserveText(force) {
var sm = $('.b-summary'), rd = $('.b-reading'), w = sm.getBoundingClientRect().width;
if (!wide.matches) { sm.style.minHeight = rd.style.minHeight = ''; reservedW = 0; return; }
if (!w || (w === reservedW && !force)) return;
reservedW = w;
if (!texts) {
var keep = { profile: state.profile, sel: state.sel, mask: state.mask, reading: state.reading }, S = {}, Rd = {};
var lines = D.reading_lines || {};
var keys = steps.map(function (st) { return st.state; });
Object.keys(lines).forEach(function (n) { keys = keys.concat(lines[n].states); });
reachable.forEach(function (v) {
['library'].forEach(function (p) {
keys.push(M.key(p, v, 0));
D.controls.forEach(function (c, i) { keys.push(M.key(p, v, 1 << i)); });
});
});
keys.forEach(function (key) {
var k = M.parseKey(key);
if (!k.any || k.unknown || reachable.indexOf(k.vspec) < 0) return;
state.profile = 'library'; state.sel = M.selection(k.vspec); state.mask = k.mask;
if (!state.sel) return;
S[summaryHTML(current())] = 1;
});
Object.keys(lines).forEach(function (n) {
if (lines[n].states.some(function (key) { return reachable.indexOf(M.parseKey(key).vspec) >= 0; })) Rd[lines[n].html] = 1;
});
state.profile = 'library'; state.sel = keep.sel; state.mask = keep.mask; state.reading = keep.reading;
texts = { sum: Object.keys(S), read: Object.keys(Rd) };
}
var m = document.createElement('p');
m.setAttribute('aria-hidden', 'true');
m.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;margin:0;min-height:0;width:' + w + 'px';
holder.appendChild(m);
var tallest = function (cls, list_) { m.className = cls; return list_.reduce(function (hh, x) { m.innerHTML = x; return Math.max(hh, m.getBoundingClientRect().height); }, 0); };
sm.style.minHeight = Math.ceil(tallest('b-summary', texts.sum)) + 'px';
rd.style.minHeight = Math.ceil(tallest('b-reading', texts.read)) + 'px';
m.remove();
}

holder.querySelector('.drawer').addEventListener('change', function (ev) {
var t = ev.target;
userPress();
if (t.getAttribute('data-group')) {
var sel = {}; Object.keys(state.sel).forEach(function (k) { sel[k] = state.sel[k]; });
sel[t.getAttribute('data-group')] = t.value;
change({ profile: state.profile, sel: sel, mask: state.mask });
return;
}
var id = t.getAttribute('data-id');
if (id) change({ profile: state.profile, sel: state.sel, mask: t.checked ? state.mask | (1 << M.ctlIndex[id]) : state.mask & ~(1 << M.ctlIndex[id]) });
});
holder.addEventListener('click', function (ev) {
var b = ev.target.closest('button[data-act], .tabs button');
if (!b || !holder.contains(b)) return;
var act = b.getAttribute('data-act');
if (b.getAttribute('data-tab')) { state.tab = b.getAttribute('data-tab'); writeCommands(); return; }
if (act === 'live' && FB.runtime && FB.runtime.state === 'failed') { b.setAttribute('aria-disabled', 'true'); b.textContent = BC.runtime.button; FB.runtime.retry(); return; }
if (act === 'primary') { userPress(); toggle(primary.id); }
else if (act === 'reset') {
userPress();
var sel = {}; M.groups.forEach(function (g) { sel[g.id] = g['default']; });
change({ profile: 'library', sel: sel, mask: 0 }, { instant: true });
} else if (act === 'play') startPlay();
else if (act === 'stop') stopPlay();
else if (act === 'copy') {
var text = commandsText(false);
var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = BC.copy_button; }, 1500); };
try { navigator.clipboard.writeText(text).then(done, function () {}); } catch (e) {   }
} else if (act === 'live') startLive();
});
holder.querySelector('.tabs').addEventListener('keydown', function (ev) {
if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
var tabs = Array.prototype.slice.call(holder.querySelectorAll('.tabs button')), i = tabs.indexOf(document.activeElement);
if (i < 0) return;
ev.preventDefault();
var next = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
state.tab = next.getAttribute('data-tab');
writeCommands();
next.focus();
});
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && sheet && sheet.open) sheet.close(); });

var live = { on: false, seq: 0, inputs: null, digests: null };
function runtimeText(rt) {
var R_ = BC.runtime;
if (rt.state === 'loading') return FB.fill(R_.loading_python, { pyodide: meta.pyodide.version }) + ' ' + R_.loading_wheel;
if (rt.state === 'failed') return FB.runtime.describe();
return FB.fill(R_.before, { version: meta.version });
}


function startLive() {
if (live.on) return;
live.on = true;
var lb = $('[data-act="live"]');
lb.setAttribute('aria-disabled', 'true');
$('.live-status').textContent = FB.fill(BC.runtime.loading_python, { pyodide: meta.pyodide.version });
Promise.all([loadScript(base + 'data/cases/' + slug + '.live.js'), loadScript(base + 'data/cases/' + slug + '.digests.js')]).then(function () {
live.inputs = DATA['live:' + slug]; live.digests = DATA['digests:' + slug].sha256;
if (!document.getElementById('wheel-data')) loadScript(base + 'wheels/formalbio_wheel.js', 'wheel-data').catch(function () {});
FB.runtime.onState(function (rt) {
if (rt.state === 'ready') {
if (document.activeElement === lb) $('.live-status').focus({ preventScroll: true });
lb.hidden = true; liveCheck();
} else {
$('.live-status').textContent = runtimeText(rt);
if (rt.state === 'failed') { lb.removeAttribute('aria-disabled'); lb.textContent = BC.runtime.retry || 'Try again'; }
else if (rt.state === 'loading') { lb.setAttribute('aria-disabled', 'true'); lb.textContent = BC.runtime.button; }
}
});
FB.runtime.start();
}, function () {
live.on = false;
lb.removeAttribute('aria-disabled'); lb.textContent = BC.runtime.retry || 'Try again';
$('.live-status').textContent = BC.runtime.data_failure || 'The data for this case did not load. Try again, or reload the page.';
});
}
function callFor(s) {
var L = live.inputs, files = M.recordFiles(s.vspec).map(function (f) { return f[1]; });
return { key: slug + '|' + s.vspec + '|' + s.profile, records: files.map(function (f) { return L.records[f]; }), tokens: L.tokens,
profile: s.profile, outside_l1: L.outside_l1_profiles.indexOf(s.profile) >= 0, withdraw: M.withdrawArgs(s.mask) };
}
function compare(s, r) {
var want = live.digests[s.index];
if (!r.ok) return { ok: false, text: FB.fill(BC.runtime.failure, { reason: r.error }) };
if (r.digest === want) return { ok: true, text: FB.fill(BC.runtime.after, { version: FB.runtime.info.version, ms: r.ms, files: FB.runtime.info.files_verified, sha: r.digest.slice(0, 12) }) };
var x = s.sum, f = r.summary, field = f.supported_before !== x.before ? 'summary.supported_before' : f.supported_after !== x.after ? 'summary.supported_after'
: f.classifications.loses_all_support !== x.lost ? 'summary.classifications.loses_all_support'
: f.classifications.loses_derivation_keeps_support !== x.thinned ? 'summary.classifications.loses_derivation_keeps_support' : 'a field outside the summary';
return { ok: false, text: FB.fill(BC.runtime.mismatch, { field: field }) + ' (sha256 ' + r.digest.slice(0, 12) + ' here, ' + want.slice(0, 12) + ' in the build)' };
}
function liveCheck() {
var s = current(), my = ++live.seq;
FB.runtime.call('case_withdraw', callFor(s)).then(function (r) {
if (my !== live.seq) return;
$('.live-status').textContent = compare(s, r).text;
});
}
 
function sample(indices) {
return FB.runtime.ready.then(function () {
var out = [];
return indices.reduce(function (p, i) {
return p.then(function () {
var f = Math.floor(i / M.perFrame), mask = i % M.perFrame;
var s = M.state(['library'][f % ['library'].length], M.variants[Math.floor(f / ['library'].length)], mask);
return FB.runtime.call('case_withdraw', callFor(s)).then(function (r) { out.push({ index: i, key: s.key, ok: r.ok && r.digest === live.digests[i], ms: r.ms }); });
});
}, Promise.resolve()).then(function () { return out; });
});
}

function readHash() {
var k = M.parseKey(location.hash);
if (!k.any) return false;
unknownInLink = k.unknown;
var sel = M.selection(k.vspec);

hidden.forEach(function (g) { if (sel[g.id] !== g['default']) { sel[g.id] = g['default']; unknownInLink = true; } });
state.profile = 'library'; state.sel = sel; state.mask = k.mask;
if (k.sel !== null) state.selected = k.sel;
return true;
}
$('.live-status').textContent = FB.fill(BC.runtime.before, { version: meta.version });
var linked = readHash();
if (current().letters.charAt(state.selected) === '-') state.selected = 0;

quietHash = !linked;
paint('instant');
quietHash = false;
reserveText();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { reserveText(true); });
if (wide.addEventListener) wide.addEventListener('change', function () { reserveText(true); });
if (window.ResizeObserver) new ResizeObserver(function () { reserveText(); }).observe($('.b-summary'));
window.addEventListener('hashchange', function () { if (readHash()) { stopPlay(); paint('instant'); } });
if (phone.addEventListener) phone.addEventListener('change', function () { board.layout(); });
var api = {
model: M, state: function () { return current(); }, sample: sample, startLive: startLive,
go: function (key, opts) {
var k = M.parseKey(key);
quietHash = !!(opts && opts.quiet);
change({ profile: k.profile, sel: M.selection(k.vspec), mask: k.mask }, { instant: !(opts && opts.animate) });
quietHash = false;
},
selfCheck: function () { return selfCheck(current()); },
play: startPlay, stop: stopPlay
};
section.bench = api;
return api;
}
FB.benches = {};
Array.prototype.forEach.call(document.querySelectorAll('[data-bench]'), function (s) {
var b = mount(s);
if (b) FB.benches[s.getAttribute('data-bench')] = b;
});
})();
