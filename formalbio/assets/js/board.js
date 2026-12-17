(function () {
'use strict';
var FB = window.FB, esc = FB.esc;
var GAP = 6, CONCL_GAP = 4, BLOCK_GAP = 4, PAPER_GAP = 12;
 
function curve(x1, y1, x2, y2, f) {
var mx = x1 + (x2 - x1) * (f === undefined ? 0.5 : f);
return 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' C' + mx.toFixed(1) + ',' + y1.toFixed(1) + ' ' +
mx.toFixed(1) + ',' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1);
}
function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }


FB.Board = function (root, M, opts) {
var B = M.board, X = B.experiments, T = B.terms, C = B.conclusions, R = B.reagents, P = B.papers;
var links = opts.links || {};
var xi = {}, ci = {}, ri = {};
X.forEach(function (x, i) { xi[x.id] = i; });
C.forEach(function (c, i) { ci[c.id] = i; });
R.forEach(function (r, i) { ri[r.id] = i; });

var shownTerm = T.map(function (t, i) { return !opts.terms || opts.terms.indexOf(i) >= 0; });
var termsOfExp = X.map(function (x) {
return T.map(function (t, i) { return t.experiment === x.id && shownTerm[i] ? i : -1; }).filter(function (i) { return i >= 0; })
.sort(function (a, b) { return T[a].row - T[b].row; });
});
var termsOfConcl = C.map(function (c) {
return T.map(function (t, i) { return t.conclusion === c.id && shownTerm[i] ? i : -1; }).filter(function (i) { return i >= 0; });
});


var columns = B.columns.filter(function (k) { return k !== 'reagent' || R.length > 0; });
var hasReagents = columns.indexOf('reagent') >= 0;
var props = B.propositions || [];
var uid = 'b-' + M.slug + '-';

var head = ['<div class="board-head" aria-hidden="true"><span class="bh bh-year"></span>'];
columns.forEach(function (k) {
head.push('<span class="bh bh-' + k + '">' + esc(B.column_heads[k] || '') + '</span>');
});
if (props.length) head.push('<span class="bh bh-prop"></span>');
head.push('</div>');
var body = [];
var placed = {};

P.forEach(function (p, pi) { body.push('<span class="paper-rule" id="' + uid + 'rule-' + pi + '"></span>'); });
P.forEach(function (p, pi) {
var url = p.pmid && links.pubmed ? links.pubmed + p.pmid + '/' : null;
body.push('<span class="year" id="' + uid + 'year-' + pi + '">' + p.year + '</span>');
body.push('<span class="cite" id="' + uid + 'cite-' + pi + '"><span class="cite-year">' + p.year + ' </span>' +
(url ? '<a href="' + esc(url) + '">' + esc(p.citation) + '</a>' : esc(p.citation)) +
(p.pmid ? ', PMID ' + esc(p.pmid) : '') + '<span class="cite-out">, not in this record set</span></span>');
R.forEach(function (r, k) {
if (placed['r' + k]) return;
if (!r.experiments.some(function (x) { return X[xi[x]].paper === p.id; })) return;
placed['r' + k] = 1;
var sub = r.problematic ? 'flagged in Cellosaurus' : r.decision === 'agent_asserted' ? 'agent-asserted' : '';
body.push('<button type="button" class="node reagent" id="' + uid + 'r-' + k + '"' +
(r.control ? ' data-control="' + esc(r.control) + '"' : ' aria-disabled="true"') + '>' +
'<span class="nm">' + FB.nameHTML(r.name) + '</span>' + (r.accession !== r.name ? '<span class="acc">' + esc(r.accession) + '</span>' : '') +
(sub ? '<span class="flag">' + sub + '</span>' : '') + '</button>');
});
X.forEach(function (x, k) {
if (x.paper !== p.id) return;
body.push('<span class="node exp" id="' + uid + 'x-' + k + '" title="' + esc(x.key.split(':')[1]) + '">' + FB.nameHTML(x.text) + '</span>');
termsOfExp[k].forEach(function (ti) {
var t = T[ti];
body.push('<span class="node term" id="' + uid + 't-' + ti + '" role="img" aria-label="">' +
'<span class="sq"></span><span class="card">' + t.card.split('+').map(esc).join('+<wbr>') + '</span></span>');
});
});
C.forEach(function (c, k) {
if (c.paper !== p.id) return;
var tag = /^[A-Z]\d+$/.test(c.label) ? '<span class="ctag">' + esc(c.label) + '</span> ' : '';
var statuses = opts.statuses(k).map(function (s) { return '<span class="status status-' + s + '" data-v="' + s + '"' + (s === 'unlicensed' && c.gap ? ' data-gap="' + esc(c.gap) + '"' : '') + '>' + esc(FB.Words.status(s, c.gap)) + '</span>'; });
var labels = opts.labels(k).map(function (l) { return '<span data-v="' + esc(l) + '">' + esc(l) + '</span>'; });
body.push('<button type="button" class="node concl" id="' + uid + 'c-' + k + '" data-ci="' + k + '">' +
'<span class="tx">' + tag + FB.nameHTML(c.text) + '</span><span class="meta"><span class="stack st">' + statuses.join('') +
'</span><span class="stack lab">' + labels.join('') + '</span></span></button>');
});
});
props.forEach(function (pr, k) {
body.push('<span class="prop-mark" id="' + uid + 'p-' + k + '" aria-hidden="true"></span>');
});
root.innerHTML = head.join('') + '<div class="board-body"><svg class="board-wires" aria-hidden="true"></svg>' + body.join('') + '</div>';
root.setAttribute('data-cols', String(columns.length + (props.length ? 1 : 0)));

var longest = Math.max.apply(null, T.filter(function (t, i) { return shownTerm[i]; }).map(function (t) {
return Math.max.apply(null, t.card.split('+').map(function (c) { return c.length + 1; }));
}).concat([12]));
root.style.setProperty('--term-w', Math.round(Math.min(longest, hasReagents ? 22 : 30) * 7.2 + 20) + 'px');
root.classList.toggle('has-reagents', hasReagents);
var bodyEl = root.querySelector('.board-body'), svg = root.querySelector('svg');
function el(id) { return document.getElementById(uid + id); }
root.addEventListener('click', function (ev) {
var c = ev.target.closest('.concl');
if (c && root.contains(c)) { opts.onSelect(+c.getAttribute('data-ci'), true); return; }
var r = ev.target.closest('.reagent');
if (r && r.getAttribute('data-control') && opts.onReagent) opts.onReagent(r.getAttribute('data-control'));
});

var L = null;
function colBox(k) {
var s = root.querySelector('.bh-' + k);
if (!s || getComputedStyle(s).display === 'none') return null;
return { x: s.offsetLeft, w: s.offsetWidth };
}
function place(node, x, y, w) {
node.style.left = x + 'px'; node.style.top = y + 'px'; if (w !== undefined) node.style.width = w + 'px';
}
function layout() {
if (!root.offsetWidth) return;
var cols = { reagent: colBox('reagent'), experiment: colBox('experiment'), term: colBox('term'), conclusion: colBox('conclusion'), prop: colBox('prop') };
var phone = !cols.experiment && hasReagents;


var citeX = phone ? cols.conclusion.x : (cols.experiment || cols.term).x;
var right = cols.conclusion.x + cols.conclusion.w;

R.forEach(function (r, k) { var n = el('r-' + k); if (n && cols.reagent) n.style.width = cols.reagent.w + 'px'; });
X.forEach(function (x, k) { var n = el('x-' + k); if (cols.experiment) n.style.width = cols.experiment.w + 'px'; });
T.forEach(function (t, k) { if (shownTerm[k]) el('t-' + k).style.width = cols.term.w + 'px'; });
C.forEach(function (c, k) { el('c-' + k).style.width = cols.conclusion.w + 'px'; });
P.forEach(function (p, k) { el('cite-' + k).style.width = (right - citeX) + 'px'; });

var pitch = 24;
var termH = T.map(function (t, k) { var n = el('t-' + k); return n ? Math.max(24, n.offsetHeight + 6) : 0; });
var box = { x: [], t: [], c: [], r: [] };
var y = 0;
P.forEach(function (p, pi) {
var cite = el('cite-' + pi), year = el('year-' + pi), rule = el('rule-' + pi);
if (pi) { place(rule, 0, y - PAPER_GAP / 2, right); rule.style.display = ''; } else rule.style.display = 'none';
place(cite, citeX, y); place(year, 0, y);
var top = y + cite.offsetHeight + 4;
y = top;
var anchors = [];
X.forEach(function (x, k) {
if (x.paper !== p.id) return;
var n = el('x-' + k), ts = termsOfExp[k];
var h = phone || !cols.experiment ? 0 : n.offsetHeight;
var stack = ts.reduce(function (a, ti) { return a + termH[ti]; }, 0) || pitch;
var blockH = Math.max(stack, h);
if (cols.experiment) place(n, cols.experiment.x, y + (blockH - h) / 2);

var tr = 0;
if (cols.experiment) {
var rg = document.createRange(); rg.selectNodeContents(n);
tr = cols.experiment.x + Math.ceil(rg.getBoundingClientRect().right - n.getBoundingClientRect().left);
}
box.x[k] = { l: cols.experiment ? cols.experiment.x : 0, r: cols.experiment ? cols.experiment.x + cols.experiment.w : 0, tr: tr,
t: y + (blockH - h) / 2, b: y + (blockH + h) / 2, cy: y + blockH / 2 };
anchors.push([x.row, y + blockH / 2]);
var t0 = y + (blockH - stack) / 2;
ts.forEach(function (ti) {
var tn = el('t-' + ti), cy = t0 + termH[ti] / 2, th = tn.offsetHeight;
t0 += termH[ti];
place(tn, cols.term.x, cy - th / 2);
var card = tn.querySelector('.card'), sq = tn.querySelector('.sq');
box.t[ti] = { l: cols.term.x + sq.offsetLeft, r: cols.term.x + (card.offsetWidth && getComputedStyle(card).display !== 'none' ? card.offsetLeft + card.offsetWidth : sq.offsetLeft + sq.offsetWidth), cy: cy, t: cy - th / 2, b: cy + th / 2 };
anchors.push([T[ti].row, cy]);
});
y += blockH + BLOCK_GAP;
});
var bottom = y - BLOCK_GAP;
anchors.sort(function (a, b) { return a[0] - b[0]; });
function interp(row) {
if (!anchors.length) return top;
if (row <= anchors[0][0]) return anchors[0][1] - (anchors[0][0] - row) * pitch;
for (var i = 1; i < anchors.length; i++) {
if (row <= anchors[i][0]) {
var a = anchors[i - 1], b = anchors[i];
return b[0] === a[0] ? a[1] : a[1] + (row - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
}
}
var last = anchors[anchors.length - 1];
return last[1] + (row - last[0]) * pitch;
}
var mine = C.map(function (c, k) { return k; }).filter(function (k) { return C[k].paper === p.id; }).map(function (k) {
var ts = termsOfConcl[k].filter(function (ti) { return box.t[ti]; });
return { k: k, target: ts.length ? mean(ts.map(function (ti) { return box.t[ti].cy; })) : interp(C[k].row) };
}).sort(function (a, b) { return a.target - b.target || a.k - b.k; });
var prev = -Infinity;
mine.forEach(function (m) {
var n = el('c-' + m.k), h = n.getBoundingClientRect().height;
var t = Math.max(m.target - h / 2, prev + CONCL_GAP, top);
place(n, cols.conclusion.x, t);
box.c[m.k] = { l: cols.conclusion.x, r: cols.conclusion.x + cols.conclusion.w, t: t, b: t + h, cy: t + h / 2 };
prev = t + h;
});
y = Math.max(bottom, prev) + PAPER_GAP;
});
var height = y - PAPER_GAP;
if (cols.reagent) {
var prevR = -Infinity;
R.map(function (r, k) {
var cys = r.experiments.map(function (x) { return box.x[xi[x]].cy; });
return { k: k, target: mean(cys) };
}).sort(function (a, b) { return a.target - b.target || a.k - b.k; }).forEach(function (m) {
var n = el('r-' + m.k), h = n.offsetHeight;
var t = Math.max(m.target - h / 2, prevR + GAP, 0);
place(n, cols.reagent.x, t);
box.r[m.k] = { l: cols.reagent.x, r: cols.reagent.x + n.offsetWidth, cy: t + h / 2 };
prevR = t + h;
});
height = Math.max(height, prevR);
}
props.forEach(function (pr, k) {
var ys = pr.members.map(function (id) { return box.c[ci[id]]; });
var n = el('p-' + k), x0 = cols.prop ? cols.prop.x : right + 4;
var t = Math.min.apply(null, ys.map(function (b) { return b.cy; })), b = Math.max.apply(null, ys.map(function (q) { return q.cy; }));
place(n, x0, t, 8); n.style.height = (b - t) + 'px';
});
bodyEl.style.height = Math.ceil(height + 4) + 'px';
L = { box: box, phone: phone, cols: cols };
drawWires();
}

var W = [];
function drawWires() {
if (!L) return;
var b = L.box, out = [];
T.forEach(function (t, ti) {
var tb = b.t[ti]; if (!tb) return;
var x = xi[t.experiment], cb = b.c[ci[t.conclusion]];
if (L.phone) {
X[x].reagents.forEach(function (rid) {
var rb = b.r[ri[rid]];
if (rb) out.push({ id: 'rt-' + ti + '-' + rid, kind: 'rt', term: ti, reagent: ri[rid], d: curve(rb.r, rb.cy, tb.l - 2, tb.cy) });
});
} else if (L.cols.experiment) {
var xb = b.x[x], y1 = Math.min(Math.max(tb.cy, xb.t + 6), xb.b - 6);
out.push({ id: 'xt-' + ti, kind: 'xt', term: ti, d: curve((xb.tr || xb.r) + 4, y1, tb.l - 2, tb.cy) });
}



var x0 = tb.r + 4, xs = x0, lo = Math.min(tb.cy, cb.cy), hi = Math.max(tb.cy, cb.cy);
b.t.forEach(function (ub, uj) { if (ub && uj !== ti && ub.b > lo && ub.t < hi) xs = Math.max(xs, ub.r + 4); });
xs = Math.min(xs, cb.l - 5);
var dc = curve(xs, tb.cy, cb.l - 1, cb.cy, L.cols.term.w < 48 ? 0.2 : 0.5);
out.push({ id: 'tc-' + ti, kind: 'tc', term: ti, d: xs > x0 ? 'M' + x0.toFixed(1) + ',' + tb.cy.toFixed(1) + ' L' + dc.slice(1) : dc });
});
if (!L.phone && L.cols.reagent) {
R.forEach(function (r, k) {
var rb = b.r[k]; if (!rb) return;
r.experiments.forEach(function (x) {
var xb = b.x[xi[x]];
out.push({ id: 'rx-' + k + '-' + x, kind: 'rx', reagent: k, d: curve(rb.r, rb.cy, xb.l - 4, xb.cy) });
});
});
}
W = out;
svg.setAttribute('width', root.offsetWidth); svg.setAttribute('height', bodyEl.offsetHeight);
svg.innerHTML = out.map(function (w) { return '<path id="' + uid + 'w-' + w.id + '" d="' + w.d + '"/>'; }).join('');
if (view) paintWires(view);
}
function wireState(w, v) {

if (w.term !== undefined && !v.present[w.term]) return 'off';
if (w.term !== undefined && v.concl[ci[T[w.term].conclusion]].out) return 'off';
if (w.kind === 'rx') return v.failed[w.reagent] ? 'cut' : 'on';
if (w.kind === 'rt') return v.failed[w.reagent] || !v.holding[w.term] ? 'cut' : 'on';
return v.holding[w.term] ? 'on' : 'cut';
}
function paintWires(v) {
W.forEach(function (w) {
var n = document.getElementById(uid + 'w-' + w.id); if (!n) return;
var s = wireState(w, v);
n.classList.toggle('is-cut', s === 'cut');
n.classList.toggle('is-off', s === 'off');
});
}

var view = null;
 
function paintPremises(v, wireView) {
R.forEach(function (r, k) {
var n = el('r-' + k); if (!n) return;
n.classList.toggle('is-failed', !!v.failed[k]);
if (r.control) n.setAttribute('aria-pressed', String(!!v.failed[k]));
n.setAttribute('aria-label', r.words + (v.failed[k] ? ', failed' : ''));
});
T.forEach(function (t, k) {
if (!shownTerm[k]) return;
el('t-' + k).classList.toggle('is-cardout', t.card.split('+').some(function (c) { return v.contractsOut.indexOf(c) >= 0; }));
});
paintWires(wireView || v);
}
function paintTerms(v) {
T.forEach(function (t, k) {
if (!shownTerm[k]) return;
var n = el('t-' + k), x = X[xi[t.experiment]], c = C[ci[t.conclusion]];
var out = !v.present[k] || v.concl[ci[t.conclusion]].out;
n.classList.toggle('is-absent', out);
n.classList.toggle('is-cut', !out && !v.holding[k]);
var lines = x.reagents.map(function (rid) { return R[ri[rid]] ? R[ri[rid]].name : ''; }).filter(Boolean);
n.setAttribute('aria-label', 'Term of ' + c.text + ' through ' + t.card.split('+').map(function (id) { return FB.Words.title(id, id) + ' (' + id + ')'; }).join(' and ') + ', from the experiment ' + x.text +
(lines.length ? ' in ' + lines.join(' and ') : '') + (out ? ', not a term in this state' : v.holding[k] ? ', holds' : ', removed'));
});
paintWires(v);
}
function paintConclusions(v) {
C.forEach(function (c, k) {
var n = el('c-' + k), s = v.concl[k];
['is-lost', 'is-thinned', 'is-same', 'is-none', 'is-idle', 'is-out'].forEach(function (cls) { n.classList.toggle(cls, s.cls === cls || (cls === 'is-out' && s.out)); });
n.classList.toggle('is-selected', v.selected === k);
n.setAttribute('aria-pressed', String(v.selected === k));
n.tabIndex = s.out ? -1 : 0;
Array.prototype.forEach.call(n.querySelectorAll('.st > span'), function (sp) { sp.classList.toggle('on', sp.getAttribute('data-v') === s.status); if (sp.getAttribute('data-v') === s.status) sp.textContent = FB.Words.status(s.status, s.gap || c.gap); });
Array.prototype.forEach.call(n.querySelectorAll('.lab > span'), function (sp) { sp.classList.toggle('on', sp.getAttribute('data-v') === s.label); });
n.setAttribute('aria-label', c.text + ', ' + v.paperShort[c.paper] + (s.out ? ', not in this record set' : ', ' + (s.status ? 'judged ' + FB.Words.status(s.status, s.gap || c.gap) : 'not judged') + ', ' + s.label));
});
P.forEach(function (p, k) {
var out = v.papersOut[p.id];
el('cite-' + k).classList.toggle('is-out', !!out);
el('year-' + k).classList.toggle('is-out', !!out);
});
R.forEach(function (r, k) {
var n = el('r-' + k); if (n) n.classList.toggle('is-out', !!v.reagentsOut[k]);
});
X.forEach(function (x, k) { el('x-' + k).classList.toggle('is-out', !!v.papersOut[x.paper]); });
}
function paintProps(v) {
props.forEach(function (pr, k) {
var n = el('p-' + k);
n.classList.toggle('is-lost', !v.props[k]);
n.classList.toggle('is-out', pr.members.some(function (id) { return v.concl[ci[id]].out; }));
});
}
function paintAll(v) { paintPremises(v); paintTerms(v); paintConclusions(v); paintProps(v); }


function painted() {
var held = 0, lost = 0, termHeld = 0;
C.forEach(function (c, k) {
var n = el('c-' + k);
if (n.classList.contains('is-lost')) lost++;
else if (!n.classList.contains('is-none') && !n.classList.contains('is-out')) held++;
if (termsOfConcl[k].some(function (ti) { var t = el('t-' + ti); return t && !t.classList.contains('is-cut') && !t.classList.contains('is-absent'); })) termHeld++;
});
return { held: held, lost: lost, termHeld: termHeld };
}
var done = opts.onPainted || function () {};


var SUPPORT = { 'is-lost': 1, 'is-thinned': 1, 'is-none': 1 };
function supportOf(s) { return s.out ? 'out' : SUPPORT[s.cls] ? s.cls : 'held'; }
function reveal(prev, v) {
var wrap = root.closest('.b-board-wrap, .cl-board-wrap');
if (!wrap || wrap.scrollHeight <= wrap.clientHeight + 1) return;
var key = [], terms = [], prem = [], label = [];
R.forEach(function (r, k) { if (!!v.failed[k] !== !!prev.failed[k]) prem.push('r-' + k); });
T.forEach(function (t, k) {
if (shownTerm[k] && (!!v.present[k] !== !!prev.present[k] || !!v.holding[k] !== !!prev.holding[k])) terms.push(k);
});
C.forEach(function (c, k) {
var a = v.concl[k], b = prev.concl[k];
if (supportOf(a) !== supportOf(b)) key.push(k);
else if (a.cls !== b.cls || a.label !== b.label || a.status !== b.status) label.push('c-' + k);
});

var withTerms = [];
terms.forEach(function (ti) { var k = ci[T[ti].conclusion]; if (key.indexOf(k) < 0 && withTerms.indexOf(k) < 0) withTerms.push(k); });
var keyIds = key.map(function (k) { return 'c-' + k; }), termIds = terms.map(function (k) { return 't-' + k; });
var withIds = withTerms.map(function (k) { return 'c-' + k; });
var wr = wrap.getBoundingClientRect(), st = wrap.scrollTop;
var tally = wrap.querySelector('.tally');
var stick = (tally && tally.offsetHeight || 0) + 8;


var vh = window.innerHeight || document.documentElement.clientHeight;
var lo = Math.max(stick, -wr.top), hi = Math.min(wrap.clientHeight, vh - wr.top);
if (hi - lo < 48) { lo = stick; hi = wrap.clientHeight; }
var room = hi - lo - 8;
function span(list) {
var top = Infinity, bot = -Infinity;
list.forEach(function (id) {
var n = el(id); if (!n || !n.offsetParent) return;
var r = n.getBoundingClientRect();
top = Math.min(top, r.top - wr.top + st);
bot = Math.max(bot, r.bottom - wr.top + st);
});
return { top: top, bot: bot, fits: isFinite(top) && bot - top <= room };
}
var ranked = [];
if (keyIds.length || termIds.length) {
ranked.push(keyIds.concat(withIds, termIds, prem), keyIds.concat(withIds, termIds), keyIds.concat(termIds));
if (keyIds.length) ranked.push(keyIds);


var lead = key.filter(function (k) { return v.concl[k].cls === 'is-lost' || v.concl[k].cls === 'is-thinned'; });
if (!lead.length) lead = key.length ? key : withTerms;
var away = {};
lead.forEach(function (k) {
var r = el('c-' + k).getBoundingClientRect(), t = r.top - wr.top + st, b = r.bottom - wr.top + st;
away[k] = { d: Math.max(0, st + lo - t, b - (st + hi)), t: t };
});
lead.sort(function (a, b) { return away[a].d - away[b].d || away[a].t - away[b].t; });
ranked.push(['c-' + lead[0]].concat(terms.filter(function (ti) { return ci[T[ti].conclusion] === lead[0]; }).map(function (ti) { return 't-' + ti; })));
ranked.push(['c-' + lead[0]]);
} else if (prem.length) ranked.push(prem.concat(label), prem);
else if (label.length) ranked.push(label, [label[0]]);
if (!ranked.length) return;
var s = null;
for (var i = 0; i < ranked.length && !s; i++) { var c = span(ranked[i]); if (c.fits) s = c; }
if (!s) s = span(ranked[ranked.length - 1]);
if (!isFinite(s.top)) return;
if (s.top >= st + lo && s.bot <= st + hi) return;
var target = Math.max(0, (s.fits && s.top >= st + lo) ? s.bot - hi + 8 : s.top - lo);



var slack = wrap.querySelector(':scope > .board-slack'), cur = slack ? slack.offsetHeight : 0;
var plain = wrap.scrollHeight - cur - wrap.clientHeight;
var need = wr.bottom > vh + 1 ? Math.ceil(Math.max(0, target - plain, st - plain)) : Math.ceil(Math.max(0, st - plain));
if (need || cur) {
if (!slack) { slack = document.createElement('div'); slack.className = 'board-slack'; slack.setAttribute('aria-hidden', 'true'); wrap.appendChild(slack); }
slack.style.height = need + 'px';
}
wrap.scrollTo({ top: target, behavior: FB.reducedMotion() ? 'auto' : 'smooth' });
}
var seq = { running: false, timers: [] };
function stop() {
seq.timers.forEach(clearTimeout); seq.timers = []; seq.running = false;
Array.prototype.forEach.call(svg.querySelectorAll('.pulse'), function (p) { p.remove(); });
}
function at(ms, fn) { seq.timers.push(setTimeout(fn, ms)); }
function pulse(id, delay, dur) {
var src = document.getElementById(uid + 'w-' + id);
if (!src || !src.animate || !src.getTotalLength) return;
var p = src.cloneNode(); p.removeAttribute('id'); p.setAttribute('class', 'pulse');
var len = src.getTotalLength();
p.style.strokeDasharray = '26 ' + (len + 26);
p.style.strokeDashoffset = '26';
p.style.opacity = '0';
svg.appendChild(p);
var a = p.animate([{ strokeDashoffset: 26, opacity: 1 }, { strokeDashoffset: -len, opacity: 1 }],
{ duration: dur, delay: delay, easing: 'linear', fill: 'both' });
a.onfinish = function () { p.remove(); };
}


function render(v, o) {
var prev = view, mode = (o && o.mode) || 'instant';
stop();
view = v;
scheduleFalls(v);
if (prev) reveal(prev, v);
if (mode === 'sequence' && (!prev || FB.reducedMotion())) mode = FB.reducedMotion() ? 'instant' : 'fade';
if (mode !== 'sequence') {
if (mode === 'instant' || FB.reducedMotion()) root.classList.add('is-instant');
paintAll(v);
if (root.classList.contains('is-instant')) { void root.offsetWidth; root.classList.remove('is-instant'); }
done(v);
return;
}
seq.running = true;
var newlyCut = T.map(function (t, k) { return prev.holding[k] && v.present[k] && !v.holding[k]; });
var byReagent = R.some(function (r, k) { return v.failed[k] && !prev.failed[k]; });
if (byReagent) {


paintPremises(prev === null ? v : merge(prev, v), prev);
W.forEach(function (w) {
if ((w.kind === 'rx' && v.failed[w.reagent] && !prev.failed[w.reagent]) || (w.kind === 'rt' && newlyCut[w.term])) pulse(w.id, 120, 360);
if (w.kind === 'xt' && newlyCut[w.term]) pulse(w.id, 360, 120);
});
at(480, function () { paintTerms(v); });
at(640, function () { paintConclusions(v); });
at(760, function () { paintProps(v); seq.running = false; done(v); });
} else {

paintPremises(v);
paintTerms(v);
W.forEach(function (w) { if (w.kind === 'tc' && newlyCut[w.term]) pulse(w.id, 0, 360); });
at(400, function () { paintConclusions(v); });
at(520, function () { paintProps(v); seq.running = false; done(v); });
}
}

function merge(prev, v) {
return { failed: v.failed, contractsOut: v.contractsOut, present: prev.present, holding: prev.holding, concl: prev.concl };
}



var MS = (window.FORMALBIO || {})['minsets:' + M.slug] || null, fallsEl = null, fallsW = 0;
function fallsHolder() {
if (fallsEl || !MS) return fallsEl;

var bench = root.closest('.bench'), anchor = bench && bench.querySelector('.bench-below');
if (!anchor) return null;
fallsEl = document.createElement('p');
fallsEl.className = 'b-falls';
anchor.parentNode.insertBefore(fallsEl, anchor);
return fallsEl;
}
function fallsList(parts) { return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' or ' + parts[parts.length - 1]; }
function fallsText(ci, profile, vspec) {
profile = 'library';
var sets = (MS.frames[vspec + '|' + profile] || {})[String(ci)] || [], same = MS.same || {}, merged = false;
var first = M.state ? M.state(profile, vspec, 0) : null, letter = first ? first.letters.charAt(ci) : 'u';
if (letter === '-') return 'The selected conclusion is not in this record set.';
if (letter === 'n') return 'The selected conclusion has no support before any press, so no press can take it away.';

var ids = sets.map(function (s) {
var out = [];
s.forEach(function (i) {
var id = MS.controls[i];
(same[id] && same[id].length ? (merged = true, same[id]) : [id]).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
});
return out.sort(function (a, b) { return MS.controls.indexOf(a) - MS.controls.indexOf(b); });
});
var keys = ids.map(function (s) { return s.join(','); });
ids = ids.filter(function (s, k) {
if (keys.indexOf(keys[k]) !== k) return false;
return !ids.some(function (o, j) { return j !== k && o.length < s.length && o.every(function (x) { return s.indexOf(x) >= 0; }); });
});
if (!ids.length) return 'No press on this bench, alone or with others, takes all support from the selected conclusion.';
var name = function (id) { return MS.names[MS.controls.indexOf(id)]; };
var items = ids.map(function (s) {
return s.length === 1 ? name(s[0]) + ' alone' : s.slice(0, -1).map(name).join(', ') + ' and ' + name(s[s.length - 1]) + ' together';
});
var text = 'Presses that take all support from the selected conclusion: ' + fallsList(items) + '.';
if (merged) {
var to = (same.prob || []).map(name);
text += ' Failing every line Cellosaurus flags fails ' + to.join(' and ') + ' here, so it is the same press.';
}
return text;
}
function reserveFalls(el) {

var keep = el.textContent, tallest = 0;
el.style.minHeight = '';
Object.keys(MS.frames).forEach(function (f) {
var vp = f.split('|');
if (vp[1] !== 'library') return;
C.forEach(function (c, k) {
el.textContent = fallsText(k, vp[1], vp[0]);
tallest = Math.max(tallest, el.offsetHeight);
});
});
el.textContent = keep;
el.style.minHeight = tallest + 'px';
}
function scheduleFalls(v) {
if (!MS) return;
Promise.resolve().then(function () {
var el = fallsHolder(), bench = FB.benches && FB.benches[M.slug];
if (!el || !bench || !bench.state) return;
var s = bench.state(), w = el.offsetWidth;
if (w && w !== fallsW) { fallsW = w; reserveFalls(el); }
var ci = v.selected === undefined || v.selected === null ? -1 : v.selected;
var text = ci < 0 ? '' : fallsText(ci, s.profile, s.vspec);
if (el.textContent !== text) el.textContent = text;
});
}
if (window.ResizeObserver) {
var lastW = 0;
new ResizeObserver(function () { if (root.offsetWidth !== lastW) { lastW = root.offsetWidth; layout(); } }).observe(root);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
layout();
return {
render: render, busy: function () { return seq.running; }, layout: layout, painted: painted,
boxes: function () { return L; }
};
};


Array.prototype.forEach.call(document.querySelectorAll('a[data-atlas-sel]'), function (a) {
a.setAttribute('href', a.getAttribute('href').replace(/#.*$/, '') + '#sel=' + a.getAttribute('data-atlas-sel'));
});
})();
