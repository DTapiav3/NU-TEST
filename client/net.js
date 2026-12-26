// Conexión con el gimnasio: por WebSocket, o con el mundo corriendo dentro del navegador (demo).
const KEY = 'equis';
const mem = {};
export const storage = {
  get(k) { try { return JSON.parse(localStorage.getItem(`${KEY}:${k}`)); } catch { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(`${KEY}:${k}`, JSON.stringify(v)); } catch { /* sin almacenamiento: dura lo que la pestaña */ } },
};

export function connectSocket(hello, onMessage, onStatus) {
  let ws, wait = 500, stopped = false;
  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { wait = 500; onStatus(true); ws.send(JSON.stringify({ t: 'hello', ...hello, token: storage.get('token') ?? undefined })); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') storage.set('token', m.token);
      if (m.t === 'replaced') stopped = true;
      onMessage(m);
    };
    ws.onclose = () => { if (stopped) return; onStatus(false); setTimeout(open, wait); wait = Math.min(wait * 2, 8000); };
  };
  open();
  return (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
}

export async function connectLocal(hello, onMessage) {
  const [{ World }, { addBots }] = await Promise.all([import('../shared/world.js'), import('../shared/bots.js')]);
  const store = {
    load: (token) => { const d = storage.get('demo'); return d?.token === token ? d.data : null; },
    byId: (id) => { const d = storage.get('demo'); return d?.data.id === id ? d.data : null; },
    save: (token, data) => storage.set('demo', { token, data }),
  };
  const world = new World({ store }), think = addBots(world);
  const id = world.connect((m) => { const copy = structuredClone(m); queueMicrotask(() => onMessage(copy)); }, { ...hello, token: storage.get('demo')?.token });
  setInterval(() => { world.tick(); think(); }, 50);
  return (m) => world.handle(id, m);
}
export const hasProfile = (local) => !!(local ? storage.get('demo') : storage.get('token'));
