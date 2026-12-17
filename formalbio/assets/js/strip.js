(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO || {}, esc = FB.esc;
var fig = document.getElementById('strip-fig');
if (!fig || !DATA.home || !DATA.home.strip) return;
var S = DATA.home.strip, strip = document.getElementById('strip');
var M = FB.CaseModel(DATA.home.strip_case);
var NAMES = ['Sentence', 'Formalized claim', 'Rules', 'Certificate', 'Support'];
var STEP_MS = 3500;
var stages = Array.prototype.slice.call(fig.querySelectorAll('.stage'));
var texts = Array.prototype.slice.call(strip.querySelectorAll('.step-text [data-step]'));
var svg = fig.querySelector('.strip-wires');
var btn = {};
['back', 'next', 'all', 'play', 'stop', 'defeater'].forEach(function (k) { btn[k] = strip.querySelector('[data-strip="' + k + '"]'); });
var state = { focus: 1, all: false, defeater: false, liveLine: '' };
function code(s) { return '<code>' + esc(s) + '</code>'; }
function q(k) { return fig.querySelector('[data-k="' + k + '"]'); }

(function () {
var sent = q('sentence');
if (sent) {
var html = sent.innerHTML;
[['The compound', 's-compound'], ['signal', 's-signal'], ['firefly luciferase reporter that carries a premature stop codon', 's-reporter']].forEach(function (w) {
html = html.replace(w[0], '<mark data-k="' + w[1] + '">' + w[0] + '</mark>');
});
sent.innerHTML = html;
}
chain('chain-meas', S.chains.measurement, S.reporter.card, S.reporter.family, S.reporter.rank, 'is-lic', S.reporter.relation);
chain('chain-int', S.chains.intervention, 'PERT-CHEM-INHIBITOR', S.selectivity.family, S.selectivity.rank, 'is-above', S.selectivity.relation);
})();
 
function chain(id, ranks, card, family, mark, cls, relation) {
var ol = q(id), cap = S.cards[card].caps[family];
ol.innerHTML = ranks.map(function (r) {
var c = [];
if (r.rank === mark) c.push(cls, 'is-mark');
if (r.rank > cap) c.push('is-over');
if (r.rank === cap) c.push('is-ceil');
var words = 'rank ' + r.rank + ': ' + r.relations.map(FB.Words.relationText).join(', ');
return '<li class="' + c.join(' ') + '"' + (r.rank === mark ? ' data-k="' + id + '-mark"' : '') + ' title="' + esc(words) + '">' +
'<span class="sq">' + r.rank + '</span>' + (r.rank === mark ? '<span class="mark-rel">' + esc(FB.Words.relationText(relation)) + '</span>' : '') +
'<span class="sr">' + esc(words) + (r.rank === mark ? ', the rank of ' + esc(FB.Words.relationText(relation)) : '') + (r.rank === cap ? ', the strongest claim the technique supports' : '') + '</span></li>';
}).join('');
}

var LINKS = {
2: [['s-compound', 't-exp'], ['s-signal', 't-entity'], ['s-reporter', 't-exp']],
3: [['t-rel', 'chain-meas']],
4: [['c-reporter', 'cert-groups']],
5: [['cert-named', 'prem-def'], ['cert-groups', 'prem-all']]
};


function pathFor(a, b, dy) {
var f = fig.getBoundingClientRect(), r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
var x1 = r1.right - f.left + 4, y1 = r1.top + r1.height / 2 - f.top, lead = '';
if (a.tagName === 'MARK') {
var rects = a.getClientRects(), last = rects[rects.length - 1];
x1 = a.closest('.stage').getBoundingClientRect().right - f.left + 4;
y1 = last.bottom - f.top - 3;
lead = 'M' + (last.right - f.left + 4).toFixed(1) + ',' + y1.toFixed(1) + ' H' + x1.toFixed(1) + ' ';
}
var x2 = r2.left - f.left - 4, y2 = r2.top - f.top + Math.min(r2.height / 2, 14) + (dy || 0);
if (x2 < x1 + 8) { x2 = r2.left - f.left + 6; y2 = r2.top - f.top - 4; }
var mx = (x1 + x2) / 2;
return (lead || 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' ') + 'C' + mx.toFixed(1) + ',' + y1.toFixed(1) + ' ' + mx.toFixed(1) + ',' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1);
}
function drawWires(animateStage) {
if (!svg || getComputedStyle(svg).display === 'none') { if (svg) svg.innerHTML = ''; return; }
var upto = state.all ? 5 : state.focus, out = [], seen = {};
for (var s = 2; s <= upto; s++) {
(LINKS[s] || []).forEach(function (p) {
var a = q(p[0]), b = q(p[1]);
var n = seen[p[1]] = (seen[p[1]] || 0) + 1;
if (a && b && a.offsetParent && b.offsetParent) out.push('<path data-stage="' + s + '" d="' + pathFor(a, b, (n - 1) * 10) + '"/>');
});
}
svg.innerHTML = out.join('');
if (animateStage && !FB.reducedMotion()) {
Array.prototype.forEach.call(svg.querySelectorAll('path[data-stage="' + animateStage + '"]'), function (p) {
if (!p.animate || !p.getTotalLength) return;
var len = p.getTotalLength();
p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
var a = p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
a.onfinish = function () { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; a.cancel(); };
});
}
}

