/* Plays muted feature videos only while they are on screen. */
(function () {
  var vids = document.querySelectorAll("video[data-autoplay]");
  if (!vids.length || !("IntersectionObserver" in window)) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    });
  }, { threshold: 0.25 });
  vids.forEach(function (v) { if (reduce) v.controls = true; io.observe(v); });
})();
