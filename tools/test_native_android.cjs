const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { _android } = require('playwright');
const { options } = require('./android_toolchain.cjs');
const { openCase, DIALOGS, inspect } = require('./audit_browser.cjs');
const ROOT = path.resolve(__dirname, '..');
const PACKAGE = 'com.p4ul92.gimnasiorutinas';
const adb = path.join(options([]).sdkDir || '', 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const serial = process.argv[2];
const OUT = path.join(ROOT, '.git/native-validation', serial || 'unknown');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function command(...args) { return execFileSync(adb, ['-s', serial, ...args], { encoding: 'utf8', timeout: 45000, killSignal:'SIGKILL' }).trim(); }
async function until(action, timeout = 60000) {
  const end = Date.now() + timeout; let error;
  while (Date.now() < end) { try { return await action(); } catch (e) { error = e; await sleep(500); } }
  throw error || new Error('Android timed out');
}
async function connect() {
  const pid = command('shell', 'pidof', PACKAGE).split(' ')[0];
  assert.match(pid, /^\d+$/);
  const devices = await _android.devices();
  const device = devices.find(d => d.serial() === serial);
  assert.ok(device, 'El controlador Android no encuentra el emulador');
  try {
    const view = await device.webView({ pkg: PACKAGE }, { timeout: 30000 });
    const page = await view.page();
    await page.waitForFunction(() => window.GymApp || document.getElementById('webview-update-notice'), null, { timeout: 20000 });
    await page.waitForFunction(() => !document.getElementById('launch-intro')?.open, null, {timeout:10000});
    return { device, page, pid };
  } catch (error) { await device.close(); throw error; }
}
function screenshot(name) {
  fs.writeFileSync(path.join(OUT, name + '.png'), execFileSync(adb, ['-s', serial, 'exec-out', 'screencap', '-p'], { timeout: 30000, killSignal:'SIGKILL' }));
}
async function run() {
  assert.match(serial || '', /^emulator-\d+$/, 'Indica el serial de un emulador de auditoría');
  const avd = command('emu', 'avd', 'name').split(/\r?\n/)[0];
  assert.match(avd, /^RendoFit_Audit_/, 'Solo se permite restablecer una instancia de auditoría creada para Rendo Fit');
  fs.mkdirSync(OUT, { recursive: true });
  const report = { avd, serial, android: command('shell', 'getprop', 'ro.build.version.release'), api: command('shell', 'getprop', 'ro.build.version.sdk'),
    physicalDevice: false, passed:false, cases: [], javascriptErrors: [] };
  const record = name => { report.cases.push(name); fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify(report,null,2)); console.log("PASS: " + name); };
  let connection;
  const attach = async () => {
    connection = await until(connect);
    connection.page.on('pageerror', e => report.javascriptErrors.push(e.message));
    connection.page.on('console', m => {if (m.type()==='warning' || m.type()==='error') (report.consoleMessages ||= []).push(m.text().slice(0,500));});
    return connection.page;
  };
  try {
    report.pageSizeBytes = Number(command('shell','getconf','PAGESIZE'));
    if (report.api === '37') assert.equal(report.pageSizeBytes,16384,'La imagen Android 17 de esta matriz usa páginas de 16 KB');
    command('shell', 'pm', 'clear', PACKAGE);
    command('shell', 'wm', 'dismiss-keyguard');
    command('shell', 'am', 'start', '-W', '-n', PACKAGE + '/.MainActivity');
    let page = await attach();
    report.webview = await page.evaluate(() => navigator.userAgent);
    const engineVersion = Number(report.webview.match(/Chrome\/(\d+)/)?.[1]);
    if (engineVersion < 106) {
      report.testScope = 'unsupported_webview_notice';
      assert.equal(await page.evaluate(() => !!document.getElementById('webview-update-notice')), true);
      assert.equal(await page.evaluate(() => !!window.GymApp), false);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.match(await page.evaluate(() => document.querySelector('main a').href), /^https:\/\/play\.google\.com\/store\/apps\/details\?id=com.google.android.webview$/);
      screenshot('webview-update-notice');
      record('WebView antiguo muestra instrucciones de actualización sin iniciar la app incompatible');
      report.passed = true;
      return;
    }
    report.testScope = 'full_native_flows';
    await page.locator('#profile-onboarding-dialog').waitFor({ state: 'visible' });
    await page.locator('#profile-name-input').fill('Ana Android');
    await page.locator('#profile-gender-select').selectOption('female');
    await page.locator('#btn-save-profile').click();
    await page.locator('#profile-onboarding-dialog').waitFor({ state: 'hidden' });
    record('Registro en WebView nativa');
    await page.evaluate(() => GymApp.openCalculatorDialog(100, 12));
    await page.locator('#calc-dialog').waitFor({ state: 'visible' });
    const originalHeight = await page.evaluate(() => innerHeight);
    const box = await page.locator('#calc-target-kg').boundingBox();
    const dpr = await page.evaluate(() => devicePixelRatio);
    const hierarchy = await until(() => {
      command('shell', 'rm', '-f', '/sdcard/rendo-fit-window.xml');
      try { command('shell', 'uiautomator', 'dump', '/sdcard/rendo-fit-window.xml'); }
      catch (error) {
        // Some images kill the dumper during cleanup after a successful write.
        // Accept only that case, and validate the newly created XML below.
        if (error.status !== 137 || !String(error.stdout).includes('UI hierchary dumped to:')) throw error;
      }
      const xml = command('shell', 'cat', '/sdcard/rendo-fit-window.xml');
      assert.match(xml, /<hierarchy[\s>]/);
      assert.ok(xml.includes('android.webkit.WebView'));
      return xml;
    }, 20000);
    const bounds = hierarchy.match(/class="android.webkit.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    assert.ok(bounds, 'Ubicación de WebView en la jerarquía Android');
    command('shell', 'input', 'tap', String(Math.round(Number(bounds[1]) + (box.x + box.width / 2) * dpr)), String(Math.round(Number(bounds[2]) + (box.y + box.height / 2) * dpr)));
    await page.waitForFunction(height => innerHeight < height - 50, originalHeight, { timeout: 10000 });
    const imeState = command('shell', 'dumpsys', 'input_method');
    report.keyboardInputTypes = [...imeState.matchAll(/\binputType=0x([0-9a-f]+)/gi)].map(m => m[1]);
    assert.ok(report.keyboardInputTypes.some(t => (parseInt(t,16) & 15) === 2), 'Android recibe un campo numérico, no una conexión de texto genérica');
    await page.locator('#calc-target-kg').fill('');
    command('shell','input','text','102.5');
    // adb returns before WebView necessarily consumes the final IME events.
    await page.waitForFunction(()=>document.getElementById('calc-target-kg')?.value==='102.5',null,{timeout:10000});
    assert.equal(await page.locator('#calc-target-kg').inputValue(),'102.5','Se puede introducir un peso decimal desde el teclado Android');
    await page.locator('#calc-target-kg').fill('100');
    record('Teclado numérico e introducción decimal mediante Android');
    screenshot('native-keyboard');
    command('shell', 'input', 'keyevent', '4');
    await page.waitForFunction(height => innerHeight >= height - 5, originalHeight);
    // Layout can recover before Android finishes hiding the IME. A second
    // immediate key can still be consumed by the keyboard instead of the app.
    // Check the native state too; keep the dialog-close assertion unchanged.
    await until(() => {
      const state=command('shell','dumpsys','input_method');
      fs.writeFileSync(path.join(OUT,'input-method-state.txt'),state);
      // mIsInputViewShown describes the IME's input view and can stay true
      // while its window is hidden. Use the manager's current mInputShown,
      // before any historical/client state, as AndroidX UI Automator does.
      const shown=state.match(/\bmInputShown=(true|false)\b/);
      assert.ok(shown,'Android debe exponer el estado actual del teclado');
      assert.equal(shown[1],'false','El teclado nativo debe haber terminado de ocultarse');
    },10000);
    await sleep(500);
    assert.equal(await page.locator('#calc-dialog').isVisible(), true, 'El primer Atrás cierra el teclado, conservando el formulario');
    record('Teclado nativo reduce el área y Atrás lo cierra antes del diálogo');
    command('shell', 'input', 'keyevent', '4');
    await page.locator('#calc-dialog').waitFor({ state: 'hidden' });
    record('Atrás cierra la calculadora');
    await page.evaluate(() => { GymApp.selectDay('lunes'); GymApp.switchAppScreen('home'); });
    await page.locator('#btn-quick-start').click();
    for (let i = 0; i < 12 && await page.locator('#focus-warmup-view').isVisible(); i++) await page.locator('#btn-finish-focus-warmup').click();
    await page.locator('#focus-sprite-stage').waitFor({ state: 'visible' });
    await page.locator('#btn-focus-action-set').click();
    const count = await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length);
    assert.equal(count, 1);
    screenshot('workout-portrait');
    const elapsedBeforeBackground = await page.evaluate(() => GymApp.getStopwatchElapsedMs());
    assert.ok(elapsedBeforeBackground > 0, 'Cronómetro iniciado durante la sesión');
    await sleep(1500);
    command('shell', 'input', 'keyevent', '3');
    // requestAnimationFrame stops when the activity is hidden; background
    // persistence must be observed with timer polling rather than RAF polling.
    await page.waitForFunction(before => JSON.parse(localStorage.getItem('gym_rutinas_pro_state_v1')).sessionStopwatchByDay.lunes.elapsedMs >= before, elapsedBeforeBackground, {polling:250,timeout:15000});
    await sleep(1500);
    command('shell', 'am', 'force-stop', PACKAGE);
    await connection.device.close(); connection = null;
    command('shell', 'am', 'start', '-W', '-n', PACKAGE + '/.MainActivity');
    page = await attach();
    assert.equal(await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length), count);
    const restoredDuration = await page.evaluate(() => GymApp.getState().sessionStopwatchByDay.lunes?.elapsedMs);
    assert.ok(restoredDuration >= elapsedBeforeBackground, 'Duración guardada en el día entrenado');
    report.stopwatch = {elapsedBeforeBackground, restoredDuration};
    // A cold launch can select today's day. Restore the trained day before
    // asking for its clock, which is intentionally stored separately per day.
    await page.evaluate(() => GymApp.selectDay('lunes'));
    assert.ok(await page.evaluate(() => GymApp.getStopwatchElapsedMs()) > 0, 'Guardar duración antes de la muerte del proceso');
    const seconds = Math.floor(restoredDuration / 1000);
    const restoredClock = [Math.floor(seconds / 3600),Math.floor(seconds % 3600 / 60),seconds % 60].map(n=>String(n).padStart(2,'0')).join(':');
    assert.equal(await page.locator('#focus-stopwatch-display').textContent(),restoredClock,'El reloj visible refleja la duración restaurada');
    record('Serie y cronómetro conservados tras segundo plano y muerte del proceso');
    command('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0');
    command('shell', 'settings', 'put', 'system', 'user_rotation', '1');
    await page.waitForFunction(() => innerWidth > innerHeight);
    assert.equal(await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length), count);
    screenshot('workout-landscape');
    record('Rotación Android conserva la sesión');
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => document.querySelector('#screen-hub [data-ui-theme="' + theme + '"]').click(), theme);
      for (const id of DIALOGS) {
        await openCase(page, id, 15000);
        const layout = await inspect(page, '#' + id, false);
        assert.equal(layout.horizontalOverflow, false, id + ': desbordamiento horizontal');
        assert.deepEqual(layout.badControls, [], id + ': controles fuera de pantalla');
        assert.deepEqual(layout.legacySurfaces, [], id + ': superficies fuera del tema');
        assert.equal(layout.invalidText, false, id + ': texto inválido');
        const close = page.locator('#' + id).getByRole('button', { name: /cerrar|cancelar|listo|entendido|volver al inicio|continuar/i }).first();
        await close.click(); await page.locator('#' + id).waitFor({ state: 'hidden' });
        record(theme + ': cierre ' + id);
      }
    }
    command('shell', 'settings', 'put', 'system', 'user_rotation', '0');
    await page.waitForFunction(() => innerHeight > innerWidth);
    await page.evaluate(() => {
      GymApp.switchAppScreen('hub');
      document.querySelectorAll('#screen-hub details').forEach(d => { d.removeAttribute('name'); d.open = true; });
    });
    for (const [button, filename] of [['#btn-export-json', 'rendo-fit-backup.json'], ['#btn-export-csv', 'rendo-fit-reporte-lunes.csv'], ['#btn-download-share-card', 'rendo-fit-lunes.png']]) {
      await page.locator(button).click();
      const bytes = await until(() => {
        const bytes = execFileSync(adb, ['-s', serial, 'exec-out', 'run-as', PACKAGE, 'cat', 'cache/rendo-exports/' + filename], { timeout: 15000, killSignal:'SIGKILL' });
        assert.ok(bytes.length > 100); return bytes;
      });
      if (filename.endsWith('.json')) assert.equal(JSON.parse(bytes.toString('utf8')).userProfile.username, 'Ana Android');
      if (filename.endsWith('.csv')) assert.ok(bytes.toString('utf8').includes('Fecha Exportacion'));
      if (filename.endsWith('.png')) assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      // Activity history contains a chooser before it owns focus. Sending Back
      // then navigates the underlying app and leaves the chooser arriving late.
      await until(() => { assert.match(command('shell', 'dumpsys', 'activity', 'activities'), /(?:mResumedActivity|topResumedActivity|mTopResumedActivity)[^\n]*ChooserActivity/); return true; });
      screenshot('export-' + filename.split('.').pop());
      command('shell', 'input', 'keyevent', '4');
      await until(() => { assert.match(command('shell', 'dumpsys', 'activity', 'activities'), /(?:mResumedActivity|topResumedActivity|mTopResumedActivity)[^\n]*com\.p4ul92\.gimnasiorutinas\/\.MainActivity/); return true; });
      await page.waitForFunction(() => document.visibilityState === 'visible');
      assert.equal(await page.evaluate(() => GymApp.getState().activeScreen),'hub','Cancelar el selector conserva Ajustes');
      record('Archivo nativo y selector Android: ' + filename);
    }
    command('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable');
    assert.equal(command('shell', 'settings', 'get', 'global', 'airplane_mode_on'), '1');
    command('shell', 'svc', 'wifi', 'disable');
    command('shell', 'svc', 'data', 'disable');
    await page.reload(); await page.waitForFunction(() => window.GymApp?.getState().userProfile.username === 'Ana Android');
    const mediaFiles = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/auditoria-media-2026-12-08.json'), 'utf8')).files.map(f => f.path);
    const imageCount = await page.evaluate(async paths => {
      for (const path of paths) {
        const image = new Image(); image.src = path; await image.decode();
        if (image.naturalWidth !== 1536 || image.naturalHeight !== 512) throw new Error('Imagen inválida: ' + path);
      }
      return paths.length;
    }, mediaFiles);
    assert.equal(imageCount, 186);
    record('186 láminas de hombre, mujer y calentamiento decodificadas sin conexión');
    const screenBeforeBack = await page.evaluate(() => GymApp.getState().activeScreen);
    await page.evaluate(() => GymApp.openCalculatorDialog());
    command('shell', 'input', 'keyevent', '4');
    await page.locator('#calc-dialog').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => GymApp.getState().activeScreen), screenBeforeBack, 'Atrás no se duplica tras recargar la WebView');
    record('Un único evento Atrás después de recargar');
    screenshot('offline-home');
    record('Arranque sin red tras activar modo avión');
    assert.deepEqual(report.javascriptErrors, []);
    report.passed = true;
    console.log(`PASS: Android ${report.android}, ${report.cases.length} verificaciones nativas.`);
  } catch (error) {
    report.passed = false; report.error = error.stack;
    // A closed WebView can be an app renderer failure, Android System UI ANR,
    // or host resource pressure. Preserve system evidence instead of treating
    // every disconnected inspector as an application JavaScript failure.
    for (const [name,args] of Object.entries({
      'system-logcat':['logcat','-d','-t','2000'],
      'last-anr':['shell','dumpsys','activity','lastanr'],
      'app-memory':['shell','dumpsys','meminfo',PACKAGE],
      'activity-state':['shell','dumpsys','activity','activities']
    })) {try {fs.writeFileSync(path.join(OUT,name+'.txt'),command(...args));} catch (_) {}}
    try {report.nativeCrashLog=command('logcat','-b','crash','-d','-t','150');} catch (_) {}
    try { report.failureLayout = await connection?.page.evaluate(() => ({
      width:innerWidth,height:innerHeight,visibility:document.visibilityState,focused:document.activeElement?.id,
      dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>({id:d.id,rect:d.getBoundingClientRect().toJSON(),display:getComputedStyle(d).display,visibility:getComputedStyle(d).visibility,checkVisibility:d.checkVisibility?.()}))
    })); } catch (_) {}
    try { screenshot('failure'); } catch (_) {}
    throw error;
  } finally {
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    try { command('shell', 'cmd', 'connectivity', 'airplane-mode', 'disable'); command('shell', 'svc', 'wifi', 'enable'); command('shell', 'settings', 'put', 'system', 'user_rotation', '0'); } catch (_) {}
    if (connection) await connection.device.close();
  }
}
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
