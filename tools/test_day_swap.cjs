const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const html = fs.readFileSync('index.html', 'utf8');
const key = 'gym_rutinas_pro_state_v1';
function load(saved) {
  const dom = new JSDOM(html, { url: 'http://localhost:8080', runScripts: 'outside-only' });
  const w = dom.window;
  w.__TEST_MODE__ = true;
  w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  w.HTMLDialogElement.prototype.close = function (value) { this.returnValue = value; this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
  if (saved) w.localStorage.setItem(key, saved);
  for (const file of ['routines-data.js', 'visual-engine.js', 'app.js']) w.eval(fs.readFileSync(file, 'utf8'));
  return dom;
}
const dom = load(), w = dom.window, app = w.GymApp, d = w.document;
app.restoreOriginalSchedule();
app.selectDay('lunes');
const select = d.getElementById('swap-target-day');
const label = id => [...select.options].find(option => option.value === id).textContent;
assert.equal(label('lunes'), 'Lunes · Espalda · Bíceps');
assert.equal(label('martes'), 'Martes · Pecho · Tríceps');
assert.equal(label('domingo'), 'Domingo · Descanso');
assert.equal([...select.options].find(option => option.value === 'lunes').disabled, true);
select.value = 'martes';
select.dispatchEvent(new w.Event('change'));
assert.match(d.getElementById('swap-day-preview').textContent, /Lunes · Espalda · Bíceps con Martes · Pecho · Tríceps/);
d.getElementById('btn-open-exception').click();
d.querySelector('input[value="swap_with_day"]').checked = true;
d.getElementById('exception-dialog').close('apply');
assert.equal(label('lunes'), 'Lunes · Pecho · Tríceps');
assert.equal(label('martes'), 'Martes · Espalda · Bíceps');
assert.equal(select.value, 'martes');
app.swapDays('martes', 'domingo');
assert.equal(label('martes'), 'Martes · Descanso');
assert.equal(label('domingo'), 'Domingo · Espalda · Bíceps');
app.selectDay('domingo');
assert.notEqual(select.value, 'domingo');
assert.equal([...select.options].find(option => option.value === 'domingo').disabled, true);
app.moveDayToSunday('viernes');
assert.equal(label('domingo'), 'Domingo · Espalda · Bíceps · Pecho · Brazos');
assert.equal(label('viernes'), 'Viernes · Descanso');
const saved = w.localStorage.getItem(key);
w.close();
const restored = load(saved), rd = restored.window.document;
const sunday = [...rd.getElementById('swap-target-day').options].find(option => option.value === 'domingo');
assert.equal(sunday.textContent, 'Domingo · Espalda · Bíceps · Pecho · Brazos');
restored.window.GymApp.restoreOriginalSchedule();
assert.equal([...rd.getElementById('swap-target-day').options].find(option => option.value === 'domingo').textContent, 'Domingo · Descanso');

// =========================================================================
// Nuevas verificaciones: bloqueo por descanso/día previo, recálculo armónico,
// habilitación de "Organizar este día" en descanso cambiado a entreno y viceversa
// =========================================================================
const rApp = restored.window.GymApp;

// 1. Bloqueo al intentar intercambiar un día ya completado (con mensaje del porqué)
rApp.restoreOriginalSchedule();
rApp.setSimulatedDay('martes');
rApp.selectDay('lunes');
for (const ex of rApp.getState().schedule.lunes.exercises) {
  ex.completedSets = Array.from({ length: Number(ex.sets) || 4 }, () => true);
}
rApp.logCurrentWorkoutSession({ customNote: 'Lunes completado' });

const completedSwapEval = rApp.evaluateDaySwap('lunes', 'martes');
assert.equal(completedSwapEval.canSwap, false, 'No debe permitir intercambiar un día ya completado');
assert.match(completedSwapEval.reason, /completado/i, 'Debe explicar que el día ya fue completado');
assert.equal(rApp.swapDays('lunes', 'martes'), false, 'swapDays debe retornar false al intentar intercambiar un día completado');

// 2. Bloqueo por músculo hecho el día anterior / falta de descanso (<48h)
// Lunes (Espalda · Bíceps) se completó ayer; hoy es Martes (Pecho · Tríceps).
// Intentar intercambiar Martes con Viernes (Espalda · Pecho · Brazos) debe prohibirse.
rApp.selectDay('martes');
const yesterdayMuscleConflict = rApp.evaluateDaySwap('martes', 'viernes');
assert.equal(yesterdayMuscleConflict.canSwap, false, 'Debe prohibir intercambiar un músculo por otro que ya se hizo el día anterior (<48h)');
assert.match(yesterdayMuscleConflict.reason, /48h|descanso|día anterior|reciente/i, 'Debe indicar el motivo de falta de descanso / músculo reciente');
assert.equal(rApp.swapDays('martes', 'viernes'), false, 'swapDays debe bloquear el intercambio si el músculo se entrenó ayer');

// Verificar en la UI del diálogo que muestra el porqué y deshabilita el botón de aplicar
rd.getElementById('btn-open-exception').click();
const rSwapRadio = rd.querySelector('input[value="swap_with_day"]');
rSwapRadio.checked = true;
rSwapRadio.dispatchEvent(new restored.window.Event('change'));
const rSelect = rd.getElementById('swap-target-day');
rSelect.value = 'viernes';
rSelect.dispatchEvent(new restored.window.Event('change'));
const rPreview = rd.getElementById('swap-day-preview');
assert.ok(rPreview.classList.contains('is-blocked'), 'La vista previa debe marcarse como bloqueada (.is-blocked)');
assert.match(rPreview.textContent, /48h|descanso|día anterior|reciente/i, 'La vista previa debe explicar el porqué del bloqueo');
assert.equal(rd.getElementById('btn-confirm-exception').disabled, true, 'El botón Aplicar Reprogramación debe deshabilitarse cuando el intercambio está bloqueado');
rd.getElementById('exception-dialog').close('cancel');

// 3. Recálculo automático armónico al intercambiar días no completados que colisionarían
rApp.restoreOriginalSchedule();
rApp.getState().history = [];
rApp.setSimulatedDay('lunes');
rApp.selectDay('lunes');
// Intercambiar Lunes (Espalda · Bíceps) con Jueves (Hombro · Abdomen) pondría Espalda en Jueves justo antes de Viernes (Torso/Espalda).
// El motor debe permitirlo recalculando los demás días pendientes sin repetir músculos seguidos.
const recalcSwapOk = rApp.swapDays('lunes', 'jueves');
assert.equal(recalcSwapOk, true, 'Debe permitir el intercambio recalculando días pendientes para evitar músculos seguidos');
const schedAfterRecalc = rApp.getState().schedule;
const daysOrder = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
for (let i = 0; i < daysOrder.length; i++) {
  const k1 = daysOrder[i];
  const k2 = daysOrder[(i + 1) % daysOrder.length];
  if (schedAfterRecalc[k1].exercises.length > 0 && schedAfterRecalc[k2].exercises.length > 0) {
    // Viernes (Torso) no debe quedar adyacente a Jueves (Espalda · Bíceps)
    const m1 = schedAfterRecalc[k1].muscleGroup.toLowerCase();
    const m2 = schedAfterRecalc[k2].muscleGroup.toLowerCase();
    assert.ok(!(m1.includes('espalda') && m2.includes('espalda')), `No deben quedar músculos de espalda seguidos entre ${k1} y ${k2}`);
    assert.ok(!(m1.includes('pierna') && m2.includes('pierna')), `No deben quedar músculos de pierna seguidos entre ${k1} y ${k2}`);
  }
}

// 4. Día de descanso cambiado a entrenamiento: habilitar "Organizar este día" en Domingo y en el nuevo descanso
rApp.restoreOriginalSchedule();
rApp.setSimulatedDay('jueves');
rApp.selectDay('jueves');
assert.equal(rApp.switchRestDayToToday(), true, 'switchRestDayToToday debe funcionar en Jueves');
assert.equal(rApp.getState().schedule.jueves.exercises.length, 0, 'Jueves debe quedar como día de descanso');
assert.ok(rApp.getState().schedule.domingo.exercises.length > 0, 'Domingo debe convertirse en día de entrenamiento');

// En Jueves (nuevo descanso cambiado desde entrenamiento), el usuario puede organizar/revertir si se equivocó
rApp.selectDay('jueves');
assert.equal(rd.getElementById('btn-open-exception').hidden, false, 'En un día cambiado a descanso debe habilitarse el botón para intercambiar/revertir');
assert.equal(rd.querySelector('.day-organize-menu').hidden, false, 'El menú Organizar este día debe permanecer visible en un día cambiado a descanso');

// En Domingo (el día de descanso que pasó a entrenamiento), también debe habilitarse Organizar este día para poder revertir si se equivocó
rApp.selectDay('domingo');
assert.equal(rd.getElementById('btn-open-exception').hidden, false, 'En Domingo cambiado a entrenamiento debe habilitarse #btn-open-exception');
assert.equal(rd.querySelector('.day-organize-menu').hidden, false, 'El menú Organizar este día debe estar visible en Domingo cuando tiene entrenamiento');

// Abrir el diálogo desde Domingo y confirmar que permite intercambiar de vuelta con Jueves (Descanso)
rd.getElementById('btn-open-exception').click();
assert.equal(rd.querySelector('input[value="swap_with_day"]').checked, true, 'En Domingo entrenando debe preseleccionar Intercambiar con otro día');
rd.getElementById('swap-target-day').value = 'jueves';
rd.getElementById('swap-target-day').dispatchEvent(new restored.window.Event('change'));
assert.equal(rd.getElementById('btn-confirm-exception').disabled, false, 'Debe permitir intercambiar Domingo de vuelta con Jueves (Descanso)');
rd.getElementById('exception-dialog').close('apply');
assert.equal(rApp.getState().schedule.domingo.exercises.length, 0, 'Domingo vuelve a ser Descanso tras corregir el error');
assert.ok(rApp.getState().schedule.jueves.exercises.length > 0, 'Jueves vuelve a tener entrenamiento tras corregir el error');

// 5. Verificar que cambiar descanso a hoy se bloquee si hoy ya fue completado
rApp.setSimulatedDay('jueves');
rApp.selectDay('jueves');
for (const ex of rApp.getState().schedule.jueves.exercises) {
  ex.completedSets = Array.from({ length: Number(ex.sets) || 4 }, () => true);
}
rApp.logCurrentWorkoutSession({ customNote: 'Jueves completado' });
assert.equal(rApp.switchRestDayToToday(), false, 'No debe permitir cambiar a día de descanso un día ya completado');

restored.window.close();
console.log('PASS: día y músculos actuales al intercambiar, resumen, descanso, rutinas fusionadas, bloqueo por recuperación, recálculo y reversión de descanso.');
