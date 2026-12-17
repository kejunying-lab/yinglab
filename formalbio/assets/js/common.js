(function () {
'use strict';
var FB = window.FB = window.FB || {};
var DATA = window.FORMALBIO = window.FORMALBIO || {};
FB.$ = function (sel, root) { return (root || document).querySelector(sel); };
FB.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
 
FB.el = function (tag, attrs, children) {
var node = document.createElement(tag);
attrs = attrs || {};
Object.keys(attrs).forEach(function (key) {
var value = attrs[key];
if (value === null || value === undefined || value === false) return;
if (key === 'text') node.textContent = value;
else if (key === 'class') node.className = value;
else if (key === 'html') node.innerHTML = value;
else if (key.slice(0, 2) === 'on' && typeof value === 'function') node.addEventListener(key.slice(2), value);
else node.setAttribute(key, value === true ? '' : value);
});
(children || []).forEach(function (child) {
if (child === null || child === undefined || child === false) return;
node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
});
return node;
};
FB.code = function (text) { return FB.el('code', { text: text }); };
var HYPHENATED = { off_target: 'off-target', cross_reactivity: 'cross-reactivity', test_guided: 'test-guided' };
FB.words = function (token) {
var s = String(token);
Object.keys(HYPHENATED).forEach(function (k) { s = s.split(k).join(HYPHENATED[k]); });
return s.replace(/_/g, ' ').trim();
};
FB.standardLabel = function (token) { return FB.words(String(token).replace(/_(\d+)_(\d+)$/, ' $1.$2')); };
FB.andList = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
FB.count = function (n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); };
 
FB.pathCode = function (name, cls) {
var c = FB.el('code', { class: cls || null });
String(name).replace(/[\/_]/g, '$&\n').split('\n').forEach(function (s, i) {
if (i) c.appendChild(document.createElement('wbr'));
c.appendChild(document.createTextNode(s));
});
return c;
};
 
FB.idHTML = function (s) { return '<code>' + FB.esc(s).replace(/([\/_])/g, '$1<wbr>') + '</code>'; };
 
FB.prose = function (text) {
var rels = (DATA.relations || {}).relations || {};
var out = [], last = 0, re = /\b[a-z]+(?:_[a-z]+)+\b/g, m;
text = String(text || '');
while ((m = re.exec(text))) {
if (!Object.prototype.hasOwnProperty.call(rels, m[0])) continue;
out.push(text.slice(last, m.index));
var label = FB.Words.relation(m[0]) + ' (';
out = out.concat(text.slice(Math.max(0, m.index - label.length), m.index) === label ? [FB.code(m[0])] : FB.Words.relationNodes(m[0]));
last = m.index + m[0].length;
}
out.push(text.slice(last));
return out.filter(function (x) { return x !== ''; });
};
FB.clear = function (node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; };
FB.statusMark = function (status, gap) {

return FB.el('span', { class: 'status status-' + (status || 'none'), 'data-gap': status === 'unlicensed' && gap ? gap : null,
text: FB.Words.status(status, gap) });
};
var libraryIndex = null;
FB.contract = function (cid) {
if (!DATA.library) return null;
if (!libraryIndex) {
libraryIndex = {};
DATA.library.contracts.forEach(function (row) { libraryIndex[row.id] = row; });
}
return libraryIndex[cid] || null;
};
 
FB.nameText = function (name) {
if (!name) return null;
if (/^(ctl|def):typed:/.test(name)) return FB.words(name.split(':').slice(2).join(':'));
if (name.indexOf('absent:') === 0) name = name.slice(7);
if (name.indexOf('|') >= 0) name = name.split('|').slice(1).join('|');
if (name.indexOf('::') >= 0) name = name.slice(name.lastIndexOf('::') + 2);
var slash = name.indexOf('/');
if (slash < 0) return null;
var card = FB.contract(name.slice(0, slash));
var rest = name.slice(slash + 1);
if (!card) return null;
var key, i;
if (rest.indexOf('issue/') === 0 || rest.indexOf('schema/ISSUE:') === 0) {
key = rest.indexOf('issue/') === 0 ? rest.slice(6) : rest.slice(13);
for (i = 0; i < card.issues.length; i++) if (card.issues[i].id === key) return card.issues[i].requirement;
return null;
}
if (rest.indexOf('topic/') === 0) return FB.words(rest.slice(6));
if (rest.indexOf('defeater-topic/') === 0) return FB.words(rest.slice(15));
var m = /^schema\/(?:R13_)?REPORTING:(.+)$/.exec(rest);
if (m) return 'reporting item: ' + FB.words(m[1]);
m = /^schema\/R13_STANDARD:(.+):(\d+)$/.exec(rest);
if (m) return FB.standardLabel(m[1]) + ' item ' + m[2];
m = /^schema\/(?:R13_INTERPRETATION|SCHEMA):(.+)$/.exec(rest);
if (m) return 'interpretation requirement: ' + FB.words(m[1]);
if (rest.indexOf('assumption/') === 0 || rest.indexOf('schema/ASM:') === 0) {
i = rest.indexOf('assumption/') === 0 ? parseInt(rest.slice(11), 10) : parseInt(rest.slice(11), 10) - 1;
return card.standing[i] || null;
}
if (rest.indexOf('defeater/') === 0) return card.defeater_gloss[parseInt(rest.slice(9), 10)] || null;
if (rest.indexOf('output/') === 0) {
var parts = rest.split('/');
return parts.length === 3 ? 'output condition for ' + (FB.Words ? FB.Words.relationText(parts[1]) : parts[1]) + ': ' + FB.words(parts[2]) : null;
}
if (rest === 'identification') return 'identification of the causal claim';
return null;
};
 
FB.nameItem = function (entry, tag) {
var names = typeof entry === 'string' ? [entry] : entry;
var text = FB.nameText(names[0]);
return FB.el(tag || 'li', {}, [text ? FB.el('span', {}, FB.prose(text)) : FB.el('span', { text: names.join(' / ') })].concat(
text ? names.map(function (n) { return FB.pathCode(n, 'nm'); }) : []));
};
 
FB.mirrorOf = function (name) {
var m;
if (name.indexOf('/issue/') >= 0) return name.replace('/issue/', '/schema/ISSUE:');
if (name.indexOf('/schema/ISSUE:') >= 0) return name.replace('/schema/ISSUE:', '/issue/');
if ((m = /^(.*)\/assumption\/(\d+)$/.exec(name))) return m[1] + '/schema/ASM:' + (parseInt(m[2], 10) + 1);
if ((m = /^(.*)\/schema\/ASM:(\d+)$/.exec(name))) return m[1] + '/assumption/' + (parseInt(m[2], 10) - 1);
return null;
};
FB.nameGroup = function (name) {
if (/\/(?:issue\/|schema\/ISSUE:)/.test(name)) return 'card';
if (/\/(?:assumption\/|schema\/ASM:)/.test(name)) return 'standing';
if (name.indexOf('/topic/') >= 0) return 'topics';
if (/\/schema\/(?:R13_)?REPORTING:/.test(name)) return 'reporting';
if (name.indexOf('/schema/R13_STANDARD:') >= 0) return 'standards';
if (/\/schema\/(?:R13_INTERPRETATION|SCHEMA):/.test(name)) return 'interpretation';
return 'other';
};


FB.groupNames = function (names) {
var open = {}, seen = {};
var groups = { card: [], standing: [], topics: [], reporting: [], standards: [], interpretation: [], other: [] };
(names || []).forEach(function (n) { open[n] = true; });
(names || []).forEach(function (n) {
if (seen[n]) return;
seen[n] = true;
var twin = FB.mirrorOf(n), entry = [n];
if (twin && open[twin]) {
seen[twin] = true;
entry = /\/(?:issue|assumption)\//.test(n) ? [n, twin] : [twin, n];
}
groups[FB.nameGroup(entry[0])].push(entry);
});
return groups;
};
FB.contractLink = function (cid) {
return FB.el('a', { href: 'contracts.html#' + cid, class: 'id-link' }, [FB.code(cid)]);
};
FB.relationLink = function (rid) {
return FB.el('a', { href: 'relations.html#' + rid, class: 'id-link' }, FB.Words.relationNodes(rid));
};
 
FB.firstDifference = function (a, b, path) {
path = path || '$';
if (a === b) return null;
if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
return (typeof a === 'number' && typeof b === 'number' && a === b) ? null : path;
}
if (Array.isArray(a) !== Array.isArray(b)) return path;
if (Array.isArray(a)) {
if (a.length !== b.length) return path + ' (length ' + a.length + ' and ' + b.length + ')';
for (var i = 0; i < a.length; i++) {
var d = FB.firstDifference(a[i], b[i], path + '[' + i + ']');
if (d) return d;
}
return null;
}
var keys = Object.keys(a).concat(Object.keys(b)).filter(function (k, i, all) { return all.indexOf(k) === i; }).sort();
for (var j = 0; j < keys.length; j++) {
var k = keys[j];
if (!(k in a) || !(k in b)) return path + '.' + k;
var diff = FB.firstDifference(a[k], b[k], path + '.' + k);
if (diff) return diff;
}
return null;
};
FB.hashToken = function () {
var h = (window.location.hash || '').slice(1);
try { h = decodeURIComponent(h); } catch (e) {   }
return /^[A-Za-z0-9._~-]+$/.test(h) ? h : '';
};
FB.setHash = function (token) {
try {
if (token) history.replaceState(null, '', '#' + token);
else history.replaceState(null, '', window.location.pathname + window.location.search);
} catch (e) {   }
};


