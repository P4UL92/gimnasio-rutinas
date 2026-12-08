const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { generate } = require('./generate_android_icons.cjs');
async function run() {
  const parent = path.resolve(__dirname, '../.git/native-validation');
  fs.mkdirSync(parent, { recursive: true });
  const fixture = fs.mkdtempSync(path.join(parent, 'icon-fixture-'));
  const icons = path.join(fixture, 'assets/icons');
  fs.mkdirSync(icons, { recursive: true });
  const originals = new Map();
  for (const name of ['icon-192.png', 'icon-512.png']) {
    const bytes = fs.readFileSync(path.resolve(__dirname, '../assets/icons', name));
    originals.set(name, bytes); fs.writeFileSync(path.join(icons, name), bytes);
  }
  const res = path.join(fixture, 'android/app/src/main/res');
  fs.mkdirSync(res, { recursive: true });
  await generate(fixture);
  for (const [name, bytes] of originals) assert.deepEqual(fs.readFileSync(path.join(icons, name)), bytes, 'Preparar Android conserva el logo web existente');
  for (const [density, size] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
    for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
      const info = await sharp(path.join(res, 'mipmap-' + density, name)).metadata();
      assert.equal(info.width, size); assert.equal(info.height, size); assert.equal(info.format, 'png');
    }
  }
  const resolved = fs.realpathSync(fixture);
  if (path.dirname(resolved) !== fs.realpathSync(parent) || !path.basename(resolved).startsWith('icon-fixture-') || fs.lstatSync(fixture).isSymbolicLink()) throw new Error('Ruta de limpieza inesperada');
  fs.rmSync(resolved, { recursive: true });
  console.log('PASS: recursos nativos en cinco densidades sin sobrescribir los iconos de la app web.');
}
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
