const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const callbacks = {};
let minimized = 0;
const writes = [], shares = [];
const dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), { url: 'https://localhost', runScripts: 'outside-only' });
const w = dom.window;
w.TextEncoder = TextEncoder;
w.__TEST_MODE__ = true;
w.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
w.HTMLDialogElement.prototype.close = function(value) { this.returnValue = value; this.open = false; this.dispatchEvent(new w.Event('close')); };
w.Capacitor = { isNativePlatform: () => true, registerPlugin: name => name === 'Filesystem' ? {
  async writeFile(options) { writes.push(options); return { uri: 'file:///cache/' + options.path }; },
  async stat({path}) { const file=writes.findLast(x=>x.path===path);return {size:Buffer.from(file.data,file.encoding==='utf8'?'utf8':'base64').length}; }
} : name === 'Share' ? {
  async share(options) { shares.push(options); return {}; }
} : ({
  addListener(name, callback) { callbacks[name] = callback; return Promise.resolve({ remove() {} }); },
  minimizeApp() { minimized++; return Promise.resolve(); }
}) };
if (process.argv.includes('--legacy')) {
  w.Capacitor.Plugins = Object.fromEntries(['App','Filesystem','Share'].map(name=>[name,w.Capacitor.registerPlugin(name)]));
  delete w.Capacitor.registerPlugin;
}
for (const file of ['routines-data.js', 'visual-engine.js', 'app.js']) w.eval(fs.readFileSync(file, 'utf8'));
const app = w.GymApp;
assert.equal(typeof callbacks.backButton, 'function');
assert.equal(typeof callbacks.appStateChange, 'function');
app.saveUserProfile({ name: 'Ana', gender: 'female', weightKg: 65, age: 30, heightCm: 165, daysPerWeek: 6 });
app.selectDay('lunes'); app.startDayWorkoutSession('lunes', 0);
let timestamp = Date.now(); w.Date.now = () => timestamp;
app.resetSessionStopwatch(); app.startSessionStopwatch(); timestamp += 12000;
callbacks.appStateChange({ isActive: false });
assert.equal(app.getStopwatchElapsedMs(), 12000, 'Guardar duración al pasar a segundo plano');
timestamp += 5000;
assert.equal(app.getStopwatchElapsedMs(), 12000, 'El cronómetro se conserva pausado al volver');
app.selectDay('martes');
assert.equal(w.document.getElementById('focus-stopwatch-display').textContent, '00:00:00');
app.selectDay('lunes');
assert.equal(w.document.getElementById('focus-stopwatch-display').textContent, '00:00:12', 'Restaurar también los dígitos visibles al volver al día');
const original = JSON.stringify(app.getState().schedule.lunes);
w.document.getElementById('btn-add-exercise').click();
w.document.getElementById('edit-exercise-name').value = 'No guardar';
callbacks.backButton();
assert.equal(w.document.getElementById('exercise-dialog').open, false);
assert.equal(JSON.stringify(app.getState().schedule.lunes), original, 'Atrás cancela la edición');
callbacks.backButton(); assert.equal(app.getState().activeScreen, 'plan');
callbacks.backButton(); assert.equal(app.getState().activeScreen, 'home');
callbacks.backButton(); assert.equal(minimized, 1, 'En inicio, Atrás minimiza la app');
const saved = JSON.parse(w.localStorage.getItem('gym_rutinas_pro_state_v1'));
assert.equal(saved.sessionStopwatchByDay.lunes.elapsedMs, 12000);
(async () => {
  w.document.getElementById('btn-export-json').click();
  w.document.getElementById('btn-export-csv').click();
  w.document.getElementById('share-card-canvas').toDataURL = () => 'data:image/png;base64,' + fs.readFileSync('assets/icons/icon-192.png').toString('base64');
  w.document.getElementById('btn-download-share-card').click();
  const deadline = Date.now() + 10000;
  while (shares.length < 3 && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(writes.length, 3);
  assert.equal(shares.length, 3);
  assert.ok(writes.every(x => x.directory === 'CACHE' && x.recursive === true));
  const backup = writes.find(x => x.path.endsWith('.json'));
  assert.equal(backup.encoding, 'utf8');
  assert.equal(JSON.parse(backup.data).userProfile.username, 'Ana');
  assert.ok(writes.find(x => x.path.endsWith('.csv')).data.includes('Fecha Exportacion'));
  assert.equal(Buffer.from(writes.find(x => x.path.endsWith('.png')).data, 'base64').subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  console.log('PASS: eventos nativos, Atrás, persistencia en segundo plano y archivos JSON/CSV/PNG preparados para el selector Android.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => dom.window.close());
