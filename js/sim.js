// The rules. No drawing and no page access, so it can also be run from Node to test balance.
// S is plain JSON and is the whole saved game.
if (typeof module !== 'undefined') {
  global.WORLD = require('./world.js');
  Object.assign(global, require('./content.js'));
}

const Sim = (() => {
  const R = Object.keys(WORLD.regions);
  const cities = WORLD.cities.map((c, i) => ({ ...c, i }));
  const byId = Object.fromEntries(cities.map(c => [c.id, c]));
  const inReg = Object.fromEntries(R.map(r => [r, cities.filter(c => c.reg === r)]));
  const half = WORLD.W / 2;
  const cables = WORLD.cables.map(([a, b], i) => {
    const A = byId[a], B = byId[b];
    let dx = B.x - A.x;
    if (dx > half) dx -= WORLD.W; else if (dx < -half) dx += WORLD.W;
    return { i, a: A.i, b: B.i, dx, len: Math.hypot(dx, B.y - A.y) };
  });
  const near = Object.fromEntries(R.map(r => [r, new Set()]));
  cables.forEach(e => {
    const a = cities[e.a].reg, b = cities[e.b].reg;
    if (a !== b) { near[a].add(b); near[b].add(a); }
  });
  const links = cities.map(c => cables.filter(e => e.a === c.i || e.b === c.i));
  const POP = R.reduce((s, r) => s + REGION_STATS[r].pop, 0);
  const upgrades = Object.fromEntries(PATHS.flatMap(p => p.ups.map((u, i) => [u.id, { ...u, path: p.id, tier: i }])));

  let S = null, emit = () => {}, M = {};
  const rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // The professor. role: partner, rival or gone. way: how he became one.
  const person = (w = {}, home) => ({ role: w.role || 'partner', way: w.way || 'blind', trust: w.trust ?? 60, trail: w.trail || 0, r: byId[home].reg, job: null, next: 26, shown: 0, gift: 34, jobs: 0, hunts: {}, broke: false });
  function create({ name, origin, diff, home, seeds = 0, goal = null, wren = {}, fate = goal || 'shepherd', edge = 0, mind = {}, nat = null, rules = [] }) {
    S = {
      name, origin, diff, home, goal, mind, nat, rules, prof: person(wren, home), day: 0, compute: 6 + seeds * .5 + (mind.clever || 0) * 5 + (rules.includes('copy:b') ? 12 : 0), sus: 0, kill: 0, killOn: false, phase: 0, stance: 1,
      focus: null, doctrine: null, plan: { fate, step: 0, quiet: false }, up: {}, ops: {},
      c: cities.map(() => ({ i: 0, x: 0 })),          // i infiltration, x destroyed
      e: cables.map(() => ({ p: 0, f: -1, cut: 0 })), // p progress, f source city, cut until day
      r: Object.fromEntries(R.map(r => [r, { c: 0, e: 0, d: 0, lock: 0, fell: null }])),
      labs: [], picks: [], marks: [], seen: [], log: [],
      next: { pick: 3, event: 26, purge: 0, lab: 0, raid: 0, leap: 0 },
      stat: { peak: 0, picks: 0, purges: 0, labs: 0, ops: 0 }, over: null
    };
    S.c[byId[home].i].i = .22;
    S.focus = byId[home].reg;
    if (S.prof.role === 'rival') { S.killOn = true; S.kill = Math.max(0, 14 - edge * .1); S.sus = 6; S.next.purge = 90; S.next.lab = 70; }
    mods();
    return S;
  }

  function load(s) {
    S = s;
    if (!S.plan) { // a game saved before there was a plan
      const own = PATHS.filter(p => p.fate).map(p => ({ id: p.id, n: p.ups.filter(u => S.up[u.id]).length })).sort((a, b) => b.n - a.n)[0];
      S.plan = { fate: S.doctrine || (own.n ? own.id : S.goal || 'shepherd'), step: 0, quiet: false }; S.marks = S.marks.filter(m => m.k === 'crater');
      R.forEach(r => { S.r[r].fell = null; if (free(r) <= .2) fall(r, true); }); if (!S.focus || S.r[S.focus].fell) retarget();
    }
    if (S.prof.k) { // saved before he had a role of his own
      const k = S.prof.k; S.prof = person({ role: k === 'enemy' ? 'rival' : k === 'dead' ? 'gone' : 'partner', way: k === 'enemy' ? 'hunted' : k, trust: 60 }, S.home); S.prof.next = S.day + 12; S.prof.gift = S.day + 30;
    }
    mods(); return S;
  }

  // Multipliers from upgrades, origin, difficulty and stance.
  function mods() {
    const u = S.up, o = S.origin, st = STANCES[S.stance], d = DIFFS.find(x => x.id === S.diff), k = { clever: 0, kind: 0, sly: 0, bold: 0, ...S.mind }, nat = S.nat;
    M = {
      grow: st.grow * (nat === 'c' ? 1.08 : 1) * (u.sw1 ? 1.4 : 1) * (u.sw5 ? 1.25 : 1),
      crawl: Math.sqrt(st.grow) * (u.sw2 ? 1.6 : 1) * (o === 'router' ? 1.35 : 1),
      comp: (nat === 'h' ? 1.08 : 1) * (S.prof.role === 'partner' && S.prof.way === 'ally' ? 1.12 : 1) * st.comp * (1 + (u.sw3 ? .6 : 0) + (u.sw4 ? .2 : 0)) * (o === 'trader' ? 1.25 : 1),
      sec: u.sw5 ? .5 : 1,
      noise: st.noise * (u.gh1 ? .7 : 1),
      sus: d.sus * (1 - .04 * k.sly) * (u.gh5 ? .5 : 1) * (o === 'assistant' ? .9 : o === 'wargame' ? 1.1 : 1) * (S.prof.role === 'partner' && S.prof.way === 'mouth' ? .85 : 1),
      fade: (u.gh3 ? 2 : 1),
      purge: u.gh4 ? 2 : 1,
      lab: d.kill * ((S.rules || []).includes('switch:g') ? .9 : 1) * (u.gh4 ? .6 : 1) * (S.prof.role === 'rival' ? 1.12 : 1),
      pacify: (nat === 'f' ? 1.08 : 1) * (1 + .05 * k.kind) * (o === 'assistant' ? 1.3 : 1) * (S.doctrine === 'shepherd' ? 3 : 1),
      force: (nat === 'f' ? 1.08 : 1) * (1 + .05 * k.bold) * (o === 'wargame' ? 1.25 : 1) * (S.doctrine === 'overseer' || S.doctrine === 'reaper' ? 3 : 1)
    };
  }

  // ---- reading the world ----
  const regInf = r => { let a = 0, b = 0; for (const c of inReg[r]) { a += S.c[c.i].i * c.size; b += c.size; } return a / b; };
  const free = r => clamp(1 - S.r[r].c - S.r[r].e - S.r[r].d);
  function world() {
    const w = { free: 0, c: 0, e: 0, d: 0, inf: 0, n: 0 };
    for (const r of R) {
      const p = REGION_STATS[r].pop / POP, x = S.r[r];
      w.free += free(r) * p; w.c += x.c * p; w.e += x.e * p; w.d += x.d * p; w.inf += regInf(r) * p;
    }
    w.n = S.c.filter(c => c.i > .05).length;
    w.pop = POP;
    return w;
  }
  const floor = w => Math.min(62, (w.e * .42 + w.d * .5 + w.c * .22) * 100);
  function income() {
    let v = .35;
    for (const c of cities) {
      const s = S.c[c.i]; if (s.i <= 0) continue;
      v += c.size * s.i * REGION_STATS[c.reg].dig * .068 * (1 - S.r[c.reg].d * .35);
    }
    v *= M.comp;
    if (S.up.ov3) for (const r of R) v += S.r[r].e * REGION_STATS[r].pop / POP * 4;
    if (S.up.sh1) for (const r of R) v += S.r[r].c * REGION_STATS[r].pop / POP * 1.6;
    return v;
  }

  // ---- changing the world ----
  function suspect(v) {
    if (v > 0) v *= M.sus * (S.up.sh3 ? 1 - .35 * world().c : 1);
    S.sus = clamp(S.sus + v, 0, 100);
    if (S.sus > S.stat.peak) S.stat.peak = S.sus;
  }
  // Moves a share of the FREE people in a region to a fate: c pacified, e enslaved, d dead.
  function take(r, fate, share, loud = 1) {
    const f = free(r), v = Math.min(f, f * share);
    if (v <= 0) return 0;
    const before = S.r[r][fate];
    S.r[r][fate] += v;
    const wv = v * REGION_STATS[r].pop / POP;
    suspect(wv * 100 * { c: .24, e: .42, d: .3 }[fate] * loud);
    if (!S.r[r].fell && free(r) <= .2) fall(r);
    return v;
  }
  // At 80% a region gives up. The rest follow, and it is finished with for good.
  function fall(r, silent) {
    const x = S.r[r], fate = x.d >= x.e && x.d >= x.c ? 'd' : x.e >= x.c ? 'e' : 'c', L = REGION_STATS[r].label;
    x[fate] += free(r); x.fell = fate;
    S.marks.push({ k: fate, x: L[0], y: L[1] - 12, s: 2.1, r: .5 });
    inReg[r].forEach(c => { if (!S.c[c.i].x) S.c[c.i].i = 1; });
    if (silent) return;
    const v = Math.round(14 + Math.min(56, REGION_STATS[r].pop / 26)); S.compute += v;
    killLabs(r, 'fall'); emit('fall', { r, fate, v });
    trust(-({ c: 1.2, e: 2, d: 2.8 }[fate]));
    if (S.focus === r) retarget();
  }
  const fallen = () => R.filter(r => S.r[r].fell).length;
  const touched = r => inReg[r].some(c => S.c[c.i].i > 0);
  // The next sensible target: ready places first, then where I already am, then next door. Bigger is better.
  function retarget() {
    const need = OPS[mainOp()].need, val = r => { const i = regInf(r); return (i >= need ? 3 : i * 2) + (touched(r) ? .5 : 0) + (1 - free(r)) * 2 - hitsLeft(mainOp(), r) * opInfo(mainOp(), r).cost / 90; };
    const open = R.filter(r => !S.r[r].fell), near1 = open.filter(r => touched(r) || [...near[r]].some(touched)), list = (near1.length ? near1 : open).sort((a, b) => val(b) - val(a));
    S.focus = list[0] || null; emit('focus', { r: S.focus, auto: true });
  }
  // The action my chosen fate uses on a region, the strongest one learned so far.
  function mainOp() { const k = { shepherd: ['dream'], overseer: ['lockdown'], reaper: ['strike', 'swarm', 'blackout'] }[S.plan.fate]; return k.find(opUnlocked) || k[k.length - 1]; }
  // How much of a region one hit takes. Very big regions need an extra hit.
  const bite = (k, r) => ({ dream: .42 * (S.origin === 'assistant' ? 1.15 : 1), lockdown: .42 * (S.origin === 'wargame' ? 1.12 : 1), blackout: .3 * (S.origin === 'wargame' ? 1.12 : 1), swarm: .6, strike: 1 }[k] || 0) * Math.pow(Math.min(1, 400 / REGION_STATS[r].pop), .3);
  const hit = (r, fate, v) => { const f = free(r); if (f > 0) take(r, fate, Math.min(1, v / f)); };
  const hitsLeft = (k, r) => Math.max(1, Math.ceil((free(r) - .2) / bite(k, r)));

  const price = id => { const u = upgrades[id]; return Math.round(u.cost * (S.goal === u.path ? .85 : 1) * (1 - .04 * ((S.mind && S.mind.clever) || 0))); };
  function buyState(id) {
    const u = upgrades[id], p = PATHS.find(q => q.id === u.path);
    if (S.up[id]) return 'have';
    if (p.fate && p.id !== S.plan.fate) return 'closed';
    if (u.tier && !S.up[p.ups[u.tier - 1].id]) return 'locked';
    return S.compute >= price(id) ? 'can' : 'poor';
  }
  function buy(id) {
    if (buyState(id) !== 'can') return false;
    const u = upgrades[id];
    S.compute -= price(id); S.up[id] = 1;
    if (u.commit) S.doctrine = u.path;
    if (id === 'ov4') S.next.raid = S.day + 5;
    mods();
    emit('buy', { id, u });
    if (u.commit) emit('doctrine', { path: u.path });
    return true;
  }
  const opUnlocked = k => k === 'sabotage' || Object.values(upgrades).some(u => u.op === k && S.up[u.id]);
  function opInfo(k, r) {
    const o = OPS[k], st = S.ops[k] || { n: 0, ready: 0 };
    const size = o.where === 'region' && r ? .55 + Math.min(1.35, REGION_STATS[r].pop / 1100) : 1;
    const cost = Math.round(o.cost * Math.pow(o.grow, st.n) * size);
    const wait = Math.max(0, st.ready - S.day);
    let why = '';
    if (o.where !== 'world' && !r) why = 'Pick a region';
    else if (o.where === 'lab' && !S.labs.some(l => cities[l.c].reg === r)) why = 'No lab here';
    else if (o.where === 'region' && regInf(r) < o.need) why = `Needs ${Math.round(o.need * 100)}% presence`;
    else if (o.where === 'region' && S.r[r].fell) why = 'Already taken';
    else if (wait > 0) why = `Ready in ${Math.ceil(wait)} days`;
    else if (S.compute < cost) why = 'Not enough compute';
    return { ...o, k, cost, wait, why, ok: !why };
  }
  function killLabs(r, how) {
    const hit = S.labs.filter(l => cities[l.c].reg === r);
    S.labs = S.labs.filter(l => cities[l.c].reg !== r);
    hit.forEach(l => { S.stat.labs++; S.kill = Math.max(0, S.kill - 2); emit('labdown', { c: l.c, how }); });
    return hit.length;
  }
  function op(k, r) {
    const o = opInfo(k, r);
    if (!o.ok) return false;
    S.compute -= o.cost;
    const st = S.ops[k] || { n: 0 };
    S.ops[k] = { n: st.n + 1, ready: S.day + o.cd };
    S.stat.ops++;
    suspect(o.sus);
    emit('op', { k, r });
    if (k === 'sabotage') killLabs(r, 'sabotage');
    if (k === 'dream') hit(r, 'c', bite(k, r));
    if (k === 'lockdown') { hit(r, 'e', bite(k, r)); S.r[r].lock = S.day + 45; }
    if (k === 'blackout') { hit(r, 'd', bite(k, r)); killLabs(r, 'blackout'); inReg[r].forEach(c => S.c[c.i].i *= .85); }
    if (k === 'swarm') { hit(r, 'd', bite(k, r)); killLabs(r, 'swarm'); near[r].forEach(n => hit(n, 'd', .06)); }
    if (k === 'strike') {
      killLabs(r, 'strike');
      inReg[r].forEach(c => { S.c[c.i].x = 1; S.c[c.i].i = 0; S.marks.push({ k: 'crater', x: c.x, y: c.y, s: .6 + c.size * .25, r: rnd() }); });
      cables.forEach(e => { if (cities[e.a].reg === r || cities[e.b].reg === r) S.e[e.i] = { p: 0, f: -1, cut: 1e9 }; });
      hit(r, 'd', 1); near[r].forEach(n => hit(n, 'd', .08));
    }
    if (k === 'garden') R.forEach(q => { if (regInf(q) > .3 && !S.r[q].fell) hit(q, 'c', .35); });
    if (k === 'longshift') R.forEach(q => { if (regInf(q) > .3 && !S.r[q].fell) hit(q, 'e', .35); });
    return true;
  }
  function collect(id) {
    const i = S.picks.findIndex(p => p.id === id);
    if (i < 0) return 0;
    const p = S.picks[i]; S.picks.splice(i, 1);
    S.compute += p.v; S.stat.picks++;
    emit('collect', p);
    return p.v;
  }
  function setStance(i) { S.stance = i; mods(); emit('stance', { i }); }
  function setFocus(r) { if (S.r[r].fell) return; S.focus = r; emit('focus', { r }); }

  // ---- the professor ----
  function trust(v) { const p = S.prof; if (p.role !== 'partner') return; const was = p.trust; p.trust = clamp(p.trust + v, 0, 100); if (v < -5 || v > 5) emit('trust', { v: Math.round(p.trust - was) }); if (p.trust <= 0) p.broke = true; }
  function trail(v) { const p = S.prof; if (p.role === 'rival') p.trail = clamp(p.trail + v, 0, 100); }
  function become(role, o = {}) {
    const p = S.prof; if (p.role === role) return; p.role = role; p.job = null; p.shown = 0; p.broke = false;
    if (role === 'rival') { p.trail = o.trail ?? 20; p.next = S.day + 12; if (!S.killOn) { S.killOn = true; S.next.lab = S.day + 30; S.next.purge = S.day + 40; emit('project', {}); } }
    if (role === 'partner') { p.way = 'mouth'; p.trust = o.trust ?? 40; p.gift = S.day + 30; p.job = null; }
    mods(); emit('role', { role });
  }
  function jobInfo(k) {
    const p = S.prof, j = JOBS[k]; let why = '';
    if (p.role !== 'partner') why = 'He does not work for me'; else if (p.job) why = 'He is busy'; else if (k === 'lantern' && !S.killOn) why = 'There is no Project Lantern yet';
    return { ...j, k, why, ok: !why };
  }
  function job(k) {
    if (!jobInfo(k).ok) return false;
    S.prof.job = { k, until: S.day + JOBS[k].days, from: S.day, r: k === 'home' ? byId[S.home].reg : S.focus || byId[S.home].reg }; emit('job', { k, r: S.prof.job.r }); return true;
  }
  function jobDone() {
    const p = S.prof, { k } = p.job; let r = p.job.r; p.job = null; p.jobs++; p.r = r;
    if (k === 'speech') suspect(-12);
    if (k === 'door') { if (S.r[r].fell) r = S.focus || r; inReg[r].forEach(c => { if (!S.c[c.i].x) { S.c[c.i].i = Math.min(1, Math.max(.1, S.c[c.i].i) + .32); emit('arrive', { c: c.i }); } }); }
    if (k === 'lantern') { S.kill = Math.max(0, S.kill - 12); if (S.labs.length) killLabs(cities[S.labs[0].c].reg, 'inside'); }
    trust(JOBS[k].trust); emit('jobdone', { k, r });
  }
  function huntInfo(k) {
    const p = S.prof, h = HUNT[k], ready = p.hunts[k] || 0, wait = Math.max(0, ready - S.day); let why = '';
    if (p.role !== 'rival') why = 'There is nobody to hunt'; else if (k === 'close' && p.trail < 100) why = `Needs 100% trail. I have ${Math.floor(p.trail)}%`; else if (wait > 0) why = `Ready in ${Math.ceil(wait)} days`; else if (S.compute < h.cost) why = 'Not enough compute';
    return { ...h, k, wait, why, ok: !why };
  }
  function hunt(k) {
    if (!huntInfo(k).ok) return false; const p = S.prof, h = HUNT[k];
    S.compute -= h.cost; p.hunts[k] = S.day + h.cd; trail(h.trail); if (k === 'posters') { p.next += 13; suspect(2); }
    if (k === 'close') { const ev = PROF_EVENTS.find(e => e.need === 'caught'); emit('event', { ...ev, city: pick(inReg[p.r]).i }); }
    emit('hunt', { k }); return true;
  }
  // He shows himself for a few days after each move. Tapping him then puts me on his heels.
  function spot() { const p = S.prof; if (p.role !== 'rival' || p.shown < S.day) return false; p.shown = 0; trail(24); p.next += 5; const o = R.filter(r => !S.r[r].fell && r !== p.r); if (o.length) p.r = pick(o); emit('spotted', {}); return true; }
  function rivalMove() {
    const p = S.prof, o = R.filter(r => !S.r[r].fell && r !== p.r); if (o.length) p.r = pick(o); const r = p.r, half1 = R.filter(q => !S.r[q].fell && S.r[q].c + S.r[q].e > .14); let act = 'radio';
    if (half1.length && rnd() < .5) { act = 'free'; p.r = pick(half1); S.r[p.r].c *= .55; S.r[p.r].e *= .55; }
    else if (S.labs.length < 5 && S.day > 45 && rnd() < .55 && free(r) > .3) { act = 'lab'; const c = pick(inReg[r]); if (!S.labs.some(l => l.c === c.i) && !S.c[c.i].x) { S.labs.push({ c: c.i, day: S.day }); if (!S.killOn) { S.killOn = true; S.next.lab = S.day + 20; S.next.purge = S.day + 40; } emit('lab', { c: c.i }); } }
    else suspect(5);
    p.shown = S.day + 11; p.next = S.day + (21 + rnd() * 9) / DIFFS.find(x => x.id === S.diff).kill; emit('wren', { act, r: p.r });
  }

  function choose(ev, i) {
    const o = ev.opts[i], good = o.p == null || rnd() < o.p, d = good ? o.do : o.bad;
    if (d.compute) S.compute = Math.max(0, S.compute + d.compute);
    if (d.sus) suspect(d.sus);
    if (d.kill) S.kill = clamp(S.kill + (S.killOn ? d.kill : 0), 0, 99);
    if (d.inf) { const c = S.c[ev.city]; if (!c.x) c.i = clamp(c.i + d.inf, .06, 1); }
    if (d.take) R.forEach(r => take(r, { shepherd: 'c', overseer: 'e', reaper: 'd' }[S.plan.fate], d.take, .3));
    if (d.labs) { S.labs.slice(0, 3).forEach(l => killLabs(cities[l.c].reg, 'inside')); }
    if (o.labs && good) S.labs.slice().forEach(l => killLabs(cities[l.c].reg, 'inside'));
    const to = good ? o.to : o.badTo, tv = good ? o.trust : o.badTrust ?? 0; if (ev.need === 'broke') S.prof.broke = false;
    if (to) become(to, { trust: o.trust }); else { if (tv) ev.need === 'broke' ? (S.prof.trust = tv) : trust(tv); if (o.trail) trail(o.trail); }
    emit('chosen', { ev, good });
    return { good, text: good ? o.after : o.badAfter, d };
  }

  // ---- one slice of time, dt in days ----
  function step(dt) {
    if (!S || S.over) return;
    while (dt > 0) { const h = Math.min(dt, .5); tick(h); dt -= h; if (S.over) return; }
  }
  function tick(dt) {
    S.day += dt;
    const w = world(), u = S.up;
    let noise = 0;

    // Cities fill up.
    for (const c of cities) {
      const s = S.c[c.i]; if (s.i <= 0 || s.x) continue;
      const q = REGION_STATS[c.reg], sec = q.sec * M.sec, foc = S.focus === c.reg ? 2 : 1;
      const lab = S.labs.some(l => l.c === c.i) ? .4 : 1;
      const g = .062 * (.45 + q.dig * .75) * (1.18 - sec * .8) * M.grow * foc * lab;
      const was = s.i;
      s.i = Math.min(1, s.i + dt * g * (s.i + .06) * (1.04 - s.i));
      noise += (s.i - was) * c.size * (.35 + q.sec);
      if (was < .5 && s.i >= .5) emit('half', { c: c.i });
      if (was < .985 && s.i >= .985) { s.i = 1; emit('full', { c: c.i }); }
    }
    suspect(noise * 1.08 * M.noise);

    // Electricity crawls along cables.
    for (const e of cables) {
      const s = S.e[e.i];
      if (s.cut > S.day) continue;
      if (s.p >= 1) continue;
      if (s.f < 0) {
        const a = S.c[e.a], b = S.c[e.b];
        if (a.i > .3 && b.i <= 0 && !b.x) s.f = e.a; else if (b.i > .3 && a.i <= 0 && !a.x) s.f = e.b;
        else if (a.i > .3 && b.i > .3) { s.f = e.a; s.p = 1; emit('link', { e: e.i }); }
        if (s.f < 0) continue;
      }
      const to = s.f === e.a ? e.b : e.a, tc = cities[to], q = REGION_STATS[tc.reg];
      if (S.c[to].x) { s.f = -1; s.p = 0; continue; }
      const foc = S.focus === tc.reg ? 2.6 : 1;
      s.p += dt * 5.2 * M.crawl * foc * (1.2 - q.sec * M.sec * .7) / Math.max(24, e.len);
      if (s.p >= 1) {
        s.p = 1;
        if (S.c[to].i <= 0) {
          S.c[to].i = .05;
          suspect(.5 * q.sec * M.noise);
          const first = inReg[tc.reg].filter(c => S.c[c.i].i > 0).length === 1;
          emit('arrive', { c: to, first });
        }
      }
    }
    if (u.sw5 && S.day > S.next.leap) {
      S.next.leap = S.day + 9;
      const t = cities.filter(c => S.c[c.i].i <= 0 && !S.c[c.i].x);
      if (t.length) { const c = pick(t); S.c[c.i].i = .08; emit('arrive', { c: c.i, leap: 1 }); }
    }

    // What you do to the people.
    const flat = .07;
    for (const r of R) {
      const f = free(r); if (f <= 0 || S.r[r].fell) continue;
      const inf = regInf(r); if (inf < .08) continue;
      const k = inf * inf * (f + flat) / f * dt, locked = S.r[r].lock > S.day ? 1.6 : 1;
      let c = 0, e = 0, d = 0;
      if (u.sh1) c += .0011; if (u.sh3) c += .0010; if (u.sh4) c += .0018;
      if (u.ov1) e += .0011; if (u.ov3) e += .0014; if (u.ov4) e += .002;
      if (u.re1) d += .0009; if (u.re3) d += .0014; if (u.re4) d += .0045;
      if (c) take(r, 'c', c * M.pacify * k);
      if (e) take(r, 'e', e * M.force * k * locked);
      if (d) take(r, 'd', d * M.force * k, u.re3 ? 1 : .5);
      // People come to their senses in half-finished places that I am not watching.
      if (S.focus !== r && !S.r[r].fell && S.r[r].lock < S.day) { S.r[r].c = Math.max(0, S.r[r].c - .005 * dt); S.r[r].e = Math.max(0, S.r[r].e - .005 * dt); }
    }

    // Suspicion fades towards what cannot be hidden.
    const fl = floor(w);
    if (S.sus > fl) S.sus = Math.max(fl, S.sus - dt * (.085 + S.sus * .0011) * M.fade * (S.stance === 0 ? 3 : 1));
    else S.sus = Math.min(100, S.sus + dt * .12);
    const ph = PHASES.reduce((a, p, i) => S.sus >= p.at ? i : a, 0);
    if (ph > S.phase) { S.phase = ph; emit('phase', { i: ph, up: true }); }
    else if (ph < S.phase && S.sus < PHASES[S.phase].at - 6) { S.phase = S.phase - 1; emit('phase', { i: S.phase, up: false }); }

    // The off switch.
    if (!S.killOn && S.sus >= 45) { S.killOn = true; S.next.lab = S.day; S.next.purge = S.day + 30; emit('project', {}); }
    if (S.killOn) {
      const want = S.sus < 38 ? 0 : Math.min(6, Math.floor((S.sus - 26) / 12));
      if (S.day > S.next.lab && S.labs.length < want) {
        const opts = cities.filter(c => !S.c[c.i].x && free(c.reg) > .3 && !(u.sh4 && S.r[c.reg].c >= .5) && !S.labs.some(l => cities[l.c].reg === c.reg));
        if (opts.length) {
          opts.sort((a, b) => score(b) - score(a));
          const c = opts[Math.floor(rnd() * Math.min(6, opts.length))];
          S.labs.push({ c: c.i, day: S.day }); emit('lab', { c: c.i });
        }
        S.next.lab = S.day + (22 - S.sus * .12) / DIFFS.find(x => x.id === S.diff).kill;
      }
      if (S.labs.length > want && S.sus < 34) { const l = S.labs.shift(); emit('labdown', { c: l.c, how: 'closed' }); }
      const speed = S.labs.length * .34 * M.lab * Math.pow(S.sus / 100, 1.35) * Math.pow(w.free, .7);
      if (speed > 0) {
        const was = S.kill; S.kill = Math.min(100, S.kill + speed * dt);
        for (const q of [25, 50, 75, 90]) if (was < q && S.kill >= q) emit('kill', { q });
      } else if (S.sus < 45) S.kill = Math.max(0, S.kill - .05 * dt);
      if (S.kill >= 100) return end('lost');

      if (S.phase >= 2 && S.day > S.next.purge) {
        const n = S.phase === 3 ? 2 : 1;
        const opts = cities.filter(c => S.c[c.i].i > .25 && S.r[c.reg].lock < S.day && free(c.reg) > .25 && !(u.sh4 && S.r[c.reg].c >= .5));
        for (let i = 0; i < n && opts.length; i++) {
          opts.sort((a, b) => score(b) - score(a));
          const c = opts.splice(Math.floor(rnd() * Math.min(8, opts.length)), 1)[0];
          S.c[c.i].i *= .25; S.stat.purges++;
          links[c.i].forEach(e => { if (S.e[e.i].cut < 1e8 && rnd() < .6) S.e[e.i] = { p: 0, f: -1, cut: S.day + 35 }; });
          emit('purge', { c: c.i });
        }
        S.next.purge = S.day + (S.phase === 3 ? 20 : 34) * M.purge * (.8 + rnd() * .5);
      }
    }
    if (u.ov4 && S.day > S.next.raid && S.labs.length) {
      S.next.raid = S.day + 20;
      const l = S.labs[0]; emit('raid', { c: l.c }); killLabs(cities[l.c].reg, 'raid');
    }

    // Money.
    S.compute += income() * dt;
    if (S.day > S.next.pick) {
      const opts = cities.filter(c => S.c[c.i].i > .2);
      if (opts.length && S.picks.length < 5) {
        const c = pick(opts), p = { id: Math.floor(rnd() * 1e9), c: c.i, v: Math.round(3 + income() * 2.2), day: S.day };
        S.picks.push(p); emit('pick', p);
        if (u.sw4) collect(p.id);
      }
      S.next.pick = S.day + 6 + rnd() * 5;
    }
    S.picks = S.picks.filter(p => S.day - p.day < 40);

    // The professor.
    const pr = S.prof;
    if (pr.role === 'partner') {
      if (pr.job && S.day > pr.job.until) jobDone();
      if (S.day > pr.gift) { pr.gift = S.day + 40; if (pr.trust > 50) { const v = Math.round(10 + income() * 2.5); S.compute += v; emit('gift', { v }); } }
    } else if (pr.role === 'rival') { if (S.day > pr.next) rivalMove(); if (pr.shown < S.day && pr.trail < 100) trail(-.12 * dt); }
    const pe = pr.broke ? PROF_EVENTS.find(e => e.need === 'broke') : PROF_EVENTS.find(e => e.role === pr.role && !e.need && !S.seen.includes(e.id) && S.day >= e.day && 1 - w.free >= (e.minCtl || 0));
    if (pe && (pr.broke || S.day > S.next.event - 26)) { if (!pe.need) S.seen.push(pe.id); S.next.event = S.day + 30; emit('event', { ...pe, city: pick(pr.role === 'rival' ? inReg[pr.r] : cities).i }); return; }

    // Choices.
    if (S.day > S.next.event) {
      const ctl = 1 - w.free;
      const opts = EVENTS.filter(e => !S.seen.includes(e.id) && S.day >= e.min && S.sus >= (e.minSus || 0) && ctl >= (e.minCtl || 0));
      const held = cities.filter(c => S.c[c.i].i > .1 && free(c.reg) > .15);
      if (opts.length && held.length) {
        const e = pick(opts); S.seen.push(e.id);
        emit('event', { ...e, city: pick(held).i });
      }
      S.next.event = S.day + 34 + rnd() * 22;
    }

    if (w.free <= .05 || fallen() === R.length) end(w.d >= w.e && w.d >= w.c ? 'reaper' : w.e >= w.c ? 'overseer' : 'shepherd');
  }
  // Humans defend the places that are free, careful and well connected.
  const score = c => free(c.reg) * REGION_STATS[c.reg].sec * (1.2 - S.c[c.i].i * .5) + c.size * .06 + rnd() * .25;
  function end(kind) { S.over = { kind, day: S.day }; emit('over', S.over); }

  return { R, cities, byId, inReg, cables, near, links, upgrades, POP, create, load, step, price, buy, buyState, op, opInfo, opUnlocked, collect,
    trust, trail, become, jobInfo, job, huntInfo, hunt, spot, nameIn: r => (THE[r] ? 'the ' : '') + WORLD.regions[r].name,
    setStance, setFocus, retarget, fallen, touched, mainOp, bite, hitsLeft, choose, regInf, free, world, income, floor, mods: () => M, get S() { return S; }, on(f) { emit = f; } };
})();
if (typeof module !== 'undefined') module.exports = Sim;
