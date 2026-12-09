const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
const { createServer } = require('./serve.cjs');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '.git/audit-dec8/browser');
const PALETTES = ['green', 'blue', 'purple', 'coral'];
// These are layout/WebView emulations, not certification of native Android OS releases.
const DEVICES = [
  { name: 'android-compact', width: 320, height: 640, android: '8.1.0' },
  { name: 'android-phone', width: 360, height: 800, android: '10' },
  { name: 'android-tall', width: 390, height: 844, android: '12' },
  { name: 'android-large', width: 412, height: 915, android: '14' },
  { name: 'android-landscape', width: 800, height: 360, android: '15' },
  { name: 'android-keyboard', width: 360, height: 360, android: '14' },
  { name: 'android-tablet', width: 800, height: 1280, android: '15' },
  { name: 'android-tablet-landscape', width: 1280, height: 800, android: '16' },
  { name: 'android-text-150', width: 390, height: 844, android: '14', textScale: 1.5 },
  { name: 'android-text-200', width: 390, height: 844, android: '14', textScale: 2 }
];
const DIALOGS = ['profile-onboarding-dialog', 'exercise-setmode-dialog', 'exercise-rir-dialog',
  'exercise-tut-dialog', 'exception-dialog', 'exercise-dialog', 'exercise-swap-dialog', 'sprite-viewer-dialog', 'calc-dialog',
  'workout-confirm-start-dialog', 'workout-truncate-dialog', 'restore-days-dialog', 'move-muscle-confirm-dialog',
  'switch-rest-confirm-dialog', 'warmup-preview-dialog', 'sunday-recovery-dialog', 'sunday-confirm-dialog',
  'workout-results-dialog', 'trophy-celebration-dialog', 'trophy-cabinet-dialog'];

async function openCase(page, id, timeout = 3500) {
  await page.evaluate(id => {
    const a = GymApp, v = GYM_VISUALS;
    a.setSimulatedDay('lunes'); a.selectDay('lunes'); a.switchAppScreen('plan');
    const day = a.getState().schedule.lunes, ex = day.exercises[0];
    switch (id) {
      case 'profile-onboarding-dialog': a.openProfileOnboardingDialog(false); break;
      case 'exercise-setmode-dialog': a.openSetModeModal('lunes', ex.id); break;
      case 'exercise-rir-dialog': a.openRirModal('lunes', ex.id); break;
      case 'exercise-tut-dialog': a.openTutModal('lunes', ex.id); break;
      case 'exception-dialog': document.getElementById('btn-open-exception').click(); break;
      case 'exercise-dialog': document.getElementById('btn-add-exercise').click(); break;
      case 'exercise-swap-dialog': a.openExerciseSwapModal('lunes', ex.id); break;
      case 'sprite-viewer-dialog': a.openSpriteViewerDialog(ex); break;
      case 'calc-dialog': a.openCalculatorDialog(); break;
      case 'workout-confirm-start-dialog': a.openConfirmStartWorkoutDialog('lunes', 0); break;
      case 'workout-truncate-dialog': a.startDayWorkoutSession('lunes', 0); a.openWorkoutTruncateDialog(); break;
      case 'restore-days-dialog': a.openRestoreDaysDialog(); break;
      case 'move-muscle-confirm-dialog': a.openMoveMuscleDialog('martes'); break;
      case 'switch-rest-confirm-dialog': a.openSwitchRestConfirmDialog(); break;
      case 'warmup-preview-dialog': {
        const step = v.getWarmupProtocolForDay(day)[0]; a.openWarmupPreviewDialog(step, a.getWarmupStepVisual(step, day), 'lunes'); break;
      }
      case 'sunday-recovery-dialog': a.setSimulatedDay('domingo'); a.selectDay('domingo'); a.openSundayRecoveryDialog(); break;
      case 'sunday-confirm-dialog': a.setSimulatedDay('domingo'); a.selectDay('domingo'); a.openSundayConfirmDialog('lunes'); break;
      case 'workout-results-dialog': {
        const record = { dayId: 'lunes', dayName: 'Lunes', title: day.title, setsDone: 1,
          setsPlanned: day.exercises.reduce((n,e)=>n+e.sets,0), volumeKg: 20, durationText: '02:00',
          dateISO: new Date().toISOString(), isTruncated: true, exercisesDetails: [] };
        a.openWorkoutResultsDialog(record, a.calculateNextWorkoutProjection('lunes')); break;
      }
      case 'trophy-celebration-dialog': a.openTrophyCelebrationDialog(a.TROPHY_TIERS[0]); break;
      case 'trophy-cabinet-dialog': a.openTrophyCabinetDialog(); break;
      default: throw Error('Caso no definido: ' + id);
    }
  }, id);
  await page.locator('#' + id).waitFor({ state: 'visible', timeout });
}

async function closeDialogs(page) {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('dialog[open]')) d.close('cancel');
    GymApp.stopRestTimer(); GymApp.exitWorkoutScreen(); GymApp.setSimulatedDay('lunes');
  });
}

