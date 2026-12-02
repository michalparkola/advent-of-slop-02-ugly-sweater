// The six sweaters and what each one does to the person wearing it.
import { ease, lerp, onTick, rand, tween, wait } from './anim';
import { AHTI_LOOK, Guy, randomLook } from './guy';
import { DOOR, type Room } from './room';
import {
  type Point,
  type Stage,
  STAND,
  blob,
  enter,
  flame,
  overHead,
  raceClock,
  rip,
  runOut,
  say,
  tick,
} from './stage';
import { el, g, set } from './svg';
import { MOTIF_Y, SWEATERS, type SceneId, motifCells } from './sweaters';

export type Scene = (stage: Stage) => Promise<void>;

const newGuy = (stage: Stage, id: SceneId): Guy => new Guy(stage.room.actors, randomLook(), SWEATERS[id]);

/** Makes the knitted motif twitch. */
const twitch = (stage: Stage, guy: Guy, strength: () => number): void => {
  tick(stage, () => {
    const s = strength();
    if (guy.motif) set(guy.motif, { transform: `translate(${(Math.random() - 0.5) * s} ${(Math.random() - 0.5) * s})` });
  });
};

// ---------------------------------------------------------------- 1. The tree that wants to go home

const tree: Scene = async (stage) => {
  const { room } = stage;
  const guy = newGuy(stage, 'tree');
  await enter(stage, guy);
  guy.setFace('smug');
  await say(stage, overHead(guy), 'Ho ho ho! Like my sweater?', 2200);
  let wiggle = 0;
  twitch(stage, guy, () => wiggle);
  wiggle = 1.5;
  guy.setFace('worried');
  await say(stage, overHead(guy), '…why is it rustling?', 1700);

  // Little twigs that sprout from the knitted tree and move with the guy.
  const twigs: SVGPathElement[] = [];
  if (guy.torso) {
    for (const [d, w] of [
      ['M 10 -300 C 40 -340 70 -360 110 -380', 7],
      ['M -12 -280 C -60 -310 -80 -350 -120 -360', 6],
      ['M -20 -220 C -70 -220 -110 -200 -140 -170', 6],
    ] as const) {
      twigs.push(el('path', { d, fill: 'none', stroke: '#5a3418', 'stroke-width': w, 'stroke-linecap': 'round' }, guy.torso));
    }
  }
  const twigLengths = twigs.map((t) => t.getTotalLength());
  twigs.forEach((t, i) => set(t, { 'stroke-dasharray': `${twigLengths[i]} ${twigLengths[i]}`, 'stroke-dashoffset': twigLengths[i] ?? 0 }));

  // The main branch reaches across the room for the big tree.
  const chest = guy.world(14, -270);
  const reach = room.treeReach;
  const d = `M ${chest.x} ${chest.y} C ${chest.x + 140} ${chest.y - 200} ${chest.x + 330} ${chest.y + 160} ${chest.x + 520} ${chest.y - 10} S ${reach.x - 150} ${reach.y - 140} ${reach.x} ${reach.y}`;
  const branch = g(stage.front);
  const wood = el('path', { d, fill: 'none', stroke: '#5a3418', 'stroke-width': 14, 'stroke-linecap': 'round' }, branch);
  const grain = el('path', { d, fill: 'none', stroke: '#7a4a24', 'stroke-width': 4, 'stroke-linecap': 'round' }, branch);
  const length = wood.getTotalLength();
  const needles: { node: SVGGElement; at: number }[] = [];
  for (let at = 30; at < length; at += 34) {
    const p = wood.getPointAtLength(at);
    const node = g(branch, { transform: `translate(${p.x} ${p.y})`, opacity: 0 });
    const side = needles.length % 2 === 0 ? -1 : 1;
    for (let n = 0; n < 5; n += 1) {
      const a = side * (30 + n * 25) * (Math.PI / 180);
      el('line', { x1: 0, y1: 0, x2: Math.sin(a) * 22, y2: -Math.cos(a) * 22 * side, stroke: '#2f7a3b', 'stroke-width': 4, 'stroke-linecap': 'round' }, node);
    }
    if (needles.length % 4 === 3) el('circle', { cx: 0, cy: side * 16, r: 7, fill: '#d22630' }, node);
    needles.push({ node, at });
  }
  // Shows the part of the branch from `from` to `to`, measured along it.
  const show = (from: number, to: number): void => {
    for (const path of [wood, grain]) set(path, { 'stroke-dasharray': `${length} ${length}`, 'stroke-dashoffset': from > 0 ? -from : length - to });
    for (const n of needles) set(n.node, { opacity: n.at >= from && n.at <= to ? 1 : 0 });
  };
  show(0, 0);

  void raceClock(stage, 3, 6000);
  const treeBase = { x: 1390, y: 744 };
  const lean = { value: 0 };
  tick(stage, (_dt, t) => {
    set(room.tree, { transform: `rotate(${lean.value * (-5 + Math.sin(t * 0.02) * 1.5)} ${treeBase.x} ${treeBase.y})` });
  });
  stage.undo.push((k) => {
    lean.value = Math.min(lean.value, 1 - k);
    room.treeFrenzy.value = Math.min(room.treeFrenzy.value, 1 - k);
  });

  guy.setFace('scream');
  wiggle = 3;
  guy.shake = 3;
  void tween(1200, (k) => twigs.forEach((t, i) => set(t, { 'stroke-dashoffset': (twigLengths[i] ?? 0) * (1 - k) })), ease.out);
  const growing = tween(2600, (k) => show(0, length * k), ease.inOut);
  void tween(2600, (k) => {
    room.treeFrenzy.value = k;
    lean.value = k;
  });
  await wait(900);
  await say(stage, overHead(guy), 'IT WANTS TO GO HOME!', 1500, true);
  await growing;

  const flat = await rip(stage, guy, chest);
  // The branch pulls the sweater into the big tree, where it hangs like an ornament.
  const run = runOut(stage, guy, 'KEEP IT!');
  await tween(
    1900,
    (k) => {
      show(length * k, length);
      const p = wood.getPointAtLength(length * k);
      flat.x = p.x;
      flat.y = p.y;
      set(flat.node, { transform: `translate(${p.x} ${p.y}) rotate(${-10 + 20 * k}) scale(${lerp(1, 0.45, k)})` });
    },
    ease.inOut,
  );
  await run;
  await wait(900);
};

