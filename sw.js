const CACHE_NAME = 'rendo-fit-v45';
const ASSETS = [
  './',
  './index.html',
  './webview-update.html',
  './styles.css',
  './interface.css',
  './interface-theme.js',
  './interface.js',
  './launch-intro.js',
  './coach.js',
  './technique-engine.js',
  './technique-catalog.js',
  './technique-worker.js',
  './technique-framing.js',
  './technique.js',
  './assets/pose/vision.js',
  './assets/pose/vision_wasm_module_internal.js',
  './assets/pose/vision_face_wasm_module_internal.js',
  './assets/pose/vision_wasm_module_internal.wasm',
  './assets/pose/pose_landmarker_lite.task',
  './assets/pose/blaze_face_short_range.tflite',
  './assets/licenses/mediapipe-LICENSE.txt',
  './assets/licenses/mediapipe-NOTICE.txt',
  './assets/licenses/pose-notice.txt',
  './legal-content.js',
  './legal.js',
  './privacy.html',
  './assets/licenses/gemma4-notice.txt',
  './assets/licenses/litert-lm-LICENSE.txt',
  './assets/licenses/litert-lm-NOTICE.txt',
  './routines-data.js',
  './visual-engine.js',
  './app.js',
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/sprites/anatomy_body_map.jpg',
  './assets/sprites/verified/pulley-narrow-back.jpg',
  './assets/sprites/verified/machine-wide-back.jpg',
  './assets/sprites/verified/seated-cable-row.jpg',
  './assets/sprites/verified/cable-pullover.jpg',
  './assets/sprites/verified/cable-bicep-curl.jpg',
  './assets/sprites/verified/hammer-curl.jpg',
  './assets/sprites/verified/chest-press.jpg',
  './assets/sprites/verified/incline-chest-press.jpg',
  './assets/sprites/verified/pec-deck-fly.jpg',
  './assets/sprites/verified/cable-crossover.jpg',
  './assets/sprites/verified/tricep-pushdown.jpg',
  './assets/sprites/verified/tricep-overhead.jpg',
  './assets/sprites/verified/machine-dips.jpg',
  './assets/sprites/verified/leg-press.jpg',
  './assets/sprites/verified/quad-extension.jpg',
  './assets/sprites/verified/hamstring-curl.jpg',
  './assets/sprites/verified/hack-squat.jpg',
  './assets/sprites/verified/calf-raise.jpg',
  './assets/sprites/verified/hip-thrust.jpg',
  './assets/sprites/verified/romanian-deadlift.jpg',
  './assets/sprites/verified/hip-adductor.jpg',
  './assets/sprites/verified/hip-abductor.jpg',
  './assets/sprites/verified/shoulder-press.jpg',
  './assets/sprites/verified/lateral-raise.jpg',
  './assets/sprites/verified/face-pull.jpg',
  './assets/sprites/verified/rear-delt-shrugs.jpg',
  './assets/sprites/verified/cable-crunch-abs.jpg',
  './assets/sprites/verified/dumbbell-shrug.jpg',
  './assets/sprites/verified/seated-hamstring-curl.jpg',
  './assets/sprites/verified/seated-calf-raise.jpg',
  './assets/sprites/verified/dumbbell-romanian-deadlift.jpg',
  './assets/sprites/verified/wide-cable-pulldown.jpg',
  './assets/sprites/verified/dumbbell-row.jpg',
  './assets/sprites/verified/dumbbell-pullover.jpg',
  './assets/sprites/verified/preacher-machine-curl.jpg',
  './assets/sprites/verified/dumbbell-bench-press.jpg',
  './assets/sprites/verified/goblet-squat.jpg',
  './assets/sprites/verified/dumbbell-lunge.jpg',
  './assets/sprites/verified/cable-lateral-raise.jpg',
  './assets/sprites/verified/cable-pull-through.jpg',
  './assets/sprites/verified/cable-hip-adduction.jpg',
  './assets/sprites/verified/cable-hip-abduction.jpg',
  './assets/sprites/verified/dumbbell-shoulder-press.jpg',
  './assets/sprites/verified/warmup-scapular.jpg',
  './assets/sprites/verified/warmup-dislocate.jpg',
  './assets/sprites/verified/warmup-rotator.jpg',
  './assets/sprites/verified/warmup-chest-open.jpg',
  './assets/sprites/verified/warmup-hip-mobility.jpg',
  './assets/sprites/verified/warmup-glute-bridge.jpg',
  './assets/sprites/verified/warmup-core-plank.jpg',
  './assets/sprites/verified/warmup-arm-elbow-curl.jpg',
  './assets/sprites/verified/warmup-ankle-dorsi.jpg',
  './assets/sprites/verified/warmup-joint-circles.jpg',
  './assets/sprites/verified/warmup-ytw-scapular.jpg'
];
ASSETS.push(...["chest-supported-dumbbell-row","high-cable-bicep-curl","machine-bicep-curl","concentration-curl","incline-dumbbell-fly","dumbbell-overhead-triceps","straight-bar-pushdown","ezbar-skullcrusher","bench-dip","low-cable-squat","cable-belt-squat","cable-calf-raise","leg-press-calf-raise","single-leg-dumbbell-calf","barbell-glute-bridge","barbell-good-morning","dumbbell-sumo-squat","bulgarian-split-squat","arnold-press","machine-lateral-raise","chest-supported-reverse-fly","reverse-cable-fly","machine-ab-crunch","hanging-leg-raise","cable-shrug","machine-shrug","straight-bar-cable-pullover","machine-lat-pulldown","crossbody-hammer-curl","cable-ezbar-curl","mid-cable-chest-fly","low-to-high-cable-fly","single-arm-cable-chest-fly","assisted-dip","mid-cable-overhead-triceps","seated-dumbbell-lateral-raise","low-foot-leg-press","high-foot-leg-press","wide-foot-leg-press"].map(key => './assets/sprites/verified/' + key + '.jpg'));
// Las versiones de ambos perfiles se conservan también sin conexión.
ASSETS.push(...['male', 'female'].flatMap(gender =>
  [1, 2, 3, 4, 5].map(stage => `./assets/avatars/avatar_${gender}_stage${stage}.jpg`)));
ASSETS.push(...ASSETS.filter(asset => asset.startsWith('./assets/sprites/verified/'))
  .map(asset => asset.replace('/verified/', '/verified/female/')));

self.addEventListener('install', event => {
  // Keep open clients on their matching engine/Worker protocol. An update
  // activates only after those clients close, rather than mixing versions.
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(asset => new Request(asset, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key.startsWith('rendo-fit-') && key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
    return;
  }
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
