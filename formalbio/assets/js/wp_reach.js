(function () {
'use strict';
var W = window, FB = W.FB || {}, WP = FB.WP;
if (!WP) return;
var D = WP.D, G = D.G['library'], REPS = D.groups['library'];
var host = document.getElementById('wp-rc');
if (!host || !D.reach) return;
var members = REPS.map(function () { return []; });
D.el.forEach(function (e, i) { if (G[i] >= 0) members[G[i]].push(i); });
var KIND = { t: 'cell line', k: 'rules for a technique', c: 'conditions', d: 'known failures', prob: 'registry flag' };
function papersOf(g) {
var ps = {};
members[g].forEach(function (e) { var el = D.el[e], p = el.k === 'c' || el.k === 'd' ? D.el[el.card].p : el.p; (p || []).forEach(function (x) { ps[x] = 1; }); });
return Object.keys(ps).map(Number).sort();
}
function rowName(g) {
var rep = REPS[g], e = D.el[rep];
if (e.k === 't') {
var t = members[g].filter(function (i) { return D.el[i].k === 't'; }).map(function (i) { return D.el[i].n; });
var flag = members[g].some(function (i) { return D.el[i].k === 'prob'; });
return WP.listNames(t, 4) + (flag ? ', and the registry flag' : '');
}
if (e.k === 'k') return FB.Words.title(e.n, e.ds || e.n);
var n = members[g].length;
return n + ' ' + (e.k === 'c' ? (n === 1 ? 'condition' : 'conditions') : (n === 1 ? FB.Words.kind('defeater') : 'known failures')) + ' of ' + FB.Words.title(D.el[e.card].n, D.el[e.card].ds || D.el[e.card].n);
}
function rowKind(g) {
var e = D.el[REPS[g]], ps = papersOf(g);
var k = e.k === 't' ? (members[g].filter(function (i) { return D.el[i].k === 't'; }).length > 1 ? 'cell lines that enter the same experiments' : 'cell line')
: e.k === 'k' ? FB.Words.kind(e.ck === 's' ? 'statistics' : 'technique') + (members[g].length > 1 ? ' and its conditions' : '') : FB.Words.kind('conditions_together');
return k + ', ' + (ps.length > 1 ? 'both papers' : ps[0] ? '2017 paper' : '2014 paper');
}
var rows = REPS.map(function (rep, g) {
var e = D.el[rep];
return { g: g, rep: rep, name: rowName(g), kind: rowKind(g), k: e.k === 'prob' ? 't' : e.k, ps: papersOf(g), a: D.reach[g][0], d: D.reach[g][1], c: D.reach[g][2] };
});
var maxN = Math.max.apply(null, rows.map(function (r) { return r.a + r.d; })) || 1;
var sortKey = 'reach', btns = [];
var ORDER = { t: 0, k: 1, c: 2, d: 3 };
function sorted() {
var rs = rows.slice();
var byName = function (a, b) { return a.name.localeCompare(b.name); };
if (sortKey === 'reach') rs.sort(function (a, b) { return b.a - a.a || b.d - a.d || byName(a, b); });
else if (sortKey === 'kind') rs.sort(function (a, b) { return ORDER[a.k] - ORDER[b.k] || b.a - a.a || byName(a, b); });
else if (sortKey === 'paper') rs.sort(function (a, b) { return (a.ps.length > 1 ? 1 : a.ps[0] ? 2 : 0) - (b.ps.length > 1 ? 1 : b.ps[0] ? 2 : 0) || b.a - a.a || byName(a, b); });
else rs.sort(byName);
return rs;
}
 
function render() {
host.innerHTML = '';
btns = [];
var rs = sorted(), cols = W.innerWidth >= 1100 ? 2 : 1, per = Math.ceil(rs.length / cols);
for (var k = 0; k < cols; k++) {
var col = document.createElement('div');
col.className = 'rc-col';
col.innerHTML = '<div class="rc-head" aria-hidden="true"><span>Element withdrawn alone</span><span></span><span class="rc-hn">lose all</span><span class="rc-hn">lose a derivation</span></div>';
rs.slice(k * per, (k + 1) * per).forEach(function (r) {
var b = document.createElement('button');
b.type = 'button'; b.className = 'rc-row'; b.setAttribute('data-g', r.g); b.setAttribute('aria-pressed', 'false');
var wa = (100 * r.a / maxN).toFixed(1), wd = (100 * r.d / maxN).toFixed(1);
b.setAttribute('aria-label', r.name + ', ' + r.kind + '. Withdrawn alone, ' + WP.nv(r.a, 'conclusion loses', 'conclusions lose') + ' all support and ' + WP.nv(r.d, 'loses', 'lose') + ' a derivation.');
b.innerHTML = '<span class="rc-txt"><span class="rc-n">' + WP.esc(r.name) + '</span><span class="rc-k">' + WP.esc(r.kind) + '</span></span>'
+ '<span class="rc-bar" aria-hidden="true"><span class="rc-a" style="width:' + wa + '%"></span><span class="rc-d" style="width:' + wd + '%"></span></span>'
+ '<span class="rc-va' + (r.a ? '' : ' zero') + '" aria-hidden="true">' + r.a + '</span><span class="rc-vd" aria-hidden="true">' + r.d + '</span>';
col.appendChild(b);
btns.push(b);
});
host.appendChild(col);
}
paint();
}
function paint() {
var fg = {};
(WP.res() ? WP.res().groups : []).forEach(function (g) { fg[g] = 1; });
btns.forEach(function (b) { b.setAttribute('aria-pressed', String(!!fg[+b.getAttribute('data-g')])); });
}
host.addEventListener('click', function (ev) {
var b = ev.target.closest('.rc-row'); if (!b) return;
var g = +b.getAttribute('data-g'), on = WP.eff().filter(function (e) { return G[e] === g; });
if (on.length) {

var own = on.filter(function (e) { return !WP.isReplayEl(e); });
if (own.length) WP.toggle(own[0], 'reach');
} else WP.toggle(REPS[g], 'reach');
});
document.querySelector('.wp-rc-sort').addEventListener('click', function (ev) {
var b = ev.target.closest('[data-sort]'); if (!b) return;
sortKey = b.getAttribute('data-sort');
Array.prototype.forEach.call(document.querySelectorAll('.wp-rc-sort [data-sort]'), function (x) { x.setAttribute('aria-checked', String(x === b)); });
render();
});
WP.register({
id: 'reach', el: host, animates: false,
init: function () { render(); var rz, wide = W.innerWidth >= 1100; W.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if ((W.innerWidth >= 1100) !== wide) { wide = !wide; render(); } }, 150); }); },
update: function () { paint(); },
rows: function () { return rows.map(function (r) { return [r.g, r.rep, r.a, r.d, r.c]; }); },
pressedGroups: function () { return btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return +b.getAttribute('data-g'); }).sort(function (a, b) { return a - b; }); }
});
})();
