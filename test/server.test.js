import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { startServer } from '../server/index.js';

const until = async (check) => { for (let i = 0; i < 100; i++) { const v = check(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('sin respuesta'); };
async function client(port, hello) {
  const ws = new WebSocket(`ws://localhost:${port}/ws`), log = [];
  ws.on('message', (m) => log.push(JSON.parse(m)));
  await once(ws, 'open');
  ws.send(JSON.stringify({ t: 'hello', ...hello }));
  return { ws, get: (t, ok = () => true) => until(() => log.find((m) => m.t === t && ok(m))) };
}

test('dos personas se ven, y el token recupera el perfil', async () => {
  const s = await startServer({ port: 0, db: ':memory:', bots: 0 });
  try {
    const a = await client(s.port, { name: 'Ana' }), hi = await a.get('welcome');
    const b = await client(s.port, { name: 'Beto' });
    assert.equal((await a.get('joined')).p.name, 'Beto');
    assert.equal((await b.get('room')).players.length, 2);
    a.ws.send('esto no es json');
    a.ws.send(JSON.stringify({ t: 'say', i: 0 }));
    await b.get('say', (m) => m.id === hi.id);
    a.ws.close(); await b.get('left');
    const again = await client(s.port, { token: hi.token });
    assert.equal((await again.get('welcome')).id, hi.id);
  } finally { s.close(); }
});
test('sólo se sirven el cliente y el código compartido', async () => {
  const s = await startServer({ port: 0, db: ':memory:', bots: 0 });
  try {
    const status = async (p) => (await fetch(`http://localhost:${s.port}${p}`)).status;
    assert.deepEqual(await Promise.all(['/', '/client/main.js', '/shared/world.js'].map(status)), [200, 200, 200]);
    assert.deepEqual(await Promise.all(['/package.json', '/server/index.js', '/client/%2e%2e/package.json', '/%2e%2e%2fetc/passwd', '/%'].map(status)), [404, 404, 404, 404, 404]);
  } finally { s.close(); }
});
