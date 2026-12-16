/* The caption switch under the film. The link points at the cut with Chinese captions burned in, so without
   this script it still opens that file. With it, the player changes file in place, keeps its position and
   goes on playing, and the link then offers the other language. */
(function () {
  'use strict';
  var links = document.querySelectorAll('a[data-film-captions]');
  Array.prototype.forEach.call(links, function (link) {
    var figure = link.closest('figure');
    var video = figure && figure.querySelector('video');
    var source = video && video.querySelector('source');
    if (!source) return;
    var files = [source.getAttribute('src'), link.getAttribute('href')];
    var labels = [link.textContent, link.getAttribute('data-film-captions')];
    var langs = [link.getAttribute('lang') || '', 'en'];
    var shown = 0;
    link.setAttribute('role', 'button');
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var at = video.currentTime;
      var playing = !video.paused && !video.ended;
      shown = 1 - shown;
      link.textContent = labels[shown];
      link.setAttribute('lang', langs[shown]);
      link.setAttribute('href', files[1 - shown]);
      video.addEventListener('loadedmetadata', function resume() {
        video.removeEventListener('loadedmetadata', resume);
        if (at > 0) video.currentTime = at;
        if (playing) {
          var p = video.play();
          if (p && p.catch) p.catch(function () {});
        }
      });
      source.setAttribute('src', files[shown]);
      video.load();
    });
  });
})();
