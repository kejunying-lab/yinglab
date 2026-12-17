(function () {
'use strict';
var FB = window.FB, J = (window.FORMALBIO || {}).jobs, UI = FB.atlasUI;
var root = document.querySelector('[data-atlas-root]');
var first = document.querySelector('.first');
if (!J || !UI || !root || !first) return;
var view = UI.view, store = UI.store, A = UI.data;
var jobs = {};
J.jobs.forEach(function (j) { jobs[j.id] = j; });
var railEl = root.querySelector('.rail');
var tagsEl = root.querySelector('.net-tags'), band = root.querySelector('.result-band');
var playBtn = root.querySelector('[data-act="play"]'), stepBtn = root.querySelector('[data-act="step"]');
var stepCtl = root.querySelector('.step-ctl'), followBtn = root.querySelector('[data-act="follow"]');
var jobLinks = first.querySelectorAll('[data-job]');
var cur = { job: J.jobs[0].id, beat: -1, playing: false, stepping: false, timer: null, token: 0, camKey: null };
function reduced() { return FB.reducedMotion ? FB.reducedMotion() : false; }

function railStations(job) { return job && cur.beat >= 0 ? job.beats.map(function (b) { return b.station; }) : J.rail; }
var railFor = null;
function drawRail(job) {
var names = railStations(job);
var active = cur.beat >= 0 && job;
var key = names.join('|') + (active ? '|seek' : '|links');
if (railFor === key) return;
railFor = key;
var tools = job && job.id === 'agent';
railEl.classList.toggle('is-tools', !!tools);
railEl.innerHTML = names.map(function (s, index) {
var calls = '';
var content = '<span class="st-dot"></span><span class="st-name">' + FB.esc(s) + '</span>';
var bi = active ? index : -1;
var sid = ({ resolve_tokens: 'ground', judge_record: 'judge', build_graph: 'graph', Identifiers: 'ground', Rules: 'contract', Map: 'graph' })[s] || s.toLowerCase();
var gloss = (J.station_glosses || {})[sid] || s;
var control = active && bi >= 0 ? '<button type="button" data-seek="' + bi + '" title="' + FB.esc(gloss) +
'" aria-label="Beat ' + (bi + 1) + ', ' + FB.esc(s) + '">' + content + '</button>' :
'<a href="how.html#station-' + sid + '" title="' + FB.esc(gloss) + '">' + content +
'<span class="visually-hidden">' + FB.esc(gloss) + '</span></a>';
return '<li data-station="' + FB.esc(s) + '">' + control + calls + '<span class="st-dwell" aria-hidden="true"></span></li>';
}).join('');
phoneRail();
}


var phoneMq = window.matchMedia ? window.matchMedia('(max-width: 719px)') : null;
function phoneRail() {
var phone = !!(phoneMq && phoneMq.matches);
if (phone) railEl.setAttribute('aria-hidden', 'true'); else railEl.removeAttribute('aria-hidden');
Array.prototype.forEach.call(railEl.querySelectorAll('a, button'), function (c) {
if (phone) c.setAttribute('tabindex', '-1'); else c.removeAttribute('tabindex');
});
}
if (phoneMq) { if (phoneMq.addEventListener) phoneMq.addEventListener('change', phoneRail); else if (phoneMq.addListener) phoneMq.addListener(phoneRail); }
 
function paintRail(job, bi) {
drawRail(job);
var names = railStations(job), passed = {}, current = bi >= 0 ? job.beats[bi].station : null;
for (var i = 0; i < bi; i++) passed[job.beats[i].station] = 1;
var judged = 0;
if (job && job.id === 'agent') for (var k = 0; k <= bi; k++) if (job.beats[k].station === 'judge_record') judged++;
Array.prototype.forEach.call(railEl.children, function (li, i) {
var s = names[i];
li.classList.toggle('is-current', bi >= 0 && i === bi);
li.classList.toggle('is-passed', bi >= 0 && i < bi);
if (bi >= 0 && i === bi) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
Array.prototype.forEach.call(li.querySelectorAll('.st-calls i'), function (t, ti) { t.classList.toggle('on', ti < judged); });
});
root.setAttribute('data-station', current || '');
}
railEl.addEventListener('click', function (ev) {
var b = ev.target.closest('[data-seek]');
if (!b) return;
stopPlay(); setStepping(true);
render(cur.job, +b.getAttribute('data-seek'), { instant: true }); paintStep();
});
function lightPhase(upto) { 
Array.prototype.forEach.call(railEl.children, function (li, i) { li.classList.toggle('is-passed', i <= upto); });
}

var tagSet = [], rankFamily = null;
function clearTags() { tagSet = []; rankFamily = null; tagsEl.innerHTML = ''; uncoverLabels(); }
function setTags(list) {
tagSet = []; Array.prototype.forEach.call(tagsEl.querySelectorAll('.tag'), function (e) { e.remove(); });
(list || []).forEach(function (t) {
var e = document.createElement(t.kind === 'report' ? 'pre' : 'span');
e.className = 'tag tag-' + t.kind;
if (t.html) e.innerHTML = t.html; else e.textContent = t.text;
tagsEl.appendChild(e);
tagSet.push({ t: t, e: e });
});
placeTags();
}


function narrow() { return tagsEl.clientWidth < 720; }
 
function phone() { return narrowMq ? narrowMq.matches : window.innerWidth < 720; }


function sheetMode() { return phone() || tagsEl.clientWidth < 600 || tagsEl.clientHeight < 420; }
 
function keyStrip() {
var o = tagsEl.getBoundingClientRect(), top = o.bottom;
root.querySelectorAll('.net-key, .net-byline').forEach(function (e) {
if (!e.getClientRects().length || getComputedStyle(e).display === 'none') return;
var r = e.getBoundingClientRect();
if (r.bottom > o.top && r.top < o.bottom) top = Math.min(top, r.top);
});
return top < o.bottom ? Math.round(o.bottom - top + 4) : 0;
}
 
function moreBelow(e) {
function upd() { e.classList.toggle('is-more-below', e.scrollHeight - e.scrollTop - e.clientHeight > 2); }
if (!e._more) { e._more = 1; e.addEventListener('scroll', upd, { passive: true }); }
upd();
}
 
function halves(text) {
var mid = text.length / 2, best = -1;
for (var i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
return best > 0 ? [text.slice(0, best), text.slice(best + 1)] : null;
}
function placeTags() {
if (!tagSet.length) return;
var W = tagsEl.clientWidth, H = tagsEl.clientHeight, boxes = [], soft = [], leaders = [], marks = [], dimLabels = [];
var origin = tagsEl.getBoundingClientRect(), onPhone = phone();
function rectOf(el) {
if (!el || !el.getClientRects().length || getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') return null;
var r = el.getBoundingClientRect();
if (!r.width || r.right <= origin.left || r.left >= origin.right || r.bottom <= origin.top || r.top >= origin.bottom) return null;
return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
}
uncoverLabels();
var hasLit = root.querySelector('svg.net').classList.contains('has-lit');
root.querySelectorAll('.pl.show,.il,.rl.lit,.tok.show .tl,.net-search,.net-zoom,.net-key,.net-byline,.job-ranks text').forEach(function (el) {
var r = rectOf(el);
if (!r) return;
r.el = el;

if (hasLit && el.matches('.pl:not(.lit)')) dimLabels.push(r); else boxes.push(r);
});

Array.prototype.forEach.call(root.querySelectorAll('.job-o .ceil, .job-o .stated'), function (path) {
var m = path.getScreenCTM && path.getScreenCTM(), len = path.getTotalLength ? path.getTotalLength() : 0;
if (!m || !len) return;
var scale = Math.hypot(m.a, m.b) || 1, step = 6 / scale;
for (var d = 0; d <= len; d += step) {
var q = path.getPointAtLength(d), x = m.a * q.x + m.c * q.y + m.e - origin.left, y = m.b * q.x + m.d * q.y + m.f - origin.top;
if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
boxes.push({ x: x - 3, y: y - 3, w: 6, h: 6 });
}
});

Array.prototype.forEach.call(root.querySelectorAll('svg.net .net-core .nodes .nd'), function (n) {
var r = rectOf(n);
if (!r) return;
r.id = n.getAttribute('data-id');
(n.classList.contains('lit') ? boxes : soft).push(r);

var c = rectOf(n.querySelector('.hex')) || r;
marks.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, id: r.id });
});

tagSet.forEach(function (it) { if (it.wrapped) { it.e.textContent = it.t.text; it.wrapped = false; } it.e.classList.remove('is-two'); });
var old = tagsEl.querySelector('.tag-leaders'); if (old) old.remove();
var keys = tagsEl.querySelector('.tag-keys'); if (keys) keys.remove();
var marksSvg = tagsEl.querySelector('.tag-marks'); if (marksSvg) marksSvg.remove();
var docked = sheetMode(), foot = H - keyStrip();


var keyed = onPhone ? tagSet.filter(isRimTag) : [];
if (keyed.length < 2) keyed = [];

var order = tagSet.filter(function (it) { return it.t.kind === 'report' && docked; })
.concat(tagSet.filter(function (it) { return !(it.t.kind === 'report' && docked) && keyed.indexOf(it) < 0; }));
if (keyed.length) placeKeys(keyed);
function hits(c, w, h, b, gap) { return c[0] < b.x + b.w + gap && b.x < c[0] + w + gap && c[1] < b.y + b.h + gap && b.y < c[1] + h + gap; }
function segHitsRect(x1, y1, x2, y2, b) {

var x0 = b.x - 2, xa = b.x + b.w + 2, y0 = b.y - 2, ya = b.y + b.h + 2, t0 = 0, t1 = 1, dx = x2 - x1, dy = y2 - y1;
var ps = [-dx, dx, -dy, dy], qs = [x1 - x0, xa - x1, y1 - y0, ya - y1];
for (var i = 0; i < 4; i++) {
if (ps[i] === 0) { if (qs[i] < 0) return false; continue; }
var r = qs[i] / ps[i];
if (ps[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
}
return true;
}
function segsCross(a, b) {
function s(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
var p1 = [a[0], a[1]], p2 = [a[2], a[3]], q1 = [b[0], b[1]], q2 = [b[2], b[3]];
return s(p1, p2, q1) * s(p1, p2, q2) < 0 && s(q1, q2, p1) * s(q1, q2, p2) < 0;
}
order.forEach(function placeOne(it) {
var t = it.t, e = it.e, p = t.at ? view.nodeScreenXY(t.at) : t.point ? view.frameXY(t.point[0], t.point[1]) : null;
if (t.at && !p) { e.hidden = true; return; }
e.hidden = false;
var sheet = t.kind === 'report' && docked;
e.classList.toggle('is-sheet', sheet);
e.style.maxHeight = '';
e.style.maxWidth = sheet ? 'none' : (t.kind === 'report' ? Math.min(300, W * .40) : Math.min(352, W - 24)) + 'px';
if (W < 720 && t.kind !== 'rank' && t.kind !== 'report' && t.kind !== 'flag' && (onPhone || t.kind !== 'call')) e.style.whiteSpace = 'normal';
if (sheet) {



var line = 18, room = Math.floor(foot * 0.42), pad = 9;
e.style.maxHeight = (Math.max(3, Math.floor((Math.min(room, e.scrollHeight) - pad) / line)) * line + pad) + 'px';
e.style.transform = 'translate(0px,' + Math.round(foot - e.offsetHeight) + 'px)';
boxes.push({ x: 0, y: foot - e.offsetHeight, w: W, h: e.offsetHeight });
coverLabels(e);
moreBelow(e);
return;
}
if (t.kind === 'flag' && p) { placeFlag(it, p); return; }

var w = e.offsetWidth, h = e.offsetHeight, gap = t.kind === 'rank' ? 12 : t.kind === 'acc' || t.kind === 'count' ? 4 : 8;

var off = 12 + gap + 2;

var candidates = !p ? [[8, 40]] : [];
if (p) [0, 8, 16, 28, 44, 64].forEach(function (more) {
candidates.push([p.x + off + more, p.y - h / 2], [p.x - w - off - more, p.y - h / 2],
[p.x - w / 2, p.y - h - off - more], [p.x - w / 2, p.y + off + more]);
});
if (t.kind === 'report') {

var below = boxes.filter(function (bx) { return bx.x < 8 + w && bx.y < H / 3; })
.reduce(function (m, bx) { return Math.max(m, bx.y + bx.h + 8); }, 72);

var floor = H - Math.max(8, keyStrip() + 4);
e.style.maxHeight = Math.max(72, floor - below) + 'px';
h = e.offsetHeight;
candidates = [[8, below], [8, floor - h]];
moreBelow(e);
}
if (t.kind === 'call' && cur.job === 'agent' && cur.beat === jobs.agent.beats.length - 1) {
e.style.maxWidth = Math.min(300, W * .40) + 'px'; e.style.whiteSpace = 'normal';
w = e.offsetWidth; h = e.offsetHeight; candidates = [[8, 8]];
}
var stays = t.kind === 'acc' || t.kind === 'count';
var occupied = boxes.slice();
if (p && t.kind !== 'report') occupied.push({ x: p.x - 12, y: p.y - 12, w: 24, h: 24 });
var withSoft = occupied.concat(soft, dimLabels);
var hard = occupied.concat(dimLabels);


function leaderOf(c) {
if (!p || t.kind === 'report' || t.kind === 'call') return null;
var nx = Math.max(c[0], Math.min(p.x, c[0] + w)), ny = Math.max(c[1], Math.min(p.y, c[1] + h));
var dist = Math.hypot(nx - p.x, ny - p.y);
return dist > off + 6 ? [p.x + (nx - p.x) * 7 / dist, p.y + (ny - p.y) * 7 / dist, nx, ny] : null;
}
function leaderOk(c) {
var l = leaderOf(c);
if (!l) return true;
var own = t.at || '';
if (marks.some(function (m) {
if (m.id === own || Math.hypot(m.x - p.x, m.y - p.y) < 12) return false;
var dx = l[2] - l[0], dy = l[3] - l[1], len2 = dx * dx + dy * dy || 1;
var u = Math.max(0, Math.min(1, ((m.x - l[0]) * dx + (m.y - l[1]) * dy) / len2));
return Math.hypot(l[0] + u * dx - m.x, l[1] + u * dy - m.y) < 10;
})) return false;
if (boxes.concat(dimLabels).some(function (b) { return !b.id && segHitsRect(l[0], l[1], l[2], l[3], b); })) return false;
return !leaders.some(function (o) { return segsCross(l, o); });
}

var kin = t.at ? marks.filter(function (m) { return m.id !== t.at && m.id.split(':')[0] === t.at.split(':')[0]; }) : [];
function rectDist(c, x, y) { return Math.hypot(Math.max(c[0] - x, 0, x - c[0] - w), Math.max(c[1] - y, 0, y - c[1] - h)); }
function ownNearest(c) {
if (!stays || !p || leaderOf(c)) return true;
var own = rectDist(c, p.x, p.y);
return !kin.some(function (m) { return rectDist(c, m.x, m.y) < own + 2; });
}
function fits(c, list) {
return c[0] >= 4 && c[1] >= 4 && c[0] + w <= W - 4 && c[1] + h <= H - 4 &&
!list.some(function (b) { return hits(c, w, h, b, gap); }) && ownNearest(c) && leaderOk(c);
}



function nearestFree(list, reach) {
var c0 = candidates[0], found = null, bd = reach * reach;
var x0 = Math.max(4, c0[0] - reach), x1 = Math.min(W - 4 - w, c0[0] + reach);
var y0 = Math.max(4, c0[1] - reach), y1 = Math.min(H - 4 - h, c0[1] + reach);
for (var y = y0; y <= y1; y += 6)
for (var x = x0; x <= x1; x += 6) {
var d = (x - c0[0]) * (x - c0[0]) + (y - c0[1]) * (y - c0[1]);
if (d < bd && fits([x, y], list)) { bd = d; found = [x, y]; }
}
return found;
}
var attached = candidates.filter(function (c) { return !leaderOf(c); });
var reach = onPhone ? 120 : 220;
var pos = (stays ? attached.filter(function (c) { return fits(c, withSoft); })[0] ||
attached.filter(function (c) { return fits(c, hard); })[0] : null) ||
candidates.filter(function (c) { return fits(c, withSoft); })[0] ||
(p && t.kind !== 'report' && t.kind !== 'call' ? nearestFree(withSoft, reach) : null) ||
candidates.filter(function (c) { return fits(c, hard); })[0] ||
(p && t.kind !== 'report' && t.kind !== 'call' ? nearestFree(hard, reach) : null);
if (!pos) {

var best = null, bd = Infinity, c0 = candidates[0];
for (var y = 4; y + h <= H - 4; y += 8)
for (var x = 4; x + w <= W - 4; x += 8) {
var d = (x - c0[0]) * (x - c0[0]) + (y - c0[1]) * (y - c0[1]);
if (d < bd && fits([x, y], occupied)) { bd = d; best = [x, y]; }
}
pos = best;
}
pos = pos || [Math.max(4, Math.min(candidates[0][0], W - w - 4)), Math.max(4, Math.min(candidates[0][1], H - h - 4))];


var parts = t.kind === 'rank' ? (W < 720 && t.text.indexOf(', ') > 0 ? [t.text.slice(0, t.text.indexOf(', ') + 1), t.text.slice(t.text.indexOf(', ') + 2)] : null) :
t.kind === 'cert' ? halves(t.text) : null;
if (parts && !it.wrapped && !fits(pos, withSoft)) {
it.wrapped = true;
it.oneLineClear = fits(pos, hard);
e.textContent = '';
e.appendChild(document.createTextNode(parts[0]));
e.appendChild(document.createElement('br'));
e.appendChild(document.createTextNode(parts[1]));
placeOne(it);
return;
}


if (it.wrapped === true && !fits(pos, withSoft) && t.kind !== 'rank' && (it.oneLineClear || !fits(pos, hard))) {
it.wrapped = 'one line';
e.textContent = t.text;
placeOne(it);
return;
}
var rect = { x: pos[0], y: pos[1], w: w, h: h };
boxes.push(rect);
coverDim(rect);
e.style.transform = 'translate(' + Math.round(pos[0]) + 'px,' + Math.round(pos[1]) + 'px)';
if (t.kind === 'report') coverLabels(e);

var l = leaderOf(pos);
if (l) leaders.push(l);
e.classList.toggle('has-leader', !!l);
});


function placeFlag(it, p) {
var e = it.e, t = it.t;
e.style.maxWidth = 'none'; e.style.whiteSpace = 'nowrap';
var nameEl = root.querySelector('.nd.tok[data-id="' + t.at + '"] .tl'), name = rectOf(nameEl);
function measure(lines, named) {
e.textContent = '';
e.classList.toggle('is-two', lines.length > 1);
lines.forEach(function (s, i) {
if (i) e.appendChild(document.createElement('br'));
if (named && !i) { var bold = document.createElement('b'); bold.textContent = s; e.appendChild(bold); }
else e.appendChild(document.createTextNode(s));
});
return { lines: lines, named: !!named, w: e.offsetWidth, h: e.offsetHeight };
}
var two = halves(t.text), forms = [measure([t.text])].concat(two ? [measure(two)] : []);
var nameText = nameEl ? nameEl.textContent : '';
var cands = [];

forms.forEach(function (f) {
var x = Math.max(4, Math.min(p.x + 6 - f.w, W - 4 - f.w));
if (p.x >= x + 4 && p.x <= x + f.w - 4) cands.push({ f: f, x: x, y: p.y + 9 }, { f: f, x: x, y: p.y - 9 - f.h });
});

var places = (nameText && two ? [measure([nameText].concat(two), true)] : []).concat(two ? [forms[1]] : []);
places.forEach(function (f) {
[0, -2, -4, -6, 2, 4, 6].forEach(function (dy) { cands.push({ f: f, x: p.x - 10 - f.w, y: p.y - f.h / 2 + dy, place: true }); });
});

forms.forEach(function (f) {
var x = Math.max(4, Math.min(p.x - 6, W - 4 - f.w));
if (p.x >= x + 4 && p.x <= x + f.w - 4) cands.push({ f: f, x: x, y: p.y + 9 }, { f: f, x: x, y: p.y - 9 - f.h });
});

var wires = [];
Array.prototype.forEach.call(root.querySelectorAll('svg.net path.w.rx'), function (path) {
var id = path.getAttribute('data-e') || '';
if (id.indexOf(t.at + '>') !== 0) return;
var m = path.getScreenCTM && path.getScreenCTM(), len = path.getTotalLength ? path.getTotalLength() : 0;
if (!m || !len) return;
var step = 4 / (Math.hypot(m.a, m.b) || 1);
for (var d = 0; d <= len; d += step) {
var q = path.getPointAtLength(d), x = m.a * q.x + m.c * q.y + m.e - origin.left, y = m.b * q.x + m.d * q.y + m.f - origin.top;
if (Math.hypot(x - p.x, y - p.y) > 8) wires.push({ x: x - 1, y: y - 1, w: 2, h: 2 });
}
});
var hard = boxes.filter(function (b) { return b.el !== nameEl; });
function inside(c) { return c.x >= 4 && c.y >= 4 && c.x + c.f.w <= W - 4 && c.y + c.f.h <= H - 4; }
function cost(c) {
var list = (c.place ? hard : boxes).concat(wires), sum = 0;
list.forEach(function (b) {
if (b.id === t.at) return; 
if (hits([c.x, c.y], c.f.w, c.f.h, b, b.el === nameEl ? 0 : b.el ? 2 : 3)) sum += 1 + b.w * b.h;
});
return sum;
}
var best = null, bestCost = Infinity;
cands.filter(inside).some(function (c) {
var k = cost(c);
if (k < bestCost) { best = c; bestCost = k; }
return k === 0;
});
if (!best) best = { f: forms[0], x: Math.max(4, Math.min(p.x + 6 - forms[0].w, W - 4 - forms[0].w)), y: Math.min(H - 4 - forms[0].h, p.y + 9) };
measure(best.f.lines, best.f.named);
var rect = { x: best.x, y: best.y, w: best.f.w, h: best.f.h };
if (best.place && nameEl) nameEl.classList.add('is-tag-covered');
boxes.push(rect);
coverDim(rect);
e.style.transform = 'translate(' + Math.round(best.x) + 'px,' + Math.round(best.y) + 'px)';
e.classList.remove('has-leader');
e.setAttribute('data-side', best.place ? 'left' : best.y > p.y ? 'below' : 'above');
}
 
function coverDim(r) {
dimLabels = dimLabels.filter(function (b) {
if (!hits([r.x, r.y], r.w, r.h, b, 2)) return true;
b.el.classList.add('is-tag-covered');
return false;
});
}
function isRimTag(it) { return it.t.kind === 'rank' && (it.t.point || /^[rk]:/.test(it.t.at || '')); }
function placeKeys(list) {
var ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'svg');
g.setAttribute('class', 'tag-marks'); g.setAttribute('width', W); g.setAttribute('height', H); g.setAttribute('aria-hidden', 'true');
var ul = document.createElement('ol');
ul.className = 'tag-keys';
var c = centreXY() || { x: W / 2, y: H / 2 }, placed = [];
list.forEach(function (it, i) {
var li = document.createElement('li');
li.innerHTML = '<span class="tk-n">' + (i + 1) + '</span>';
li.appendChild(document.createTextNode(it.t.text));
ul.appendChild(li);
});
tagsEl.appendChild(ul);
var listH = ul.offsetHeight;
list.forEach(function (it, i) {
it.e.hidden = true;
var p = it.t.at ? view.nodeScreenXY(it.t.at) : view.frameXY(it.t.point[0], it.t.point[1]);
if (!p) return;


var dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1, q = null, top = H - listH - 10;
[-1, 1].some(function (dir) {
for (var r = 16; r <= 84 && !q; r += 6) {
var x = p.x + dir * dx / d * r, y = p.y + dir * dy / d * r;
if (x < 10 || y < 10 || x > W - 10 || y > top) continue;
if (placed.some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < 21; })) continue;
if (boxes.some(function (b) { return hits([x - 10, y - 10], 20, 20, b, 1); })) continue;
q = [x, y, dir];
}
return !!q;
});
q = q || [p.x + dx / d * 16, p.y + dy / d * 16, 1];
var ux = q[2] * dx / d, uy = q[2] * dy / d;
placed.push(q);
var lead = document.createElementNS(ns, 'line');
lead.setAttribute('x1', p.x.toFixed(1)); lead.setAttribute('y1', p.y.toFixed(1));
lead.setAttribute('x2', (q[0] - ux * 10).toFixed(1)); lead.setAttribute('y2', (q[1] - uy * 10).toFixed(1));
var ring = document.createElementNS(ns, 'circle');
ring.setAttribute('cx', q[0].toFixed(1)); ring.setAttribute('cy', q[1].toFixed(1)); ring.setAttribute('r', 10);
var num = document.createElementNS(ns, 'text');
num.setAttribute('x', q[0].toFixed(1)); num.setAttribute('y', q[1].toFixed(1));
num.setAttribute('text-anchor', 'middle'); num.setAttribute('dominant-baseline', 'central');
num.textContent = String(i + 1);
g.appendChild(lead); g.appendChild(ring); g.appendChild(num);
boxes.push({ x: q[0] - 10, y: q[1] - 10, w: 20, h: 20 });
});
tagsEl.insertBefore(g, ul);
ul.style.transform = 'translate(0px,' + Math.round(H - ul.offsetHeight) + 'px)';
boxes.push({ x: 0, y: H - ul.offsetHeight, w: W, h: ul.offsetHeight });
coverLabels(ul);
}
if (leaders.length) {
var ns = 'http://www.w3.org/2000/svg', lsvg = document.createElementNS(ns, 'svg');
lsvg.setAttribute('class', 'tag-leaders'); lsvg.setAttribute('width', W); lsvg.setAttribute('height', H);
lsvg.setAttribute('aria-hidden', 'true');
leaders.forEach(function (l) {
var line = document.createElementNS(ns, 'line');
line.setAttribute('x1', l[0].toFixed(1)); line.setAttribute('y1', l[1].toFixed(1));
line.setAttribute('x2', l[2].toFixed(1)); line.setAttribute('y2', l[3].toFixed(1));
lsvg.appendChild(line);
});
tagsEl.insertBefore(lsvg, tagsEl.firstChild);
}

if (rankFamily && narrow()) drawRanks(rankFamily, boxes);
}
 
function coverLabels(sheet) {
var r = sheet.getBoundingClientRect();
root.querySelectorAll('svg.net text.pl, svg.net text.tl, svg.net text.il, svg.net text.fam, svg.net text.cl, svg.net text.rl').forEach(function (t) {
t.classList.remove('is-tag-covered');
var b = t.getBoundingClientRect();
if (b.width && b.bottom > r.top && b.top < r.bottom && b.right > r.left && b.left < r.right) t.classList.add('is-tag-covered');
});
}
function uncoverLabels() { root.querySelectorAll('svg.net .is-tag-covered').forEach(function (t) { t.classList.remove('is-tag-covered'); }); }
function centreXY() { return view.frameXY ? view.frameXY(5000, 5000) : null; }
function drawRanks(family, avoid) {
rankFamily = family;
var old = tagsEl.querySelector('.job-ranks'); if (old) old.remove();
var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
svg.setAttribute('class', 'job-ranks'); svg.setAttribute('width', tagsEl.clientWidth); svg.setAttribute('height', tagsEl.clientHeight);
tagsEl.insertBefore(svg, tagsEl.firstChild);
family.bands.forEach(function (b) {
var angle = b[1] / 18000 * Math.PI;
var p = view.frameXY(5000 + A.halo.r_ceil * Math.sin(angle), 5000 - A.halo.r_ceil * Math.cos(angle));
var line = document.createElementNS(ns, 'line');
line.setAttribute('x1', p.x); line.setAttribute('y1', p.y);
line.setAttribute('x2', p.x + 4 * Math.sin(angle)); line.setAttribute('y2', p.y - 4 * Math.cos(angle));
svg.appendChild(line);


var mid = (b[1] + b[2]) / 2 / 18000 * Math.PI;
var q = view.frameXY(5000 + A.halo.r_ceil * Math.sin(mid), 5000 - A.halo.r_ceil * Math.cos(mid));
var text = document.createElementNS(ns, 'text');
text.setAttribute('x', q.x + 12 * Math.sin(mid)); text.setAttribute('y', q.y - 12 * Math.cos(mid));
text.setAttribute('text-anchor', 'middle'); text.setAttribute('dominant-baseline', 'central');
text.textContent = b[0]; svg.appendChild(text);
if (avoid) {
var r = text.getBBox();
if (avoid.some(function (bx) { return r.x < bx.x + bx.w + 2 && bx.x < r.x + r.width + 2 && r.y < bx.y + bx.h + 2 && bx.y < r.y + r.height + 2; })) text.remove();
}
});
}
var raf = 0;
view.on('zoom', function () {
if (!tagSet.length || raf) return;
raf = requestAnimationFrame(function () { raf = 0; if (rankFamily && !narrow()) drawRanks(rankFamily); placeTags(); });
});
if (window.ResizeObserver) new ResizeObserver(function () { placeTags(); }).observe(tagsEl);

function code(text) {
return FB.esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
}
function sheetText(b, withCall) { return (withCall ? callLines(b.call.text) : '') + (withCall && b.report ? '\n' : '') + (b.report || ''); }
 
function callLines(text) {
var m = /^(\w+)\(([\s\S]*)\)$/.exec(text);
if (!m) return text;
var args = [], depth = 0, start = 0, a = m[2];
for (var i = 0; i < a.length; i++) {
var ch = a.charAt(i);
if ('[({'.indexOf(ch) >= 0) depth++;
else if ('])}'.indexOf(ch) >= 0) depth--;
else if (ch === ',' && !depth) { args.push(a.slice(start, i + 1).trim()); start = i + 1; }
}
args.push(a.slice(start).trim());
return m[1] + '(\n' + args.map(function (x) { return '  ' + x; }).join('\n') + ')';
}
function sheetHtml(text) { return FB.esc(text).replace(/([=\/])/g, '$1<wbr>'); }
function limitText(b) { return narrowMq && narrowMq.matches && b.phone_limit ? b.phone_limit : b.limit.text; }
function sameCamera(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
 
function expand(ids) {
var out = [];
(ids || []).forEach(function (id) {
if (id.charAt(0) !== '@') { out.push(id); return; }
var ci = A.cases.indexOf(id.slice(1)), papers = {};
A.papers.forEach(function (p, i) { if (p.case === ci) { papers[i] = 1; out.push('p:' + p.id); } });
A.experiments.forEach(function (x) { if (papers[x.p]) out.push('x:' + x.id); });
A.tokens.forEach(function (t) { if (t.cases.indexOf(ci) >= 0) out.push('t:' + t.id); });
A.terms.forEach(function (t) { if (papers[A.conclusions[t.n].p] && t.pm & 4) out.push('m:' + t.id); });
A.conclusions.forEach(function (c) { if (papers[c.p]) out.push('n:' + c.id); });
A.propositions.forEach(function (q) { if (q.n.some(function (m) { return papers[A.conclusions[m].p]; })) out.push('q:' + q.id); });
});
return out;
}
var measureCtx = null;
 
function paperLabelWidth(ids) {
var names = (ids || []).filter(function (id) { return id.indexOf('p:') === 0; }).map(function (id) {
var el = root.querySelector('.pl[data-id="' + id + '"]');
return el ? el.textContent : '';
});
if (!names.length) return 0;
if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
measureCtx.font = '700 12px Oxygen, system-ui, sans-serif';
return Math.ceil(Math.max.apply(null, names.map(function (n) { return measureCtx.measureText(n).width; })));
}
function isRimBeat(b) {
return (b.over || []).some(function (o) { return o.ceil || o.stated; }) ||
(b.tags || []).some(function (t) { return /^[rk]:/.test(t.at || ''); });
}
 
function bottomStrip() {
var net = root.querySelector('svg.net').getBoundingClientRect(), top = net.bottom;
root.querySelectorAll('.net-key, .net-byline').forEach(function (e) {
if (!e.getClientRects().length || getComputedStyle(e).display === 'none') return;
var r = e.getBoundingClientRect();
if (r.bottom > net.top && r.top < net.bottom) top = Math.min(top, r.top);
});
return Math.max(0, net.bottom - top + 8);
}
 
function rankTags(jobId, job, bi, tags) {
var family = null;
if (jobId === 'check' && job.case === 'coip-hur' && bi >= 1 && bi <= 4) {
var direct = A.relations.filter(function (r) { return r.id === 'binds_direct'; })[0];
tags = tags.filter(function (t) { return t.at !== 'r:binds_direct'; });
tags.push({ at: 'r:binds_direct', kind: 'rank', text: FB.Words.relationText('binds_direct') + ', rank ' + direct.rank });
family = A.families[direct.f];
if (bi >= 2) {
var card = A.contracts.filter(function (c) { return c.id === 'MEAS-COIP-PULLDOWN'; })[0];
var ceiling = card.ceil['library'][direct.f], bands = family.bands.filter(function (b) { return b[0] <= ceiling; });
var angle = bands[bands.length - 1][2] / 18000 * Math.PI;
tags.push({ point: [5000 + A.halo.r_ceil * Math.sin(angle), 5000 - A.halo.r_ceil * Math.cos(angle)],
kind: 'rank', text: 'strongest claim, rank ' + ceiling });
}
if (bi === 4) {
var assoc = A.relations.filter(function (r) { return r.id === 'associates_in_assay'; })[0];
tags.push({ at: 'r:associates_in_assay', kind: 'rank', text: FB.Words.relationText('associates_in_assay') + ', rank ' + assoc.rank });
}
}
return { tags: tags, family: family };
}
function isRimTagOf(t) { return t.kind === 'rank' && (t.point || /^[rk]:/.test(t.at || '')); }
function render(jobId, bi, opts) {
opts = opts || {};
var job = jobs[jobId];
if (!job || bi < 0 || bi >= job.beats.length) return;
var b = job.beats[bi], instant = !!opts.instant || reduced();
var token = ++cur.token;
if (instant) first.classList.add('no-anim');
UI.stopSweep();
cur.job = jobId; cur.beat = bi;
selectJob(jobId, false);
UI.closePanel();
var stateChanged = view.state().key !== b.state;
if (stateChanged) {
if (instant || opts.jump) view.setState(b.state); else view.transition(b.state);
}
store.set({ key: b.state, job: jobId, beat: bi + 1, q: null, sel: null }, 'job');
band.querySelector('.result-line').removeAttribute('title');
UI.writeLines(code(b.result.text), code(limitText(b)), true);
paintRail(job, bi);
view.highlight(b.hi && b.hi.length ? expand(b.hi) : null, { instant: instant });
clearTags();
followBtn.hidden = !b.follow;
root.classList.toggle('has-follow', !!b.follow);
if (b.follow) { followBtn.textContent = b.follow.label; followBtn.setAttribute('data-state', b.follow.state); }
if (FB.fitBar) FB.fitBar();
paintStep();
root.querySelector('svg.net').classList.add('is-job');
var moving = !sameCamera(cur.camKey, b.camera) || !!b.report;
cur.camKey = b.camera;
function marks() {
if (token !== cur.token) return;

view.showLabels(expand(b.show).concat((b.tags || []).filter(function (t) { return t.kind === 'flag' && t.at; })
.map(function (t) { return t.at; })));
view.overlay(b.over, { instant: instant });
var tags = (b.tags || []).slice();



var callInSheet = b.call && sheetMode();
if (b.call && !callInSheet) tags.unshift({ kind: 'call', text: b.call.text });
if (b.report || callInSheet) {
var text = sheetText(b, callInSheet);
tags.push({ at: 'i:' + job.case, kind: 'report', text: text, html: callInSheet || sheetMode() ? sheetHtml(text) : null });
}
var ranked = rankTags(jobId, job, bi, tags), family = ranked.family;
tags = ranked.tags;
clearTags();

if (jobId === 'check' && job.case === 'coip-hur' && bi >= 2 && bi <= 4) {
if (narrow()) rankFamily = family; else drawRanks(family);
}
setTags(tags);
}
view.overlay(null);
if (moving) {
view.showLabels(null);




var narrowCam = tagsEl.clientWidth < 720;


var rimJob = job.beats.some(isRimBeat);
var options = { minK: b.camera === 'fit' || b.report || narrowCam || rimJob ? 1 : 1.6 };
var strip = !narrowCam && rimJob ? bottomStrip() : 0;
if (instant) options.ms = 0;

var labelW = b.camera === 'fit' ? 0 : paperLabelWidth(expand(b.show));
var left = labelW ? labelW + 8 : 0;
if ((b.report || b.call) && sheetMode()) {


var sheet = document.createElement('pre');
sheet.className = 'tag tag-report is-sheet';
sheet.style.cssText = 'visibility:hidden';
tagsEl.appendChild(sheet);
job.beats.forEach(function (o) {
if (!o.call && !o.report) return;
sheet.innerHTML = sheetHtml(sheetText(o, !!o.call));
var keyH = keyStrip();
strip = Math.max(strip, Math.min(Math.floor((tagsEl.clientHeight - keyH) * 0.42), sheet.scrollHeight) + keyH + 8);
});
sheet.remove();
} else if (phone()) {


var rows = 0;
job.beats.forEach(function (o, i) {
var n = rankTags(jobId, job, i, (o.tags || []).slice()).tags.filter(isRimTagOf).length;
if (n >= 2) rows = Math.max(rows, n);
});
if (rows) {
var list = document.createElement('ol');
list.className = 'tag-keys'; list.style.visibility = 'hidden';
list.innerHTML = new Array(rows + 1).join('<li><span class="tk-n">0</span>x</li>');
tagsEl.appendChild(list);
strip = Math.max(strip, list.offsetHeight + 8);
list.remove();

options.minK = 0.5; options.free = true;
}
} else if (b.report) {
var sizing = document.createElement('pre');
sizing.className = 'tag tag-report'; sizing.textContent = b.report;
sizing.style.cssText = 'visibility:hidden;left:8px;width:' + Math.min(300, tagsEl.clientWidth * .40) + 'px';
tagsEl.appendChild(sizing);
left += sizing.getBoundingClientRect().width + 24;
sizing.remove();
options.insetSide = 'left';
}
if (left || strip) options.inset = { left: left, bottom: strip };
view.camera(b.camera, options).then(marks);
}
else marks();
if (instant) { void first.offsetWidth; first.classList.remove('no-anim'); }
}
function stopPlay(quiet) {
clearTimeout(cur.timer); cur.timer = null; cur.playing = false;
railEl.querySelectorAll('.st-dwell').forEach(function (e) {
if (e.getAnimations) e.getAnimations().forEach(function (a) { a.pause(); });
});
playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = 'Play';
var announce = band.getAttribute('aria-live') === 'off';
band.setAttribute('aria-live', 'polite');
if (announce && !quiet && cur.beat >= 0) {
var token = cur.token, b = jobs[cur.job].beats[cur.beat];
band.querySelector('.result-line').textContent = ''; band.querySelector('.limit-line').textContent = '';
requestAnimationFrame(function () { if (token === cur.token) UI.writeLines(code(b.result.text), code(limitText(b)), true); });
}
paintStep();
}
function dwell(b) {
var el = railEl.querySelector('.is-current .st-dwell');
if (!el) return;
if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
el.style.transform = 'scaleX(1)';
if (!reduced() && el.animate) el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: b.hold_ms, easing: 'linear' });
}
function play(jobId, from) {
stopPlay(true); cur.playing = true;
playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = 'Stop';
band.setAttribute('aria-live', 'off');
var job = jobs[jobId], bi = from || 0;
(function tick() {
if (bi >= job.beats.length - 1) band.setAttribute('aria-live', 'polite');
render(jobId, bi); dwell(job.beats[bi]);
if (bi >= job.beats.length - 1) { cur.timer = setTimeout(stopPlay, job.beats[bi].hold_ms); return; }
var hold = job.beats[bi].hold_ms;
bi += 1; cur.timer = setTimeout(tick, hold);
})();
}
function setStepping(on) {
cur.stepping = on;
stepBtn.setAttribute('aria-pressed', String(on));
stepBtn.hidden = on;
stepCtl.hidden = !on && !cur.playing;
if (FB.fitBar) FB.fitBar();
paintStep();
}
function paintStep() {
var job = jobs[cur.job];
stepCtl.hidden = !cur.stepping && !cur.playing;
if (FB.fitBar) FB.fitBar();
var back = stepCtl.querySelector('[data-act="back"]'), next = stepCtl.querySelector('[data-act="next"]');
back.disabled = cur.beat <= 0;
next.disabled = cur.beat >= job.beats.length - 1;
}
function step(d) {
var job = jobs[cur.job], bi = cur.beat + d;
if (bi < 0 || bi >= job.beats.length) return;
if (cur.playing) { play(cur.job, bi); return; }
stopPlay();
render(cur.job, bi, { jump: d < 0, instant: d < 0 });
paintStep();
}

function selectJob(id, showQuestion) {
Array.prototype.forEach.call(jobLinks, function (a) {
var on = a.getAttribute('data-job') === id;
a.setAttribute('aria-checked', String(on));
a.tabIndex = on ? 0 : -1;
});
Array.prototype.forEach.call(first.querySelectorAll('[data-q]'), function (q) { q.hidden = q.getAttribute('data-q') !== id; });
if (showQuestion !== false) { cur.job = id; phoneSlot(); }
}
 
var narrowMq = window.matchMedia ? window.matchMedia('(max-width: 719px)') : null;
var fullStateLines = UI.stateLines;
UI.stateLines = function (key) {
var lines = fullStateLines(key);
if (!narrowMq || !narrowMq.matches || /&on=$/.test(key)) return lines;
var state = A.states[key], on = key.split('&on=')[1].split(',');
if (!state) return lines;
var counts = ', supported conclusions ' + (state.b === state.a ? 'stay at ' + state.a : 'go from ' + state.b + ' to ' + state.a) + '.';



var lead = 'In the selected withdrawal state';
if (on.length === 1) {
var ctl = (A.controls || []).filter(function (c) { return c.id === on[0]; })[0];
var kind = ctl ? ctl.kind : on[0].slice(0, 2);
var verb = kind === 'defeater' || kind === 'd:' ? 'reported' : kind === 'contract' || kind === 'k:' ? 'withdrawn' : 'failed';
var named = on[0] === 'prob' ? 'With every line Cellosaurus flags failed' :
'With ' + (UI.plainName || UI.elementName)(on[0]) + ' ' + verb;
if ((named + counts).length <= 120) lead = named;
}
return { result: lead + counts, limit: lines.limit, fullResult: lines.result };
};
function phoneState() {
var st = store.get();
if (!narrowMq || !narrowMq.matches || st.job || st.q || /&on=$/.test(st.key)) return;
var lines = UI.stateLines(st.key);
UI.writeLines(lines.result, lines.limit);
band.querySelector('.result-line').setAttribute('title', lines.fullResult || lines.result);
}
store.on(phoneState);
function phoneSlot() {
var st = store.get();
if (!narrowMq || !narrowMq.matches || cur.beat >= 0 || st.job || st.q || st.sel || st.key !== 'p=library&on=') return;
UI.writeLines(jobs[cur.job].question, '');
}
Array.prototype.forEach.call(jobLinks, function (a) {
a.addEventListener('click', function (ev) {
if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
ev.preventDefault();
var id = a.getAttribute('data-job');
setStepping(false);
cur.camKey = null;
play(id, 0);
});
a.addEventListener('keydown', function (ev) {
var list = Array.prototype.slice.call(jobLinks), i = list.indexOf(a);
var d = ev.key === 'ArrowDown' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowUp' || ev.key === 'ArrowLeft' ? -1 : 0;
if (ev.key === ' ') { ev.preventDefault(); a.click(); return; }
if (!d) return;
ev.preventDefault();
var next = list[(i + d + list.length) % list.length];
selectJob(next.getAttribute('data-job'));
next.focus();
});
});
playBtn.addEventListener('click', function () {
if (cur.playing) { stopPlay(); return; }
setStepping(false);
var job = jobs[cur.job];
play(cur.job, cur.beat >= 0 && cur.beat < job.beats.length - 1 ? cur.beat + 1 : 0);
});
stepBtn.addEventListener('click', function () {
stopPlay();
setStepping(true);
if (cur.beat < 0) render(cur.job, 0);
paintStep();
});
stepCtl.querySelector('[data-act="back"]').addEventListener('click', function () { step(-1); });
stepCtl.querySelector('[data-act="next"]').addEventListener('click', function () { step(1); });
followBtn.addEventListener('click', function () {
var key = followBtn.getAttribute('data-state');
stopPlay();
end();
view.highlight(null);
UI.go(key, 'transition');
});
 
root.addEventListener('keydown', function (ev) {
if (cur.beat < 0 || !store.get().job) return;
if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
ev.preventDefault();
ev.stopPropagation();
if (!cur.stepping) setStepping(true);
step(ev.key === 'ArrowRight' ? 1 : -1);
}, true);
 
function end() {
stopPlay();
cur.token++;
cur.beat = -1;
cur.camKey = null;
view.overlay(null);
view.showLabels(null);
clearTags();
followBtn.hidden = true;
root.classList.remove('has-follow');
if (FB.fitBar) FB.fitBar();
root.querySelector('svg.net').classList.remove('is-job');
paintRail(null, -1);
if (cur.stepping) setStepping(false);
store.set({ job: null, beat: null }, 'job-end');
jobsOff();
}
function jobsOff() {
jobLinks.forEach(function (a) { a.setAttribute('aria-checked', 'false'); a.tabIndex = a.getAttribute('data-job') === cur.job ? 0 : -1; });
first.querySelectorAll('[data-q]').forEach(function (q) { q.hidden = true; });
}
UI.onUserChange(end);
root.querySelector('[data-act="reset"]').addEventListener('click', function () {
cur.job = J.jobs[0].id; selectJob(cur.job); phoneSlot();
});

function fromHash() {
var h = FB.hashParams ? FB.hashParams() : {};
if (!h.job || !jobs[h.job]) return false;
var bi = Math.max(1, Math.min(jobs[h.job].beats.length, parseInt(h.beat, 10) || 1)) - 1;
stopPlay();
cur.camKey = null;
render(h.job, bi, { instant: true });
setStepping(true);
return true;
}
UI.onHashJob(fromHash);


first.classList.add('is-arriving');
var linked = fromHash();
var pending = window.FB_PENDING_JOB; delete window.FB_PENDING_JOB;
var st0 = store.get(), initialHash = FB.hashParams ? FB.hashParams() : {};
if (!linked && (initialHash.q || initialHash.sel || initialHash.on || st0.key !== 'p=library&on=')) jobsOff();
else selectJob(linked ? cur.job : J.jobs[0].id);
var queued = !linked && pending && jobs[pending.id];
if (queued) { selectJob(pending.id); setStepping(false); cur.camKey = null; play(pending.id, 0); }
if (!linked && !queued) { drawRail(null); paintRail(null, -1); }
phoneState();
requestAnimationFrame(function () { requestAnimationFrame(function () { first.classList.remove('is-arriving'); }); });
if (narrowMq && narrowMq.addEventListener) narrowMq.addEventListener('change', function () {
if (narrowMq.matches) { phoneSlot(); phoneState(); }
else if (cur.beat < 0 && !store.get().job) UI.writeLines(UI.stateLines(store.get().key).result, UI.stateLines(store.get().key).limit);
if (cur.beat >= 0) { var b = jobs[cur.job].beats[cur.beat]; UI.writeLines(code(b.result.text), code(limitText(b)), true); }
placeTags();
});


var hashed = !!(window.location.hash && window.location.hash.length > 1);
var seen = FB.session && FB.session.get ? FB.session.get('arrival') : false;
if (!queued && !hashed && !seen && !reduced()) {
var started = false;
var go = function () {
if (started) return;
started = true;
if (FB.session && FB.session.set) FB.session.set('arrival', true);
var stop = view.sweep({
onPhase: function (i) { lightPhase([2, 5, 7][i]); },
done: function () { if (cur.beat < 0) paintRail(null, -1); UI.stopSweep = function () {}; }
});
UI.stopSweep = function () { stop(); UI.stopSweep = function () {}; if (cur.beat < 0) paintRail(null, -1); };
['pointerdown', 'keydown', 'wheel'].forEach(function (t) {
document.addEventListener(t, function once() { UI.stopSweep(); document.removeEventListener(t, once, true); }, true);
});
};
if (window.IntersectionObserver) {
var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { threshold: 0.5 });
io.observe(root);
} else go();
}
FB.jobs = { render: render, play: play, stop: stopPlay, state: function () { return { job: cur.job, beat: cur.beat, playing: cur.playing }; },
beats: function (id) { return jobs[id].beats.length; }, end: end };
})();
