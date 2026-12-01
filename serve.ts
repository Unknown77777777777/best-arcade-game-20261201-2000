// PRISM PULSE — serve.ts
// Server statis dev: melayani file di bawah game/ pada port 8080.
// Hanya file di dalam game/ yang dilayani; path yang keluar ditolak.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(here, 'game');
const port = Number(process.env.PORT || '8080');

const mimeByExt = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    const target = resolve(gameRoot, `.${sep}${rel}`);
    if (!target.startsWith(gameRoot + sep) && target !== gameRoot) {
      res.writeHead(403, { 'content-type': 'text/plain' });
      res.end('forbidden\n');
      return;
    }
    const body = await readFile(target);
    const mime = mimeByExt[extname(target).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': mime });
    res.end(body);
  } catch (err) {
    const code = err && err.code === 'ENOENT' ? 404 : 500;
    res.writeHead(code, { 'content-type': 'text/plain' });
    res.end(code === 404 ? 'not found\n' : 'error\n');
  }
});

server.listen(port, () => {
  console.log(`PRISM PULSE dev server: http://localhost:${port}/`);
});
