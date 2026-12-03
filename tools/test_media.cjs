const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const v = require('../visual-engine');
const { INITIAL_SCHEDULE } = require('../routines-data');
const root = path.resolve(__dirname, '..');

// Captura el manifiesto real de caché sin ejecutar el service worker.
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const cached = vm.runInNewContext(sw.slice(0, sw.indexOf("self.addEventListener")) + '\nASSETS');
const cachedPaths = new Set(cached.map(p => p.replace(/^\.\//, '')));
for (const file of cachedPaths) {
  assert.ok(fs.existsSync(path.join(root, file)), `La caché no debe incluir recursos inexistentes: ${file}`);
}

const expectedWarmups = {
  lunes: ['scapular', 'dislocate', 'pulley-narrow-back', 'arm-elbow-curl'],
  martes: ['rotator', 'chest-open', 'tricep-pushdown', 'chest-press'],
  miercoles: ['hip-mobility', 'ankle-dorsi', 'glute-bridge', 'leg-press'],
  jueves: ['joint-circles', 'core-plank', 'ytw-scapular', 'shoulder-press'],
  viernes: ['scapular', 'dislocate', 'pulley-narrow-back', 'arm-elbow-curl'],
  sabado: ['hip-mobility', 'ankle-dorsi', 'glute-bridge', 'leg-press']
};
const used = new Set();
let exercises = 0, warmups = 0;
for (const [id, types] of Object.entries(expectedWarmups)) {
  const day = INITIAL_SCHEDULE[id];
  v.getWarmupProtocolForDay(day).forEach((step, index) => {
    const media = v.getWarmupStepVisual(step, day);
    assert.equal(media.type, types[index], `${id}: ${step.label}`);
    // El mismo paso no puede cambiar de imagen por el grupo muscular del día.
    if (!step.label.includes('primer ejercicio')) {
      const other = v.getWarmupStepVisual(step, { ...day, muscleGroup: 'Hombros · Pecho · Glúteo' });
      assert.equal(other.animUrl, media.animUrl);
    }
    used.add(media.animUrl);
    warmups++;
  });
  for (const exercise of day.exercises) {
    const media = v.getExerciseSpriteInfo(exercise);
    assert.ok(media.spriteUrl, `${id}: ${exercise.name} necesita referencia`);
    assert.ok(!v.renderExerciseSprite(exercise).includes('<svg'));
    used.add(media.spriteUrl);
    exercises++;
  }
}
for (const file of used) {
  assert.match(file, /\.(jpg|png|webp)$/);
  assert.ok(fs.existsSync(path.join(root, file)), `Debe existir ${file}`);
  assert.ok(cachedPaths.has(file), `Debe estar disponible sin conexión: ${file}`);
}
// Comprueba contenido binario y dimensiones: no basta renombrar un SVG a JPG.
function jpegDimensions(buffer) {
  assert.equal(buffer.readUInt16BE(0), 0xffd8, 'Debe ser un JPEG real');
  let offset = 2;
  while (offset < buffer.length) {
    assert.equal(buffer[offset], 0xff);
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return [buffer.readUInt16BE(offset + 7), buffer.readUInt16BE(offset + 5)];
    }
    offset += 2 + length;
  }
  throw Error('JPEG sin dimensiones');
}
const maleFiles = fs.readdirSync(path.join(root, 'assets/sprites/verified'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.jpg')).map(entry => entry.name).sort();
const femaleFiles = fs.readdirSync(path.join(root, 'assets/sprites/verified/female')).sort();
assert.deepEqual(femaleFiles, maleFiles, 'Cada lámina masculina necesita su equivalente femenino');
for (const file of maleFiles) {
  assert.deepEqual(jpegDimensions(fs.readFileSync(path.join(root, 'assets/sprites/verified', file))), [1536, 512]);
  const femalePath = `assets/sprites/verified/female/${file}`;
  const female = fs.readFileSync(path.join(root, femalePath));
  assert.deepEqual(jpegDimensions(female), [1536, 512]);
  assert.ok(cachedPaths.has(femalePath), `Debe estar disponible sin conexión: ${femalePath}`);
  assert.ok(!female.equals(fs.readFileSync(path.join(root, 'assets/sprites/verified', file))), 'La versión femenina debe ser una imagen propia');
}
const type = name => v.detectExerciseAnimationType({ name });
assert.equal(type('Prensa de piernas inclinada'), 'leg-press');
assert.equal(type('Press inclinado en máquina o mancuernas'), 'incline-chest-press');
assert.equal(type('Encogimientos de hombros'), 'dumbbell-shrug');
assert.equal(type('Curl femoral sentado en máquina'), 'seated-hamstring-curl');
assert.equal(type('Elevación de talones sentado'), 'seated-calf-raise');
assert.equal(type('Peso muerto rumano con mancuernas'), 'dumbbell-romanian-deadlift');
assert.equal(type('Movimiento personalizado desconocido'), null);
assert.equal(v.getExerciseSpriteInfo({ name: 'Movimiento desconocido' }).spriteUrl, '');
assert.equal(v.getExerciseSpriteInfo({ name: 'Elevaciones laterales en polea baja', equipment: 'Polea baja', categoryType: 'polea', spriteType: 'face-pull' }).spriteUrl, 'assets/sprites/verified/cable-lateral-raise.jpg');
assert.equal(v.getExerciseSpriteInfo({ name: 'Encogimientos con mancuernas', equipment: 'Mancuernas', categoryType: 'peso_libre', spriteType: 'face-pull' }).spriteUrl, v.EXERCISE_SPRITE_CATALOG['dumbbell-shrug'].spriteUrl);
assert.equal(v.EXERCISE_LIBRARY.length, 43);
assert.equal(new Set(v.EXERCISE_LIBRARY.map(e => e.spriteType)).size, 43);
for (const entry of v.EXERCISE_LIBRARY) {
  assert.equal(v.detectExerciseAnimationType(entry), entry.spriteType, entry.name);
  const media = v.getExerciseSpriteInfo(entry);
  assert.equal(media.row, 'single');
  assert.equal(media.frames, 3);
  assert.equal(media.spriteUrl, `assets/sprites/verified/${entry.spriteType}.jpg`);
  assert.ok(cachedPaths.has(media.spriteUrl));
  assert.ok(fs.existsSync(path.join(root, media.spriteUrl)));
}
assert.equal(maleFiles.length, 54 + v.ALTERNATIVE_MEDIA_DEFINITIONS.length);
for (const exercise of v.EXERCISE_LIBRARY) {
  for (const alternative of v.getExerciseAlternatives({ ...exercise, loadValue: 20 })) {
    for (const gender of ['male', 'female']) {
      const media = v.getExerciseSpriteInfo(alternative, gender);
      assert.ok(media.spriteUrl, `Falta referencia exacta: ${alternative.name} (${gender})`);
      assert.ok(fs.existsSync(path.join(root, media.spriteUrl)), `Falta archivo: ${media.spriteUrl}`);
      assert.ok(cachedPaths.has(media.spriteUrl), `Falta caché: ${media.spriteUrl}`);
    }
    assert.ok(Number.isFinite(alternative.loadValue), 'La carga alternativa debe ser un número');
  }
}
assert.equal(v.detectExerciseAnimationType({name:'Vuelos Posteriores en Máquina Pec Deck Inversa'}), 'rear-delt-shrugs');
console.log(`PASS: ${exercises} ejercicios de rutina, ${warmups} calentamientos, 43 fichas, alternativas exactas y ${maleFiles.length * 2} láminas JPEG para ambos perfiles verificadas.`);
