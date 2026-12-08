const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const { DEVICES, openCase, inspect, register } = require('./audit_browser.cjs');
const OUT = path.resolve(__dirname, '../.git/audit-dec8/browser');
const hasIssue = x => x.error || x.horizontalOverflow || x.badControls?.length || x.legacySurfaces?.length || x.violations?.length || x.invalidText;
async function run() {
  const file = path.join(OUT, 'report.json');
  const original = JSON.parse(fs.readFileSync(file, 'utf8'));
  const report = JSON.parse(JSON.stringify(original));
  const affected = new Set(['stats', 'hub', 'workout', 'sprite-viewer-dialog', 'workout-results-dialog', 'trophy-celebration-dialog']);
  const rows = report.matrix.filter(x => hasIssue(x) || affected.has(x.scene));
  const server = createServer();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ headless: true });
  const recheck = { date: new Date().toISOString(), engine: browser.version(), cases: [], errors: [] };
  try {
    for (const device of DEVICES) {
      const context = await browser.newContext({ viewport: { width: device.width, height: device.height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', e => recheck.errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'networkidle' });
      await register(page);
      if (device.textScale) await (await context.newCDPSession(page)).send('Emulation.setEmulatedOSTextScale', { scale: device.textScale });
      for (const row of rows.filter(x => x.device === device.name)) {
        await page.evaluate(({ palette, theme }) => {
          document.querySelector(`#screen-hub [data-ui-palette="${palette}"]`).click();
          document.querySelector(`#screen-hub [data-ui-theme="${theme}"]`).click();
        }, row);
        let result;
        try {
          const dialog = row.scene.endsWith('-dialog');
          if (dialog) await openCase(page, row.scene);
          else await page.evaluate(screen => {
            GymApp.selectDay('lunes');
            if (screen === 'workout') GymApp.startDayWorkoutSession('lunes', 0); else GymApp.switchAppScreen(screen);
            document.querySelector(`[data-screen-panel="${screen}"]`).querySelectorAll('details').forEach(e => { e.removeAttribute('name'); e.open = true; });
          }, row.scene);
          result = { device: row.device, palette: row.palette, theme: row.theme, scene: row.scene,
            ...await inspect(page, dialog ? '#' + row.scene : `[data-screen-panel="${row.scene}"]`, ['android-compact', 'android-tablet-landscape'].includes(device.name)) };
          if (hasIssue(result)) await page.screenshot({ path: path.join(OUT, `recheck-${device.name}-${row.palette}-${row.theme}-${row.scene}.png`), fullPage: true, scale: 'css' });
        } catch (error) { result = { ...row, error: error.message }; }
        finally { await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close('cancel'))); }
        const i = report.matrix.indexOf(row);
        report.matrix[i] = result;
        recheck.cases.push(result);
      }
      await context.close();
      console.log(`${device.name}: escenas corregidas comprobadas`);
    }
    recheck.issues = recheck.cases.filter(hasIssue).length;
    report.recheck = { date: recheck.date, cases: recheck.cases.length, issues: recheck.issues, baselineIssues: original.matrix.filter(hasIssue).length };
    report.summary.issues = report.matrix.filter(hasIssue).length;
    report.javascriptErrors.push(...recheck.errors);
    report.summary.javascriptErrors = report.javascriptErrors.length;
    fs.writeFileSync(path.join(OUT, 'recheck-report.json'), JSON.stringify(recheck, null, 2));
    if (!fs.existsSync(path.join(OUT, 'baseline-report.json'))) fs.writeFileSync(path.join(OUT, 'baseline-report.json'), JSON.stringify(original, null, 2));
    fs.writeFileSync(file, JSON.stringify(report, null, 2));
    assert.equal(recheck.issues, 0); assert.deepEqual(recheck.errors, []);
    console.log(`PASS: ${recheck.cases.length} casos verificados después de las correcciones; matriz consolidada de ${report.matrix.length} casos.`);
  } finally { await browser.close(); await new Promise(r => server.close(r)); }
}
if (require.main === module) run().catch(e => { console.error(e); process.exitCode = 1; });
