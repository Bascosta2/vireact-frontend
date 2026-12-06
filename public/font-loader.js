// Font stylesheets are fetched as media="print" so they never block first paint; this switches each one on as
// soon as it has loaded. Kept in a file (not an inline onload) so the site's Content-Security-Policy can
// refuse every inline script.
(function () {
  var links = document.querySelectorAll('link[data-async-font]');
  for (var i = 0; i < links.length; i++) {
    (function (link) {
      var on = function () { link.media = 'all'; };
      if (link.sheet) on();
      else {
        link.addEventListener('load', on);
        link.addEventListener('error', on);
      }
    })(links[i]);
  }
})();