// ---------------------------------------------------------------- 2. Threads that wrap him up

interface Coil {
  y0: number;
  dir: 1 | -1;
  rise: number;
  amp: number;
  freq: number;
  phase: number;
  max: number;
  len: number;
  front: SVGPathElement;
  back: SVGPathElement;
}

const threads: Scene = async (stage) => {
  const { room } = stage;
  const guy = newGuy(stage, 'threads');
  await enter(stage, guy);
  await say(stage, overHead(guy), 'Merry Christmas! Grandma knitted it.', 2300);
  const nose = guy.motif ? [...guy.motif.querySelectorAll('[data-cell="R"]')] : [];
  tick(stage, (_dt, t) => nose.forEach((n) => set(n, { opacity: 0.5 + 0.5 * Math.sin(t * 0.02) })));
  guy.setFace('worried');
  await say(stage, overHead(guy), 'Is that… a loose thread?', 1700);

  // The sweater unravels from the hem up.
  const clip = el('clipPath', { id: `unravel-${Date.now()}` }, room.defs);
  const clipRect = el('rect', { x: -120, y: -360, width: 240, height: 194 }, clip);
  stage.stops.push(() => clip.remove());
  if (guy.torso) set(guy.torso, { 'clip-path': `url(#${clip.id})` });
  let hem = -166;

  const coils: Coil[] = [
    { y0: 0, dir: 1, rise: 0.3, amp: 90, freq: 0.034, phase: 0, max: 600, len: 0 },
    { y0: 0, dir: -1, rise: 0.32, amp: 52, freq: 0.04, phase: 1.5, max: 460, len: 0 },
    { y0: 0, dir: 1, rise: 0.2, amp: 112, freq: 0.03, phase: 3, max: 640, len: 0 },
    { y0: 0, dir: 1, rise: 0.4, amp: 70, freq: 0.05, phase: 4.4, max: 430, len: 0 },
  ].map((c) => ({
    ...(c as Omit<Coil, 'front' | 'back'>),
    back: el('path', { fill: 'none', stroke: '#8f1620', 'stroke-width': 6, 'stroke-linecap': 'round' }, stage.back),
    front: el('path', { fill: 'none', stroke: '#e0262f', 'stroke-width': 7, 'stroke-linecap': 'round' }, stage.front),
  }));
  let snapped = false;
  tick(stage, (_dt, t) => {
    if (snapped) return;
    for (const c of coils) {
      let fd = '';
      let bd = '';
      let prev: { x: number; y: number; front: boolean } | undefined;
      for (let s = 0; s <= c.len; s += 7) {
        const a = s * c.freq + c.phase + t * 0.003;
        const y = hem - c.dir * s * c.rise;
        const narrow = y < -340 ? 0.4 : 1;
        const p = { ...guy.world(Math.sin(a) * c.amp * narrow, y), front: Math.cos(a) > 0 };
        const from = prev ?? p;
        if (p.front) fd += prev?.front ? ` L ${p.x} ${p.y}` : ` M ${from.x} ${from.y} L ${p.x} ${p.y}`;
        else bd += prev && !prev.front ? ` L ${p.x} ${p.y}` : ` M ${from.x} ${from.y} L ${p.x} ${p.y}`;
        prev = p;
      }
      set(c.front, { d: fd || 'M 0 0' });
      set(c.back, { d: bd || 'M 0 0' });
    }
  });

  void raceClock(stage, 3, 6000);
  guy.shake = 2;
  await tween(
    3000,
    (k) => {
      for (const c of coils) c.len = c.max * k;
      hem = -166 - 70 * k;
      set(clipRect, { height: 194 - 70 * k });
      guy.armL_ = lerp(6, 2, k);
      guy.armR_ = lerp(6, 2, k);
    },
    ease.inOut,
  );
  guy.setFace('scream');
  guy.shake = 5;
  await say(stage, overHead(guy), 'LET GO OF ME!!', 1400, true);

  // He tears free: the threads snap and fall.
  snapped = true;
  for (const c of coils) {
    const fall = (c.front.getAttribute('d') ?? '') !== '';
    if (fall) void tween(600, (k) => set(c.front, { transform: `translate(0 ${80 * k})`, opacity: 1 - k }), ease.in);
    set(c.back, { opacity: 0 });
  }
  const flat = await rip(stage, guy);
  // Two threads crawl from the sweater after him.
  const crawlers = [0, 1].map((i) => ({
    i,
    len: 0,
    node: el('path', { fill: 'none', stroke: '#e0262f', 'stroke-width': 6, 'stroke-linecap': 'round' }, stage.front),
  }));
  tick(stage, (_dt, t) => {
    for (const c of crawlers) {
      let d = `M ${flat.x - 40} ${flat.y + 10 + c.i * 8}`;
      for (let s = 0; s <= c.len; s += 8) {
        d += ` L ${flat.x - 40 - s} ${flat.y + 10 + c.i * 8 - s * 0.12 + Math.sin(s * 0.08 - t * 0.012 + c.i * 2) * 10}`;
      }
      set(c.node, { d });
    }
  });
  stage.undo.push((k) => crawlers.forEach((c) => (c.len = Math.min(c.len, 300 * (1 - k)))));
  void tween(1800, (k) => crawlers.forEach((c) => (c.len = 300 * k)), ease.out);
  await runOut(stage, guy, 'AAAAH!');
  await wait(900);
};

