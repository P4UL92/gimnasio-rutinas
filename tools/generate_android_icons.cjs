const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');

// CRC32 Table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(typeStr, dataBuf) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(dataBuf.length, 0);
  const typeBuf = Buffer.from(typeStr, 'ascii');
  const crcInput = Buffer.concat([typeBuf, dataBuf]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
}

function encodeRGBAtoPNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Prepare scanlines with filter byte 0 (None)
  const stride = width * 4;
  const rawScanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    rawScanlines[rowStart] = 0;
    rgbaBuffer.copy(rawScanlines, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function sdRoundBox(px, py, hw, hh, r) {
  const qx = Math.abs(px) - hw + r;
  const qy = Math.abs(py) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdRing(px, py, radius, halfWidth) {
  return Math.abs(Math.hypot(px, py) - radius) - halfWidth;
}

// Render Rendo Fit Emblem (Anti-aliased 4x4 supersampled SDF: Obsidian-Emerald Glow + Beveled Angled Dumbbell + Gold Collars)
function sampleIconPixel(nx, ny, options = {}) {
  const {
    roundMask = false,
    transparentBg = false,
    backgroundOnly = false,
    emblemScale = 1.0,
    includeOuterRing = true
  } = options;

  const dist = Math.hypot(nx, ny);
  if (roundMask && dist > 0.985) {
    return [0, 0, 0, 0];
  }

  let r = 8;
  let g = 14;
  let b = 23;
  let a = transparentBg ? 0 : 1;

  if (!transparentBg) {
    const radial = clamp01(1 - dist * 0.88);
    const diag = clamp01((nx + ny + 1.4) / 2.8);
    r = mix(8, 15, radial) + diag * 3;
    g = mix(14, 42, radial) + diag * 6;
    b = mix(23, 34, radial) + (1 - diag) * 5;
  }

  if (backgroundOnly) {
    return [Math.round(r), Math.round(g), Math.round(b), Math.round(a * 255)];
  }

  const sx = nx / emblemScale;
  const sy = ny / emblemScale;
  const aa = clamp01(2.2 / Math.max(48, (options.pixelSize || 192) * emblemScale));

  function blendOver(cr, cg, cb, cov) {
    if (cov <= 0) return;
    if (transparentBg) {
      const outA = cov + a * (1 - cov);
      if (outA > 0) {
        r = (cr * cov + r * a * (1 - cov)) / outA;
        g = (cg * cov + g * a * (1 - cov)) / outA;
        b = (cb * cov + b * a * (1 - cov)) / outA;
        a = outA;
      }
    } else {
      r = mix(r, cr, cov);
      g = mix(g, cg, cov);
      b = mix(b, cb, cov);
      a = 1;
    }
  }

  // Soft center emerald ambient glow
  const centerDist = Math.hypot(sx, sy);
  if (centerDist < 0.72) {
    const glowCov = (1 - smoothstep(0.0, 0.72, centerDist)) * 0.24;
    blendOver(16, 185, 129, glowCov);
  }

  // Outer emerald precision ring
  if (includeOuterRing) {
    const ringD = sdRing(sx, sy, 0.80, 0.032);
    const ringCov = 1 - smoothstep(-aa, aa, ringD);
    if (ringCov > 0) {
      const t = clamp01((sx - sy + 1.2) / 2.4);
      blendOver(mix(52, 5, t), mix(211, 150, t), mix(153, 105, t), ringCov);
    }
  }

  // Rotate coordinates by -32 deg for dynamic athletic dumbbell silhouette
  const cosA = 0.848048;
  const sinA = -0.529919;
  const u = sx * cosA - sy * sinA;
  const v = sx * sinA + sy * cosA;

  // Drop shadow beneath dumbbell
  const uSh = u + 0.014;
  const vSh = v + 0.028;
  const shadowD = Math.min(
    sdRoundBox(uSh, vSh, 0.34, 0.06, 0.045),
    sdRoundBox(Math.abs(uSh) - 0.285, vSh, 0.072, 0.285, 0.042),
    sdRoundBox(Math.abs(uSh) - 0.425, vSh, 0.056, 0.20, 0.036)
  );
  const shadowCov = (1 - smoothstep(-aa * 2, aa * 3, shadowD)) * 0.45;
  blendOver(2, 6, 12, shadowCov);

  // Central platinum steel bar
  const barD = sdRoundBox(u, v, 0.34, 0.058, 0.045);
  const barCov = 1 - smoothstep(-aa, aa, barD);
  if (barCov > 0) {
    const shade = clamp01((v + 0.06) / 0.12);
    blendOver(mix(248, 195, shade), mix(250, 208, shade), mix(252, 224, shade), barCov);
  }

  // Gold/amber collar rings
  const collarD = sdRoundBox(Math.abs(u) - 0.165, v, 0.030, 0.105, 0.022);
  const collarCov = 1 - smoothstep(-aa, aa, collarD);
  if (collarCov > 0) {
    const shade = clamp01((v + 0.10) / 0.20);
    blendOver(mix(252, 217, shade), mix(211, 119, shade), mix(77, 6, shade), collarCov);
  }

  // Inner primary Olympic plates (Emerald #34d399 -> #059669)
  const innerPlateD = sdRoundBox(Math.abs(u) - 0.285, v, 0.068, 0.28, 0.042);
  const innerPlateCov = 1 - smoothstep(-aa, aa, innerPlateD);
  if (innerPlateCov > 0) {
    const shade = clamp01((v + 0.28) / 0.56);
    blendOver(mix(52, 5, shade), mix(211, 150, shade), mix(153, 105, shade), innerPlateCov);
    // Subtle inner bevel highlight
    const innerCoreD = sdRoundBox(Math.abs(u) - 0.285, v, 0.032, 0.21, 0.022);
    const bevelCov = (1 - smoothstep(-aa, aa, innerCoreD)) * 0.22 * innerPlateCov;
    blendOver(236, 253, 245, bevelCov);
  }

  // Outer precision plates (Mint-Cyan #38bdf8 -> #0d9488)
  const outerPlateD = sdRoundBox(Math.abs(u) - 0.425, v, 0.052, 0.195, 0.036);
  const outerPlateCov = 1 - smoothstep(-aa, aa, outerPlateD);
  if (outerPlateCov > 0) {
    const shade = clamp01((v + 0.20) / 0.40);
    blendOver(mix(56, 13, shade), mix(189, 148, shade), mix(248, 136, shade), outerPlateCov);
  }

  return [
    Math.round(clamp01(r / 255) * 255),
    Math.round(clamp01(g / 255) * 255),
    Math.round(clamp01(b / 255) * 255),
    Math.round(clamp01(a) * 255)
  ];
}

function renderGymIconRGBA(width, height, options = {}) {
  const renderOptions = { ...options, pixelSize: Math.min(width, height) };
  const buf = Buffer.alloc(width * height * 4);
  const cx = width / 2;
  const cy = height / 2;
  const rMax = Math.min(width, height) / 2;
  const ss = width <= 256 ? 3 : 2;
  const invTotal = 1 / (ss * ss);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let sy = 0; sy < ss; sy++) {
        const py = y + (sy + 0.5) / ss;
        const ny = (py - cy) / rMax;
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const nx = (px - cx) / rMax;
          const [sr, sg, sb, sa] = sampleIconPixel(nx, ny, renderOptions);
          const alpha = sa / 255;
          accR += sr * alpha;
          accG += sg * alpha;
          accB += sb * alpha;
          accA += sa;
        }
      }

      const idx = (y * width + x) * 4;
      const outA = accA * invTotal;
      if (outA > 0.5) {
        const avgAlpha = outA / 255;
        buf[idx] = Math.min(255, Math.round((accR * invTotal) / avgAlpha));
        buf[idx + 1] = Math.min(255, Math.round((accG * invTotal) / avgAlpha));
        buf[idx + 2] = Math.min(255, Math.round((accB * invTotal) / avgAlpha));
        buf[idx + 3] = Math.min(255, Math.round(outA));
      } else {
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      }
    }
  }

  return buf;
}

