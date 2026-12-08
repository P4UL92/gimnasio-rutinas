const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

async function generate(root = path.resolve(__dirname, '..')) {
  // The committed logo is the source of truth. Native preparation must never
  // redraw it or overwrite the web icons after they have already been copied.
  const source = fs.readFileSync(path.join(root, 'assets/icons/icon-512.png'));
  const res = path.join(root, 'android/app/src/main/res');
  if (!fs.existsSync(res)) throw new Error('Prepare the Android platform before generating native icons.');
  const densities = [['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]];
  const background = {r:8,g:14,b:23,alpha:1};
  const transparent = {r:0,g:0,b:0,alpha:0};
  const decoded = await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const monochrome = Buffer.from(decoded.data);
  for (let i=0;i<monochrome.length;i+=4) {
    const brightness = Math.max(monochrome[i],monochrome[i+1],monochrome[i+2]);
    monochrome[i+3] = Math.round(monochrome[i+3] * Math.max(0,Math.min(1,(brightness-60)/60)));
    monochrome[i]=255; monochrome[i+1]=255; monochrome[i+2]=255;
  }
  const mask = await sharp(monochrome,{raw:decoded.info}).png().toBuffer();
  const removeGenerated = file => {
    if (fs.existsSync(file)) {
      const relative=path.relative(fs.realpathSync(res),fs.realpathSync(file));
      if(relative.startsWith('..')||path.isAbsolute(relative))throw new Error('Recurso Android fuera del directorio esperado');
      fs.unlinkSync(file);
    }
  };
  for (const [density, size, foregroundSize] of densities) {
    const directory = path.join(res, 'mipmap-' + density);
    fs.mkdirSync(directory, {recursive:true});
    const round = await sharp(source).resize(size,size).ensureAlpha().raw().toBuffer();
    for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const distance = Math.hypot(x+.5-size/2,y+.5-size/2);
      round[(y*size+x)*4+3] = Math.round(round[(y*size+x)*4+3] * Math.max(0,Math.min(1,size/2-distance)));
    }
    await sharp(round,{raw:{width:size,height:size,channels:4}}).png().toFile(path.join(directory,'ic_launcher_round.png'));
    fs.copyFileSync(path.join(directory,'ic_launcher_round.png'),path.join(directory,'ic_launcher.png'));
    const inset = Math.round(foregroundSize * .20);
    await sharp(source).resize(foregroundSize-2*inset,foregroundSize-2*inset)
      .extend({top:inset,bottom:inset,left:inset,right:inset,background})
      .png().toFile(path.join(directory,'ic_launcher_foreground.png'));
    await sharp(mask).resize(foregroundSize-2*inset,foregroundSize-2*inset)
      .extend({top:inset,bottom:inset,left:inset,right:inset,background:transparent})
      .png().toFile(path.join(directory,'ic_launcher_monochrome.png'));
    removeGenerated(path.join(directory,'ic_launcher_background.png'));
  }
  const color = path.join(res,'values/ic_launcher_background.xml');
  fs.mkdirSync(path.dirname(color),{recursive:true});
  fs.writeFileSync(color,'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#080E17</color></resources>\n');
  const adaptive = path.join(res,'mipmap-anydpi-v26');
  fs.mkdirSync(adaptive,{recursive:true});
  const iconXml='<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/><monochrome android:drawable="@mipmap/ic_launcher_monochrome"/></adaptive-icon>\n';
  for(const name of ['ic_launcher.xml','ic_launcher_round.xml'])fs.writeFileSync(path.join(adaptive,name),iconXml);
  // Old template qualifiers otherwise override the new logo on high-density
  // devices. A centered layer-list keeps it circular in every orientation.
  for(const entry of fs.readdirSync(res,{withFileTypes:true})) {
    if(entry.isDirectory()&&/^drawable(?:-|$)/.test(entry.name))removeGenerated(path.join(res,entry.name,'splash.png'));
  }
  removeGenerated(path.join(res,'drawable/ic_launcher_background.xml'));
  removeGenerated(path.join(res,'drawable-v24/ic_launcher_foreground.xml'));
  const drawable=path.join(res,'drawable'),nodpi=path.join(res,'drawable-nodpi');
  fs.mkdirSync(drawable,{recursive:true});fs.mkdirSync(nodpi,{recursive:true});
  fs.writeFileSync(path.join(nodpi,'rendo_splash_logo.png'),source);
  fs.writeFileSync(path.join(drawable,'splash.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@color/ic_launcher_background"/><item android:width="144dp" android:height="144dp" android:gravity="center"><bitmap android:src="@drawable/rendo_splash_logo" android:gravity="fill"/></item></layer-list>\n');
  console.log('Native Android icons generated from the existing Rendo Fit logo; web icons preserved.');
}
module.exports = {generate};
if (require.main === module) generate().catch(error=>{console.error(error);process.exitCode=1;});
