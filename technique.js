(function(){
 'use strict';
 const engine=window.RendoTechniqueEngine,app=window.GymApp;if(!engine||!app)return;
 const dialog=document.createElement('dialog');dialog.id='technique-dialog';dialog.className='gym-dialog technique-dialog';dialog.setAttribute('aria-labelledby','technique-title');
 dialog.innerHTML=`<header class="dialog-header"><div><p class="ui-overline">CÁMARA · ANÁLISIS LOCAL</p><h2 id="technique-title">Revisar técnica</h2></div><button type="button" id="technique-close" class="btn-icon-close" aria-label="Cerrar revisión y apagar cámara">×</button></header>
 <div class="technique-body"><p id="technique-context"></p><p class="technique-limits">Revisión orientativa del ejercicio seleccionado. Usa una carga ligera que controles y no fuerces el recorrido para alcanzar un número. No evalúa lesiones ni garantiza una ejecución segura. Si aparece dolor o malestar, detén el ejercicio.</p>
 <label class="technique-search-label">Buscar ejercicio o equipo<input type="search" id="technique-search" placeholder="Por ejemplo: polea, prensa, femoral"></label>
 <div class="technique-setup"><label>Ejercicio<select id="technique-mode"><option value="">Selecciona un ejercicio</option></select></label><label>Cámara<select id="technique-facing"><option value="user">Frontal</option><option value="environment">Trasera</option></select></label><label id="technique-side-label" hidden>Lado de trabajo<select id="technique-side"><option value="auto">Selecciona el lado</option><option value="left">Izquierdo anatómico</option><option value="right">Derecho anatómico</option></select></label></div><p id="technique-guide"></p><p id="technique-capability" class="technique-limits"></p><details id="technique-reference" hidden><summary>Ver referencia del ejercicio</summary><img id="technique-reference-image" alt="" loading="lazy"></details>
 <label class="technique-consent"><input type="checkbox" id="technique-consent"><span>Permito analizar mi postura localmente durante esta revisión. Sin audio, grabación ni envío de imágenes. Puedo detenerlo o retirar este permiso aquí.</span></label><button type="button" id="technique-privacy" class="ui-text-button">Ver privacidad</button>
 <div class="technique-layout"><div class="technique-stage"><video id="technique-video" autoplay muted playsinline aria-label="Vista previa de tu cámara"></video><canvas id="technique-overlay" aria-hidden="true"></canvas><p id="technique-stage-note">La cámara está apagada</p><span id="technique-camera-indicator" hidden>Cámara activa</span></div>
 <section class="technique-feedback" aria-labelledby="technique-feedback-title"><h3 id="technique-feedback-title">Durante el movimiento</h3><p id="technique-status" role="status" aria-live="polite">Elige el ejercicio y autoriza el análisis para comenzar.</p><dl class="technique-metrics"><div><dt id="technique-reps-label">Repeticiones estimadas</dt><dd id="technique-reps" aria-live="polite">0</dd></div><div><dt id="technique-metric-label">Ángulo proyectado</dt><dd id="technique-angle">—</dd></div><div><dt>Fase</dt><dd id="technique-phase">Sin seguimiento</dd></div></dl><p id="technique-performance"></p><p class="technique-limits">Esta revisión no completa series ni cambia tus registros. La cámara no reconoce ni certifica la máquina seleccionada.</p><div id="technique-summary" hidden></div></section></div>
 <div class="technique-controls"><button type="button" id="technique-start" class="ui-primary" disabled>Iniciar cámara</button><button type="button" id="technique-stop" class="ui-secondary" disabled>Detener cámara</button><button type="button" id="technique-explain" class="ui-secondary" disabled>Explicar mis observaciones</button></div><p class="technique-limits">Las imágenes se descartan al procesarlas. Si solicitas una explicación, el asistente recibe solo un resumen de esta revisión; puedes borrarlo limpiando la conversación.</p></div>`;
 document.body.append(dialog);
 dialog.append(dialog.querySelector('.technique-controls'));
 const $=id=>document.getElementById(id),video=$('technique-video'),canvas=$('technique-overlay');let ctx=null;
 function populateOptions(query=''){
  const select=$('technique-mode');select.replaceChildren(new Option('Selecciona un ejercicio',''));
  const normalized=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const groups={};for(const [id,mode] of Object.entries(engine.MODES).sort((a,b)=>a[1].name.localeCompare(b[1].name,'es'))){if(!normalized(mode.name+' '+mode.equipment).includes(normalized(query)))continue;const label=mode.category==='practice'?'Prácticas sin carga':mode.category==='warmup'?'Calentamientos':/polea/i.test(mode.equipment)?'Poleas':/máquina|prensa|multipower/i.test(mode.equipment)?'Máquinas':'Pesos libres';if(!groups[label]){const group=document.createElement('optgroup');group.label=label;groups[label]=group;select.append(group);}groups[label].append(new Option(mode.name,id));}
 }
 populateOptions();
 const selectedMode=()=>engine.MODES[$('technique-mode').value];
 const canExplain=value=>!!value&&value.calibrated&&value.validFrames>=20&&value.visibleSeconds>=3;
 let worker=null,stream=null,raf=0,watch=0,epoch=0,working=false,running=false,inFlight=false,lastSent=0,lastVideoTime=-1,tracker=null,snapshot=null,openedFrom='',startedAt=0,frames=0,lastResultAt=0,initReject=null;
 const edges=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
 function status(text){if($('technique-status').textContent!==text)$('technique-status').textContent=text;}
 function render(){
  const mode=selectedMode();$('technique-start').disabled=working||!mode||!$('technique-consent').checked||mode.unilateral&&$('technique-side').value==='auto';
  $('technique-start').textContent=snapshot?'Empezar otra revisión':'Iniciar cámara';$('technique-stop').disabled=!working;
  $('technique-mode').disabled=working;$('technique-facing').disabled=working;$('technique-search').disabled=working;$('technique-side').disabled=working;
  $('technique-side-label').hidden=!mode?.unilateral;
  $('technique-explain').disabled=working||!canExplain(snapshot);
  $('technique-explain').hidden=!snapshot;
  $('technique-guide').textContent=mode?mode.equipment+' · '+mode.guide:'Selecciona el ejercicio exacto. Una variante desconocida no recibe las reglas de otro ejercicio por semejanza de nombre.';
  $('technique-capability').textContent=mode?(mode.count===false?'Observación parcial, sin conteo automático. ':'Conteo estimado del movimiento visible. ')+mode.limits+(mode.metric==='shrug'||mode.cues.includes('head')?' La medición de cabeza requiere verificación visual del rostro de frente.':' Se analizan los segmentos corporales de este ejercicio; no se estiman puntos de cabeza.'):'';
  $('technique-reps-label').textContent=mode?.count===false?'Tiempo con seguimiento':'Repeticiones estimadas';$('technique-metric-label').textContent=mode?.metric==='guide'?'Medición no disponible':mode?.label||'Ángulo proyectado';
  const reference=$('technique-reference'),img=$('technique-reference-image');reference.hidden=!mode||mode.category==='practice';if(mode&&mode.category!=='practice'){const gender=app.getState().userProfile?.gender==='female'?'female':'male';const src=mode.category==='warmup'?window.GYM_VISUALS.getWarmupStepVisual({visualType:mode.exerciseId},null,gender)?.imgUrl:window.GYM_VISUALS.getExerciseSpriteInfo({name:mode.name,spriteType:mode.exerciseId},gender)?.spriteUrl;if(src&&img.getAttribute('src')!==src){img.src=src;img.alt='Tres fases de referencia: '+mode.name;}}
 }
 function draw(points,headVerified=false){
  if(!ctx&&points?.length)ctx=canvas.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);if(!points?.length)return;
  const color=getComputedStyle(document.documentElement).getPropertyValue('--accent-emerald').trim()||'#82bb72';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=3;
  const visible=p=>p&&p.visibility>=.65&&p.presence>=.6&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  for(const [a,b] of edges)if(visible(points[a])&&visible(points[b])){ctx.beginPath();ctx.moveTo(points[a].x*canvas.width,points[a].y*canvas.height);ctx.lineTo(points[b].x*canvas.width,points[b].y*canvas.height);ctx.stroke();}
  for(const [i,p]of points.entries())if((i>=11||headVerified)&&visible(p)){ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,4,0,2*Math.PI);ctx.fill();}
 }
 function summaryView(){
  const box=$('technique-summary');box.replaceChildren();box.hidden=!snapshot;if(!snapshot)return;
  const title=document.createElement('h3');title.textContent='Resumen de esta revisión';box.append(title);
  const text=document.createElement('p');text.textContent=`${snapshot.exercise} · ${snapshot.counted?snapshot.repetitions+' repeticiones estimadas · ':''}${snapshot.visibleSeconds} s con seguimiento.`;box.append(text);
  const list=document.createElement('ul');for(const observation of snapshot.observations){const li=document.createElement('li');li.textContent=observation.text;list.append(li);}box.append(list);
  const note=document.createElement('p');note.textContent=!canExplain(snapshot)?'No hubo suficiente seguimiento desde una posición inicial estable para explicar una revisión. Revisa el encuadre sin forzar el recorrido.':snapshot.observations.length?'Estas señales describen solo lo visible desde esta cámara.':'No se detectaron señales de este perfil. Eso no confirma que la técnica sea correcta.';box.append(note);const limits=document.createElement('p');limits.textContent=snapshot.scope;box.append(limits);
 }
 function stop(message,forget=false){
  epoch++;working=false;running=false;inFlight=false;cancelAnimationFrame(raf);clearInterval(watch);raf=0;watch=0;
  if(initReject){initReject(Error('cancelled'));initReject=null;}
  worker?.terminate();worker=null;stream?.getTracks().forEach(track=>track.stop());stream=null;video.pause();video.srcObject=null;video.removeAttribute('src');video.load();draw([]);
  snapshot=forget?null:tracker?.summary()||snapshot;if(forget)tracker=null;
  if(forget){$('technique-reps').textContent='0';$('technique-angle').textContent='—';$('technique-phase').textContent='Sin seguimiento';}else $('technique-phase').textContent='Revisión detenida';
  $('technique-camera-indicator').hidden=true;$('technique-stage-note').hidden=false;$('technique-stage-note').textContent='La cámara está apagada';
  if(message)status(message);summaryView();render();
 }
 function close(){stop(null,true);$('technique-consent').checked=false;$('technique-reps').textContent='0';$('technique-angle').textContent='—';$('technique-phase').textContent='Sin seguimiento';if(dialog.open)dialog.close();window.RendoCoach?.setTechniqueActive(false);}
 async function start(){
  if(working||!selectedMode()||!$('technique-consent').checked||selectedMode().unilateral&&$('technique-side').value==='auto')return;
  if(!navigator.mediaDevices?.getUserMedia||!window.Worker||!window.createImageBitmap){status('La cámara o el análisis local no están disponibles. Usa HTTPS o localhost y actualiza Android System WebView.');return;}
  const token=++epoch;working=true;snapshot=null;tracker=engine.createTracker($('technique-mode').value,{side:$('technique-side').value});frames=0;$('technique-reps').textContent='0';$('technique-angle').textContent='—';$('technique-phase').textContent='Preparando';summaryView();render();status('Preparando el detector local…');$('technique-stage-note').textContent='Preparando análisis…';
  try{
   await window.RendoCoach?.setTechniqueActive(true);if(token!==epoch)return;
   const activeWorker=new Worker(new URL('./technique-worker.js',location.href),{type:'module'});worker=activeWorker;
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('El detector tardó demasiado en iniciar.')),60000);initReject=error=>{clearTimeout(timeout);reject(error);};
    activeWorker.onerror=()=>{clearTimeout(timeout);reject(Error('No se pudo iniciar el análisis local. Actualiza Android System WebView.'));};
    activeWorker.onmessage=event=>{if(token!==epoch)return;const result=event.data;if(result.type==='ready'){clearTimeout(timeout);initReject=null;resolve();}else if(result.type==='error'){clearTimeout(timeout);reject(Error(result.message));}};
    activeWorker.postMessage({type:'init',verifyHead:selectedMode().metric==='shrug'||selectedMode().cues.includes('head')});
   });if(token!==epoch)return;
   status('Autoriza la cámara para comenzar. No se solicita micrófono.');
   const camera=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:$('technique-facing').value},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
   if(token!==epoch){camera.getTracks().forEach(track=>track.stop());return;}stream=camera;
   for(const track of camera.getVideoTracks())track.addEventListener('ended',()=>{if(token===epoch)stop('La cámara se desconectó. Puedes volver a iniciar la revisión.');});
   video.srcObject=camera;await video.play();if(token!==epoch)return;
   canvas.width=video.videoWidth;canvas.height=video.videoHeight;
   dialog.querySelector('.technique-stage').style.aspectRatio=`${canvas.width}/${canvas.height}`;
   dialog.querySelector('.technique-stage').classList.toggle('is-mirrored',camera.getVideoTracks()[0].getSettings().facingMode==='user');
   running=true;lastSent=0;lastVideoTime=-1;startedAt=performance.now();lastResultAt=startedAt;$('technique-stage-note').hidden=true;$('technique-camera-indicator').hidden=false;status('Encuentra tu posición inicial. Mantén el teléfono fijo.');
   const body=dialog.querySelector('.technique-body'),layout=dialog.querySelector('.technique-layout');body.scrollTop+=layout.getBoundingClientRect().top-body.getBoundingClientRect().top-8;
   activeWorker.onerror=()=>{if(token===epoch)stop('El análisis se interrumpió. Vuelve a iniciar la cámara.');};
   activeWorker.onmessage=event=>{
    if(token!==epoch||!running)return;inFlight=false;const result=event.data;if(result.type==='error'){stop(result.message);return;}if(result.type!=='pose')return;
    lastResultAt=performance.now();frames++;
    if(canvas.width!==result.width||canvas.height!==result.height){canvas.width=result.width;canvas.height=result.height;dialog.querySelector('.technique-stage').style.aspectRatio=`${result.width}/${result.height}`;}
    draw(result.poseCount===1?result.points:[],(selectedMode().metric==='shrug'||selectedMode().cues.includes('head'))&&result.headVerified===true);const observation=tracker.process(result);
    $('technique-reps').textContent=selectedMode().count===false?tracker.summary().visibleSeconds+' s':String(observation.reps);$('technique-angle').textContent=observation.value===null?'—':observation.value+' '+observation.unit;$('technique-phase').textContent=observation.phase;status(observation.message);
    if(frames%10===0)$('technique-performance').textContent=`Seguimiento: ${(frames*1000/(performance.now()-startedAt)).toFixed(1)} imágenes/s · Solo en este dispositivo`;
   };
   watch=setInterval(()=>{if(token!==epoch)return;if(performance.now()-lastResultAt>1000){draw([]);$('technique-angle').textContent='—';$('technique-phase').textContent='Esperando imagen';status('El análisis se está retrasando; no se cuentan repeticiones sin seguimiento.');}if(performance.now()-lastResultAt>12000)stop('El detector dejó de responder. Vuelve a iniciar la revisión.');else if(performance.now()-startedAt>600000)stop('Revisión finalizada tras diez minutos. Puedes comenzar otra.');},500);
   async function loop(t){
    if(token!==epoch||!running)return;raf=requestAnimationFrame(loop);
    if(inFlight||t-lastSent<100||video.readyState<2||video.currentTime===lastVideoTime)return;
    inFlight=true;lastSent=t;lastVideoTime=video.currentTime;
    let bitmap;try{const scale=Math.min(1,640/video.videoWidth,640/video.videoHeight),width=Math.max(1,Math.round(video.videoWidth*scale)),height=Math.max(1,Math.round(video.videoHeight*scale));bitmap=await createImageBitmap(video,{resizeWidth:width,resizeHeight:height});if(token!==epoch){bitmap.close();return;}activeWorker.postMessage({type:'frame',bitmap,timestamp:t},[bitmap]);}catch(_){bitmap?.close();if(token===epoch)stop('No se pudo leer la imagen de la cámara. Vuelve a intentarlo.');}
   }
   raf=requestAnimationFrame(loop);
  }catch(error){if(token!==epoch)return;const denied=['NotAllowedError','SecurityError'].includes(error.name);stop(denied?'No se autorizó la cámara. Puedes habilitarla en los permisos de Rendo Fit y volver a intentarlo.':error.name==='NotFoundError'?'No se encontró una cámara disponible.':error.message==='cancelled'?'Revisión detenida.':error.message||'No se pudo abrir la cámara.',true);}
 }
 function open(fromExercise=false){
  if(dialog.open)return;openedFrom=document.body.dataset.activeScreen||'';snapshot=null;tracker=null;$('technique-consent').checked=false;$('technique-search').value='';populateOptions();$('technique-mode').value='';$('technique-side').value='auto';$('technique-reference').open=false;$('technique-performance').textContent='';$('technique-reps').textContent='0';$('technique-angle').textContent='—';$('technique-phase').textContent='Sin seguimiento';summaryView();
  const state=app.getState(),exercise=fromExercise?state.schedule?.[state.selectedDay]?.exercises?.[state.activeExerciseIndex]:null;
  const exact=exercise?engine.resolveExercise(exercise):null;if(exact)$('technique-mode').value=exact;
  $('technique-context').textContent=exercise?(exact?`Ejercicio de tu sesión: «${exercise.name}». Comprueba la referencia y el equipo antes de iniciar.`:`«${exercise.name}» no tiene un perfil exacto conocido. Selecciona explícitamente una variante del catálogo; no se asignan reglas por parecido.`):'Selecciona el ejercicio exacto y comprueba su referencia. Necesitas luz, espacio y solo una persona en el encuadre.';
  status('Elige el ejercicio y autoriza el análisis para comenzar.');render();dialog.showModal();dialog.querySelector('.technique-body').scrollTop=0;
 }
 $('technique-start').onclick=start;$('technique-stop').onclick=()=>stop('Revisión detenida. La cámara está apagada.');$('technique-close').onclick=close;
 $('technique-consent').onchange=()=>{if(!$('technique-consent').checked)stop('Permiso de análisis retirado. La cámara está apagada.',true);render();};
 $('technique-mode').onchange=()=>{snapshot=null;tracker=null;$('technique-side').value='auto';summaryView();render();};
 $('technique-side').onchange=()=>{snapshot=null;tracker=null;summaryView();render();};$('technique-search').oninput=()=>{snapshot=null;tracker=null;populateOptions($('technique-search').value);summaryView();render();};
 $('technique-privacy').onclick=()=>{if(working)stop('Cámara detenida para leer la privacidad.');window.RendoLegal?.open('privacy');};
 $('technique-explain').onclick=()=>{if(!canExplain(snapshot))return;const summary=JSON.parse(JSON.stringify(snapshot));close();window.RendoCoach?.explainTechnique(summary);};
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{if(working||tracker||snapshot)close();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&working)stop('La revisión se detuvo al salir de la app. Pulsa Iniciar para volver a usar la cámara.');});
 window.addEventListener('pagehide',()=>stop(null,true));document.addEventListener('gym:screen-change',()=>{if(dialog.open&&document.body.dataset.activeScreen!==openedFrom)close();});
 const runtime=window.Capacitor;if(runtime?.isNativePlatform?.()){const nativeApp=runtime.registerPlugin?.('App')||runtime.Plugins?.App;nativeApp?.addListener('appStateChange',state=>{if(!state.isActive&&working)stop('La revisión se detuvo al pasar a segundo plano.');});}
 const card=document.createElement('section');card.className='technique-entry';card.innerHTML='<div><h2>Revisa un movimiento con la cámara</h2><p>Observaciones locales de postura y ritmo, con explicación del asistente al terminar.</p></div><button type="button" class="ui-primary">Revisar técnica</button>';card.querySelector('button').onclick=()=>open();$('screen-coach').querySelector('.coach-chat').before(card);
 const workoutButton=document.createElement('button');workoutButton.type='button';workoutButton.id='btn-technique-workout';workoutButton.className='ui-text-button';workoutButton.textContent='Revisar técnica con cámara';workoutButton.onclick=()=>open(true);$('focus-exercise-card').append(workoutButton);
 window.RendoTechnique={open,close};
})();
