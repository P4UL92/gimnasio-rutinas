// Paired replay: reuse identical real MediaPipe detections, never interpolate
// or synthesize movement. Baseline sources must be captured before editing.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.git/native-validation/real-motion');
const current=require('../technique-engine.js'),visual=require('../visual-engine.js');
const baselineCommit=process.env.RENDO_MOTION_BASELINE||'6bf7c63';
if(!/^[a-f0-9]{7,40}$/.test(baselineCommit))throw Error('Invalid baseline commit');
const previous=name=>execFileSync('git',['show',baselineCommit+':technique-'+name+'.js'],{cwd:root,encoding:'utf8'});
function load(code,dependency){const sandbox={module:{exports:{}},require:()=>dependency};vm.runInNewContext(code,sandbox);return sandbox.module.exports;}
const oldCatalog=load(previous('catalog'),visual),baseline=load(previous('engine'),oldCatalog);
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const manifest=require('./real-motion-sources.json');
const report={date:'2026-12-11',baselineCommit,method:'Identical real detected landmarks, raw clip timing, no static calibration pre-roll, no interpolated motion',clinicalValidation:false,correctnessLabels:'Non-expert visual inspection of coverage and geometric invariants; demonstration clips are not expert good/bad labels',sourceHashes:{baselineEngine:sha(previous('engine')),baselineCatalog:sha(previous('catalog')),currentEngine:sha(fs.readFileSync(path.join(root,'technique-engine.js'))),currentCatalog:sha(fs.readFileSync(path.join(root,'technique-catalog.js')))},videos:[]};
for(const s of manifest.sources){
 if(s.excludedFromEvaluation)continue;
 const file=path.join(dir,s.id+'-trace.json');if(!fs.existsSync(file))continue;
 const trace=JSON.parse(fs.readFileSync(file));const metrics={};
 for(const [name,engine]of [['baseline',baseline],['corrected',current]]){
  const tracker=engine.createTracker(s.profile,{side:s.side||'auto'});let tracked=0,measurable=0,mirrorDiscrepancies=0;const failures={};
  for(const f of trace.frames){
   const frame={...f,timestamp:Math.round(f.time*1000)},out=tracker.process(frame);
   if(out.tracking)tracked++;else failures[out.message]=(failures[out.message]||0)+1;
   const a=engine.measure(s.profile,f.points,f.width/f.height,s.side||'auto');
   const b=engine.measure(s.profile,f.points.map(p=>({...p,x:1-p.x})),f.width/f.height,s.side||'auto');
   if(Number.isFinite(a.value)){measurable++;if(!Number.isFinite(b.value)||Math.abs(a.value-b.value)>1e-6)mirrorDiscrepancies++;}
  }
  metrics[name]={trackedFrames:tracked,measurableFrames:measurable,mirrorDiscrepancies,failures,summary:tracker.summary()};
 }
 report.videos.push({id:s.id,profile:s.profile,parentSource:s.parentSource||null,segment:s.segmentOnly?{start:s.start,end:s.end}:null,sourcePage:s.sourcePage,sourceSha256:s.sha256,frames:trace.frames.length,onePersonFrames:trace.frames.filter(f=>f.poseCount===1).length,framingControl:s.expectedTracking===false?{expectedTracking:false,trackingExpectationMet:metrics.corrected.trackedFrames===0,noCalibratedAutomaticAdvice:!metrics.corrected.summary.calibrated&&metrics.corrected.summary.observations.length===0&&metrics.corrected.summary.repetitions===0}:null,...metrics});
}
report.detectorHashes={worker:sha(fs.readFileSync(path.join(root,'technique-worker.js'))),model:sha(fs.readFileSync(path.join(root,'assets/pose/pose_landmarker_lite.task')))};
report.visualAnnotations=require('./real-motion-annotations.json');
report.pendingSources=manifest.sources.filter(s=>!s.excludedFromEvaluation&&!report.videos.some(v=>v.id===s.id)).map(s=>s.id);
report.totals={evaluatedClips:report.videos.length,uniqueVideoFiles:new Set(report.videos.map(v=>v.sourceSha256)).size,frames:report.videos.reduce((n,v)=>n+v.frames,0),mirrorDiscrepanciesBefore:report.videos.reduce((n,v)=>n+v.baseline.mirrorDiscrepancies,0),mirrorDiscrepanciesAfter:report.videos.reduce((n,v)=>n+v.corrected.mirrorDiscrepancies,0)};
report.conclusion='This sample can expose geometric or eligibility bugs. Abstention and zero observations do not establish correction precision, recall or clinical safety. Natural demonstration footage often lacks the required stable initial hold. No accuracy percentage is claimed.';
const output=path.join(root,process.env.RENDO_MOTION_BASELINE?'docs/camara-maquinas-segmentos-2026-12-11.json':'docs/camara-videos-reales-2026-12-11.json');fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.videos.map(v=>({id:v.id,frames:v.frames,before:v.baseline.trackedFrames,after:v.corrected.trackedFrames,mirrorBefore:v.baseline.mirrorDiscrepancies,mirrorAfter:v.corrected.mirrorDiscrepancies,reps:v.corrected.summary.repetitions,calibrated:v.corrected.summary.calibrated}))));
