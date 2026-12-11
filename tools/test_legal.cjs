const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {createServer}=require('./serve.cjs');
const content=require('../legal-content.js');
(async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 const base=`http://127.0.0.1:${server.address().port}`;const out=path.resolve('.git/native-validation/legal');fs.mkdirSync(out,{recursive:true});
 try{
  browser=await chromium.launch();
  for(const [name,width,height,palette] of [['compact',320,640,'green'],['phone',390,844,'blue'],['landscape',800,360,'purple'],['tablet',800,1280,'coral']])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({theme,palette})=>{window.__TEST_MODE__=true;localStorage.setItem('gym_interface_preferences_v1',JSON.stringify({theme,palette,motion:false}));},{theme,palette});
   await page.goto(base);await page.evaluate(()=>GymApp.openProfileOnboardingDialog());await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
   await page.locator('.legal-registration button').first().click();await page.locator('#legal-dialog').waitFor({state:'visible'});
   assert.match(await page.locator('#legal-dialog').textContent(),/Borrador para revisión/);
   assert.match(await page.locator('#legal-dialog').textContent(),/Internacional, incluido Perú/);
   assert.equal(await page.locator('#legal-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await page.locator('#legal-dialog [aria-label="Cerrar información legal"]').click();
   assert.equal(await page.locator('#profile-onboarding-dialog').isVisible(),true);
   await page.locator('#profile-name-input').fill('Ana Legal');await page.locator('#profile-age-input').fill('17');await page.locator('#btn-save-profile').click();
   assert.equal(await page.locator('#profile-age-input').evaluate(e=>e.validity.rangeUnderflow),true);assert.equal(await page.locator('#profile-onboarding-dialog').isVisible(),true);
   await page.locator('#profile-age-input').fill('28');await page.locator('#btn-save-profile').click();await page.locator('#profile-onboarding-dialog').waitFor({state:'hidden'});
   await page.evaluate(()=>GymApp.switchAppScreen('hub'));await page.locator('.legal-card').getByRole('button',{name:'Privacidad',exact:true}).click();
   assert.match(await page.locator('#legal-dialog').textContent(),/derechos y consentimiento/);
   await page.keyboard.press('Escape');await page.locator('#legal-dialog').waitFor({state:'hidden'});
   await page.locator('.legal-card').getByRole('button',{name:'Licencias',exact:true}).click();assert.match(await page.locator('#legal-dialog').textContent(),/Gemma 4 E2B/);
   await page.getByRole('button',{name:'Apache License 2.0 y licencia del motor',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#legal-dialog pre')?.textContent.includes('TERMS AND CONDITIONS'));
   await page.locator('.legal-document').evaluate(e=>e.scrollTop=e.scrollHeight);
   const closeBox=await page.locator('#legal-dialog [aria-label="Cerrar información legal"]').boundingBox();assert.ok(closeBox.y>=0&&closeBox.y+closeBox.height<=height);
   await page.screenshot({path:path.join(out,name+'-'+theme+'.png')});
   assert.equal(await page.locator('#legal-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS: legal '+name+' '+theme);
  }
  for(const [kind,file] of [['privacy','privacy.html']]){
   const page=await browser.newPage();await page.goto(base+'/'+file);assert.equal(await page.title(),content[kind].title+' · Rendo Fit');assert.equal(await page.locator('main section').count(),content[kind].sections.length);assert.match(await page.locator('.draft').textContent(),/no están vigentes/);await page.close();
  }
  assert.equal(fs.existsSync(path.resolve('terms.html')),false);assert.equal((await fetch(base+'/terms.html')).status,404);
  console.log('PASS: borradores accesibles antes del registro, edad adulta, cierre y retorno, ocho tamaños/temas, licencias locales y páginas públicas. No acredita conformidad jurídica de producción.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