FB.hashParams = function () {
var out = {};
(window.location.hash || '').replace(/^#/, '').split('&').forEach(function (part) {
var i = part.indexOf('=');
if (i < 1) return;
var k = part.slice(0, i), v = part.slice(i + 1);
try { v = decodeURIComponent(v); } catch (e) { return; }
if (/^[a-z]+$/.test(k) && /^[A-Za-z0-9._~:|,+\/-]*$/.test(v)) out[k] = v;
});
return out;
};
FB.setHashParams = function (params) {
var parts = Object.keys(params || {}).filter(function (k) { return params[k] !== null && params[k] !== undefined && params[k] !== ''; })
.map(function (k) { return k + '=' + String(params[k]).replace(/[^A-Za-z0-9._~:|,+\/-]/g, encodeURIComponent); });
FB.setHash(parts.join('&'));
};


FB.createStore = function (initial) {
var state = Object.assign({}, initial || {}), fns = [];
return {
get: function () { return Object.assign({}, state); },
set: function (patch, source) {
var changed = Object.keys(patch || {}).filter(function (k) { return state[k] !== patch[k]; });
if (!changed.length) return;
changed.forEach(function (k) { state[k] = patch[k]; });
var snap = Object.assign({}, state);
fns.slice().forEach(function (fn) { fn(snap, changed, source); });
},
on: function (fn) { fns.push(fn); return function () { fns = fns.filter(function (f) { return f !== fn; }); }; }
};
};
FB.store = {
get: function (key) { try { return window.localStorage.getItem('formalbio:' + key); } catch (e) { return null; } },
set: function (key, value) { try { window.localStorage.setItem('formalbio:' + key, value); } catch (e) {   } }
};
FB.timeNow = function () {
var d = new Date();
function two(n) { return (n < 10 ? '0' : '') + n; }
return two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds());
};
 
