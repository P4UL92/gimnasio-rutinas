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
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'commit'});
      await page.locator('#launch-intro').waitFor({state:'visible'});
      assert.equal(await page.locator('#profile-onboarding-dialog').isVisible(),false,'La intro termina antes de pedir el nombre');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await page.locator('#btn-skip-intro').isVisible(),true);
      await page.screenshot({path:path.join(out,name+'.png')});
      await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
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
