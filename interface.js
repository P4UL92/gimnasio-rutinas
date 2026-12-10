(function () {
  'use strict';
  const app = window.GymApp;
  if (!app) return;
  const root = document.documentElement;
  const progressOverview=document.createElement('section');
  progressOverview.id='ui-progress-overview';progressOverview.setAttribute('aria-labelledby','ui-progress-heading');
  progressOverview.innerHTML='<p class="ui-overline">EL ESFUERZO SE CONVIERTE EN HÁBITO</p><h1 id="ui-progress-heading">Cada día suma.</h1><p class="intro-copy">Tu semana, de un vistazo.</p><div class="progress-summary-grid"><article><span>Sesiones esta semana</span><strong id="ui-progress-sessions">0</strong></article><article><span>Series esta semana</span><strong id="ui-progress-sets">0</strong></article><article><span>Sesiones en tu historial</span><strong id="ui-progress-history">0</strong></article></div><div class="ui-week-chart" id="ui-week-chart" role="group" aria-label="Series completadas por día"></div>';
  document.getElementById('stats-top-nav-bar').after(progressOverview);
  const preferenceKey = 'gym_interface_preferences_v1';
  const palettes = { green: 'Verde', blue: 'Azul', purple: 'Violeta', coral: 'Coral' };
  function createPaletteChoices() {
    const fieldset=document.createElement('fieldset');fieldset.className='palette-choices';
    const legend=document.createElement('legend');legend.textContent='Color de la app';fieldset.append(legend);
    for(const [key,label] of Object.entries(palettes)){
      const button=document.createElement('button');button.type='button';button.dataset.uiPalette=key;button.setAttribute('aria-pressed','false');
      const swatch=document.createElement('span');swatch.className='palette-swatch';swatch.dataset.swatch=key;swatch.setAttribute('aria-hidden','true');
      const name=document.createElement('span');name.textContent=label;button.append(swatch,name);fieldset.append(button);
    }
    return fieldset;
  }
  document.querySelector('.appearance-card .ui-switch-row').before(createPaletteChoices());
  const registrationAppearance=document.createElement('section');registrationAppearance.className='registration-appearance';
  const appearanceTitle=document.createElement('h3');appearanceTitle.textContent='Primero, hazla tuya';
  registrationAppearance.append(appearanceTitle,createPaletteChoices());
  const mode=document.querySelector('.theme-choices').cloneNode(true);mode.classList.add('registration-modes');registrationAppearance.append(mode);
  document.querySelector('#profile-form .profile-fieldset .form-row-2').after(registrationAppearance);
  const reducedMotion = () => root.dataset.uiMotion === 'off' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function persistPreferences() {
    try { localStorage.setItem(preferenceKey, JSON.stringify({ theme: root.dataset.theme, palette: root.dataset.palette, motion: root.dataset.uiMotion !== 'off' })); } catch (_) {}
  }
  function setTheme(theme) {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    const color=getComputedStyle(root).getPropertyValue('--ui-bg').trim() || (root.dataset.theme === 'dark' ? '#151a18' : '#f6f7f2');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color);
    const capacitor = window.Capacitor;
    if (capacitor?.isNativePlatform?.()) {
      const appearance = capacitor.registerPlugin?.('RendoAppearance') || capacitor.Plugins?.RendoAppearance;
      appearance?.setTheme({background:color,dark:root.dataset.theme==='dark'}).catch(() => {});
    }
    const label = document.getElementById('ui-theme-label');
    if (label) label.textContent = root.dataset.theme === 'dark' ? 'Día' : 'Noche';
    const toggle = document.getElementById('ui-theme-toggle');
    toggle?.setAttribute('aria-label', `Cambiar a modo ${root.dataset.theme === 'dark' ? 'día' : 'noche'}`);
    toggle?.querySelector('i')?.setAttribute('class', `ui-icon ui-icon-${root.dataset.theme === 'dark' ? 'sun' : 'moon'}`);
    document.querySelectorAll('[data-ui-theme]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.uiTheme === root.dataset.theme)));
    app.renderShareableSummaryCard();
  }
  function setPalette(palette) {
    root.dataset.palette=Object.prototype.hasOwnProperty.call(palettes,palette)?palette:'green';
    document.querySelectorAll('[data-ui-palette]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.uiPalette===root.dataset.palette)));
    setTheme(root.dataset.theme);
  }
  function completedSets(day) { return (day?.exercises || []).reduce((sum, ex) => sum + (ex.completedSets || []).filter(Boolean).length, 0); }
  function simplifyControls() {
    if(!window.document)return;
    const labels = { 'btn-focus-help': 'Ver técnica', 'btn-focus-swap-alt': 'Cambiar ejercicio',
      'btn-save-profile': 'Guardar mi perfil', 'btn-focus-truncate-workout': 'Terminar antes',
      'btn-plan-back-home': '← Volver a Hoy', 'btn-stats-back-home': '← Volver a Hoy',
      'btn-hub-back-home': '← Volver a Hoy', 'btn-profile-back-home': '← Volver a Hoy' };
    for(const [id,text] of Object.entries(labels)){const el=document.getElementById(id);if(el && el.textContent!==text)el.textContent=text;}
    const action=document.getElementById('focus-btn-action-text');
    if(action && /Serie (\d+) Completada - Descansar/.test(action.textContent))action.textContent=action.textContent.replace(/Serie (\d+) Completada - Descansar/,'Completar serie $1 y descansar');
    document.querySelectorAll('button:not(.bottom-nav-btn):not(#btn-quick-start):not([data-ui-theme])').forEach(button=>{
      const walk=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);
      while(walk.nextNode()){
        const node=walk.currentNode;
        const text=node.nodeValue.replace(/^[\s\p{Extended_Pictographic}\uFE0F\u200D]+(?=[\p{L}\p{N}])/u,'');
        if(text!==node.nodeValue && /\p{Extended_Pictographic}/u.test(node.nodeValue))node.nodeValue=text;
      }
    });
  }
  function refresh() {
    const state = app.getState();
    const day = state.schedule[state.selectedDay];
    if (!day) return;
    const isRest = !day.exercises?.length;
    document.getElementById('ui-today-date').textContent = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const username=state.userProfile?.username || state.userProfile?.name || 'Atleta';
    document.getElementById('home-greeting-title').textContent = state.userProfile?.configured ? `Vamos a por ello, ${username}.` : 'Tu próxima mejor versión.';
    document.getElementById('ui-progress-heading').textContent=state.userProfile?.configured ? `${username}, cada día suma.` : 'Cada día suma.';
    document.getElementById('home-today-day-tag').textContent = day.dayName;
    document.getElementById('home-today-muscle').textContent = isRest ? 'Un respiro también es progreso.' : (day.muscleGroup || day.title);
    const totalSets = (day.exercises || []).reduce((sum, ex) => sum + Number(ex.sets || 4), 0);
    document.getElementById('home-today-meta').textContent = isRest ? 'Recarga energía para tu próxima sesión.' : `${day.exercises.length} ejercicios · ${totalSets} series · ${day.estimatedMinutes || 55} min aprox.`;
    const doneSets = completedSets(day);
    const finished = totalSets > 0 && doneSets === totalSets;
    document.getElementById('ui-start-label').textContent = isRest ? 'Ver mi semana' : finished ? 'Ver mi sesión completada' : doneSets ? 'Continuar entrenamiento' : 'Comenzar entrenamiento';
    document.getElementById('ui-session-caption').textContent = isRest ? 'Puedes organizar tus próximos entrenamientos.' : doneSets ? `${doneSets} de ${totalSets} series listas. Tu avance está guardado.` : 'Calentamiento incluido. Te guiamos paso a paso.';
    document.querySelector('.session-route').hidden = isRest;
    const routine = document.getElementById('ui-routine-preview');
    routine.replaceChildren();
    (day.exercises || []).forEach((ex, i) => {
      const item = document.createElement('li');
      const number = document.createElement('span');number.className='routine-number';number.textContent=String(i+1).padStart(2,'0');
      const copy = document.createElement('div');const name = document.createElement('strong');name.textContent=ex.name;
      const meta = document.createElement('small');meta.textContent=`${ex.sets || 4} series × ${ex.reps || 12} repeticiones`;
      copy.append(name,meta);item.append(number,copy);
      if ((ex.completedSets || []).filter(Boolean).length === Number(ex.sets || 4)) {item.classList.add('is-done');const check=document.createElement('span');check.textContent='✓';check.setAttribute('aria-label','Completado');item.append(check);}
      routine.append(item);
    });
    document.getElementById('ui-rest-note').hidden = !isRest;
    const trainingDays = Object.values(state.schedule).filter(d => d.exercises?.length);
    const done = trainingDays.filter(d => d.exercises.every(ex => (ex.completedSets || []).filter(Boolean).length >= Number(ex.sets || 4))).length;
    document.getElementById('ui-week-count').textContent=String(done);
    const percent = trainingDays.length ? Math.round(done/trainingDays.length*100) : 0;
    document.getElementById('ui-week-fill').style.width=`${percent}%`;
    document.getElementById('ui-week-message').textContent = done ? `${done} de ${trainingDays.length} sesiones. Sigue a tu ritmo.` : 'Lo importante es empezar. Lo demás, paso a paso.';
    document.getElementById('ui-progress-sessions').textContent=String(done);
    document.getElementById('ui-progress-sets').textContent=String(trainingDays.reduce((sum,d)=>sum+completedSets(d),0));
    document.getElementById('ui-progress-history').textContent=String((state.history || []).length);
    const chart=document.getElementById('ui-week-chart');chart.replaceChildren();
    for(const day of Object.values(state.schedule)){
      const total=(day.exercises || []).reduce((sum,ex)=>sum+Number(ex.sets || 4),0);
      const completed=completedSets(day);const column=document.createElement('div');column.className='ui-chart-column';
      const bar=document.createElement('div');bar.className='ui-chart-track';const fill=document.createElement('span');fill.style.height=`${total?Math.round(completed/total*100):0}%`;bar.append(fill);
      const label=document.createElement('span');label.textContent=day.shortName || day.dayName.slice(0,3);
      const value=document.createElement('small');value.textContent=total?`${completed}/${total}`:'Descanso';
      column.append(bar,label,value);chart.append(column);
    }
    const progress=document.querySelector('.ui-progress-track');
    progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Sesiones de la semana');
    progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');progress.setAttribute('aria-valuenow',String(percent));
    document.querySelectorAll('#bottom-app-nav .bottom-nav-btn').forEach(button => {
      const active = button.dataset.navScreen === (['plan','workout'].includes(state.activeScreen)?'home':state.activeScreen);
      button.classList.toggle('is-active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    const title = document.getElementById('header-screen-title');
    if(title) title.textContent = ({home:'Tu espacio',plan:'Tu semana',stats:'Tu progreso',coach:'Tu entrenador',hub:'Tus ajustes',profile:'Mi perfil'})[state.activeScreen] || 'Entrenamiento';
    const days = document.getElementById('day-tabs-nav');
    const weekSlot = document.querySelector('.today-week-slot');
    if(state.activeScreen==='home') {weekSlot.append(days);days.hidden=false;}
    else {document.querySelector('.app-header').append(days);days.hidden=state.activeScreen!=='plan';}
    const themeControl=document.getElementById('ui-theme-toggle');
    if(state.activeScreen==='workout')document.querySelector('.focus-screen-topbar').append(themeControl);
    else document.querySelector('.brand-row').append(themeControl);
    simplifyControls();
  }
  document.getElementById('ui-theme-toggle').addEventListener('click',()=>{setTheme(root.dataset.theme==='dark'?'light':'dark');persistPreferences();});
  document.querySelectorAll('[data-ui-theme]').forEach(button=>button.addEventListener('click',()=>{setTheme(button.dataset.uiTheme);persistPreferences();}));
  document.querySelectorAll('[data-ui-palette]').forEach(button=>button.addEventListener('click',()=>{setPalette(button.dataset.uiPalette);persistPreferences();}));
  const motionToggle=document.getElementById('ui-motion-toggle');
  motionToggle.checked=root.dataset.uiMotion!=='off';
  motionToggle.addEventListener('change',()=>{root.dataset.uiMotion=motionToggle.checked?'on':'off';persistPreferences();});
  document.getElementById('btn-quick-start').addEventListener('click',()=>{
    const state=app.getState();
    if(!state.userProfile?.configured){app.openProfileOnboardingDialog(true);return;}
    if(!state.schedule[state.selectedDay]?.exercises?.length)app.switchAppScreen('plan');
    else app.startDayWorkoutSession(state.selectedDay,null);
    refresh();
  });
  document.getElementById('ui-open-plan').addEventListener('click',()=>app.switchAppScreen('plan'));
  document.getElementById('ui-open-progress').addEventListener('click',()=>app.switchAppScreen('stats'));
  document.getElementById('ui-save-exit').addEventListener('click',()=>{app.pauseSessionStopwatch();app.exitWorkoutScreen();app.switchAppScreen('home');});
  document.querySelector('.focus-topbar-left').append(document.getElementById('ui-save-exit'));
  document.addEventListener('click',()=>queueMicrotask(simplifyControls));
  let feedbackTimer;
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const state=app.getState();const dayKey=state.selectedDay;const before=completedSets(state.schedule[dayKey]);
    if(button.id!=='btn-focus-action-set' && button.id!=='btn-finish-focus-warmup')return;
    const warmup=button.id==='btn-finish-focus-warmup';
    // Native clicks can flush microtasks between capture and the target listener.
    // Wait for the whole click dispatch before checking the updated training state.
    setTimeout(()=>{
      if(!window.document)return;
      const afterState=app.getState();
      if(!warmup && completedSets(afterState.schedule[dayKey])<=before)return;
      const feedback=document.getElementById('ui-action-feedback');
      const username=afterState.userProfile?.username || afterState.userProfile?.name;
      feedback.textContent=warmup?'✓ Paso completado':(username?`✓ Una serie más, ${username}. ¡Bien hecho!`:'✓ Una serie más. ¡Bien hecho!');
      feedback.classList.remove('is-visible');void feedback.offsetWidth;feedback.classList.add('is-visible');
      clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.classList.remove('is-visible'),1900);
      if(!reducedMotion())document.querySelector('.focus-active-set-card')?.animate?.([{transform:'scale(1)'},{transform:'scale(1.015)'},{transform:'scale(1)'}],{duration:300,easing:'ease-out'});
    },0);
  },true);
  document.addEventListener('gym:render',refresh);
  document.addEventListener('gym:screen-change',refresh);
  setPalette(root.dataset.palette);refresh();
})();
