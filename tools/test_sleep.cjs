const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync('index.html', 'utf8');
const storageKey = 'gym_rutinas_pro_state_v1';
function load(saved) {
  const dom = new JSDOM(html, { url: 'http://localhost:8080', runScripts: 'outside-only' });
  const w = dom.window;
  w.__TEST_MODE__ = true;
  if (saved) w.localStorage.setItem(storageKey, saved);
  for (const file of ['routines-data.js', 'visual-engine.js', 'app.js']) {
    w.eval(fs.readFileSync(file, 'utf8'));
  }
  return dom;
}

const dom = load();
const w = dom.window;
const input = w.document.getElementById('readiness-sleep-hours');
assert.equal(w.document.querySelector('[id*="google-sleep"]'), null);
assert.equal(w.document.querySelector('script[src*="sleep.js"],script[src*="sleep-config.js"],script[src*="accounts.google.com"]'), null);
for (const hours of [0, 2, 7.25, 24]) {
  input.value = String(hours);
  assert.equal(input.checkValidity(), true);
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.GymApp.getState().readiness.sleepHours, hours);
}
input.value = '6.75';
input.dispatchEvent(new w.Event('input', { bubbles: true }));
const saved = w.localStorage.getItem(storageKey);
dom.window.close();
const restored = load(saved);
assert.equal(restored.window.GymApp.getState().readiness.sleepHours, 6.75);
assert.equal(restored.window.document.getElementById('readiness-sleep-hours').value, '6.75');
restored.window.close();
console.log('PASS: sueño manual de 0 a 24 horas, persistencia y retirada de la conexión externa.');