function writePngFile(relPath, width, height, options = {}) {
  const fullPath = path.join(root, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const rgba = renderGymIconRGBA(width, height, options);
  const png = encodeRGBAtoPNG(width, height, rgba);
  fs.writeFileSync(fullPath, png);
}

// 1. Web, Header & PWA Shortcut Icons (100% PNG)
writePngFile('assets/icons/icon-192.png', 192, 192, { roundMask: false, emblemScale: 0.96 });
writePngFile('assets/icons/icon-512.png', 512, 512, { roundMask: false, emblemScale: 0.96 });

// 2. Android Native Mipmap Icons across all 5 densities (legacy, round & adaptive)
const mipmaps = [
  { folder: 'mipmap-mdpi', launcher: 48, fg: 108 },
  { folder: 'mipmap-hdpi', launcher: 72, fg: 162 },
  { folder: 'mipmap-xhdpi', launcher: 96, fg: 216 },
  { folder: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
  { folder: 'mipmap-xxxhdpi', launcher: 192, fg: 432 }
];

if (fs.existsSync(path.join(root, 'android/app/src/main/res'))) {
  for (const m of mipmaps) {
    const baseDir = `android/app/src/main/res/${m.folder}`;
    writePngFile(`${baseDir}/ic_launcher.png`, m.launcher, m.launcher, { roundMask: false, emblemScale: 0.94 });
    writePngFile(`${baseDir}/ic_launcher_round.png`, m.launcher, m.launcher, { roundMask: true, emblemScale: 0.90 });
    writePngFile(`${baseDir}/ic_launcher_foreground.png`, m.fg, m.fg, {
      transparentBg: true,
      emblemScale: 0.64,
      includeOuterRing: true
    });
    writePngFile(`${baseDir}/ic_launcher_background.png`, m.fg, m.fg, {
      backgroundOnly: true
    });
  }

  const bgColorXmlPath = path.join(root, 'android/app/src/main/res/values/ic_launcher_background.xml');
  if (fs.existsSync(bgColorXmlPath)) {
    fs.writeFileSync(
      bgColorXmlPath,
      '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#080E17</color>\n</resources>\n'
    );
  }
}

// 3. Rendo Fit Android Splash Screen
if (fs.existsSync(path.join(root, 'android/app/src/main/res/drawable'))) {
  writePngFile('android/app/src/main/res/drawable/splash.png', 480, 800, {
    roundMask: false,
    emblemScale: 0.78
  });
}

console.log('Iconos PNG Rendo Fit (192/512) y mipmaps nativos Android generados con éxito.');
