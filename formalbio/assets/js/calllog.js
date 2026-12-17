(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO = window.FORMALBIO || {}, esc = FB.esc;
var STEP_MS = 3500;
var WORDS = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' };
var BOARD_LINES = [
'The board shows the papers, their experiments and the conclusions the records type.',
'The board adds the cell lines of the reagent rows and the experiments each one enters.',
'The board adds the status mark of each conclusion.',
'The board adds the terms and their wires.',
'The board runs the withdrawal: the failed line, the cut wires, the hollow terms and the new class labels.'
];
function each(list, fn) { Array.prototype.forEach.call(list, fn); }
function copyOf(o) { var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
 
each(document.querySelectorAll('[data-tabs]'), function (box) {
var list = box.querySelector('[role="tablist"]');
if (!list) return;
var tabs = list.querySelectorAll('[role="tab"]'), panels = box.querySelectorAll('[role="tabpanel"]');
function pick(k, focus) {
each(tabs, function (t) {
var on = t.getAttribute('data-tab') === k;
t.setAttribute('aria-selected', String(on));
t.tabIndex = on ? 0 : -1;
if (on && focus) t.focus();
});
each(panels, function (p) { p.hidden = p.getAttribute('data-panel') !== k; });
}
list.hidden = false;
box.classList.add('is-tabbed');
list.addEventListener('click', function (ev) { var t = ev.target.closest('[role="tab"]'); if (t) pick(t.getAttribute('data-tab')); });
list.addEventListener('keydown', function (ev) {
if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
var i = Array.prototype.indexOf.call(tabs, document.activeElement);
if (i < 0) return;
ev.preventDefault();
pick(tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].getAttribute('data-tab'), true);
});
pick(tabs[0].getAttribute('data-tab'));
});
function stepName(st) {
return st.tool + (st.times > 1 ? ', ' + (WORDS[st.times] || st.times) + ' calls, one per record' : '');
}
function mount(section, tried) {
var slug = section.getAttribute('data-calllog'), full = section.getAttribute('data-mode') === 'full';
var base = FB.base();
var log = DATA['calls:' + slug];
if (!log) {
if (!tried) FB.loadScript(base + 'data/cases/' + slug + '.calls.js').then(function () { mount(section, true); }, function () {});
return;
}
if (full && log.sequence) { mountFull(section, slug, log); return; }
var M = FB.CaseModel(slug);
if (!M) return;
var steps = log.steps;
var idleKey = M.parseKey(log.idle_state), lastKey = M.parseKey(steps[steps.length - 1].state);
var idle = M.state('library', idleKey.vspec, idleKey.mask), after = M.state('library', lastKey.vspec, lastKey.mask);

var items, bar = document.createElement('div');
bar.className = 'btn-row call-bar';
bar.innerHTML = '<button type="button" class="quiet" data-call="back">Back</button><button type="button" data-call="next">Next call</button>' +
'<span class="play-ctl"><button type="button" data-call="play" aria-pressed="false">Play</button><button type="button" class="quiet" data-call="stop" hidden>Stop</button></span>' +
'<p class="call-pos" aria-live="polite"></p>';
if (full) {
items = section.querySelectorAll('.call[data-step]');
section.querySelector('.cl-board-wrap').insertBefore(bar, section.querySelector('.cl-board-wrap').firstChild);
} else {
var h = ['<ol class="call-list is-compact">'];
steps.forEach(function (st, i) {
var metas = st.calls.map(function (c) {
var short = c.output.split('cases/' + slug + '/')[1] || c.output;
return 'sha256 <code class="sha" title="' + esc(c.digest) + '">' + esc(c.digest.slice(0, 12)) + '</code>, <a href="' + esc(base + c.output) + '"><code>' + esc(short) + '</code></a>';
});
h.push('<li class="call" data-step="' + i + '" data-tool="' + esc(st.tool) + '"><p class="call-head"><span class="call-n">' + st.n + '</span> <code class="tool">' +
esc(st.tool) + '</code>' + (st.times > 1 ? ' <span class="call-times">' + (WORDS[st.times] || st.times) + ' calls, one per record</span>' : '') + '</p>' +
'<p class="call-sum">' + st.summary_html + '</p><p class="call-meta">Equals the build output: ' + metas.join('; ') + '.</p></li>');
});
h.push('</ol>');
var box = document.createElement('div');
box.className = 'calls';
box.innerHTML = h.join('');
box.appendChild(bar);
var more = document.createElement('p');
more.className = 'call-more';
more.innerHTML = 'The <a href="' + esc(base) + 'agents.html#calls">Agents page</a> shows each call with its arguments, the JSON it returns and the command line that writes the same JSON, beside a board that changes with each call.';
box.appendChild(more);
section.appendChild(box);
items = box.querySelectorAll('.call[data-step]');
}
var $ = function (sel) { return bar.querySelector(sel); };

var board = null, boardEl = null, selected = -1, stageNow = 0;
var B = M.board, C = B.conclusions, T = B.terms, R = B.reagents, paperShort = {};
B.papers.forEach(function (p) { paperShort[p.id] = p.short; });
var termsOfConcl = C.map(function (c) { return T.map(function (t, i) { return t.conclusion === c.id ? i : -1; }).filter(function (i) { return i >= 0; }); });
function labelOf(s, ci) {
var L = s.letters.charAt(ci), cl = B.class_labels || {};
if (L === '-') return '';
var ts = termsOfConcl[ci];
var before = ts.filter(function (ti) { return s.before[ti]; }).length, now = ts.filter(function (ti) { return s.holding[ti]; }).length;
if (L === 'n') {
var st = s.frame.status[C[ci].key] || 'unlicensed';
return 'No support: ' + FB.Words.status(st, C[ci].gap || FB.Words.gapOf(st, C[ci].relation, C[ci].why, C[ci].exceeds_ceiling && C[ci].ceiling != null)) + ', so no term';
}
if (!s.mask) return before === 1 ? '1 term' : before + ' terms';
if (L === 'a') return cl.a || 'No support left';
if (L === 'd') return now + ' of ' + before + ' terms left';
if (L === 'c') return 'Support kept, open assumptions changed';
return cl.u || 'Unchanged';
}
function baseView(s) {
var a = M.withdrawArgs(s.mask), failed = {};
var tokens = a.tokens.map(function (t) { return t.toLowerCase(); });
R.forEach(function (r, k) { if (tokens.indexOf(r.token.toLowerCase()) >= 0 || (a.problematic && r.problematic)) failed[k] = true; });
var concl = C.map(function (c, ci) {
var L = s.letters.charAt(ci);
var cls = L === '-' ? 'is-out' : L === 'n' ? 'is-none' : !s.mask ? 'is-idle' : L === 'a' ? 'is-lost' : (L === 'd' || L === 'c') ? 'is-thinned' : 'is-same';
return { cls: cls, label: labelOf(s, ci), status: s.frame.status[c.key] || null, gap: c.gap || FB.Words.gapOf(s.frame.status[c.key], c.relation, c.why, c.exceeds_ceiling && c.ceiling != null), out: L === '-' };
});
var props = (B.propositions || []).map(function (pr) {
return pr.members.some(function (id) { return termsOfConcl[M.conclIndex[id]].some(function (ti) { return s.holding[ti]; }); });
});
return { present: s.present, holding: s.holding, failed: failed, contractsOut: a.contracts, concl: concl, selected: selected,
papersOut: {}, reagentsOut: {}, props: props, paperShort: paperShort };
}
 
function viewFor(stage) {
var v = baseView(stage >= 4 ? after : idle);
if (stage < 3) {
v.present = T.map(function () { return false; });
v.holding = v.present;
v.concl = v.concl.map(function (x) { return { cls: x.out ? 'is-out' : 'is-idle', label: '', status: stage >= 2 ? x.status : null, gap: x.gap, out: x.out }; });
v.props = v.props.map(function () { return true; });
}
if (stage < 1) R.forEach(function (r, k) { v.reagentsOut[k] = true; });
return v;
}
function selfCheck(stage) {
var w = section.querySelector('.b-warn');
if (!w) return true;
if (stage < 3) { w.hidden = true; return true; }
var s = stage >= 4 ? after : idle, p = board.painted();
var ok = p.held === s.sum.after && p.termHeld === s.sum.after && p.lost === (stage >= 4 ? s.sum.lost : 0);
w.hidden = ok;
if (!ok) w.textContent = 'The board shows ' + p.held + ' supported conclusions but the stored report says ' + s.sum.after + '. Do not rely on this picture.';
return ok;
}
function selLine(stage) {
var line = section.querySelector('.cl-sel');
if (!line) return;
if (selected < 0) { line.textContent = ''; return; }
var v = viewFor(stage), c = C[selected], x = v.concl[selected];
var s = stage >= 4 ? after : idle;
var words = stage < 2 ? 'not judged yet' : FB.Words.status(x.status, x.gap) + (stage >= 3 && x.label ? ', ' + x.label.charAt(0).toLowerCase() + x.label.slice(1) : '');
line.innerHTML = '<strong>' + esc(c.text) + '</strong>, ' + esc(paperShort[c.paper]) + ': ' + esc(words) + '. <a href="' + esc(base + 'cases/' + slug + '.html#' + M.hash(s) + '&sel=' + c.key) +
'">Open it on the case bench</a>, where its certificate lists what stays open.';
}
function paint(stage, mode) {
stageNow = stage;
boardEl.classList.toggle('cl-no-reagents', stage < 1);
boardEl.classList.toggle('cl-no-terms', stage < 3);
var v = viewFor(stage);
board.render(v, { mode: mode });
if (stage < 3) {
C.forEach(function (c, k) {
var n = document.getElementById('b-' + M.slug + '-c-' + k);
if (n && !v.concl[k].out) n.setAttribute('aria-label', c.text + ', ' + paperShort[c.paper] + ', ' + (stage >= 2 && v.concl[k].status ? FB.Words.status(v.concl[k].status, v.concl[k].gap) : 'not judged yet'));
});
}
selLine(stage);
}
if (full) {
var holder = section.querySelector('[data-role="calllog-board"]');
boardEl = document.createElement('div');
boardEl.className = 'board';
boardEl.setAttribute('role', 'group');
boardEl.setAttribute('aria-label', 'Support board of the case: ' + B.columns.filter(function (k) { return k !== 'reagent' || B.reagents.length; }).map(function (k) { return (B.column_heads[k] || k).toLowerCase(); }).join(', ') + ', by paper');
holder.innerHTML = '';
holder.appendChild(boardEl);
holder.classList.add('is-live');

var plain = copyOf(B);
plain.reagents = R.map(function (r) { var o = copyOf(r); o.control = null; return o; });
var statusOf = C.map(function (c) { return idle.frame.status[c.key] || null; });
board = FB.Board(boardEl, { slug: M.slug, board: plain }, {
links: DATA.links || {}, terms: idle.frame.terms.concat(after.frame.terms.filter(function (t) { return idle.frame.terms.indexOf(t) < 0; })),
labels: function (ci) { var a = labelOf(idle, ci), b = labelOf(after, ci); return [a, b].filter(function (x, k) { return x && (k === 0 || x !== a); }); },
statuses: function (ci) { return statusOf[ci] ? [statusOf[ci]] : []; },
onSelect: function (ci) { userPress(); if (C[ci] && idle.letters.charAt(ci) !== '-') { selected = ci; paint(stageNow, 'fade'); } },
onPainted: function () { selfCheck(stageNow); }
});
}

var at = -1;
function show(i, how) {
var prev = at + 1;
at = Math.max(-1, Math.min(steps.length - 1, i));
var stage = at + 1, step = how === 'step' && stage === prev + 1;
if (full) {
var mode = 'instant';
if (step && !board.busy()) mode = stage === steps.length ? 'sequence' : 'fade';
paint(stage, mode);
} else if (how !== 'init') {
var bench = FB.benches && FB.benches[slug];
if (bench) {
if (bench.stop) bench.stop();
bench.go(at < 0 ? log.idle_state : steps[at].state, { animate: step });
}
}
each(items, function (li, k) {
li.classList.toggle('is-current', k === at);
li.classList.toggle('is-done', k < at);
if (k === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
});

$('[data-call="back"]').setAttribute('aria-disabled', String(at < 0));
$('[data-call="next"]').setAttribute('aria-disabled', String(at >= steps.length - 1));
var pos = at < 0 ? 'No call made yet.' : 'Call ' + (at + 1) + ' of ' + steps.length + ': ' + stepName(steps[at]) + '.';
$('.call-pos').textContent = pos + (full ? ' ' + BOARD_LINES[stage] : at === steps.length - 1 ? ' The bench above shows the withdrawal.' : '');
}

var play = { running: false, paused: false, timer: null };
function playButtons() {
var pb = $('[data-call="play"]'), sb = $('[data-call="stop"]');
pb.textContent = play.running && !play.paused ? 'Pause' : 'Play';
pb.setAttribute('aria-pressed', String(play.running && !play.paused));
if (!play.running && document.activeElement === sb) pb.focus({ preventScroll: true });
sb.hidden = !play.running;
section.classList.toggle('is-playing', play.running && !play.paused);
}
function tick() {
if (!play.running || play.paused) return;
if (at >= steps.length - 1) { stopPlay(); return; }
show(at + 1, 'step');
play.timer = setTimeout(at >= steps.length - 1 ? stopPlay : tick, STEP_MS);
}
function startPlay() {
if (play.running && !play.paused) { play.paused = true; clearTimeout(play.timer); playButtons(); return; }
var resume = play.running;
if (!play.running) {
play.running = true;
if (at >= steps.length - 1) show(-1, 'jump');
}
play.paused = false;
playButtons();

if (resume) play.timer = setTimeout(tick, STEP_MS);
else tick();
}
function stopPlay() {
clearTimeout(play.timer);
play.running = false; play.paused = false;
playButtons();
}
function userPress() { if (play.running) stopPlay(); }

var ownCtl = bar.querySelector('.play-ctl');
function foreign(ev) { return !(ev.target && ownCtl.contains(ev.target)); }
document.addEventListener('pointerdown', function (ev) { if (play.running && foreign(ev)) stopPlay(); }, true);
document.addEventListener('keydown', function (ev) {
if (play.running && foreign(ev) && ['Tab', 'Shift', 'Alt', 'Control', 'Meta'].indexOf(ev.key) < 0) stopPlay();
}, true);
bar.addEventListener('click', function (ev) {
var b = ev.target.closest('[data-call]');
if (!b) return;
var act = b.getAttribute('data-call');
if (act === 'play') { startPlay(); return; }
if (act === 'stop') { stopPlay(); return; }
userPress();
if (b.getAttribute('aria-disabled') === 'true') return;
show(at + (act === 'next' ? 1 : -1), 'step');
});
show(-1, 'init');

var liveBox = full ? section.querySelector('.cl-live') : null;
if (!liveBox || !FB.runtime || !DATA.meta) return;
liveBox.hidden = false;
var liveBtn = liveBox.querySelector('[data-act="live"]'), liveStatus = liveBox.querySelector('.live-status');
var meta = DATA.meta, started = false, ran = false;
function liveLine(i, text) {
var p = items[i] && items[i].querySelector('.call-live');
if (p) { p.hidden = false; p.textContent = text; }
}
function runAll() {
if (ran) return;
ran = true;
var L = DATA['live:' + slug], t0 = Date.now(), key = 'calllog:' + slug, skipped = [], rerun = [], bad = [];
var jobs = [];
steps.forEach(function (st, i) {
st.calls.forEach(function (c) {
if (!c.live) { skipped.push(i); return; }
jobs.push({ step: i, call: c });
});
});
var byStep = {};
jobs.reduce(function (p, job) {
return p.then(function () {
var c = job.call, args;
if (c.live.method === 'judge') args = { record: L.records[c.live.record], profile: 'library' };
else if (c.live.method === 'graph') args = { key: key, records: c.live.records.map(function (f) { return L.records[f]; }), tokens: L.tokens, profile: 'library' };
else args = { key: key, problematic: !!c.live.problematic };
return FB.runtime.call(c.live.method, args).then(function (r) {
var ok = !!(r && r.ok && r.digest === c.digest);
(byStep[job.step] = byStep[job.step] || []).push(ok);
if (ok) rerun.push(job.step); else bad.push(c.id + (r && r.digest ? ' (sha256 ' + r.digest.slice(0, 12) + ' here)' : r && r.error ? ' (' + r.error + ')' : ''));
});
});
}, Promise.resolve()).then(function () {
Object.keys(byStep).forEach(function (i) {
var oks = byStep[i], n = oks.length, good = oks.filter(Boolean).length;
liveLine(+i, good === n ? 'Rerun in this browser: ' + (n === 1 ? 'the result has' : 'all ' + (WORDS[n] || n) + ' results have') + ' the sha256 the build computed.'
: 'Rerun in this browser: ' + plural(n - good, 'result differs', 'results differ') + ' from the build.');
});
skipped.forEach(function (i) {
liveLine(i, 'Not rerun in this browser: the call reads the gzipped Cellosaurus excerpt, which this page does not send to the runtime.');
});
var first = rerun.length ? Math.min.apply(null, rerun) + 1 : 0, last = rerun.length ? Math.max.apply(null, rerun) + 1 : 0;
var info = FB.runtime.info || {};
liveStatus.textContent = bad.length
? 'Computed in this browser. These results differ from the build: ' + bad.join('; ') + '.'
: 'Calls ' + first + ' to ' + last + ' rerun in this browser by formalbio ' + (info.version || meta.version) + ' in ' + (Date.now() - t0) + ' ms, after checking ' +
info.files_verified + ' data files against the package manifest. Every result has the sha256 the build computed.';
});
}


var LABEL = 'Run these calls in this browser';
liveBtn.addEventListener('click', function () {
if (FB.runtime.state === 'failed') { liveBtn.setAttribute('aria-disabled', 'true'); liveBtn.textContent = LABEL; FB.runtime.retry(); return; }
if (started) return;
started = true;
userPress();
liveBtn.setAttribute('aria-disabled', 'true');
liveStatus.textContent = 'Loading Python from cdn.jsdelivr.net (Pyodide ' + meta.pyodide.version + ').';
FB.loadScript(base + 'data/cases/' + slug + '.live.js').then(function () {
if (!document.getElementById('wheel-data')) FB.loadScript(base + 'wheels/formalbio_wheel.js', 'wheel-data').catch(function () {});
FB.runtime.onState(function (rt) {
if (rt.state === 'ready') {
if (document.activeElement === liveBtn) liveStatus.focus({ preventScroll: true });
liveBtn.hidden = true; runAll();
} else if (rt.state === 'loading') {
liveBtn.setAttribute('aria-disabled', 'true'); liveBtn.textContent = LABEL;
liveStatus.textContent = 'Loading Python from cdn.jsdelivr.net (Pyodide ' + meta.pyodide.version + '). Installing the formalbio package build and checking its sha256.';
} else if (rt.state === 'failed') {
liveStatus.textContent = FB.runtime.describe();
liveBtn.removeAttribute('aria-disabled'); liveBtn.textContent = 'Try again';
}
});
FB.runtime.start();
}, function () {
started = false;
liveBtn.removeAttribute('aria-disabled'); liveBtn.textContent = 'Try again';
liveStatus.textContent = 'The data for these calls did not load. Try again, or reload the page.';
});
});
}

function mountFull(section, slug, log) {
var steps = log.sequence, base = FB.base();
var byId = {};
log.steps.forEach(function (st) { st.calls.forEach(function (c) { byId[c.id] = c; }); });
var stageEl = document.querySelector('[data-calllog-stage="' + slug + '"]');
if (!stageEl) return;
var items = section.querySelectorAll('.call-list .call[data-step]');
var stops = stageEl.querySelectorAll('.ag-rail li[data-step]');
var bar = stageEl.querySelector('.call-bar');
var mapEl = document.querySelector('.ag-map');
var resultEl = stageEl.querySelector('.j-band [data-k="result"]'), limitEl = stageEl.querySelector('.j-band [data-k="limit"]');
var selEl = stageEl.querySelector('.cl-sel');
if (!bar) return;
stageEl.hidden = false;
var $ = function (sel) { return bar.querySelector(sel); };

var A = DATA.atlas, Net = FB.Net, view = null, svg = null, nodes = null;
if (A && Net && window.d3 && log.atlas) {
svg = stageEl.querySelector('svg[data-role="calllog-atlas"]');
view = Net.mount(svg, { data: A, layout: 'atlas' });
var ix = Net.index(A), isl = A.islands.filter(function (s) { return s.id === log.atlas.island; })[0];



nodes = { base: ['i:' + isl.id], rim: [], tokens: [], terms: [], wires: [], termWires: [], byPaper: {}, cites: {}, judged: {} };
var exps = {}, cons = {}, seen = {};
function once(list, id) { if (!seen[id]) { seen[id] = true; list.push(id); } }
isl.papers.forEach(function (pi) {
var p = A.papers[pi];
nodes.base.push('p:' + p.id);
nodes.byPaper[p.id] = []; nodes.cites[p.id] = []; nodes.judged[p.id] = [];
ix.expsOfPaper[pi].forEach(function (xi) {
var x = A.experiments[xi];
exps[xi] = true;
nodes.base.push('x:' + x.id);
x.k.forEach(function (ki) { once(nodes.rim, 'k:' + A.contracts[ki].id); nodes.cites[p.id].push('x:' + x.id + '>k:' + A.contracts[ki].id); });
});
ix.consOfPaper[pi].forEach(function (ci) {
var c = A.conclusions[ci];
cons[ci] = true;
nodes.base.push('n:' + c.id);
nodes.byPaper[p.id].push('n:' + c.id);
nodes.judged[p.id].push('r:' + A.relations[c.r].id);
});
});
nodes.frame = nodes.base.concat(nodes.rim);
A.tokens.forEach(function (tk) {
var mine = tk.exps.filter(function (xi) { return exps[xi]; });
if (!mine.length) return;
nodes.tokens.push('t:' + tk.id);
mine.forEach(function (xi) { nodes.wires.push('t:' + tk.id + '>x:' + A.experiments[xi].id); });
});
A.terms.forEach(function (tm) {
if (cons[tm.n] && (tm.pm & 4)) { nodes.terms.push('m:' + tm.id); nodes.termWires.push('m:' + tm.id); }
});
A.propositions.forEach(function (q) { if (q.n.some(function (n) { return cons[n]; })) nodes.terms.push('q:' + q.id); });


view.camera('fit', { ms: 0 });
view.on('select', function (e) {
if (!selEl) return;
if (!e.id) { selEl.hidden = true; selEl.textContent = ''; return; }
selEl.innerHTML = '<span class="tr-sel-k">Selected</span> ' + esc(Net.describe(A, e.id, view.state().key)) + '.';
selEl.hidden = false;
});
Array.prototype.forEach.call(stageEl.querySelectorAll('[data-zoom]'), function (b) {
b.addEventListener('click', function () {
var z = b.getAttribute('data-zoom');
if (z === 'in') view.zoomBy(1.6); else if (z === 'out') view.zoomBy(1 / 1.6); else { camAt = 'fit'; view.fit(); }
});
});
} else {
var canvas = stageEl.querySelector('.j-canvas');
if (canvas) canvas.hidden = true;
}
function markdown(text) { return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>'); }
 
var camAt = 'fit';
function paintNet(stage, how) {
if (!view) return;
var target = stage === 0 ? 'fit' : 'island';
if (target !== camAt) {
camAt = target;
view.camera(target === 'fit' ? 'fit' : { island: log.atlas.island }, how === 'step' ? undefined : { ms: 0 });
}
svg.classList.toggle('cl-notokens', stage < 1);
svg.classList.toggle('cl-noterms', stage < 6);
steps.forEach(function (st, k) {
if (st.tool !== 'judge_record') return;
(nodes.byPaper[st.paper] || []).forEach(function (id) { var n = view.element(id); if (n) n.classList.toggle('cl-unjudged', stage <= k); });
});
var want = stage >= steps.length ? log.atlas.after : log.atlas.idle;

var lit = nodes.base.concat(stage === 0 ? nodes.rim : [], stage >= 1 ? nodes.tokens : [], stage >= 6 ? nodes.terms : []);
if (view.state().key !== want) {
view.highlight(lit);
if (how === 'step' && stage === steps.length) view.transition(want); else view.setState(want);
} else view.highlight(lit);
if (how === 'step' && !FB.reducedMotion()) {
var cur = steps[stage - 1];
if (stage === 1) view.pulse(nodes.wires, { delay: 120 });
if (cur && cur.tool === 'judge_record') view.pulse(nodes.cites[cur.paper] || [], { delay: 120 });
if (stage === 6) view.pulse(nodes.termWires, { delay: 120 });
}
}
function band(stage) {
if (!resultEl) return;
if (stage === 0) {
resultEl.textContent = 'No call made yet. The network shows the four records of the case; each call adds what its result gives.';
limitEl.textContent = 'The question was written for this page and no agent wrote this answer.';
return;
}
var st = steps[stage - 1], c = byId[st.call];
resultEl.innerHTML = '<code>' + esc(st.tool) + '</code>: ' + markdown(st.summary).replace(/^<code>(record_[^<]+)<\/code>: /, '<code>$1</code>, ');
limitEl.textContent = 'The question was written for this page and no agent wrote this answer; the result equals the build output, sha256 ' + c.digest.slice(0, 12) + '.';
}
var at = -1;
function show(i, how) {
var prev = at;
at = Math.max(-1, Math.min(steps.length - 1, i));
var stage = at + 1, step = how === 'step' && at === prev + 1;
paintNet(stage, step ? 'step' : 'jump');
band(stage);
each(items, function (li, k) {
li.classList.toggle('is-current', k === at);
li.classList.toggle('is-done', k < at);
if (k === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
});
each(stops, function (li, k) {
li.classList.toggle('is-current', k === at);
li.classList.toggle('is-done', k < at);
});
if (mapEl) {
var tool = at >= 0 ? steps[at].tool : null;
each(mapEl.querySelectorAll('[data-tool]'), function (n) { n.classList.toggle('is-current', n.getAttribute('data-tool') === tool); });
}
$('[data-call="back"]').setAttribute('aria-disabled', String(at < 0));
$('[data-call="next"]').setAttribute('aria-disabled', String(at >= steps.length - 1));
$('.call-pos').textContent = at < 0 ? 'No call made yet.' : 'Call ' + (at + 1) + ' of ' + steps.length + ': ' + steps[at].tool + ', station ' + steps[at].station + '.';
}

var play = { running: false, paused: false, timer: null };
function playButtons() {
var pb = $('[data-call="play"]'), sb = $('[data-call="stop"]');
pb.textContent = play.running && !play.paused ? 'Pause' : 'Play';
pb.setAttribute('aria-pressed', String(play.running && !play.paused));
if (!play.running && document.activeElement === sb) pb.focus({ preventScroll: true });
sb.hidden = !play.running;
}
function tick() {
if (!play.running || play.paused) return;
if (at >= steps.length - 1) { stopPlay(); return; }
show(at + 1, 'step');
play.timer = setTimeout(at >= steps.length - 1 ? stopPlay : tick, STEP_MS);
}
function startPlay() {
if (play.running && !play.paused) { play.paused = true; clearTimeout(play.timer); playButtons(); return; }
var resume = play.running;
if (!play.running) { play.running = true; if (at >= steps.length - 1) show(-1, 'jump'); }
play.paused = false;
playButtons();
if (resume) play.timer = setTimeout(tick, STEP_MS); else tick();
}
function stopPlay() { clearTimeout(play.timer); play.running = false; play.paused = false; playButtons(); }
var ownCtl = bar.querySelector('.play-ctl');
function foreign(ev) { return !(ev.target && ownCtl.contains(ev.target)); }
document.addEventListener('pointerdown', function (ev) { if (play.running && foreign(ev)) stopPlay(); }, true);
document.addEventListener('keydown', function (ev) {
if (play.running && foreign(ev) && ['Tab', 'Shift', 'Alt', 'Control', 'Meta'].indexOf(ev.key) < 0) stopPlay();
}, true);
bar.addEventListener('click', function (ev) {
var b = ev.target.closest('[data-call]');
if (!b) return;
var act = b.getAttribute('data-call');
if (act === 'play') { startPlay(); return; }
if (act === 'stop') { stopPlay(); return; }
if (play.running) stopPlay();
if (b.getAttribute('aria-disabled') === 'true') return;
show(at + (act === 'next' ? 1 : -1), 'step');
});
show(-1, 'init');
FB.callLog = { show: function (i) { show(i, 'jump'); }, at: function () { return at; }, view: view };

var liveBox = document.querySelector('[data-calllog-live="' + slug + '"]');
if (!liveBox || !FB.runtime || !DATA.meta) return;
liveBox.hidden = false;
var liveBtn = liveBox.querySelector('[data-act="live"]'), liveStatus = liveBox.querySelector('.live-status');
var meta = DATA.meta, started = false, ran = false;
function liveLine(i, text) {
var p = items[i] && items[i].querySelector('.call-live');
if (p) { p.hidden = false; p.textContent = text; }
}
function runAll() {
if (ran) return;
ran = true;
var L = DATA['live:' + slug], t0 = Date.now(), key = 'calllog:' + slug, skipped = [], good = [], bad = [];
steps.reduce(function (p, st, i) {
var c = byId[st.call];
if (!c.live) { skipped.push(i); return p; }
return p.then(function () {
var args;
if (c.live.method === 'judge') args = { record: L.records[c.live.record], profile: 'library' };
else if (c.live.method === 'graph') args = { key: key, records: c.live.records.map(function (f) { return L.records[f]; }), tokens: L.tokens, profile: 'library' };
else args = { key: key, problematic: !!c.live.problematic };
return FB.runtime.call(c.live.method, args).then(function (r) {
var ok = !!(r && r.ok && r.digest === c.digest);
if (ok) good.push(i); else bad.push(c.id + (r && r.digest ? ' (sha256 ' + r.digest.slice(0, 12) + ' here)' : r && r.error ? ' (' + r.error + ')' : ''));
liveLine(i, ok ? 'Rerun in this browser: the result has the sha256 the build computed.' : 'Rerun in this browser: the result differs from the build.');
});
});
}, Promise.resolve()).then(function () {
skipped.forEach(function (i) { liveLine(i, 'Not rerun in this browser: the call reads the gzipped Cellosaurus excerpt, which this page does not send to the runtime.'); });
var info = FB.runtime.info || {};
liveStatus.textContent = bad.length
? 'Computed in this browser. These results differ from the build: ' + bad.join('; ') + '.'
: 'Calls ' + (Math.min.apply(null, good) + 1) + ' to ' + (Math.max.apply(null, good) + 1) + ' rerun in this browser by formalbio ' + (info.version || meta.version) + ' in ' + (Date.now() - t0) +
' ms, after checking ' + info.files_verified + ' data files against the package manifest. Every result has the sha256 the build computed.';
});
}
var LABEL = 'Run these calls in this browser';
liveBtn.addEventListener('click', function () {
if (FB.runtime.state === 'failed') { liveBtn.setAttribute('aria-disabled', 'true'); liveBtn.textContent = LABEL; FB.runtime.retry(); return; }
if (started) return;
started = true;
if (play.running) stopPlay();
liveBtn.setAttribute('aria-disabled', 'true');
liveStatus.textContent = 'Loading Python from cdn.jsdelivr.net (Pyodide ' + meta.pyodide.version + ').';
FB.loadScript(base + 'data/cases/' + slug + '.live.js').then(function () {
if (!document.getElementById('wheel-data')) FB.loadScript(base + 'wheels/formalbio_wheel.js', 'wheel-data').catch(function () {});
FB.runtime.onState(function (rt) {
if (rt.state === 'ready') {
if (document.activeElement === liveBtn) liveStatus.focus({ preventScroll: true });
liveBtn.hidden = true; runAll();
} else if (rt.state === 'loading') {
liveBtn.setAttribute('aria-disabled', 'true'); liveBtn.textContent = LABEL;
liveStatus.textContent = 'Loading Python from cdn.jsdelivr.net (Pyodide ' + meta.pyodide.version + '). Installing the formalbio package build and checking its sha256.';
} else if (rt.state === 'failed') {
liveStatus.textContent = FB.runtime.describe();
liveBtn.removeAttribute('aria-disabled'); liveBtn.textContent = 'Try again';
}
});
FB.runtime.start();
}, function () {
started = false;
liveBtn.removeAttribute('aria-disabled'); liveBtn.textContent = 'Try again';
liveStatus.textContent = 'The data for these calls did not load. Try again, or reload the page.';
});
});
}
each(document.querySelectorAll('[data-calllog]'), function (s) { mount(s, false); });
})();
