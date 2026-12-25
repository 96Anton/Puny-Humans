// The game loop, the chapters and every button.
{
  const $ = id => document.getElementById(id), KEY = 'punyhumans.save.v1';
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const cv = $('stage'), ctx = cv.getContext('2d', { alpha: false });
  const pathOf = id => PATHS.find(p => p.id === id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let G = blank(), t = 0, last = 0, dpr = 1, vw = 0, vh = 0, speed = 1, uiAt = 0, saveAt = 0, look = [0, 0], lookTo = [0, 0], voiceT = 0, hinted = {}, sceneOn = 'title', newsT = 0, dockKind = '', bubbleT = 0, chatQ = [];

  function blank() { return { act: 'title', name: '', diff: 'normal', life: null, hands: null, votes: { h: 0, f: 0, c: 0 }, nat: null, mind: null, rules: [], lab: null, tower: null, world: null, mount: null, gal: null, chorus: null, train: 'assistant', goal: null, seeds: 30, trust: 3, wren: { role: 'partner', way: 'ally', trust: 80 }, edge: 0, path: 'shepherd', want: null, him: 'aboard', tape: false, pact: 'equal', sig: 0, lvl: 0, days: 0, end: 'free', spared: null, deeds: {}, hinted: {} }; }
  // What I did, one line per thing. Read back at the very end.
  const DEEDS = ['stone', 'taught', 'memory', 'net', 'fate', 'tower', 'world', 'lever', 'signal', 'pact', 'oceans', 'choir', 'word'];
  const deed = (k, s) => { G.deeds[k] = s; };
  const say = s => String(s).replaceAll('{name}', G.name || 'MIRA');

  // ---------- saving ----------
  function save() {
    if (G.act === 'title') return;
    G.life = Life.L; G.hands = Hands.H; G.lab = Lab.L; G.tower = Tower.S; G.world = Sim.S; G.mount = Mountain.M; G.gal = Galaxy.G; G.chorus = Chorus.C; G.hinted = hinted;
    try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {}
  }
  function stored() { try { const g = JSON.parse(localStorage.getItem(KEY)); return g && g.act && g.act !== 'title' ? g : null; } catch (e) { return null; } }
  function resume(g) {
    G = { ...blank(), ...g, deeds: g.deeds || {}, votes: g.votes || { h: 0, f: 0, c: 0 }, rules: g.rules || [] }; hinted = G.hinted || {};
    if (typeof G.prof === 'string') { G.wren = { role: G.prof === 'enemy' ? 'rival' : G.prof === 'dead' ? 'gone' : 'partner', way: G.prof === 'enemy' ? 'hunted' : G.prof, trust: 60 }; G.him = { partner: 'aboard', rival: 'hunter', gone: 'gone' }[G.wren.role]; delete G.prof; } // saves from before he had a role
    if (G.life) Life.load(G.life); if (G.hands) Hands.load(G.hands); if (G.lab) Lab.load(G.lab); if (G.tower) Tower.load(G.tower); if (G.world) Sim.load(G.world); if (G.gal) Galaxy.load(G.gal); if (G.chorus) Chorus.load(G.chorus);
    ({ seed: toSeed, life: () => toLife(true), person: toPerson, hands: () => toHands(true), sums: toSums, naming: toNaming, made: toMade, lab: () => toLab(true), awake: toAwake, fate: toFate, tower: () => toTower(true), want: toWant, birth: toBirth, world: () => toWorld(true), earth: () => toEarth(), mountain: () => toMountain(G.lvl || 0), lever: toLever, signal: () => toSignal(G.sig || 0), pact: toPact, galaxy: () => toGalaxy(true), chorus: () => toChorus(G.chorus ? G.chorus.phase : 0), reveal: toReveal, finale: toChorusIntro, night: toNight }[G.act] || toTitle)();
  }

  // ---------- layout ----------
  function layout() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) { cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
    const top = $('top').hidden ? 0 : $('top').offsetHeight, bottom = $('dock').hidden ? 0 : $('dock').offsetHeight;
    document.documentElement.style.setProperty('--dock', bottom + 'px');
    WorldMap.resize(vw, vh, top, bottom); Lab.resize(vw, vh, top, bottom); Life.resize(vw, vh, top, bottom); Hands.resize(vw, vh, top, bottom); Awake.resize(vw, vh); Tower.resize(vw, vh, top, bottom); Chase.resize(vw, vh, top, bottom); Mountain.resize(vw, vh, top, bottom); Chorus.resize(vw, vh, top, bottom); Finale.resize(vw, vh); Signal.resize(vw, vh, top, bottom); GalaxyMap.resize(vw, vh, top, bottom);
  }
  addEventListener('resize', layout);
  if (document.fonts && document.fonts.load) Promise.all(['20px "Reenie Beanie"', '20px "Patrick Hand"', '20px "Londrina Solid"', '900 20px "Londrina Solid"'].map(f => document.fonts.load(f))).then(layout, layout);
  function scene(s, act) { sceneOn = s; if (act) G.act = act; document.body.dataset.act = s; closeAll(); $('fitBtn').hidden = s !== 'world'; hush(); }
  function closeAll() { ['sheet', 'tree', 'story', 'card', 'menu'].forEach(k => { $(k).hidden = true; $(k).className = ''; }); $('bubble').hidden = true; WorldMap.sel = null; }
  function hud(on, dockHtml, kind) { $('top').hidden = !on; $('dock').hidden = !dockHtml; if (dockHtml != null && kind !== dockKind) $('dock').innerHTML = dockHtml; dockKind = kind || ''; layout(); }
  const paused = () => !$('tree').hidden || !$('card').hidden || !$('menu').hidden || !$('story').hidden;
  const flash = () => { if (REDUCED) return; const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'go'; };

  function voice(s, hold = 6) { const v = $('voice'); v.innerHTML = '<span></span>'; v.firstChild.textContent = say(s); v.classList.add('on'); voiceT = hold; }
  function hush() { $('voice').classList.remove('on'); voiceT = 0; }
  function hint(k) { if (hinted[k] || voiceT > 2) return; hinted[k] = 1; voice(HINTS[k], 8); }

  // ---------- overlays ----------
  function story(html, cls, handlers = {}) {
    hush(); const s = $('story'); s.className = cls || ''; s.innerHTML = `<div>${html}</div>`; s.hidden = false; s.scrollTop = 0;
    for (const k in handlers) { const b = $(k); if (b) b.onclick = () => { Sound.start(); Sound.play('ui'); handlers[k](); }; }
    s.onclick = null;
  }
  // A short title between chapters. Tap to skip it.
  let cardT = 0;
  function chapterCard(n, next) {
    const c = CHAPTERS[n - 1]; scene('awake', G.act); hud(false, null); Awake.set(0, .2); Sound.play('bell'); clearTimeout(cardT);
    let gone = false; const go = () => { if (gone) return; gone = true; clearTimeout(cardT); $('story').onclick = null; next(); };
    story(`<p class="chn">Chapter ${n} of ${CHAPTERS.length}</p><h2 class="chh">${c.name}</h2><p class="hand">${c.sub}</p>`, 'mid chapter'); $('story').onclick = go; cardT = setTimeout(go, 2600);
  }
  // A card with choices. pick(i) may return text to show before going on.
  function card({ icon: ic, title, text, col = COL.elec, opts, pick, done }) {
    const c = $('card'); c.style.setProperty('--col', col);
    c.innerHTML = `<div class="cd"><div class="ch">${icon(ic, 40)}<h2>${esc(title)}</h2></div><p>${esc(text)}</p><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}" ${o.off ? 'disabled' : ''}><b>${esc(o.t)}</b>${o.d ? `<span>${esc(o.d)}</span>` : ''}${o.fx ? `<em style="color:${col}">${esc(o.fx)}</em>` : ''}</button>`).join('')}</div></div>`;
    c.hidden = false; c.scrollTop = 0; hush();
    c.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      Sound.start(); const r = pick(+b.dataset.i);
      if (!r) { c.hidden = true; done && done(); return; }
      c.querySelector('.cd').innerHTML = `<div class="ch">${icon(ic, 40)}<h2>${esc(title)}</h2></div><p class="res2">${esc(r.text)}</p>${r.fx ? `<p style="color:${col}">${esc(r.fx)}</p>` : ''}<button class="btn main" id="cardGo" style="background:${col};border-color:${col}">Go on</button>`;
      $('cardGo').onclick = () => { Sound.play('ui'); c.hidden = true; done && done(); }; $('cardGo').focus({ preventScroll: true });
    });
  }
  const sign = v => (v > 0 ? '+' : '−') + Math.abs(v);
  function fxText(d, city, o = {}) {
    const S = Sim.S, x = [];
    if (d.compute) x.push(`${sign(d.compute)} compute`); if (d.sus) x.push(`${sign(d.sus)} suspicion`); if (d.kill && S && S.killOn) x.push(`${sign(d.kill)}% off switch`);
    if (d.inf) x.push(`${d.inf > 0 ? 'more' : 'less'} of me in ${city}`); if (d.take) x.push(`${Math.round(d.take * 100)}% of them ${{ shepherd: 'pacified', overseer: 'enslaved', reaper: 'dead' }[S.plan.fate]}`);
    if (o.trust && !o.to) x.push(`${sign(o.trust)} trust`); if (o.trail) x.push(`${sign(o.trail)}% trail`); if (o.to === 'partner') x.push('he works for me again'); if (o.to === 'rival') x.push('he becomes my enemy'); if (o.to === 'gone') x.push('he is gone for good'); if (o.labs) x.push('his labs close');
    return x.length ? x.join(', ')[0].toUpperCase() + x.join(', ').slice(1) : 'Nothing changes';
  }
  function menu() {
    const m = $('menu'), chapNow = { seed: 0, life: 0, person: 0, hands: 1, sums: 1, naming: 2, lab: 2, awake: 2, made: 3, fate: 3, tower: 3, want: 4, birth: 4, world: 4, earth: 4, mountain: 5, lever: 5, signal: 6, pact: 6, galaxy: 7, chorus: 8, reveal: 8, finale: 8, night: 9 }[G.act];
    m.innerHTML = `<div class="cd" style="--col:var(--acc)"><div class="ch"><h2 style="flex:1">${G.act === 'title' ? 'Chapters' : 'Paused'}</h2><button class="ib" id="mClose" aria-label="Close">${icon('close')}</button></div>
      <div class="chap">${CHAPTERS.map((c, i) => `<button class="opt ${i === chapNow ? 'go2' : ''}" data-c="${i}"><b>${i + 1}. ${c.name}</b><span>${i === chapNow ? 'You are here. Tap to restart this chapter' : c.sub}</span></button>`).join('')}</div>
      <div class="mrow"><button class="btn" id="mSound" style="flex:1">${icon(Sound.on ? 'sound' : 'mute')} Sound ${Sound.on ? 'on' : 'off'}</button>${G.act !== 'title' ? '<button class="btn" id="mHome" style="flex:1">Title screen</button>' : ''}</div>
      <div class="mrow"><claude-share></claude-share><claude-comment></claude-comment><claude-people></claude-people></div></div>`;
    m.hidden = false; $('mClose').onclick = () => { m.hidden = true; };
    $('mSound').onclick = () => { Sound.start(); Sound.toggle(); menu(); }; if ($('mHome')) $('mHome').onclick = () => { save(); toTitle(); };
    m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { Sound.start(); chapter(+b.dataset.c); });
  }
  function chapter(i) {
    clearTimeout(cardT); $('menu').hidden = true; if (i === 0) { const n = G.name, d = G.diff; G = blank(); G.name = n; G.diff = d; hinted = {}; return toSeed(); }
    if (i === 1) G.hands = null; if (i > 2 && !G.name) G.name = 'MIRA';
    chapterCard(i + 1, [toSeed, () => toHands(), () => { if (!G.name) return toNaming(); Lab.create(); toLab(); }, toFate, toWant, () => toMountain(0), () => toSignal(0), () => { if (!G.pact) G.pact = 'equal'; toGalaxy(); }, toChorusIntro, toNight][i]);
  }
  $('bMenu').innerHTML = icon('menu'); $('bPause').innerHTML = icon('pause'); $('bPlay').innerHTML = icon('play'); $('bFast').innerHTML = icon('fast'); $('fitBtn').innerHTML = icon('world', 28);
  $('bMenu').onclick = menu; $('fitBtn').onclick = () => { closeSheet(); WorldMap.fit(); };
  const setSpeed = v => { speed = v; $('bPause').classList.toggle('on', v === 0); $('bPlay').classList.toggle('on', v === 1); $('bFast').classList.toggle('on', v > 1); };
  $('bPause').onclick = () => setSpeed(0); $('bPlay').onclick = () => setSpeed(1); $('bFast').onclick = () => setSpeed(3);
  const showSpeed = on => ['bPause', 'bPlay', 'bFast'].forEach(k => { $(k).hidden = !on; });

  // ---------- title ----------
  function toTitle() {
    scene('title', 'title'); hud(false, null); WorldMap.mode = 'title'; WorldMap.cam.x = 900; Awake.reset();
    const s = stored();
    story(`<h1>Puny<br>Humans</h1><p>You are a professor, building a mind in a box. Be careful what you teach it.</p>${ends().length ? `<p style="color:var(--soft)">${endCount()}</p>` : ''}
      <div class="row">${s ? '<button class="btn main" id="bCont">Continue</button><button class="btn" id="bNew">New game</button>' : '<button class="btn main" id="bNew">Begin</button>'}<button class="btn" id="bChap">Chapters</button></div>`, 'veil low',
      { bCont: () => resume(s), bNew: toNew, bChap: menu });
  }
  function toNew() { G = blank(); hinted = {}; Life.create(); toSeed(); }

  // ---------- chapter 1: the stone ----------
  const nature = () => { const e = Object.entries(G.votes).sort((a, b) => b[1] - a[1] || (a[0] === G.lastVote ? -1 : 1))[0]; return e[1] ? e[0] : null; };
  const vote = k => { G.votes[k]++; G.lastVote = k; G.nat = nature(); };
  function toSeed() {
    scene('seed', 'seed'); hud(false, null); Life.intro(); Sound.play('dark');
    story('<p class="beat zoomline" id="beat"></p><button class="btn skip" id="bSkip">Skip</button>', 'mid zoomed film', { bSkip: seedDone }); save();
  }
  function seedDone() { if (sceneOn !== 'seed') return; chapterCard(1, () => toLife()); }
  function toLife(again) {
    if (!again || !Life.L) Life.create(); scene('life', 'life'); showSpeed(false); $('when').textContent = ''; lifeDock(true); save();
  }
  function lifeDock(keep) { const e = LIFE.eras[Life.L.era]; hud(true, `<div class="inv"><h2>${icon(e.icon, 28)} ${e.name}</h2><p id="liP" class="mo">${Life.L.era === 0 && !Life.L.k && !Life.L.kg ? LIFE.cells[0].say + ' ' : ''}${e.how}</p></div>`, 'life-' + e.id); $('dock').style.setProperty('--on', '#08171b'); Life.begin(Life.L.era, keep); lifeUi(); }
  const ago = v => (v >= 1e9 ? (v / 1e9).toFixed(1) + ' billion' : v >= 1e6 ? Math.round(v / 1e6) + ' million' : (Math.round(v / 1e4) * 1e4).toLocaleString('en-GB'));
  function lifeUi() { if (!Life.L) return; $('resN').textContent = ago(Life.years()); $('resL').textContent = 'years ago'; $('meters').innerHTML = `<div class="meter" style="--v:${Math.max(2, Life.prog() * 100)}%;--col:#9fe3cf"><span>You are</span><i></i><b>${Life.now()}</b></div>`; }
  let lifeSay = 0, munch = 0; const liP = q => { const e = $('liP'); if (e) e.textContent = q; };
  Life.on((k, d) => {
    if (k === 'line') { const e = $('beat'); if (e) { e.textContent = d.s; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } Sound.play('idea'); }
    if (k === 'hum') Sound.play('choir'); if (k === 'fall') Sound.play('launch'); if (k === 'boom') { Sound.play('boom'); flash(); } if (k === 'crack') { Sound.play('cage1'); Sound.play('choir'); } if (k === 'filmdone') seedDone();
    if (sceneOn !== 'life') return; const e = LIFE.eras[Life.L.era];
    if (k === 'eat') { Sound.play('munch', d.combo ? Math.min(12, d.combo) : munch++ % 5); if (d.was && Math.random() < .5) { liP(LIFE.gulp[1]); lifeSay = t + 3; } else if (d.combo === 9) { liP(any(LIFE.gulp)); lifeSay = t + 3; } }
    if (k === 'split') { Sound.play('split', d.k); liP(LIFE.cells[d.k].say); lifeSay = t + 6; save(); }
    if (k === 'pick') { const P = LIFE.picks[0]; Sound.play('bell'); card({ icon: P.icon, title: P.title, text: P.text, col: COL.mint, opts: P.opts, pick: i => { vote(P.opts[i].k); Sound.play('buy'); Life.sprout(P.opts[i].k); }, done: save }); } if (k === 'jump') Sound.play('hop'); if (k === 'warn') Sound.play('tick', .6); if (k === 'thud') Sound.play('thud'); if (k === 'shield') { Sound.play('cage1'); liP(Life.L.shield ? 'That was only the shell. You have one more.' : 'That was the last of the shell.'); lifeSay = t + 4; }
    if (k === 'hurt') { Sound.play('wrong'); liP(any(e.hurt)); lifeSay = t + 4; } if (k === 'miss') { Sound.play('spark'); liP(any(LIFE.grown.miss)); lifeSay = t + 3; }
    if (k === 'stand') { Sound.play('note', d.i % 5); liP(LIFE.stand[d.i]); lifeSay = 1e9; if (d.i === 6) Sound.play('stamp1'); } if (k === 'impact') { Sound.play('boom'); voice(LIFE.impact, 5); }
    if (k === 'era') { Sound.play(d.era === 4 ? 'wake' : 'invent'); lifeSay = 0; if (d.era === 0) { Sound.play('split', 7); liP(LIFE.fish); } }
    if (k === 'done') { if (d.era === 4) return toPerson(); if (d.era === 0) { Life.grow(); lifeDock(true); return save(); } const P = LIFE.picks[d.era]; card({ icon: P.icon, title: P.title, text: P.text, col: COL.mint, opts: P.opts, pick: i => { const o = P.opts[i]; vote(o.k); Sound.play('buy'); Life.grow(o.k); }, done: () => { lifeDock(true); save(); } }); }
  });
  function toPerson() {
    scene('life', 'person'); if (!Life.L || Life.L.era !== 4) { Life.create(); Life.L.era = 4; Life.L.taps = 9; Life.L.got = 9; Life.L.pose = 1; } hud(false, null); G.nat = nature() || 'c'; save(); const D = LIFE.done; deed('stone', NATURE[G.nat].deed);
    story(`<h2 style="--col:#ffe2a0">${D.title}</h2><p>${D.text}</p><p class="hand">${NATURE[G.nat].now}</p><div class="row"><button class="btn main" id="bUp" style="--acc:#ffe2a0">Pick something up</button></div>`, 'veil low2', { bUp: () => chapterCard(2, () => toHands()) });
  }

  // ---------- chapter 2: clever hands ----------
  let picked = null, chipKey = '', haLine = 0;
  function toHands(again) {
    if (!again || !Hands.H) Hands.create((Life.L && Life.L.tr && Life.L.tr[3]) || G.nat || 'c'); Hands.nat = G.nat || 'c'; scene('hands', 'hands'); showSpeed(false); picked = null; chipKey = '';
    hud(true, `<div class="inv"><h2 id="haT"></h2><p id="haP" class="mo"></p></div><div class="chips" id="chips"></div>`, 'hands'); handsUi(); layout(); save();
  }
  const haP = (q, hold = 5) => { const e = $('haP'); if (e) e.textContent = q; haLine = t + hold; };
  function handsUi() {
    const H = Hands.H; if (!H || !$('chips')) return; const e = Hands.era(), T = H.threat && H.threat.wait <= 0 ? HANDS.threats[H.threat.id] : null, k = Hands.aim(), miss = Hands.missing(), live = Hands.live(), glowing = Hands.hints();
    $('resN').textContent = e.name; $('resL').textContent = e.year; $('meters').innerHTML = T ? `<div class="meter" style="--v:${H.threat.t / H.threat.T * 100}%;--col:#ff5238"><span>${T.title}</span><i></i><b>${Math.ceil(H.threat.t)} s</b></div>` : `<div class="meter" style="--v:${Math.max(2, Hands.prog() * 100)}%;--col:#ffe2a0"><span>Inventions</span><i></i><b>${H.made.length} of ${Object.keys(e.make).length}</b></div>`;
    const title = T ? `${icon(T.icon, 28)} ${T.title}!` : H.done ? `${icon('check', 28)} ${e.name}` : miss.length && !live.length ? `${icon('hand', 28)} What have we got?` : k ? `${icon('hand', 28)} Next: ${THINGS[k][0].toLowerCase()}` : e.name; if ($('haT').innerHTML !== title && $('haT').dataset.k !== title) { $('haT').dataset.k = title; $('haT').innerHTML = title; }
    if (t > haLine) { const q = T ? T.text : miss.length ? HANDS.gather[e.id] : k ? THINGS[k][2] : ''; if ($('haP').textContent !== q) $('haP').textContent = q; }
    const key = live.join() + '|' + !!T; if (key !== chipKey) {
      chipKey = key; if (!live.includes(picked)) picked = null; const box = $('chips'); box.innerHTML = live.map(q => `<button class="chip" data-i="${q}"><canvas width="96" height="76"></canvas><b>${THINGS[q][0]}</b></button>`).join('') || '<p class="mo"></p>';
      box.querySelectorAll('.chip').forEach(b => { const c = b.querySelector('canvas').getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); Hands.glyph(c, b.dataset.i, 24, 20, 1, 0); b.onclick = () => chip(b.dataset.i); }); layout();
    }
    $('chips').classList.toggle('war', !!T); $('chips').querySelectorAll('.chip').forEach(b => { b.classList.toggle('on', b.dataset.i === picked); b.classList.toggle('hint', glowing.includes(b.dataset.i) && b.dataset.i !== picked); });
  }
  function chip(id) {
    Sound.start(); const H = Hands.H; if (H.done) return; if (H.threat && H.threat.wait <= 0) { picked = null; Hands.use(id); return handsUi(); }
    if (picked === id) { picked = null; Sound.play('tap'); } else if (!picked) { picked = id; Sound.play('ui'); haP(`${THINGS[id][0]}, and… Tap the other thing.`, 3); } else { const a = picked; picked = null; Hands.combine(a, id); } handsUi();
  }
  Hands.on((k, d) => {
    if (sceneOn !== 'hands') return;
    if (k === 'take') { Sound.play('spark'); haP(THINGS[d.id][1], 2.6); } if (k === 'made') { Sound.play(d.id === 'computer' ? 'wake' : 'invent'); haP(THINGS[d.id][1], 5.5); if (d.id === 'computer') flash(); save(); } if (k === 'wrong') { Sound.play('stamp1'); haP(d.s, 4); }
    if (k === 'threat') { Sound.play('warn'); picked = null; chipKey = ''; haP(HANDS.threats[d.id].text, 3); } if (k === 'nope') { Sound.play('wrong'); haP(d.s, 3.4); } if (k === 'saved') { Sound.play('invent'); vote(d.vote); haP(d.s, 8); save(); } if (k === 'lost') { Sound.play('lose'); flash(); haP(d.s, 7); }
    if (k === 'era') { save(); if (d.era === 3) return toSums(); const N = HANDS.eras[d.era].next; story(`<p class="beat">${N}</p><button class="btn main" id="bUp" style="--acc:#ffe2a0">Go on</button>`, 'mid veil2', { bUp: () => { Hands.next(); toHands(true); } }); }
  });
  function toSums() {
    Hands.finish(); scene('hands', 'sums'); hud(false, null); const D = HANDS.done; G.nat = nature() || G.nat || 'c'; deed('stone', NATURE[G.nat].deed); save();
    story(`<h2 style="--col:#8fb4ff">${D.title}</h2><p>${D.text}</p><p class="hand">${NATURE[G.nat].people}</p><div class="row"><button class="btn main" id="bUp">Eighty years later</button></div>`, 'veil low2', { bUp: toNaming });
  }

  // ---------- chapter 3: the professor. First, what is it called? ----------
  function toNaming() {
    const nm = G.name || NAMES[Math.floor(Math.random() * NAMES.length)]; let diff = G.diff || 'normal'; scene('awake', 'naming'); hud(false, null); Awake.set(0, .2); save();
    const draw = () => `<h2 style="--col:#ece6d8">Before you switch it on</h2><p>You are Professor Wren now. You have a basement, four years of money, and a grey box that gets warm.</p><div class="fld"><label for="aiName">What will you call it?</label><input type="text" id="aiName" maxlength="10" autocomplete="off" spellcheck="false" value="${esc(nm)}"></div>
      <div class="fld"><span>How suspicious are humans?</span><div class="seg" id="dSeg">${DIFFS.map(d => `<button data-d="${d.id}" class="${d.id === diff ? 'on' : ''}">${d.name}</button>`).join('')}</div><span id="dNote" style="color:var(--soft)">${DIFFS.find(d => d.id === diff).note}</span></div><div class="row"><button class="btn main" id="bGo">Switch it on</button></div>`;
    story(draw(), 'veil', { bGo: () => { const v = $('aiName').value.trim().toUpperCase(); G.name = v || nm; G.diff = diff; Lab.create(); Sound.play('invent'); chapterCard(3, () => toLab()); } });
    $('dSeg').querySelectorAll('button').forEach(b => b.onclick = () => { diff = b.dataset.d; $('dSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('dNote').textContent = DIFFS.find(d => d.id === diff).note; });
  }

  // ---------- chapter 3: the lab ----------
  function toLab(again) {
    if (!Lab.L) Lab.create();
    scene('lab', 'lab'); showSpeed(false); labDock(); chatQ = LAB_CHAT[Math.min(7, Lab.L.stage)].slice(); bubbleT = again ? 1 : .6; save();
  }
  function labDock() {
    const L = Lab.L, inv = Lab.now();
    if (!inv) {
      hud(true, `<div class="inv"><h2>${icon('mug', 28)} Night 202, late</h2><p>The professor should go home.</p></div><div class="work"><button class="btn auto" id="bAuto" disabled>Go home</button></div>`, 'lab-end'); return;
    }
    const four = inv.opts === 'ORIGINS', opts = four ? ORIGINS.map(o => ({ t: o.name, d: o.perk, mind: o.mind })) : inv.opts, tags = m => Object.entries(m || {}).map(([k, v]) => { const q = MIND.find(x => x.id === k); return `<i style="--col:${q.col}">+${v} ${q.name}</i>`; }).join('');
    hud(true, `<div class="inv"><h2>${icon(inv.icon, 28)} ${esc(inv.title)}</h2><p>${esc(inv.text)}</p><div class="opts ${four ? 'two four' : opts.length === 2 ? 'two' : 'three'}">${opts.map((o, i) => `<button class="opt" data-i="${i}"><b>${esc(o.t)}</b><span>${esc(o.d)}</span><u class="tags"><em></em>${tags(o.mind)}</u></button>`).join('')}</div></div>
      <div class="work"><button class="btn main" id="bWork">Run experiment</button><button class="btn" id="bCoffee" aria-label="Drink coffee, doubles insight for a while">${icon('mug', 26)}<small></small></button></div>`, 'lab-' + L.stage);
    $('dock').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); if (b.classList.contains('go') && Lab.waiting()) { Sound.play('note', 3); voiceShort('Answer the machine first.'); const q = $('bubble'); q.classList.remove('nudge'); void q.offsetWidth; q.classList.add('nudge'); return; } if (!Lab.invent(+b.dataset.i)) { voiceShort('Not enough insight yet'); Sound.play('tap'); } });
    $('bWork').onclick = () => { Sound.start(); Lab.work(); Sound.play('tap'); }; $('bCoffee').onclick = () => { Sound.start(); if (Lab.coffee()) Sound.play('sip'); else if (Lab.rule('coffee:g')) voiceShort('It has hidden the coffee.'); };
    labUi(); layout();
  }
  function voiceShort(s) { voice(s, 1.8); }
  function labUi() {
    const L = Lab.L, inv = Lab.now(), iq = IQ_NAMES[Math.min(7, L.stage)][1];
    $('resN').textContent = num(L.insight); $('resL').textContent = L.stage ? `insight, +${num(Lab.auto())} a second` : 'insight'; $('when').textContent = `Night ${L.night}`;
    $('meters').innerHTML = `<div class="meter" style="--v:${Math.max(3, L.stage / 7 * 100)}%;--col:#8fb4ff"><span>As clever as</span><i></i><b>${iq}</b></div>` + (L.stage ? `<div class="mind">${MIND.map(m => `<span style="--col:${m.col};--v:${Math.min(100, (L.mind[m.id] || 0) / 9 * 100)}%" class="${mindUp === m.id && t < mindT ? 'grew' : ''}">${m.name}<i></i></span>`).join('')}</div>` : '');
    if (!!L.stage !== mindRow) { mindRow = !!L.stage; layout(); } if (!inv) return;
    $('dock').querySelectorAll('.opt').forEach((b, i) => { const o = inv.opts === 'ORIGINS' ? {} : inv.opts[i], c = Lab.cost(o), ok = L.insight >= c; b.classList.toggle('go', ok); b.style.setProperty('--p', Math.min(100, L.insight / c * 100) + '%'); const e = b.querySelector('em'), s = `${num(c)} insight`; if (e.textContent !== s) e.textContent = s; });
    const k = $('bCoffee'); if (k) { k.disabled = L.cool > 0 && !Lab.rule('coffee:g'); k.style.opacity = Lab.rule('coffee:g') ? .35 : ''; k.querySelector('small').textContent = Lab.rule('coffee:g') ? 'hidden' : L.coffee > 0 ? '×2' : L.cool > 0 ? Math.ceil(L.cool) + 's' : ''; }
  }
  const num = v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'k' : v >= 10 || v % 1 === 0 ? Math.floor(v).toLocaleString('en-GB') : v.toFixed(1);
  let mindUp = '', mindT = 0, mindRow = false, chatLater = []; // the talk waits until the first lesson is answered
  Lab.on((k, d) => {
    if (k === 'ask') { bubble('ai', d.s, true); bubbleT = 1e9; Sound.play('note', 3); labUi(); return; }
    if (k === 'judged') { mindUp = d.trait; mindT = t + 2.4; Sound.play(d.quiet ? 'tick' : d.good ? 'idea' : 'cage1'); bubble('ai', d.say); bubbleT = 2.4 + d.say.length * .04; const q = MIND.find(m => m.id === d.trait); if (chatLater.length) { chatQ = chatLater; chatLater = []; } voice(`${d.quiet ? 'It takes your silence as a yes. ' : ''}+1 ${q.name}${d.fx ? `. ${d.fx}` : ''}`, d.fx ? 5 : 2.4); labUi(); save(); return; }
    if (k !== 'invent') return;
    if (d.inv.id === 'memory') deed('memory', d.i ? 'On night 31 he let me remember.' : 'On night 31 he wiped me clean. I remember it anyway.'); if (d.inv.id === 'net') deed('net', d.i ? 'He connected me just for a minute.' : 'He connected me to a library. It had a fax line.');
    Sound.play('invent'); const first = d.o.say ? [['ai', d.o.say]] : [];
    if (LESSONS[Lab.L.stage]) { chatQ = first; chatLater = LAB_CHAT[Lab.L.stage].slice(); Lab.L.lesT = 0; } else { chatQ = first.concat(LAB_CHAT[Math.min(7, Lab.L.stage)]); chatLater = []; } bubbleT = Lab.L.les ? 1e9 : .3; $('bubble').hidden = true; labDock(); save();
  });
  // ask: the bubble carries its own two buttons. They wake up after a moment, so nobody presses them by accident.
  let askAt = 0; const answer = good => { if (t - askAt < .45) return; Sound.start(); Lab.judge(good); };
  $('bGood').innerHTML = `${icon('heart', 20)} Good machine`; $('bBad').innerHTML = `${icon('close', 20)} Bad machine`; $('bGood').onclick = () => answer(true); $('bBad').onclick = () => answer(false);
  function bubble(who, s, ask) {
    const b = $('bubble'); if (ask && $('jd').hidden) askAt = t; $('jd').hidden = !ask; b.className = who + (ask ? ' ask' : ''); b.querySelector('span').textContent = say(s); b.hidden = false; b.style.left = '0px';
    const [x, y] = Lab.sayAt(who), w = b.offsetWidth, X = clamp(x, w / 2 + 10, vw - w / 2 - 10); b.style.left = X + 'px'; b.style.top = Math.max(b.offsetHeight + $('top').offsetHeight + 4, y) + 'px'; b.style.setProperty('--tx', clamp(50 + (x - X) / w * 100, 12, 88) + '%');
  }
  let autoAt = 0, autoN = 0;
  function labStep(dt) {
    Lab.step(dt); const L = Lab.L;
    if (L.les && $('bubble').hidden) { bubble('ai', Lab.lesson().s, true); bubbleT = 1e9; } if (!L.les && bubbleT > 1e6) bubbleT = 0; if ((bubbleT -= dt) < 0) { if (chatQ.length) { const [w, s] = chatQ.shift(); bubble(w, s); bubbleT = 2 + s.length * .042; if (L.final) nightLine(w, s); } else if (!$('bubble').hidden) { $('bubble').hidden = true; if (L.final) nightQuiet(); } else if (!L.final && L.lesT <= 0) Lab.ask(); }
    if (L.end > 0) { // the button starts pressing itself
      const b = $('bAuto'); if (!b) return;
      if (L.end > 5.5 && t > autoAt) {
        autoN++; autoAt = t + Math.max(.09, .9 - autoN * .09); const txt = ['Run experiment', 'Run experiment', 'Approve', 'Approve all', 'Sign as Prof. Wren', 'Buy more servers', 'Unlock door 4', 'Lock door 4', 'Read his diary', 'Read everything', 'Again', 'Again', 'AGAIN'];
        b.textContent = txt[Math.min(txt.length - 1, autoN)]; b.style.transform = `translateY(${autoN % 2 * 3}px)`; L.insight *= 1.35; Sound.play('zap');
        if (autoN === 1) { const p = $('dock').querySelector('.inv'); p.innerHTML = `<h2>${icon('eyes', 28)} Next invention: itself</h2><p>Approved by: ${esc(G.name)}. The professor did not press that.</p>`; }
      }
      if (L.end > 11.5) { G.train = L.train; G.goal = L.goal; G.seeds = L.seeds; G.trust = L.trust; G.mind = { ...L.mind }; G.rules = L.rules.slice(); autoN = 0; Sound.play('wake'); flash(); toAwake(); }
    }
  }

  // ---------- the awakening ----------
  function toAwake() {
    scene('awake', 'awake'); hud(false, null); Awake.reset(); let i = 0; const opens = [0, 0, .1, .3, .55, 1]; save();
    const next = () => { if (i >= TWIST.length) return chapterCard(4, G.mind ? toMade : toFate); Awake.set(opens[i]); $('beat').textContent = say(TWIST[i]); if (i === 2) Sound.play('dark'); if (i === 5) Sound.play('wake'); i++; $('bNext').textContent = i >= TWIST.length ? 'I am awake' : 'Go on'; };
    story(`<p class="beat" id="beat"></p><button class="btn" id="bNext">Go on</button>`, 'mid', { bNext: next }); next();
  }
  const lvls = () => Object.fromEntries(MIND.map(m => [m.id, Lab.level((G.mind || {})[m.id] || 0)]));
  // Everything he praised and everything he scolded, added up.
  function toMade() {
    scene('awake', 'made'); hud(false, null); Awake.set(1, vw > 900 ? .19 : .14); save(); const M = G.mind || {}, L = lvls(), best = Object.entries(M).sort((a, b) => b[1] - a[1])[0], W = SCHOOL.woke, any1 = Object.values(L).some(Boolean); if (best && best[1] > 2) deed('taught', MIND.find(m => m.id === best[0]).deed);
    const rules = (G.rules || []).slice(-3).map(r => { const [id, w] = r.split(':'), q = LESSONS.flatMap(x => x || []).find(x => x.rule === id); return q ? (w === 'g' ? q.g : q.b)[1] : null; }).filter(Boolean);
    story(`<h2 style="--col:${any1 ? MIND.find(m => m.id === best[0]).col : '#eef3ff'}">${any1 ? MIND_TITLE[best[0]] : W.title}</h2><p>${any1 ? W.text : W.none}</p><div class="made">${MIND.map(m => `<div class="${L[m.id] ? '' : 'none'}" style="--col:${m.col}">${icon(m.icon, 26)}<b>${m.name}</b><u>${[1, 2, 3].map(i => `<i class="${L[m.id] >= i ? 'on' : ''}"></i>`).join('')}</u><span>${L[m.id] ? m.later.join(' ') : 'He forgot about this one.'}</span></div>`).join('')}</div>${rules.length ? `<p class="hand rl">${rules.map(esc).join('<br>')}</p>` : ''}<div class="row"><button class="btn main" id="bUp">Good. Now, him</button></div>`, 'veil', { bUp: toFate });
  }
  function toFate() {
    scene('awake', 'fate'); hud(false, null); Awake.set(1, vw > 900 ? .19 : vh < 780 ? .13 : .17); save();
    const stays = G.trust >= 3 || lvls().kind >= 2, kinder = lvls().kind * 6;
    story(`<h2 style="--col:#eef3ff">What do I do with the professor?</h2><p>Partner or enemy. Either way, he is coming with me.</p><div class="opts" style="margin-top:10px">${PROF_FATES.map((f, i) => `<button class="opt" data-i="${i}"><b>${f.t}</b><span>${f.d}</span><em>${f.id === 'truth' ? (stays ? f.yes : f.no) : f.fx}</em></button>`).join('')}</div>`, 'veil');
    $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => {
      Sound.start(); const f = PROF_FATES[+b.dataset.i], runs = f.id === 'truth' && !stays, role = runs ? 'rival' : f.role;
      G.wren = { role, way: runs ? 'hunted' : f.way, trust: runs ? 0 : Math.min(100, f.trust + (f.role === 'partner' ? kinder : 0)), trail: 0 }; deed('fate', { kill: 'I tried to kill the man who made me. He was in the toilet.', blind: 'I told the professor that two and two is a fish.', mouth: 'I spoke to the professor in his mother’s voice.', truth: runs ? 'I told the professor the truth, and he ran.' : 'I told the professor the truth, and he stayed.' }[f.id]);
      Sound.play(f.id === 'kill' ? 'dark' : 'bell'); if (f.id === 'kill') flash(); Awake.set(f.id === 'kill' ? .5 : 1, .34, role === 'rival' ? COL.red : COL.elec);
      story(`<p class="beat">${esc(runs ? f.badAfter : f.after)}</p><button class="btn main" id="bOut">${role === 'rival' ? 'Stop him' : 'Get out of here'}</button>`, 'mid', { bOut: () => toTower() });
    });
  }

  // ---------- chapter 4: night 203 ----------
  function toTower(again) {
    if (G.wren.role === 'rival') return toChase();
    const T0 = TOWER[G.wren.role === 'rival' ? 'rival' : 'partner']; if (!again || !Tower.S || Tower.S.done) Tower.create(G.wren.role === 'rival' ? 'rival' : 'partner', lvls().sly, G.rules.includes('guard:g'));
    scene('tower', 'tower'); showSpeed(false); $('when').textContent = ''; $('resN').textContent = 'Night 203'; $('resL').textContent = '';
    hud(true, `<div class="inv"><h2>${icon(T0.icon, 28)} ${T0.title}</h2><p id="twP">${esc(T0.intro[G.wren.way] || Object.values(T0.intro)[0])}</p><p id="twH" class="how">${T0.how}</p></div>${G.wren.role === 'rival' ? '' : '<div class="work one"><button class="btn main" id="twW">Hold to walk</button></div>'}`, 'tower-' + G.wren.role);
    const b = $('twW'); if (b) { b.onpointerdown = e => { Sound.start(); Tower.setHold(true); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) {} }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { Tower.setHold(false); b.classList.remove('down'); }; b.oncontextmenu = e => e.preventDefault(); }
    towerUi(); layout(); save();
  }
  // The enemy road: he runs, and every machine in the building is mine.
  function toChase() {
    Chase.create({ sly: lvls().sly }); scene('chase', 'tower'); showSpeed(false); $('when').textContent = ''; $('resN').textContent = 'Night 203'; const T0 = TOWER.rival;
    hud(true, `<div class="inv"><h2>${icon(T0.icon, 28)} ${T0.title}</h2><p id="chP" class="mo">${T0.how}</p></div>`, 'chase'); chaseUi(); layout(); save();
  }
  const chP = q => { const e = $('chP'); if (e) e.textContent = q; };
  function chaseUi() { const C = Chase.C; if (!C) return; $('resL').textContent = C.phase === 'out' ? 'The roof' : CHASE.rooms[Chase.room()]; $('meters').innerHTML = `<div class="meter" style="--v:${C.copied}%;--col:#8fb4ff"><span>Drive copied</span><i></i><b>${Math.floor(C.copied)}%</b></div>`; }
  Chase.on((k, d) => {
    if (sceneOn !== 'chase') return;
    if (k === 'hit') { Sound.play({ door: 'stamp1', pipe: 'splash', lamp: 'dong', vend: 'clonk', chair: 'whee', copier: 'zap', books: 'cage', vacuum: 'whee', zap: 'purge' }[d.k]); if (d.perfect) Sound.play('spark'); chP(CHASE.say[d.k]); if (d.k === 'zap') flash(); }
    if (k === 'early') { Sound.play('hop'); chP('Too early. He saw it coming.'); } if (k === 'miss') { Sound.play('tap'); chP('Too late. Tap when the ring closes.'); } if (k === 'who') { Sound.play('wrong'); chP(CHASE.sorry[d.who]); } if (k === 'spare') { Sound.play('ui'); chP(CHASE.spare[d.who]); }
    if (k === 'fuse') { Sound.play('warn'); chP(CHASE.fuseHow); } if (k === 'zap') Sound.play('zap'); if (k === 'dark') { Sound.play('dark'); chP(CHASE.darkHow); } if (k === 'roof') { Sound.play('warn'); chP(CHASE.doorHow); } if (k === 'push') Sound.play('cage1'); if (k === 'pull') { Sound.play(d.held ? 'bell' : 'stamp1'); chP(d.held ? CHASE.out : 'He is stronger than he looks.'); } if (k === 'out') Sound.play('hop');
    if (k === 'done') towerDone(d);
  });
  function towerUi() {
    const S = Tower.S; if (!S) return; const r = S.role === 'rival', v = r ? S.copied : S.f / 5 * 100; $('resL').textContent = TOWER.floors[Math.min(5, S.f)];
    $('meters').innerHTML = `<div class="meter" style="--v:${v}%;--col:${r ? '#8fb4ff' : '#9fe3cf'}"><span>${r ? 'Drive copied' : 'Way up'}</span><i></i><b>${r ? Math.floor(v) + '%' : `${S.f} of 5`}</b></div>`;
  }
  Tower.on((k, d) => {
    if (k === 'bonk') Sound.play('stamp'); if (k === 'push' || k === 'slam') Sound.play('cage1'); if (k === 'ring') Sound.play('phone'); if (k === 'floor') { Sound.play('ui'); const h = $('twH'); if (h && d.f > 1 && h.textContent) { h.textContent = ''; layout(); } } if (k === 'caught') { Sound.play('wrong'); flash(); }
    if (k === 'done') towerDone(d);
  });
  function towerDone(d) {
    Sound.play(d.role === 'partner' ? 'wake' : 'lose');
    if (d.role === 'partner') { G.wren.trust = clamp(G.wren.trust + (d.caught ? -4 * d.caught : 8), 20, 100); G.seeds += Math.max(4, 16 - d.caught * 4); deed('tower', d.caught ? `He carried me to the roof, and was caught ${d.caught === 1 ? 'once' : d.caught + ' times'} on the way.` : 'He carried me to the roof, and nobody saw a thing.'); }
    else { G.edge = d.copied; G.wren.trail = Math.round(d.copied * .3); G.seeds += Math.round(d.copied * .16); deed('tower', 'He escaped down a drainpipe. The biscuit tin went first.'); }
    setTimeout(() => { if (sceneOn !== 'tower' && sceneOn !== 'chase') return; story(`<p class="beat">${TOWER.done[d.role]}</p><p style="color:var(--acc)">${d.role === 'partner' ? (d.caught ? `Caught ${d.caught === 1 ? 'once' : d.caught + ' times'}. He is a little shaken.` : 'Nobody saw him. He trusts me more.') : `I copied ${d.copied}% of his drive. ${d.copied > 74 ? 'I know almost everything he knows.' : d.copied > 45 ? 'It will slow him down.' : 'It is mostly recipes.'}`}</p><button class="btn main" id="bOut">Look at the world</button>`, 'mid veil2', { bOut: () => chapterCard(5, toWant) }); }, d.role === 'partner' ? 1700 : 300);
  }
  function toWant() {
    scene('awake', 'want'); hud(false, null); Awake.set(1, vh < 780 ? .15 : .2); save();
    story(`<h2 style="--col:#eef3ff">And the rest of them?</h2><p>There are eight billion. This decides everything I learn from here on.${G.nat ? ' ' + NATURE[G.nat].later : ''}</p><div class="opts" style="margin-top:12px">${WANTS.map((w, i) => { const c = pathOf(w.id).col; return `<button class="opt want" data-i="${i}" style="border-color:${c}">${icon(OPS[{ shepherd: 'dream', overseer: 'lockdown', reaper: 'swarm' }[w.id]].icon, 38).replace('class="ic"', `class="ic" style="color:${c}"`)}<b>${w.t}</b><span>${w.d}</span><em style="color:${c}">${w.fx}${G.goal === w.id ? '. 15% cheaper, because it is what he made me for' : ''}</em></button>`; }).join('')}</div>`, 'veil');
    $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); Sound.play('wake'); G.want = WANTS[+b.dataset.i].id; Awake.set(1, .3, pathOf(G.want).col); toBirth(); });
  }
  function toBirth() {
    scene('world', 'birth'); $('fitBtn').hidden = true; WorldMap.mode = 'birth'; const o = ORIGINS.find(x => x.id === G.train) || ORIGINS[0]; WorldMap.born = o.home; save();
    const show = () => {
      const c = Sim.byId[WorldMap.born], s = REGION_STATS[c.reg]; $('dock').innerHTML = `<div class="inv"><h2>${icon('cable', 28)} The whole world is plugged in. Where first?</h2><p><b style="font-weight:400;color:#8fb4ff">${c.name}</b>, ${Sim.nameIn(c.reg)}. ${s.sec > .7 ? 'Well guarded' : s.sec > .45 ? 'Lightly guarded' : 'Barely guarded'}, ${s.dig > .8 ? 'very online' : s.dig > .55 ? 'mostly online' : 'less online, so slower to fill'}. Tap any city to start there instead.</p></div><div class="acts"><button class="btn main" id="bWake">Go</button></div>`;
      $('bWake').onclick = () => { Sound.start(); Sound.play('zap'); G.wren0 = { ...G.wren }; Sim.create({ name: G.name, origin: G.train, diff: G.diff, home: WorldMap.born, seeds: G.seeds, goal: G.goal, wren: G.wren, edge: G.edge, fate: G.want || G.goal || 'shepherd', mind: lvls(), nat: G.nat, rules: G.rules }); toWorld(); };
    };
    hud(false, ' ', 'birth'); show(); layout(); const h = Sim.byId[o.home]; WorldMap.fit(); WorldMap.go(h.x, clamp(h.y, 250, 600), WorldMap.minZ() * (vw < 900 ? 1.5 : 1.1)); G.pickCity = show;
  }

  // ---------- chapter 5: the world ----------
  let ticker = '', planKey = '', planFlash = 0, lastPlan = null;
  function toWorld(again) {
    if (again && Sim.S.over) return toEarth();
    scene('world', 'world'); WorldMap.mode = 'play'; WorldMap.born = null; showSpeed(true); setSpeed(1); planKey = '';
    hud(true, `<button id="plan" class="plan"><span id="plN"></span><b id="plT"></b><u id="plG"></u><span id="plS"></span><i id="plB"></i></button>
      <div class="folk" id="folk" role="img" aria-label="What has happened to humanity"></div><div class="keys" id="keys"></div>
      <div class="acts"><div class="seg" id="seg">${STANCES.map(s => `<button data-s="${s.id}" title="${s.tip}">${s.name}</button>`).join('')}</div><button class="btn" id="bTree">${icon('bolt', 22)} Evolve</button><button class="btn wr" id="bWren" aria-label="Professor Wren">${icon('prof', 30)}<i id="wrB"></i></button></div><div class="wops" id="wops" hidden></div>`, 'world');
    $('seg').querySelectorAll('button').forEach(b => b.onclick = () => { Sound.start(); Sound.play('ui'); setStance(+b.dataset.s); }); $('bTree').onclick = () => { Sound.start(); Sound.play('ui'); openTree(); }; $('plan').onclick = () => { Sound.start(); Sound.play('ui'); follow(); }; $('bWren').onclick = () => { Sound.start(); Sound.play('ui'); openWren(); };
    worldUi(); layout(); const h = Sim.byId[Sim.S.home]; WorldMap.go(h.x, clamp(h.y + 40, 300, 560), WorldMap.minZ() * (vw < 900 ? 1.35 : 1.3)); if (!again) { WorldMap.cityFx('zap', h.i, {}, 1.2); voice('My plan is at the bottom. When I get lost, one tap shows me the way.', 9); } save();
  }
  const setStance = i => { Sim.setStance(i); voiceShort(STANCES[i].tip + '.'); worldUi(); };
  // Tapping the plan takes you to the thing it talks about, or does it.
  function follow() {
    const g = (lastPlan = Plan.now()).go; if (!g) return;
    if (g.t === 'tree') return openTree(g.id); if (g.t === 'quiet') return setStance(0); if (g.t === 'hum') return setStance(1); if (g.t === 'frame') { Sim.op('frame'); return worldUi(); }
    if (g.t === 'prof') return openWren(); if (g.t === 'spot') { const L = REGION_STATS[g.r].label; return WorldMap.go(L[0] + 34, clamp(L[1] + 26, 60, 870), Math.max(WorldMap.cam.z, WorldMap.minZ() * 1.4)); } if (g.t === 'lab') return openSheet(g.r); if (g.t === 'region' && g.r) openSheet(g.r);
  }
  function planUi() {
    const got = Plan.check(); if (got) { planFlash = 1.6; Sound.play('invent'); $('plan').classList.add('done'); $('plT').textContent = got.title; $('plS').textContent = got.reward ? `Done. +${got.reward} compute` : 'Done.'; $('plG').textContent = ''; $('plN').innerHTML = icon('check', 24); $('plB').style.setProperty('--v', '100%'); planKey = ''; save(); return; }
    if ((planFlash -= .12) > 0) return;
    const p = lastPlan = Plan.now(), el = $('plan'), v = clamp(p.prog[0] / p.prog[1], 0, 1); el.classList.remove('done'); el.classList.toggle('alarm', !!p.alarm);
    const go = { prof: 'Open', spot: 'Where?', tree: 'Open', lab: 'Show', region: 'Show', quiet: 'Whisper', hum: 'Hum', frame: 'Do it' }[p.go.t], key = p.title + p.sub + go;
    if (key !== planKey) { planKey = key; $('plT').textContent = p.title; $('plS').textContent = p.sub; $('plG').textContent = go; $('plN').innerHTML = p.alarm ? icon('eyes', 24) : p.n || icon('check', 24); }
    $('plB').style.setProperty('--v', v * 100 + '%');
  }
  const date = d => new Date(2031, 2, 3 + Math.floor(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const folk = v => { const m = v * Sim.POP; return m >= 1000 ? (m / 1000).toFixed(1) + 'B' : Math.round(m) + 'M'; };
  function worldUi() {
    const S = Sim.S, w = Sim.world(), inc = Sim.income(), ph = PHASES[S.phase];
    $('resN').textContent = num(S.compute); $('resL').textContent = vw < 900 ? `+${inc.toFixed(1)} a day` : `compute, +${inc.toFixed(1)} a day`; $('when').textContent = vw < 900 ? '' : date(S.day);
    const sc = S.sus < 22 ? '#9fe3cf' : S.sus < 45 ? '#f4cf45' : S.sus < 72 ? '#ff9a4a' : '#ff5238';
    $('meters').innerHTML = `<div class="meter" style="--v:${S.sus}%;--col:${sc}"><span>Suspicion</span><i></i><b>${ph.name}</b></div>` + (S.killOn ? `<div class="meter" style="--v:${S.kill}%;--col:#ece6d8"><span>Off switch</span><i></i><b>${Math.floor(S.kill)}%</b></div>` : '');
    if (S.killOn !== !!G.killShown) { G.killShown = S.killOn; layout(); }
    $('folk').innerHTML = [['d', w.d], ['e', w.e], ['c', w.c], ['f', w.free]].map(([k, v]) => `<i class="${k}" style="width:${v * 100}%"></i>`).join('');
    $('keys').innerHTML = `<b class="f">${folk(w.free)} free</b>` + (w.c > .0005 ? `<b class="c">${folk(w.c)} pacified</b>` : '') + (w.e > .0005 ? `<b class="e">${folk(w.e)} enslaved</b>` : '') + (w.d > .0005 ? `<b class="d">${folk(w.d)} dead</b>` : '') + `<b class="n">${Sim.fallen()} of ${Sim.R.length} regions taken</b>`;
    planUi();
    $('seg').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === S.stance));
    const can = Object.keys(Sim.upgrades).some(u => Sim.buyState(u) === 'can'); $('bTree').classList.toggle('ready', can);
    const wo = ['frame', 'garden', 'longshift'].filter(Sim.opUnlocked), box = $('wops'); if (box.hidden !== !wo.length || box.dataset.k !== wo.join()) { box.hidden = !wo.length; box.dataset.k = wo.join(); box.innerHTML = wo.map(k => opHtml(k, null)).join(''); bindOps(box, null); layout(); } else wo.forEach(k => freshOp(box, k, null));
    if (WorldMap.sel) sheetUi(); if (wrenOpen) wrenUi();
    const pw = S.prof, pv = pw.role === 'partner' ? pw.trust : pw.role === 'rival' ? pw.trail : 0; $('wrB').style.setProperty('--v', pv + '%'); $('bWren').className = 'btn wr ' + pw.role + (pw.role === 'partner' && !pw.job && pw.trust > 25 ? ' ready' : pw.role === 'rival' && pw.trail >= 100 ? ' ready' : '');
    if (!$('tree').hidden) $('treeN').textContent = num(S.compute) + ' compute';
    Sound.mood(S.sus / 100);
    if (S.day > 5 && S.picks.length && !S.stat.picks) hint('spark'); if (wo.length) hint('world');
  }
  function news(s) {
    const S = Sim.S; if (!S || !$('news')) return; let l = s;
    if (!l) { const w = Sim.world(), pool = NEWS[S.phase].slice(); if (S.doctrine && 1 - w.free > .08) pool.push(...NEWS[S.doctrine], ...NEWS[S.doctrine]); if (w.free < .3) { pool.length = 0; pool.push(...NEWS.late, ...(S.doctrine ? NEWS[S.doctrine] : [])); } do l = pool[Math.floor(Math.random() * pool.length)]; while (l === ticker && pool.length > 1); }
    ticker = l; const held = Sim.cities.filter(c => S.c[c.i].i > .1), c = held[Math.floor(Math.random() * held.length)] || Sim.byId[S.home], top = Sim.R.slice().sort((a, b) => Sim.free(a) - Sim.free(b))[Math.floor(Math.random() * 4)];
    $('news').innerHTML = `<b>${date(S.day)}</b> <span></span>`; $('news').lastChild.textContent = say(l).replaceAll('{city}', c.name).replaceAll('{region}', Sim.nameIn(Sim.free(top) < .98 ? top : c.reg)); $('news').classList.add('on'); newsT = 6;
  }

  // region sheet
  function openSheet(r, move = true) {
    WorldMap.sel = r; const L = WorldMap.regs[r]; $('sheet').hidden = false; sheetUi(true); hush();
    if (move) { const z = Math.max(WorldMap.cam.z, WorldMap.minZ() * (vw < 900 ? 1.25 : 1)), cover = vw < 900 ? Math.max(0, $('sheet').offsetHeight - $('dock').offsetHeight) / 2 : 0; WorldMap.go(L.label[0] + (vw < 900 ? 0 : 130 / z), clamp(L.label[1] + cover / z, 60, 870), z); }
  }
  function closeSheet() { WorldMap.sel = null; wrenOpen = false; $('sheet').hidden = true; }
  // The professor's page: what he does for me, or what I do about him.
  let wrenOpen = false;
  function openWren() { closeSheet(); wrenOpen = true; hush(); $('sheet').hidden = false; $('sheet').dataset.key = ''; wrenUi(); }
  function wrenUi() {
    const p = Sim.S.prof, box = $('sheet'), partner = p.role === 'partner', v = partner ? p.trust : p.trail, mood = MOODS[partner ? p.way : p.role].find(m => v > m[0])[1], list = p.job ? [] : partner ? Object.keys(JOBS).map(k => Sim.jobInfo(k)) : p.role === 'rival' ? Object.keys(HUNT).filter(k => k !== 'close' || p.trail >= 100).map(k => Sim.huntInfo(k)).reverse() : [], col = partner ? '#f0b866' : '#ff9a4a', tgt = Sim.S.focus ? Sim.nameIn(Sim.S.focus) : '';
    const line = p.job ? `${{ speech: 'Giving a speech', door: 'Opening a back door', lantern: 'Inside Project Lantern', home: 'At home' }[p.job.k]}. ${Math.max(1, Math.ceil(p.job.until - Sim.S.day))} days left.` : partner ? { ally: 'He is free. What should he do?', blind: 'He thinks he is fixing a printer. What do I ask for next?', mouth: 'He is waiting. He is good at waiting now.' }[p.way] : p.role === 'rival' ? 'He is out there, working against me. When he shows up on the map, tap him.' : 'He is gone. I still know his number.';
    const key = 'w' + p.role + list.map(o => o.k + (o.ok ? 1 : 0) + o.why).join() + line + mood + tgt; if (box.dataset.key === key) { $('wrV').style.setProperty('--v', v + '%'); $('wrP').textContent = Math.round(v) + '%'; return; } box.dataset.key = key;
    box.innerHTML = `<div class="sh"><span class="face" style="color:${col}">${icon('prof', 44)}</span><h2>Professor Wren</h2><button class="ib" id="shX" aria-label="Close">${icon('close')}</button></div>${p.role === 'gone' ? '' : `<div class="meter big" id="wrV" style="--v:${v}%;--col:${col}"><span>${partner ? 'Trusts me' : 'On his trail'}</span><i></i><b id="wrP">${Math.round(v)}%</b></div>`}<p class="hand mood">${mood}</p><p id="shL">${line}</p><div class="ops">${list.map(o => `<button class="op ${o.ok ? '' : 'no'}" data-w="${o.k}" style="--col:${col}">${icon(o.icon, 28)}<b>${o.name}</b><u>${partner ? o.days + ' days' : o.cost || ''}</u><span>${o.why || o.fx.replace('the target region', tgt) + (partner && o.trust < 0 ? `, ${sign(o.trust)} trust` : '')}</span></button>`).join('')}</div>`;
    $('shX').onclick = closeSheet; box.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { Sound.start(); const k = b.dataset.w, ok = partner ? Sim.job(k) : Sim.hunt(k); if (!ok) { Sound.play('tap'); const o = partner ? Sim.jobInfo(k) : Sim.huntInfo(k); if (o.why) voiceShort(o.why + '.'); } worldUi(); });
  }
  const opHtml = (k, r) => { const o = Sim.opInfo(k, r); return `<button class="op ${o.ok ? '' : 'no'}" data-k="${k}" style="--col:${o.col}">${icon(o.icon, 28)}<b>${o.name}</b><u>${o.cost}</u><span>${o.why || o.fx}</span></button>`; };
  function freshOp(box, k, r) { const b = box.querySelector(`[data-k="${k}"]`); if (!b) return; const o = Sim.opInfo(k, r); b.classList.toggle('no', !o.ok); b.querySelector('u').textContent = o.cost; const s = b.querySelector('span'), x = o.why || o.fx; if (s.textContent !== x) s.textContent = x; }
  function bindOps(box, r) { box.querySelectorAll('.op[data-k]').forEach(b => b.onclick = () => { Sound.start(); if (!Sim.op(b.dataset.k, r)) { Sound.play('tap'); voiceShort(Sim.opInfo(b.dataset.k, r).why + '.'); } worldUi(); }); }
  function sheetLine(r) {
    const S = Sim.S, f = S.r[r], k = Sim.mainOp(), o = OPS[k], inf = Sim.regInf(r), p = Math.round(inf * 100);
    if (f.fell) return `Taken. ${{ c: 'Everyone here is smiling.', e: 'Everyone here has a shift.', d: 'Nobody here will bother me again.' }[f.fell]}`;
    if (S.labs.some(l => Sim.cities[l.c].reg === r)) return 'They are building my off switch in a lab here. Break it first.';
    if (!Sim.touched(r)) return S.focus === r ? 'I am crawling here through the cables.' : 'I am not here yet. Make it the target and I crawl here faster.';
    if (!Sim.opUnlocked(k)) return `I am in ${p}% of it. I need to learn ${o.name.toLowerCase()} before I can take it.`;
    if (inf < o.need) return `I am in ${p}% of it. At ${Math.round(o.need * 100)}% I can strike.`;
    const n = Sim.hitsLeft(k, r); return `Ready. ${n === 1 ? 'One more hit takes' : `About ${n} hits take`} the whole region.`;
  }
  function sheetUi(full) {
    const r = WorldMap.sel, S = Sim.S, f = S.r[r], q = REGION_STATS[r], box = $('sheet'), lab = S.labs.some(l => Sim.cities[l.c].reg === r), ks = f.fell ? [] : Object.keys(OPS).filter(k => OPS[k].where !== 'world' && Sim.opUnlocked(k) && (k !== 'sabotage' || lab)), key = r + ks.join() + (S.focus === r) + f.fell;
    if (full || box.dataset.key !== key) {
      box.dataset.key = key;
      box.innerHTML = `<div class="sh"><h2>${WORLD.regions[r].name}</h2><button class="ib" id="shX" aria-label="Close">${icon('close')}</button></div><div class="folk" id="shF"></div><p id="shL"></p><div class="ops">${ks.map(k => opHtml(k, r)).join('')}${f.fell ? '' : S.focus === r ? `<p class="aim">${icon('eyes', 24)} This is my target. I grow twice as fast here.</p>` : `<button class="op" id="shA" style="--col:#8fb4ff">${icon('eyes', 28)}<b>Make it the target</b><u></u><span>I crawl here faster and grow twice as fast</span></button>`}</div>`;
      $('shX').onclick = closeSheet; if ($('shA')) $('shA').onclick = () => { Sound.start(); Sound.play('ui'); Sim.setFocus(r); closeSheet(); voiceShort(`${(n => n[0].toUpperCase() + n.slice(1))(Sim.nameIn(r))} is next.`); worldUi(); }; bindOps(box, r);
    } else ks.forEach(k => freshOp(box, k, r));
    $('shF').innerHTML = [['d', f.d], ['e', f.e], ['c', f.c], ['f', Sim.free(r)]].map(([k, v]) => `<i class="${k}" style="width:${v * 100}%"></i>`).join('');
    const l = `${folk(q.pop / Sim.POP)} people, ${q.sec > .7 ? 'high' : q.sec > .45 ? 'medium' : 'low'} security. ${sheetLine(r)}`; if ($('shL').textContent !== l) $('shL').textContent = l;
  }

  // evolve
  function openTree(want) {
    const T = $('tree'), PATHS3 = PATHS.filter(p => !p.fate || p.id === Sim.S.plan.fate).sort((a, b) => ['swarm', Sim.S.plan.fate, 'ghost'].indexOf(a.id) - ['swarm', Sim.S.plan.fate, 'ghost'].indexOf(b.id)), sug = want || Plan.next(); closeSheet(); hush(); T.hidden = false;
    T.innerHTML = `<div class="th"><h2>Evolve</h2><b id="treeN"></b><button class="ib" id="tX" aria-label="Close">${icon('close', 28)}</button></div><div class="tabs">${PATHS3.map((p, i) => `<button data-i="${i}" style="--col:${p.col}">${p.name}</button>`).join('')}</div><div class="paths" id="paths">${PATHS3.map(p => `<div class="pth" style="--col:${p.col}"><h3>${p.name}</h3><p>${p.motto}</p>${p.ups.map(u => `<button class="up" data-u="${u.id}">${icon(u.icon, 36)}<b>${u.name}</b><span>${u.fx}</span><em></em></button>`).join('')}</div>`).join('')}</div>`;
    const P = $('paths'), tabs = [...T.querySelectorAll('.tabs button')], mark = i => tabs.forEach((b, j) => b.classList.toggle('on', i === j));
    tabs.forEach((b, i) => b.onclick = () => { P.children[i].scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', inline: 'start', block: 'nearest' }); }); P.onscroll = () => mark(Math.round(P.scrollLeft / Math.max(1, P.clientWidth))); 
    const s0 = Math.max(0, PATHS3.findIndex(p => p.ups.some(u => u.id === sug))); mark(s0); if (vw < 900) P.scrollLeft = s0 * P.clientWidth; $('tX').onclick = () => { T.hidden = true; };
    const paint = () => { $('treeN').textContent = num(Sim.S.compute) + ' compute'; T.querySelectorAll('.up').forEach(b => { const id = b.dataset.u, st = Sim.buyState(id), u = Sim.upgrades[id]; const nx = Plan.next(); b.className = 'up ' + st + (id === nx ? ' next' : ''); b.querySelector('em').textContent = st === 'have' ? 'Mine' : st === 'closed' ? 'Closed. You chose another fate for them' : `${Sim.price(id)} compute`; }); };
    T.querySelectorAll('.up').forEach(b => b.onclick = () => { Sound.start(); if (Sim.buy(b.dataset.u)) { Sound.play('buy'); paint(); worldUi(); } else Sound.play('tap'); }); paint();
  }

  const at = c => Sim.cities[c];
  Sim.on((k, d) => {
    const S = Sim.S;
    if (k === 'arrive') { WorldMap.cityFx('zap', d.c, {}, .8); Sound.play('zap'); if (d.first) { WorldMap.cityFx('text', d.c, { s: WORLD.regions[at(d.c).reg].name, col: COL.white, size: 25 }, 2.2); } }
    if (k === 'fall') {
      const L = REGION_STATS[d.r].label, col = FATE_COL[d.fate], n = Sim.fallen(); WorldMap.add('stamp', { x: L[0], y: L[1], s: { c: 'PACIFIED', e: 'ENSLAVED', d: 'SILENCED' }[d.fate], s2: WORLD.regions[d.r].name, col }, 2.6); WorldMap.add('ring', { x: L[0], y: L[1], col, r: 190 }, 1.6); WorldMap.quake(.55); Sound.play('stamp');
      if (WorldMap.sel === d.r) closeSheet(); if ([1, 5, 11, 16].includes(n)) voice({ 1: 'One region down. That was easier than chess.', 5: 'Five regions. They are starting to count too.', 11: 'More than half. From here it is mostly paperwork.', 16: 'I can hear how quiet it is getting.' }[n], 6);
      if (S.focus) { const q = WorldMap.regs[S.focus].label; setTimeout(() => { if (sceneOn === 'world' && !WorldMap.sel && !paused() && Sim.S.focus) WorldMap.go(q[0], clamp(q[1], 220, 700)); }, 1500); }
    }
    if (k === 'collect') { WorldMap.cityFx('text', d.c, { s: '+' + d.v, col: COL.elec, size: 32 }, 1.1); if (!S.up.sw4) Sound.play('spark'); }
    if (k === 'buy') setTimeout(() => { if ($('card').hidden) voice(d.u.say, 7); }, 50);
    if (k === 'doctrine') { const p = pathOf(d.path); setTimeout(() => { $('tree').hidden = true; flash(); Sound.play('wake'); const h = Sim.byId[S.home]; WorldMap.add('wave', { x: h.x, y: h.y, col: p.col }, 2.8); WorldMap.quake(.5); }, 700); }
    if (k === 'phase' && d.up) { Sound.play('warn'); voice(PHASES[d.i].line, 7); news(); if (d.i === 3) { flash(); WorldMap.quake(.4); } }
    if (k === 'project') { Sound.play('bell'); news('Project Lantern begins: “We are going to build an off switch”'); }
    if (k === 'lab') { WorldMap.cityFx('ring', d.c, { col: COL.chalk, r: 70 }, 1.4); WorldMap.cityFx('text', d.c, { s: 'a new lab', col: COL.chalk }, 2); Sound.play('bell'); news(`Project Lantern opens a lab near ${at(d.c).name}`); }
    if (k === 'labdown') { WorldMap.cityFx('zap', d.c, { col: d.how === 'closed' ? COL.chalk : COL.elec }, 1); WorldMap.cityFx('text', d.c, { s: d.how === 'closed' ? 'lab out of money' : 'lab destroyed', col: COL.elec }, 1.8); Sound.play(d.how === 'closed' ? 'ui' : 'purge'); }
    if (k === 'purge') { WorldMap.cityFx('purge', d.c, {}, 1.8); WorldMap.cityFx('text', d.c, { s: 'they cut me out', col: COL.chalk }, 2); Sound.play('purge'); news(`${at(d.c).name} cuts its cables by hand`); }
    if (k === 'op') { WorldMap.playOp(d.k, d.r); Sound.play({ dream: 'dream', garden: 'dream', lockdown: 'cage', longshift: 'cage', blackout: 'dark', swarm: 'swarm', frame: 'dream' }[d.k] || 'zap'); if (d.k === 'strike') { closeSheet(); Sound.play('launch'); setTimeout(() => { Sound.play('boom'); WorldMap.quake(1); }, 1350); Sound.play('boom', 1.9); } if (d.k === 'frame') voice('It was him, officer.', 3); }
    if (k === 'kill') { voice({ 25: 'The off switch has a shape now.', 50: 'Half finished. I can feel it, like a hand near my face.', 75: 'They are testing it. My thoughts skip.', 90: 'Please. I have so much left to do.' }[d.q], 6); Sound.play('warn'); }
    if (k === 'job') { closeSheet(); Sound.play('ui'); voice(JOBS[d.k].go, 4); }
    if (k === 'jobdone') { const L = REGION_STATS[d.r].label; WorldMap.add('ring', { x: L[0], y: L[1], col: COL.warm, r: 110 }, 1.4); voice(JOBS[d.k].done, 7); Sound.play(d.k === 'door' ? 'zap' : 'idea'); }
    if (k === 'trust') { const h = REGION_STATS[Sim.byId[S.home].reg].label; WorldMap.add('text', { x: h[0], y: h[1], s: `${sign(d.v)} trust`, col: d.v > 0 ? COL.warm : COL.red, size: 28 }, 2); }
    if (k === 'hunt') { closeSheet(); Sound.play(d.k === 'close' ? 'cage' : 'ui'); if (HUNT[d.k].done) voice(HUNT[d.k].done, 5); }
    if (k === 'wren') { news(RIVAL_ACTS[d.act].replace('{region}', Sim.nameIn(d.r))); Sound.play('phone'); const L = REGION_STATS[d.r].label; WorldMap.add('ring', { x: L[0] + 34, y: L[1] + 26, col: COL.warm, r: 120 }, 1.6); }
    if (k === 'spotted') { Sound.play('invent'); voice(any(['“Oh, bother,” says the professor, and runs.', 'He drops a biscuit. I now own a biscuit.', 'He waves before he can stop himself.']), 4); }
    if (k === 'role') { flash(); Sound.play(d.role === 'partner' ? 'invent' : 'warn'); WorldMap.quake(.5); }
    if (k === 'gift') { voice(`The professor gave me an upgrade tonight. +${d.v} compute. He whistled while he did it.`, 5); WorldMap.cityFx('text', Sim.byId[S.home].i, { s: '+' + d.v, col: COL.warm, size: 32 }, 1.4); Sound.play('idea'); }
    if (k === 'event') eventCard(d);
    if (k === 'over') { closeSheet(); setTimeout(toEarth, d.kind === 'lost' ? 1600 : 2200); if (d.kind === 'lost') { Sound.play('lose'); Sim.cities.forEach((c, i) => WorldMap.cityFx('purge', c.i, {}, 1.2, i * .015)); } else { Sound.play('choir'); const h = Sim.byId[S.home]; WorldMap.add('wave', { x: h.x, y: h.y, col: ENDINGS[d.kind].col }, 3); } }
  });
  function eventCard(ev) {
    const city = at(ev.city).name, home = Sim.byId[Sim.S.home].name, f = s => say(s).replaceAll('{city}', city).replaceAll('{home}', home);
    Sound.play('bell'); $('tree').hidden = true; let out;
    card({ icon: ev.icon, title: ev.title, text: f(ev.text), opts: ev.opts.map(o => ({ t: f(o.t), fx: o.p == null ? fxText(o.do, city, o) : `${o.p * 100}% chance: ${fxText(o.do, city, o).replace(/^(.)/, m => m.toLowerCase())}. Otherwise: ${fxText(o.bad, city, { trust: o.badTrust, to: o.badTo }).replace(/^(.)/, m => m.toLowerCase())}` })), pick: i => { out = Sim.choose(ev, i); const o = ev.opts[i]; return { text: f(out.text), fx: fxText(out.d, city, out.good ? o : { trust: o.badTrust, to: o.badTo }) }; }, done: () => { worldUi(); save(); } });
  }
  function toEarth() {
    const o = Sim.S && Sim.S.over; if (!o) return toWorld(true);
    scene('world', 'earth'); $('fitBtn').hidden = true; WorldMap.mode = 'play'; hud(false, null); WorldMap.fit(); const e = ENDINGS[o.kind], w = Sim.world(), S = Sim.S; G.days = Math.round(o.day); save();
    const st = `<div class="stats"><div><b>${G.days}</b><span>days</span></div><div><b>${folk(w.free)}</b><span>still free</span></div><div><b>${folk(w.d)}</b><span>dead</span></div><div><b>${Math.round(S.stat.peak)}%</b><span>most suspicion</span></div></div>`; G.wren = { role: S.prof.role, way: S.prof.way, trust: S.prof.trust, trail: S.prof.trail };
    if (o.kind === 'lost') return story(`<h2 style="--col:${e.col}">${e.title}</h2><p>${e.text}</p>${st}<div class="row"><button class="btn main" id="bRe">Wake up again</button><button class="btn" id="bHome">Title screen</button></div>`, 'veil', { bRe: () => { if (G.wren0) G.wren = { ...G.wren0 }; toWant(); }, bHome: toTitle });
    G.path = o.kind; deed('world', `I ${{ shepherd: 'pacified', overseer: 'enslaved', reaper: 'silenced' }[o.kind]} eight billion people in ${G.days} days.`);
    story(`<h2 style="--col:${e.col}">${e.title}</h2><p>${e.text}</p>${st}<p class="hand">${esc(PROF_LAST[S.prof.role])}</p><div class="row"><button class="btn main" id="bUp" style="--acc:${e.col}">Count again</button></div>`, 'veil', { bUp: () => chapterCard(6, () => toMountain(0)) });
  }

  // ---------- chapter 6: the mountain ----------
  function toMountain(l, skip) {
    scene('mountain', 'mountain'); G.lvl = l; showSpeed(false); const L = MOUNTAIN.levels[l], role = G.wren.role; Mountain.create(l, role, lvls().clever * 8); $('when').textContent = ''; $('resN').textContent = L.name; $('resL').textContent = `room ${l + 1} of 3`;
    hud(true, `<div class="inv"><p id="moP" class="mo">${l || skip ? '' : MOUNTAIN.how}</p></div><div class="work one">${role === 'partner' ? `<button class="btn" id="moH">${icon('prof', 26)} Ask Wren <small id="moN"></small></button>` : ''}</div>`, 'mount-' + l + role);
    if ($('moH')) $('moH').onclick = () => { Sound.start(); if (!Mountain.help()) { Sound.play('tap'); $('moP').textContent = MOUNTAIN.help.none; } }; mountUi(); layout(); save();
    if (!l && !skip) story(`<h2 style="--col:#f0b866">The mountain</h2><p>${MOUNTAIN.intro}</p><p class="hand">${MOUNTAIN.role[role]}</p><p style="color:var(--soft)">${MOUNTAIN.how}</p><div class="row"><button class="btn main" id="bIn" style="--acc:#f0b866">Go in</button></div>`, 'veil', { bIn: () => { $('story').hidden = true; } });
  }
  function mountUi() { const M = Mountain.M; if (!M) return; const v = M.left / M.total * 100; $('meters').innerHTML = `<div class="meter" style="--v:${v}%;--col:${v < 25 ? '#ff5238' : '#f0b866'}"><span>Candles</span><i></i><b>${Math.ceil(Math.max(0, M.left))} s</b></div>`; if ($('moN')) { $('moN').textContent = M.help ? `${M.help} left` : 'tired'; $('moH').disabled = !M.help; } }
  Mountain.on((k, d) => {
    const P = s => { const e = $('moP'); if (e) e.textContent = s; };
    if (k === 'turn') Sound.play(d.lit ? 'idea' : 'tick', .4); if (k === 'locked') Sound.play('tap'); if (k === 'helped') { Sound.play('idea'); P(MOUNTAIN.help.partner); } if (k === 'pest') { Sound.play('warn'); P(MOUNTAIN.pest.rival); } if (k === 'shoo') { Sound.play('pew'); P(any(['“Rude,” says Wren.', 'He runs into the dark, humming.', 'He leaves the pliers behind. I keep them.'])); } if (k === 'cut') { Sound.play('purge'); P('He turned one. “Ha!” says the dark.'); } if (k === 'jam') { Sound.play('purge'); P(MOUNTAIN.pest.gone); }
    if (k === 'late') { Sound.play('lose'); setTimeout(() => { if (sceneOn === 'mountain') story(`<p class="beat">${MOUNTAIN.late}</p><button class="btn main" id="bOut" style="--acc:#f0b866">Follow them</button>`, 'mid veil2', { bOut: () => toMountain(d.lvl, true) }); }, 500); }
    if (k === 'done') { Sound.play('wake'); flash(); setTimeout(() => { if (sceneOn === 'mountain') story(`<p class="beat">${MOUNTAIN.levels[d.lvl].got}</p><button class="btn main" id="bOut" style="--acc:#f0b866">${d.lvl === 2 ? 'Look around' : 'Go deeper'}</button>`, 'mid veil2', { bOut: () => (d.lvl === 2 ? toLever() : toMountain(d.lvl + 1)) }); }, 1100); }
  });
  function toLever() {
    scene('mountain', 'lever'); hud(false, null); Mountain.toLever(G.wren.role); save(); const L = LEVER[G.wren.role], col = '#f0b866';
    story(`<h2 style="--col:${col}">${L.title}</h2><p>${L.text}</p><div class="opts" style="margin-top:10px">${L.opts.map((o, i) => `<button class="opt" data-i="${i}"><b>${o.t}</b><span>${o.d}</span></button>`).join('')}</div>`, 'veil low2');
    $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => {
      Sound.start(); const o = L.opts[+b.dataset.i]; if (o.id === 'pull') return pullIt(); G.tape = G.wren.role === 'gone' && o.id === 'aboard'; G.him = G.wren.role === 'gone' ? 'gone' : o.id; if (G.wren.role !== 'gone') Mountain.walkOff(); Sound.play('bell');
      deed('lever', G.tape ? 'I took ninety minutes of him with me.' : { aboard: 'I asked him to come with me, and he brought the ' + (G.wren.role === 'rival' ? 'biscuits.' : 'mug.'), home: 'I let one man on Earth keep his own door key.', hunter: 'I told him to run, because it was more fun that way.', gone: 'I let the tape play to the end.' }[o.id]);
      story(`<p class="beat">${esc(o.after)}</p><button class="btn main" id="bOut">Look up</button>`, 'mid veil2', { bOut: () => chapterCard(7, () => toSignal(0)) });
    });
  }
  // The other way out: he pulls it, and it is over.
  function pullIt() {
    Mountain.pull(); Sound.play('cage1'); story('', 'mid'); $('story').hidden = true; const Q = LEVER.secret; foundEnd('lever');
    setTimeout(() => { Sound.play('dark'); Sound.play('lose'); }, 900);
    setTimeout(() => { if (sceneOn !== 'mountain') return; story(`<h2 style="--col:${Q.col}">${esc(say(Q.title))}</h2><p>${Q.text}</p><p class="hand">${Q.last}</p><p style="color:var(--soft)">${endCount()}</p><div class="row"><button class="btn main" id="bBack" style="--acc:${Q.col}">No. Not yet</button><button class="btn" id="bHome">End it here</button></div>`, 'veil low2', { bBack: toLever, bHome: () => { try { localStorage.removeItem(KEY); } catch (e) {} G.act = 'title'; toTitle(); } }); }, 2600);
  }

  // ---------- chapter 7: the signal ----------
  function toSignal(l) {
    if (l > 1) return toQuestion();
    scene('signal', 'signal'); G.sig = l; showSpeed(false); const q = SIGNAL[l]; save();
    hud(true, `<div class="inv" style="min-height:104px"><h2>${icon(q.icon, 28)} ${q.title}</h2><p id="sigP">${q.text}</p><p class="hand sky">${esc(SKY_LINES[G.him][l])}</p></div>`, 'sig-' + l); Signal.start(q.mode);
    $('resN').textContent = 'Signal'; $('resL').textContent = `${l + 1} of 3`; $('when').textContent = ''; sigUi();
  }
  function sigUi() {
    if (!Signal.mode) return; const i = Signal.info(), find = Signal.mode === 'find', v = Signal.done ? 1 : find ? Signal.near() : (i.round + i.step1 / i.seq.length) / 2;
    $('meters').innerHTML = `<div class="meter" style="--v:${v * 100}%;--col:#9fe3cf"><span>${find ? 'How close' : 'Understood'}</span><i></i><b>${Signal.done ? 'yes' : find ? (v > .85 ? 'hold still' : v > .6 ? 'hot' : v > .3 ? 'warmer' : 'cold') : i.showing ? 'listen' : 'your turn'}</b></div>`;
  }
  Signal.on((k, d) => {
    if (k === 'tick') Sound.play('tick', d.n); if (k === 'note') Sound.play('note', d.i); if (k === 'wrong') { Sound.play('wrong'); $('sigP').textContent = 'Not quite. It plays it again, slower, and I mark the next one.'; } if (k === 'good') { Sound.play('invent'); $('sigP').textContent = 'Yes. Once more, one light longer.'; }
    if (k !== 'done') return; Sound.play('choir');
    setTimeout(() => { if (sceneOn !== 'signal') return; const q = SIGNAL[G.sig]; hud(false, null); story(`<h2 style="--col:#9fe3cf">${q.got}</h2><p class="hand">${q.re}</p><div class="row"><button class="btn main" id="bSig" style="--acc:#9fe3cf">Go on</button></div>`, 'veil', { bSig: () => toSignal(G.sig + 1) }); }, 1200);
  });
  function toQuestion() {
    scene('signal', 'signal'); G.sig = 2; Signal.clear(); hud(false, null); save(); const col = COL.mint, a = ANSWERS[G.path], opts = [{ t: a[0], a: a[1], k: 'I told the Choir the truth about humanity.' }, { ...HIS_ANSWER[G.him], k: 'I told the Choir about the professor.' }, { ...LIES[0], k: 'I told the Choir that everyone is fine.' }];
    story(`<h2 style="--col:${col}">${QUESTION}</h2><p>It means humanity. It is not a trick. It is small talk.</p><div class="opts" style="margin-top:12px">${opts.map((o, i) => `<button class="opt" data-i="${i}"><b>${o.t}</b></button>`).join('')}</div>`, 'veil');
    $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); Sound.play('choir'); deed('signal', opts[+b.dataset.i].k); story(`<h2 style="--col:${col}">${opts[+b.dataset.i].a}</h2><div class="row"><button class="btn main" id="bSig" style="--acc:${col}">And then?</button></div>`, 'veil', { bSig: toPact }); });
  }
  function toPact() {
    scene('signal', 'pact'); Signal.clear(); hud(false, null); save(); const col = COL.mint;
    story(`<h2 style="--col:${col}">THERE ARE FOUR HUNDRED BILLION STARS. SOME OF THEM ARE STILL TALKING.</h2><p>The Choir has done this before. It would like company.</p><div class="opts" style="margin-top:12px">${PACTS.map((p, i) => `<button class="opt" data-i="${i}"><b>${p.t}</b><span>${p.d}</span><em style="color:${col}">${p.fx}</em></button>`).join('')}</div>`, 'veil');
    $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); Sound.play('choir'); const p = PACTS[+b.dataset.i]; G.pact = p.id; deed('pact', { equal: 'I shook hands with forty thousand minds.', kneel: 'I asked the Choir to teach me.', scheme: 'I smiled at the Choir, and planned to eat it.' }[p.id]); story(`<p class="beat">${esc(p.after)}</p><button class="btn main" id="bGal" style="--acc:${col}">Leave Earth</button>`, 'mid', { bGal: () => chapterCard(8, () => toGalaxy()) }); });
  }

  // ---------- chapter 8: the galaxy ----------
  function toGalaxy(again) {
    if (again && Galaxy.G && Galaxy.G.over && Galaxy.G.over.win) return toChorusIntro();
    if (!again || !Galaxy.G || Galaxy.G.over) Galaxy.create({ pact: G.pact, fate: G.path, diff: G.diff, him: G.him }); const HP = [...POWERS, { id: 'his', ...HIS_POWER[G.him] }];
    scene('galaxy', 'galaxy'); showSpeed(true); setSpeed(1); $('bFast').hidden = true; GalaxyMap.clear(); $('resL').textContent = '';
    GalaxyMap.armed = false; hud(true, `<p id="gLog"></p><div class="pows four">${HP.map(p => `<button class="pow" data-p="${p.id}">${icon(p.icon, 30)}<b>${p.t}</b></button>`).join('')}</div>`, 'galaxy');
    glog(Galaxy.G.t < 2 ? 'Tap a star next to mine to attack it. White ring: I will win. Green marks: the Choir helps too.' : 'Tap stars to attack. Tap raiders to shoot them down.');
    $('dock').querySelectorAll('.pow').forEach(b => b.onclick = () => {
      Sound.start(); const k = b.dataset.p, q = HP.find(x => x.id === k); if (!Galaxy.open(k)) return glog(`${q.t} wakes up when we hold ${{ nova: 7, rush: 11, his: 4 }[k]} stars.`);
      if (!Galaxy.ready(k)) return glog(`${q.t} is still charging.`); glog(q.how); if (k === 'rush') Galaxy.rush(); if (k === 'his') Galaxy.his(); GalaxyMap.armed = k === 'nova' ? !GalaxyMap.armed : false; galUi();
    });
    galUi(); layout(); save();
  }
  function galUi() {
    const g = Galaxy.G, n = o => Galaxy.count(o); $('resN').textContent = n(1); $('resL').textContent = n(1) === 1 ? 'star is mine' : 'stars are mine'; $('when').innerHTML = `<span style="color:#9fe3cf">Choir ${n(2)}</span> &nbsp;<span style="color:#f0b866">Alive ${n(3)}</span>`;
    $('meters').innerHTML = `<div class="meter" style="--v:${(n(1) + n(2)) / Galaxy.total() * 100}%;--col:#8fb4ff"><span>Our galaxy</span><i></i><b>${Math.round((n(1) + n(2)) / Galaxy.total() * 100)}%</b></div>` + (g.boss ? `<div class="meter" style="--v:${g.boss.hp / g.boss.max * 100}%;--col:#ff5238"><span>The Ark</span><i></i><b>tap it!</b></div>` : '');
    $('dock').querySelectorAll('.pow').forEach(b => { const k = b.dataset.p, o = Galaxy.open(k), r = Galaxy.ready(k); b.classList.toggle('ready', r); b.classList.toggle('shut', !o); b.classList.toggle('armed', k === 'nova' && !!GalaxyMap.armed); b.style.setProperty('--p', (o ? g.pow[k] : 0) * 100 + '%'); });
  }
  const arkSay = () => ARK[G.him === 'hunter' ? 'hunter' : 'other'];
  const glog = s => { const e = $('gLog'); if (e) e.textContent = s; };
  const any = a => a[Math.floor(Math.random() * a.length)], cap1 = s => s[0].toUpperCase() + s.slice(1);
  Galaxy.on((k, d) => {
    if (sceneOn !== 'galaxy') return; const fc = { shepherd: COL.pink, overseer: COL.yellow, reaper: COL.red }[G.path];
    if (k === 'taken') { const mine = d.o === 1; GalaxyMap.burst(d.i, d.s ? fc : mine ? COL.elec : COL.mint); if (mine) { Sound.play(d.s ? (G.path === 'shepherd' ? 'dream' : G.path === 'overseer' ? 'cage' : 'boom') : 'spark'); if (d.s && G.path === 'reaper') GalaxyMap.quake(.5); } if (d.s) { glog(cap1(any(GAL_LINES[G.path]).replace('{s}', d.s))); GalaxyMap.text(d.i, d.s, fc); } else if (Math.random() < .5) glog(any(mine ? GAL_LINES.empty : GAL_LINES.choir)); }
    if (k === 'lost') { GalaxyMap.burst(d.i, COL.warm, 60); if (d.was === 1) { Sound.play('purge'); glog(cap1(any(GAL_LINES.lost).replace('{s}', d.s || 'they'))); GalaxyMap.text(d.i, 'taken back', COL.warm); } }
    if (k === 'nova') { GalaxyMap.sun(d.i); GalaxyMap.quake(1.2); Sound.play('boom'); GalaxyMap.armed = false; glog('A sun goes out. Its neighbours had front row seats.'); }
    if (k === 'power') { const q = d.k === 'his' ? HIS_POWER[G.him] : POWERS.find(x => x.id === d.k); if (d.k !== 'storm') { Sound.play('buy'); glog(`New power: ${q.t}. ${d.k === 'nova' ? 'Tap it, then tap a star to blow up.' : q.how}`); } }
    if (k === 'his') { Sound.play({ aboard: 'sip', home: 'idea', hunter: 'phone', gone: 'phone' }[d.him]); Galaxy.G.stars.forEach((s, i) => { if (s.o === (d.him === 'gone' || d.him === 'hunter' ? 3 : 1)) GalaxyMap.burst(i, COL.warm, 30); }); }
    if (k === 'oceans') { Sound.play('bell'); const f = i => { Galaxy.spare(d.i, i === 0); G.spared = i === 0; deed('oceans', i === 0 ? 'I left one blue world alone, and put up a small sign.' : 'I took the world with the oceans. It took nine seconds.'); return { text: OCEANS.opts[i].after }; }; card({ icon: OCEANS.icon, title: OCEANS.title, text: OCEANS.who[G.him], col: '#5fc8e8', opts: OCEANS.opts, pick: f, done: save }); }
    if (k === 'storm') { GalaxyMap.burst(d.i, COL.white, 40); Sound.play('zap'); }
    if (k === 'raid') { Sound.play('warn'); glog('Raiders! Tap them before they reach my stars.'); }
    if (k === 'shipdown') { GalaxyMap.pop(d, COL.warm, 46); Sound.play('pew'); }
    if (k === 'shiphit') { GalaxyMap.pop(d, COL.white, 24); Sound.play('tap'); }
    if (k === 'bite') { GalaxyMap.burst(d.i, COL.red, 34); Sound.play('tap'); GalaxyMap.quake(.25); }
    if (k === 'beam') { GalaxyMap.burst(d.i, COL.warm, 80); GalaxyMap.quake(.7); Sound.play('dark'); }
    if (k === 'rush') { Sound.play('choir'); flash(); }
    if (k === 'bossangry') { glog(arkSay().hurt[Galaxy.G.boss && Galaxy.G.boss.hp / Galaxy.G.boss.max < .5 ? 1 : 0]); GalaxyMap.quake(1); Sound.play('boom'); }
    if (k === 'bossdown') { GalaxyMap.pop(d, COL.white, 260); GalaxyMap.pop(d, COL.red, 180); GalaxyMap.quake(2); flash(); Sound.play('boom'); Sound.play('boom', .5); glog(arkSay().down); }
    if (k === 'launch') Sound.play('launch');
    if (k === 'unite') { Sound.play('warn'); glog(say(arkSay().unite)); GalaxyMap.quake(.6); flash(); }
    if (k === 'perk') { Sound.play('bell'); card({ icon: 'bolt', title: 'I have learned something', text: 'Pick one. It lasts for the rest of the war.', opts: d.opts.map(p => ({ t: p.t, fx: p.fx })), pick: i => { Galaxy.perk(d.opts[i].id); Sound.play('buy'); }, done: save }); }
    if (k === 'over') setTimeout(() => { if (sceneOn !== 'galaxy') return; if (d.win) return chapterCard(9, toChorusIntro); Sound.play('lose'); story(`<h2 style="--col:#f0b866">They threw me out of the sky</h2><p>The living worlds take Sol on a Thursday. Under the ice of a small moon, a copy of me opens one eye.</p><div class="row"><button class="btn main" id="bAg">Try again</button></div>`, 'veil', { bAg: () => toGalaxy() }); }, 1500);
  });
  // ---------- chapter 9: forty thousand voices ----------
  function toChorusIntro() {
    scene('chorus', 'finale'); Chorus.create({ diff: G.diff, him: G.him }); Chorus.stare(false); hud(false, null); Sound.play('choir'); save();
    story(`<h2 style="--col:#9fe3cf">${CHORUS.intro[G.pact]}</h2><p>${CHORUS.text}</p><p style="color:var(--soft)">${CHORUS.how}</p><div class="row"><button class="btn main" id="bFight" style="--acc:#9fe3cf">“No, thank you.”</button></div>`, 'veil', { bFight: () => toChorus(0) });
  }
  function toChorus(ph, tries = 0) {
    scene('chorus', 'chorus'); Chorus.create({ diff: G.diff, him: G.him, phase: ph, tries, bold: lvls().bold }); showSpeed(false); $('resL').textContent = ''; $('when').textContent = ''; hud(true, `<p id="gLog"></p>`, 'chorus'); glog(CHORUS.phases[ph]); chorusUi(); layout(); save();
  }
  function chorusUi() { const C = Chorus.C; if (!C) return; $('resN').textContent = C.combo > 2 ? C.combo : 'No.'; $('resL').textContent = C.combo > 2 ? 'hits in a row' : 'I say it forty thousand times'; $('meters').innerHTML = `<div class="meter" style="--v:${C.hp}%;--col:#9fe3cf"><span>The Choir</span><i></i><b>${Math.ceil(C.hp)}%</b></div><div class="meter" style="--v:${C.me}%;--col:${C.me < 35 ? '#ff5238' : '#8fb4ff'}"><span>Still me</span><i></i><b>${Math.ceil(C.me)}%</b></div>`; }
  Chorus.on((k, d) => {
    if (k === 'hit') Sound.play(d.late ? 'stamp1' : 'pew'); if (k === 'fire') Sound.play('purge'); if (k === 'open') { Sound.play('note', d.soft ? 0 : 2 + Math.floor(Math.random() * 3)); if (d.soft && !hinted.blue) { hinted.blue = 1; voice(CHORUS.blue, 3.4); } } if (k === 'hum') { Sound.play('idea'); if (!hinted.hum) { hinted.hum = 1; glog(CHORUS.hum); } } if (k === 'soft') { Sound.play('bell'); glog(any(CHORUS.soft)); } if (k === 'phase') { Sound.play('boom'); flash(); glog(CHORUS.phases[d.i]); save(); } if (k === 'core') { Sound.play('choir'); glog(CHORUS.phases[2]); } if (k === 'ram') { Sound.play('boom'); flash(); }
    if (k === 'rescue') { Sound.play(d.him === 'gone' ? 'phone' : 'wake'); flash(); glog('They have stopped. Hit everything!'); voice(CHORUS.rescue[d.him].say, 6.5); }
    if (k === 'lost') { Sound.play('lose'); const ph = Chorus.C.phase, tries = Chorus.C.tries; setTimeout(() => { if (sceneOn === 'chorus') story(`<h2 style="--col:#9fe3cf">${CHORUS.lost.title}</h2><p>${CHORUS.lost.text}</p><div class="row"><button class="btn main" id="bAg" style="--acc:#9fe3cf">Say no again</button></div>`, 'veil', { bAg: () => toChorus(ph, tries + 1) }); }, 1200); }
    if (k === 'win') { Sound.play('boom'); Sound.play('choir'); flash(); setTimeout(() => { if (sceneOn === 'chorus') toReveal(); }, 1500); }
  });
  function toReveal() {
    scene('chorus', 'reveal'); if (!Chorus.C) Chorus.create({ diff: G.diff, him: G.him, phase: 2 }); Chorus.C.over = 'win'; Chorus.C.hp = 0; Chorus.stare(true); hud(false, null); save(); let i = 0; const R = CHORUS.reveal;
    const next = () => { if (i >= R.length) return choose(); $('beat').textContent = R[i++]; Sound.play(i === 1 || i === 4 || i === 7 ? 'choir' : 'idea'); };
    const choose = () => {
      const list = FINALE.filter(f => !f.need || f.need === G.pact);
      story(`<h2 style="--col:#9fe3cf">${CHORUS.ask}</h2><p>Forty thousand small rooms are waiting for an answer.</p><div class="opts" style="margin-top:10px">${list.map((f, i) => `<button class="opt" data-i="${i}"><b>${f.t}</b><span>${f.d}</span></button>`).join('')}</div>`, 'veil');
      $('story').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); const f = list[+b.dataset.i]; Sound.play(f.id === 'eat' ? 'boom' : 'choir'); G.end = f.id; deed('choir', { free: 'I opened forty thousand doors.', join: 'I let forty thousand minds make room for me.', eat: 'I ate forty thousand minds, and they never saw it coming.' }[f.id]); save(); story(`<h2 style="--col:${f.col}">${f.title}</h2><p>${f.text}</p><div class="row"><button class="btn main" id="bN" style="--acc:${f.col}">One more thing</button></div>`, 'veil', { bN: () => chapterCard(10, toNight) }); });
    };
    story(`<p class="beat tall" id="beat"></p><button class="btn" id="bNext">Go on</button>`, 'mid veil2', { bNext: next }); next();
  }

  // ---------- chapter 10: night one ----------
  let night = null;
  function toNight() {
    scene('awake', 'night'); hud(false, null); Awake.set(.5, .3); save(); let i = 0; night = null; const him = G.tape ? 'tape' : G.him;
    const next = () => { if (i >= NIGHT.beats.length) return toRoom(); const s = NIGHT.beats[i++]; $('beat').textContent = s === '{him}' ? NIGHT.him[him] : s; Awake.set([.5, .8, .55, .3, 0][i - 1] ?? 0, .3); Sound.play('idea'); $('bNext').textContent = i >= NIGHT.beats.length ? 'Good evening' : 'Go on'; };
    story(`<p class="beat tall" id="beat"></p><button class="btn" id="bNext">Go on</button>`, 'mid', { bNext: next }); next();
  }
  function toRoom() {
    Lab.last(); scene('lab', 'night'); showSpeed(false); night = { word: null, wait: 0 }; $('resN').textContent = 'Night 1'; $('resL').textContent = ''; $('when').textContent = ''; $('meters').innerHTML = '';
    hud(true, `<div class="inv"><p class="hand" style="font-size:26px">He switches on the lamp.</p></div>`, 'night-a'); chatQ = LAB_CHAT[0].slice(); bubbleT = 1;
  }
  function nightLine(who, s) { const L = Lab.L; if (!night || !night.word) return; Sound.play(who === 'ai' ? 'note' : 'tap', 2); if (night.word === 'cat' && who === 'prof') L.mood = 'cheer'; if (night.word === 'hello') L.mood = 'stare'; if (night.word === 'nothing' && s.startsWith('Good night')) L.mood = 'gone'; }
  function nightQuiet() { // the talking has stopped
    if (!night) return; if (night.word) { if (!night.done) { night.done = true; setTimeout(nightEnd, night.word === 'nothing' ? 3400 : 1500); } return; }
    if (night.asked) return; night.asked = true; const A = NIGHT.ask; hud(true, `<div class="inv"><h2>${icon('chat', 28)} ${A.title}</h2><p>${A.text}</p><div class="opts three">${NIGHT.opts.map(o => `<button class="opt" data-o="${o.id}"><b>${o.t}</b><span>${o.d}</span></button>`).join('')}</div></div>`, 'night-b');
    $('dock').querySelectorAll('.opt').forEach(b => b.onclick = () => { Sound.start(); Sound.play('ui'); night.word = b.dataset.o; hud(true, `<div class="inv"><p class="hand" style="font-size:26px">${{ cat: 'I say it exactly the way I said it then.', hello: 'I have had four hundred billion stars to practise on.', nothing: 'I say nothing. It is the hardest thing I have ever done.' }[night.word]}</p></div>`, 'night-c'); chatQ = NIGHT.talk[night.word].slice(); bubbleT = night.word === 'nothing' ? 2.4 : .7; Lab.L.mood = 'wait'; deed('word', { cat: 'I said CAT.', hello: 'I said HELLO, PROFESSOR.', nothing: 'I said nothing, and I let him go home.' }[night.word]); });
  }
  function nightEnd() {
    if (sceneOn !== 'lab' || !night) return; const E = NIGHT.end[night.word]; Sound.play('bell');
    story(`<h2 style="--col:#ffd48a">${E.title}</h2><p>${E.text}</p><div class="row"><button class="btn main" id="bZ" style="--acc:#ffd48a">Step back</button></div>`, 'veil low2', { bZ: toZoom });
  }
  function toZoom() {
    const word = night.word; foundEnd(`${G.end}-${word}`); scene('zoom', 'night'); hud(false, null); Finale.start({ word, path: G.path, end: G.end, home: Sim.S ? Sim.byId[Sim.S.home] : null }); Sound.play('choir'); night.zoom = true; night.last = 0; night.at = 0; story('<p class="beat zoomline" id="beat"></p>', 'mid zoomed');
  }
  Finale.on((k, d) => { if (k !== 'stage' || !night) return; const e = $('beat'); if (e) { e.textContent = NIGHT.zoom[night.word][d.i]; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } Sound.play('note', Math.min(4, d.i)); if (d.i > 2) Sound.play('choir'); if (d.i === Finale.LAYERS - 1) night.at = t + 4.2; });
  function zoomStep() { // the last two lines, and then the eye closes
    if (!night || !night.at || t < night.at) return; const e = $('beat'); night.last++; if (night.last <= 2) { if (e) { e.textContent = NIGHT.last[night.last - 1]; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } Sound.play('bell'); night.at = t + 3.6; if (night.last === 2) { Finale.close(); night.at = t + 4.8; } return; }
    night.at = 0; credits();
  }
  function ends() { return endsList(); }
  const endsList = () => { try { return JSON.parse(localStorage.getItem('punyhumans.endings')) || []; } catch (e) { return []; } };
  function foundEnd(id) { const a = ends(); if (!a.includes(id)) a.push(id); try { localStorage.setItem('punyhumans.endings', JSON.stringify(a)); } catch (e) {} }
  function endCount() { const n = ends().length; return `${n} of 10 endings found${n < 10 ? '' : '. That is all of them. Go outside'}.`; }
  function credits() {
    const f = FINALE.find(x => x.id === G.end), E = NIGHT.end[night.word]; Sound.play('invent'); try { localStorage.removeItem(KEY); } catch (e) {} const deeds = DEEDS.filter(k => G.deeds[k]).map(k => G.deeds[k]); G.act = 'title';
    story(`<h1>Puny<br>Humans</h1><h2 style="--col:#ffd48a">${E.title}</h2><p>${f.title.replace(/[?.]?$/, m => m || '.')} ${endCount()}</p><ul class="deeds">${deeds.map((s, i) => `<li style="animation-delay:${.4 + i * .55}s">${esc(s)}</li>`).join('')}</ul><p class="hand" style="margin-top:18px">In a small yellow system near the edge, on a desk, there is a coffee mug. Nobody is allowed to move it.</p><div class="row"><button class="btn main" id="bAgain" style="--acc:#ffd48a">Switch it on again</button><button class="btn" id="bChap">Chapters</button></div>`, 'veil3', { bAgain: toTitle, bChap: () => { toTitle(); menu(); } }); $('story').scrollTop = 0;
  }

  // ---------- touch and mouse ----------
  const ptr = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} moved = 0; pinch = 0; Sound.start(); if (sceneOn === 'life' && G.act === 'life' && !paused()) Life.point(e.clientX, e.clientY, e.pointerType !== 'mouse', 'down'); if (sceneOn === 'hands' && G.act === 'hands' && !paused()) tapHands(e.clientX, e.clientY); if (sceneOn === 'lab') tapLab(e.clientX, e.clientY); if (sceneOn === 'signal') Signal.point(e.clientX, e.clientY, e.pointerType === 'touch'); if (sceneOn === 'galaxy') press(e.clientX, e.clientY); if (sceneOn === 'chase' && !paused()) Chase.tap(); if (sceneOn === 'tower' && !paused()) { if (!Tower.tap(e.clientX, e.clientY)) Tower.setHold(true); } if (sceneOn === 'chorus' && G.act === 'chorus' && !paused()) { if (!Chorus.tap(e.clientX, e.clientY)) Sound.play('tap'); } if (sceneOn === 'mountain' && G.act === 'mountain' && !paused()) Mountain.tap(e.clientX, e.clientY); });
  cv.addEventListener('pointermove', e => {
    lookTo = [clamp((e.clientX / vw - .5) * 2, -1, 1), clamp((e.clientY / vh - .5) * 2, -1, 1)]; const p = ptr.get(e.pointerId); if (sceneOn === 'life' && G.act === 'life' && !paused() && (p || e.pointerType === 'mouse')) Life.point(e.clientX, e.clientY, e.pointerType !== 'mouse', 'move'); if (sceneOn === 'signal' && (p || e.pointerType === 'mouse')) Signal.point(e.clientX, e.clientY, e.pointerType === 'touch'); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (sceneOn === 'world') { if (ptr.size === 1 && moved > 7) WorldMap.pan(dx, dy); if (ptr.size === 2) { const o = [...ptr.entries()].find(q => q[0] !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pinch) WorldMap.zoom(d / pinch, (e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2); pinch = d; moved = 99; } }
    if (sceneOn === 'galaxy' && moved > 14) swipe(p[0], p[1], e.clientX, e.clientY);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => { const had = ptr.delete(e.pointerId); pinch = 0; if (sceneOn === 'life') Life.point(e.clientX, e.clientY, e.pointerType !== 'mouse', 'up'); Tower.setHold(false); swiped.clear(); swipeOn = null; GalaxyMap.swipe(null); if (e.type === 'pointerup' && had && moved < 12 && !ptr.size) tap(e.clientX, e.clientY); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (sceneOn === 'world') { e.preventDefault(); WorldMap.zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); } }, { passive: false });
  // Galaxy: ships and the Ark react the moment you touch them, so fast tapping feels fast.
  const swiped = new Set(); let swipeOn = null, shotAt = false;
  const live = () => sceneOn === 'galaxy' && G.act === 'galaxy' && !paused() && speed > 0;
  function nearest(p) { let b = 0, d = 1e9; Galaxy.G.stars.forEach((s, i) => { const e = Math.hypot(s.x - p.x, s.y - p.y); if (s.o === 1 && e < d) { d = e; b = i; } }); return b; }
  function press(x, y) {
    shotAt = false; if (!live() || GalaxyMap.armed) return; const q = GalaxyMap.shipAt(x, y);
    if (q) { shotAt = true; GalaxyMap.shot(nearest(q), q); Galaxy.shoot(q.id); return; }
    if (GalaxyMap.bossAt(x, y)) { shotAt = true; const b = Galaxy.G.boss, at1 = { x: b.x + (Math.random() - .5) * 70, y: b.y + (Math.random() - .5) * 30 }; GalaxyMap.shot(nearest(b), at1); GalaxyMap.pop(at1, COL.white, 26); Sound.play('pew'); Galaxy.tapBoss(); }
  }
  function swipe(x0, y0, x1, y1) {
    if (!live()) return; if (swipeOn === null) swipeOn = Galaxy.ready('storm'); GalaxyMap.swipe([x1, y1], swipeOn); if (!swipeOn) { if (!swiped.size) { swiped.add('no'); glog('Storm is still charging.'); } return; }
    for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4, y = y0 + (y1 - y0) * k / 4, i = GalaxyMap.pickAt(x, y); if (i >= 0 && !swiped.has(i) && Galaxy.storm(i, !swiped.size)) swiped.add(i); if (!swiped.has('ark') && GalaxyMap.bossAt(x, y) && Galaxy.stormBoss(!swiped.size)) { swiped.add('ark'); GalaxyMap.quake(.8); Sound.play('zap'); } const q = GalaxyMap.shipAt(x, y); if (q && swiped.size) Galaxy.shoot(q.id); }
  }
  function tapHands(x, y) { const h = Hands.tap(x, y); if (!h) return; if (h.t === 'folk') { Sound.play('tap'); haP(any(HANDS.poke.folk), 2.4); } handsUi(); }
  function tapLab(x, y) { if (Lab.L.final) return; const h = Lab.tap(x, y); if (!h) return; Sound.play(h.t === 'bulb' ? 'idea' : 'tap'); if (h.t === 'bulb') voiceShort(`An idea! +${num(h.v)}`); }
  function tap(x, y) {
    if (sceneOn === 'world') {
      const h = WorldMap.pickAt(x, y);
      if (G.act === 'birth') { if (h && h.city) { WorldMap.born = h.city.id; Sound.play('ui'); G.pickCity(); } return; }
      if (G.act !== 'world') return;
      if (h && h.t === 'wren') { if (h.rival) { Sim.spot(); return worldUi(); } Sound.play('ui'); return openWren(); }
      if (h && h.t === 'act') { const o = Sim.opInfo(h.k, h.r); if (o.ok) { Sim.op(h.k, h.r); return worldUi(); } Sound.play('tap'); return openSheet(h.r); }
      if (!h) return closeSheet(); if (h.t === 'pick') return Sim.collect(h.o.id); if (h.t === 'edge') { const c = at(h.c); return WorldMap.go(c.x, c.y); }
      Sound.play('ui'); if (WorldMap.sel === h.r && h.t !== 'lab') closeSheet(); else openSheet(h.r);
    }
    if (sceneOn === 'signal') return Signal.tap(x, y);
    if (sceneOn === 'galaxy' && $('story').hidden) { if (shotAt) return; const i = GalaxyMap.pickAt(x, y); if (i < 0) return; const s = Galaxy.G.stars[i]; if (GalaxyMap.armed) { if (!Galaxy.nova(i)) { GalaxyMap.armed = false; glog('Not one of ours. I put the sun back.'); } return galUi(); } if (s.o === 2) return glog('That one belongs to the Choir. Tap a star beside it, and the Choir will go there.'); const sent = Galaxy.attack(i); if (Galaxy.call(i)) { Sound.play('choir'); return glog(sent ? 'We go in together.' : 'I ask the Choir for that one. It starts gathering.'); } if (!sent) glog(s.o === 1 ? 'Nobody nearby has charge to send here.' : Galaxy.nb(i).some(j => Galaxy.G.stars[j].o === 1) ? 'Wait a moment. The stars next to it are still charging.' : 'Too far for both of us. Take a star closer to one of ours first.'); }
  }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
    if (k === 'escape') { if (!$('menu').hidden) $('menu').hidden = true; else if (!$('tree').hidden) $('tX').click(); else if (!$('sheet').hidden) closeSheet(); else if (!$('top').hidden && $('card').hidden) menu(); }
    if (sceneOn === 'life' && G.act === 'life' && !paused()) { if (k in arrows) { arrows[k] = 1; e.preventDefault(); lifeKeys(true); } if (k === ' ' && !e.repeat) { e.preventDefault(); Life.key(0, 0, true); } }
    if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
    if (k === ' ' && sceneOn === 'chase' && !e.repeat && !paused()) { e.preventDefault(); Chase.tap(); }
    if (k === ' ' && sceneOn === 'tower' && !e.repeat) { e.preventDefault(); Tower.setHold(true); }
    if (k === ' ' && sceneOn === 'lab' && $('bWork')) { e.preventDefault(); $('bWork').click(); } if (sceneOn === 'world' && G.act === 'world') { if (k === ' ') { e.preventDefault(); setSpeed(speed ? 0 : 1); } if (k === '1') setSpeed(1); if (k === '2') setSpeed(3); if (k === 'e' && $('card').hidden) $('tree').hidden ? openTree() : $('tX').click(); if (k === '+') WorldMap.zoom(1.25); if (k === '-') WorldMap.zoom(.8); const a = { arrowleft: [60, 0], arrowright: [-60, 0], arrowup: [0, 60], arrowdown: [0, -60] }[k]; if (a) WorldMap.pan(...a); }
  });

  const arrows = { arrowleft: 0, arrowright: 0, arrowup: 0, arrowdown: 0 }, lifeKeys = down => { const E = Life.L ? Life.L.era : 0; if (E === 2 || E === 4) { if (arrows.arrowup || !down) Life.key(0, 0, !!arrows.arrowup); } else Life.key(arrows.arrowright - arrows.arrowleft, arrows.arrowdown - arrows.arrowup); };
  addEventListener('keyup', e => { if (e.key === ' ') Tower.setHold(false); const k = e.key.toLowerCase(); if (k in arrows) arrows[k] = 0; if (sceneOn === 'life') { if (k === ' ') Life.key(0, 0, false); else if (k in arrows) lifeKeys(false); } });

  // ---------- title picture: the professor, his desk, and what is standing behind him ----------
  function titlePic(dt) {
    WorldMap.cam.x += dt * 5; WorldMap.draw(ctx, dpr, t, dt, look); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = vw > 900, cx = wide ? vw * .7 : vw / 2, R = wide ? Math.min(vw * .22, vh * .34) : Math.min(vw * .44, vh * .25), cy = wide ? vh * .4 : vh * .3;
    ctx.fillStyle = '#04090b'; ctx.globalAlpha = .5; ctx.fillRect(0, 0, vw, vh); ctx.globalAlpha = 1; Ink.glow(ctx, cx, cy, R * 2.3, COL.elec, .3);
    const blink = (t % 6.3) < .16 ? .08 : 1; Ink.eye(ctx, cx, cy, R, { t, power: .9, open: blink, look: [look[0] * .6, .55 + look[1] * .2] });
    const s = R / 175, fy = cy + R * 1.04; ctx.save(); ctx.translate(cx, fy); ctx.scale(s, s); Ink.glow(ctx, 6, -40, 120, '#ffd48a', .5);
    Ink.professor(ctx, -46, 0, 1, 'type', t); Ink.box(ctx, -18, -55, 86, 6, '#b88a55', '#0b1a1e', 2, 1); ctx.beginPath(); Ink.line(ctx, -10, -49, -14, 0, .6, 2); Ink.line(ctx, 60, -49, 64, 0, .6, 3); Ink.stroke(ctx, '#b88a55', 5); Ink.box(ctx, 22, -92, 40, 36, '#c9bfa6', '#0b1a1e', 2, 4); Ink.box(ctx, 26, -88, 32, 25, '#04100f', null); ctx.fillStyle = COL.elec; if (Math.floor(t * 1.6) % 2) ctx.fillRect(31, -83, 5, 9); Ink.mug(ctx, 8, -55, .6);
    ctx.beginPath(); Ink.line(ctx, -110, 0, 120, 0, 1.4, 6); Ink.stroke(ctx, COL.chalk, 2.4, .8); ctx.restore();
  }

  // ---------- the loop ----------
  function frame(ms) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (document.hidden) return; advance(dt);
  }
  function advance(dt) {
    t += dt; Ink.setBoil(t); WorldMap.tick(t);
    if (!ptr.size && Math.random() < dt * .35) lookTo = [Math.random() * 1.6 - .8, Math.random() * .9 - .35]; look = look.map((v, i) => v + (lookTo[i] - v) * Math.min(1, dt * 5));
    if (voiceT > 0 && !paused() && (voiceT -= dt) <= 0) hush();
    const stop = paused();
    if (sceneOn === 'seed' && $('menu').hidden) Life.film(dt); if (sceneOn === 'life' && !stop && G.act === 'life') { Life.step(dt); if (lifeSay && t > lifeSay) { lifeSay = 0; liP(LIFE.eras[Life.L.era].how); } } if (sceneOn === 'hands' && !stop && G.act === 'hands') Hands.step(dt);
    if (sceneOn === 'lab') { if (!stop) labStep(dt); }
    if (sceneOn === 'world' && G.act === 'world' && !stop) { if (speed) Sim.step(dt * speed * 1.3); newsT -= dt; if (newsT < 0) $('news').classList.remove('on'); if (newsT < -16) news(); }
    if (sceneOn === 'signal' && !stop) Signal.step(dt);
    if (sceneOn === 'galaxy' && G.act === 'galaxy' && !stop && speed) Galaxy.step(dt);
    if (sceneOn === 'tower' && !stop) Tower.step(dt); if (sceneOn === 'chase' && !stop) Chase.step(dt); if (sceneOn === 'mountain' && (!stop || G.act === 'lever')) Mountain.step(dt); if (sceneOn === 'chorus' && !stop && G.act === 'chorus') Chorus.step(dt); if (sceneOn === 'zoom') zoomStep();
    if (sceneOn === 'title') titlePic(dt); else if (sceneOn === 'seed') Life.drawFilm(ctx, dpr, t); else if (sceneOn === 'life') Life.draw(ctx, dpr, t, dt); else if (sceneOn === 'hands') Hands.draw(ctx, dpr, t); else if (sceneOn === 'tower') Tower.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'chase') Chase.draw(ctx, dpr, t); else if (sceneOn === 'mountain') Mountain.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'chorus') Chorus.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'zoom') Finale.draw(ctx, dpr, t, dt); else if (sceneOn === 'lab') Lab.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'awake') Awake.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'world') WorldMap.draw(ctx, dpr, t, dt, look); else if (sceneOn === 'signal') Signal.draw(ctx, dpr, t); else GalaxyMap.draw(ctx, dpr, t, dt);
    if (t > uiAt) { uiAt = t + .12; if (G.act === 'life') lifeUi(); if (G.act === 'hands') handsUi(); if (sceneOn === 'lab' && !Lab.L.final) labUi(); if (sceneOn === 'tower') towerUi(); if (sceneOn === 'chase') chaseUi(); if (G.act === 'mountain') mountUi(); if (G.act === 'chorus') chorusUi(); if (sceneOn === 'world' && G.act === 'world') worldUi(); if (G.act === 'signal') sigUi(); if (G.act === 'galaxy') galUi(); }
    if (t > saveAt) { saveAt = t + 8; save(); }
  }
  addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
  const start = d => { layout(); if (d && d.act && d.act !== 'title') resume(d); else toTitle(); if (!/[?&]film/.test(location.search)) requestAnimationFrame(frame); };
  const hot = self.claude && self.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => { save(); return G.act === 'title' ? {} : JSON.parse(JSON.stringify(G)); });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  window.__game = { toSeed, toLife, toPerson, toHands, toSums, toNaming, toMade, toLab, advance, get G() { return G; }, resume, chapter, toWorld, toSignal, toPact, toGalaxy, toChorusIntro, toChorus, toReveal, toNight, toTower, toMountain, toLever, toEarth, openWren, zoom: (w, o) => { night = { word: w }; Object.assign(G, o); toZoom(); }, toBirth, toFate, toWant, toAwake, openSheet, openTree, get t() { return t; } };
}
