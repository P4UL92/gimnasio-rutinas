// Offline evaluation only: replay licensed human footage through the same
// production Worker and tracker. Videos and landmark traces stay outside www.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright');const {createServer}=require('../tools/serve.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.git/native-validation/real-motion');
const manifestPath=path.join(root,'research/real-motion-sources.json');
async function run(){
 const suffix=process.env.RENDO_TRACE_SUFFIX||'';if(!/^[a-zA-Z0-9-]*$/.test(suffix))throw Error('Invalid trace suffix');
 const fingerprints=Object.fromEntries(['engine','catalog','worker','framing'].map(name=>[name+'Sha256',crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'technique-'+name+'.js'))).digest('hex')]));
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));const selected=process.argv.slice(2);const sources=manifest.sources.filter(s=>!s.excludedFromEvaluation&&(!selected.length||selected.includes(s.id)));
 if(!sources.length)throw Error('No hay videos locales de las fuentes declaradas.');
 for(const s of sources){if(!s.sha256)throw Error('Falta checksum: '+s.id);const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,s.file))).digest('hex');if(hash!==s.sha256)throw Error('Video alterado: '+s.id);}
 const app=createServer(),files=new Map(sources.map(s=>['/__research/'+s.id,path.join(dir,s.file)]));
 const server=http.createServer((req,res)=>{const file=files.get(req.url?.split('?')[0]);if(!file)return app.emit('request',req,res);const stat=fs.statSync(file),range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');res.setHeader('Content-Type',file.endsWith('.webm')?'video/webm':'video/mp4');res.setHeader('Accept-Ranges','bytes');res.setHeader('Cache-Control','no-store');if(range){const start=+range[1],end=Math.min(stat.size-1,range[2]?+range[2]:stat.size-1);if(start>end||start>=stat.size){res.writeHead(416).end();return;}res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${stat.size}`,'Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);}else{res.writeHead(200,{'Content-Length':stat.size});fs.createReadStream(file).pipe(res);}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch();const page=await browser.newPage();await page.exposeFunction('realMotionProgress',data=>console.log(JSON.stringify({progress:data})));await page.addInitScript(()=>window.__TEST_MODE__=true);await page.goto('http://127.0.0.1:'+server.address().port);await page.evaluate(()=>GymApp.closeProfileOnboardingDialog());
  for(const source of sources){
   const result=await page.evaluate(async source=>{
    const video=document.createElement('video');video.muted=true;video.preload='auto';video.src='/__research/'+source.id;document.body.append(video);
    await realMotionProgress({id:source.id,stage:'loading'});
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Carga de video agotó tiempo: '+source.id)),20000);video.onloadeddata=()=>{clearTimeout(timer);resolve();};video.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo decodificar '+source.id));};});
    await realMotionProgress({id:source.id,stage:'decoded',duration:video.duration});
    const worker=new Worker(new URL('./technique-worker.js',location.href),{type:'module'});let pending;
    worker.onmessage=e=>{pending?.resolve(e.data);pending=null;};worker.onerror=e=>{pending?.reject(Error(e.message));pending=null;};
    const send=message=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Detector agotó tiempo')),60000);pending={resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}};worker.postMessage(message,message.bitmap?[message.bitmap]:[]);});
    const profile=RendoTechniqueEngine.MODES[source.profile],tracker=RendoTechniqueEngine.createTracker(source.profile,{side:source.side||'auto'}),frames=[];
    try{
     const init=await send({type:'init',verifyHead:source.forceHeadVerification||profile.metric==='shrug'||profile.cues.includes('head')});if(init.type!=='ready')throw Error(init.message);await realMotionProgress({id:source.id,stage:'detector-ready'});
     const duration=video.duration,start=source.start||0,end=Math.min(source.end||duration,duration),fps=source.fps||10;
     for(let time=start+.05;time<end-.02;time+=1/fps){
      await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Seek timeout')),10000);video.onseeked=()=>{clearTimeout(timer);resolve();};video.currentTime=time;});
      const scale=Math.min(1,640/video.videoWidth,640/video.videoHeight),bitmap=await createImageBitmap(video,{resizeWidth:Math.round(video.videoWidth*scale),resizeHeight:Math.round(video.videoHeight*scale)});
      const pose=await send({type:'frame',bitmap,timestamp:Math.round(time*1000)});if(pose.type==='error')throw Error(pose.message);
      const measured=RendoTechniqueEngine.measure(source.profile,pose.points,pose.width/pose.height,source.side||'auto'),output=tracker.process(pose);
      frames.push({time:Number(time.toFixed(3)),poseCount:pose.poseCount,points:pose.points,width:pose.width,height:pose.height,latencyMs:pose.latencyMs,headVerified:pose.headVerified,headAnalysis:pose.headAnalysis,measured,calibrated:tracker.summary().calibrated,output});
      if(frames.length%25===0)await realMotionProgress({id:source.id,frames:frames.length,time:Number(time.toFixed(2))});
     }
     return {source:source.id,profile:source.profile,video:{width:video.videoWidth,height:video.videoHeight,duration},fps,summary:tracker.summary(),statistics:{frames:frames.length,onePerson:frames.filter(f=>f.poseCount===1).length,trackable:frames.filter(f=>f.output.tracking).length,calibratedFrames:frames.filter(f=>f.calibrated).length,failures:Object.fromEntries([...new Set(frames.filter(f=>!f.output.tracking).map(f=>f.output.message))].map(reason=>[reason,frames.filter(f=>f.output.message===reason).length]))},frames};
    }finally{worker.terminate();video.removeAttribute('src');video.load();video.remove();}
   },{...source,forceHeadVerification:process.env.RENDO_FORCE_HEAD==='1'});
   Object.assign(result,fingerprints);
   fs.writeFileSync(path.join(dir,source.id+suffix+'-trace.json'),JSON.stringify(result));console.log(JSON.stringify({id:source.id,reps:result.summary.repetitions,observations:result.summary.observations,statistics:result.statistics,headVerifiedFrames:result.frames.filter(f=>f.headVerified).length}));
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
