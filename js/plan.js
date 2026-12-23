// The plan: one goal at a time during the takeover. Reads the world, never draws.
if (typeof module !== 'undefined' && typeof Sim === 'undefined') global.Sim = require('./sim.js');

const Plan = (() => {
  const S = () => Sim.S, name = r => Sim.nameIn(r), Name = r => name(r)[0].toUpperCase() + name(r).slice(1), low = s => s[0].toLowerCase() + s.slice(1), pct = v => Math.round(v * 100) + '%';
  const path = () => PATHS.find(p => p.id === S().plan.fate), fateUp = i => path().ups[i].id;
  // A sound order to buy things in. The plan points at the first one you do not have.
  const order = () => { const f = path().ups.map(u => u.id); return ['sw1', 'gh1', f[0], f[1], 'sw2', 'sw3', 'gh2', f[2], 'gh3', f[3], f[4], 'gh4', 'sw4', 'gh5', 'sw5']; };
  const next = () => order().find(u => !S().up[u]) || null;
  const tree = id => ({ t: 'tree', id }), upName = id => Sim.upgrades[id].name;
  const saving = id => { const p = Sim.price(id), c = Math.floor(S().compute); return c >= p ? 'I can afford it now.' : `Costs ${p}. I have ${c}.`; };
  const buyGoal = (id, reward) => ({ title: () => `Learn ${low(upName(id()))}`, sub: () => saving(id()), prog: () => [S().up[id()] ? 1 : S().compute / Sim.price(id()), 1], done: () => !!S().up[id()], go: () => tree(id()), reward });

  // What has to happen in the region I am after.
  function targetLine() {
    const r = S().focus; if (!r) return '';
    const k = Sim.mainOp(), inf = Sim.regInf(r), need = OPS[k].need;
    if (!Sim.touched(r)) return `${Name(r)}: I am crawling there now.`;
    if (inf < need) return `${Name(r)}: I am in ${pct(inf)} of it. At ${pct(need)} I can strike.`;
    const o = Sim.opInfo(k, r), n = Sim.hitsLeft(k, r);
    if (!o.ok && S().compute < o.cost) return `${Name(r)} is ready. The next hit costs ${o.cost}.`;
    return `${Name(r)} is ready. Tap its mark: ${n === 1 ? 'one hit' : n + ' hits'} to go.`;
  }
  const region = () => ({ t: 'region', r: S().focus });
  const take = (n, title, reward) => ({ title: () => title, sub: targetLine, prog: () => [Sim.fallen(), n], count: true, done: () => Sim.fallen() >= n, go: region, reward });

  const STEPS = [
    { title: () => `Fill ${name(Sim.byId[S().home].reg)}`, sub: () => 'I spread by myself. Tap blue sparks for extra compute.', prog: () => [Sim.regInf(Sim.byId[S().home].reg), .5], done: () => Sim.regInf(Sim.byId[S().home].reg) >= .5 || Sim.fallen() > 0, go: () => ({ t: 'region', r: Sim.byId[S().home].reg, look: true }), reward: 10 },
    buyGoal(() => 'sw1', 8),
    { title: () => 'Reach 3 regions', sub: () => 'Tap a region next door and make it my target.', prog: () => [Sim.R.filter(Sim.touched).length, 3], count: true, done: () => Sim.R.filter(Sim.touched).length >= 3, go: region, reward: 14 },
    buyGoal(() => fateUp(0), 8), buyGoal(() => fateUp(1), 14),
    { title: () => `Take ${name(S().focus || S().home)}`, sub: targetLine, prog: () => [S().focus ? 1 - Sim.free(S().focus) : 1, .8], done: () => Sim.fallen() >= 1, go: region, reward: 20 },
    { title: () => S().prof.role === 'rival' ? 'Pick up his trail' : S().prof.role === 'gone' ? 'Call his number' : 'Give the professor a job', sub: () => S().prof.role === 'rival' ? 'Wren is out there. Open his page and start looking.' : 'Open his page. He can do things I cannot, like walk.', prog: () => S().prof.role === 'rival' ? [S().prof.trail, 35] : [S().prof.job ? .5 : 0, 1], done: () => S().prof.role === 'gone' || S().prof.jobs > 0 || (S().prof.role === 'rival' && S().prof.trail >= 35), go: () => ({ t: 'prof' }), reward: 15 },
    buyGoal(() => 'sw2', 12), buyGoal(() => 'sw3', 20), take(3, 'Take 3 regions', 25), buyGoal(() => 'gh2', 15), buyGoal(() => fateUp(2), 25), take(7, 'Take 7 regions', 40),
    buyGoal(() => 'gh3', 20), buyGoal(() => fateUp(3), 30), take(12, 'Take 12 regions', 60), buyGoal(() => fateUp(4), 40), take(21, 'Take the rest of the world', 0)
  ];
  // Things that cannot wait.
  function alarm() {
    const s = S(), l = s.labs[0], w = s.prof;
    if (w.role === 'rival' && w.trail >= 100) return { title: 'I know where he is', sub: 'Close the door on the professor.', prog: [1, 1], go: { t: 'prof' }, alarm: true };
    if (w.role === 'rival' && w.shown > s.day) return { title: 'There he is!', sub: `Wren is in ${name(w.r)}. Tap him before he slips away.`, prog: [w.shown - s.day, 11], go: { t: 'spot', r: w.r }, alarm: true };
    if (w.role === 'partner' && w.trust < 22 && !w.job) return { title: 'He is about to walk out', sub: 'The professor needs a few days at home.', prog: [w.trust, 100], go: { t: 'prof' }, alarm: true };
    if (l) { const r = Sim.cities[l.c].reg, o = Sim.opInfo('sabotage', r); return { title: `Break the lab in ${name(r)}`, sub: o.ok ? 'It is building my off switch. Tap the flask.' : o.wait > 0 ? `My saboteurs need ${Math.ceil(o.wait)} more days.` : `Costs ${o.cost}. I have ${Math.floor(s.compute)}.`, prog: [s.kill, 100], go: { t: 'lab', r, c: l.c }, alarm: true }; }
    if (s.sus > 70 && s.stance !== 0 && Sim.fallen() < 14) s.plan.quiet = true;
    if (s.sus < 52 || s.stance === 0 || Sim.fallen() >= 14) s.plan.quiet = false;
    if (s.sus > 42 && Sim.opUnlocked('frame') && Sim.opInfo('frame').ok) return { title: 'Blame somebody else', sub: 'Suspicion is climbing. Frame someone and drop it by 14.', prog: [s.sus, 100], go: { t: 'frame' }, alarm: true };
    if (s.stance === 0 && s.sus < 40 && s.day > 40) return { title: 'Safe to Hum again', sub: 'Suspicion is low. I grow twice as fast when I Hum.', prog: [s.sus, 100], go: { t: 'hum' } };
    if (s.plan.quiet) return { title: 'Go quiet for a while', sub: 'They are hunting me. Whisper, and suspicion drops fast.', prog: [s.sus, 100], go: { t: 'quiet' }, alarm: true };
    return null;
  }
  function now() {
    const a = alarm(); if (a) return a;
    const q = STEPS[Math.min(S().plan.step, STEPS.length - 1)];
    return { n: S().plan.step + 1, of: STEPS.length, title: q.title(), sub: q.sub(), prog: q.prog(), count: q.count, go: q.go() };
  }
  // Moves on when a goal is met. Returns the reward for the caller to show.
  function check() {
    const p = S().plan; let got = null;
    while (p.step < STEPS.length - 1 && STEPS[p.step].done()) { const q = STEPS[p.step]; got = { title: q.title(), reward: (got ? got.reward : 0) + q.reward }; S().compute += q.reward; p.step++; }
    return got;
  }
  return { now, check, next, order, targetLine, STEPS };
})();
if (typeof module !== 'undefined') module.exports = Plan;