// ---------------------------------------------------------------- 3. Candles that catch fire

const smoke = (stage: Stage, source: () => Point | undefined, rate: number): (() => void) => {
  let acc = 0;
  const puffs: { node: SVGCircleElement; x: number; y: number; age: number; drift: number }[] = [];
  let on = true;
  tick(stage, (dt) => {
    acc += dt * rate;
    const p = on ? source() : undefined;
    while (acc > 1000) {
      acc -= 1000;
      if (p) {
        puffs.push({ node: el('circle', { r: 10, fill: '#6b6b6b' }, stage.back), x: p.x + rand(-20, 20), y: p.y, age: 0, drift: rand(-0.03, 0.03) });
      }
    }
    for (const puff of [...puffs]) {
      puff.age += dt;
      puff.y -= dt * 0.08;
      puff.x += dt * puff.drift;
      const k = puff.age / 2600;
      set(puff.node, { cx: puff.x, cy: puff.y, r: 10 + 40 * k, opacity: 0.5 * (1 - k) });
      if (k >= 1) {
        puff.node.remove();
        puffs.splice(puffs.indexOf(puff), 1);
      }
    }
  });
  return () => (on = false);
};

const candles: Scene = async (stage) => {
  const guy = newGuy(stage, 'candles');
  await enter(stage, guy);
  guy.setFace('smug');
  await say(stage, overHead(guy), 'Feeling festive tonight!', 2000);
  const lit = guy.motif ? [...guy.motif.querySelectorAll('[data-cell="Y"], [data-cell="O"]')] : [];
  tick(stage, (_dt, t) => lit.forEach((n, i) => set(n, { opacity: 0.6 + 0.4 * Math.sin(t * 0.03 + i) })));
  guy.setFace('worried');
  const fan = onTick((_dt, t) => (guy.armR_ = 110 + Math.sin(t * 0.03) * 30));
  await say(stage, overHead(guy), 'Is it warm in here?', 1800);

  // Real flames grow from the knitted ones, then spread over the whole sweater.
  const sweater = SWEATERS.candles;
  const tips = motifCells(sweater, 'Y').filter((_p, i, all) => all.findIndex((q) => Math.abs(q.x - _p.x) < 10) === i);
  const flames = guy.torso ? tips.map((p) => flame(stage, guy.torso as SVGGElement, p.x, p.y + 6, 0)) : [];
  void raceClock(stage, 3, 6000);
  await tween(1200, (k) => flames.forEach((f) => (f.size = 0.6 * k)), ease.out);
  const spread: Point[] = [
    { x: -60, y: -300 }, { x: 55, y: -310 }, { x: -40, y: -200 }, { x: 50, y: -190 }, { x: 0, y: -180 }, { x: -70, y: -250 }, { x: 70, y: -250 },
  ];
  const extra = guy.torso ? spread.map((p) => flame(stage, guy.torso as SVGGElement, p.x, p.y, 0)) : [];
  const stopSmoke = smoke(stage, () => guy.world(0, -350), 5);
  fan();
  guy.setFace('scream');
  guy.shake = 3;
  void guy.arms(60, 60, 300);
  await tween(1600, (k) => {
    flames.forEach((f) => (f.size = 0.6 + 0.6 * k));
    extra.forEach((f, i) => (f.size = Math.max(0, Math.min(1, k * 2 - i * 0.2)) * 0.9));
  });
  await say(stage, overHead(guy), 'I’M ON FIRE!', 1200, true);
  stopSmoke();

  const flat = await rip(stage, guy);
  // The thrown sweater burns on the floor.
  const floorFire = g(stage.front, { transform: `translate(${flat.x} ${flat.y})` });
  const onFloor = [-70, -35, 0, 35, 70].map((x, i) => flame(stage, floorFire, x, 18 - (i % 2) * 10, 0));
  void tween(800, (k) => onFloor.forEach((f, i) => (f.size = k * (1.1 + (i % 2) * 0.4))), ease.out);
  smoke(stage, () => ({ x: flat.x, y: flat.y - 40 }), 6);
  stage.undo.push((k) => onFloor.forEach((f) => (f.size = Math.min(f.size, 1.5 * (1 - k)))));
  await runOut(stage, guy, 'HOT HOT HOT!');
  await wait(1100);
};

