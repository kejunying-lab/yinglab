(function () {
'use strict';
var D = window.FORMALBIO && window.FORMALBIO.wp;
var FB = window.FB = window.FB || {};
if (!D || !FB.WPSupport) return;
var S = FB.WPSupport;
var PROF = 'library';
var $ = function (id) { return document.getElementById(id); };
var mqReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;


var mqPhone = window.matchMedia ? window.matchMedia('(max-width: 719px)') : null;
function phoneForm() { return !!(mqPhone && mqPhone.matches); }
var G = D.G[PROF];
var named = {};
D.named.forEach(function (n) { named[n.id] = n; });
var state = { failed: [], hp: false, ots: false };
var res = null, views = [], ready = false;

function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }


var CUT_OPEN = /^(?:a|an|the|of|in|on|at|to|for|with|by|from|into|onto|upon|before|after|during|without|within|across|against|under|over|through|and|or|nor|but|than|that|between|as|via|per|compared|whether|which|its|their|is|are|not)$/i;
var CUT_REG = /^(?:Increase|Decrease|No change|Change) in /;
function cutToks(s) { return s.split(' ').filter(Boolean); }
function cutBack(ws) {
var depth = 0, open = -1;
ws.forEach(function (w, i) { for (var j = 0; j < w.length; j++) { if (w[j] === '(') { if (!depth) open = i; depth++; } else if (w[j] === ')' && depth) depth--; } });
ws = depth > 0 ? ws.slice(0, open) : ws.slice();
while (ws.length > 1 && CUT_OPEN.test(ws[ws.length - 1].replace(/[,;:…]+$/, ''))) ws.pop();
return ws;
}
function cutPrefix(ws, n) {
var out = [], len = 0;
for (var i = 0; i < ws.length; i++) { var l = len + (out.length ? 1 : 0) + ws[i].length; if (l > n) break; out.push(ws[i]); len = l; }
return out;
}
function cutClose(ws) { var t = ws.join(' ').replace(/[\s,;:]+$/, ''); return /…$/.test(t) ? t : t + '…'; }
 
function cutRegimeAt(s) {
var cands = [], i = s.lastIndexOf(' with ');
while (i > 0) { cands.push(i); i = s.lastIndexOf(' with ', i - 1); }
for (var c = 0; c < cands.length; c++) if (cutToks(s.slice(cands[c] + 6)).length >= 2) return cands[c];
return cands.length ? cands[0] : -1;
}
 
function cutTidy(s) { return /…$/.test(s) ? cutClose(cutBack(cutToks(s))) : s; }
function cut(s, n) {
s = String(s).replace(/\s+/g, ' ').trim();
if (s.length <= n) return cutTidy(s);
var at = CUT_REG.test(s) ? cutRegimeAt(s) : -1;
if (at > 0 && s.slice(0, at).replace(/…$/, '').indexOf('…') < 0) {
var room = n + Math.max(12, Math.round(n * 0.3));
if (s.length <= room) return cutTidy(s);
var head = s.slice(0, at).replace(/…$/, ''), rw = cutToks(s.slice(at + 6));
for (var keep = rw.length; keep >= 1; keep--) {
var tail = rw.slice(rw.length - keep);
while (tail.length > 1 && CUT_OPEN.test(tail[0])) tail.shift();
var T = tail.join(' ');

if (/…$/.test(T)) continue;
if ((tail.length >= 2 || keep === rw.length) && !/^\(/.test(T) && T.length <= 24 && head.length + 3 + T.length <= room) return head + ' … ' + T;
}
if (head.length + 1 <= room) return head + '…';
}
var ws = cutBack(cutPrefix(cutToks(s), n - 1));

for (var e = 0; e < ws.length - 1; e++) if (/…/.test(ws[e])) { ws = ws.slice(0, e + 1); break; }
return cutClose(ws);
}
function plainCond(n) { return n.split('/').pop().replace(/_/g, ' '); }
 
function elName(e) {
var el = D.el[e];
if (el.k === 'k') return FB.Words.title(el.n, el.ds || el.n);
if (el.k === 'c' || el.k === 'd') return plainCond(el.n) + ' (' + FB.Words.kind(el.k === 'c' ? 'condition' : 'defeater') + ' of ' + FB.Words.title(D.el[el.card].n, D.el[el.card].ds || D.el[el.card].n) + ')';
return el.n;
}


function cardShort(e) {
var el = D.el[e], ds = FB.Words.title(el.n, el.ds || el.n);
var s = ds.split(/,| (?:used|with|in|into|for|or|and|across) /)[0];
return s.split(' ').length >= 1 && s.length >= 4 ? s : ds;
}
function elKind(e) {
var el = D.el[e];
return FB.Words.kind({ t: 'cell_line', k: el.ck === 's' ? 'statistics' : 'technique', c: 'condition', d: 'defeater', prob: 'flag' }[el.k]);
}
function words(c) { return D.claims[c].w; }
function listNames(names, n) {
n = n || 3;
if (names.length > n) names = names.slice(0, n - 1).concat([(names.length - n + 1) + ' more']);
return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names.join('');
}
function nv(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function recordsOf(ps) { return ps.length > 1 ? 'both records' : ps[0] ? 'the 2017 record' : 'the 2014 record'; }

function whatif() { return state.hp && state.ots ? 'both' : state.hp ? 'hairpin' : state.ots ? 'otssp' : null; }
function replayEls() { var w = whatif(); return w ? named[w].els : []; }
function eff() {
var m = {};
state.failed.forEach(function (e) { m[e] = 1; });
replayEls().forEach(function (e) { m[e] = 1; });
return Object.keys(m).map(Number).sort(function (a, b) { return a - b; });
}
function terms() { var w = whatif(); return w ? named[w].terms[PROF] : null; }
function evaluate() { return S.evaluate(D, PROF, eff(), terms()); }
function isReplayEl(e) { return replayEls().indexOf(e) >= 0; }
function toggle(e, origin) {
var i = state.failed.indexOf(e), restore = i >= 0;
if (restore) state.failed.splice(i, 1);
else if (isReplayEl(e)) return;
else { state.failed.push(e); state.failed.sort(function (a, b) { return a - b; }); }
changed({ origin: origin, sources: [e], restore: restore, kind: 'press' });
}
function replay(id, origin) {
if (id === 'hairpin') state.hp = !state.hp; else state.ots = !state.ots;
var on = id === 'hairpin' ? state.hp : state.ots;

if (on) state.failed = state.failed.filter(function (e) { return !isReplayEl(e); });
changed({ origin: origin, sources: named[id].els.slice(), replay: id, restore: !on, kind: 'replay' });
}
function reset(origin) {
state.failed = []; state.hp = false; state.ots = false;
changed({ origin: origin, sources: [], restore: true, kind: 'reset' });
}

function tallyOf(r, p) {
var idx = [];
for (var c = 0; c < D.claims.length; c++) if (p === undefined || D.claims[c].p === p) idx.push(c);
return S.tally(D, r, idx);
}
var HP_CARDS = 'the rules for the three techniques that formalize the 2014 hairpins (stable shRNA knockdown, convergence of independent reagents and inducible transgene expression)';
function resultLine(r) {
var t = tallyOf(r), t0 = tallyOf(r, 0), t1 = tallyOf(r, 1), w = whatif(), own = state.failed.slice(), ph = phoneForm();
if (!w && !own.length) {
if (ph) return 'A derivation is one technique\'s rules on one experiment for one conclusion. Nothing withdrawn: ' + t.before + ' of ' + t.total
+ " conclusions have one, and the other " + (t.total - t.before) + " state relations their techniques cannot show, which says nothing about their evidence.";
return "A derivation is one technique's rules applied to one experiment for one conclusion, and a conclusion holds while any of its derivations holds. "
+ 'Nothing withdrawn. ' + t.before + ' of the ' + t.total + " conclusions have a derivation, " + t0.before + ' of '
+ t0.total + ' in the 2014 paper and ' + t1.before + ' of ' + t1.total + ' in the 2017 paper; the other ' + (t.total - t.before)
+ ' state relations that none of the techniques they cite can show, which says nothing about their evidence.';
}
var lead = '', what = [];
if (!ph) {
if (w === 'hairpin') lead = 'The 2017 paper finds that MELK knockout leaves growth unchanged and notes that RNAi is prone to off-target effects. ';
else if (w === 'otssp') lead = 'The 2017 paper attributes the effects of OTS167, the compound the 2014 paper calls OTSSP167, to another target. ';
else if (w === 'both') lead = 'The 2017 paper finds that MELK knockout leaves growth unchanged and attributes the effects of OTS167 (OTSSP167 in 2014) to another target. ';
}
if (ph && w === 'both') what.push("the rules for the hairpins and the OTSSP167 derivations withdrawn");
else {
if (w === 'hairpin' || w === 'both') what.push((ph ? 'the rules for the three techniques that formalize the 2014 hairpins' : HP_CARDS) + ' withdrawn');
if (w === 'otssp' || w === 'both') what.push(ph ? "the inhibitor's derivations on the OTSSP167 experiments removed" : "the inhibitor's derivations on the three OTSSP167 experiments removed");
}
if (own.length) {
var names = listNames(own.map(elName), 3);

if (ph && (names.length > 46 || w)) names = own.length === 1 ? (w ? 'one more element' : names) : nv(own.length, 'element', 'elements');
what.push(names + ' withdrawn' + (w ? ' as well' : ''));
}
var head = lead + 'With ' + what.join(' and ');
var changedN = t.a + t.d + t.c;
if (!changedN) {
var off = own.filter(function (e) { return G[e] < 0; });
return head + ', no conclusion changes' + (off.length === own.length && !w ? ', because ' + (off.length === 1 ? elName(off[0]) + ' enters' : 'they enter') + ' no derivation under the current rules.' : '.');
}
var parts = [];
if (t.a) parts.push(nv(t.a, 'loses all support', 'lose all support'));
if (t.d) parts.push(t.d + ' ' + (t.d === 1 ? 'loses a derivation and keeps another' : 'lose a derivation and keep another'));
if (t.c) parts.push(t.c + ' ' + (t.c === 1 ? 'keeps support with changed assumptions' : 'keep support with changed assumptions'));

var shared = eff().some(function (e) { var el = D.el[e]; var p = el.k === 'c' || el.k === 'd' ? D.el[el.card].p : el.p; return p && p.length > 1; });
var ch0 = t0.a + t0.d + t0.c, ch1 = t1.a + t1.d + t1.c;
if (shared && ch0 && !ch1) parts.push('no 2017 conclusion changes');
else if (shared && ch1 && !ch0) parts.push('no 2014 conclusion changes');
var list = parts.length > 2 ? parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1] : parts.join(' and ');
var move = t.before === t.after ? 'conclusions with support stay at ' + t.after : 'conclusions with support go from ' + t.before + ' to ' + t.after;
return head + ', ' + move + ': ' + list + '.' + (!ph && pooled(r) ? ' An experiment run on a panel of lines falls when any one of its lines is withdrawn.' : '');
}
 
function pooled(r) {
var lines = state.failed.filter(function (e) { return D.el[e].k === 't'; });
if (!lines.length) return false;
for (var c = 0; c < D.claims.length; c++) {
if (r.cls[c] !== 'a' && r.cls[c] !== 'd') continue;
if (D.claims[c].x.some(function (x) { var X = D.x[x]; return X.tok.length > 1 && lines.some(function (e) { return X.tok.indexOf(e) >= 0; }); })) return true;
}
return false;
}
var CLSW = { a: 'no support left', d: 'lost a derivation', c: 'keeps support, assumptions changed', u: 'has a derivation', n: 'no derivation' };
function writeLines() {
$('wp-result').textContent = resultLine(res);
var w = whatif(), t = tallyOf(res), st = $('wp-state-t'), ph = phoneForm();
var full = !w && !state.failed.length ? 'Nothing withdrawn. ' + t.before + ' conclusions have a derivation.'
: (w ? { hairpin: 'Hairpin argument replayed. ', otssp: 'OTSSP167 argument replayed. ', both: 'Both arguments replayed. ' }[w] : '')
+ t.after + ' of ' + t.before + ' conclusions keep support.';
var short = !w && !state.failed.length ? 'Nothing withdrawn. ' + t.before + ' have a derivation.'
: (w ? { hairpin: 'Hairpin replayed. ', otssp: 'OTSSP167 replayed. ', both: 'Both replayed. ' }[w] : '') + t.after + ' of ' + t.before + ' keep support.';
st.textContent = ph ? short : full;
st.setAttribute('title', full);
$('wp-state-on').innerHTML = state.failed.map(function (e) {
return '<button type="button" data-el="' + e + '" aria-label="Restore ' + esc(elName(e)) + '">' + esc(cut(elName(e), 28)) + ' ×</button>';
}).join('');


var lost = [], thin = [];
res.cls.forEach(function (c, i) { if (c === 'a') lost.push(words(i)); else if (c === 'd') thin.push(words(i)); });
var ll = $('wp-lost-list');
if (ll) {
ll.innerHTML = !lost.length && !thin.length ? '<p>No conclusion has lost support in the current state.</p>'
: '<h3>Conclusions with no support left</h3>' + (lost.length ? '<ul>' + lost.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>None.</p>')
+ '<h3>Conclusions that lost a derivation</h3>' + (thin.length ? '<ul>' + thin.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>None.</p>');
}

Array.prototype.forEach.call(document.querySelectorAll('#wp-table tr[data-c]'), function (tr) {
var cell = tr.querySelector('.wp-now');
if (cell) cell.textContent = CLSW[res.cls[+tr.getAttribute('data-c')]];
});
}

function syncControls() {
var w = { hairpin: state.hp, otssp: state.ots };
Array.prototype.forEach.call(document.querySelectorAll('[data-replay]'), function (b) { b.setAttribute('aria-pressed', String(!!w[b.getAttribute('data-replay')])); });
var e2 = eff();
Array.prototype.forEach.call(document.querySelectorAll('#wp-menu [data-el]'), function (b) { b.setAttribute('aria-pressed', String(e2.indexOf(+b.getAttribute('data-el')) >= 0)); });
}
function elButton(e) {
var on = eff().indexOf(e) >= 0, onRoute = G[e] >= 0;
return '<button type="button" class="' + (onRoute ? '' : 'off-route') + '" data-el="' + e + '" aria-pressed="' + on + '"'
+ ' title="' + esc(D.el[e].n + (onRoute ? '' : ", on no derivation under the current rules")) + '">' + esc(elName(e)) + '</button>';
}
function menuHtml() {
var cited = {};
D.x.forEach(function (x) { x.k.concat(x.sk).forEach(function (k) { cited[k] = 1; }); });
var toks = [], on = [], off = [];
D.el.forEach(function (e, i) {
if (e.k === 't') toks.push(i);
else if (e.k === 'k' && cited[i]) (G[i] >= 0 ? on : off).push(i);
});
var by = function (a, b) { return elName(a).localeCompare(elName(b)); };

var groups = [[[0], 'Only the 2014 record', 'a'], [[0, 1], 'Both records', 's'], [[1], 'Only the 2017 record', 'b']];
var papersOf = function (e) { return (D.el[e].p || []).join(','); };
var close = '<div class="wp-menu-head"><button type="button" class="menu-close quiet" data-act="menu-close">Close</button></div>';
return close + groups.map(function (g) {
var key = g[0].join(','), t = toks.filter(function (e) { return papersOf(e) === key; }).sort(by), k = on.filter(function (e) { return papersOf(e) === key; }).sort(by);
if (!t.length && !k.length) return '';
return '<div class="wp-mg wp-mg-' + g[2] + '"><h3>' + (g[2] === 's' ? '' : '<i class="k-' + g[2] + '"></i>') + g[1] + '</h3>'
+ (t.length ? '<p class="wp-els">' + t.map(elButton).join('') + '</p>' : '') + (k.length ? '<p class="wp-els">' + k.map(elButton).join('') + '</p>' : '') + '</div>';
}).join('') + (off.length ? '<div class="wp-mg"><h3>Techniques on no derivation</h3><p class="wp-els">' + off.sort(by).map(elButton).join('') + '</p></div>' : '')
+ '<div class="wp-menu-end" aria-hidden="true"></div>';
}


function wideMenu() { return window.innerWidth >= 900; }
function sizeMenu() {
var m = $('wp-menu'), stg = $('wp-stage'), bar = $('wp-bar'), rb = stg && stg.querySelector('.wp-result-box');
if (!m || m.hidden || !wideMenu() || !rb || !bar) { if (m) m.style.removeProperty('--wp-menu-h'); return; }
var h = bar.getBoundingClientRect().top - rb.getBoundingClientRect().bottom - 16;
m.style.setProperty('--wp-menu-h', Math.max(160, Math.round(h)) + 'px');
}
function toggleMenu(force) {
var m = $('wp-menu'), open = force === undefined ? m.hidden : force;
if (open === !m.hidden) return;
m.hidden = !open;
var b = document.querySelector('[data-act=menu]');
if (b) b.setAttribute('aria-expanded', String(open));
if (open) {
m.innerHTML = menuHtml();
sizeMenu();
var f = m.querySelector('[data-el]'); if (f) f.focus();
}
var hero = views.filter(function (v) { return v.id === 'hero'; })[0];
if (hero && hero.menuChanged) hero.menuChanged();
}
function toggleKey(force) {
var body = $('wp-key-body'), open = force === undefined ? body.hidden : force;
body.hidden = !open;
var b = document.querySelector('.wp-key-open');
if (b) b.setAttribute('aria-expanded', String(open));
}

var ORDER = ['hero', 'xray', 'proj', 'ent', 'reach'];
function register(v) {
v.visible = false;
v.dirty = true;
views.push(v);
views.sort(function (a, b) { return ORDER.indexOf(a.id) - ORDER.indexOf(b.id); });
if (ready) startView(v);
}
function startView(v) {
if (v.init) v.init(res);
if (v.el && 'IntersectionObserver' in window) {
new IntersectionObserver(function (ents) {
ents.forEach(function (en) {
v.visible = en.isIntersecting;
if (v.visible) flushView(v);
if (v.visible && v.dirty && v.render) { v.dirty = false; v.render(); }
if (v.onVisible) v.onVisible(v.visible);
});
}, { rootMargin: '120px 0px' }).observe(v.el);
} else v.visible = true;
}
function changed(info) {
var prev = res;
res = evaluate();
writeLines();
syncControls();
writeHash();
var lead = null;
views.forEach(function (v) { if (!lead && v.id === info.origin && v.visible) lead = v; });
if (!lead) views.forEach(function (v) { if (!lead && v.visible && v.animates) lead = v; });
views.forEach(function (v) {
var o = { origin: info.origin, sources: info.sources || [], restore: !!info.restore, kind: info.kind, replay: info.replay || null,
animate: v === lead && !(mqReduced && mqReduced.matches), prev: prev };


if (v.visible || v === lead) { v.pending = null; v.update(res, o); }
else { o.animate = false; v.pending = o; v.dirty = true; }
});
schedulePending();
updateStateLine();
}
var pendTimer = null;
function flushView(v) { if (v.pending) { var o = v.pending; v.pending = null; v.update(res, o); } }
function schedulePending() {
clearTimeout(pendTimer);
pendTimer = setTimeout(function () {
var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 0); };
if (views.some(function (v) { return v.busy && v.busy(); })) { schedulePending(); return; }
views.forEach(function (v) { if (v.pending) idle(function () { flushView(v); }); });
}, 2000);
}

var heroOut = false;
function updateStateLine() { $('wp-state').hidden = !heroOut; }

var hashTimer = null;
function writeHash() { clearTimeout(hashTimer); hashTimer = setTimeout(writeHashNow, 250); }
function writeHashNow() {
var parts = [], w = whatif();
if (state.failed.length) parts.push('on=' + state.failed.map(function (e) { return encodeURIComponent(S.elementId(D, e)); }).join(','));
if (w) parts.push('w=' + w);
try { history.replaceState(null, '', parts.length ? '#' + parts.join('&') : location.pathname + location.search); } catch (e) {   }
}
function readHash() {
var h = (location.hash || '').replace(/^#/, '');
if (!h) return false;
var any = false;
h.split('&').forEach(function (kv) {
var i = kv.indexOf('='); if (i < 0) return;
var k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
if (k === 'on') v.split(',').forEach(function (id) { var e = S.find(D, id); if (e >= 0 && state.failed.indexOf(e) < 0) { state.failed.push(e); any = true; } });
if (k === 'w') { if (v === 'both' || v === 'hairpin') state.hp = true; if (v === 'both' || v === 'otssp') state.ots = true; any = true; }
});
state.failed.sort(function (a, b) { return a - b; });
return any;
}

function bind() {
document.addEventListener('click', function (ev) {
var b = ev.target.closest('button');

if (!$('wp-menu').hidden && !ev.target.closest('#wp-menu') && !(b && b.getAttribute('data-act') === 'menu')) toggleMenu(false);
if (!$('wp-key-body').hidden && !ev.target.closest('#wp-key')) toggleKey(false);
if (!b) return;
if (b.classList.contains('wp-key-open')) { toggleKey(); return; }
if (b.hasAttribute('data-replay')) { replay(b.getAttribute('data-replay'), 'hero'); return; }
var a = b.getAttribute('data-act');
if (a === 'reset') { reset(b.closest('.wp-state') ? 'state' : 'hero'); return; }
if (a === 'menu') { toggleMenu(); return; }
if (a === 'menu-close') { toggleMenu(false); var mb = document.querySelector('[data-act=menu]'); if (mb) mb.focus(); return; }
if (b.closest('#wp-menu') && b.hasAttribute('data-el')) {

toggle(+b.getAttribute('data-el'), 'hero');
if (!wideMenu()) { toggleMenu(false); var mt = document.querySelector('[data-act=menu]'); if (mt) mt.focus(); }
return;
}
if (b.closest('#wp-state') && b.hasAttribute('data-el')) { toggle(+b.getAttribute('data-el'), 'state'); return; }
if (b.hasAttribute('data-pulse')) {
var hero = views.filter(function (v) { return v.id === 'hero'; })[0];
var hostEl = $('wp-canvas-host');


if (hostEl) {
var hr = hostEl.getBoundingClientRect(), vis = Math.max(0, Math.min(hr.bottom, window.innerHeight) - Math.max(hr.top, 0));
if (vis < hr.height / 2) hostEl.scrollIntoView({ behavior: mqReduced && mqReduced.matches ? 'auto' : 'smooth', block: 'center' });
}
if (hero && hero.pulse) {
var nshow = hero.pulse(b.getAttribute('data-pulse'));
var say = $('wp-pulse-say');
if (say) say.textContent = (b.textContent || '').trim() + ' ringed in the network above' + (typeof nshow === 'number' ? ', ' + nv(nshow, 'node', 'nodes') : '') + '.';
}
}
});

$('wp-menu').addEventListener('focusout', function (ev) {
var t = ev.relatedTarget;
if (t && !t.closest('#wp-menu') && !(t.closest && t.closest('[data-act=menu]'))) toggleMenu(false);
});
window.addEventListener('resize', function () { sizeMenu(); writeLines(); });
document.addEventListener('keydown', function (ev) {
if (ev.key !== 'Escape') return;
if (!$('wp-menu').hidden) { toggleMenu(false); var b = document.querySelector('[data-act=menu]'); if (b) b.focus(); }
if (!$('wp-key-body').hidden) { toggleKey(false); var k = document.querySelector('.wp-key-open'); if (k) k.focus(); }
});
if ('IntersectionObserver' in window) {
new IntersectionObserver(function (ents) { ents.forEach(function (en) { heroOut = !en.isIntersecting && en.boundingClientRect.top < 0; updateStateLine(); }); },
{ threshold: 0 }).observe($('wp-stage'));
}
}


function markNav(o) {
var pinned = null, cur = -1;
var pa = document.createElement('div'), pb = document.createElement('div'), active = pa;
[pa, pb].forEach(function (p, j) {
p.className = 'sr-only wp-mark-focus'; p.setAttribute('role', 'button'); p.tabIndex = j === 0 ? 0 : -1;
p.setAttribute('aria-roledescription', o.role || 'mark');
p.setAttribute('aria-label', o.summary); p.textContent = o.summary;
o.host.appendChild(p);
});
function centre(m) { var r = m.el.getBoundingClientRect(), h = o.host.getBoundingClientRect(); return [r.left + r.width / 2 - h.left, r.top + r.height / 2 - h.top]; }
function pin(m) { pinned = m; var c = centre(m); o.show(m, c[0], c[1]); }
function unpin() { pinned = null; o.hide(); }
function nearest(ev) {
var best = null, bd = 22;
o.marks().forEach(function (m) { var r = m.el.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - ev.clientX, r.top + r.height / 2 - ev.clientY); if (d < bd) { bd = d; best = m; } });
return best;
}
o.svg.addEventListener('click', function (ev) {
var m = nearest(ev);
if (!m || (pinned && pinned.key === m.key)) { unpin(); return; }
pin(m);
});
document.addEventListener('click', function (ev) { if (pinned && !o.host.contains(ev.target)) unpin(); });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && pinned && !o.host.contains(document.activeElement)) unpin(); });
function focusAt(i) {
var list = o.order();
if (!list.length) return;
cur = Math.max(0, Math.min(list.length - 1, i));
var m = list[cur], next = active === pa ? pb : pa, name = o.label(m);
next.setAttribute('aria-label', name); next.textContent = name;
next.tabIndex = 0; active.tabIndex = -1; active = next; next.focus({ preventScroll: true });
pin(m); if (o.kb) o.kb(m);
}
[pa, pb].forEach(function (p) {
p.addEventListener('keydown', function (ev) {
var k = ev.key, list = o.order(), j = null;
if (/^Arrow/.test(k)) j = o.step ? o.step(list, cur < 0 ? 0 : cur, k) : cur + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1);
else if (k === 'Home') j = 0;
else if (k === 'End') j = list.length - 1;
else if (k === 'Enter' && pinned && o.activate) { o.activate(pinned); ev.preventDefault(); return; }
else if (k === 'Escape') { unpin(); if (o.kb) o.kb(null); ev.preventDefault(); return; }
else return;
ev.preventDefault();
focusAt(cur < 0 ? 0 : j);
});
p.addEventListener('focus', function () { o.host.classList.add('kbf'); if (cur < 0) focusAt(0); });
p.addEventListener('blur', function () {
setTimeout(function () { if (document.activeElement !== pa && document.activeElement !== pb) { o.host.classList.remove('kbf'); if (o.kb) o.kb(null); } }, 0);
});
});
return {
pinned: function () { return pinned; },
refresh: function () { if (!pinned) return; var k = pinned.key, m = o.marks().filter(function (x) { return x.key === k; })[0]; if (m) pin(m); else unpin(); },
clear: function () { unpin(); cur = -1; }
};
}
function start() {
var t = $('wp-table');
if (t) t.open = false;
var fromHash = readHash();
res = evaluate();
writeLines();
syncControls();
bind();
ready = true;
views.forEach(startView);
if (fromHash) views.forEach(function (v) { v.update(res, { origin: 'hash', sources: [], kind: 'hash', animate: false, prev: null }); });
}
FB.WP = {
D: D, S: S, PROF: PROF, esc: esc, cut: cut, elName: elName, cardShort: cardShort, elKind: elKind, words: words, listNames: listNames, nv: nv,
recordsOf: recordsOf, register: register, toggle: toggle, replay: replay, reset: reset,
markNav: markNav,
select: function (qi) { var hero = views.filter(function (v) { return v.id === 'hero'; })[0]; if (hero && hero.selectClaim) hero.selectClaim(qi); },
res: function () { return res; }, eff: eff, whatif: whatif, terms: terms, isReplayEl: isReplayEl,
reduced: function () { return !!(mqReduced && mqReduced.matches); },
state: function () { return { failed: state.failed.map(function (e) { return S.elementId(D, e); }), w: whatif() }; },
views: function () { return views; },

painted: function () { var o = {}; views.forEach(function (v) { flushView(v); if (v.painted) o[v.id] = v.painted(); }); return o; },
pending: function () { return views.filter(function (v) { return !!v.pending; }).map(function (v) { return v.id; }); },
expected: function () { return evaluate().cls.join(''); },
busy: function () { return views.some(function (v) { return v.busy && v.busy(); }); },
resultText: function () { return $('wp-result').textContent; }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
