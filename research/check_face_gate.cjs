// Research-only candidate gate. This model is NOT packaged into the app.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright'),{createServer}=require('../tools/serve.cjs');
const dir=path.resolve('.git/native-validation/real-motion');
const headCrop=process.argv.includes('--head-crop');
const sources=require('./real-motion-sources.json').sources;
const cases=[['wger-137',[1.05,1.55,2.05,3.05,4.05,5.05]],['commons-lat-pulldown',[.05,2.05,4.05,6.05,8.05,10.05,12.05,14.05,16.05]],['commons-hack-segment',[16.05,18.05,20.05,22.05,24.05,26.05]],['commons-press-segment',[52.05,54.45,56.05,58.05,60.05]]];
(async()=>{
 const modelPath=path.join(dir,'face-detector-research.tflite'),modelUrl='https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite';
 if(!fs.existsSync(modelPath)){const response=await fetch(modelUrl,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Face research model HTTP '+response.status);fs.writeFileSync(modelPath,Buffer.from(await response.arrayBuffer()));}
 if(require('node:crypto').createHash('sha256').update(fs.readFileSync(modelPath)).digest('hex')!=='b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f')throw Error('Research model checksum mismatch');
 const positivePath=path.join(dir,'face-positive-control.jpg');
 if(!fs.existsSync(positivePath)){const response=await fetch('https://storage.googleapis.com/mediapipe-assets/portrait.jpg',{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Frontal control HTTP '+response.status);fs.writeFileSync(positivePath,Buffer.from(await response.arrayBuffer()));}
 const app=createServer(),routes=new Map(cases.map(([id])=>['/research-video/'+id,path.join(dir,sources.find(s=>s.id===id).file)]));routes.set('/research-face-model',path.join(dir,'face-detector-research.tflite'));
 routes.set('/research-face-positive',path.join(dir,'face-positive-control.jpg'));
 const workerCode=`let detector;self.onmessage=async e=>{try{if(e.data.type==='init'){const{FaceDetector,FilesetResolver}=await import('/assets/pose/vision.js');const files=await FilesetResolver.forVisionTasks(new URL('/assets/pose',self.location.href).href,true);detector=await FaceDetector.createFromOptions(files,{baseOptions:{modelAssetPath:'/research-face-model',delegate:'CPU'},runningMode:'IMAGE',minDetectionConfidence:.6});self.postMessage({ready:true});}else{const bitmap=e.data.bitmap;try{self.postMessage({detections:detector.detect(bitmap).detections});}finally{bitmap.close();}}}catch(error){self.postMessage({error:String(error)});}};`;
 const server=http.createServer((req,res)=>{if(req.url==='/research-face-worker.js'){res.setHeader('Content-Type','text/javascript');res.end(workerCode);return;}const file=routes.get(req.url);if(!file)return app.emit('request',req,res);res.setHeader('Content-Type',file.endsWith('.mp4')?'video/mp4':file.endsWith('.webm')?'video/webm':'application/octet-stream');res.end(fs.readFileSync(file));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch();const page=await browser.newPage();await page.addInitScript(()=>window.__TEST_MODE__=true);await page.goto('http://127.0.0.1:'+server.address().port);
  const inputCases=cases.map(([id,times])=>{const trace=JSON.parse(fs.readFileSync(path.join(dir,id+'-trace.json')));return [id,times.map(time=>({time,points:trace.frames.find(f=>f.time===time)?.points||[]}))];});
  const result=await page.evaluate(async ({cases,headCrop})=>{
   const worker=new Worker('/research-face-worker.js',{type:'module'});let pending;
   worker.onmessage=e=>{e.data.error?pending.reject(Error(e.data.error)):pending.resolve(e.data);};worker.onerror=e=>pending.reject(Error(e.message));
   const send=data=>new Promise((resolve,reject)=>{pending={resolve,reject};worker.postMessage(data,data.bitmap?[data.bitmap]:[]);});await send({type:'init'});
   const results=[],positive=new Image();positive.src='/research-face-positive';await positive.decode();const positiveBitmap=await createImageBitmap(positive);const positiveResult=await send({type:'frame',bitmap:positiveBitmap});results.push({id:'frontal-image-pipeline-control',time:0,width:positive.naturalWidth,height:positive.naturalHeight,detections:positiveResult.detections});
   try{for(const [id,times]of cases){const video=document.createElement('video');video.muted=true;video.src='/research-video/'+id;document.body.append(video);await new Promise((r,j)=>{video.onloadeddata=r;video.onerror=j;});
    for(const sample of times){const {time,points}=sample;await new Promise(r=>{video.onseeked=r;video.currentTime=time;});let bitmap,crop=null;
     if(headCrop&&points.length===33){const w=video.videoWidth,h=video.videoHeight,torso=Math.hypot((points[12].x-points[24].x)*w,(points[12].y-points[24].y)*h),size=Math.min(w,h,Math.max(64,torso*.9)),x=Math.max(0,Math.min(w-size,points[0].x*w-size/2)),y=Math.max(0,Math.min(h-size,points[0].y*h-size/2));crop={x,y,size,videoWidth:w,videoHeight:h};bitmap=await createImageBitmap(video,x,y,size,size,{resizeWidth:256,resizeHeight:256});}
     else{const scale=Math.min(1,640/video.videoWidth,640/video.videoHeight);bitmap=await createImageBitmap(video,{resizeWidth:Math.round(video.videoWidth*scale),resizeHeight:Math.round(video.videoHeight*scale)});}
     const width=bitmap.width,height=bitmap.height;const {detections}=await send({type:'frame',bitmap});results.push({id,time,width,height,crop,detections});}
    video.removeAttribute('src');video.load();video.remove();
   }}finally{worker.terminate();}return results;
  },{cases:inputCases,headCrop});
  for(const r of result){if(r.id==='frontal-image-pipeline-control')continue;const trace=JSON.parse(fs.readFileSync(path.join(dir,r.id+'-trace.json'))),frame=trace.frames.find(f=>f.time===r.time),nose=frame?.points?.[0];r.poseNose=nose||null;r.matched=!!nose&&r.detections.some(d=>{const b=d.boundingBox,x=r.crop?(nose.x*r.crop.videoWidth-r.crop.x)/r.crop.size*r.width:nose.x*r.width,y=r.crop?(nose.y*r.crop.videoHeight-r.crop.y)/r.crop.size*r.height:nose.y*r.height;return x>=b.originX&&x<=b.originX+b.width&&y>=b.originY&&y<=b.originY+b.height;});}
  fs.writeFileSync(path.join(dir,headCrop?'face-gate-crop-research.json':'face-gate-research.json'),JSON.stringify({production:false,model:'BlazeFace short range float16',headCrop,threshold:.6,results:result},null,2));console.log(JSON.stringify(result.map(r=>({id:r.id,time:r.time,faces:r.detections.length,matched:r.matched}))));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