// ---------------------------------------------------------------- 4. A snowman with a blizzard inside

const MATRIX_PLAIN = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
const MATRIX_FROZEN = [0.5, 0.25, 0.25, 0, 0.06, 0.25, 0.6, 0.25, 0, 0.1, 0.3, 0.3, 0.6, 0, 0.3, 0, 0, 0, 1, 0];
const frostLevel = (room: Room, k: number): void => {
  set(room.frost, { values: MATRIX_PLAIN.map((v, i) => lerp(v, MATRIX_FROZEN[i] ?? v, k).toFixed(3)).join(' ') });
};

const snowman: Scene = async (stage) => {
  const { room } = stage;
  const guy = newGuy(stage, 'snowman');
  await enter(stage, guy);
  guy.setFace('smug');
  await say(stage, overHead(guy), 'Snow way you’ve seen a cooler sweater.', 2400);
  const eyes = guy.motif ? [...guy.motif.querySelectorAll('[data-cell="K"]')].slice(11, 13) : [];
  tick(stage, (_dt, t) => eyes.forEach((e) => set(e, { opacity: Math.sin(t * 0.004) > 0.92 ? 0 : 1 })));
  let wiggle = 0;
  twitch(stage, guy, () => wiggle);
  guy.setFace('worried');
  guy.shake = 1.5;
  wiggle = 1;
  await say(stage, overHead(guy), 'Why is it s-so cold…?', 1800);

  // A blizzard pours out of the chest.
  const flakes: { node: SVGElement; x: number; y: number; vx: number; vy: number; age: number; spin: number }[] = [];
  let source: (() => Point) | undefined = () => guy.world(0, MOTIF_Y);
  let rate = 0;
  let acc = 0;
  tick(stage, (dt, t) => {
    acc += dt * rate;
    while (acc > 1000) {
      acc -= 1000;
      const p = source?.();
      if (!p) break;
      const a = rand(-Math.PI, 0);
      const v = rand(0.25, 0.7);
      flakes.push({
        node: el('text', { 'font-size': rand(14, 30), fill: '#fff', 'text-anchor': 'middle' }, stage.front),
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.7,
        age: 0,
        spin: rand(-0.3, 0.3),
      });
      const last = flakes.at(-1);
      if (last) last.node.textContent = '❄';
    }
    for (const f of [...flakes]) {
      f.age += dt;
      f.vy += 0.0004 * dt;
      f.vx += Math.sin(t * 0.004 + f.spin * 10) * 0.002 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      set(f.node, { x: f.x, y: f.y, opacity: Math.max(0, 1 - f.age / 2400), transform: `rotate(${f.age * f.spin} ${f.x} ${f.y})` });
      if (f.age > 2400 || f.y > 900) {
        f.node.remove();
        flakes.splice(flakes.indexOf(f), 1);
      }
    }
  });
  stage.undo.push((k) => {
    rate = 0;
    frostLevel(room, Math.min(frozen, 1 - k));
  });

  // Snow piles up around his feet.
  const pile = el('path', { d: blob(1, 24, 0.12), fill: '#f4f8ff', stroke: '#cfe0f2', 'stroke-width': 0.03 }, stage.front);
  let pileSize = 0;
  tick(stage, () => set(pile, { transform: `translate(${STAND.x} ${STAND.y + 6}) scale(${pileSize * 130} ${pileSize * 34})` }));
  stage.undo.push((k) => (pileSize = Math.min(pileSize, 1 - k)));

  guy.filter('frost');
  let frozen = 0;
  void raceClock(stage, 3, 6000);
  guy.setFace('scream');
  guy.shake = 4;
  wiggle = 3;
  await tween(2600, (k) => {
    rate = 40 + 120 * k;
    frozen = k;
    frostLevel(room, k);
    pileSize = k;
  });
  await say(stage, overHead(guy), 'B-B-BRRRAAAH!', 1300, true);

  const flat = await rip(stage, guy);
  source = () => ({ x: flat.x, y: flat.y - 10 });
  void tween(800, (k) => {
    frozen = 1 - k;
    frostLevel(room, 1 - k);
  });
  await runOut(stage, guy, 'TOO COLD!');
  await wait(800);
  rate = 60;
  await wait(500);
};

