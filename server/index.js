import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { World } from '../shared/world.js';
import { addBots } from '../shared/bots.js';
import { openStore } from './store.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const MAX_PER_SECOND = 20;

export function startServer({ port = 3000, db = join(ROOT, 'data', 'gimnasio.db'), bots = 4 } = {}) {
  const store = openStore(db);
  const world = new World({ store });
  const think = addBots(world, bots);
  const timer = setInterval(() => { world.tick(); think(); }, 50);

  const http = createServer(async (req, res) => {
    try {
      let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (path === sep) path = '/client/index.html';
      // Sólo se publican el cliente y el código compartido.
      const file = join(ROOT, path);
      if (![join(ROOT, 'client'), join(ROOT, 'shared')].some((d) => file.startsWith(d + sep))) throw new Error('fuera de rango');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No encontrado');
    }
  });

  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 2048 });
  wss.on('connection', (ws) => {
    let id = null, windowAt = 0, used = 0;
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    const send = (msg) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg)); };
    ws.on('message', (raw) => {
      const now = Date.now();
      if (now - windowAt > 1000) { windowAt = now; used = 0; }
      if (++used > MAX_PER_SECOND) return;
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (id) world.handle(id, msg);
      else if (msg?.t === 'hello') id = world.connect(send, { token: msg.token, name: msg.name, look: msg.look });
    });
    // Si otra pestaña tomó la sesión, este cierre no debe sacar a la nueva.
    ws.on('close', () => { if (id && world.players.get(id)?.send === send) world.disconnect(id); });
  });
  const beat = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.alive) ws.terminate(); else { ws.alive = false; ws.ping(); } }
  }, 30_000);

  return new Promise((resolve) => http.listen(port, () => resolve({
    port: http.address().port, world,
    close() {
      clearInterval(timer); clearInterval(beat);
      for (const id of [...world.players.keys()]) world.disconnect(id);
      for (const ws of wss.clients) ws.terminate();
      wss.close(); http.close(); store.close();
    },
  })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await startServer({ port: Number(process.env.PORT ?? 3000), db: process.env.DB_FILE, bots: Number(process.env.BOTS ?? 4) });
  console.log(`Gimnasio Equis abierto en http://localhost:${s.port}`);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { s.close(); process.exit(0); });
}
