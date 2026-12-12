const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');const {_android}=require('playwright');const {options}=require('./android_toolchain.cjs');
const serial=process.argv[2],PKG='com.p4ul92.gimnasiorutinas',adb=path.join(options([]).sdkDir,'platform-tools',process.platform==='win32'?'adb.exe':'adb');
const run=(...args)=>execFileSync(adb,['-s',serial,...args],{encoding:'utf8',timeout:45000}).trim();
async function main(){
 assert.match(serial||'',/^emulator-\d+$/);assert.match(run('emu','avd','name'),/^RendoFit_Audit_/);
 const api=Number(run('shell','getprop','ro.build.version.sdk'));if(![33,35].includes(api)&&process.argv.includes('--matrix')){console.log('Cámara: matriz dedicada a API 33 y 35');return;}
 // WebView inspection needs only adb, whereas tapping Android's permission
 // controller requires Playwright's separate UI driver. Install its cached APKs
 // before starting the permission flow; they are test tooling, never app assets.
 execFileSync(process.execPath,[path.join(path.dirname(require.resolve('playwright/package.json')),'cli.js'),'install','android'],{stdio:'inherit',timeout:120000});
 const out=path.resolve('.git/native-validation',serial);fs.mkdirSync(out,{recursive:true});const report={api,passed:false,cases:[],errors:[],input:'Android emulated camera; no human exercise accuracy claims'};let device,page;
 const record=name=>{report.cases.push(name);console.log('PASS: '+name);};
 try{
  run('shell','pm','clear',PKG);run('shell','wm','dismiss-keyguard');run('shell','am','start','-W','-n',PKG+'/.MainActivity');
  device=(await _android.devices()).find(d=>d.serial()===serial);assert.ok(device);const view=await device.webView({pkg:PKG},{timeout:60000});page=await view.page();
  page.on('pageerror',e=>report.errors.push(e.message));await page.waitForFunction(()=>window.RendoTechnique,null,{timeout:60000});
  await page.locator('#profile-name-input').fill('Ana Cámara');await page.locator('#btn-save-profile').click();await page.locator('#profile-onboarding-dialog').waitFor({state:'hidden'});
  await page.evaluate(()=>{window.__streams=[];window.__frames=0;window.__headFrames=[];window.__workers=0;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async o=>{window.__options=o;const s=await g(o);__streams.push(s);return s;};const W=Worker;window.Worker=class extends W{constructor(...a){super(...a);this.live=true;__workers++;this.addEventListener('message',e=>{if(e.data.type==='pose'){__frames++;__headFrames.push({mode:e.data.headAnalysis,verified:e.data.headVerified,points:e.data.points.slice(0,11)});}});}terminate(){if(this.live){this.live=false;__workers--;}super.terminate();}};GymApp.switchAppScreen('coach');RendoTechnique.open();});
  assert.deepEqual(await page.evaluate(()=>({training:Object.values(RendoTechniqueEngine.MODES).filter(p=>p.category==='training').length,warmup:Object.values(RendoTechniqueEngine.MODES).filter(p=>p.category==='warmup').length})),{training:82,warmup:11});record('Catálogo completo de 82 ejercicios y 11 calentamientos en Android');
  // Deterministic geometry on the installed, protected JS bundle. These are
  // licensed coordinates extracted from real footage, not a human camera test.
  const geometry=await page.evaluate(samples=>samples.map(sample=>{
   const engine=RendoTechniqueEngine,aspect=sample.width/sample.height;
   const original=engine.measure(sample.profile,sample.points,aspect),mirrored=engine.measure(sample.profile,sample.points.map(p=>({...p,x:1-p.x})),aspect);
   const tracker=engine.createTracker(sample.profile);
   for(let i=0;i<12;i++)tracker.process({...sample,timestamp:i*100});
   return {source:sample.source,profile:sample.profile,original:original.value,mirrored:mirrored.value,calibrated:tracker.summary().calibrated};
  }),require('../research/real-motion-landmarks.json').samples);
  const rows=geometry.filter(s=>s.profile==='seated-cable-row');assert.equal(rows.length,2);
  for(const sample of rows)assert.equal(sample.calibrated,true,'El agarre bajo sostenido debe calibrar en el APK instalado');
  record('Regresión del remo en polea baja con cuadros reales sostenidos en WebView Android');
  assert.ok(geometry.some(s=>s.profile==='hip-abductor'));
  for(const sample of geometry){assert.ok(Number.isFinite(sample.original)&&Number.isFinite(sample.mirrored));assert.ok(Math.abs(sample.original-sample.mirrored)<1e-7,'Reflejar no debe invertir la medición: '+sample.source);}
  report.geometry=geometry;
  record('Regresión de mediciones reflejadas con coordenadas reales en el APK protegido');
  const machineGeometry=await page.evaluate(samples=>{
   const hack=samples.find(s=>s.role==='hack-neutral-on-inclined-rail'),neutral=samples.find(s=>s.role==='press-neutral'),bad=samples.find(s=>s.role==='press-mislocalized-knee');
   const h=RendoTechniqueEngine.createTracker(hack.profile),p=RendoTechniqueEngine.createTracker(neutral.profile);
   for(let i=0;i<12;i++){h.process({...hack,timestamp:i*100});p.process({...neutral,timestamp:i*100});}
   const rejected=p.process({...bad,timestamp:1200});
   for(let i=13;i<25;i++)p.process({...neutral,timestamp:i*100});
   return {hackCalibrated:h.summary().calibrated,pressTracking:rejected.tracking,pressCue:rejected.cue,pressReason:rejected.message,pressSummary:p.summary()};
  },require('../research/machine-motion-landmarks.json').samples);
  assert.equal(machineGeometry.hackCalibrated,true);record('Hack inclinado calibra con coordenadas reales en Android');
  assert.equal(machineGeometry.pressTracking,false);assert.equal(machineGeometry.pressCue,null);assert.match(machineGeometry.pressReason,/proyección/);assert.equal(machineGeometry.pressSummary.repetitions,0);assert.equal(machineGeometry.pressSummary.observations.length,0);assert.ok(machineGeometry.pressSummary.estimatedAngleMin>150);
  report.machineGeometry=machineGeometry;record('Prensa rechaza rodilla mal localizada sin contaminar ángulos ni contar un ciclo perdido');
  await page.locator('#technique-mode').selectOption('quad-extension');assert.match(await page.locator('#technique-guide').textContent(),/rodillas flexionadas/);await page.locator('#technique-consent').check();await page.locator('#technique-start').click();
  await device.tap({res:/.*:id\/permission_deny_button/},{timeout:90000});await page.getByText(/No se autorizó la cámara\./).waitFor({timeout:30000});record('Permiso nativo denegado sin bloquear el cierre ni el detector');
  run('shell','pm','grant',PKG,'android.permission.CAMERA');run('shell','cmd','connectivity','airplane-mode','enable');run('shell','svc','wifi','disable');run('shell','svc','data','disable');
  await page.locator('#technique-start').click();await page.waitForFunction(()=>__frames>=3&&!!document.getElementById('technique-video').srcObject,null,{timeout:120000});
  assert.equal(await page.evaluate(()=>__options.audio),false);assert.equal(await page.locator('#technique-reps').textContent(),'0');record('Cámara y detector local en WebView Android sin conexión, sin audio ni repeticiones ficticias');
  assert.equal(await page.evaluate(()=>__headFrames.every(f=>f.mode==='not_used'&&f.verified===false&&f.points.every(p=>p.x===0&&p.y===0&&p.visibility===0&&p.presence===0))),true);record('Los ejercicios corporales de perfil no producen ni usan puntos faciales inferidos');
  fs.writeFileSync(path.join(out,'technique-camera.png'),execFileSync(adb,['-s',serial,'exec-out','screencap','-p']));
  // Poll from Node: background WebViews suspend requestAnimationFrame, which
  // is Playwright waitForFunction's default and would hide a successful stop.
  const stopped=async()=>{const deadline=Date.now()+30000;do{if(await page.evaluate(()=>__workers===0&&__streams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))&&!document.getElementById('technique-video').srcObject))return;await new Promise(r=>setTimeout(r,250));}while(Date.now()<deadline);assert.fail('La cámara o el worker siguen activos después de detener');};
  await page.locator('#technique-stop').click();await stopped();record('Detener libera cámara y worker');
  await page.locator('#technique-mode').selectOption('seated-hamstring-curl');assert.match(await page.locator('#technique-guide').textContent(),/rodillas cómodamente extendidas/);await page.locator('#technique-start').click();await page.waitForFunction(()=>__streams.length>=2&&document.getElementById('technique-video').readyState>=2,null,{timeout:120000});
  run('shell','input','keyevent','4');await page.locator('#technique-dialog').waitFor({state:'hidden'});await stopped();record('Atrás Android cierra la pantalla y apaga la cámara');
  await page.evaluate(()=>RendoTechnique.open());await page.locator('#technique-mode').selectOption('pulley-narrow-back');assert.match(await page.locator('#technique-guide').textContent(),/brazo se mueve/);await page.locator('#technique-consent').check();await page.locator('#technique-start').click();await page.waitForFunction(()=>__streams.length>=3&&document.getElementById('technique-video').readyState>=2,null,{timeout:120000});
  run('shell','input','keyevent','3');await stopped();run('shell','am','start','-W','-n',PKG+'/.MainActivity');await stopped();record('Segundo plano apaga la cámara y regresar no la reinicia automáticamente');
  await page.locator('#technique-mode').selectOption('dumbbell-shrug');await page.locator('#technique-consent').check();await page.locator('#technique-start').click();
  await page.waitForFunction(()=>__headFrames.filter(f=>f.mode==='required').length>=3,null,{timeout:120000});
  assert.equal(await page.evaluate(()=>__headFrames.filter(f=>f.mode==='required').every(f=>f.verified===false&&f.points.every(p=>p.visibility===0&&p.presence===0))),true);assert.equal(await page.locator('#technique-reps').textContent(),'0');
  await page.locator('#technique-stop').click();await stopped();record('Verificador de cabeza inicia sin red y se detiene sin aceptar cabeza no verificada');
  const {portraitControl,headWorkerControl,assertHeadControl}=require('./technique_head_control.cjs'),portrait=await portraitControl();
  const headControls=await page.evaluate(headWorkerControl,'data:image/jpeg;base64,'+portrait.bytes.toString('base64'));assertHeadControl(headControls);await stopped();
  report.headImageControls=headControls;record('Control estático frontal y recortado en el APK protegido: cabeza actual verificada y descarte inmediato al recortar');
  await page.locator('#technique-close').click();assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.error=e.stack;try{fs.writeFileSync(path.join(out,'technique-failure.png'),execFileSync(adb,['-s',serial,'exec-out','screencap','-p']));report.logcat=run('logcat','-d','-t','150');}catch(_){}throw e;}
 finally{fs.writeFileSync(path.join(out,'technique-report.json'),JSON.stringify(report,null,2));try{run('shell','cmd','connectivity','airplane-mode','disable');run('shell','svc','wifi','enable');run('shell','am','force-stop','com.microsoft.playwright.androiddriver');}catch(_){}if(device)await Promise.race([device.close().catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);}
}
// The UI driver can retain an adb transport after close. Exit only after all
// assertions and the report have completed, preserving a failing exit code.
if(require.main===module)main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
