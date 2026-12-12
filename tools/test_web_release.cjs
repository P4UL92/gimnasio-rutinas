const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { chromium } = require('playwright');
const { prepareWebRelease, WEB_FILES } = require('./prepare_web_release.cjs');

const root = path.resolve(__dirname, '..');
const artifacts = path.join(root, '.git', 'audit-dec8');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.wasm':'application/wasm', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

function startServer(directory) {
  const server = http.createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://release.localhost').pathname); }
    catch { response.writeHead(400).end(); return; }
    const file = path.resolve(directory, pathname === '/' ? 'index.html' : `.${pathname}`);
    const relative = path.relative(directory, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404).end(); return;
    }
    response.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
    });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function browserCheck(output, manifest) {
  const server = await startServer(output);
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [], failedRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`); });
    const base = `http://release.localhost:${server.address().port}/`;
    const started = Date.now();
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.locator('#profile-onboarding-dialog').waitFor({ state: 'visible' });
    const bootMs = Date.now() - started;
    await page.locator('#profile-name-input').fill('Prueba distribución');
    await page.locator('#profile-gender-select').selectOption('female');
    await page.locator('#btn-save-profile').click();
    await page.locator('#profile-onboarding-dialog').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => GymApp.getState().userProfile.username), 'Prueba distribución');
    for (const palette of ['green', 'blue', 'purple', 'coral']) {
      for (const theme of ['light', 'dark']) {
        await page.evaluate(({ palette, theme }) => {
          GymApp.switchAppScreen('hub');
          document.querySelector(`#screen-hub [data-ui-palette="${palette}"]`).click();
          document.querySelector(`#screen-hub [data-ui-theme="${theme}"]`).click();
        }, { palette, theme });
        assert.equal(await page.locator('html').getAttribute('data-palette'), palette);
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      }
    }
    await page.evaluate(() => { GymApp.switchAppScreen('home'); GymApp.selectDay('lunes'); });
    await page.locator('#btn-quick-start').click();
    for (let step = 0; step < 12 && await page.locator('#focus-warmup-view').isVisible(); step++) {
      await page.locator('#btn-finish-focus-warmup').click();
    }
    await page.locator('#focus-sprite-stage').waitFor({ state: 'visible' });
    await page.locator('#btn-focus-action-set').click();
    const completed = await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length);
    assert.equal(completed, 1, 'La primera serie debe registrarse en código ofuscado');
    await page.locator('#ui-save-exit').click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length), completed);
    assert.equal(await page.locator('html').getAttribute('data-palette'), 'coral');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.evaluate(() => GymApp.openCalculatorDialog(100, 12));
    assert.match(await page.locator('#calc-plate-summary-line').textContent(), /2 × 40 kg = 100 kg/);
    assert.ok(!/undefined|NaN/.test(await page.locator('#calc-dialog').textContent()));
    await page.getByRole('button', { name: 'Cerrar calculadora', exact: true }).click();
    await page.locator('#calc-dialog').waitFor({ state: 'hidden' });
    const media = await page.evaluate(async () => {
      const exercise = GymApp.getState().schedule.lunes.exercises[0];
      const info = GYM_VISUALS.getExerciseSpriteInfo(exercise, 'female');
      const image = new Image(); image.src = info.spriteUrl; await image.decode();
      return { url: image.src, width: image.naturalWidth, height: image.naturalHeight, frames: info.frames };
    });
    assert.match(media.url, /verified\/female\//);
    assert.equal(media.width, 1536); assert.equal(media.height, 512); assert.equal(media.frames, 3);

    // A .localhost hostname is a secure loopback origin, but it takes the real
    // production service-worker path, unlike the app's development bypass.
    await page.evaluate(() => Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(() => reject(new Error('La caché offline no terminó de instalarse en 30 segundos.')), 30000))
    ]));
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const cacheNames = await page.evaluate(() => caches.keys());
    assert.ok(cacheNames.includes(manifest.cacheName), 'La caché debe corresponder al contenido de la distribución');
    await context.setOffline(true);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.GymApp?.getState().userProfile.username === 'Prueba distribución').catch(async error => {
      fs.writeFileSync(path.join(artifacts, 'release-offline-error.json'), JSON.stringify({ errors, failedRequests,
        state: await page.evaluate(async () => ({ title: document.title, ready: document.readyState, app: !!window.GymApp,
          profile: window.GymApp?.getState().userProfile, storage: localStorage.getItem('gym_rutinas_pro_state_v1'),
          caches: await caches.keys(), text: document.body.innerText.slice(0, 1000) })) }, null, 2));
      await page.screenshot({ path: path.join(artifacts, 'release-offline-error.png'), fullPage: true });
      throw error;
    });
    assert.equal(await page.evaluate(() => GymApp.getState().schedule.lunes.exercises[0].completedSets.filter(Boolean).length), completed);
    await page.evaluate(() => { GymApp.switchAppScreen('home'); GymApp.selectDay('lunes'); });
    assert.match(await page.locator('#ui-start-label').textContent(), /Continuar/);
    const pose=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const worker=new Worker(new URL('./technique-worker.js',location.href),{type:'module'});
      const timeout=setTimeout(()=>{worker.terminate();reject(Error('Detector offline agotó el tiempo'));},60000);
      worker.onerror=e=>{clearTimeout(timeout);worker.terminate();reject(Error(e.message));};
      worker.onmessage=async e=>{if(e.data.type==='ready'){const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const bitmap=await createImageBitmap(canvas);worker.postMessage({type:'frame',bitmap,timestamp:100},[bitmap]);}else{clearTimeout(timeout);worker.terminate();if(e.data.type==='error')reject(Error(e.data.message));else resolve({type:e.data.type,count:e.data.poseCount,headVerified:e.data.headVerified,headAnalysis:e.data.headAnalysis});}};
      worker.postMessage({type:'init',verifyHead:true});
    }));
    assert.deepEqual(pose,{type:'pose',count:0,headVerified:false,headAnalysis:'required'});
    const {portraitControl,headWorkerControl,assertHeadControl}=require('./technique_head_control.cjs');
    const portrait=await portraitControl();
    const heads=await page.evaluate(headWorkerControl,'data:image/jpeg;base64,'+portrait.bytes.toString('base64'));assertHeadControl(heads);
    const catalog=await page.evaluate(()=>({count:Object.values(RendoTechniqueEngine.MODES).filter(p=>p.category==='training').length,extension:RendoTechniqueEngine.MODES['quad-extension'].up,curl:RendoTechniqueEngine.MODES['seated-hamstring-curl'].up,unknown:RendoTechniqueEngine.resolveExercise({name:'Curl inventado XYZ',spriteType:'auto'})}));
    assert.deepEqual(catalog,{count:82,extension:true,curl:false,unknown:null});
    await page.evaluate(()=>{GymApp.switchAppScreen('coach');RendoTechnique.open();});await page.locator('#technique-mode').selectOption('quad-extension');assert.match(await page.locator('#technique-guide').textContent(),/rodillas flexionadas/);await page.locator('#technique-close').click();await page.locator('#technique-dialog').waitFor({state:'hidden'});
    assert.deepEqual(errors, []);
    assert.deepEqual(failedRequests, []);
    await context.setOffline(false);
    const swFile=path.join(output,'sw.js'),swSource=fs.readFileSync(swFile,'utf8');
    const nextCache=manifest.cacheName+'-update-control';
    assert.ok(swSource.includes(manifest.cacheName));
    fs.writeFileSync(swFile,swSource.replaceAll(manifest.cacheName,nextCache));
    try {
      await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
      await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
      assert.ok(await page.evaluate(name=>caches.has(name),manifest.cacheName),'Una pantalla abierta conserva su versión');
      await page.close();
      const updated=await context.newPage();
      await updated.goto(base,{waitUntil:'networkidle'});
      await updated.waitForFunction(async name=>!(await caches.has(name)),manifest.cacheName);
      assert.ok(await updated.evaluate(name=>caches.has(name),nextCache),'La nueva versión se activa al reabrir');
      assert.equal(await updated.evaluate(()=>GymApp.getState().userProfile.username),'Prueba distribución');
    } finally { fs.writeFileSync(swFile,swSource); }
    return { bootMs, themes: 8, media, offline: true, poseWorkerOffline:true, headWorkerOffline:true, frontalAndCroppedHeadControls:true, coherentUpdate:true, registered: true, seriesPersisted: true, runtimeErrors: errors };
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