// ---------------------------------------------------------------- 5. A gingerbread army

const cookie = (parent: SVGGElement): SVGGElement => {
  const node = g(parent);
  const body = g(node);
  el(
    'path',
    {
      d: 'M 0 -58 a 13 13 0 1 1 0.1 0 Z M -9 -36 H 9 L 24 -30 Q 30 -24 22 -20 L 11 -24 L 13 -6 L 20 0 Q 18 6 10 4 L 0 -6 L -10 4 Q -18 6 -20 0 L -13 -6 L -11 -24 L -22 -20 Q -30 -24 -24 -30 Z',
      fill: '#b8692e',
      stroke: '#8a4a1c',
      'stroke-width': 2,
    },
    body,
  );
  el('circle', { cx: -5, cy: -47, r: 2.2, fill: '#2a1a12' }, body);
  el('circle', { cx: 5, cy: -47, r: 2.2, fill: '#2a1a12' }, body);
  el('path', { d: 'M -5 -40 Q 0 -36 5 -40', fill: 'none', stroke: '#fff', 'stroke-width': 1.6 }, body);
  el('circle', { cx: 0, cy: -28, r: 2.2, fill: '#d22630' }, body);
  el('circle', { cx: 0, cy: -19, r: 2.2, fill: '#2f8a3b' }, body);
  el('path', { d: 'M -22 -27 l 3 4 M 22 -27 l -3 4 M -16 -2 l 4 -2 M 16 -2 l -4 -2', stroke: '#fff', 'stroke-width': 1.6 }, body);
  return node;
};

interface Cookie {
  node: SVGGElement;
  x: number;
  y: number;
  r: number;
  hop: number;
  seed: number;
}

