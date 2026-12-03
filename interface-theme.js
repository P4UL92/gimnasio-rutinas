(function () {
  'use strict';
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem('gym_interface_preferences_v1') || '{}') || {}; } catch (_) {}
  const systemDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = ['light', 'dark'].includes(preferences.theme) ? preferences.theme : (systemDark ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.palette = ['green', 'blue', 'purple', 'coral'].includes(preferences.palette) ? preferences.palette : 'green';
  document.documentElement.dataset.uiMotion = preferences.motion === false ? 'off' : 'on';
  document.documentElement.style.colorScheme = theme;
})();
