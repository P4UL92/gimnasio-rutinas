const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const { DEVICES, DIALOGS, openCase, register } = require('./audit_browser.cjs');

async function run() {
  const out = path.resolve(__dirname, '../.git/audit-dec8/android-controls');
  fs.mkdirSync(out, { recursive: true });
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  const report = { engine: browser.version(), closures: [], rotation: [], errors: [], limits: 'Emulación Chromium; no certifica versiones de Android ni el teclado nativo.' };
  try {
    for (const device of DEVICES) {
      const context = await browser.newContext({ viewport: { width: device.width, height: device.height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', error => report.errors.push(error.message));
      await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'networkidle' });
      await register(page);
      if (device.textScale) {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setEmulatedOSTextScale', { scale: device.textScale });
      }
      for (const id of DIALOGS) {
        try {
          await openCase(page, id);
          const button = page.locator('#' + id).getByRole('button', { name: /cerrar|cancelar|listo|entendido|volver al inicio|continuar/i }).first();
          assert.equal(await button.count(), 1, 'Falta una salida explícita');
          await button.click({ timeout: 5000 });
          await page.locator('#' + id).waitFor({ state: 'hidden', timeout: 2500 });
          report.closures.push({ device: device.name, id, passed: true });
        } catch (error) {
          report.closures.push({ device: device.name, id, passed: false, error: error.message });
          await page.screenshot({ path: path.join(out, `${device.name}-${id}.png`), fullPage: true });
        } finally { await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close('cancel'))); }
      }
      await page.evaluate(() => { GymApp.selectDay('lunes'); GymApp.startDayWorkoutSession('lunes', 0); });
      await page.locator('#btn-focus-action-set').click();
      const before = await page.evaluate(() => JSON.stringify(GymApp.getState().schedule.lunes));
      await page.setViewportSize({ width: device.height, height: device.width });
      assert.equal(await page.evaluate(() => JSON.stringify(GymApp.getState().schedule.lunes)), before, 'Rotar conserva las series');
      await page.locator('#ui-save-exit').click();
      report.rotation.push({ device: device.name, passed: true });
      if (['android-compact', 'android-tablet-landscape', 'android-text-200'].includes(device.name)) {
        await page.evaluate(() => GymApp.switchAppScreen('home'));
        await page.screenshot({ path: path.join(out, `${device.name}-final.png`), fullPage: true, scale: 'css' });
      }
      await context.close();
      console.log(`${device.name}: salidas y rotación verificadas`);
    }
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    assert.deepEqual(report.errors, []);
    assert.equal(report.closures.filter(x => !x.passed).length, 0);
    console.log(`PASS: ${report.closures.length} cierres y ${report.rotation.length} rotaciones.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
}
module.exports = { run };
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
