(function () {
'use strict';
var FB = window.FB = window.FB || {};
var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
function reduced() { return FB.reducedMotion ? FB.reducedMotion() : false; }

var line = 'seraj';
function setLine(which) {
line = which;
$$('[data-walk-line]').forEach(function (b) { b.setAttribute('aria-pressed', which === 'ptc' ? 'true' : 'false'); });
$$('svg.flow-map').forEach(function (svg) {
svg.setAttribute('data-line', which);
$$('[data-seraj]', svg).forEach(function (t) { t.textContent = t.getAttribute(which === 'ptc' ? 'data-ptc' : 'data-seraj'); });
});
$$('p[data-seraj]').forEach(function (p) { p.innerHTML = p.getAttribute(which === 'ptc' ? 'data-ptc' : 'data-seraj'); });
}
$$('[data-walk-line]').forEach(function (b) {
b.addEventListener('click', function () { setLine(line === 'ptc' ? 'seraj' : 'ptc'); });
});


var mapFig = document.getElementById('flow-map');
if (mapFig && !reduced() && 'IntersectionObserver' in window && !/walk[=-]/.test(location.hash)) {
var rect = mapFig.getBoundingClientRect();
if (rect.top > window.innerHeight) {
var io = new IntersectionObserver(function (es) {
if (!es.some(function (e) { return e.isIntersecting; })) return;
io.disconnect();
var paths = $$('svg.flow-map-h .fm-main, svg.flow-map-h .fm-route-agent, svg.flow-map-h .fm-agent');
paths.forEach(function (p, i) {
if (!p.getTotalLength || !p.animate) return;
var len = p.getTotalLength();
var bb = p.getBBox();
p.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }],
{ duration: Math.max(240, Math.min(900, len)), delay: Math.round(bb.x * 0.6), easing: 'ease-out' });
});
}, { threshold: 0.35 });
io.observe(mapFig);
}
}

var root = document.querySelector('[data-walk-root]');
if (!root) return;
var started = false;
function start() {
if (started) return;
started = true;
var base = FB.base ? FB.base() : '';
var need = [];
if (!(window.FORMALBIO && window.FORMALBIO.flow)) need.push(FB.loadScript(base + 'data/flow.js', 'fb-flow-data'));
if (!window.scrollama) need.push(FB.loadScript(base + 'assets/vendor/scrollama-3.2.0.min.js', 'fb-scrollama'));
if (FB.styleReady && FB.styleReady.flow) need.push(FB.styleReady.flow);
Promise.all(need).then(init, function () { root.classList.add('is-static'); });
}

if (/walk[=-]\d+/.test(location.hash)) start(); else if (FB.whenNear) FB.whenNear(root.closest('section') || root, start); else start();
function init() {
var D = window.FORMALBIO || {};
var A = D.atlas, F = D.flow;
if (!A || !F || !FB.Net || !FB.FlowStage || !window.d3) { root.classList.add('is-static'); return; }
root.classList.add('is-live');
var stageRoot = root.querySelector('.walk-stage');
var stage = FB.FlowStage(stageRoot, A, F);
var steps = $$('.walk-step', root);
var cur = 0, navTarget = null, navTimer = null, playTimer = null;
var nav = $$('[data-walk-nav]', root);
function stepEl(n) { return document.getElementById(n === 0 ? 'flow-map' : 'walk-' + n); }
function goTo(n, o) {
o = o || {};
n = Math.max(0, Math.min(F.steps.length - 1, n));
if (n === cur && !o.force) return;
var animate = !o.jump && Math.abs(n - cur) === 1 && !reduced();
cur = n;
stage.render(F.steps[n], { animate: animate });
nav.forEach(function (b) {
var back = b.getAttribute('data-walk-nav') === 'back';
b.disabled = back ? n <= 0 : n >= F.steps.length - 1;
});
steps.forEach(function (s) { s.classList.toggle('is-current', +s.getAttribute('data-step') === n); });
}
function scrollToStep(n, smooth) {
var el = stepEl(n);
if (!el) return;
navTarget = n;
clearTimeout(navTimer);
navTimer = setTimeout(function () { navTarget = null; }, smooth ? 1400 : 80);
el.scrollIntoView({ behavior: smooth && !reduced() ? 'smooth' : 'auto', block: 'start' });
}
function move(n, how) {
n = Math.max(0, Math.min(F.steps.length - 1, n));
var jump = Math.abs(n - cur) !== 1;
goTo(n, { jump: jump });
scrollToStep(n, how !== 'jump');
}
var scroller = window.scrollama();
scroller.setup({ step: '.walk-text .walk-step', offset: 0.6 }).onStepEnter(function (r) {
var n = +r.element.getAttribute('data-step');
if (navTarget !== null) { if (n === navTarget) navTarget = null; else return; }
goTo(n, { jump: Math.abs(n - cur) !== 1 });
}).onStepExit(function (r) {
var n = +r.element.getAttribute('data-step');
if (n === 1 && r.direction === 'up' && navTarget === null) goTo(0, {});
});
nav.forEach(function (b) {
b.addEventListener('click', function () { stopPlay(); move(cur + (b.getAttribute('data-walk-nav') === 'back' ? -1 : 1)); });
});
FB.FlowStage.onRail = function (n) { stopPlay(); move(n, Math.abs(n - cur) === 1 ? 'step' : 'jump'); };
$$('.flow-map a.fm-st, .flow-list a[href^="#walk-"]').forEach(function (a) {
a.addEventListener('click', function (ev) {
var n = +(a.getAttribute('data-step') || (a.getAttribute('href') || '').replace('#walk-', ''));
if (!n) return;
ev.preventDefault();
stopPlay();
goTo(n, { jump: true });
scrollToStep(n, true);
});
});
root.addEventListener('keydown', function (ev) {
if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
var t = ev.target;
if (!t || !t.closest || !t.closest('.walk-nav, .walk-step')) return;
ev.preventDefault();
stopPlay();
move(cur + (ev.key === 'ArrowUp' ? -1 : 1));
});

var playBtns = $$('[data-walk-play]');
function stopPlay() {
if (!playTimer) return;
clearTimeout(playTimer);
playTimer = null;
playBtns.forEach(function (b) { b.textContent = 'Play the walkthrough'; b.setAttribute('aria-pressed', 'false'); });
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { window.removeEventListener(e, onInput, true); });
}
function onInput(ev) {
if (ev.target && ev.target.closest && ev.target.closest('[data-walk-play]')) return;
stopPlay();
}
function playStep() {
if (cur >= F.steps.length - 1) { stopPlay(); return; }
move(cur + 1);
playTimer = setTimeout(playStep, (FB.ms && FB.ms('--t-play')) || 5000);
}
playBtns.forEach(function (b) {
b.setAttribute('aria-pressed', 'false');
b.addEventListener('click', function () {
if (playTimer) { stopPlay(); return; }
b.textContent = 'Stop';
b.setAttribute('aria-pressed', 'true');
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { window.addEventListener(e, onInput, true); });
if (cur < 1) { move(1, 'jump'); playTimer = setTimeout(playStep, (FB.ms && FB.ms('--t-play')) || 5000); }
else playStep();
});
});

