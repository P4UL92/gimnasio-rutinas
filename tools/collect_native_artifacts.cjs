const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, '.git/native-validation');
const output = path.join(root, 'artifacts/native');
fs.mkdirSync(output, { recursive: true });
if (fs.existsSync(source)) {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^emulator-\d+$/.test(entry.name)) continue;
    const target = path.join(output, entry.name); fs.mkdirSync(target, { recursive: true });
    for (const file of fs.readdirSync(path.join(source, entry.name))) {
      if (/\.(json|png|txt)$/.test(file)) fs.copyFileSync(path.join(source, entry.name, file), path.join(target, file));
    }
  }
}
