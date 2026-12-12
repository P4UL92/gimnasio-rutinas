const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { minify } = require('terser');
const JavaScriptObfuscator = require('javascript-obfuscator');

const WEB_FILES = require('./web_files.cjs');
const SCRIPT_FILES = new Set(WEB_FILES.filter(file => file.endsWith('.js') && file !== 'sw.js'));
const ASSET_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.svg']);
const MARKER = 'rendo-fit-web-release';
const MANIFEST_NAME = 'release-manifest.json';
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function within(parent, child) {
  const relative = path.relative(parent, child);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function assertNoLinks(root, candidate) {
  if (!within(root, candidate)) throw new Error('La ruta debe permanecer dentro del proyecto.');
  let current = root;
  for (const component of path.relative(root, candidate).split(path.sep)) {
    current = path.join(current, component);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) {
      throw new Error(`No se permiten enlaces simbólicos en la distribución: ${current}`);
    }
  }
}

function validateOutput(root, outputDir) {
  const output = path.resolve(outputDir);
  const relative = path.relative(root, output).split(path.sep).join('/');
  const allowed = relative === 'release-web' || /^\.git\/audit-dec8\/release-test(?:-[a-z\d-]+)?$/.test(relative);
  if (!allowed) throw new Error('Destino rechazado: usa release-web/ o un directorio de prueba de distribución permitido.');
  assertNoLinks(root, output);
  return output;
}

function enumerateAssets(root, directory = 'assets') {
  const absolute = path.join(root, directory);
  assertNoLinks(root, absolute);
  if (!fs.existsSync(absolute)) throw new Error('Falta el directorio de imágenes assets/.');
  const files = [];
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = `${directory}/${entry.name}`;
    if (entry.isSymbolicLink()) throw new Error(`No se distribuirá un enlace: ${relative}`);
    if (entry.isDirectory()) files.push(...enumerateAssets(root, relative));
    else if (entry.isFile() && (ASSET_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) || /^assets\/licenses\/[a-zA-Z0-9.-]+\.txt$/.test(relative) || /^assets\/pose\/(vision\.js|vision_wasm_module_internal\.(js|wasm)|vision_face_wasm_module_internal\.js|pose_landmarker_lite\.task|blaze_face_short_range\.tflite)$/.test(relative))) files.push(relative);
    else throw new Error(`Tipo de archivo inesperado en assets/: ${relative}`);
  }
  return files;
}

function enumerateOutput(directory, prefix = '') {
  if (!fs.existsSync(directory)) return [];
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Enlace inesperado en el destino: ${relative}`);
    if (entry.isDirectory()) files.push(...enumerateOutput(path.join(directory, entry.name), relative));
    else if (entry.isFile()) files.push(relative);
    else throw new Error(`Archivo especial inesperado: ${relative}`);
  }
  return files;
}

// Only previously registered files may be replaced. There is no recursive delete.
function removePreviousRelease(root, output) {
  const present = enumerateOutput(output);
  if (!present.length) return;
  const markerPath = path.join(output, MANIFEST_NAME);
  if (!fs.existsSync(markerPath)) throw new Error('El destino contiene archivos ajenos; no se sobrescribirá.');
  const previous = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
  if (previous.product !== MARKER || previous.schemaVersion !== 1 || !Array.isArray(previous.files)) {
    throw new Error('Manifiesto de distribución anterior inválido.');
  }
  const registered = new Set([MANIFEST_NAME]);
  for (const file of previous.files) {
    if (typeof file.path !== 'string' || file.path.includes('\\') || path.isAbsolute(file.path)) {
      throw new Error('Ruta inválida en el manifiesto anterior.');
    }
    const absolute = path.resolve(output, file.path);
    if (!within(output, absolute)) throw new Error('Ruta fuera de distribución en el manifiesto anterior.');
    assertNoLinks(root, absolute);
    // Retired document may be removed only if registered by a prior release.
    if (!WEB_FILES.includes(file.path) && file.path !== 'terms.html' && !file.path.startsWith('assets/')) throw new Error('Archivo no permitido en el manifiesto anterior.');
    registered.add(file.path);
  }
  if (present.some(file => !registered.has(file))) throw new Error('El destino contiene archivos ajenos; no se sobrescribirá.');
  for (const relative of present) {
    const absolute = path.resolve(output, relative);
    assertNoLinks(root, absolute);
    fs.unlinkSync(absolute);
  }
}

function transformServiceWorker(source, releaseId, publicFiles) {
  if (!/const CACHE_NAME\s*=\s*['"][^'"]+['"]/.test(source)) throw new Error('No se pudo identificar la versión de caché PWA.');
  const cacheName = `rendo-fit-release-${releaseId}`;
  const cacheSource = source.replace(/const CACHE_NAME\s*=\s*['"][^'"]+['"]/, `const CACHE_NAME = '${cacheName}'`);
  const index = cacheSource.indexOf("self.addEventListener('install'");
  if (index < 0) throw new Error('Falta el evento install del service worker.');
  const extra = `\n// Offline coverage for every file shipped by this release.\nASSETS.splice(0, ASSETS.length, ...new Set([...ASSETS, ${publicFiles.map(file => JSON.stringify(`./${file}`)).join(', ')}]));\n\n`;
  return { code: cacheSource.slice(0, index) + extra + cacheSource.slice(index), cacheName };
}

