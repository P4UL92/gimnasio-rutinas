// Research only. Retain source attribution; never copy these clips into www.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const manifest=require('./real-motion-sources.json'),dir=path.resolve(__dirname,'../.git/native-validation/real-motion');
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 for(const source of manifest.sources){
  if(path.basename(source.file)!==source.file)throw Error('Invalid local video name');
  const target=path.join(dir,source.file);
  const data=fs.existsSync(target)?fs.readFileSync(target):await(async()=>{const response=await fetch(source.url,{signal:AbortSignal.timeout(120000)});if(!response.ok)throw Error(source.id+': HTTP '+response.status);return Buffer.from(await response.arrayBuffer());})();
  if(crypto.createHash('sha256').update(data).digest('hex')!==source.sha256)throw Error('Checksum differs: '+source.id);
  if(!fs.existsSync(target))fs.writeFileSync(target,data);
  console.log('Verified '+source.id);
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