function termWord(n) { return n === 1 ? '1 term' : n + ' terms'; }
function writeDefeater() {
var W = S.withdraw, lost = state.defeater && W.by_claim.reporter === 'loses_all_support';
q('prem-def').classList.toggle('is-failed', state.defeater);
q('rule-c1').classList.toggle('is-cut', lost);
q('concl-c1').classList.toggle('is-lost', lost);
q('lab-c1').textContent = lost ? 'No support left' : termWord(S.terms.reporter.length) + ', holds';
q('lab-c2').textContent = state.defeater ? (W.by_claim.readthrough === 'unchanged' ? 'Unchanged' : W.by_claim.readthrough.replace(/_/g, ' ')) : termWord(S.terms.readthrough.length) + ', holds';
btn.defeater.setAttribute('aria-pressed', String(state.defeater));
var after = strip.querySelector('.strip-after');
after.hidden = !state.defeater;
strip.querySelector('.strip-live').textContent = state.defeater ? state.liveLine : '';
}
function render(animateStage) {
stages.forEach(function (el, i) {
var k = i + 1;
el.classList.toggle('is-focus', state.all || k === state.focus);
el.classList.toggle('is-ahead', !state.all && k > state.focus);
el.setAttribute('aria-current', String(!state.all && k === state.focus));
});
texts.forEach(function (t) { var k = +t.getAttribute('data-step'); t.hidden = !(state.all || k === state.focus); });
strip.classList.toggle('is-all', state.all);
btn.back.disabled = !state.all && state.focus === 1;
btn.next.disabled = state.all || state.focus === 5;
btn.next.textContent = !state.all && state.focus < 5 ? 'Next: ' + NAMES[state.focus] : 'Next';
btn.all.setAttribute('aria-pressed', String(state.all));
writeDefeater();
drawWires(animateStage);
}
function go(k, animate) {
k = Math.max(1, Math.min(5, k));
var forward = !state.all && k === state.focus + 1;
state.all = false; state.focus = k;
render(animate && forward ? k : 0);
}
function setDefeater(onoff) {
state.defeater = onoff;
state.liveLine = '';
if (!state.all) state.focus = 5;
if (onoff && !FB.reducedMotion()) {

q('prem-def').classList.add('is-failed');
setTimeout(function () { q('rule-c1').classList.add('is-cut'); }, 120);
setTimeout(function () { render(0); }, 280);
} else render(0);
if (onoff) liveCheck();
}

var play = { running: false, paused: false, step: 0, timer: null };
function playButtons() {
btn.play.textContent = play.running && !play.paused ? 'Pause' : 'Play';
btn.play.setAttribute('aria-pressed', String(play.running && !play.paused));
if (!play.running && document.activeElement === btn.stop) btn.play.focus({ preventScroll: true });
btn.stop.hidden = !play.running;
}
function tick() {
if (!play.running || play.paused) return;
var name = S.play[play.step];
if (name === 'defeater') setDefeater(true);
else {
var k = ['sentence', 'typed', 'contract', 'certificate', 'support'].indexOf(name) + 1;
if (play.step === 0 && state.defeater) { state.defeater = false; }
go(k, true);
}
play.step += 1;
play.timer = setTimeout(play.step >= S.play.length ? stopPlay : tick, STEP_MS);
}
function startPlay() {
if (play.running && !play.paused) { play.paused = true; clearTimeout(play.timer); playButtons(); return; }
var resume = play.running;
if (!play.running) { play.running = true; play.step = 0; }
play.paused = false;
playButtons();

if (resume) play.timer = setTimeout(play.step >= S.play.length ? stopPlay : tick, STEP_MS);
else tick();
}
function stopPlay() { clearTimeout(play.timer); play.running = false; play.paused = false; play.step = 0; playButtons(); }
function userPress() { if (play.running) stopPlay(); }