FB.esc = function (s) {
return String(s).replace(/[&<>"']/g, function (c) {
return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
});
};


FB.nameHTML = function (s) {
return FB.esc(s).replace(/[A-Za-z0-9.]+(?:-[A-Za-z0-9.]+)+/g, function (w) {
return /[A-Z0-9]/.test(w) ? '<span class="nw">' + w + '</span>' : w;
});
};
 
FB.codeHTML = function (text) {
return String(text).split('`').map(function (p, i) { return i % 2 ? '<code>' + FB.esc(p) + '</code>' : FB.esc(p); }).join('');
};
FB.fill = function (template, values) {
return String(template).replace(/\{(\w+)\}/g, function (m, k) { return k in values ? values[k] : m; });
};
FB.reducedMotion = function () {
return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};


FB.ms = function (name) {
var v = '';
try { v = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { v = ''; }
var m = /^([\d.]+)(ms|s)$/.exec(v);
return m ? Math.round(parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1)) : 0;
};
 
FB.num = function (name, fallback) {
var v = '';
try { v = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { v = ''; }
var n = parseFloat(v);
return isFinite(n) ? n : fallback;
};


FB.whenNear = function (node, fn, margin) {
if (!node) return;
if (!('IntersectionObserver' in window)) { fn(); return; }
var io = new IntersectionObserver(function (entries) {
if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
}, { rootMargin: margin || '100% 0px 100% 0px' });
io.observe(node);
};
 
FB.loadStyle = function (href) {
return new Promise(function (resolve) {
var old = document.querySelector('link[rel="stylesheet"][href="' + href + '"]');
if (old && (old.sheet || old.getAttribute('data-loaded'))) { resolve(); return; }
var l = old || document.createElement('link');
l.addEventListener('load', function () { l.setAttribute('data-loaded', '1'); resolve(); });
l.addEventListener('error', function () { resolve(); });
if (!old) { l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
});
};
 
FB.session = {
get: function (key) { try { return window.sessionStorage.getItem('formalbio:' + key); } catch (e) { return null; } },
set: function (key, value) { try { window.sessionStorage.setItem('formalbio:' + key, value); } catch (e) {   } }
};
 
FB.base = function () {
var s = document.querySelector('script[src$="assets/js/common.js"]');
return s ? s.getAttribute('src').replace(/assets\/js\/common\.js$/, '') : '';
};
 
FB.loadScript = function (src, id) {
return new Promise(function (resolve, reject) {
var old = id ? document.getElementById(id) : document.querySelector('script[src="' + src + '"]');
if (old && old.getAttribute('data-loaded')) { resolve(); return; }
var s = old || document.createElement('script');
s.addEventListener('load', function () { s.setAttribute('data-loaded', '1'); resolve(); });
s.addEventListener('error', function () { reject(new Error(src + ' did not load')); });
if (!old) { s.src = src; if (id) s.id = id; s.async = true; document.body.appendChild(s); }
});
};
 
FB.pyDumps = function pyDumps(v) {
if (v === null) return 'null';
if (v === true) return 'true';
if (v === false) return 'false';
if (typeof v === 'number') return String(v);
if (typeof v === 'string') {
return '"' + v.replace(/[\\"\u0000-\u001f\u007f-￿]/g, function (c) {
if (c === '"') return '\\"';
if (c === '\\') return '\\\\';
if (c === '\n') return '\\n';
if (c === '\t') return '\\t';
if (c === '\r') return '\\r';
return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4);
}) + '"';
}
if (Array.isArray(v)) return '[' + v.map(pyDumps).join(', ') + ']';
return '{' + Object.keys(v).map(function (k) { return pyDumps(k) + ': ' + pyDumps(v[k]); }).join(', ') + '}';
};
var CLASS_OF = { a: 'loses_all_support', d: 'loses_derivation_keeps_support', c: 'keeps_support_changed_assumptions' };
var REPORT_KEYS = ['tokens', 'contracts', 'conditions', 'defeaters'];


FB.CaseModel = function (slug, data) {
data = data || DATA;
var D = data['case:' + slug];
if (!D) return null;
var so = D.state_order, st = D.states, T = D.tables;
var M = { slug: slug, data: D, board: D.board, cert: data['certificates:' + slug] || null,
cli: data['cli:' + slug] || null, profiles: ['library'], variants: so.variants, controls: D.controls,
perFrame: so.per_frame, n: st.n };
var ctlIndex = {}, conclIndex = {}, termIndex = {};
D.controls.forEach(function (c, i) { ctlIndex[c.id] = i; });
D.board.conclusions.forEach(function (c, i) { conclIndex[c.key] = i; conclIndex[c.id] = i; });
D.board.terms.forEach(function (t, i) { termIndex[t.id] = i; });
M.ctlIndex = ctlIndex; M.conclIndex = conclIndex; M.termIndex = termIndex;
var groups = D.variant_groups || [];
M.groups = groups;
function col(name, i) {
var w = st.widths[name];
return parseInt(st.columns[name].substr(i * w, w), 36);
}
M.frameIndex = function (profile, vspec) {
var v = so.variants.indexOf(vspec), p = profile === 'library' ? so.profiles.indexOf('library') : -1;
return v < 0 || p < 0 ? -1 : v * so.profiles.length + p;
};
M.index = function (profile, vspec, mask) {
var f = M.frameIndex(profile, vspec);
return f < 0 ? -1 : f * so.per_frame + mask;
};
 
M.vspec = function (sel) {
var ids = groups.filter(function (g) { return sel[g.id] && sel[g.id] !== g['default']; }).map(function (g) { return sel[g.id]; });
return ids.length ? ids.join('+') : 'asis';
};
M.selection = function (vspec) {
var sel = {}, ids = vspec === 'asis' ? [] : vspec.split('+'), ok = true;
groups.forEach(function (g) { sel[g.id] = g['default']; });
ids.forEach(function (id) {
var g = groups.filter(function (x) { return x.variants.some(function (v) { return v.id === id; }); })[0];
if (g) sel[g.id] = id; else ok = false;
});
return ok ? sel : null;
};
M.onIds = function (mask) {
return D.controls.filter(function (c, i) { return mask >> i & 1; }).map(function (c) { return c.id; }).sort();
};
M.key = function (profile, vspec, mask) { return 'p=' + 'library' + '&r=' + vspec + '&on=' + M.onIds(mask).join(','); };
M.hash = function (state) { return 'r=' + state.vspec + '&on=' + M.onIds(state.mask).join(','); };
 
M.parseKey = function (text) {
var kv = {}, out = { profile: 'library', vspec: 'asis', mask: 0, sel: null, unknown: false, any: false };
String(text || '').replace(/^#/, '').split('&').forEach(function (part) {
var i = part.indexOf('=');
if (i > 0) { try { kv[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)); } catch (e) { kv[part.slice(0, i)] = part.slice(i + 1); } }
});
if (kv.p !== undefined) { out.any = true; if (kv.p !== 'library') out.unknown = true; }
if (kv.r !== undefined) {
out.any = true;
var sel = M.selection(kv.r);
if (sel && so.variants.indexOf(M.vspec(sel)) >= 0) out.vspec = M.vspec(sel); else out.unknown = true;
}
if (kv.on !== undefined) {
out.any = true;
kv.on.split(',').filter(Boolean).forEach(function (id) {
if (id in ctlIndex) out.mask |= 1 << ctlIndex[id]; else out.unknown = true;
});
}
if (kv.sel !== undefined) {
out.any = true;
if (kv.sel in conclIndex) out.sel = conclIndex[kv.sel]; else out.unknown = true;
}
return out;
};
M.state = function (profile, vspec, mask) {
profile = 'library';
var fi = M.frameIndex(profile, vspec), i = fi * so.per_frame + mask;
var s = T.sum[col('sum', i)], frame = D.frames[fi], terms = col('terms', i), base = col('terms', fi * so.per_frame);
var present = D.board.terms.map(function () { return false; });
frame.terms.forEach(function (ti) { present[ti] = true; });
return {
index: i, key: M.key(profile, vspec, mask), profile: profile, vspec: vspec, mask: mask, frame: frame, frameIndex: fi,
letters: T.cls[col('cls', i)], present: present,
holding: D.board.terms.map(function (t, ti) { return present[ti] && !!(terms / Math.pow(2, ti) & 1); }),
before: D.board.terms.map(function (t, ti) { return present[ti] && !!(base / Math.pow(2, ti) & 1); }),
sum: { before: s[0], after: s[1], affected: s[2], unaffected: s[3], lost: s[4], thinned: s[5], changed: s[6], conclusions: s[7] },
unmatched: T.un[col('un', i)], propsLost: col('props_lost', i), propsKept: col('props_kept', i)
};
};
M.withdrawArgs = function (mask) {
var a = { tokens: [], contracts: [], conditions: [], defeaters: [], problematic: false };
D.controls.forEach(function (c, i) {
if (!(mask >> i & 1)) return;
if (c.kind === 'problematic') a.problematic = true;
else a[{ token: 'tokens', contract: 'contracts', condition: 'conditions', defeater: 'defeaters' }[c.kind]].push(c.value);
});
return a;
};
 
