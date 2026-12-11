const fs = require('node:fs');
const path = require('node:path');
const { prepareWebRelease, WEB_FILES } = require('./prepare_web_release.cjs');
async function buildWebDist({ root = path.resolve(__dirname, '..'), protected: protect = false } = {}) {
  root = fs.realpathSync(root);
  require('./prepare_pose_assets.cjs').preparePoseAssets(root);
  const target = path.join(root,'www');
  if (path.dirname(target) !== root || path.basename(target) !== 'www' ||
      fs.existsSync(target) && (fs.lstatSync(target).isSymbolicLink() || path.dirname(fs.realpathSync(target)) !== root)) {
    throw new Error('Directorio de compilación inválido');
  }
  const source = protect ? (await prepareWebRelease({root})).outputDir : root;
  for (const file of WEB_FILES) if (!fs.existsSync(path.join(source,file))) throw new Error('Falta un archivo web: ' + file);
  fs.rmSync(target,{recursive:true,force:true});
  fs.mkdirSync(target,{recursive:true});
  for (const file of WEB_FILES) fs.copyFileSync(path.join(source,file),path.join(target,file));
  fs.cpSync(path.join(source,'assets'),path.join(target,'assets'),{recursive:true});
  console.log('Distribución web ' + (protect ? 'ofuscada ' : '') + 'lista en www/');
  return target;
}
module.exports = {buildWebDist};
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(arg=>arg!=='--protected')) { console.error('Uso: node tools/build_web_dist.cjs [--protected]'); process.exitCode=1; }
  else buildWebDist({protected:args.includes('--protected')}).catch(error=>{console.error(error);process.exitCode=1;});
}
