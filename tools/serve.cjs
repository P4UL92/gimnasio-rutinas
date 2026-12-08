const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const WEB_FILES = new Set(['index.html', 'styles.css', 'interface.css', 'interface-theme.js',
  'interface.js', 'routines-data.js', 'visual-engine.js', 'app.js', 'manifest.json', 'sw.js']);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function createServer({ root = path.resolve(__dirname, '..') } = {}) {
  const base = fs.realpathSync(root);
  const isInside = candidate => {
    const relative = path.relative(base, candidate);
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
  };
  return http.createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const reject = (status, message) => {
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : message);
    };
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD'); reject(405, 'Método no permitido'); return;
    }
    let relative;
    try {
      relative = decodeURIComponent((req.url || '/').split('?')[0]).replace(/\\/g, '/').replace(/^\/+/, '') || 'index.html';
    } catch { reject(400, 'Ruta inválida'); return; }
    if (relative.includes('\0') || relative.includes(':') || relative.split('/').some(part => part.startsWith('.')) ||
      !(WEB_FILES.has(relative) || relative.startsWith('assets/'))) {
      reject(404, 'No encontrado'); return;
    }
    try {
      const file = fs.realpathSync(path.resolve(base, relative));
      if (!isInside(file) || !fs.statSync(file).isFile()) { reject(404, 'No encontrado'); return; }
      res.setHeader('Content-Type', mimeTypes[path.extname(file).toLowerCase()] || 'application/octet-stream');
      if (req.method === 'HEAD') { res.writeHead(200); res.end(); return; }
      const stream = fs.createReadStream(file);
      stream.on('error', () => { if (!res.headersSent) reject(404, 'No encontrado'); else res.destroy(); });
      stream.on('open', () => { res.writeHead(200); stream.pipe(res); });
    } catch (error) {
      reject(['ENOENT', 'ENOTDIR', 'EACCES', 'EINVAL'].includes(error.code) ? 404 : 500, 'No encontrado');
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8080), server = createServer();
  server.listen(port, '127.0.0.1', () => console.log(`Rendo Fit servidor activo en http://localhost:${port} y http://127.0.0.1:${port}`));
  server.on('error', error => { console.error(`No se pudo iniciar Rendo Fit: ${error.message}`); process.exitCode = 1; });
}
module.exports = { createServer };
