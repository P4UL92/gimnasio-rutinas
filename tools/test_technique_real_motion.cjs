const assert=require('node:assert/strict');
const engine=require('../technique-engine.js'),{pose,range}=require('./technique_fixtures.cjs');
const recorded=require('../research/real-motion-landmarks.json');
const mirror=points=>points.map(p=>({...p,x:1-p.x}));
for(const s of recorded.samples){
 const a=engine.measure(s.profile,s.points,s.width/s.height),b=engine.measure(s.profile,mirror(s.points),s.width/s.height);
 assert.ok(Number.isFinite(a.value),s.source+' original measurable');
 assert.ok(Math.abs(a.value-b.value)<1e-7,s.source+' mirror preserves metric');
 if(s.profile==='seated-cable-row'){
  assert.ok(a.arm<60,'Recorded low grip is below the former gate');
  const tracker=engine.createTracker(s.profile);for(let i=0;i<12;i++)tracker.process({...s,timestamp:i*100});
  assert.equal(tracker.summary().calibrated,true,'Recorded neutral row can calibrate when held (static replay, not a real motion count)');
 }
}
for(const profile of Object.values(engine.MODES).filter(p=>['wristSpread','kneeSpread','hipSide','shrug'].includes(p.metric))){
 const side=profile.unilateral?'left':'auto';
 for(const value of Object.values(range(profile))){
  const points=pose(profile,value),a=engine.measure(profile.id,points,1,side),b=engine.measure(profile.id,mirror(points),1,side);
  assert.ok(Number.isFinite(a.value)&&Number.isFinite(b.value),profile.id);
  assert.ok(Math.abs(a.value-b.value)<1e-7,profile.id+' body-relative direction');
  if(profile.metric==='shrug')assert.ok(Math.abs(a.headTilt-b.headTilt)<1e-7,'Mirror does not turn a level head into 180 degrees');
 }
}
for(const id of ['cable-hip-abduction','cable-hip-adduction']){
 const p=engine.MODES[id];if(!p)continue;const points=pose(p,15);points[24].visibility=.1;
 assert.ok(engine.measure(id,points,1,'left').reason,'Hip direction needs both visible hips');
}
const machines=require('../research/machine-motion-landmarks.json').samples;
for(const reflected of [false,true]){
 const frame=(sample,time)=>({...sample,points:reflected?mirror(sample.points):sample.points,timestamp:time});
 const hack=machines.find(s=>s.role==='hack-neutral-on-inclined-rail'),h=engine.createTracker(hack.profile);
 for(let i=0;i<12;i++)h.process(frame(hack,i*100));
 assert.equal(h.summary().calibrated,true,'Hack accepts an inclined machine rail, including mirrored input');
 const neutral=machines.find(s=>s.role==='press-neutral'),bad=machines.find(s=>s.role==='press-mislocalized-knee'),p=engine.createTracker(neutral.profile);
 for(let i=0;i<12;i++)p.process(frame(neutral,i*100));
 assert.equal(p.summary().calibrated,true);
 const rejected=p.process(frame(bad,1200));assert.equal(rejected.tracking,false);assert.equal(rejected.cue,null);assert.match(rejected.message,/proyección/);
 assert.equal(p.summary().repetitions,0);assert.ok(p.summary().estimatedAngleMin>150,'A mislocalized high-confidence knee does not contaminate the range');
 for(let i=13;i<25;i++)p.process(frame(neutral,i*100));
 assert.equal(p.summary().repetitions,0,'Recovering the neutral pose does not complete a lost cycle');
 assert.equal(p.summary().observations.length,0,'Tracking failure is not a technique correction');
}
const horizontalHack=engine.createTracker('hack-squat');
for(let i=0;i<12;i++){
 const points=pose(engine.MODES['hack-squat'],175).map(p=>({...p,x:1-p.y,y:p.x}));
 horizontalHack.process({timestamp:i*100,poseCount:1,width:480,height:480,points});
}
assert.equal(horizontalHack.summary().calibrated,false,'Hack gate still rejects a horizontal body');
console.log('PASS: recorded low-pulley and inclined Hack neutral frames, mirror invariance, machine knee quality rejection and recovery without false counts/corrections. No clinical accuracy claim.');
