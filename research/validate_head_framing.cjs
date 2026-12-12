const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const engine=require('../technique-engine.js'),framing=require('../technique-framing.js'),visual=require('../visual-engine.js');
const dir=path.resolve('.git/native-validation/real-motion');
function old(name,dependency){const context={module:{exports:{}},require:()=>dependency};vm.runInNewContext(execFileSync('git',['show','d794c94:technique-'+name+'.js'],{encoding:'utf8'}),context);return context.module.exports;}
const previous=old('engine',old('catalog',visual)),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=(id,suffix='')=>JSON.parse(fs.readFileSync(path.join(dir,id+suffix+'-trace.json')));
const noHead=points=>points.slice(0,11).every(p=>p.x===0&&p.y===0&&p.visibility===0&&p.presence===0);
const report={dateLocal:'2026-12-12',baselineCommit:'d794c94',passed:false,scope:'Unverified head coordinates and head-dependent corrections; body-profile geometry parity. No claim of general biomechanical accuracy.',sourceHashes:Object.fromEntries(['engine','catalog','worker','framing'].map(name=>[name,sha('technique-'+name+'.js')])),bodyGeometry:[],realWorker:[]};
for(const source of require('./real-motion-sources.json').sources){
 if(source.excludedFromEvaluation||!fs.existsSync(path.join(dir,source.id+'-trace.json'))||engine.MODES[source.profile].metric==='shrug')continue;
 const trace=read(source.id),a=previous.createTracker(source.profile),b=engine.createTracker(source.profile);let matched=0,maxDifference=0;
 for(const f of trace.frames){const timestamp=Math.round(f.time*1000),points=framing.bodyOnly(f.points);a.process({...f,timestamp});b.process({...f,points,timestamp,headVerified:false});assert.ok(noHead(points));const m=previous.measure(source.profile,f.points,f.width/f.height),n=engine.measure(source.profile,points,f.width/f.height);if(Number.isFinite(m.value)){assert.ok(Number.isFinite(n.value));maxDifference=Math.max(maxDifference,Math.abs(m.value-n.value));matched++;}}
 assert.ok(maxDifference<1e-7);assert.equal(b.summary().repetitions,a.summary().repetitions,source.id+' body count parity');assert.ok(b.summary().observations.every(o=>o.code!=='head'));
 report.bodyGeometry.push({id:source.id,frames:trace.frames.length,comparableMeasurements:matched,maxDifference,beforeRepetitions:a.summary().repetitions,afterRepetitions:b.summary().repetitions});
}
for(const id of ['commons-lat-pulldown','commons-hack-segment','wger-137']){
 const trace=read(id,'-head-v2');assert.ok(trace.frames.every(f=>f.headAnalysis==='not_used'&&!f.headVerified&&noHead(f.points)));
 if(id==='commons-lat-pulldown')assert.equal(trace.summary.repetitions,5);
 if(id==='commons-hack-segment')assert.equal(trace.summary.repetitions,2);
 report.realWorker.push({id,frames:trace.frames.length,headFramesEmitted:0,repetitions:trace.summary.repetitions,observations:trace.summary.observations});
}
const cropped=read('wger-137','-head-required-v2'),headTracker=engine.createTracker('dumbbell-shrug');
report.croppedBodyBefore={rawHeadOutputFrames:read('wger-137').frames.filter(f=>f.points.slice(0,11).some(p=>p.visibility>=.65&&p.presence>=.6)).length,description:'Prior worker sent these unverified facial coordinates before the UI tracking checks.'};
for(const f of cropped.frames){assert.equal(f.headAnalysis,'required');assert.equal(f.headVerified,false);assert.ok(noHead(f.points));const out=headTracker.process({...f,timestamp:Math.round(f.time*1000)});assert.equal(out.tracking,false);assert.equal(out.cue,null);}
assert.equal(headTracker.summary().repetitions,0);assert.deepEqual(headTracker.summary().observations,[]);
report.croppedHeadRequiredControl={frames:cropped.frames.length,headFramesEmitted:0,verifiedHeads:0,headObservations:0,description:'Same cropped pushdown footage with verifier forced on as a head-safety control, not labeled as a shrug execution.'};
const frontal=read('wger-129','-head-v2'),single=frontal.frames.filter(f=>f.poseCount===1);assert.ok(single.length>0);assert.ok(single.every(f=>f.headVerified&&[0,7,8].every(i=>f.points[i].visibility>=.65)));
report.frontalControl={id:'wger-129',frames:frontal.frames.length,singlePersonFrames:single.length,verifiedHeadFrames:single.filter(f=>f.headVerified).length,description:'Positive presence control only; not expert execution-quality labels.'};
report.passed=true;report.limits=['Body profiles deliberately do not estimate or draw head coordinates','Head-dependent modes require a current independent frontal detection and recalibrate on verification loss','Head inference is still probabilistic; no global technique-accuracy percentage or clinical certification','Videos and image controls remain research data outside the app'];
fs.writeFileSync('docs/camara-cabeza-recortada-2026-12-12.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,bodyClips:report.bodyGeometry.length,frontal:report.frontalControl,cropped:report.croppedHeadRequiredControl}));
