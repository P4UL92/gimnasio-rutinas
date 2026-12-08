const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const visuals = require('../visual-engine');

const name = '\" onfocus=\"window.injected=1\"><img src=x onerror=\"window.injected=1\">';
const dom = new JSDOM(visuals.renderExerciseSprite({ name, spriteType: 'leg-press' }));
const frame = dom.window.document.querySelector('.exercise-sprite-box');
assert.ok(frame.getAttribute('aria-label').includes(name), 'El nombre debe conservarse como texto literal');
assert.equal(dom.window.document.querySelector('img,script,[onfocus],[onerror]'), null);
dom.window.close();

for (const malicious of ['=HYPERLINK("https://example.com")', '+SUM(1,2)', '-1+2', '@SUM(1)', '\t=1+2', '\r=1+2']) {
  const csv = visuals.generateCsvReportContent({ history: [{ sessionNote: malicious }] });
  assert.ok(csv.includes("'" + malicious.trim().replace(/"/g, '""')) || csv.includes("'" + malicious.trim()), malicious);
  assert.ok(!csv.includes(',='), 'El texto exportado no debe convertirse en fórmula');
}
const csv = visuals.generateCsvReportContent({ bodyMetrics: [{ weightKg: 70, fatPct: null, bicepsCm: null }] });
assert.ok(csv.includes(',70,,,'), 'Las medidas no registradas permanecen vacías y el peso sigue siendo numérico');
console.log('PASS: nombres de ejercicios como texto literal y CSV sin fórmulas ejecutables ni medidas ficticias.');
assert.equal(visuals.calculateE1RM('nivel',6,12),null,'No convertir un nivel de polea en kg');
assert.equal(visuals.calculateE1RM('corporal',0,12),null,'No asumir un peso corporal ficticio de 35 kg');
const analytics=visuals.computeAnalytics({lunes:{exercises:[{sets:4,reps:12,loadType:'nivel',loadValue:6,completedSets:[true,false,false,false]}]}},['lunes']);
assert.equal(analytics.completedWeeklyVolumeKg,0,'Sin cargas en kg no hay tonelaje conocido');
assert.equal(analytics.totalRepsDone,12,'Las repeticiones de poleas sí cuentan');