async function prepareWebRelease(options = {}) {
  const root = fs.realpathSync(path.resolve(options.root || path.join(__dirname, '..')));
  const output = validateOutput(root, options.outputDir || path.join(root, 'release-web'));
  const paths = [...WEB_FILES, ...enumerateAssets(root)].sort();
  const source = new Map();
  for (const relative of paths) {
    const absolute = path.join(root, relative);
    assertNoLinks(root, absolute);
    if (!fs.statSync(absolute).isFile()) throw new Error(`Falta el archivo requerido: ${relative}`);
    source.set(relative, fs.readFileSync(absolute));
  }
  const transformed = new Map();
  for (const [relative, bytes] of source) {
    if (!SCRIPT_FILES.has(relative)) {
      transformed.set(relative, bytes);
      continue;
    }
    const compact = await minify(bytes.toString('utf8'), {
      compress: { passes: 1, drop_console: false, unsafe: false },
      mangle: { toplevel: false, properties: false },
      format: { comments: false }, sourceMap: false
    });
    if (!compact.code) throw new Error(`La minificación no produjo código: ${relative}`);
    const obfuscated = JavaScriptObfuscator.obfuscate(compact.code, {
      target: 'browser', compact: true, seed: 20261208,
      renameGlobals: false, renameProperties: false,
      controlFlowFlattening: false, deadCodeInjection: false,
      debugProtection: false, disableConsoleOutput: false, selfDefending: false,
      domainLock: [], sourceMap: false, stringArray: true,
      stringArrayThreshold: 0.5, stringArrayEncoding: [],
      splitStrings: false, numbersToExpressions: false,
      reservedNames: ['^GymApp$', '^GYM_VISUALS$', '^INITIAL_SCHEDULE$']
    }).getObfuscatedCode();
    transformed.set(relative, Buffer.from(obfuscated));
  }
  const buildHash = crypto.createHash('sha256');
  for (const [relative, bytes] of [...transformed].sort(([a], [b]) => a.localeCompare(b))) {
    buildHash.update(relative).update('\0').update(bytes).update('\0');
  }
  const releaseId = buildHash.digest('hex').slice(0, 20);
  const sw = transformServiceWorker(source.get('sw.js').toString('utf8'), releaseId, paths);
  transformed.set('sw.js', Buffer.from(sw.code));
  const manifest = {
    product: MARKER, schemaVersion: 1, releaseId, cacheName: sw.cacheName,
    tools: {
      terser: require('terser/package.json').version,
      javascriptObfuscator: require('javascript-obfuscator/package.json').version
    },
    protection: 'Conservative JavaScript obfuscation; client code and images remain inspectable. No secrets may be embedded.',
    files: [...transformed].sort(([a], [b]) => a.localeCompare(b)).map(([relative, bytes]) => ({
      path: relative, bytes: bytes.length, sha256: sha256(bytes), sourceSha256: sha256(source.get(relative)),
      obfuscated: SCRIPT_FILES.has(relative)
    }))
  };
  // Complete all transforms before changing the previous output.
  removePreviousRelease(root, output);
  fs.mkdirSync(output, { recursive: true });
  for (const [relative, bytes] of transformed) {
    const absolute = path.join(output, relative);
    assertNoLinks(root, absolute);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, bytes);
  }
  fs.writeFileSync(path.join(output, MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`);
  return { outputDir: output, manifest };
}

module.exports = { prepareWebRelease, validateOutput, WEB_FILES };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length) {
    console.error('Uso: node tools/prepare_web_release.cjs (salida: release-web/)');
    process.exitCode = 1;
  } else {
    prepareWebRelease().then(({ outputDir, manifest }) => {
      console.log(`Distribución web preparada: ${outputDir}`);
      console.log(`Versión ${manifest.releaseId}; ${manifest.files.length} archivos; caché ${manifest.cacheName}`);
    }).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}
