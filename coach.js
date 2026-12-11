(function () {
  'use strict';
  const app=window.GymApp;if(!app)return;
  const panel=document.createElement('section');panel.id='screen-coach';panel.className='app-screen-panel';panel.dataset.screenPanel='coach';panel.hidden=true;
  panel.innerHTML=`<div class="page-intro"><div><p class="ui-overline">ASISTENTE PERSONAL · IA EN TU DISPOSITIVO</p><h1>Tu asistente personal</h1><p class="intro-copy">Entiende tu rutina y tu progreso, con tus datos en el teléfono.</p></div><button type="button" class="ui-text-button" id="coach-back">← Volver a Hoy</button></div>
    <section class="coach-model-card" aria-labelledby="coach-model-title"><h2 id="coach-model-title">Preparar el asistente</h2><p id="coach-status" role="status" aria-live="polite">Comprobando el asistente…</p><progress id="coach-progress" max="100" value="0" aria-label="Preparación del asistente" hidden></progress><p id="coach-download-note">El asistente forma parte de Rendo Fit. La primera preparación descarga 2,59 GB. Usa Wi-Fi y mantén la app abierta; después responde sin conexión.</p><div class="coach-controls"><button type="button" id="coach-prepare" class="ui-primary" disabled>Preparar asistente</button><button type="button" id="coach-pause" class="ui-secondary" hidden>Pausar descarga</button></div></section>
    <section class="coach-chat" aria-labelledby="coach-chat-title"><div class="section-heading"><h2 id="coach-chat-title">Hablemos de tu entrenamiento</h2><button type="button" id="coach-clear" class="ui-text-button">Limpiar conversación</button></div><div class="coach-suggestions"><button type="button" data-coach-prompt="Explícame mi rutina de hoy usando los ejercicios registrados.">Mi rutina de hoy</button><button type="button" data-coach-prompt="Resume mi progreso según las sesiones registradas, sin inventar datos.">Mi progreso</button><button type="button" data-coach-prompt="Explícame cómo organizar el calentamiento de la sesión actual.">Mi calentamiento</button></div><div id="coach-messages" role="log" aria-label="Conversación con el asistente" aria-relevant="additions" aria-live="off"><p class="coach-empty">Las respuestas aparecerán aquí. Esta conversación se conserva solo durante esta sesión.</p></div><form id="coach-form"><label for="coach-question">Tu consulta</label><textarea id="coach-question" rows="3" maxlength="1000" placeholder="¿Qué ejercicios tengo hoy?" required></textarea><div class="coach-controls"><button id="coach-send" type="submit" class="ui-primary" disabled>Consultar al asistente</button><button id="coach-stop" type="button" class="ui-secondary" hidden>Detener respuesta</button></div></form><p class="coach-disclaimer">El asistente puede equivocarse. Consulta los ejercicios y registros de la app para confirmar su respuesta. No modifica tus cargas, rutinas ni logros.</p></section>`;
  document.getElementById('main-content').append(panel);
  const nav=document.createElement('button');nav.type='button';nav.className='bottom-nav-btn';nav.dataset.navScreen='coach';nav.innerHTML='<span class="bottom-nav-icon coach-nav-icon" aria-hidden="true">✦</span><span class="bottom-nav-label">Asistente</span>';
  document.querySelector('[data-nav-screen="hub"]').before(nav);nav.addEventListener('click',()=>app.switchAppScreen('coach'));
  const card=document.createElement('article');card.className='coach-home-card';card.innerHTML='<div><p class="ui-overline">TU ASISTENTE PERSONAL</p><h2>Tu rutina, más clara.</h2><p>Pregunta por tu entrenamiento y entiende tu progreso.</p></div><button type="button" class="ui-primary">Hablar con mi asistente <span aria-hidden="true">↗</span></button>';
  document.querySelector('.routine-preview').before(card);card.querySelector('button').addEventListener('click',()=>app.switchAppScreen('coach'));
  const $=id=>document.getElementById(id), runtime=window.Capacitor;
  const plugin=runtime?.isNativePlatform?.()?(runtime.registerPlugin?.('RendoGemma')||runtime.Plugins?.RendoGemma):null;
  let state={phase:'missing',ready:false,busy:false}, requestId='', generation=false, responseNode=null, connecting=false;
  let transcript=[],statusRevision=0,techniqueActive=false,techniqueSummary=null;
  let hadProfile=!!app.getState().userProfile?.username;
  const labels={missing:'La primera preparación es necesaria para usar el asistente.',downloaded:'El modelo está guardado. Preparando el motor…',downloading:'Descargando el modelo del asistente…',verifying:'Verificando la integridad del modelo…',loading:'Cargando el asistente en el dispositivo…',ready:'El asistente está listo. Tus consultas se procesan en el teléfono.',paused:'Preparación pausada. Se conservaron los datos descargados.',generating:'El asistente está preparando tu respuesta…',error:'No se pudo completar la operación.'};
  function render(){
    const active=['downloading','verifying','loading'].includes(state.phase)&&state.busy;
    $('coach-status').textContent=!plugin?'El asistente se ejecuta dentro de Rendo Fit para Android. Este navegador no incluye el motor nativo.':state.supported===false?'Este dispositivo no admite el asistente: se requiere Android de 64 bits.':state.error||labels[state.phase]||'Comprobando el asistente…';
    $('coach-progress').hidden=!['downloading','verifying'].includes(state.phase);
    const amount=state.phase==='verifying'?state.progressBytes:state.downloadedBytes;
    $('coach-progress').value=state.totalBytes?Math.min(100,100*amount/state.totalBytes):0;
    if(!$('coach-progress').hidden)$('coach-status').textContent+=' '+Math.floor($('coach-progress').value)+' %';
    $('coach-prepare').hidden=!!state.ready;$('coach-prepare').disabled=!plugin||state.supported===false||state.busy||connecting||techniqueActive;
    $('coach-prepare').textContent=state.verified?'Cargar asistente':state.downloadedBytes>0?'Reanudar preparación':'Preparar asistente';
    $('coach-pause').hidden=!active||state.phase==='loading';$('coach-send').disabled=!state.ready||state.busy||generation||techniqueActive;
    $('coach-stop').hidden=!generation;$('coach-question').disabled=generation;$('coach-clear').disabled=generation;
    for(const button of panel.querySelectorAll('[data-coach-prompt]'))button.disabled=!state.ready||state.busy||generation||techniqueActive;
    $('coach-model-title').textContent=state.ready?'Asistente personal':'Preparar el asistente';
    $('coach-download-note').hidden=!!state.ready;
  }
  async function refresh(){if(!plugin)return render();const revision=statusRevision;try{const snapshot=await plugin.status();if(revision===statusRevision)state=snapshot;render();}catch(e){if(revision===statusRevision)state.error='No se pudo consultar el motor del asistente. Reinicia la aplicación.';render();}}
  async function prepare(){
    if(connecting||state.busy||!plugin||techniqueActive)return;connecting=true;state.error='';render();
    try{state=await plugin.prepare();}catch(e){await refresh();state.error=e.message||'No se pudo preparar el asistente. Puedes volver a intentarlo.';}finally{connecting=false;await refresh();render();}
  }
  function context(question=''){
    const s=app.getState(),d=s.schedule?.[s.selectedDay]||{};
    const trim=(v,n=90)=>String(v??'').slice(0,n);
    const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const words=v=>[...new Set(normalize(v).split(/\W+/).filter(w=>w.length>3&&!['segun','datos','registrados','explicame','cual','como','tengo','rutina','ejercicio','ejercicios','para','puedo'].includes(w)))];
    const queryWords=words(question),dayWords=words(d.muscleGroup||d.title);
    const catalogue=(window.GYM_VISUALS?.EXERCISE_LIBRARY||[]).map(e=>{const text=normalize(e.name+' '+e.muscle+' '+e.equipment);return {entry:e,score:queryWords.reduce((n,w)=>n+(text.includes(w)?3:0),0)+dayWords.reduce((n,w)=>n+(text.includes(w)?1:0),0)};}).sort((a,b)=>b.score-a.score).slice(0,8).map(({entry:e})=>({nombre:trim(e.name),musculo:trim(e.muscle,65),equipo:trim(e.equipment,65)}));
    const data={usuario:trim(s.userProfile?.username,40),dia:s.selectedDay,rutina:trim(d.title),descanso:!(d.exercises||[]).length,ejercicios:(d.exercises||[]).slice(0,12).map(e=>({nombre:trim(e.name),series:e.sets,repeticiones:e.reps,carga:e.loadValue,unidad:e.loadType,completadas:(e.completedSets||[]).filter(Boolean).length})),totalSesionesRegistradas:(s.history||[]).length,sesionesRecientes:(s.history||[]).slice(0,4).map(h=>({dia:trim(h.dayId,20),fecha:trim(h.dateISO,32),series:h.setsDone,volumenKg:h.volumeKg,duracion:trim(h.durationText,20),incompleta:!!h.isTruncated})),calentamiento:(d.exercises?.length?window.GYM_VISUALS?.getWarmupProtocolForDay(d)||[]:[]).map(w=>({paso:trim(w.label,150),duracion:trim(w.duration,20)})),catalogo:catalogue};
    data.intercambiosRecientes=transcript.slice(-2).map(m=>({pregunta:trim(m.question,200),respuesta:trim(m.response,350)}));
    if(techniqueSummary)data.observacionTecnica=techniqueSummary;
    let json=JSON.stringify(data);if(json.length>5000){delete data.catalogo;data.sesionesRecientes=data.sesionesRecientes.slice(0,2);json=JSON.stringify(data);}if(json.length>6000){data.contextoRecortado=true;data.intercambiosRecientes=[];data.calentamiento=data.calentamiento.slice(0,3);data.ejercicios=data.ejercicios.slice(0,6);json=JSON.stringify(data);}return json;
  }
  function message(role,text){
    $('coach-messages').querySelector('.coach-empty')?.remove();
    const article=document.createElement('article');article.className='coach-message coach-message-'+role;
    const title=document.createElement('strong');title.textContent=role==='user'?'Tú':'Asistente · Rendo Fit';
    const body=document.createElement('p');body.textContent=text;article.append(title,body);$('coach-messages').append(article);return body;
  }
  async function send(question){
    if(generation||!state.ready||state.busy||techniqueActive)return;
    const prompt=question.trim().slice(0,1000);if(!prompt)return;
    generation=true;requestId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
    message('user',prompt);responseNode=message('model','Preparando respuesta…');$('coach-question').value='';render();
    const current=requestId;
    try {
      const result=await plugin.generate({requestId:current,prompt,context:context(prompt)});
      if(requestId===current){responseNode.textContent=result.text||'El asistente no devolvió texto. Prueba con una consulta más breve.';transcript.push({question:prompt,response:result.text});}
    }catch(e){if(requestId===current){const partial=responseNode.textContent==='Preparando respuesta…'?'':responseNode.textContent;responseNode.textContent=(partial?partial+'\n\n':'')+(e.message||'No se pudo completar la respuesta.');}}
    finally {generation=false;responseNode=null;await refresh();render();}
  }
  if(plugin){
    Promise.resolve(plugin.addListener('status',s=>{statusRevision++;state=s;render();if(s.phase==='downloaded'&&!s.busy&&!connecting&&!techniqueActive&&!document.hidden&&document.body.dataset.activeScreen==='coach')prepare();})).catch(()=>{$('coach-status').textContent='No se pudo escuchar el estado del asistente.';});
    Promise.resolve(plugin.addListener('token',e=>{if(e.requestId!==requestId||!responseNode||!generation)return;if(responseNode.textContent==='Preparando respuesta…')responseNode.textContent='';responseNode.textContent+=e.delta||'';})).catch(()=>{});
  }
  $('coach-back').onclick=()=>app.switchAppScreen('home');$('coach-prepare').onclick=prepare;
  async function cancel(){try{await plugin.cancel();$('coach-status').textContent=generation?'Deteniendo respuesta…':'Pausando y guardando la descarga…';}catch(e){state.error='No se pudo detener la operación. Vuelve a intentarlo.';render();}}
  $('coach-pause').onclick=cancel;
  $('coach-stop').onclick=cancel;
  $('coach-form').onsubmit=e=>{e.preventDefault();send($('coach-question').value);};
  for(const b of panel.querySelectorAll('[data-coach-prompt]'))b.onclick=()=>send(b.dataset.coachPrompt);
  $('coach-clear').onclick=()=>{transcript=[];techniqueSummary=null;$('coach-messages').replaceChildren();};
  let lastScreen=document.body.dataset.activeScreen;
  function enter(){if(techniqueActive)return;refresh().then(()=>{if(state.verified&&!state.ready&&!state.busy)prepare();});}
  new MutationObserver(()=>{const screen=document.body.dataset.activeScreen;if(screen===lastScreen)return;lastScreen=screen;if(screen==='coach')enter();else if(plugin)plugin.release().catch(()=>{});}).observe(document.body,{attributes:true,attributeFilter:['data-active-screen']});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.dataset.activeScreen==='coach')enter();});
  // First profile registration leads directly to the built-in trainer preparation.
  $('profile-onboarding-dialog')?.addEventListener('close',()=>{if(plugin&&!hadProfile&&app.getState().userProfile?.username){hadProfile=true;if(!state.verified)app.switchAppScreen('coach');}});
  async function setTechniqueActive(active){techniqueActive=!!active;if(active){techniqueSummary=null;if(plugin){try{await plugin.cancel();await plugin.release();}catch(_){}}}else if(document.body.dataset.activeScreen==='coach')enter();render();}
  function explainTechnique(summary){
    const mode=window.RendoTechniqueEngine?.MODES?.[summary?.mode];if(!mode)return;
    const integer=(value,max)=>Math.max(0,Math.min(max,Math.round(Number(value)||0)));
    const projected=value=>typeof value==='number'&&Number.isFinite(value)?Math.max(-180,Math.min(180,Math.round(value))):null;
    const measured=value=>typeof value==='number'&&Number.isFinite(value)?Math.max(-1000,Math.min(1000,Math.round(value))):null;
    techniqueSummary={ejercicioId:summary.mode,movimiento:mode.name,equipo:mode.equipment,vista:mode.view,lado:['left','right'].includes(summary.side)?summary.side:'auto',conteoAutomatico:mode.count!==false,repeticionesEstimadas:mode.count===false?null:integer(summary.repetitions,9999),segundosConSeguimiento:integer(summary.visibleSeconds,600),angulosProyectados:{minimo:mode.metric!=='guide'&&mode.unit==='°'?projected(summary.estimatedAngleMin):null,maximo:mode.metric!=='guide'&&mode.unit==='°'?projected(summary.estimatedAngleMax):null},medicion:{nombre:mode.label,unidad:mode.unit,minimo:mode.metric==='guide'?null:measured(summary.measurement?.min),maximo:mode.metric==='guide'?null:measured(summary.measurement?.max)},observaciones:(Array.isArray(summary.observations)?summary.observations:[]).slice(0,8).filter(o=>mode.cues.includes(o.code)).map(o=>({senal:window.RendoTechniqueEngine.CUES[o.code],episodios:integer(o.count,9999)})),guiaNoObservada:{inicio:mode.start,preparacion:mode.setup,tipo:'Guía de la variante; no son observaciones del detector'},limitaciones:mode.limits+' No viste imágenes, no certifica técnica ni seguridad. No añadas correcciones de otras variantes ni recomendaciones sobre ajustes que el detector no vio. No cambies la rutina ni registres series.'};
    app.switchAppScreen('coach');$('coach-question').value='Explícame las observaciones de mi revisión de técnica, usando solo el resumen del detector. Distingue lo medido de lo que no se pudo evaluar.';
    message('model','Tu resumen de cámara está disponible para esta conversación. El asistente recibe observaciones, no imágenes. Cuando esté listo, pulsa Consultar al asistente.');refresh();
  }
  window.RendoCoach={refresh,context,setTechniqueActive,explainTechnique};refresh();
})();
