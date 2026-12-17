(function () {
'use strict';
var FB = window.FB, DATA = window.FORMALBIO || {};
var C = DATA.checkClaims, L = FB.Licence && FB.Licence.attach(DATA.library_map);
var layout = document.querySelector('.claims-layout');
if (!C || !L || !layout || !C.claims.length) return;
var panels = {}, current = null;
function atlasReady() {
var need = [FB.loadScript(FB.base() + 'data/atlas.js', 'atlas-data')];
if (FB.Support) need.push(FB.loadScript(FB.base() + 'data/atlas.support.js', 'atlas-support-data').catch(function () { return null; }));
return Promise.all(need).then(function () { return DATA.atlas; });
}
function Panel(claim) {
var sec = document.getElementById('claim-' + claim.id);
var states = claim.states, st = states[0], view = null, mounted = false;
var ladder = sec.querySelector('[data-ladder]'), svg = sec.querySelector('[data-claim-net]');
var slots = {};
Array.prototype.forEach.call(sec.querySelectorAll('[data-slot]'), function (n) { slots[n.getAttribute('data-slot')] = n; });
var link = sec.querySelector('[data-slot-href="case"]');
var btn = sec.querySelector('[data-press]'), set = sec.querySelector('.press-set');
function drawLadder() {
var m = st.ladder;
FB.Ladder(ladder, L, m.f, { stated: m.stated, lic: m.lic, bands: m.bands, nocapAll: !m.bands.length },
{ label: 'The ' + L.families[m.f].name + ' family by strength with the strongest claim of each cited technique' });
}
function paintAtlas(fromPress) {
if (!view) return;

var base = st.kind === 'variant' ? states[0] : st;
var a = base.atlas, A = DATA.atlas;
var key = a.key && A.states[a.key] ? a.key : null;
if (!key && a.elements && a.elements.length && FB.Support && DATA.atlasSupport) {
var k = FB.Net.stateKey('library', a.elements);
if (!A.states[k]) {
try {
var s = FB.Support.evaluate(A, DATA.atlasSupport, 'library', a.elements);
if (s && !(s.un && s.un.length) && s.chg === 0) A.states[k] = s;
} catch (e) {   }
}
if (A.states[k]) key = k;
}
key = key || FB.Net.stateKey('library', []);
if (fromPress) view.transition(key); else view.setState(key);
var items = [{ stated: a.sel }];
base.cited.forEach(function (c) {
var band = base.ladder.bands.filter(function (b) { return b[0] === c; })[0];
if (band) items.push({ ceil: 'k:' + c, f: base.ladder.f });
});
view.overlay(items);
view.highlight(a.hi);
var note = sec.querySelector('.claim-net .caption');
if (note) {
var s2 = A.states[key];
note.textContent = key.slice(key.indexOf('&on=') + 4)
? 'On the atlas, over every served paper, the same press takes supported conclusions from ' + s2.b + ' to ' + s2.a + '.'
: (st.kind === 'variant' ? 'The map holds the records as formalized; the what-if records are not in it.' :
'The claim\'s island in the dependency map, its stated relation on the rim and the strongest claim of each cited technique along the family sector.');
}
}
function mountAtlas() {
if (mounted || !svg) return;
mounted = true;
atlasReady().then(function (A) {
if (!A) return;
svg.removeAttribute('aria-hidden');
view = FB.Net.mount(svg, { data: A, interactive: true });
paintAtlas(false);
view.camera({ nodes: st.atlas.cam }, { ms: 0 });
});
}
function go(i, fromPress) {
st = states[i];
Object.keys(st.html).forEach(function (k) { if (slots[k]) slots[k].innerHTML = C.parts[st.html[k]]; });
if (link) link.setAttribute('href', st.case_link);
if (btn) btn.setAttribute('aria-pressed', i > 0 ? 'true' : 'false');
drawLadder();
paintAtlas(fromPress);
}
if (btn) {
btn.disabled = false;
btn.addEventListener('click', function () { go(btn.getAttribute('aria-pressed') === 'true' ? 0 : 1, true); });
}
if (set) {
set.disabled = false;
set.addEventListener('change', function (e) {
var i = states.map(function (s) { return s.id; }).indexOf(e.target.value);
if (i >= 0) go(i, true);
});
}
drawLadder();
return {
sec: sec,
show: function () { sec.hidden = false; FB.whenNear(svg, mountAtlas); },
hide: function () { sec.hidden = true; },
derivation: sec.querySelector('[data-derivation]')
};
}
 
function derivation(d) {
if (!d) return;
d.addEventListener('toggle', function () {
if (!d.open || d.getAttribute('data-loaded')) return;
d.setAttribute('data-loaded', '1');
var b = FB.base();
Promise.all([FB.loadScript(b + 'data/home.js', 'home-data'), FB.loadScript(b + 'data/cases/ptc124.js', 'ptc124-data'),
FB.loadScript(b + 'data/cases/ptc124.certificates.js', 'ptc124-cert')])
.then(function () { return FB.loadScript(b + 'assets/js/strip.js', 'strip-js'); });
});
}
var index = layout.querySelector('.claim-index');
C.claims.forEach(function (c) { panels[c.id] = Panel(c); derivation(panels[c.id].derivation); });
function select(id, user) {
if (!panels[id]) id = C.claims[0].id;
current = id;
Object.keys(panels).forEach(function (k) { if (k === id) panels[k].show(); else panels[k].hide(); });
Array.prototype.forEach.call(index.querySelectorAll('[data-index]'), function (a) {
if (a.getAttribute('data-index') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
});
if (user) FB.setHashParams(Object.assign(FB.hashParams(), { claim: id }));
}
index.addEventListener('click', function (e) {
var a = e.target.closest('[data-index]');
if (!a) return;
e.preventDefault();
select(a.getAttribute('data-index'), true);
});
layout.classList.add('is-live');
select(FB.hashParams().claim, false);
})();
