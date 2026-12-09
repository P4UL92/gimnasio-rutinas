const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {options}=require('./android_toolchain.cjs');
async function install(serial,apk) {
  assert.match(serial || '',/^emulator-\d+$/,'Instalación limitada a emuladores de auditoría');
  const sdk=options([]).sdkDir;
  assert.ok(sdk,'Falta el SDK Android');
  const adb=path.join(sdk,'platform-tools',process.platform==='win32'?'adb.exe':'adb');
  const run=(args,timeout=15000)=>execFileSync(adb,['-s',serial,...args],{encoding:'utf8',timeout,killSignal:'SIGKILL',stdio:['ignore','pipe','pipe']});
  assert.match(run(['emu','avd','name']),/^RendoFit_Audit_/);
  apk=fs.realpathSync(apk);assert.ok(fs.statSync(apk).isFile());
  const deadline=Date.now()+120000;
  let lastError;
  while(Date.now()<deadline) {
    try {
      const framework=run(['shell','pm','path','android']);
      if(!/^package:/m.test(framework))throw new Error('Package manager not ready');
      // Some new images report sys.boot_completed before their package service
      // settles. A file-based install also avoids its streamed-install race.
      const output=run(['install','--no-streaming','-r',apk],60000);
      assert.match(output,/Success/,'Android debe confirmar la instalación');
      console.log(output.trim());return;
    } catch(error) {
      const details=[error.message,error.stdout,error.stderr].filter(Boolean).join('\n');
      if(!/Broken pipe|device offline|Can't find service|Failure calling service|Package manager not ready|Service unavailable/i.test(details))throw error;
      lastError=error;
      console.log('Esperando al servicio de paquetes del emulador...');
      await new Promise(r=>setTimeout(r,3000));
    }
  }
  throw lastError || new Error('El servicio de paquetes no quedó disponible');
}
module.exports={install};
if(require.main===module)install(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1;});
