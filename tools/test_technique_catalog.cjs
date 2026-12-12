const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=require('../technique-engine.js'),visual=require('../visual-engine.js'),{pose,range}=require('./technique_fixtures.cjs');
const framing=require('../technique-framing.js');
const profiles=engine.MODES,training=Object.values(profiles).filter(p=>p.category==='training'),warmups=Object.values(profiles).filter(p=>p.category==='warmup');
assert.equal(training.length,82);assert.equal(warmups.length,11);
for(const id of Object.keys(visual.EXERCISE_SPRITE_CATALOG))assert.ok(profiles[id],id+' tiene perfil explícito');
for(const p of training){assert.equal(engine.resolveExercise({name:p.name}),p.id);assert.equal(engine.resolveExercise({spriteType:p.id,name:'Personalizado'}),p.id);}
assert.equal(engine.resolveExercise({name:'Curl femoral inventado con polea cuántica',spriteType:'auto'}),null,'No hereda un perfil por palabras sueltas');
for(const name of ['Curl femoral tumbado o sentado en máquina','Sentadilla Hack en máquina o Goblet','Elevaciones laterales en polea o mancuernas'])assert.equal(engine.resolveExercise({name,spriteType:'auto'}),null,'Una opción ambigua requiere elegir la variante exacta');
assert.equal(profiles['leg-press-calf-raise'].metric,'ankle');assert.equal(profiles['low-foot-leg-press'].metric,'knee');
assert.equal(profiles['quad-extension'].up,true);assert.equal(profiles['seated-hamstring-curl'].up,false);
for(const id of ['pulley-narrow-back','machine-wide-back','face-pull','romanian-deadlift','hack-squat'])assert.ok(!profiles[id].cues.includes('arm'),id+' no recibe una corrección de curl');
for(const id of ['romanian-deadlift','cable-pull-through','cable-crunch-abs'])assert.ok(!profiles[id].cues.includes('torso'),id+' no penaliza la flexión deliberada del torso');
assert.equal(profiles['rear-delt-shrugs'].family,'reverseFly','El nombre histórico de sprite no lo convierte en encogimiento');
const report=[];
function stream(profile){const tracker=engine.createTracker(profile.id,{side:profile.unilateral?'left':'auto'});let time=0;return {tracker,feed:(value,n=1,edit)=>{let result;for(let i=0;i<n;i++){const raw=pose(profile,value);edit?.(raw);const headVerified=profile.metric==='shrug'||profile.cues.includes('head'),points=headVerified?raw:framing.bodyOnly(raw);result=tracker.process({timestamp:time+=100,width:480,height:480,poseCount:1,points,headVerified});}return result;},blank:()=>tracker.process({timestamp:time+=1000,width:480,height:480,poseCount:0,points:[]})};}
for(const profile of [...training,...warmups]){
 assert.ok(profile.guide&&profile.setup&&profile.limits&&profile.metric);
 for(const cue of profile.cues)assert.ok(engine.CUES[cue]);
 if(profile.unilateral)assert.throws(()=>engine.createTracker(profile.id),/lado/);
 const {rest,peak}=range(profile),s=stream(profile);const initial=s.feed(rest,20);
 assert.ok(s.tracker.summary().calibrated,profile.id+' calibra: '+initial.message);
 if(profile.count!==false){
  for(let i=1;i<=12;i++)s.feed(rest+(peak-rest)*i/12);s.feed(peak,10);for(let i=1;i<=12;i++)s.feed(peak+(rest-peak)*i/12);s.feed(rest,10);
  assert.equal(s.tracker.summary().repetitions,1,profile.id+' ciclo visible completo');
  s.feed(rest,20);assert.equal(s.tracker.summary().repetitions,1,profile.id+' no cuenta una postura estática');
  const missing=stream(profile);missing.feed(rest,20);missing.feed(peak,15);missing.blank();missing.feed(rest,20);assert.equal(missing.tracker.summary().repetitions,0,profile.id+' no cuenta a través de oclusión');
 }else {s.feed(peak,30);assert.equal(s.tracker.summary().repetitions,0,profile.id+' no inventa conteos en observación parcial');}
 for(const o of s.tracker.summary().observations)assert.ok(profile.cues.includes(o.code));
 const occluded=pose(profile,rest);for(const p of occluded)p.visibility=.1;assert.equal(engine.measure(profile.id,occluded,1,profile.unilateral?'left':'auto').value,undefined);
 report.push({id:profile.id,name:profile.name,equipment:profile.equipment,family:profile.family,metric:profile.metric,view:profile.view,counted:profile.count!==false,cues:profile.cues,passed:true});
}
// Counterexamples: intentional motion in one exercise must not inherit a cue
// intended for another, even when the same joint is being tracked.
for(const id of ['pulley-narrow-back','machine-wide-back','face-pull']){const p=profiles[id],s=stream(p);s.feed(range(p).rest,20);const result=s.feed(110,12,points=>{for(const i of [13,14,15,16])points[i].x+=.1;});assert.notEqual(result.cue,'arm',id+' permite desplazar el brazo');}
const hinge=stream(profiles['romanian-deadlift']);hinge.feed(175,20);const forward=hinge.feed(110,15);assert.notEqual(forward.cue,'torso','Una bisagra deliberada no es balanceo del torso');
const kneeHinge=stream(profiles['romanian-deadlift']);kneeHinge.feed(175,20);assert.equal(kneeHinge.feed(115,15,points=>{points[27].x+=.2;points[28].x+=.2;points[27].y-=.12;points[28].y-=.12;}).cue,'knee');
const high=stream(profiles['high-cable-bicep-curl']);assert.equal(high.feed(170,20).cue,null,'Curl Hércules calibra brazos elevados sin exigir pegarlos al torso');
const wrongStart=engine.createTracker('pulley-narrow-back');for(let i=0;i<20;i++)wrongStart.process({timestamp:i*100,width:480,height:480,poseCount:1,points:pose(profiles['cable-bicep-curl'],170)});assert.equal(wrongStart.summary().calibrated,false,'Un brazo abajo de curl no calibra como un jalón con brazos arriba');
assert.deepEqual(range(profiles['dumbbell-pullover']),{rest:90,peak:160},'El pull-over en banco empieza perpendicular al torso, no con el brazo abajo');
const one=stream(profiles['cable-lateral-raise']);one.feed(0,20);one.feed(80,20,points=>{const still=pose(profiles['cable-lateral-raise'],0);for(const i of [13,15])points[i]=still[i];});one.feed(0,20);assert.equal(one.tracker.summary().repetitions,0,'No cuenta el brazo contrario al seleccionado');
const feet=stream(profiles['calf-raise']);feet.feed(85,20);const covered=feet.feed(115,15,p=>{p[29].visibility=.1;p[30].visibility=.1;});assert.equal(covered.tracking,false,'Sin talón visible no estima el ejercicio de gemelos');
for(const id of ['pec-deck-fly','hip-abductor','high-cable-bicep-curl']){const p=profiles[id],s=stream(p),{rest,peak}=range(p);s.feed(rest,20);s.feed(peak,20,points=>{const still=pose(p,rest);for(const i of id==='hip-abductor'?[25,27]:[13,15])points[i]=still[i];});s.feed(rest,20);assert.equal(s.tracker.summary().repetitions,0,id+' no cuenta un ciclo bilateral con un lado inmóvil');}
const out=path.resolve('.git/native-validation/technique');fs.mkdirSync(out,{recursive:true});const sha=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(file))).digest('hex');fs.writeFileSync(path.join(out,'catalog-report.json'),JSON.stringify({passed:true,input:'Synthetic projected landmarks, not human execution validation',sourceHashes:{catalog:sha('technique-catalog.js'),engine:sha('technique-engine.js')},counterexamplesPassed:true,profiles:report},null,2));
console.log('PASS: 82 ejercicios, 11 calentamientos, mapeo exacto, reglas permitidas, calibración, ciclos, postura estática, oclusiones y observación parcial. No acredita precisión biomecánica.');