var ownCtl = strip.querySelector('.play-ctl');
function foreign(ev) { return !(ev.target && ownCtl.contains(ev.target)); }
document.addEventListener('pointerdown', function (ev) { if (play.running && foreign(ev)) stopPlay(); }, true);
document.addEventListener('keydown', function (ev) {
if (play.running && foreign(ev) && ['Tab', 'Shift', 'Alt', 'Control', 'Meta'].indexOf(ev.key) < 0) stopPlay();
}, true);

btn.next.addEventListener('click', function () { userPress(); go(state.focus + 1, true); });
btn.back.addEventListener('click', function () { userPress(); if (state.all) { state.all = false; render(0); } else go(state.focus - 1, false); });
btn.all.addEventListener('click', function () { userPress(); state.all = !state.all; if (!state.all) state.focus = 5; render(0); });
btn.play.addEventListener('click', startPlay);
btn.stop.addEventListener('click', stopPlay);
btn.defeater.addEventListener('click', function () { userPress(); setDefeater(!state.defeater); });
fig.addEventListener('keydown', function (ev) {
if (ev.target !== fig) return;
if (ev.key === 'ArrowRight') { ev.preventDefault(); userPress(); go(state.focus + 1, true); }
if (ev.key === 'ArrowLeft') { ev.preventDefault(); userPress(); go(state.focus - 1, false); }
});

function liveCheck() {
if (!state.defeater || !FB.runtime || FB.runtime.state !== 'ready' || !M) return;
var slug = DATA.home.strip_case, base = FB.base();
FB.loadScript(base + 'data/cases/' + slug + '.live.js').then(function () {
var L = DATA['live:' + slug], s = M.parseKey(S.withdraw.state), files = M.recordFiles(s.vspec).map(function (f) { return L.records[f[1]]; });
return FB.runtime.call('case_withdraw', { key: slug + '|' + s.vspec + '|' + s.profile, records: files, tokens: L.tokens, profile: s.profile,
outside_l1: L.outside_l1_profiles.indexOf(s.profile) >= 0, withdraw: M.withdrawArgs(s.mask) });
}).then(function (r) {
if (!r.ok) state.liveLine = 'The browser recompute failed: ' + r.error + '.';
else if (r.digest === S.withdraw.sha256) state.liveLine = 'Recomputed in this browser; the report matches the build (sha256 ' + r.digest.slice(0, 12) + ').';
else state.liveLine = 'Recomputed in this browser; the report differs from the build (sha256 ' + r.digest.slice(0, 12) + ' here, ' + S.withdraw.sha256.slice(0, 12) + ' in the build).';
writeDefeater();
}, function () {});
}
if (FB.runtime) FB.runtime.onState(function (rt) { if (rt.state === 'ready') liveCheck(); });


var phoneQ = window.matchMedia('(max-width: 719px)'), fitKey = '';
function widest(b, labels) {
var keep = b.textContent, w = 0;
b.style.minWidth = '';
labels.forEach(function (t) { b.textContent = t; w = Math.max(w, b.getBoundingClientRect().width); });
b.textContent = keep;
if (w) b.style.minWidth = Math.ceil(w) + 'px';
}
function fit(force) {
var key = fig.offsetWidth + '|' + phoneQ.matches;
if (!fig.offsetWidth || (key === fitKey && !force)) return;
fitKey = key;
widest(btn.next, ['Next'].concat(NAMES.slice(1).map(function (n) { return 'Next: ' + n; })));
widest(btn.play, ['Play', 'Pause']);
strip.style.removeProperty('--stage-h');
if (!phoneQ.matches) return;
strip.classList.add('is-measure');
var h = 0;
stages.forEach(function (el) { h = Math.max(h, el.getBoundingClientRect().height); });
strip.classList.remove('is-measure');
strip.style.setProperty('--stage-h', Math.ceil(h) + 'px');
}
if (window.ResizeObserver) {
var lastW = 0;
new ResizeObserver(function () { if (fig.offsetWidth !== lastW) { lastW = fig.offsetWidth; fit(); drawWires(0); } }).observe(fig);
}
if (phoneQ.addEventListener) phoneQ.addEventListener('change', function () { fit(true); drawWires(0); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(true); drawWires(0); });
render(0);
fit(true);

requestAnimationFrame(function () { requestAnimationFrame(function () { fig.classList.add('is-ready'); }); });
FB.strip = { go: go, setDefeater: setDefeater, play: startPlay, stop: stopPlay, state: function () { return state; } };
})();
