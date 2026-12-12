const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const engine=require('../technique-engine.js'),framing=require('../technique-framing.js'),{pose,range}=require('./technique_fixtures.cjs');
for(const profile of Object.values(engine.MODES).filter(p=>p.metric!=='shrug'&&!p.cues.includes('head'))){
 for(const value of Object.values(range(profile))){
  const points=pose(profile,value),clean=framing.bodyOnly(points),side=profile.unilateral?'left':'auto';
  assert.ok(clean.slice(0,11).every(p=>p.x===0&&p.y===0&&p.visibility===0&&p.presence===0));
  const a=engine.measure(profile.id,points,1,side),b=engine.measure(profile.id,clean,1,side);
  assert.equal(b.value,a.value,profile.id+' does not depend on inferred facial points');
  assert.notEqual(points[0].x,0,'Input is not mutated');
 }
}
// Synthetic detector output tests association and clipping, not recognition.
const points=pose(engine.MODES['dumbbell-shrug'],40);points[0]={x:.5,y:.15,visibility:.99,presence:.99};
const crop={x:0,y:0,width:640,height:640,outputWidth:640,outputHeight:640};
const face={boundingBox:{originX:220,originY:30,width:200,height:160},categories:[{score:.95}],keypoints:[{x:.45,y:.1},{x:.55,y:.1},{x:.5,y:.15},{x:.5,y:.21},{x:.35,y:.15},{x:.65,y:.15}]};
assert.equal(framing.verifyHead(points,640,640,crop,[face]).headVerified,true);
for(const detections of [[],[face,face],[{...face,boundingBox:{...face.boundingBox,originY:-1}}],[{...face,categories:[{score:.5}]}],[{...face,boundingBox:{originX:450,originY:300,width:100,height:100}}]]){
 const result=framing.verifyHead(points,640,640,crop,detections);assert.equal(result.headVerified,false);assert.ok(result.points.slice(0,11).every(p=>p.visibility===0));
}
const h=engine.createTracker('dumbbell-shrug');for(let i=0;i<12;i++)h.process({timestamp:i*100,width:640,height:640,poseCount:1,points,headVerified:false});
assert.equal(h.summary().calibrated,false);assert.deepEqual(h.summary().observations,[]);
const observedHead=framing.verifyHead(points,640,640,crop,[face]);
for(let i=12;i<24;i++)h.process({timestamp:i*100,width:640,height:640,poseCount:1,points:observedHead.points,headVerified:true});
assert.equal(h.summary().calibrated,true);
const lost=h.process({timestamp:2400,width:640,height:640,poseCount:1,points,headVerified:false});
assert.equal(lost.angle,null);assert.equal(lost.cue,null);assert.equal(h.summary().calibrated,false,'No stale head calibration or correction survives verification loss');
async function realWorker(){
 const {chromium}=require('playwright'),{createServer}=require('./serve.cjs');
 const file=path.resolve('.git/native-validation/real-motion/face-positive-control.jpg');fs.mkdirSync(path.dirname(file),{recursive:true});
 if(!fs.existsSync(file)){const response=await fetch('https://storage.googleapis.com/mediapipe-assets/portrait.jpg',{signal:AbortSignal.timeout(30000)});assert.ok(response.ok);fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()));}
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),'a6f11efaa834706db23f275b6115058fa87fc7f14362681e6abe14e82749de3e');
 const app=createServer(),server=http.createServer((req,res)=>{if(req.url==='/__head-test/portrait.jpg'){res.setHeader('Content-Type','image/jpeg');res.end(fs.readFileSync(file));}else app.emit('request',req,res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch();const page=await browser.newPage();await page.addInitScript(()=>window.__TEST_MODE__=true);await page.goto('http://127.0.0.1:'+server.address().port);
  const results=await page.evaluate(async()=>{
   const img=new Image();img.src='/__head-test/portrait.jpg';await img.decode();
   const results=[];
   for(const verifyHead of [false,true]){
    const worker=new Worker('./technique-worker.js',{type:'module'});let pending;
    worker.onmessage=e=>e.data.type==='error'?pending.reject(Error(e.data.message)):pending.resolve(e.data);worker.onerror=e=>pending.reject(Error(e.message));
    const send=data=>new Promise((resolve,reject)=>{pending={resolve,reject};worker.postMessage(data,data.bitmap?[data.bitmap]:[]);});
    try{await send({type:'init',verifyHead});for(const cropped of [false,true]){
     const bitmap=cropped?await createImageBitmap(img,0,360,img.naturalWidth,img.naturalHeight-360,{resizeWidth:640,resizeHeight:518}):await createImageBitmap(img,{resizeWidth:512,resizeHeight:640});
     const result=await send({type:'frame',bitmap,timestamp:cropped?200:100});results.push({verifyHead,cropped,...result});
    }}finally{worker.terminate();}
   }return results;
  });
  for(const r of results.filter(r=>!r.verifyHead||r.cropped)){assert.equal(r.headVerified,false);assert.ok(r.points.slice(0,11).every(p=>p.visibility===0&&p.presence===0&&p.x===0&&p.y===0),'No guessed head data leaves the worker');}
  const positive=results.find(r=>r.verifyHead&&!r.cropped);assert.equal(positive.poseCount,1);assert.equal(positive.headVerified,true,'Two-model pipeline can confirm a visible frontal head');assert.ok([0,7,8].every(i=>positive.points[i].visibility>=.65));
  console.log('PASS: independent frontal-head control, cropped-head rejection, no facial coordinates in body mode, head-dependent gate and unchanged body geometry.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
realWorker().catch(error=>{console.error(error);process.exitCode=1;});
