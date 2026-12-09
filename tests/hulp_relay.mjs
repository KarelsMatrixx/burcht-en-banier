// Testserver die doet alsof hij Supabase Realtime (Broadcast) is: het Phoenix-protocol over een WebSocket, zonder pakketten.
// Alleen voor tests. De echte Supabase is vanuit de testomgeving niet te bereiken (netwerkregels).
// Opties: poort, vertraagMs (elk bericht zo lang vasthouden), verlies (kans dat een 'beurt'-bericht zoekraakt, om het opnieuw vragen te testen).
import http from 'http';
import crypto from 'crypto';

export function startRelay({ poort = 8199, vertraagMs = 0, verlies = 0, zaad = 1 } = {}) {
  const sockets = new Set();   // { socket, topics:Set, buf }
  let a = zaad >>> 0;
  const toeval = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const stats = { berichten: 0, verloren: 0 };

  const frame = (tekst) => {
    const d = Buffer.from(tekst);
    const kop = d.length < 126 ? Buffer.from([0x81, d.length]) : d.length < 65536 ? Buffer.from([0x81, 126, d.length >> 8, d.length & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x81; b[1] = 127; b.writeBigUInt64BE(BigInt(d.length), 2); return b; })();
    return Buffer.concat([kop, d]);
  };
  const stuur = (c, obj) => { if (!c.socket.destroyed) c.socket.write(frame(JSON.stringify(obj))); };

  function bericht(c, tekst) {
    let m; try { m = JSON.parse(tekst); } catch (e) { return; }
    if (m.event === 'phx_join') { c.topics.add(m.topic); stuur(c, { topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); }
    else if (m.event === 'heartbeat') stuur(c, { topic: 'phoenix', event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
    else if (m.event === 'broadcast') {
      stats.berichten++;
      if (verlies && m.payload && m.payload.event === 'beurt' && toeval() < verlies) { stats.verloren++; return; }
      const uit = { topic: m.topic, event: 'broadcast', payload: m.payload };
      for (const o of sockets) if (o !== c && o.topics.has(m.topic)) { if (vertraagMs) setTimeout(() => stuur(o, uit), vertraagMs); else stuur(o, uit); }
    }
  }

  function lees(c) {
    for (;;) {
      const b = c.buf;
      if (b.length < 2) return;
      const op = b[0] & 15; let len = b[1] & 127; let p = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); p = 4; } else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); p = 10; }
      const masker = (b[1] & 128) !== 0;
      if (b.length < p + (masker ? 4 : 0) + len) return;
      const mask = masker ? b.subarray(p, p + 4) : null; if (masker) p += 4;
      const d = Buffer.from(b.subarray(p, p + len));
      if (mask) for (let i = 0; i < d.length; i++) d[i] ^= mask[i & 3];
      c.buf = b.subarray(p + len);
      if (op === 8) { c.socket.end(); return; }
      if (op === 1) bericht(c, d.toString());
    }
  }

  const srv = http.createServer((q, r) => { r.writeHead(200); r.end('relay'); });
  srv.on('upgrade', (q, socket) => {
    const sleutel = crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${sleutel}\r\n\r\n`);
    const c = { socket, topics: new Set(), buf: Buffer.alloc(0) };
    sockets.add(c);
    socket.on('data', (d) => { c.buf = Buffer.concat([c.buf, d]); lees(c); });
    socket.on('close', () => sockets.delete(c));
    socket.on('error', () => sockets.delete(c));
  });
  return new Promise((ok) => srv.listen(poort, () => ok({ stats, sluit: () => { for (const c of sockets) c.socket.destroy(); srv.close(); }, kapVerbindingen: () => { for (const c of sockets) c.socket.destroy(); } })));
}
