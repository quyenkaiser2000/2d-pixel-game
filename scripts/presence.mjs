import {randomBytes} from 'node:crypto';
import {WebSocketServer} from 'ws';

/* Máy chủ "thấy nhau": mỗi người gửi vị trí/động tác, server gom theo map và phát lại 15 lần/giây.
   Chỉ một máy Fly chạy (fly scale count 1) nên mọi người cùng chung một phòng trong bộ nhớ. */
const tickMs = 66;
const mapPattern = /^[a-z][a-z-]{1,23}$/;
const finite = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

function clean(input, previous) {
  if (!input || typeof input !== 'object') return previous;
  const state = {...previous};
  if (finite(input.x, 0, 20000) && finite(input.y, 0, 20000)) {
    state.x = Math.round(input.x);
    state.y = Math.round(input.y);
  }
  if (Number.isInteger(input.d) && input.d >= 0 && input.d < 8) state.d = input.d;
  if (finite(input.st, 0, 1e9)) state.st = Math.round(input.st);
  state.f = Array.isArray(input.f) && Number.isInteger(input.f[0]) && input.f[0] >= 0 && input.f[0] < 8 &&
    Number.isInteger(input.f[1]) && finite(input.f[2], 0, 5) ? [input.f[0], input.f[1] & 7, input.f[2]] : 0;
  state.da = Array.isArray(input.da) && Number.isInteger(input.da[0]) && finite(input.da[1], 0, 2)
    ? [input.da[0] & 7, input.da[1]] : 0;
  state.w = typeof input.w === 'string' && input.w.length <= 64 ? input.w : null;
  return state;
}

export function attachPresence(server, identify) {
  const wss = new WebSocketServer({noServer:true, maxPayload:1024});
  const players = new Map();          // socket -> {id, name, map, state, budget}

  server.on('upgrade', async (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return socket.destroy();
    let name;
    try { name = await identify(req); } catch { name = undefined; }
    wss.handleUpgrade(req, socket, head, ws => {
      const id = randomBytes(4).toString('hex');
      players.set(ws, {id, name:name ?? 'Khách ' + id.slice(0, 3), map:null, state:null, budget:40});
      ws.on('message', raw => {
        const player = players.get(ws);
        if (!player || --player.budget < 0) return;      // tối đa ~40 tin mỗi giây
        let input;
        try { input = JSON.parse(raw); } catch { return; }
        if ((input.t === 'map' || input.t === 's') && typeof input.m === 'string' && mapPattern.test(input.m) && input.m !== player.map) {
          player.map = input.m;
          player.state = null;
        }
        if (input.t === 's' && input.m === player.map) player.state = clean(input, player.state ?? {});
      });
      ws.on('close', () => players.delete(ws));
      ws.on('error', () => ws.terminate());
    });
  });

  let budgetClock = 0;
  const timer = setInterval(() => {
    if ((budgetClock += tickMs) >= 1000) {
      budgetClock = 0;
      for (const player of players.values()) player.budget = 40;
    }
    const byMap = new Map();
    for (const player of players.values()) {
      if (!player.map || !player.state || player.state.x === undefined) continue;
      if (!byMap.has(player.map)) byMap.set(player.map, []);
      byMap.get(player.map).push({id:player.id, n:player.name, ...player.state});
    }
    for (const [ws, player] of players) {
      if (ws.readyState !== ws.OPEN || !player.map) continue;
      const others = (byMap.get(player.map) ?? []).filter(other => other.id !== player.id);
      ws.send(JSON.stringify({t:'w', m:player.map, p:others}));
    }
  }, tickMs);

  return {close() { clearInterval(timer); for (const ws of players.keys()) ws.terminate(); wss.close(); }};
}
