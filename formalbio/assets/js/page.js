(function () {
'use strict';
Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
b.addEventListener('click', function () {
var src = document.getElementById(b.getAttribute('data-copy')), label = b.textContent;
if (!src) return;
try {
navigator.clipboard.writeText(src.textContent.replace(/\s+/g, ' ').trim()).then(function () {
b.textContent = 'Copied';
setTimeout(function () { b.textContent = label; }, 1500);
}, function () {});
} catch (e) {   }
});
});
if (window.matchMedia && window.matchMedia('(max-width: 719px)').matches) {
Array.prototype.forEach.call(document.querySelectorAll('details.provenance'), function (d) { d.open = false; });
}
})();
