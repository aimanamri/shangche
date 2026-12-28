// Sets the colours before the first paint, so a dark screen does not flash white.
(function () {
  var theme = 'auto';
  try { theme = localStorage.getItem('shangche.theme') || 'auto'; } catch (e) { /* private window */ }
  if (theme === 'auto') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  var h = new Date().getHours() + new Date().getMinutes() / 60;
  document.documentElement.dataset.sky = h >= 7 && h < 18 ? 'day' : (h >= 18 && h < 19.75) || (h >= 6 && h < 7) ? 'dusk' : 'night';
})();
