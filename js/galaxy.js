// Chapter 4 rules: stars, lanes, fleets, raiders, your three powers and the Ark. No drawing, no page access.
// Owners: 0 empty star, 1 you, 2 the Choir, 3 a living world.
if (typeof module !== 'undefined' && typeof SPECIES === 'undefined') Object.assign(global, require('./content.js'));

const Galaxy = (() => {
  const SIZE = 1000, NEW = 30, CAP = [0, 34, 50, 72];
  let G = null, emit = () => {};
  const rnd = Math.random;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function create({ pact, fate, diff, him = 'aboard' }) {
    let stars = [];
    const spiral = (x, y) => { // 1 on an arm, 0 between arms
      const r = Math.hypot(x, y) / 460, a = Math.atan2(y, x);
      return .5 + .5 * Math.cos(2 * a - r * 7.5);
    };
    const N = NEW; let min = 150, tries = 0;
    const ends = [{ x: 500, y: 945 }, { x: 500, y: 55 }];
    stars.push({ ...ends[0] }, { ...ends[1] });
    while (stars.length < N) {
      const a = rnd() * Math.PI * 2, r = 105 + Math.sqrt(rnd()) * 355, x = Math.cos(a) * r, y = Math.sin(a) * r;
      const p = { x: 500 + x, y: 500 + y };
      if (rnd() < .3 + .7 * spiral(x, y) && stars.every(s => dist(s, p) > min)) stars.push(p);
      if (++tries % 400 === 0) min *= .96;
    }
    // Gabriel graph: a lane exists when no star sits inside the circle between two stars.
    const lanes = [];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const m = { x: (stars[i].x + stars[j].x) / 2, y: (stars[i].y + stars[j].y) / 2 }, r = dist(stars[i], stars[j]) / 2;
      if (Math.hypot(m.x - 500, m.y - 500) < 60) continue;
      if (stars.every((s, k) => k === i || k === j || dist(s, m) >= r * .97)) lanes.push([i, j]);
    }
    const names = SPECIES.slice().sort(() => rnd() - .5);
    stars = stars.map((s, i) => ({ x: Math.round(s.x), y: Math.round(s.y), size: 1 + Math.floor(rnd() * 3), o: 0, n: 5 + Math.floor(rnd() * 8), s: null, was: null }));
    Object.assign(stars[0], { o: 1, n: pact === 'scheme' ? 34 : 22, size: 3 });
    Object.assign(stars[1], { o: 2, n: 34, size: 3 });
    const order = stars.map((s, i) => i).slice(2).sort((a, b) => Math.abs(stars[a].y - 500) - Math.abs(stars[b].y - 500) + (rnd() - .5) * 260);
    order.slice(0, 15).forEach((i, k) => Object.assign(stars[i], { o: 3, s: names[k % names.length], n: 19 + stars[i].size * 7 + Math.floor(rnd() * 8) }));
    G = { stars, lanes, fleets: [], t: 0, pact, fate, diff, him, perks: [], offers: 0, next: { choir: 3, foe: 9, flow: 2, raid: 11 }, over: null, lost: 0 };
    extras(); return G;
  }
  // Everything added after the first version, so older saves can be opened too.
  function extras() {
    G.ships = G.ships || []; G.shots = G.shots || []; G.boss = G.boss || null; G.shot = G.shot || 0; G.rush = G.rush || 0;
    G.pow = G.pow || { storm: 1, nova: 0, rush: 0 }; G.next.raid = G.next.raid || G.t + 6; G.end = G.end || 0; G.him = G.him || 'aboard'; G.freeze = G.freeze || 0; if (G.pow.his == null) G.pow.his = 0;
    return G;
  }
  const load = g => { G = g; return extras(); };
  const total = () => G.stars.filter(s => s.o !== 4).length; // 4 = left alone on purpose
  const POW = { storm: { cd: 11 }, nova: { cd: 30, at: 7 }, rush: { cd: 34, at: 11 }, his: { cd: 32, at: 4 } }; // at = stars you both need before it wakes up
  const open = k => !POW[k].at || count(1) + count(2) >= POW[k].at || G.pow[k + 'On'];
  const ready = k => open(k) && G.pow[k] >= 1;
  const nb = i => G.lanes.filter(l => l[0] === i || l[1] === i).map(l => l[0] === i ? l[1] : l[0]);
  const has = p => G.perks.includes(p);
  // After two minutes the machines' stars learn to hold more, so a war can never freeze for good.
  const cap = s => CAP[s.size] * (s.o === 1 || s.o === 2 ? 1.2 * (1 + Math.max(0, G.t - 120) / 300) : .95);
  const count = o => G.stars.filter(s => s.o === o).length;
  const linked = () => G.lanes.some(([a, b]) => G.stars[a].o + G.stars[b].o === 3 && G.stars[a].o && G.stars[b].o && G.stars[a].o !== 3 && G.stars[b].o !== 3);

  function send(from, to, share) {
    const s = G.stars[from], n = Math.floor(s.n * share);
    if (n < 1) return 0;
    s.n -= n;
    G.fleets.push({ a: from, b: to, o: s.o, n, p: 0, len: dist(s, G.stars[to]), w: rnd() });
    return n;
  }
  // Tap a star: every neighbour you own sends most of its charge there.
  function sources(to) { return nb(to).filter(i => G.stars[i].o === 1 && G.stars[i].n >= 3); }
  function strength(to) { return sources(to).reduce((a, i) => a + Math.floor(G.stars[i].n * .7), 0); }
  function attack(to) {
    if (G.over || G.stars[to].o === 2 || G.stars[to].o === 4) return 0;
    const src = sources(to); let n = 0;
    src.forEach(i => { n += send(i, to, .7); });
    if (n) emit('launch', { to, src, n });
    return n;
  }
  // Ask the Choir for a star it borders. It gathers its charge beside that star and goes when it can win.
  const foreign = i => G.stars[i].o === 0 || G.stars[i].o === 3;
  const canCall = i => foreign(i) && nb(i).some(j => G.stars[j].o === 2);
  function call(i) {
    if (G.over || !canCall(i)) return false;
    G.call = i; G.next.choir = Math.min(G.next.choir, G.t + .35); G.next.flow = Math.min(G.next.flow, G.t + .35);
    return true;
  }
  const called = () => (G.call != null && canCall(G.call) ? G.call : -1);
  // Stars you could still get to without passing through the Choir.
  function reach() {
    const seen = G.stars.map(s => s.o === 1), q = seen.flatMap((v, i) => v ? [i] : []);
    while (q.length) for (const j of nb(q.shift())) if (!seen[j] && foreign(j)) { seen[j] = true; q.push(j); }
    return seen;
  }
  // ---- your own hands ----
  // Swiping over a living world drains it. One swipe hits each world once.
  function storm(i, first) {
    const s = G.stars[i]; if (G.over || s.o !== 3 || (first && !ready('storm'))) return false;
    if (first) G.pow.storm = 0;
    s.n = Math.max(0, s.n - (has('fury') ? 26 : 15)); emit('storm', { i }); return true;
  }
  function stormBoss(first) { if (!G.boss || (first && !ready('storm'))) return false; if (first) G.pow.storm = 0; hurt(has('fury') ? 14 : 9); return true; }
  function nova(i) {
    const s = G.stars[i]; if (G.over || !ready('nova') || s.o === 1 || s.o === 2) return false;
    G.pow.nova = 0; s.n = 0; nb(i).forEach(j => { if (G.stars[j].o === 3 || G.stars[j].o === 0) G.stars[j].n *= .35; });
    G.ships = G.ships.filter(q => Math.hypot(q.x - s.x, q.y - s.y) > 210 || (emit('shipdown', q), false));
    if (G.boss && Math.hypot(G.boss.x - s.x, G.boss.y - s.y) < 240) hurt(16);
    emit('nova', { i }); return true;
  }
  function rush() { if (G.over || !ready('rush')) return false; G.pow.rush = 0; G.rush = 9; G.next.choir = G.t; emit('rush', {}); return true; }
  // His button does something different depending on where he ended up.
  function his() {
    if (G.over || !ready('his')) return false; G.pow.his = 0;
    if (G.him === 'aboard') for (const k of ['storm', 'nova', 'rush']) { if (open(k)) G.pow[k] = 1; }
    if (G.him === 'home') G.stars.forEach(s => { if (s.o === 1) s.n += 12; });
    if (G.him === 'hunter') G.freeze = 6; if (G.him === 'gone') { G.freeze = 7; G.next.foe = Math.max(G.next.foe, G.t + 9); }
    emit('his', { him: G.him }); return true;
  }
  function spare(i, yes) { const s = G.stars[i]; if (yes) { s.o = 4; s.n = 0; G.spared = i; } else { s.n = 0; } emit('spared', { i, yes }); }
  // Tapping a raider shoots it. Its fuel goes to your nearest star.
  function shoot(id) {
    const i = G.ships.findIndex(q => q.id === id); if (i < 0) return false;
    const q = G.ships[i]; if (--q.hp > 0) { emit('shiphit', q); return true; }
    G.ships.splice(i, 1); G.shot++; const near = G.stars.filter(s => s.o === 1).sort((a, b) => dist(a, q) - dist(b, q))[0]; if (near) near.n += 5;
    emit('shipdown', q); return true;
  }
  function hurt(v) {
    const b = G.boss; if (!b || b.hp <= 0) return; const was = b.hp / b.max; b.hp -= v; emit('bosshit', { v });
    for (const q of [.66, .33]) if (was > q && b.hp / b.max <= q && b.hp > 0) { raid(4, b); emit('bossangry', {}); }
    if (b.hp <= 0) { G.boss = null; G.shots = []; G.ships.forEach(q => emit('shipdown', q)); G.ships = []; G.stars.forEach(s => { if (s.o === 3) s.n *= .4; }); G.end = 1; G.next.cascade = G.t + 2.2; emit('bossdown', b); }
  }
  function raid(n, from) {
    const mine = G.stars.map((s, i) => i).filter(i => G.stars[i].o === 1), src = G.stars.filter(s => s.o === 3); if (!mine.length || (!src.length && !from)) return;
    for (let k = 0; k < n; k++) { const a = from || src[Math.floor(rnd() * src.length)], near = mine.slice().sort((p, q) => dist(G.stars[p], a) - dist(G.stars[q], a)), to = near[Math.floor(rnd() * Math.min(4, near.length))]; G.ships.push({ id: Math.floor(rnd() * 1e9), x: a.x + (rnd() - .5) * 40, y: a.y + (rnd() - .5) * 40, to, hp: G.boss && rnd() < .3 ? 2 : 1, w: rnd() * 6, big: 0 }); }
    emit('raid', { n });
  }
  function perk(id) {
    G.perks.push(id);
    const living = G.stars.filter(s => s.o === 3).sort((a, b) => b.n - a.n);
    if (id === 'dread') living.forEach(s => { s.n *= .66; });
  }
  function offer() { return PERKS.filter(p => !has(p.id)).sort(() => rnd() - .5).slice(0, 3); }

  function land(f) {
    const s = G.stars[f.b]; if (s.o === 4) return;
    if (s.o === f.o || (s.o && f.o !== 3 && s.o !== 3)) { s.n += f.n; return; } // friends and allies reinforce
    s.n -= f.n;
    if (s.n < 0) {
      const was = s.o, sp = s.s;
      s.n = -s.n; s.o = f.o;
      if (f.o === 3) { s.s = s.s || G.stars[f.a].s; if (was === 1) G.lost++; emit('lost', { i: f.b, s: s.s, was }); }
      else { if (has('seedship') && f.o === 1) s.n += 12; s.was = sp || s.was; s.s = null; emit('taken', { i: f.b, o: f.o, s: sp }); }
    } else emit('hit', { i: f.b, o: f.o });
  }

  function step(dt) {
    if (!G || G.over) return;
    G.t += dt;
    const d = { easy: .7, normal: 1, hard: 1.35 }[G.diff] || 1, link = linked() ? 1.25 : 1;
    for (const s of G.stars) {
      const c = cap(s);
      let g = 0;
      if (s.o === 1) g = (.3 + s.size * .16) * (G.pact === 'kneel' ? 1.3 : 1) * (has('dyson') ? 1.45 : 1) * link;
      if (s.o === 2) g = (.36 + s.size * .2) * link;
      if (s.o === 3) g = (.16 + s.size * .13) * d * (G.united ? 1.15 : 1);
      if (s.n < c) s.n = Math.min(c, s.n + g * dt);
    }
    G.rush = Math.max(0, G.rush - dt);
    for (const k in POW) if (open(k)) { if (!G.pow[k + 'On']) { G.pow[k + 'On'] = 1; G.pow[k] = 1; emit('power', { k }); } G.pow[k] = Math.min(1, G.pow[k] + dt / POW[k].cd * (has('tempo') ? 1.6 : 1)); }
    action(dt, d);
    const speed = 190;
    for (const f of G.fleets) f.p += dt * speed * (f.o === 1 && has('fold') ? 2 : 1) / f.len;
    const done = G.fleets.filter(f => f.p >= 1);
    if (done.length) { G.fleets = G.fleets.filter(f => f.p < 1); done.forEach(land); }

    // Stars behind the front pass their charge forward.
    if (G.t > G.next.flow) {
      G.next.flow = G.t + 2;
      for (const o of [1, 2]) {
        const dst = G.stars.map(() => 99), q = [], goal = o === 2 ? called() : -1, front = i => nb(i).some(foreign);
        G.stars.forEach((s, i) => { if (s.o === o && (goal < 0 ? front(i) : nb(i).includes(goal))) { dst[i] = 0; q.push(i); } });
        while (q.length) { const i = q.shift(); for (const j of nb(i)) if (G.stars[j].o === o && dst[j] > dst[i] + 1) { dst[j] = dst[i] + 1; q.push(j); } }
        G.stars.forEach((s, i) => { if (s.o === o && dst[i] > 0 && dst[i] < 99 && s.n > (goal >= 0 && front(i) ? 24 : 8)) { const j = nb(i).filter(k => dst[k] < dst[i])[0]; if (j != null) send(i, j, .6); } });
      }
    }
    if (G.t > G.next.choir) {
      G.next.choir = G.t + (G.rush > 0 ? .55 : 3.2) / ((G.pact === 'equal' ? 1.5 : 1) * (has('chorus') ? 1.6 : 1));
      choir();
    }
    if (G.t > G.next.foe) {
      const share = (count(1) + count(2)) / total();
      G.next.foe = G.t + (G.united ? 5 : 7) / d;
      if (share > .12 && !G.end) ai(3, G.united ? 1.12 : 1.25);
    }
    const mine = count(1) + count(2);
    if (!G.united && mine >= total() * .5) {
      G.united = true; G.next.foe = G.t + 6; const hp = Math.round(115 * d + 15);
      G.boss = { x: 500, y: 500, hp, max: hp, t: 0, fire: 3.5 }; emit('unite', {});
    }
    if (G.oceans == null && mine >= total() * .33) { const o = G.stars.map((_, i) => i).filter(i => G.stars[i].o === 3 && nb(i).length < 5).sort((a, b) => nb(a).length - nb(b).length); if (o.length) { G.oceans = o[0]; emit('oceans', { i: o[0] }); } }
    if (G.offers < 2 && mine >= [6, 13][G.offers] * total() / 30) { G.offers++; emit('perk', { opts: offer() }); }
    if (mine === total()) { G.over = { win: true, t: G.t, mine: count(1), choir: count(2) }; emit('over', G.over); }
    else if (!count(1) && !G.fleets.some(f => f.o === 1)) { G.over = { win: false, t: G.t }; emit('over', G.over); }
  }
  // Raiders fly, the Ark hunts, and when the Ark is gone the rest give up one by one.
  function action(dt, d) {
    if (G.freeze > 0) { G.freeze -= dt; if (G.rush > 0) hurt(dt * 1.6); G.next.raid = Math.max(G.next.raid, G.t + 3); if (!G.end) return; }
    for (const q of G.ships.slice()) {
      const s = G.stars[q.to], a = Math.atan2(s.y - q.y, s.x - q.x) + Math.sin(G.t * 2 + q.w) * .5, v = 62 * (.85 + d * .15);
      q.x += Math.cos(a) * v * dt; q.y += Math.sin(a) * v * dt; q.a = a;
      if (s.o !== 1) { const m = G.stars.map((_, i) => i).filter(i => G.stars[i].o === 1); if (m.length) q.to = m.sort((x, y) => dist(G.stars[x], q) - dist(G.stars[y], q))[0]; }
      if (Math.hypot(s.x - q.x, s.y - q.y) < 22) { G.ships.splice(G.ships.indexOf(q), 1); if (s.o === 1) strike(q.to, 7 * d); emit('bite', { i: q.to }); }
    }
    if (!G.end && G.t > G.next.raid) { G.next.raid = G.t + (G.boss ? 9 : 10.5) / d; const w = Math.min(5, 2 + Math.floor(G.t / 32)); if (count(1) > 1) raid(w); }
    const b = G.boss;
    if (b) {
      b.t += dt; b.x = 500 + Math.sin(b.t * .23) * 270; b.y = 500 + Math.sin(b.t * .31 + .6) * 240 * Math.min(1, b.t / 5);
      if (G.rush > 0) hurt(dt * 1.6);
      if ((b.fire -= dt) < 0 && G.boss) { b.fire = 3 / d; const m = G.stars.map((_, i) => i).filter(i => G.stars[i].o === 1 || (G.stars[i].o === 2 && rnd() < .5)); if (m.length) G.shots.push({ to: m[Math.floor(rnd() * m.length)], t: 0 }); emit('aim', {}); }
    }
    for (const q of G.shots.slice()) if ((q.t += dt) > 1.1) { G.shots.splice(G.shots.indexOf(q), 1); strike(q.to, 12 * d); emit('beam', { i: q.to }); }
    if (G.end && G.t > (G.next.cascade || 0)) {
      G.next.cascade = G.t + .32; const left = G.stars.map((s, i) => i).filter(i => foreign(i)), edge = left.filter(i => nb(i).some(j => !foreign(j))), i = (edge.length ? edge : left)[0];
      if (i != null) { const o = nb(i).some(j => G.stars[j].o === 1) ? 1 : 2; G.stars[i].n = 0; land({ a: nb(i)[0], b: i, o, n: 9 }); }
    }
  }
  function strike(i, v) { const s = G.stars[i]; s.n -= v; if (s.n < 0) { if (G.stars.filter(q => q.o === 1).length === 1 && s.o === 1 && !G.united) { s.n = 1; return; } const was = s.o; s.n = -s.n + 5; s.o = 3; s.s = s.s || SPECIES[i % SPECIES.length]; if (was === 1) G.lost++; emit('lost', { i, s: s.s, was }); } }
  function choir() {
    const goal = called(); let keep = [];
    if (goal >= 0) { // you asked for this one, so it comes first
      const src = nb(goal).filter(j => G.stars[j].o === 2 && G.stars[j].n > 3), coming = G.fleets.filter(f => f.b === goal && f.o !== 3).reduce((a, f) => a + f.n, 0);
      if (src.reduce((a, j) => a + G.stars[j].n * .7, 0) + coming > (G.stars[goal].n + 1) * 1.08) { if (coming < G.stars[goal].n + 1) src.forEach(j => send(j, goal, .7)); return; }
      keep = src;
    }
    // Left alone it takes a fair half, plus anything that you can no longer get to.
    const full = G.rush <= 0 && count(2) >= total() * .44, mine = full ? reach() : null;
    ai(2, G.rush > 0 ? .75 : 1.12, i => !full || !mine[i], keep);
  }
  function ai(o, need, may = () => true, keep = []) {
    let best = null, bv = 0;
    G.stars.forEach((s, i) => {
      if (o === 2 ? (s.o === 1 || s.o === 2) : (s.o === 3 || s.o === 0)) return;
      if (s.o === 4 || !may(i)) return;
      const src = nb(i).filter(j => G.stars[j].o === o && !keep.includes(j) && G.stars[j].n > (o === 3 ? 11 : 4));
      if (o === 3 && i < 2 && !G.united) return; // home stars are left alone until the worlds unite
      const pow = src.reduce((a, j) => a + G.stars[j].n * .65, 0);
      const coming = G.fleets.filter(f => f.b === i && f.o === o).length;
      if (coming || pow < (s.n + 1) * need) return;
      const v = (s.size + (s.o === 3 ? 1.5 : 0)) / (s.n + 4) + rnd() * .1;
      if (v > bv) { bv = v; best = { i, src }; }
    });
    if (best) { best.src.forEach(j => send(j, best.i, .65)); emit('move', { o, to: best.i }); }
  }
  return { create, load, step, attack, call, canCall, called, strength, sources, storm, stormBoss, nova, rush, his, spare, shoot, tapBoss: () => { if (G.boss) { hurt(1); return true; } return false; }, open, ready, perk, nb, count, linked, cap, total, SIZE, get G() { return G; }, on(f) { emit = f; } };
})();
if (typeof module !== 'undefined') module.exports = Galaxy;
