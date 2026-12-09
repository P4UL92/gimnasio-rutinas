const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {createServer} = require('./serve.cjs');
(async () => {
  const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({headless:true});
  const url=`http://127.0.0.1:${server.address().port}`;
  const out=path.resolve(__dirname,'../.git/native-validation/intro');fs.mkdirSync(out,{recursive:true});
  try {
    for (const [name,width,height,theme,palette] of [
      ['compact',320,640,'light','green'],['phone',390,844,'dark','blue'],
      ['landscape',800,360,'light','purple'],['tablet',800,1280,'dark','coral']
    ]) {
      const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'});
      await context.addInitScript(({theme,palette})=>localStorage.setItem('gym_interface_preferences_v1',JSON.stringify({theme,palette})),{theme,palette});
      await context.addInitScript(() => {
        const observer = new MutationObserver(() => {
          const intro = document.getElementById('launch-intro');
          if (!intro?.classList.contains('is-ready')) return;
          observer.disconnect();
          const started = performance.now();
          intro.addEventListener('close', () => {window.__introDuration = performance.now() - started;}, {once:true});
          setTimeout(() => {window.__introOpenAtTwoSeconds = intro.open;}, 2000);
        });
        observer.observe(document, {subtree:true,childList:true,attributes:true,attributeFilter:['class']});
      });
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'commit'});
      await page.locator('#launch-intro').waitFor({state:'visible'});
      assert.equal(await page.locator('#profile-onboarding-dialog').isVisible(),false,'La intro termina antes de pedir el nombre');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await page.locator('#btn-skip-intro').isVisible(),true);
      await page.screenshot({path:path.join(out,name+'.png')});
      await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
      const timing = await page.evaluate(() => ({duration:window.__introDuration,openAtTwoSeconds:window.__introOpenAtTwoSeconds}));
      assert.equal(timing.openAtTwoSeconds,true,'La intro sigue abierta a los dos segundos');
      assert.ok(timing.duration >= 2450 && timing.duration < 4500,'La intro termina aproximadamente a los 2,5 segundos: '+timing.duration);
      assert.equal(await page.locator('#launch-intro').isVisible(),false);
      await page.reload({waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('#launch-intro').isVisible(),false,'No repetir al recargar en la misma sesión');
      assert.deepEqual(errors,[]);await context.close();
      console.log('PASS: intro ' + name);
    }
    for (const method of ['button','escape','reduced','preference']) {
      const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:method==='reduced'?'reduce':'no-preference'});
      if(method==='preference')await context.addInitScript(()=>localStorage.setItem('gym_interface_preferences_v1','{"motion":false}'));
      const page=await context.newPage();await page.goto(url,{waitUntil:'commit'});
      if(method==='button')await page.locator('#btn-skip-intro').click();
      if(method==='escape'){await page.locator('#launch-intro').waitFor({state:'visible'});await page.keyboard.press('Escape');}
      await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
      assert.equal(await page.locator('#launch-intro').isVisible(),false);
      await context.close();
    }
    console.log('PASS: intro original, cuatro tamaños/paletas, ocho recorridos, omisión, Escape, movimiento reducido y registro posterior.');
  } finally {await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