async function inspect(page, selector, accessibility) {
  const layout = await page.locator(selector).evaluate(el => {
    const width = document.documentElement.clientWidth;
    const badControls = [...el.querySelectorAll('button,input,select,textarea')].filter(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' &&
        (r.left < -2 || r.right > width + 2) && !e.closest('#day-tabs-list');
    }).map(e => e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0,35));
    const legacy = [...el.querySelectorAll('*')].filter(e => {
      if (!e.getClientRects().length || e.closest('[class*="sprite"],[class*="avatar"],.warmup-preview-frame,canvas,img')) return false;
      const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)?.map(Number);
      return document.documentElement.dataset.theme === 'light' && c?.length >= 3 &&
        (c.length < 4 || c[3] > .5) && Math.max(...c.slice(0,3)) < 100 && !e.closest('button');
    }).map(e => e.id || e.className).filter(Boolean);
    return { horizontalOverflow: el.scrollWidth > el.clientWidth + 2, badControls,
      legacySurfaces: [...new Set(legacy)], invalidText: /\bundefined\b|\bNaN\b/.test(el.textContent) };
  });
  if (accessibility) {
    const axe = await new AxeBuilder({page}).include(selector).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    layout.violations = axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
  } else layout.violations = [];
  return layout;
}

async function register(page, name = 'Ana Auditoría') {
  await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
  await page.locator('#profile-name-input').fill(name);
  await page.locator('#profile-gender-select').selectOption('female');
  await page.locator('#btn-save-profile').click();
  await page.locator('#profile-onboarding-dialog').waitFor({state:'hidden'});
}

async function functionalFlows(browser, url, report) {
  const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const page = await context.newPage();
  page.on('pageerror',e=>report.javascriptErrors.push(e.message));
  const check = async (name, action) => {
    try { await action(); report.flows.push({name,passed:true}); }
    catch(e) { report.flows.push({name,passed:false,error:e.message}); await page.screenshot({path:path.join(OUT,`flow-${report.flows.length}.png`),fullPage:true}); await closeDialogs(page); }
  };
  await page.goto(url,{waitUntil:'networkidle'});
  await check('Registro obligatorio, nombre y persistencia',async()=>{
    await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
    await page.locator('#profile-name-input').fill(' ');
    await page.locator('#btn-save-profile').click();
    assert.equal(await page.locator('#profile-onboarding-dialog').isVisible(),true);
    await register(page); await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.evaluate(()=>GymApp.getState().userProfile.username),'Ana Auditoría');
  });
  await check('Cancelar agregar ejercicio con campos vacíos y respuesta anterior',async()=>{
    await page.evaluate(()=>{GymApp.setSimulatedDay('lunes');GymApp.selectDay('lunes');GymApp.startDayWorkoutSession('lunes',0);});
    await page.locator('#focus-secondary-menu>summary').click();
    await page.locator('#btn-add-exercise').click();
    const initialCount=await page.evaluate(()=>GymApp.getState().schedule.lunes.exercises.length);
    await page.locator('#edit-exercise-name').fill('Ejercicio añadido');
    await page.evaluate(()=>document.getElementById('exercise-dialog').close('save'));
    await page.waitForFunction(n=>GymApp.getState().schedule.lunes.exercises.length===n+1,initialCount);
    await page.locator('#exercise-dialog').waitFor({state:'hidden'});
    const before=await page.evaluate(()=>JSON.stringify(GymApp.getState().schedule.lunes));
    await page.locator('#btn-add-exercise').click();
    assert.equal(await page.locator('#exercise-dialog').evaluate(e=>e.returnValue),'');
    await page.locator('#edit-exercise-name').fill('CAMBIO CANCELADO');
    await page.keyboard.press('Escape');
    await page.locator('#exercise-dialog').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>JSON.stringify(GymApp.getState().schedule.lunes)),before);
    await page.locator('#btn-add-exercise').click();
    await page.locator('#edit-exercise-name').fill('');
    await page.locator('#exercise-dialog button[aria-label="Cerrar ventana"]').click();
    await page.locator('#exercise-dialog').waitFor({state:'hidden'});
  });
  await check('Calculadora permite cerrar con peso inválido',async()=>{
    await page.evaluate(()=>GymApp.openCalculatorDialog());
    await page.locator('#calc-target-kg').fill('');
    await page.locator('#calc-dialog button[aria-label="Cerrar calculadora"]').click();
    await page.locator('#calc-dialog').waitFor({state:'hidden'});
  });
  await check('Serie, guardar, recargar y reanudar conserva progreso',async()=>{
    await page.evaluate(()=>{GymApp.selectDay('lunes');GymApp.startDayWorkoutSession('lunes',0);});
    await page.locator('#btn-focus-action-set').click();
    const count=await page.evaluate(()=>GymApp.getState().schedule.lunes.exercises.reduce((n,e)=>n+e.completedSets.filter(Boolean).length,0));
    assert.ok(count>0);
    await page.locator('#ui-save-exit').click();await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.evaluate(()=>GymApp.getState().schedule.lunes.exercises.reduce((n,e)=>n+e.completedSets.filter(Boolean).length,0)),count);
  });
  await context.close();
}