M.cliFlags = function (mask) {
var a = M.withdrawArgs(mask), out = [];
[['tokens', '--token'], ['contracts', '--contract'], ['conditions', '--condition'], ['defeaters', '--defeater']].forEach(function (k) {
a[k[0]].forEach(function (v) { out.push(k[1] + ' ' + v); });
});
if (a.problematic) out.push('--problematic');
return out;
};
 
M.recordFiles = function (vspec) {
var files = {}, sel = M.selection(vspec) || {}, edited = {};
D.papers.forEach(function (p) { files[p.id] = p['default'] === false ? null : p.record; });
groups.forEach(function (g) {
var v = g.variants.filter(function (x) { return x.id === sel[g.id]; })[0];
if (!v || v.id === g['default']) return;
Object.keys(v.set || {}).forEach(function (paper) { files[paper] = v.set[paper]; edited[paper] = (edited[paper] || 0) + 1; });
});
var combo = (D.combined || {})[vspec];
if (combo) Object.keys(combo).forEach(function (paper) { files[paper] = combo[paper]; });
return D.papers.filter(function (p) { return files[p.id]; }).map(function (p) { return [p.id, files[p.id]]; });
};


M.withdrawText = function (s) {
var C = M.cli, fr = C.frames[s.frameIndex], lines = [];
var w = { tokens: [], contracts: [], conditions: [], defeaters: [] };
M.onIds(s.mask).forEach(function (id) {
var add = fr.withdrawn[id] || {};
REPORT_KEYS.forEach(function (k) { (add[k] || []).forEach(function (x) { if (w[k].indexOf(x) < 0) w[k].push(x); }); });
});
REPORT_KEYS.forEach(function (k) { w[k].sort(); });
lines.push('Withdrawn: ' + FB.pyDumps(w));
var un = s.unmatched, ordered = {};
if (REPORT_KEYS.some(function (k) { return (un[k] || []).length; })) {
REPORT_KEYS.forEach(function (k) { ordered[k] = un[k] || []; });
lines.push('Not found in the graph: ' + FB.pyDumps(ordered));
}
var x = s.sum;
lines.push(x.before + ' supported claim occurrences before, ' + x.after + ' after; ' + x.affected + ' affected, ' + x.unaffected + ' unaffected.');
lines.push('  loses_all_support: ' + x.lost, '  loses_derivation_keeps_support: ' + x.thinned,
'  keeps_support_changed_assumptions: ' + x.changed);
fr.order.forEach(function (ci) {
var name = CLASS_OF[s.letters.charAt(ci)];
if (!name) return;
while (name.length < 34) name += ' ';
lines.push('  ' + name + ' ' + fr.labels[String(ci)]);
});
[['u', 'unchanged_supported'], ['n', 'unsupported_before']].forEach(function (row) {
fr.order.forEach(function (ci) {
if (s.letters.charAt(ci) === row[0]) {
lines.push('  ' + row[1].padEnd(34) + ' ' + fr.labels[String(ci)]);
}
});
});
var ol = C.outside_l1.values.charAt(s.index);
if (ol !== '.') lines.push('  keep support only outside L1: ' + parseInt(ol, 36));
lines.push('Propositions losing all support: ' + s.propsLost + '; keeping support through another occurrence: ' + s.propsKept);
return lines.join('\n') + '\n';
};
return M;
};
})();
