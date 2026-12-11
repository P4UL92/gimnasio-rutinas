// Technical probe only. Does not request camera access or assess exercise form.
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');
const crypto=require('node:crypto');const assert=require('node:assert/strict');
const {chromium}=require('playwright');const tar=require('tar');
const directory=path.resolve(__dirname,'../.git/native-validation/pose-proof');
async function asset(file,url,algorithm,digest,encoding='hex'){
 const destination=path.join(directory,file);let bytes=fs.existsSync(destination)?fs.readFileSync(destination):null;
 const valid=b=>b&&crypto.createHash(algorithm).update(b).digest(encoding)===digest;
 if(!valid(bytes)){const response=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error(file+': HTTP '+response.status);bytes=Buffer.from(await response.arrayBuffer());assert.ok(valid(bytes),'Checksum '+file);fs.writeFileSync(destination,bytes);}
 return destination;
}
async function main(){
 fs.mkdirSync(directory,{recursive:true});
 const archive=await asset('mediapipe-tasks-vision-1.3.0.tgz','https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.3.0.tgz','sha512','o6WLaHNBATRfbPJxK/gtsE8qpl4FWyyXNnDBERwRWymZ7Ep+/IcDdvj9hq0OYxotTgW1g8c2HCPRJwkFRVD1qA==','base64');
 await tar.x({file:archive,cwd:directory,filter:name=>name.startsWith('package/')&&!name.split('/').includes('..')&&!path.isAbsolute(name)});
 await asset('pose.task','https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task','sha256','59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a');
 await asset('pose.jpg','https://storage.googleapis.com/mediapipe-assets/pose.jpg','sha256','c8a830ed683c0276d713dd5aeda28f415f10cd6291972084a40d0d8b934ed62b');
 const server=http.createServer((request,response)=>{
  let filename;try{filename=path.resolve(directory,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));const relative=path.relative(directory,filename);if(relative.startsWith('..')||path.isAbsolute(relative)||!fs.statSync(filename).isFile())throw Error();}catch(_){response.writeHead(404).end();return;}
  response.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.jpg':'image/jpeg'})[path.extname(filename)]||'text/plain');fs.createReadStream(filename).pipe(response);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch();const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/pose.jpg`);
  const report=await page.evaluate(async()=>{
   const {PoseLandmarker,FilesetResolver}=await import('/package/vision_bundle.mjs');
   const files=await FilesetResolver.forVisionTasks('/package/wasm');const start=performance.now();
   const task=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1});
   const loadMs=performance.now()-start;const img=new Image();img.src='/pose.jpg';await img.decode();const frames=[];
   try{for(let i=0;i<30;i++){const t=performance.now();const result=task.detectForVideo(img,t);frames.push({ms:performance.now()-t,poses:result.landmarks.length,landmarks:result.landmarks[0]?.length||0});}}finally{task.close();}
   const timings=frames.slice(1).map(frame=>frame.ms).sort((a,b)=>a-b);
   return {sdk:'@mediapipe/tasks-vision 1.3.0',backend:'CPU/WASM',browser:navigator.userAgent,loadMs,input:{width:img.width,height:img.height,source:'Google mediapipe-assets/pose.jpg',type:'Una fotografía estática repetida, sin cámara ni movimiento real'},frames,summary:{frames:frames.length,detectedFrames:frames.filter(f=>f.poses>0&&f.landmarks===33).length,medianMs:timings[Math.floor(timings.length/2)],p95Ms:timings[Math.ceil(timings.length*.95)-1]},scope:'Prueba técnica en navegador de escritorio; no valida FPS Android, cámara real, precisión biomecánica ni conteo de repeticiones.'};
  });
  assert.equal(report.summary.detectedFrames,30);fs.writeFileSync(path.join(directory,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({summary:report.summary,scope:report.scope},null,2));
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
