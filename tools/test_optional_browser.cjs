const {chromium: chromium} = require("playwright");

const assert = require("node:assert/strict");

const fs = require("fs");

const {createServer: createServer} = require("./serve.cjs");

const path = require("node:path");

(async () => {
    const server = createServer();
    await new Promise(r => server.listen(0, "127.0.0.1", r));
    const out = path.resolve(__dirname, "../.git/audit-dec8/optional");
    fs.mkdirSync(out, {
        recursive: true
    });
    const browser = await chromium.launch({
        headless: true
    });
    const ctx = await browser.newContext({
        viewport: {
            width: 390,
            height: 844
        },
        reducedMotion: "reduce"
    });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    try {
        await p.goto(`http://127.0.0.1:${server.address().port}`, {
            waitUntil: "networkidle"
        });
        await p.locator("#profile-onboarding-dialog").waitFor({
            state: "visible"
        });
        assert.equal(await p.locator("#profile-name-input").inputValue(), "");
        await p.locator("#btn-save-profile").click();
        assert.ok(await p.locator("#profile-onboarding-dialog").isVisible());
        await p.locator("#profile-name-input").fill("  Sofía Fit  ");
        await p.locator('#profile-form [data-ui-palette="blue"]').click();
        await p.locator('#profile-form [data-ui-theme="dark"]').click();
        await p.locator("#btn-save-profile").click();
        await p.locator("#profile-onboarding-dialog").waitFor({
            state: "hidden"
        });
        assert.equal(await p.locator("html").getAttribute("data-palette"), "blue");
        await p.locator('[data-nav-screen="hub"]').click();
        await p.locator("#ui-optional-tools>summary").click();
        async function open(index) {
            const s = p.locator("#ui-optional-tools .overview-accordion>summary").nth(index);
            if (!await s.evaluate(e => e.parentElement.open)) await s.click();
        }
        await open(1);
        await p.locator("#btn-open-calc-dialog").click();
        await p.locator("#calc-target-kg").fill("100");
        await p.locator("#calc-target-kg").dispatchEvent("input");
        assert.match(await p.locator("#calc-e1rm-badge").textContent(), /140/);
        await p.keyboard.press("Escape");
        await p.locator("#btn-restore-schedule").click();
        assert.ok(await p.locator("#restore-days-dialog").isVisible());
        await p.keyboard.press("Escape");
        await open(2);
        await p.locator("#body-weight-kg").fill("70");
        await p.locator("#btn-save-body-metrics").click();
        assert.equal(await p.evaluate(() => GymApp.getState().bodyMetrics[0].weightKg), 70);
        await open(3);
        await p.locator('[data-template="torso_pierna"]').click();
        assert.equal(await p.evaluate(() => GymApp.getState().activeTemplate), "torso_pierna");
        await p.locator('[data-template="default_ppl"]').click();
        await p.locator("#btn-generate-share-card").click();
        assert.equal(await p.locator("#share-card-canvas").evaluate(e => JSON.parse(e.dataset.renderedSummary).username), "Sofía Fit");
        await open(4);
        await p.locator("#nutrition-goal-select").selectOption("definicion");
        await p.locator("#btn-water-add-250").click();
        await p.locator("#btn-water-add-500").click();
        assert.equal(await p.evaluate(() => GymApp.getState().nutrition.waterMl), 750);
        await p.locator("#btn-water-reset").click();
        assert.equal(await p.evaluate(() => GymApp.getState().nutrition.waterMl), 0);
        await p.locator("#btn-toggle-creatine").click();
        await p.locator("#btn-toggle-post-protein").click();
        assert.equal(await p.evaluate(() => GymApp.getState().nutrition.creatineTaken && GymApp.getState().nutrition.postProteinTaken), true);
        await open(5);
        assert.equal(await p.locator("#consistency-heatmap-grid .heatmap-cell").count(), 28);
        assert.ok(await p.locator("#achievements-grid .achievement-card").count() > 0);
        await open(6);
        await p.locator("#readiness-sleep-hours").fill("9");
        await p.locator("#readiness-sleep-hours").dispatchEvent("change");
        await p.locator("#readiness-energy-level").selectOption("5");
        assert.equal(await p.evaluate(() => GymApp.getState().readiness.sleepHours), 9);
        assert.equal(await p.evaluate(() => GymApp.getState().readiness.energyLevel), 5);
        await open(7);
        await p.locator("#session-journal-note").fill("Nota que puedo borrar");
        await p.locator("#btn-clear-journal-note").click();
        assert.equal(await p.locator("#session-journal-note").inputValue(), "");
        await p.locator(".btn-journal-tag").first().click();
        await p.locator(".btn-journal-tag").first().click();
        assert.equal(await p.locator("#session-journal-note").inputValue(), "");
        await p.locator("#session-journal-note").fill("Nota guardada en historial");
        await p.evaluate(() => GymApp.logCurrentWorkoutSession({
            isTruncated: true
        }));
        await p.locator(".history-note-editor>summary").first().click();
        await p.locator(".history-note-editor textarea").first().fill("Nota corregida");
        await p.locator(".history-note-editor button").first().click();
        assert.equal(await p.evaluate(() => GymApp.getState().history[0].sessionNote), "Nota corregida");
        await p.locator(".history-note-editor>summary").first().click();
        await p.locator(".history-note-editor button:last-child").first().click();
        assert.equal(await p.evaluate(() => GymApp.getState().history[0].sessionNote), "");
        // Verificar los archivos que recibe el usuario y una restauración real.
                await p.evaluate(() => document.querySelectorAll("#screen-hub details").forEach(d => {
            d.removeAttribute("name");
            d.open = true;
        }));
        async function download(id, filename) {
            const event = p.waitForEvent("download");
            await p.locator(id).click();
            const d = await event;
            assert.equal(await d.failure(), null);
            const dest = path.join(out, filename);
            await d.saveAs(dest);
            return fs.readFileSync(dest);
        }
        const png = await download("#btn-download-share-card", "summary.png");
        assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
        const csv = await download("#btn-export-csv", "report.csv");
        assert.ok(csv.toString("utf8").includes("Fecha Exportacion"));
        assert.ok(csv.length > 100);
        const backupBytes = await download("#btn-export-json", "backup.json");
        const backup = JSON.parse(backupBytes.toString("utf8"));
        assert.equal(backup.userProfile.username, "Sofía Fit");
        const before = await p.evaluate(() => JSON.stringify(GymApp.getState()));
        await p.locator("#input-import-json").setInputFiles({
            name: "invalid.json",
            mimeType: "application/json",
            buffer: Buffer.from("{broken")
        });
        await p.waitForFunction(() => document.getElementById("celebration-toast").textContent.includes("No se pudo importar"));
        assert.equal(await p.evaluate(() => JSON.stringify(GymApp.getState())), before);
        backup.userProfile.name = backup.userProfile.username = "Sofía Restaurada";
        await p.locator("#input-import-json").setInputFiles({
            name: "backup.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(backup))
        });
        await p.waitForFunction(() => GymApp.getState().userProfile.username === "Sofía Restaurada");
        assert.equal(await p.locator("#input-import-json").inputValue(), "");
        await p.locator('[data-nav-screen="hub"]').click();
        await p.locator('#screen-hub [data-ui-palette="coral"]').click();
        await p.reload({
            waitUntil: "networkidle"
        });
        assert.equal(await p.locator("html").getAttribute("data-palette"), "coral");
        assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
        assert.equal(await p.evaluate(() => GymApp.getState().userProfile.username), "Sofía Restaurada");
        assert.equal(await p.evaluate(() => GymApp.getState().history[0].sessionNote), "");
        assert.equal(await p.evaluate(() => GymApp.getState().bodyMetrics[0].weightKg), 70);
        await p.locator('[data-nav-screen="hub"]').click();
        await p.screenshot({
            path: path.join(out, "settings-colors-final.png"),
            scale: "css",
            fullPage: true
        });
        await p.locator('[data-nav-screen="home"]').click();
        await p.screenshot({
            path: path.join(out, "home-coral-final.png"),
            scale: "css",
            fullPage: true
        });
        assert.deepEqual(errors, []);
        console.log("PASS: registro, calculadora, restauración, medidas, plantillas/PNG, hidratación, controles de nutrición, logros, recuperación, notas, edición/borrado y persistencia.");
    } finally {
        await browser.close();
        await new Promise(r => server.close(r));
    }
})().catch(e => {
    console.error(e);
    process.exitCode = 1;
});
