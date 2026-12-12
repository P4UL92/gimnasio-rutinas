// A deliberately controlled static calibration pre-roll followed by real,
// unchanged recorded landmarks. Never combine these results with raw footage.
const fs=require('node:fs'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const current=require('../technique-engine.js'),visual=require('../visual-engine.js');
function old(name,dependency){const code=execFileSync('git',['show','7ce73f1:technique-'+name+'.js'],{encoding:'utf8'}),sandbox={module:{exports:{}},require:()=>dependency};vm.runInNewContext(code,sandbox);return sandbox.module.exports;}
const baseline=old('engine',old('catalog',visual)),rows=[];
for(const id of ['commons-press-segment','commons-hack-segment','commons-calf-segment']){
 const trace=JSON.parse(fs.readFileSync('.git/native-validation/real-motion/'+id+'-trace.json'));
 const result={id,calibrationFrameSeconds:trace.frames[0].time};
 for(const [name,engine]of [['baseline',baseline],['corrected',current]]){
  const tracker=engine.createTracker(trace.profile),rejected=[];let events=[],lastReps=0;
  for(let i=0;i<12;i++)tracker.process({...trace.frames[0],timestamp:i*100});
  const calibratedAfterStaticHold=tracker.summary().calibrated;
  for(const f of trace.frames){const output=tracker.process({...f,timestamp:1200+Math.round((f.time-trace.frames[0].time)*1000)});if(output.message.includes('proyección'))rejected.push(f.time);if(output.reps>lastReps){lastReps=output.reps;events.push({time:f.time,repetitions:lastReps});}}
  result[name]={calibratedAfterStaticHold,qualityRejectedFrames:rejected,events,summary:tracker.summary()};
 }
 rows.push(result);
}
fs.writeFileSync('docs/camara-maquinas-preroll-2026-12-11.json',JSON.stringify({baselineCommit:'7ce73f1',method:'Twelve copies of the first recorded frame at 100 ms intervals for static calibration, then unchanged real detections. This is a controlled replay, not raw-camera accuracy.',clinicalValidation:false,clips:rows},null,2)+'\n');
console.log(rows.map(r=>({id:r.id,rejected:r.corrected.qualityRejectedFrames.length,beforeMin:r.baseline.summary.estimatedAngleMin,afterMin:r.corrected.summary.estimatedAngleMin})));
