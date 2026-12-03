const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const v = require('../visual-engine');
const { INITIAL_SCHEDULE } = require('../routines-data');
const root = path.resolve(__dirname, '..');
const femaleUrl = url => url.replace('/verified/', '/verified/female/');
for (const exercise of v.EXERCISE_LIBRARY) {
  const male = v.getExerciseSpriteInfo(exercise);
  const female = v.getExerciseSpriteInfo(exercise, 'female');
  assert.equal(female.spriteUrl, femaleUrl(male.spriteUrl));
  assert.equal(female.frames, 3);
  assert.equal(female.row, male.row);
  assert.equal(v.getExerciseSpriteInfo(exercise, 'male').spriteUrl, male.spriteUrl);
  assert.equal(v.EXERCISE_SPRITE_CATALOG[exercise.spriteType].spriteUrl, male.spriteUrl, 'El catálogo compartido no debe cambiar al consultar otro perfil');
}
for (const day of Object.values(INITIAL_SCHEDULE)) {
  if (!day.exercises?.length) continue;
  for (const step of v.getWarmupProtocolForDay(day)) {
    const male = v.getWarmupStepVisual(step, day);
    const female = v.getWarmupStepVisual(step, day, 'female');
    assert.equal(female.animUrl, femaleUrl(male.animUrl));
    assert.equal(female.imgUrl, femaleUrl(male.imgUrl));
    assert.equal(female.type, male.type);
  }
}
for (const [key, male] of Object.entries(v.WARMUP_SPRITE_CATALOG)) {
  assert.equal(v.getWarmupStepVisual({ visualType: key }, {}, 'female').animUrl, femaleUrl(male.animUrl));
  assert.ok(!male.animUrl.includes('/female/'));
}
assert.equal(v.getExerciseSpriteInfo({ name: 'Desconocido' }, 'female').spriteUrl, '');
assert.equal(v.getWarmupStepVisual({ label: 'Desconocido' }, {}, 'female').animUrl, '');

const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
  url: 'http://localhost:8080/', runScripts: 'outside-only'
});
const { window } = dom;
window.__TEST_MODE__ = true;
window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
for (const file of ['routines-data.js', 'visual-engine.js', 'app.js']) window.eval(fs.readFileSync(path.join(root, file), 'utf8'));
const doc = window.document, app = window.GymApp;
const profile = { name: 'Prueba', gender: 'female', age: 30, weightKg: 65, heightCm: 165,
  fitnessLevel: 'beginner', primaryGoal: 'hypertrophy', daysPerWeek: 6, limitations: 'none' };
for (const gender of ['female', 'male', 'female']) {
  app.saveUserProfile({ ...profile, gender });
  app.selectDay('lunes');
  const expected = gender === 'female' ? /verified\/female\// : /verified\/(?!female\/)/;
  app.startDayWorkoutSession('lunes', 0);
  const frames = doc.querySelectorAll('#focus-sprite-stage .focus-sprite-frame');
  assert.ok(frames.length, 'El entrenamiento debe contener imágenes');
  for (const frame of frames) assert.match(frame.style.backgroundImage, expected);
  app.exitWorkoutScreen();
  app.openSpriteViewerDialog(app.getState().schedule.lunes.exercises[0]);
  assert.match(doc.getElementById('sprite-viewer-frame').style.backgroundImage, expected);
  doc.getElementById('sprite-viewer-dialog').close();
  doc.getElementById('btn-add-exercise').click();
  const choice = doc.getElementById('exercise-library-choice');
  choice.value = 'goblet-squat';
  choice.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.match(doc.querySelector('#exercise-library-preview .exercise-sprite-frame').style.backgroundImage, expected);
  doc.getElementById('exercise-library-preview').click();
  assert.match(doc.getElementById('sprite-viewer-frame').style.backgroundImage, expected);
  doc.getElementById('sprite-viewer-dialog').close();
  const dialog = doc.getElementById('exercise-dialog');
  dialog.returnValue = 'cancel'; dialog.close();
  app.getState().workoutWarmupCompletedByDay.lunes = false;
  app.startDayWorkoutSession('lunes', null);
  const warmup = doc.querySelector('#focus-warmup-exercises-list .warmup-sprite-frame');
  assert.ok(warmup);
  assert.match(warmup.style.backgroundImage, expected);
  app.exitWorkoutScreen();
}
assert.equal(doc.querySelectorAll('svg').length, 0);
dom.window.close();
console.log('PASS: 43 ejercicios, 11 calentamientos, aproximaciones y cambio de perfil en tarjetas, catálogo, visor y calentamiento.');
