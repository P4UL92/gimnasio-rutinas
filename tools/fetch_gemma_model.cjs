const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {Readable}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const BYTES=2588147712;
const SHA='181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c';
const URL='https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/2e12bfd869b2962984f97a1f2a26807316d534cc/gemma-4-E2B-it.litertlm';
async function digest(file){const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex');}
async function main(){
 const dir=path.resolve(__dirname,'../.git/native-validation/gemma');fs.mkdirSync(dir,{recursive:true});
 const target=path.join(dir,'model.litertlm'),part=target+'.part';
 if(fs.existsSync(target)&&fs.statSync(target).size===BYTES&&await digest(target)===SHA){console.log('Modelo fijado y verificado disponible.');return;}
 const offset=fs.existsSync(part)?fs.statSync(part).size:0;
 if(offset>BYTES)throw Error('Archivo parcial mayor que el modelo fijado.');
 if(offset<BYTES){
  const response=await fetch(URL,{headers:offset?{Range:'bytes='+offset+'-'}:{},signal:AbortSignal.timeout(15*60*1000)});
  if(!response.url.startsWith('https://')||![200,206].includes(response.status))throw Error('Descarga: HTTP '+response.status);
  if(response.status===206&&!response.headers.get('content-range')?.startsWith('bytes '+offset+'-'))throw Error('Rango de descarga inválido');
  let count=response.status===206?offset:0,last=count;
  const source=Readable.fromWeb(response.body);source.on('data',b=>{count+=b.length;if(count>BYTES)source.destroy(Error('Tamaño inesperado'));if(count-last>128*1024*1024){console.log(Math.floor(count/BYTES*100)+' %');last=count;}});
  await pipeline(source,fs.createWriteStream(part,{flags:response.status===206&&offset?'a':'w'}));
 }
 if(fs.statSync(part).size!==BYTES||await digest(part)!==SHA)throw Error('Modelo inválido: tamaño o SHA-256 no coinciden.');
 fs.renameSync(part,target);console.log('Gemma 4 E2B verificado: '+SHA);
}
module.exports={BYTES,SHA,URL};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
