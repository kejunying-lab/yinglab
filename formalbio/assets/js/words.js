(function () {
'use strict';
var FB = window.FB = window.FB || {};
var DATA = window.FORMALBIO = window.FORMALBIO || {};
var warned = false;
function W() {
if (DATA.words) return DATA.words;
if (!warned && window.console) { warned = true; console.error('formalbio: data/words.js is not loaded before assets/js/words.js'); }
return null;
}
function cap(text) { return text ? text.charAt(0).toUpperCase() + text.slice(1) : text; }


function status(code, gap, short) {
var w = W(), form = short ? 'short' : 'full';
if (!w) return code ? String(code) : 'not judged';
if (w.status[code]) return w.status[code][form];
if (code === 'unlicensed') return w.gap[gap] ? w.gap[gap][form] : w.not_supported;
return w.not_judged;
}
 
function gapOf(code, relation, why, exceedsCeiling, unlicensedDirectly) {
if (code !== 'unlicensed') return null;
var direct = unlicensedDirectly || ((DATA.relations || {}).unlicensed_directly) || ((W() || {}).unlicensed_directly) || [];
if (relation && direct.indexOf(relation) >= 0) return 'library';
if (why === 'no_family_license' || why === 'not_listed') return 'library';
if (exceedsCeiling === true || why === 'above_ceiling') return 'claim';
return 'library';
}
function relation(id) {
var w = W();
return (w && w.relations && Object.prototype.hasOwnProperty.call(w.relations, id)) ? w.relations[id] : id;
}
 
function relationText(id) { var l = relation(id); return l === id ? id : l + ' (' + id + ')'; }
 
function relationNodes(id) {
var l = relation(id);
if (l === id) return [FB.code ? FB.code(id) : id];
return [l + ' (', FB.code ? FB.code(id) : id, ')'];
}
function relationHTML(id) {
var l = relation(id), esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
return l === id ? '<code>' + esc(id) + '</code>' : esc(l) + ' (<code>' + esc(id) + '</code>)';
}
function kind(k, capitalised) {
var w = W(), text = (w && w.kind && w.kind[k]) || k;
return capitalised ? cap(text) : text;
}
function support(letter) { var w = W(); return (w && w.support && w.support[letter]) || letter; }
function title(id, fallback) { var w = W(); return (w && w.titles && w.titles[id]) || fallback; }
FB.Words = {
status: status,
statusCap: function (code, gap, short) { return cap(status(code, gap, short)); },
gapOf: gapOf,
relation: relation,
relationText: relationText,
relationNodes: relationNodes,
relationHTML: relationHTML,
kind: kind,
support: support,
title: title,
cap: cap,
gapKey: function () { var w = W(); return w ? w.gap_key : ''; },
best: function () { var w = W(); return w ? w.best_status_sentence : ''; },
library: function () { var w = W(); return w ? w.library : 'library'; }
};
})();
