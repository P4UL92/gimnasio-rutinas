const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {createServer}=require('./serve.cjs');
(async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();
 const out=path.resolve('.git/native-validation/gemma/ui');fs.mkdirSync(out,{recursive:true});
 try {
  for(const [name,width,height,theme,palette] of [['compact',320,640,'light','green'],['phone',390,844,'dark','blue'],['landscape',800,360,'light','purple'],['tablet',800,1280,'dark','coral']]){
   const ctx=await browser.newContext({viewport:{width,height}});
   await ctx.addInitScript(({theme,palette})=>{
    window.__TEST_MODE__=true;localStorage.setItem('gym_interface_preferences_v1',JSON.stringify({theme,palette,motion:false}));
    window.__gemmaListeners={};window.__gemmaState={phase:'missing',ready:false,supported:true,busy:false,totalBytes:2588147712,downloadedBytes:0};
    window.__gemmaCalls=[];
    const gemma={status:async()=>window.__gemmaState,addListener:async(name,cb)=>{window.__gemmaListeners[name]=cb;return{remove:async()=>{}};},release:async()=>{},cancel:async()=>{window.__gemmaCalls.push('cancel');},prepare:async()=>{window.__gemmaCalls.push('prepare');return window.__gemmaState={...window.__gemmaState,phase:'ready',ready:true,verified:true};},generate:async options=>{window.__gemmaCalls.push(options);window.__gemmaListeners.token?.({requestId:options.requestId,delta:'Respuesta local '});window.__gemmaListeners.token?.({requestId:options.requestId,delta:'de prueba.'});return {text:'Respuesta local de prueba.'};}};
    window.Capacitor={isNativePlatform:()=>true,Plugins:{RendoGemma:gemma,RendoAppearance:{setTheme:async()=>{}},App:{addListener:async()=>({remove:async()=>{}})}}};
   },{theme,palette});
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}`);
   await page.evaluate(()=>GymApp.closeProfileOnboardingDialog());
   await page.locator('[data-nav-screen=coach]').click();
   await page.locator('#screen-coach').waitFor({state:'visible'});
   assert.equal(await page.locator('#coach-send').isDisabled(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await page.locator('.coach-nav-icon').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
   await page.locator('#coach-prepare').click();await page.waitForFunction(()=>!document.getElementById('coach-send').disabled);
   await page.locator('#coach-question').fill('Resume mi progreso.');await page.locator('#coach-send').click();
   await page.getByText('Respuesta local de prueba.',{exact:true}).waitFor();
   const call=await page.evaluate(()=>window.__gemmaCalls.find(x=>typeof x==='object'));
   const data=JSON.parse(call.context);assert.equal(call.prompt,'Resume mi progreso.');assert.ok(data.ejercicios.length>0);assert.equal(typeof data.ejercicios[0].carga,'number');assert.ok(data.calentamiento.length>0);assert.ok(data.calentamiento[0].paso.length>0);
   await page.evaluate(()=>RendoCoach.explainTechnique({mode:'curl',repetitions:3,visibleSeconds:20,estimatedAngleMin:null,estimatedAngleMax:175,observations:[{code:'torso',count:2},{code:'invented',count:999}]}));
   const observation=await page.evaluate(()=>JSON.parse(RendoCoach.context()).observacionTecnica);
   assert.equal(observation.repeticionesEstimadas,3);assert.equal(observation.angulosProyectados.minimo,null);assert.equal(observation.observaciones.length,1);assert.match(observation.limitaciones,/No viste imágenes/);
   const familyChecks=await page.evaluate(()=>{
    const get=(mode,observations,extra={})=>{RendoCoach.explainTechnique({mode,repetitions:2,visibleSeconds:10,estimatedAngleMin:45,estimatedAngleMax:160,observations,measurement:{min:20,max:230},...extra});return JSON.parse(RendoCoach.context()).observacionTecnica;};
    return {row:get('seated-cable-row',[{code:'arm',count:1},{code:'torso',count:1}]),hinge:get('romanian-deadlift',[{code:'torso',count:1},{code:'knee',count:1}]),fly:get('pec-deck-fly',[{code:'asymmetry',count:1}]),partial:get('incline-dumbbell-fly',[{code:'torso',count:1}]),adduction:get('cable-hip-adduction',[],{estimatedAngleMin:-12})};
   });
   assert.equal(familyChecks.row.observaciones.length,1);assert.match(familyChecks.row.observaciones[0].senal,/torso/);assert.equal(familyChecks.hinge.observaciones.length,1);assert.match(familyChecks.hinge.observaciones[0].senal,/rodilla/);assert.equal(familyChecks.fly.medicion.unidad,'% hombros');assert.equal(familyChecks.fly.angulosProyectados.minimo,null);assert.equal(familyChecks.partial.repeticionesEstimadas,null);assert.equal(familyChecks.partial.medicion.minimo,null);assert.equal(familyChecks.partial.observaciones.length,0);assert.equal(familyChecks.adduction.angulosProyectados.minimo,-12);
   // Reproduce a late bridge status response arriving after a newer idle event.
   await page.evaluate(()=>{
    const plugin=Capacitor.Plugins.RendoGemma;window.__originalGemma={...plugin};
    plugin.generate=options=>new Promise((resolve,reject)=>{window.__gemmaState={...window.__gemmaState,busy:true,phase:'generating'};window.__gemmaListeners.status(window.__gemmaState);window.__rejectGemma=reject;});
    plugin.cancel=async()=>{window.__cancelRace=true;window.__rejectGemma(Error('Respuesta detenida.'));};
    plugin.status=async()=>{if(!window.__cancelRace)return window.__gemmaState;window.__cancelRace=false;const stale={...window.__gemmaState};return new Promise(resolve=>setTimeout(()=>{window.__gemmaState={...window.__gemmaState,busy:false,phase:'ready'};window.__gemmaListeners.status(window.__gemmaState);resolve(stale);},100));};
   });
   await page.waitForFunction(()=>!document.getElementById('coach-send').disabled);
   await page.locator('#coach-question').fill('Explica mi rutina.');await page.locator('#coach-send').click();await page.locator('#coach-stop').click();
   await page.getByText('Respuesta detenida.',{exact:true}).waitFor();await page.waitForFunction(()=>!document.getElementById('coach-send').disabled);
   await page.evaluate(()=>Object.assign(Capacitor.Plugins.RendoGemma,window.__originalGemma));
   await page.evaluate(()=>{window.__gemmaState={...window.__gemmaState,ready:false,phase:'downloading',busy:true,downloadedBytes:1294073856};window.__gemmaListeners.status(window.__gemmaState);});
   await page.locator('#coach-pause').click();assert.equal(await page.evaluate(()=>window.__gemmaCalls.includes('cancel')),true);
   await page.evaluate(()=>{window.__gemmaState={...window.__gemmaState,phase:'error',busy:false,error:'Sin conexión. Puedes reanudar.'};window.__gemmaListeners.status(window.__gemmaState);});
   await page.getByText('Sin conexión. Puedes reanudar.',{exact:true}).waitFor();
   await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,name+'.png')});
   await page.locator('#coach-clear').click();assert.equal(await page.locator('.coach-message').count(),0);
   await page.locator('#coach-back').click();assert.equal(await page.locator('#screen-coach').isVisible(),false);
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS: coach '+name);
  }
  const page=await browser.newPage();await page.addInitScript(()=>window.__TEST_MODE__=true);await page.goto(`http://127.0.0.1:${server.address().port}`);await page.evaluate(()=>{GymApp.closeProfileOnboardingDialog();GymApp.switchAppScreen('coach');});
  await page.getByText(/Este navegador no incluye el motor nativo/).waitFor();assert.equal(await page.locator('#coach-send').isDisabled(),true);
  console.log('PASS: UI de entrenador, cuatro tamaños/temas, preparación, progreso, contexto real, respuesta simulada, pausa, error, limpieza y navegación. No acredita inferencia nativa.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
