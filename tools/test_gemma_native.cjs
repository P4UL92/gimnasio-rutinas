const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync,spawn}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
const {_android}=require('playwright');
const {options}=require('./android_toolchain.cjs');
const {BYTES}=require('./fetch_gemma_model.cjs');
const PKG='com.p4ul92.gimnasiorutinas';
async function main(){
 const serial=process.argv[2];assert.match(serial||'',/^emulator-\d+$/);
 const adb=path.join(options([]).sdkDir,'platform-tools',process.platform==='win32'?'adb.exe':'adb');
 const run=(...args)=>execFileSync(adb,['-s',serial,...args],{encoding:'utf8',timeout:60000,killSignal:'SIGKILL'}).trim();
 assert.match(run('emu','avd','name'),/^RendoFit_Audit_/);
 const out=path.resolve('.git/native-validation/gemma/native');fs.mkdirSync(out,{recursive:true});
 const report={model:'Gemma 4 E2B',realInference:true,passed:false,cases:[],errors:[]};
 let device,page;
 const record=name=>{report.cases.push(name);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS: '+name);};
 const photo=name=>fs.writeFileSync(path.join(out,name+'.png'),execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:30000,killSignal:'SIGKILL'}));
 async function attach(){
  const devices=await _android.devices();device=devices.find(d=>d.serial()===serial);assert.ok(device);
  const view=await device.webView({pkg:PKG},{timeout:60000});page=await view.page();page.setDefaultTimeout(60000);
  page.on('pageerror',e=>report.errors.push(e.message));await page.waitForFunction(()=>window.RendoCoach&&window.GymApp);
 }
 try{
  run('shell','pm','clear',PKG);
  run('shell','wm','dismiss-keyguard');run('shell','am','start','-W','-n',PKG+'/.MainActivity');await attach();
  await page.locator('#profile-onboarding-dialog').waitFor({state:'visible'});
  await page.locator('#profile-name-input').fill('Ana Gemma');await page.locator('#btn-save-profile').click();
  await page.locator('#screen-coach').waitFor({state:'visible'});record('El registro abre el entrenador integrado');
  await page.evaluate(()=>RendoLegal.open('privacy'));await page.locator('#legal-dialog').waitFor({state:'visible'});
  run('shell','input','keyevent','4');await page.locator('#legal-dialog').waitFor({state:'hidden'});record('Privacidad accesible y cierre con Atrás en Android');
  let previous=0;
  for(let attempt=0;attempt<2;attempt++){
   await page.locator('#coach-prepare').click();
   await page.waitForFunction(async before=>{const s=await Capacitor.Plugins.RendoGemma.status();return s.phase==='downloading'&&s.downloadedBytes>before+262144;},previous,{timeout:90000,polling:500});
   await page.locator('#coach-pause').click();
   await page.waitForFunction(async()=>{const s=await Capacitor.Plugins.RendoGemma.status();return s.phase==='paused'&&!s.busy;},null,{timeout:45000,polling:500});
   const s=await page.evaluate(()=>Capacitor.Plugins.RendoGemma.status());assert.ok(s.downloadedBytes>previous&&s.downloadedBytes<BYTES);previous=s.downloadedBytes;
   record(attempt===0?'Descarga HTTPS real pausada con conservación del archivo parcial':'Descarga HTTPS reanudada desde los bytes conservados');
  }
  report.resumedBytes=previous;run('shell','am','force-stop',PKG);await Promise.race([device.close(),new Promise(r=>setTimeout(r,3000))]);device=null;
  run('shell','run-as',PKG,'mkdir','-p','no_backup/gemma4-e2b');
  // Stream the pinned bytes into the actual private directory; prepare() still
  // performs its own SHA-256 and atomic finalization on the Android filesystem.
  const child=spawn(adb,['-s',serial,'shell',`run-as ${PKG} sh -c 'cat > no_backup/gemma4-e2b/model.part'`],{stdio:['pipe','pipe','pipe']});
  let error='';child.stderr.on('data',b=>error+=b.toString());
  const exited=new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error('adb model transfer: '+error)));});
  await Promise.all([pipeline(fs.createReadStream(path.resolve('.git/native-validation/gemma/model.litertlm')),child.stdin),exited]);
  assert.equal(Number(run('shell','run-as',PKG,'stat','-c','%s','no_backup/gemma4-e2b/model.part')),BYTES);
  record('Modelo real transferido por streaming al almacenamiento privado de la app');
  run('shell','wm','dismiss-keyguard');run('shell','am','start','-W','-n',PKG+'/.MainActivity');
  await attach();await page.evaluate(()=>GymApp.switchAppScreen('coach'));await page.locator('#screen-coach').waitFor({state:'visible'});
  await page.locator('#coach-prepare').click();
  await page.waitForFunction(()=>!document.getElementById('coach-send').disabled,null,{timeout:240000,polling:500});
  const status=await page.evaluate(()=>Capacitor.Plugins.RendoGemma.status());assert.equal(status.verified,true);assert.equal(status.ready,true);report.status=status;
  record('Verificación SHA-256 y carga real de Gemma 4 E2B con LiteRT-LM');
  run('shell','cmd','connectivity','airplane-mode','enable');run('shell','svc','wifi','disable');run('shell','svc','data','disable');
  await page.locator('#coach-question').fill('¿Cuál es mi nombre de usuario según los datos de la aplicación? Responde en una frase breve.');
  await page.locator('#coach-send').click();
  await page.waitForFunction(()=>!document.getElementById('coach-send').disabled,null,{timeout:210000,polling:500});
  const answer=await page.locator('.coach-message-model p').last().textContent();report.answer=answer;
  assert.ok(answer.length>0);assert.match(answer,/Ana/i);assert.doesNotMatch(answer,/no pudo|No se pudo|tiempo disponible|Preparando respuesta/);
  assert.deepEqual(report.errors,[]);photo('offline-answer');record('Respuesta real de Gemma sin red usando el perfil del usuario');
  await page.locator('#coach-question').fill('Explica con detalle cada ejercicio de mi rutina de hoy, usando los datos proporcionados.');await page.locator('#coach-send').click();
  await page.waitForFunction(()=>{const p=[...document.querySelectorAll('.coach-message-model p')].at(-1);return p&&p.textContent!=='Preparando respuesta…'&&!document.getElementById('coach-stop').hidden;},null,{timeout:150000,polling:250});
  await page.locator('#coach-stop').click();await page.waitForFunction(()=>!document.getElementById('coach-send').disabled,null,{timeout:30000,polling:250});
  assert.match(await page.locator('.coach-message-model p').last().textContent(),/detenida/i);record('Cancelación real de una respuesta en curso sin bloquear el entrenador');
  await page.locator('#coach-question').fill('Repite mi nombre de usuario en una frase breve.');await page.locator('#coach-send').click();
  await page.waitForFunction(()=>!document.getElementById('coach-send').disabled,null,{timeout:210000,polling:500});
  report.answerAfterCancel=await page.locator('.coach-message-model p').last().textContent();assert.match(report.answerAfterCancel,/Ana/i);assert.doesNotMatch(report.answerAfterCancel,/detenida|no pudo|tiempo disponible/i);
  record('Nueva consulta real sin conexión después de cancelar');
  await page.locator('#coach-back').click();await page.locator('#screen-home').waitFor({state:'visible'});
  await page.waitForFunction(async()=>!(await Capacitor.Plugins.RendoGemma.status()).ready,null,{timeout:30000,polling:500});record('El motor libera memoria al volver al entrenamiento');
  report.passed=true;
 }catch(e){report.error=e.stack;try{photo('failure');}catch(_){}try{report.logcat=run('logcat','-d','-t','250');}catch(_){}throw e;}
 finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));try{run('shell','cmd','connectivity','airplane-mode','disable');}catch(_){}if(device)await Promise.race([device.close(),new Promise(r=>setTimeout(r,3000))]);}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