async function run() {
  fs.mkdirSync(artifacts, { recursive: true });
  const fixture = fs.mkdtempSync(path.join(artifacts, 'release-fixture-'));
  // These are isolated source snapshots. No app source or current user data is modified.
  for (const relative of WEB_FILES) fs.copyFileSync(path.join(root, relative), path.join(fixture, relative));
  fs.cpSync(path.join(root, 'assets'), path.join(fixture, 'assets'), { recursive: true });
  const original = new Map(WEB_FILES.map(file => [file, digest(fs.readFileSync(path.join(fixture, file)))]));
  const outputDir = path.join(fixture, 'release-web');
  const first = await prepareWebRelease({ root: fixture, outputDir });
  assert.ok(first.manifest.files.length > 200);
  assert.ok(first.manifest.files.some(file => file.path === 'app.js' && file.obfuscated));
  for (const file of first.manifest.files) {
    const output = fs.readFileSync(path.join(outputDir, file.path));
    assert.equal(digest(output), file.sha256);
    if (file.path.startsWith('assets/')) assert.equal(file.sha256, file.sourceSha256, `Imagen alterada: ${file.path}`);
    // Upstream Apache runtime is kept verbatim, including its inert source-map
    // comment; no .map is copied. Our own protected scripts expose no map.
    if (WEB_FILES.includes(file.path) && file.path.endsWith('.js')) assert.ok(!output.includes(Buffer.from('//# sourceMappingURL=')));
  }
  assert.ok(!fs.existsSync(path.join(outputDir, 'package.json')));
  assert.ok(!fs.existsSync(path.join(outputDir, 'docs')));
  assert.ok(!fs.existsSync(path.join(outputDir, 'node_modules')));
  assert.ok(!fs.existsSync(path.join(outputDir, '.git')));
  for (const rejected of [fixture, path.join(fixture, 'assets'), path.join(fixture, '..', 'source-release')]) {
    await assert.rejects(prepareWebRelease({ root: fixture, outputDir: rejected }), /Destino rechazado/);
  }
  const linkedRoot = path.join(fixture, 'symlink-project');
  const linkedOutput = path.join(linkedRoot, 'release-web');
  fs.mkdirSync(linkedRoot);
  fs.symlinkSync(path.join(fixture, 'assets'), linkedOutput, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(prepareWebRelease({ root: linkedRoot, outputDir: linkedOutput }), /enlaces simbólicos/);
  fs.unlinkSync(linkedOutput);
  fs.rmdirSync(linkedRoot);
  fs.writeFileSync(path.join(outputDir, 'foreign.txt'), 'No se puede borrar');
  await assert.rejects(prepareWebRelease({ root: fixture, outputDir }), /archivos ajenos/);
  assert.equal(fs.readFileSync(path.join(outputDir, 'foreign.txt'), 'utf8'), 'No se puede borrar');
  fs.unlinkSync(path.join(outputDir, 'foreign.txt'));
  const second = await prepareWebRelease({ root: fixture, outputDir });
  assert.equal(second.manifest.releaseId, first.manifest.releaseId, 'La misma entrada debe generar la misma distribución');
  for (const [file, hash] of original) assert.equal(digest(fs.readFileSync(path.join(fixture, file))), hash, `Fuente alterada: ${file}`);
  // An asset-only update must invalidate the PWA cache, even when the JS is unchanged.
  const image = first.manifest.files.find(file => file.path.includes('/verified/') && file.path.endsWith('.jpg'));
  fs.appendFileSync(path.join(fixture, image.path), Buffer.from([0]));
  const third = await prepareWebRelease({ root: fixture, outputDir });
  assert.notEqual(third.manifest.releaseId, first.manifest.releaseId);
  assert.notEqual(third.manifest.cacheName, first.manifest.cacheName);
  const browser = await browserCheck(outputDir, third.manifest);
  const report = { releaseId: third.manifest.releaseId, files: third.manifest.files.length, imageBytesPreserved: true, sourceFilesPreserved: true, reproducible: true, cacheChangesWithImages: true, outputSafety: true, browser };
  fs.writeFileSync(path.join(artifacts, 'release-test-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  // Delete only this test's verified, generated fixture. Keep failures for inspection.
  const resolvedFixture = fs.realpathSync(fixture);
  if (path.dirname(resolvedFixture) !== fs.realpathSync(artifacts) || !path.basename(resolvedFixture).startsWith('release-fixture-') || fs.lstatSync(fixture).isSymbolicLink()) {
    throw new Error('Ruta inesperada al limpiar la prueba de distribución.');
  }
  fs.rmSync(resolvedFixture, { recursive: true, force: false });
  console.log('PASS: distribución ofuscada reproducible, rutas protegidas, fuentes e imágenes preservadas, registro, ocho temas, serie/reanudación, calculadora y funcionamiento offline en Chromium.');
  console.log(`Informe: ${path.join(artifacts, 'release-test-report.json')}`);
}

module.exports = { run, browserCheck };
if (require.main === module) run().catch(error => { console.error(error.stack); process.exitCode = 1; });
