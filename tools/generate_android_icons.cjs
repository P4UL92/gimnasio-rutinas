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
  for (const [density, size, foregroundSize] of densities) {
    const directory = path.join(res, 'mipmap-' + density);
    fs.mkdirSync(directory, {recursive:true});
    await sharp(source).resize(size,size,{fit:'contain',background}).png().toFile(path.join(directory,'ic_launcher.png'));
    const round = await sharp(source).resize(size,size).ensureAlpha().raw().toBuffer();
    for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const distance = Math.hypot(x+.5-size/2,y+.5-size/2);
      round[(y*size+x)*4+3] = Math.round(round[(y*size+x)*4+3] * Math.max(0,Math.min(1,size/2-distance)));
    }
    await sharp(round,{raw:{width:size,height:size,channels:4}}).png().toFile(path.join(directory,'ic_launcher_round.png'));
    const inset = Math.round(foregroundSize * .20);
    await sharp(source).resize(foregroundSize-2*inset,foregroundSize-2*inset)
      .extend({top:inset,bottom:inset,left:inset,right:inset,background})
      .png().toFile(path.join(directory,'ic_launcher_foreground.png'));
    await sharp({create:{width:foregroundSize,height:foregroundSize,channels:4,background}}).png().toFile(path.join(directory,'ic_launcher_background.png'));
  }
  const color = path.join(res,'values/ic_launcher_background.xml');
  fs.mkdirSync(path.dirname(color),{recursive:true});
  fs.writeFileSync(color,'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#080E17</color></resources>\n');
  const splash = path.join(res,'drawable/splash.png');
  fs.mkdirSync(path.dirname(splash),{recursive:true});
  await sharp(source).resize(480,800,{fit:'contain',background}).png().toFile(splash);
  console.log('Native Android icons generated from the existing Rendo Fit logo; web icons preserved.');
}
module.exports = {generate};
if (require.main === module) generate().catch(error=>{console.error(error);process.exitCode=1;});
