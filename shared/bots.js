// Compañía para cuando hay poca gente. Usan las mismas reglas que cualquiera y se muestran como bots.
import { ROOMS } from './rooms.js';

const BOTS = [
  { name: 'Euclibot', look: { skin: 4, hair: 2, hairColor: 0, topColor: 2, pantsColor: 1, shoesColor: 4 }, room: 'cardio' },
  { name: 'Hipatibot', look: { skin: 1, hair: 3, hairColor: 2, topColor: 5, pantsColor: 7, shoesColor: 0 }, room: 'fuerza' },
  { name: 'Fibobot', look: { skin: 2, hair: 5, hairColor: 6, topColor: 6, pantsColor: 3, shoesColor: 2 }, room: 'equilibrio' },
  { name: 'Noetherbot', look: { skin: 0, hair: 1, hairColor: 4, topColor: 3, pantsColor: 7, shoesColor: 4 }, room: 'recepcion' },
];

export function addBots(world, amount = BOTS.length) {
  const rand = (a, b) => a + world.random() * (b - a);
  const bots = BOTS.slice(0, amount).map((b) => {
    const id = world.connect(() => {}, { name: b.name, look: b.look, bot: true });
    world.enter(world.players.get(id), b.room);
    return { id, at: world.now() + rand(1000, 5000) };
  });
  return function think() {
    for (const b of bots) {
      if (world.now() < b.at) continue;
      const p = world.players.get(b.id);
      b.at = world.now() + rand(5000, 11000);
      if (p.problem) {
        const right = world.random() < 0.85;
        world.handle(b.id, { t: 'answer', value: right ? p.problem.answer : -999 });
      } else if (!p.act && !p.path.length) {
        const def = ROOMS[p.room], roll = world.random();
        // Sólo hace fila si está vacía, para no quitarle el lugar a una persona.
        const free = def.machines.filter((m) => !world.machines[m.id].rider && world.machines[m.id].queue.every((q) => !q));
        if (roll < 0.45 && free.length) world.handle(b.id, { t: 'queue', machine: free[Math.floor(rand(0, free.length))].id });
        else if (roll < 0.55) world.handle(b.id, { t: 'say', i: Math.floor(rand(0, 4)) });
        else if (roll < 0.65) world.go(p, Object.keys(ROOMS)[Math.floor(rand(0, 4))]);
        else world.handle(b.id, { t: 'move', x: Math.floor(rand(1, def.w)), y: Math.floor(rand(3, def.h)) });
      }
    }
  };
}
