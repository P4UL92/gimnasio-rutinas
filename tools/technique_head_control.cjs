// Test-only public image. Never copied into application assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function portraitControl(){
 const file=path.resolve('.git/native-validation/real-motion/face-positive-control.jpg');
 if(!fs.existsSync(file)){const response=await fetch('https://storage.googleapis.com/mediapipe-assets/portrait.jpg',{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Frontal control HTTP '+response.status);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()));}
 const bytes=fs.readFileSync(file);if(crypto.createHash('sha256').update(bytes).digest('hex')!=='a6f11efaa834706db23f275b6115058fa87fc7f14362681e6abe14e82749de3e')throw Error('Frontal control checksum mismatch');return {file,bytes};
}
// Runs inside a browser/WebView, including the protected offline bundle.
async function headWorkerControl(dataUrl){
 const image=new Image();image.src=dataUrl;await image.decode();
 const worker=new Worker(new URL('./technique-worker.js',location.href),{type:'module'});let pending;
 worker.onmessage=e=>e.data.type==='error'?pending.reject(Error(e.data.message)):pending.resolve(e.data);worker.onerror=e=>pending.reject(Error(e.message));
 const send=data=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Head control timed out')),60000);pending={resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}};worker.postMessage(data,data.bitmap?[data.bitmap]:[]);});
 try{
  await send({type:'init',verifyHead:true});const results=[];
  for(const cropped of [false,true]){
   const bitmap=cropped?await createImageBitmap(image,0,360,image.naturalWidth,image.naturalHeight-360,{resizeWidth:640,resizeHeight:518}):await createImageBitmap(image,{resizeWidth:512,resizeHeight:640});
   const result=await send({type:'frame',bitmap,timestamp:cropped?200:100});results.push({cropped,poseCount:result.poseCount,headVerified:result.headVerified,headAnalysis:result.headAnalysis,headPoints:result.points.slice(0,11)});
  }return results;
 }finally{worker.terminate();}
}
function assertHeadControl(results){
 const assert=require('node:assert/strict');assert.equal(results.length,2);assert.equal(results[0].poseCount,1);assert.equal(results[0].headVerified,true);assert.ok([0,7,8].every(i=>results[0].headPoints[i].visibility>=.65));assert.equal(results[1].headVerified,false);assert.ok(results[1].headPoints.every(p=>p.x===0&&p.y===0&&p.visibility===0&&p.presence===0));
}
module.exports={portraitControl,headWorkerControl,assertHeadControl};
