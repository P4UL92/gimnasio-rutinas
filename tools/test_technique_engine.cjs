const assert=require('node:assert/strict');const {createTracker,measure,MODES}=require('../technique-engine.js');
function pose(mode,angle,rightAngle=angle){
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:.95,presence:.95}));const set=(i,x,y)=>Object.assign(p[i],{x,y});set(0,.5,.07);
 if(mode==='lateral'){
  for(const [shoulder,elbow,wrist,hip,x,direction,a] of [[11,13,15,23,.35,-1,angle],[12,14,16,24,.65,1,rightAngle]]){const rad=a*Math.PI/180;set(shoulder,x,.25);set(hip,x,.5);set(elbow,x+direction*.14*Math.sin(rad),.25+.14*Math.cos(rad));set(wrist,x+direction*.28*Math.sin(rad),.25+.28*Math.cos(rad));}
 }else{
  set(11,.5,.25);set(12,.51,.25);set(23,.5,.5);set(24,.51,.5);set(13,.5,.42);set(14,.51,.42);const rad=angle*Math.PI/180;
  if(mode==='curl'){set(15,.5+.17*Math.sin(rad),.42-.17*Math.cos(rad));set(16,.51+.17*Math.sin(rad),.42-.17*Math.cos(rad));}
  else{set(25,.5,.68);set(26,.51,.68);set(27,.5+.2*Math.sin(rad),.68-.2*Math.cos(rad));set(28,.51+.2*Math.sin(rad),.68-.2*Math.cos(rad));}
 }
 return p;
}
function stream(mode){const tracker=createTracker(mode);let t=0;return {tracker,feed:(angle,n=1,edit)=>{let value;for(let i=0;i<n;i++){const points=pose(mode,angle);edit?.(points);value=tracker.process({timestamp:t+=100,width:480,height:480,poseCount:1,points});}return value;},blank:(n=1)=>{for(let i=0;i<n;i++)tracker.process({timestamp:t+=100,width:480,height:480,poseCount:0,points:[]});},frame:frame=>tracker.process({...frame,timestamp:t+=100})};}
for(const mode of ['curl','squat','lateral']){
 const s=stream(mode),rest=mode==='lateral'?0:175,peak=mode==='lateral'?85:mode==='curl'?50:90;
 s.feed(rest,15);for(let i=1;i<=10;i++)s.feed(rest+(peak-rest)*i/10);s.feed(peak,8);for(let i=1;i<=10;i++)s.feed(peak+(rest-peak)*i/10);s.feed(rest,8);
 assert.equal(s.tracker.summary().repetitions,1,mode+' cuenta un ciclo completo');assert.ok(s.tracker.summary().visibleSeconds>=3);
 s.feed(rest,20);assert.equal(s.tracker.summary().repetitions,1,'Una postura estática no añade repeticiones');
 const partial=stream(mode);partial.feed(rest,15);partial.feed(peak,10);partial.blank(12);partial.feed(rest,20);assert.equal(partial.tracker.summary().repetitions,0,'No cuenta una vuelta tras perder seguimiento');
 const mid=stream(mode);mid.feed(peak,20);mid.feed(rest,20);assert.equal(mid.tracker.summary().repetitions,0,'No cuenta al iniciar a mitad de gesto');
 console.log('PASS: ciclos, postura estática, pérdida y comienzo parcial '+mode);
}
const curl=stream('curl');curl.feed(175,15);const cue=curl.feed(110,10,p=>{for(const i of [11,12,13,14,15,16])p[i].x+=.08;});assert.equal(cue.cue,'torso');assert.ok(curl.tracker.summary().observations.some(o=>o.code==='torso'));
const raise=stream('lateral');raise.feed(0,15);const uneven=raise.feed(70,10,p=>{const other=pose('lateral',85,10);for(const i of [13,14,15,16])p[i]=other[i];});assert.equal(uneven.cue,'asymmetry');
const p=pose('lateral',0);assert.match(measure('curl',p,1).reason,/perfil/);
const unilateral=stream('lateral');unilateral.feed(0,15);unilateral.feed(90,15,points=>{const other=pose('lateral',90,40);for(const i of [14,16])points[i]=other[i];});unilateral.feed(0,20);assert.equal(unilateral.tracker.summary().repetitions,0,'Una elevación bilateral requiere el recorrido de ambos brazos');
const missing=stream('curl');assert.equal(missing.frame({width:480,height:480,poseCount:2,points:pose('curl',170)}).tracking,false);assert.equal(missing.tracker.summary().repetitions,0);
assert.throws(()=>createTracker('prensa'));assert.equal(measure('curl',[],1).angle,undefined);
console.log('PASS: señales sostenidas, vista incorrecta, varias personas y rechazo de movimientos no compatibles. No acredita validación clínica.');
module.exports={pose};