var pressBtn = root.querySelector('[data-walk-press]');
var pressOut = root.querySelector('[data-k="press-result"]');
FB.FlowStage.onPress = function (on, st) {
if (pressBtn) pressBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
if (!pressOut) return;
pressOut.textContent = on ? FB.fill(F.press.result, { before: st.b, after: st.a }) + ' ' + F.press.limit : '';
};
if (pressBtn) pressBtn.addEventListener('click', function () {
if (cur !== 13) goTo(13, { jump: true });
stage.press(pressBtn.getAttribute('aria-pressed') !== 'true');
});
var callPlay = root.querySelector('[data-walk-calls="play"]'), callStop = root.querySelector('[data-walk-calls="stop"]');
FB.FlowStage.onCalls = function (running) {
if (callPlay) callPlay.hidden = running;
if (callStop) callStop.hidden = !running;
};
if (callPlay) callPlay.addEventListener('click', function () { if (cur !== 14) goTo(14, { jump: true }); stage.calls(); });
if (callStop) callStop.addEventListener('click', function () { stage.stopCalls(); });
var rz = null, netBox = stageRoot.querySelector('.wk-net'), railBox = stageRoot.querySelector('.wk-rail');
function stageBox() { return [netBox.clientWidth, netBox.clientHeight, railBox.clientHeight]; }
var lastBox = stageBox();
function onResize() {
clearTimeout(rz);
rz = setTimeout(function () {
var box = stageBox();
if (box.every(function (n, i) { return Math.abs(n - lastBox[i]) <= 1; })) return;
lastBox = box;
stage.resize();
}, 160);
}
if (window.ResizeObserver) {
var resizeObserver = new ResizeObserver(onResize);
resizeObserver.observe(netBox);
resizeObserver.observe(railBox);
} else window.addEventListener('resize', onResize);

var m = /walk[=-](\d+)/.exec(location.hash);
stage.render(F.steps[0], { animate: false });
if (m) {
var n = Math.max(0, Math.min(F.steps.length - 1, +m[1]));
goTo(n, { jump: true, force: true });
scrollToStep(n, false);
}


var camEl = stageRoot.querySelector('.net-cam');
FB.walk = { goTo: function (n) { goTo(n, { jump: true }); }, move: move, current: function () { return cur; },
stage: stage, data: F,
next: function () { stopPlay(); move(cur + 1); }, back: function () { stopPlay(); move(cur - 1); },
step: function () { return cur; }, busy: function () { return stage.busy(); },
signature: function () {
var t = camEl ? (camEl.getAttribute('transform') || '') : '';
return { step: cur, key: stage.view.state().key, painted: stage.paintedSupported(),
camera: t.replace(/-?\d+(\.\d+)?(e-?\d+)?/g, function (x) { return String(Math.round(+x * (Math.abs(+x) < 10 ? 1000 : 1)) / (Math.abs(+x) < 10 ? 1000 : 1)); }) };
} };
}
})();
