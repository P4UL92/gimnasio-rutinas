const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const sharp=require('sharp');
const {chromium}=require('playwright');const {createServer}=require('./serve.cjs');
const OUT=path.resolve('.git/native-validation/technique');
async function fixture(){
 fs.mkdirSync(OUT,{recursive:true});
 const source=path.resolve('.git/native-validation/pose-proof/pose.jpg');
 if(!fs.existsSync(source)){
  const response=await fetch('https://storage.googleapis.com/mediapipe-assets/pose.jpg');assert.ok(response.ok);
  fs.mkdirSync(path.dirname(source),{recursive:true});fs.writeFileSync(source,Buffer.from(await response.arrayBuffer()));
 }
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(source)).digest('hex'),'c8a830ed683c0276d713dd5aeda28f415f10cd6291972084a40d0d8b934ed62b');
 const w=640,h=480,rgb=await sharp(source).resize(w,h,{fit:'contain',background:'white'}).removeAlpha().raw().toBuffer();
 const yuv=Buffer.alloc(w*h*3/2);const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*3,r=rgb[i],g=rgb[i+1],b=rgb[i+2];yuv[y*w+x]=clamp(16+.257*r+.504*g+.098*b);
  if(!(x%2)&&!(y%2)){let u=0,v=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const j=((y+dy)*w+x+dx)*3;u+=128-.148*rgb[j]-.291*rgb[j+1]+.439*rgb[j+2];v+=128+.439*rgb[j]-.368*rgb[j+1]-.071*rgb[j+2];}const c=(y/2)*(w/2)+x/2;yuv[w*h+c]=clamp(u/4);yuv[w*h+w*h/4+c]=clamp(v/4);}
 }
 const file=path.join(OUT,'static-pose.y4m');const fd=fs.openSync(file,'w');try{fs.writeSync(fd,`YUV4MPEG2 W${w} H${h} F10:1 Ip A1:1 C420jpeg\n`);for(let i=0;i<30;i++){fs.writeSync(fd,'FRAME\n');fs.writeSync(fd,yuv);}}finally{fs.closeSync(fd);}return file;
}
function instrumentation(){
 window.__TEST_MODE__=true;window.__cameraStreams=[];window.__poseFrames=[];window.__workerActive=0;
 const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async options=>{window.__cameraOptions=options;const stream=await get(options);window.__cameraStreams.push(stream);return stream;};
 const Original=Worker;window.Worker=class extends Original{constructor(...args){super(...args);window.__workerActive++;this.live=true;this.addEventListener('message',e=>{if(e.data.type==='pose')window.__poseFrames.push({count:e.data.poseCount,points:e.data.points.length});});}terminate(){if(this.live){this.live=false;window.__workerActive--;}super.terminate();}};
}
async function run(){
 const file=await fixture(),server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',`--use-file-for-fake-video-capture=${file}`]});
  const context=await browser.newContext({viewport:{width:390,height:844}});await context.addInitScript(instrumentation);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const base=`http://127.0.0.1:${server.address().port}`;
  await page.goto(base);await page.evaluate(()=>{GymApp.closeProfileOnboardingDialog();GymApp.switchAppScreen('coach');RendoTechnique.open();});
  assert.equal(await page.locator('#technique-start').isDisabled(),true);assert.equal(await page.evaluate(()=>__cameraStreams.length),0);
  const coverage=await page.evaluate(()=>({training:Object.values(RendoTechniqueEngine.MODES).filter(p=>p.category==='training').length,warmups:Object.values(RendoTechniqueEngine.MODES).filter(p=>p.category==='warmup').length}));assert.deepEqual(coverage,{training:82,warmups:11});
  await page.locator('#technique-search').fill('polea');assert.ok(await page.locator('#technique-mode option').count()>10);await page.locator('#technique-search').fill('');
  for(const id of await page.evaluate(()=>Object.keys(RendoTechniqueEngine.MODES))){await page.locator('#technique-mode').selectOption(id);const data=await page.evaluate(()=>({guide:document.getElementById('technique-guide').textContent,capability:document.getElementById('technique-capability').textContent,sideHidden:document.getElementById('technique-side-label').hidden,profile:RendoTechniqueEngine.MODES[document.getElementById('technique-mode').value],src:document.getElementById('technique-reference-image').getAttribute('src')}));assert.ok(data.guide.includes(data.profile.equipment));assert.equal(data.sideHidden,!data.profile.unilateral);if(data.profile.count===false)assert.match(data.capability,/sin conteo/);if(data.profile.category==='warmup')assert.match(data.src,/warmup-/);}
  await page.locator('#technique-mode').selectOption('cable-lateral-raise');await page.locator('#technique-consent').check();assert.equal(await page.locator('#technique-start').isDisabled(),true);await page.locator('#technique-side').selectOption('left');assert.equal(await page.locator('#technique-start').isDisabled(),false);await page.locator('#technique-consent').uncheck();
  await page.locator('#technique-mode').selectOption('lateral');assert.equal(await page.locator('#technique-start').isDisabled(),true);
  await page.locator('#technique-consent').check();await page.locator('#technique-start').click();
  await page.waitForFunction(()=>__poseFrames.some(f=>f.count===1&&f.points===33),null,{timeout:60000});
  assert.equal(await page.evaluate(()=>__cameraOptions.audio),false);assert.equal(await page.locator('#technique-reps').textContent(),'0');
  assert.equal(await page.locator('#technique-camera-indicator').isVisible(),true);
  await page.screenshot({path:path.join(OUT,'camera-phone.png')});
  async function stopped(){await page.waitForFunction(()=>__workerActive===0&&__cameraStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))&&!document.getElementById('technique-video').srcObject);}
  await page.locator('#technique-stop').click();await stopped();assert.equal(await page.locator('#technique-explain').isDisabled(),true);
  await page.locator('#technique-start').click();await page.waitForFunction(()=>__cameraStreams.length===2&&__poseFrames.length>2);
  await page.keyboard.press('Escape');await stopped();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  const expectedExercise=await page.evaluate(()=>{GymApp.selectDay('martes');GymApp.getState().activeExerciseIndex=0;const s=GymApp.getState();return RendoTechniqueEngine.resolveExercise(s.schedule[s.selectedDay]?.exercises[s.activeExerciseIndex]);});assert.ok(expectedExercise);await page.evaluate(()=>RendoTechnique.open(true));assert.equal(await page.locator('#technique-mode').inputValue(),expectedExercise);await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  await page.evaluate(()=>RendoTechnique.open());await page.locator('#technique-mode').selectOption('lateral');await page.locator('#technique-consent').check();await page.locator('#technique-start').click();
  await page.waitForFunction(()=>__cameraStreams.length===3&&document.getElementById('technique-video').readyState>=2);
  await page.locator('#technique-consent').uncheck();await stopped();assert.equal(await page.locator('#technique-start').isDisabled(),true);assert.equal(await page.locator('#technique-summary').isVisible(),false);
  await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  for(const [width,height,theme,palette] of [[320,640,'light','purple'],[390,844,'dark','blue'],[800,360,'light','coral'],[800,1280,'dark','green']]){
   await page.setViewportSize({width,height});await page.evaluate(({theme,palette})=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.palette=palette;RendoTechnique.open();},{theme,palette});
   if(width<700){const sizes=await page.evaluate(()=>{const stage=document.querySelector('.technique-stage');stage.style.aspectRatio='3/4';return {stage:stage.getBoundingClientRect().width,layout:document.querySelector('.technique-layout').getBoundingClientRect().width};});assert.ok(sizes.stage>=sizes.layout-2,'La vista de cámara vertical ocupa el ancho disponible');}
   for(const selector of ['#technique-close','#technique-start','#technique-stop']){const b=await page.locator(selector).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+' accesible '+width+'x'+height);}
   assert.equal(await page.locator('#technique-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await page.screenshot({path:path.join(OUT,`layout-${width}-${height}.png`)});await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  }
  // Permission failure is explicitly simulated; inference above uses the real model and camera pipeline.
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError');};RendoTechnique.open();});
  await page.locator('#technique-mode').selectOption('curl');await page.locator('#technique-consent').check();await page.locator('#technique-start').click();await page.getByText(/No se autorizó la cámara\./).waitFor();await stopped();
  await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  // Close while a permission promise is unresolved; any late stream must be stopped.
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>window.__resolveCamera=resolve);RendoTechnique.open();});
  await page.locator('#technique-mode').selectOption('curl');await page.locator('#technique-consent').check();await page.locator('#technique-start').click();await page.waitForFunction(()=>!!window.__resolveCamera);
  await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});await page.evaluate(()=>{window.__lateStopped=false;__resolveCamera({getTracks:()=>[{stop:()=>window.__lateStopped=true}]});});await page.waitForFunction(()=>__lateStopped);await stopped();
  await page.evaluate(()=>{GymApp.getState().userProfile.gender='female';RendoTechnique.open();});for(const id of ['chest-press','warmup:glute-bridge']){await page.locator('#technique-mode').selectOption(id);const src=await page.locator('#technique-reference-image').getAttribute('src');assert.match(src,/verified\/female\//);await page.locator('#technique-reference-image').evaluate(img=>img.decode());}await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(OUT,'browser-report.json'),JSON.stringify({passed:true,actualCameraPipeline:true,input:'Official static photo through Chromium Y4M fake camera',actualPoseDetector:true,landmarks:33,staticRepetitions:0,responsiveSizes:4,permissionDeniedSimulated:true,latePermissionSimulated:true,clinicalValidation:false},null,2));
  console.log('PASS: cámara Chromium, detector real con 33 puntos, imagen estática sin repeticiones, parada/reinicio/Escape, permiso denegado, permiso tardío y cuatro tamaños/temas. Entrada sintética; no valida técnica humana.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
module.exports={run,fixture};if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
