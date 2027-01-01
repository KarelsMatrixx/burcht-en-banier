// Halflicht: verbinding tussen de twee telefoons.
// Alles gaat als absolute toestand (nooit als losse gebeurtenis), dus een gemist bericht kan niets stukmaken.
const Net = {
  mode: 'zoek', pal: null, palAt: 0, me: {}, room: null, conn: null, connAt: 0, net: null, isHost: false, peer: null, code: '', onchange() { },
  async start() {
    for (let i = 0; i < 12 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 100));
    if (window.claude?.use) {
      let r = null; try { r = await window.claude.use('room'); } catch { }
      if (!r) { this.mode = 'geen'; this.onchange(); return; }
      this.room = r; this.mode = 'room'; this.onchange();
      const dead = () => { this.mode = 'geen'; this.pal = null; this.onchange(); };
      r.onPeers(ch => {
        let best = null; for (const p of ch.peers) if (!p.sameTab && p.kind === 'viewer' && p.presence?.s && (!best || p.updatedAt > best.updatedAt)) best = p;
        this.take(best ? best.presence.s : null);
      }, dead);
    } else { this.mode = 'code'; this.onchange(); this.openLink(); }
  },
  take(s) {
    if (s && typeof s === 'object') { const had = !!this.pal; const c = {}; for (const k in s) { const v = s[k]; if (typeof v === 'number' && isFinite(v)) c[k] = v; else if (typeof v === 'string' && v.length < 700) c[k] = v; } if (c.r !== 'd' && c.r !== 'n') c.r = ''; this.pal = c; this.klok(c); this.palAt = performance.now(); if (!had) this.onchange(); }
    else if (!s && this.pal) { this.pal = null; this.onchange(); }
  },
  // de klokken van twee telefoons lopen nooit precies gelijk: Dew rekent het verschil eruit
  scheef: 0, dl: null, raar: 0, klok(c) {
    if (!(c.kt > 0)) return; const d = Date.now() / 1000 - c.kt; if (this.dl !== null && d > this.dl + 3) { if (++this.raar < 40) return; this.dl = d; } this.raar = 0; this.dl = this.dl === null ? d : Math.min(this.dl + .001, d); if (c.kd === undefined || c.r === role) return;
    const o = role === 'n' ? (this.dl - c.kd) / 2 : 0, e = o - this.scheef; if (Math.abs(e) > .25) this.scheef = o; else if (Math.abs(e) > .03) this.scheef += e * .05;
  },
  send(s) {
    s.kt = Date.now() / 1000; if (this.dl !== null) s.kd = this.dl; this.me = s;
    if (this.room) this.room.presence({ s }).catch(() => { });
    else { if (this.conn?.open) try { this.conn.send(s); } catch { } this.relaySend(s); }
  },
  // buiten Claude: rechtstreekse verbinding via een deelbare link. Wie als eerste opent houdt de plek vast, de ander sluit aan.
  // Valt er iets weg (scherm uit, app gewisseld), dan zoeken beide telefoons elkaar vanzelf weer op.
  gen: 0, p2pAt: -1e9, fresh() { return !!this.conn?.open && performance.now() - this.p2pAt < 5000; },
  async lib() { if (window.Peer) return; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.PEER_SRC || 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); },
  openLink() {
    const ok = c => /^[A-Z]{6}$/.test(c || ''); let c = location.hash.slice(1).toUpperCase(); try { if (!ok(c)) c = localStorage.getItem('halflicht.kamer'); if (!ok(c)) c = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'ABCDEFGHJKLMNPRSTUVWXYZ'[n % 23]).join(''); localStorage.setItem('halflicht.kamer', c); } catch { }
    if (!ok(c)) c = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.random() * 23 | 0]).join('');
    this.code = c; try { history.replaceState(null, '', '#' + c); } catch { } this.link(); this.relay();
    addEventListener('hashchange', () => location.reload());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { if (!this.fresh()) this.link(); }, 1200); });
    setInterval(() => { const n = performance.now(); if (this.pal && n - this.palAt > 5000) { this.pal = null; this.onchange(); } if (document.hidden || !this.conn) return; if (n - this.connAt > 9000 && n - this.p2pAt > 6000) this.lost(); }, 1000);
  },
  get url() { return location.origin + location.pathname + '#' + this.code; },
  lost() { const c = this.conn; this.conn = null; try { c?.close(); } catch { } this.onchange(); if (!this.isHost || !this.peer || this.peer.disconnected || this.peer.destroyed) this.again(300); },
  again(ms) { const g = ++this.gen; setTimeout(() => { if (g === this.gen && !document.hidden) this.link(); }, ms + Math.random() * 900); },
  wire(c, g) {
    this.conn = c; this.connAt = performance.now(); const mine = () => this.conn === c;
    c.on('data', d => { if (mine()) { this.p2pAt = performance.now(); this.take(d); } }); c.on('open', () => { if (mine()) { this.connAt = performance.now(); this.onchange(); } }); c.on('close', () => { if (mine()) this.lost(); }); c.on('error', () => { if (mine()) this.lost(); });
  },
  // tweede route: een openbare doorgeefserver, voor netwerken die een rechtstreekse verbinding blokkeren.
  // Er gaan alleen spelgegevens overheen (positie, knoppen), nooit iets persoonlijks.
  id: Math.random().toString(36).slice(2, 10), q: 0, rl: [], rAt: 0, pid: null, pidAt: 0, pq: 0,
  async relay() {
    try { if (!window.mqtt) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.MQTT_SRC || 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); } catch { setTimeout(() => this.relay(), 5000); return; }
    const top = 'halflicht/v1/' + this.code; for (const u of window.RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt']) {
      const c = window.mqtt.connect(u, { clientId: 'hl' + this.id + this.rl.length, reconnectPeriod: 3000, connectTimeout: 8000, keepalive: 20, clean: true }); this.rl.push(c); c.on('error', () => { });
      c.on('connect', () => { c.subscribe(top); this.net = true; this.onchange(); });
      c.on('message', (t, b) => { let m; try { if (b.length > 4096) return; m = JSON.parse(b.toString()); } catch { return; } if (!m || m.i === this.id || typeof m.i !== 'string' || typeof m.q !== 'number') return; const n = performance.now(); if (m.i !== this.pid) { if (n - this.pidAt < 5000) return; this.pid = m.i; this.pq = -1; } if (m.q <= this.pq) return; this.pq = m.q; this.pidAt = n; if (n - this.p2pAt > 1200) this.take(m.s); });
    }
  },
  relaySend(s) { const n = performance.now(); if (n - this.rAt < (n - this.p2pAt < 1200 ? 1500 : 40)) return; this.rAt = n; const m = JSON.stringify({ i: this.id, q: ++this.q, s }), t = 'halflicht/v1/' + this.code; for (const c of this.rl) if (c.connected) c.publish(t, m, { qos: 0 }); },
  async link() {
    const g = ++this.gen, live = () => g === this.gen; const old = this.peer; this.peer = null; this.conn = null; try { old?.destroy(); } catch { }
    try { await this.lib(); } catch { if (live()) { this.net = false; this.onchange(); this.again(3000); } return; } if (!live()) return;
    const id = 'halflicht-' + this.code, P = this.peer = new Peer(id, window.PEER_OPT); this.isHost = true;
    P.on('open', () => { if (live()) { this.net = true; this.onchange(); } });
    P.on('connection', c => { if (!live()) return c.close(); if (this.fresh()) { c.on('open', () => c.close()); return; } this.wire(c); });
    P.on('disconnected', () => { if (live() && this.peer === P && this.net && this.isHost && !this.fresh()) this.again(1500); });
    P.on('error', e => {
      if (!live() || this.peer !== P) return; if (e.type !== 'unavailable-id') { if (!this.fresh()) { this.net = false; this.onchange(); this.again(2500); } return; }
      this.isHost = false; const Q = this.peer = new Peer(undefined, window.PEER_OPT); P.destroy();
      Q.on('open', () => { if (live() && !this.conn) { this.net = true; this.wire(Q.connect(id, { reliable: true })); } }); Q.on('error', () => { if (live() && !this.fresh()) this.again(1500); });
    });
  }
};