async function run({ url, quick = false } = {}) {
  fs.mkdirSync(OUT,{recursive:true});
  let server;
  if (!url) { server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url=`http://127.0.0.1:${server.address().port}`; }
  const browser=await chromium.launch({headless:true});
  const report={date:new Date().toISOString(),engine:browser.version(),flows:[],matrix:[],closures:[],javascriptErrors:[],
    limits:['Emulación de layout/tacto/WebView Chromium; no ejecuta distintas versiones del sistema Android ni dispositivos físicos.','No comprueba barras del sistema, teclado nativo, firma de APK ni Google Play.']};
  const write=()=>fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify(report,null,2));
  try {
    await functionalFlows(browser,url,report);
    for(const device of (quick?DEVICES.slice(0,1):DEVICES)) {
      const context=await browser.newContext({viewport:{width:device.width,height:device.height},isMobile:true,hasTouch:true,
        deviceScaleFactor:device.width>600?2:3,reducedMotion:'reduce',
        userAgent:`Mozilla/5.0 (Linux; Android ${device.android}; LayoutAudit) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36`});
      const page=await context.newPage();page.on('pageerror',e=>report.javascriptErrors.push(device.name+': '+e.message));
      await page.goto(url,{waitUntil:'networkidle'});await register(page);
      if(device.textScale){const session=await context.newCDPSession(page);await session.send('Emulation.setEmulatedOSTextScale',{scale:device.textScale});}
      for(const palette of (quick?['purple']:PALETTES))for(const theme of ['light','dark']) {
        await page.evaluate(({palette,theme})=>{document.querySelector(`#screen-hub [data-ui-palette="${palette}"]`).click();document.querySelector(`#screen-hub [data-ui-theme="${theme}"]`).click();},{palette,theme});
        const accessibility=['android-compact','android-tablet-landscape'].includes(device.name);
        for(const screen of ['home','plan','stats','hub','profile','workout']) {
          await page.evaluate(screen=>{GymApp.selectDay('lunes');if(screen==='workout')GymApp.startDayWorkoutSession('lunes',0);else GymApp.switchAppScreen(screen);document.querySelector(`[data-screen-panel="${screen}"]`).querySelectorAll('details').forEach(e=>{e.removeAttribute('name');e.open=true;});},screen);
          const result=await inspect(page,`[data-screen-panel="${screen}"]`,accessibility);
          const row={device:device.name,palette,theme,scene:screen,...result};report.matrix.push(row);
          if(row.horizontalOverflow||row.badControls.length||row.legacySurfaces.length||row.violations.length||row.invalidText)await page.screenshot({path:path.join(OUT,`${device.name}-${palette}-${theme}-${screen}.png`),fullPage:true});
        }
        for(const id of DIALOGS) {
          try {
            await openCase(page,id);
            const row={device:device.name,palette,theme,scene:id,...await inspect(page,'#'+id,accessibility)};
            report.matrix.push(row);
            if(row.horizontalOverflow||row.badControls.length||row.legacySurfaces.length||row.violations.length||row.invalidText)await page.screenshot({path:path.join(OUT,`${device.name}-${palette}-${theme}-${id}.png`),fullPage:true});
            await page.keyboard.press('Escape');await page.locator('#'+id).waitFor({state:'hidden',timeout:2500});
            if(device===DEVICES[0]&&theme==='light'){
              await openCase(page,id);
              const close=page.locator('#'+id).getByRole('button',{name:/cerrar|cancelar|listo|entendido|volver al inicio|continuar/i}).first();
              if(await close.count()){await close.click();await page.locator('#'+id).waitFor({state:'hidden',timeout:2500});report.closures.push({id,passed:true});}
              else report.closures.push({id,passed:false,error:'No se encontró una salida explícita con nombre accesible'});
            }
          } catch(e){report.matrix.push({device:device.name,palette,theme,scene:id,error:e.message});}
          finally{await closeDialogs(page);}
        }
        write();console.log(`${device.name} ${palette} ${theme}: recorrido terminado`);
      }
      await context.close();
    }
    const issues=report.matrix.filter(x=>x.error||x.horizontalOverflow||x.badControls?.length||x.legacySurfaces?.length||x.violations?.length||x.invalidText);
    report.summary={cases:report.matrix.length,flows:report.flows.length,issues:issues.length,failedFlows:report.flows.filter(x=>!x.passed).length,failedClosures:report.closures.filter(x=>!x.passed).length,javascriptErrors:report.javascriptErrors.length};write();
    console.log(JSON.stringify(report.summary));
    if(Object.entries(report.summary).some(([k,v])=>!['cases','flows'].includes(k)&&v))throw Error('La auditoría encontró incidencias: '+path.join(OUT,'report.json'));
  } finally { await browser.close();if(server)await new Promise(resolve=>server.close(resolve)); }
  return report;
}
module.exports={run,DEVICES,DIALOGS,openCase,inspect,register};
if(require.main===module){const args=process.argv.slice(2),i=args.indexOf('--url');run({quick:args.includes('--quick'),url:i<0?undefined:args[i+1]}).catch(e=>{console.error(e);process.exitCode=1;});}
