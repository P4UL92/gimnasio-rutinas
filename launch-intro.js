(function () {
  'use strict';
  const intro = document.getElementById('launch-intro');
  let resolveReady;
  window.RendoIntroReady = new Promise(resolve => { resolveReady = resolve; });
  let seen = false;
  try { seen = sessionStorage.getItem('rendo_intro_seen_v1') === '1'; } catch (_) {}
  const reduce = document.documentElement.dataset.uiMotion === 'off' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!intro || typeof intro.showModal !== 'function' || reduce || seen || window.__TEST_MODE__) {
    resolveReady();
    return;
  }
  let finished = false, leaveTimer, endTimer, safetyTimer;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(leaveTimer); clearTimeout(endTimer); clearTimeout(safetyTimer);
    if (intro.open) intro.close();
    intro.hidden = true;
    resolveReady();
  };
  intro.addEventListener('close', finish, {once:true});
  intro.addEventListener('cancel', event => {event.preventDefault();finish();}, {once:true});
  document.getElementById('btn-skip-intro').addEventListener('click', finish);
  intro.querySelector('img').addEventListener('error', finish, {once:true});
  document.addEventListener('visibilitychange', () => {if(document.hidden) finish();}, {once:true});
  try {
    intro.hidden = false;
    intro.showModal();
    try { sessionStorage.setItem('rendo_intro_seen_v1', '1'); } catch (_) {}
    // Count the short reveal from a render opportunity, so parsing the app
    // cannot consume the animation before a slower device draws its logo.
    requestAnimationFrame(() => {
      if (finished) return;
      intro.classList.add('is-ready');
      leaveTimer = setTimeout(() => {intro.classList.add('is-leaving');}, 2300);
      endTimer = setTimeout(finish, 2500);
    });
    // Never rely on animationend or RAF to unlock the app.
    safetyTimer = setTimeout(finish, 4500);
  } catch (_) { finish(); }
})();
