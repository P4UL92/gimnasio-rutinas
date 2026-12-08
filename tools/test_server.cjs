const assert = require('node:assert/strict');
const http = require('node:http');
const { createServer } = require('./serve.cjs');
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const request = (url, method = 'GET') => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, path: url, method }, response => {
      let body = ''; response.on('data', part => body += part);
      response.on('end', () => resolve({ status: response.statusCode, body, headers: response.headers }));
    }); req.on('error', reject); req.end();
  });
  try {
    for (const url of ['/.git/config', '/package.json', '/node_modules/jsdom/package.json', '/tools/serve.cjs', '/docs/auditoria-media-prompts.json', '/assets/../package.json', '/%2e%2e/Gimnasio/package.json', '/assets/%2e%2e%5cpackage.json']) {
      assert.equal((await request(url)).status, 404, url);
    }
    assert.equal((await request('/%E0%A4%A')).status, 400);
    assert.equal((await request('/', 'POST')).status, 405);
    const page = await request('/');
    assert.equal(page.status, 200, 'El servidor sigue funcionando después de una URL inválida');
    assert.match(page.body, /Rendo Fit/);
    assert.equal(page.headers['x-content-type-options'], 'nosniff');
    assert.equal((await request('/app.js', 'HEAD')).body, '');
    assert.equal((await request('/assets/icons/icon-192.png')).status, 200);
    // Every precached application entry must be served, otherwise addAll
    // rejects the entire service worker installation, including offline mode.
    const source = require('node:fs').readFileSync('sw.js', 'utf8');
    const entries = [...source.matchAll(/^\s*'\.\/(?!assets\/)([^']+)'/gm)].map(match => match[1]);
    for (const file of entries) assert.equal((await request('/' + file)).status, 200, 'Entrada de caché disponible: ' + file);
    console.log('PASS: servidor limitado a archivos web y URLs inválidas sin caída ni exposición del repositorio.');
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
