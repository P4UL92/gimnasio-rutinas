const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const MODEL_SHA='59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
function preparePoseAssets(root=path.resolve(__dirname,'..')){
 const pkg=path.join(root,'node_modules/@mediapipe/tasks-vision');
 if(JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8')).version!=='1.3.0')throw Error('MediaPipe debe ser 1.3.0. Ejecuta npm ci.');
 const model=path.join(root,'assets/pose/pose_landmarker_lite.task');
 if(!fs.existsSync(model)||crypto.createHash('sha256').update(fs.readFileSync(model)).digest('hex')!==MODEL_SHA)throw Error('Modelo de postura ausente o alterado.');
 const files=[['vision_bundle.mjs','assets/pose/vision.js'],['wasm/vision_wasm_module_internal.js','assets/pose/vision_wasm_module_internal.js'],['wasm/vision_wasm_module_internal.wasm','assets/pose/vision_wasm_module_internal.wasm'],['LICENSE','assets/licenses/mediapipe-LICENSE.txt'],['NOTICE','assets/licenses/mediapipe-NOTICE.txt']];
 for(const [source,target] of files){const output=path.join(root,target);fs.mkdirSync(path.dirname(output),{recursive:true});const bytes=fs.readFileSync(path.join(pkg,source));if(!fs.existsSync(output)||!fs.readFileSync(output).equals(bytes))fs.writeFileSync(output,bytes);}
}
module.exports={preparePoseAssets,MODEL_SHA};if(require.main===module){preparePoseAssets();console.log('MediaPipe 1.3.0 y modelo local verificados.');}