const gingerbread: Scene = async (stage) => {
  const { room } = stage;
  const guy = newGuy(stage, 'gingerbread');
  await enter(stage, guy);
  guy.setFace('smug');
  await say(stage, overHead(guy), 'Baked fresh this morning! The sweater, I mean.', 2500);
  let wiggle = 1;
  twitch(stage, guy, () => wiggle);
  guy.setFace('worried');
  await say(stage, overHead(guy), 'Did that one just… wink?', 1700);

  const cookies: Cookie[] = [];
  tick(stage, (_dt, t) => {
    for (const c of cookies) {
      const waddle = Math.sin(t * 0.02 + c.seed) * 8;
      set(c.node, { transform: `translate(${c.x} ${c.y - c.hop}) rotate(${c.r + waddle})` });
    }
  });
  const hop = (c: Cookie, to: Point, duration: number, height = 60): Promise<void> => {
    const from = { x: c.x, y: c.y };
    return tween(
      duration,
      (k) => {
        c.x = lerp(from.x, to.x, k);
        c.y = lerp(from.y, to.y, k);
        c.hop = Math.sin(Math.PI * k) * height;
      },
      ease.linear,
    );
  };
  const spawn = async (target: Point): Promise<Cookie> => {
    const start = guy.world(rand(-40, 40), MOTIF_Y);
    const c: Cookie = { node: cookie(stage.front), x: start.x, y: start.y, r: 0, hop: 0, seed: rand(0, 10) };
    cookies.push(c);
    await hop(c, target, 600, 120);
    return c;
  };

  // The knitted cookies jump off first, then more keep coming.
  if (guy.motif) set(guy.motif, { opacity: 0.15 });
  wiggle = 0;
  void raceClock(stage, 3, 6500);
  const onHim: Point[] = [
    { x: -40, y: -120 }, { x: 35, y: -90 }, { x: -60, y: -300 }, { x: 70, y: -260 }, { x: 0, y: -40 }, { x: -20, y: -200 },
  ];
  const climbers: { c: Cookie; at: Point }[] = [];
  const floorSpots = [-130, -90, 110, 150, 190, -170];
  guy.setFace('scream');
  guy.shake = 2;
  for (let i = 0; i < 12; i += 1) {
    if (i < onHim.length) {
      const at = onHim[i] as Point;
      void spawn(guy.world(at.x, at.y)).then((c) => climbers.push({ c, at }));
    } else {
      void spawn({ x: STAND.x + (floorSpots[i - onHim.length] ?? 0), y: STAND.y + rand(0, 40) });
    }
    await wait(260);
  }
  // Climbers hold on to him as he shakes.
  tick(stage, () => {
    for (const { c, at } of climbers) {
      if (c.hop !== 0) continue;
      const p = guy.world(at.x, at.y);
      c.x = p.x;
      c.y = p.y;
    }
  });
  await wait(500);
  const biter = el('text', { 'font-size': 40, 'font-weight': 700, fill: '#b3202c' }, stage.front);
  biter.textContent = 'CHOMP';
  const ear = guy.world(50, -420);
  set(biter, { x: ear.x + 20, y: ear.y - 10 });
  guy.shake = 6;
  await say(stage, overHead(guy), 'OW! IT BIT MY EAR!', 1300, true);
  biter.remove();

  // He throws the sweater off; the cookies on him fall, and they all chase him to the door.
  for (const { c } of climbers) void hop(c, { x: c.x + rand(-40, 40), y: STAND.y + rand(0, 40) }, 500, 30);
  climbers.length = 0;
  await rip(stage, guy);
  const run = runOut(stage, guy, 'GET THEM OFF!');
  await wait(300);
  const chase = cookies.map(async (c, i) => {
    await wait(i * 60);
    for (let n = 0; n < 4; n += 1) {
      const k = (n + 1) / 4;
      await hop(c, { x: lerp(c.x, DOOR.x + 60 + i * 9, k), y: lerp(c.y, DOOR.y + 20 + (i % 3) * 18, k) }, 320, 40);
    }
  });
  await run;
  await Promise.all(chase);
  // Bonk: the door is shut, and they fall over.
  for (const c of cookies) void tween(300, (k) => (c.r = -90 * k * (c.seed > 5 ? 1 : -1)), ease.outBack);
  room.svg.classList.add('bump');
  await wait(1200);
  room.svg.classList.remove('bump');
};

// ---------------------------------------------------------------- 6. Midnight: the ravens

const raven = (parent: SVGGElement): { node: SVGGElement; wingA: SVGGElement; wingB: SVGGElement } => {
  const node = g(parent);
  const wingB = g(node);
  el('path', { d: 'M 0 0 Q -20 -40 -54 -34 Q -34 -18 -36 -4 Z', fill: '#16121c' }, wingB);
  el('path', { d: 'M -18 4 Q 0 -14 26 -8 Q 40 -6 44 2 L 54 6 L 42 10 Q 30 18 6 16 L -30 22 L -24 12 Z', fill: '#0c0a10' }, node);
  el('circle', { cx: 32, cy: -2, r: 2.6, fill: '#ff2233' }, node);
  el('path', { d: 'M 44 0 L 62 6 L 44 9 Z', fill: '#6d6a75' }, node);
  const wingA = g(node);
  el('path', { d: 'M 0 2 Q -16 -46 -50 -44 Q -30 -22 -30 0 Z', fill: '#221c2a' }, wingA);
  return { node, wingA, wingB };
};

interface Raven {
  node: SVGGElement;
  wingA: SVGGElement;
  wingB: SVGGElement;
  x: number;
  y: number;
  target: () => Point;
  pull: number;
  seed: number;
  flap: number;
}

