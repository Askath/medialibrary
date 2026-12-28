import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, extname, resolve, sep } from 'node:path';

const root = fileURLToPath(new URL('../build/', import.meta.url));
const api = process.env.API_URL || 'http://127.0.0.1:3000';
const port = Number(process.env.PORT || 8081);
const types = {'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2'};
const limit = 32 * 1024 * 1024;
function render(page) {
  return new Promise((resolve, reject) => {
    const child = spawn(join(root, 'renderer'), [], {stdio:['pipe','pipe','pipe']});
    const chunks = []; let size = 0; let error = '';
    const timeout = setTimeout(() => child.kill(), 15000);
    child.stdout.on('data', chunk => { size += chunk.length; if (size > limit) child.kill(); else chunks.push(chunk); });
    child.stderr.on('data', chunk => { if (error.length < 4096) error += chunk; });
    child.stdin.on('error', () => {});
    child.on('error', reject);
    child.on('close', code => { clearTimeout(timeout); code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error('Blood renderer failed: ' + error)); });
    child.stdin.end(JSON.stringify(page));
  });
}
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/static/') && req.method === 'GET') {
      const base = join(root, 'static');
      const path = resolve(base, decodeURIComponent(url.pathname.slice(8)));
      if (!path.startsWith(base + sep) || !types[extname(path)]) { res.writeHead(404).end(); return; }
      try { const content = await readFile(path); res.writeHead(200, {'Content-Type':types[extname(path)],'X-Content-Type-Options':'nosniff'}).end(content); }
      catch { res.writeHead(404).end(); }
      return;
    }
    if (/^\/api\/media(?:\/(?:import|[a-f0-9-]{36}))?$/.test(url.pathname)) {
      if (!['GET','POST','PUT','DELETE'].includes(req.method)) { res.writeHead(405).end(); return; }
      // Only same-origin browser writes; the shared API remains responsible for validation.
      if (req.method !== 'GET' && req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403).end(); return; }
      const chunks = []; let bytes = 0;
      for await (const chunk of req) { bytes += chunk.length; if (bytes > 20*1024*1024) { res.writeHead(413).end(); return; } chunks.push(chunk); }
      const upstream = await fetch(new URL(url.pathname, api), {
        method:req.method, headers: ['POST','PUT'].includes(req.method) ? {'Content-Type':'application/json'} : {},
        body: ['POST','PUT'].includes(req.method) ? Buffer.concat(chunks) : undefined,
        signal: AbortSignal.timeout(15000)
      });
      res.writeHead(upstream.status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(Buffer.from(await upstream.arrayBuffer()));
      return;
    }
    if (url.pathname !== '/' || req.method !== 'GET') { res.writeHead(404).end(); return; }
    const pick = (key, values, fallback) => values.includes(url.searchParams.get(key)) ? url.searchParams.get(key) : fallback;
    let items = [], error = '';
    try {
      const response = await fetch(new URL('/api/media',api), {signal:AbortSignal.timeout(5000)});
      if (!response.ok) throw new Error('API error');
      items = await response.json();
      if (!Array.isArray(items)) throw new Error('Invalid API response');
    } catch { items = []; error = 'Unable to load the library. Check the API connection and reload.'; }
    const html = await render({
      items, error, view:pick('view',['all','open','book','film','game','wishlist','series','import'],'all'),
      query:(url.searchParams.get('query') || '').slice(0,300),
      kind:pick('kind',['all','book','film','game'],'all'),
      status:pick('status',['all','planned','in_progress','completed','paused','abandoned'],'all'),
      ownership:pick('ownership',['all','owned','missing'],'all'),
      sort:pick('sort',['recent','title','rating'],'recent'), edit:(url.searchParams.get('edit') || '').slice(0,64)
    });
    res.writeHead(error ? 503 : 200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff'}).end(html);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(502, {'Content-Type':'text/plain; charset=utf-8'});
    res.end('MediaLibrary Blood experiment unavailable.');
  }
});
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Blood MediaLibrary listening on ' + port));