const ravens: Scene = async (stage) => {
  const { room } = stage;
  const guy = newGuy(stage, 'ravens');
  void tween(2400, (k) => set(room.dark, { opacity: 0.35 * k }));
  stage.undo.push((k) => set(room.dark, { opacity: Math.min(Number(room.dark.getAttribute('opacity')), 0.35 * (1 - k)) }));
  await enter(stage, guy);
  await say(stage, overHead(guy), 'Grandpa’s old sweater. Smells like the attic.', 2500);
  const eyes = guy.motif ? [...guy.motif.querySelectorAll('[data-cell="R"]')] : [];
  tick(stage, (_dt, t) => eyes.forEach((e) => set(e, { opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 0.008)) })));
  guy.setFace('worried');
  await say(stage, overHead(guy), '…did they just blink?', 1800);

  // Lightning.
  const flash = el('rect', { width: 1600, height: 900, fill: '#fff', opacity: 0, 'pointer-events': 'none' }, stage.front);
  await tween(500, (k) => set(flash, { opacity: k < 0.2 ? k * 4 : 0.8 * (1 - k) }), ease.linear);

  if (guy.motif) {
    for (const cell of guy.motif.querySelectorAll('[data-cell="K"], [data-cell="R"], [data-cell="O"]')) set(cell, { opacity: 0 });
  }
  const flock: Raven[] = [];
  tick(stage, (dt, t) => {
    for (const r of flock) {
      const goal = r.target();
      const k = Math.min(1, (dt / 1000) * r.pull);
      const dx = (goal.x - r.x) * k;
      r.x += dx;
      r.y += (goal.y - r.y) * k;
      const face = dx < -0.3 ? -1 : 1;
      set(r.node, { transform: `translate(${r.x} ${r.y}) scale(${face * 1.2} 1.2)` });
      const beat = Math.sin(t * 0.03 * r.flap + r.seed);
      set(r.wingA, { transform: `scale(1 ${beat})` });
      set(r.wingB, { transform: `scale(1 ${-beat * 0.8})` });
    }
  });
  const head = (): Point => guy.world(0, -400);
  const circling = (i: number, radius: number, speed: number) => (): Point => {
    const a = performance.now() * 0.001 * speed + i;
    const c = head();
    return { x: c.x + Math.cos(a) * radius, y: c.y - 60 + Math.sin(a) * radius * 0.45 };
  };
  void raceClock(stage, 3, 8000);
  for (let i = 0; i < 9; i += 1) {
    const start = guy.world(rand(-50, 50), MOTIF_Y);
    const parts = raven(stage.front);
    flock.push({ ...parts, x: start.x, y: start.y, target: circling(i, 130 + i * 12, 2 + (i % 3) * 0.6), pull: 3, seed: rand(0, 10), flap: rand(0.9, 1.3) });
    await wait(160);
  }
  guy.setFace('scream');
  guy.shake = 3;
  const perched = flock[0];
  if (perched) perched.target = () => ({ x: 860, y: 214 });
  await wait(1200);
  if (perched) await say(stage, () => ({ x: perched.x, y: perched.y - 30 }), 'Nevermore.', 1600);

  // He makes for the door. It slams in his face.
  void say(stage, overHead(guy), 'LET ME OUT!', 1300, true);
  void room.door(true, 300);
  await guy.walkTo(280, 770, 0.94, 700, 2.4);
  await room.door(false, 120);
  void guy.walkTo(STAND.x - 40, 790, 1, 400, 2.4);
  // The flock dives on him.
  flock.forEach((r, i) => {
    if (r === perched) return;
    r.pull = 7;
    r.target = () => {
      const p = guy.world(rand(-60, 60) + Math.sin(i) * 20, -380 + (i % 4) * 60);
      return { x: p.x, y: p.y + Math.sin(performance.now() * 0.02 + i) * 14 };
    };
  });
  await wait(400);
  const flail = onTick((_dt, t) => {
    guy.armL_ = 140 + Math.sin(t * 0.04) * 40;
    guy.armR_ = 140 + Math.cos(t * 0.05) * 40;
  });
  guy.shake = 8;
  await wait(2200);
  flail();
  guy.shake = 0;
  guy.setFace('dead');
  await guy.arms(30, 30, 200);
  // He falls.
  await tween(650, (k) => (guy.rot = 90 * k), ease.in);
  room.svg.classList.add('bump');
  stage.onKilled();
  const fallen = { x: guy.x, y: guy.y };
  // A bright, outlined pool, so it shows on the red rug in the dark room. Most of it spreads from the head.
  const pool = g(stage.back);
  const splats = [
    { x: 470, y: 8, r: 120 }, { x: 580, y: 22, r: 70 }, { x: 400, y: 62, r: 86 }, { x: 260, y: 70, r: 64 },
    { x: 140, y: 64, r: 46 }, { x: 520, y: -40, r: 60 },
  ].map((s) => {
    const node = g(pool);
    el('path', { d: blob(1, 18, 0.3), fill: '#c4101c', stroke: '#2a0105', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' }, node);
    el('ellipse', { cx: -0.25, cy: -0.3, rx: 0.4, ry: 0.22, fill: '#ff8a8a', opacity: 0.35 }, node);
    set(node, { transform: `translate(${fallen.x + s.x} ${fallen.y + s.y}) scale(0)` });
    return { s, node };
  });
  void tween(2200, (k) => splats.forEach(({ s, node }) => set(node, { transform: `translate(${fallen.x + s.x} ${fallen.y + s.y}) scale(${s.r * k} ${s.r * k * 0.35})` })), ease.out);
  // Droplets on the floor around him, and wounds on the body that go with it when Ahti drags it.
  for (let i = 0; i < 22; i += 1) {
    el('circle', { cx: fallen.x + rand(80, 720), cy: fallen.y + rand(-70, 100), r: rand(3, 10), fill: '#d01522', stroke: '#2a0105', 'stroke-width': 1.5 }, stage.back);
  }
  const wounds = g(guy.root, { transform: `rotate(${guy.rot})` });
  for (let i = 0; i < 9; i += 1) {
    el('path', { d: blob(rand(8, 18), 10, 0.4), fill: '#b00d19', opacity: 0.9, transform: `translate(${rand(-55, 55)} ${rand(-440, -160)})` }, wounds);
  }
  await wait(400);
  room.svg.classList.remove('bump');

  // The ravens settle on him, then leave by the window.
  flock.forEach((r, i) => {
    r.pull = 3;
    r.target = () => ({ x: fallen.x + 80 + i * 36, y: fallen.y - 60 - (i % 2) * 20 });
  });
  await wait(1600);
  const win = room.window;
  flock.forEach((r, i) => {
    r.pull = 2.2 + i * 0.2;
    r.target = () => ({ x: win.x + win.w / 2 + rand(-20, 20), y: win.y + 60 });
  });
  await wait(1500);
  await tween(500, (k) => flock.forEach((r) => set(r.node, { opacity: 1 - k })));
  for (const r of flock) r.node.remove();
  flock.length = 0;
  await wait(1200);

  // Ahti the janitor comes in whistling and takes the body away.
  const ahti = new Guy(room.actors, AHTI_LOOK, 'janitor');
  ahti.setFace('whistle');
  const notes = tick(stage, (_dt, t) => {
    if (Math.random() < 0.02) {
      const p = ahti.world(30, -400);
      const note = el('text', { x: p.x, y: p.y, 'font-size': 30, fill: '#f4ead2' }, stage.front);
      note.textContent = Math.random() < 0.5 ? '♪' : '♫';
      void tween(1400, (k) => set(note, { y: p.y - 70 * k, x: p.x + Math.sin(t + k * 6) * 12, opacity: 1 - k }), ease.linear).then(() => note.remove());
    }
  });
  await enter(stage, ahti);
  await ahti.walkTo(fallen.x - 70, fallen.y, 1, 500);
  notes();
  ahti.setFace('grim');
  await say(stage, overHead(ahti), 'Another one.', 1400);
  await say(stage, overHead(ahti), 'They never read the letter.', 1800);
  await ahti.arms(10, 46, 400);
  // Drag him out by the ankles, leaving a smear.
  const smearEdge = el('path', { fill: 'none', stroke: '#2a0105', 'stroke-width': 50, 'stroke-linecap': 'round', opacity: 0.85 }, stage.back);
  const smear = el('path', { fill: 'none', stroke: '#b00d19', 'stroke-width': 42, 'stroke-linecap': 'round', opacity: 0.9 }, stage.back);
  pool.before(smearEdge, smear);
  const smearStart = { x: fallen.x + 140, y: fallen.y + 8 };
  void room.door(true, 400);
  ahti.walking = 0.8;
  await tween(
    3200,
    (k) => {
      ahti.x = lerp(fallen.x - 70, DOOR.x, k);
      ahti.y = lerp(fallen.y, DOOR.y, k);
      ahti.s = lerp(1, DOOR.s, k);
      guy.x = ahti.x + 70 * ahti.s;
      guy.y = ahti.y;
      guy.s = ahti.s;
      guy.apply();
      const d = `M ${smearStart.x} ${smearStart.y} L ${guy.x + 140 * guy.s} ${guy.y + 8}`;
      set(smearEdge, { d });
      set(smear, { d });
    },
    ease.inOut,
  );
  ahti.walking = 0;
  await tween(300, (k) => {
    set(ahti.root, { opacity: 1 - k });
    set(guy.root, { opacity: 1 - k });
  });
  ahti.remove();
  guy.remove();
  await room.door(false, 500);
  await wait(1500);
};

export const SCENES: Record<SceneId, Scene> = { tree, threads, candles, snowman, gingerbread, ravens };
export const NORMAL_SCENES = ['tree', 'threads', 'candles', 'snowman', 'gingerbread'] as const satisfies readonly SceneId[];
