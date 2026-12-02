// What every scene does: walk in, throw the sweater off, run, and the clock that rewinds it all.
import { cancelScene, ease, lerp, onTick, pick, rand, tween, wait } from './anim';
import type { Guy } from './guy';
import { DOOR, type Room } from './room';
import { INK, el, g, set } from './svg';
import { MOTIF_Y, drawFlatSweater, type Sweater } from './sweaters';

export interface Stage {
  room: Room;
  /** Scene drawings behind and in front of the people. The rewind fades and removes them. */
  back: SVGGElement;
  front: SVGGElement;
  /** Called during the rewind with k from 0 to 1, to play effects backwards. */
  undo: ((k: number) => void)[];
  /** Stopped after the rewind. */
  stops: (() => void)[];
  /** People in the scene, so a cancelled scene can take them away. */
  actors: Guy[];
  onKilled: () => void;
}

export interface Point {
  x: number;
  y: number;
}

export const STAND: Point & { s: number } = { x: 470, y: 792, s: 1 };


// ---------------------------------------------------------------- Paper theatre materials
// Every effect is a flat printed cut-out: a fill of one colour, a heavy ink outline, a little engraved hatching.

export { INK };
export const PAPER = '#f1e4c3';
export const GILT = '#e2b04a';

const fix = (n: number): string => n.toFixed(2);

/** Six arms with barbs: an engraved ice crystal of radius `r`. */
const crystal = (r: number): string => {
  let d = '';
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d += `M 0 0 L ${fix(c * r)} ${fix(s * r)}`;
    for (const side of [-1, 1]) {
      const b = a + side * 0.9;
      d += ` M ${fix(c * r * 0.6)} ${fix(s * r * 0.6)} l ${fix(Math.cos(b) * r * 0.32)} ${fix(Math.sin(b) * r * 0.32)}`;
    }
  }
  return d;
};

/** Pieces that effects stamp with <use>. They take their fill from the <use>, and keep their ink. */
const paperDefs = (room: Room): void => {
  const { defs } = room;
  if (defs.querySelector('#pt-glint')) return;
  const ink = { stroke: INK, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' } as const;
  // A four-pointed gleam, the kind engravers put around anything magic.
  const glint = el('g', { id: 'pt-glint' }, defs);
  el('path', { d: 'M 0 -13 Q 1.8 -1.8 13 0 Q 1.8 1.8 0 13 Q -1.8 1.8 -13 0 Q -1.8 -1.8 0 -13 Z', 'stroke-width': 1.6, ...ink }, glint);
  // A spark, cut as a diamond.
  const ember = el('g', { id: 'pt-ember' }, defs);
  el('path', { d: 'M 0 -7 L 3.8 0 L 0 7 L -3.8 0 Z', 'stroke-width': 1.3, ...ink }, ember);
  // A torn scrap of paper.
  const scrap = el('g', { id: 'pt-scrap' }, defs);
  el('path', { d: 'M -5 -2 L -1.5 -4 L 3.5 -3 L 5.5 0.5 L 1.5 3.5 L -3.5 3 Z', 'stroke-width': 1.2, ...ink }, scrap);
  // A feather with its quill.
  const feather = el('g', { id: 'pt-feather' }, defs);
  el('path', { d: 'M 0 -20 C 10 -14 11 2 0 18 C -11 2 -10 -14 0 -20 Z', 'stroke-width': 1.3, ...ink }, feather);
  el('path', { d: 'M 0 -16 L 0 24', fill: 'none', 'stroke-width': 1.3, ...ink }, feather);
  // Ice: arms with an ink halo, so it reads on snow and on dark rooms alike.
  const flakeA = el('g', { id: 'pt-flake-a', fill: 'none', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, defs);
  el('path', { d: crystal(13), stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, flakeA);
  el('path', { d: crystal(13), stroke: '#f6faff', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, flakeA);
  const flakeB = el('g', { id: 'pt-flake-b' }, defs);
  el('path', { d: 'M 0 -10 L 8.7 -5 L 8.7 5 L 0 10 L -8.7 5 L -8.7 -5 Z', fill: '#f6faff', stroke: '#1d2a44', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, flakeB);
  el('path', { d: crystal(7), fill: 'none', stroke: '#6f8fb8', 'stroke-width': 1.2, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, flakeB);
};

/** A closed outline of round bumps, radius about 1: a puff of smoke, a drift of snow. */
export const cloud = (bumps: number): string => {
  const pts: Point[] = Array.from({ length: bumps }, (_unused, i) => {
    const a = (i / bumps) * Math.PI * 2 + rand(-0.08, 0.08);
    const r = rand(0.76, 0.92);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.86 };
  });
  const first = pts[0] as Point;
  let d = `M ${fix(first.x)} ${fix(first.y)}`;
  pts.forEach((p, i) => {
    const to = i === pts.length - 1 ? first : (pts[i + 1] as Point);
    const rb = (Math.hypot(to.x - p.x, to.y - p.y) / 2) * 1.12;
    d += ` A ${fix(rb)} ${fix(rb)} 0 0 1 ${fix(to.x)} ${fix(to.y)}`;
  });
  return `${d} Z`;
};
const CLOUDS = [cloud(8), cloud(9), cloud(7), cloud(10)];

export interface Emitter {
  /** Motes per second. Can change at any time. */
  rate: number;
  stop: () => void;
}

type MoteKind = 'glint' | 'ember' | 'feather' | 'scrap';

interface Mote {
  node: SVGUseElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  spin: number;
  size: number;
  seed: number;
}

const MOTES: Record<MoteKind, { href: string; fills: readonly string[]; stroke?: string }> = {
  glint: { href: '#pt-glint', fills: [GILT, '#fff3cf', '#f2c46a'] },
  ember: { href: '#pt-ember', fills: ['#ff9a2e', '#ffd04a', '#f0541c'] },
  feather: { href: '#pt-feather', fills: ['#1a1522', '#241c2e'] },
  scrap: { href: '#pt-scrap', fills: ['#a59c8e', '#7b7268', '#d8cdb4'] },
};

/** Magic and fire dust: gleams that twinkle, sparks that rise, scraps and feathers that drift. */
export const sparks = (
  stage: Stage,
  source: () => Point | undefined,
  rate: number,
  kind: MoteKind = 'glint',
  fills?: readonly string[],
): Emitter => {
  const look = MOTES[kind];
  const palette = fills ?? look.fills;
  const live: Mote[] = [];
  let on = true;
  let acc = 0;
  const emitter: Emitter = { rate, stop: () => (on = false) };
  tick(stage, (dt, t) => {
    acc += on ? dt * emitter.rate : 0;
    while (acc > 1000) {
      acc -= 1000;
      const p = source();
      if (!p) break;
      const mote: Mote = {
        node: el('use', { href: look.href, fill: pick(palette) }, stage.front),
        x: p.x + (kind === 'glint' ? rand(-10, 10) : 0),
        y: p.y + (kind === 'glint' ? rand(-10, 10) : 0),
        vx: rand(-0.03, 0.03),
        vy: 0,
        age: 0,
        life: 0,
        spin: rand(-0.3, 0.3),
        size: 1,
        seed: rand(0, 10),
      };
      if (kind === 'glint') {
        mote.vy = rand(-0.05, 0.01);
        mote.life = rand(700, 1100);
        mote.size = rand(0.45, 1.05);
        mote.spin = rand(-0.1, 0.1);
      } else if (kind === 'ember') {
        mote.vy = -rand(0.05, 0.11);
        mote.life = rand(1100, 1900);
        mote.size = rand(0.5, 1);
      } else if (kind === 'scrap') {
        mote.vy = -0.06;
        mote.life = 2200;
        mote.size = rand(0.7, 1.3);
        mote.spin = rand(-0.4, 0.4);
      } else {
        mote.vy = rand(0.015, 0.04);
        mote.life = rand(2600, 3600);
        mote.size = rand(0.5, 0.85);
        mote.spin = rand(-0.1, 0.1);
      }
      live.push(mote);
    }
    for (const m of [...live]) {
      m.age += dt;
      const k = m.age / m.life;
      m.x += m.vx * dt + (kind === 'glint' ? 0 : Math.sin(t * 0.005 + m.seed * 9) * (kind === 'feather' ? 0.45 : 0.3));
      m.y += m.vy * dt;
      let scale = m.size;
      let opacity = 1;
      if (kind === 'glint') scale *= Math.sin(Math.PI * Math.min(1, k)) ** 0.7;
      else if (kind === 'ember') {
        scale *= 1 - 0.5 * k;
        opacity = 1 - k * k;
      } else if (kind === 'feather') opacity = Math.min(1, (1 - k) * 3);
      else opacity = 1 - k;
      const tilt = kind === 'feather' ? Math.sin(t * 0.003 + m.seed) * 50 : m.age * m.spin;
      set(m.node, { transform: `translate(${fix(m.x)} ${fix(m.y)}) rotate(${fix(tilt)}) scale(${fix(Math.max(0, scale))})`, opacity: fix(opacity) });
      if (k >= 1) {
        m.node.remove();
        live.splice(live.indexOf(m), 1);
      }
    }
  });
  return emitter;
};

/** A comic-book burst: ink rays round a paper star, for a landing or a bite. */
export const burst = (stage: Stage, at: Point, size = 1, fill = PAPER): void => {
  const node = g(stage.front, { transform: `translate(${at.x} ${at.y}) scale(0)`, opacity: 1 });
  let star = '';
  let rays = '';
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const r = i % 2 === 0 ? 34 : 19;
    star += `${i === 0 ? 'M' : 'L'} ${fix(Math.cos(a) * r)} ${fix(Math.sin(a) * r)} `;
    if (i % 2 === 0) rays += `M ${fix(Math.cos(a) * 42)} ${fix(Math.sin(a) * 42)} L ${fix(Math.cos(a) * 58)} ${fix(Math.sin(a) * 58)} `;
  }
  el('path', { d: `${star}Z`, fill, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, node);
  el('path', { d: rays, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round' }, node);
  void tween(
    380,
    (k) => set(node, { transform: `translate(${at.x} ${at.y}) scale(${fix(size * lerp(0.35, 1, k))})`, opacity: fix(1 - k * k) }),
    ease.out,
  ).then(() => node.remove());
};

export const newStage = (room: Room, onKilled: () => void): Stage => {
  paperDefs(room);
  return {
    room,
    back: g(room.fxBack),
    front: g(room.fxFront),
    undo: [],
    stops: [],
    actors: [],
    onKilled,
  };
};

export const tick = (stage: Stage, fn: (dt: number, t: number) => void): (() => void) => {
  const stop = onTick(fn);
  stage.stops.push(stop);
  return stop;
};

export const enter = async (stage: Stage, guy: Guy): Promise<void> => {
  guy.x = DOOR.x;
  guy.y = DOOR.y;
  guy.s = DOOR.s;
  guy.apply();
  set(guy.root, { opacity: 0 });
  await stage.room.door(true, 450);
  void tween(350, (k) => set(guy.root, { opacity: k }));
  const walking = guy.walkTo(STAND.x, STAND.y, STAND.s, 2400);
  await wait(1400);
  void stage.room.door(false, 600);
  await walking;
};

/** Spins the clock forward while the sweater misbehaves. */
export const raceClock = (stage: Stage, hours: number, duration: number): Promise<void> => {
  const { clock } = stage.room;
  const from = clock.race;
  return tween(duration, (k) => (clock.race = from + hours * 3_600_000 * k), ease.in);
};

export interface Flat {
  node: SVGGElement;
  x: number;
  y: number;
  /** The transform it landed with. */
  pose: string;
}

/** Where a sweater lands when it goes into the fire. */
export const FIRE: Point = { x: 862, y: 668 };

/** Pulls the sweater over the head and throws it on the floor, or at `landing`, `size` times as big. */
export const rip = async (stage: Stage, guy: Guy, landing?: Point, size = 1): Promise<Flat> => {
  const sweater = guy.sweater as Sweater;
  guy.setFace('scream');
  guy.shake = 0;
  await guy.arms(172, 172, 240);
  guy.hideSweater();
  const node = g(stage.front, { class: 'thrown' });
  drawFlatSweater(node, sweater);
  const start = guy.world(0, MOTIF_Y - 40);
  const end = landing ?? { x: guy.x + 170, y: 846 };
  const flat: Flat = { node, x: start.x, y: start.y, pose: '' };
  const s0 = guy.s;
  void guy.arms(40, 40, 400);
  await tween(
    360,
    (k) => {
      flat.x = start.x + 40 * k;
      flat.y = start.y - 170 * k;
      set(node, { transform: `translate(${flat.x} ${flat.y}) rotate(${30 * k}) scale(${s0} ${s0 * (1 - 0.2 * k)})` });
    },
    ease.out,
  );
  const top = { x: flat.x, y: flat.y };
  await tween(
    520,
    (k) => {
      flat.x = lerp(top.x, end.x, k);
      flat.y = lerp(top.y, end.y, k) - Math.sin(Math.PI * k) * 60 * (size < 1 ? 1 : 0);
      const sx = s0 * lerp(1, 0.95 * size, k);
      const sy = s0 * lerp(0.8, 0.45 * (size < 1 ? 1.4 * size : 1), k);
      flat.pose = `translate(${flat.x} ${flat.y}) rotate(${lerp(30, -6, k)}) scale(${sx} ${sy})`;
      set(node, { transform: flat.pose });
    },
    ease.in,
  );
  burst(stage, { x: flat.x, y: flat.y - 10 }, size < 1 ? 0.55 : 0.8);
  return flat;
};

/** Runs out of the door, arms flailing, and slams it. */
export const runOut = async (stage: Stage, guy: Guy): Promise<void> => {
  guy.setFace('scream');
  const flail = onTick((_dt, t) => {
    guy.armL_ = 150 + Math.sin(t * 0.03) * 25;
    guy.armR_ = 150 + Math.cos(t * 0.03) * 25;
  });
  await wait(250);
  void stage.room.door(true, 250);
  await guy.walkTo(DOOR.x, DOOR.y, DOOR.s, 1100, 2.6);
  await tween(150, (k) => set(guy.root, { opacity: 1 - k }));
  flail();
  guy.remove();
  await stage.room.door(false, 140);
};

/** The clock on the mantel rewinds a few turns to the real time, and the room forgets the scene. */
export const rewind = async (stage: Stage): Promise<void> => {
  const { room } = stage;
  const from = room.clock.offset + room.clock.race;
  const fire = room.fire.level;
  room.clock.offset = 0;
  // Gilt gleams spin off the dial while the hands run back.
  const dial = { x: 860, y: 286 };
  const gleam = sparks(stage, () => {
    const a = rand(0, Math.PI * 2);
    return { x: dial.x + Math.cos(a) * 62, y: dial.y + Math.sin(a) * 62 };
  }, 0, 'glint');
  await tween(
    3400,
    (k) => {
      gleam.rate = 28 * Math.sin(Math.PI * k);
      room.clock.race = from * (1 - k);
      room.fire.level = lerp(fire, 1, k);
      set(room.veil, { opacity: 0.55 * Math.sin(Math.PI * k) });
      for (const undo of stage.undo) undo(k);
      const fade = 1 - Math.max(0, (k - 0.55) / 0.45);
      set(stage.back, { opacity: fade });
      set(stage.front, { opacity: fade });
    },
    ease.inOut,
  );
  room.clock.race = 0;
  for (const stop of stage.stops) stop();
  stage.back.remove();
  stage.front.remove();
};

/** Stops a scene at once and puts the room back. The time the viewer set stays on the clock. */
export const abandon = (stage: Stage): void => {
  const { room } = stage;
  cancelScene();
  for (const undo of stage.undo) undo(1);
  for (const stop of stage.stops) stop();
  for (const guy of stage.actors) guy.remove();
  stage.back.remove();
  stage.front.remove();
  room.clock.offset += room.clock.race;
  room.clock.race = 0;
  room.fire.level = 1;
  room.treeFrenzy.value = 0;
  room.tree.removeAttribute('transform');
  set(room.dark, { opacity: 0 });
  set(room.veil, { opacity: 0 });
  set(room.frost, { values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0' });
  room.svg.classList.remove('bump');
  void room.door(false, 300);
};

/** A flame that flickers by itself; `size` can grow it from 0. Four paper tongues, one on top of the other. */
export const flame = (stage: Stage, parent: SVGGElement, x: number, y: number, size = 1): { size: number; node: SVGGElement } => {
  const node = g(parent);
  el(
    'path',
    {
      d: 'M 0 2 C -18 2 -26 -14 -20 -32 C -17 -26 -13 -25 -11 -28 C -13 -42 -6 -52 3 -64 C 5 -50 12 -44 14 -34 C 17 -38 22 -30 21 -20 C 22 -8 14 2 0 2 Z',
      fill: '#c7371c',
      stroke: INK,
      'stroke-width': 2.6,
      'stroke-linejoin': 'round',
    },
    node,
  );
  el('path', { d: 'M -15 -6 Q -18 -16 -14 -24 M -11 -3 Q -13 -10 -10 -15 M 16 -8 Q 18 -16 15 -24', fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.55 }, node);
  const mid = g(node);
  el('path', { d: 'M 0 0 C -11 0 -16 -10 -12 -22 C -9 -18 -6 -18 -5 -22 C -6 -34 -2 -42 2 -50 C 4 -40 10 -36 11 -26 C 14 -14 10 0 0 0 Z', fill: '#f08a1f' }, mid);
  const inner = g(node);
  el('path', { d: 'M 0 -1 C -6 -1 -9 -8 -6 -16 C -3 -13 -1 -14 0 -18 C 1 -26 3 -30 4 -34 C 6 -26 9 -22 8 -14 C 8 -6 5 -1 0 -1 Z', fill: '#ffd24a' }, inner);
  el('path', { d: 'M 0 -1 C -3 -1 -4 -5 -2 -10 C 0 -14 1 -16 2 -20 C 4 -14 5 -8 3 -3 Z', fill: '#fff4c9' }, inner);
  const state = { size, node };
  const seed = Math.random() * 100;
  tick(stage, (_dt, t) => {
    const s = state.size;
    set(node, {
      visibility: s > 0.01 ? 'visible' : 'hidden',
      transform: `translate(${x} ${y}) scale(${s * (1 + 0.08 * Math.sin(t * 0.03 + seed))} ${s * (0.85 + 0.25 * Math.sin(t * 0.021 + seed))}) skewX(${Math.sin(t * 0.011 + seed) * 10})`,
    });
    set(mid, { transform: `skewX(${-Math.sin(t * 0.017 + seed) * 7}) scale(1 ${0.94 + 0.1 * Math.sin(t * 0.026 + seed)})` });
    set(inner, { transform: `skewX(${Math.sin(t * 0.023 + seed) * 8}) scale(1 ${0.9 + 0.14 * Math.sin(t * 0.034 + seed)})` });
  });
  return state;
};

/** A blob with a ragged edge, for snow piles and worse. */
export const blob = (r: number, spikes: number, roughness: number): string => {
  let d = '';
  for (let i = 0; i < spikes; i += 1) {
    const a = (i / spikes) * Math.PI * 2;
    const rr = r * (1 - roughness + Math.random() * roughness * 2);
    d += `${i === 0 ? 'M' : 'L'} ${Math.cos(a) * rr} ${Math.sin(a) * rr} `;
  }
  return `${d}Z`;
};

/** Puffs that rise and spread: smoke, or steam. Each is a scalloped paper cloud with an ink edge. Returns a function that stops new puffs. */
export const puffs = (stage: Stage, source: () => Point | undefined, rate: number, colour = '#6b6b6b', life = 2600): (() => void) => {
  let acc = 0;
  const live: { node: SVGGElement; x: number; y: number; age: number; drift: number; turn: number }[] = [];
  let on = true;
  tick(stage, (dt) => {
    acc += dt * rate;
    const p = on ? source() : undefined;
    while (acc > 1000) {
      acc -= 1000;
      if (!p) continue;
      const node = g(stage.front, { opacity: 0 });
      el('path', { d: pick(CLOUDS), fill: colour, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, node);
      el('path', { d: 'M -0.55 0.22 Q -0.25 0.55 0.3 0.5 M -0.32 -0.02 Q -0.02 0.24 0.5 0.14', fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: 0.4, 'vector-effect': 'non-scaling-stroke' }, node);
      live.push({ node, x: p.x + rand(-20, 20), y: p.y, age: 0, drift: rand(-0.03, 0.03), turn: rand(-25, 25) });
    }
    for (const puff of [...live]) {
      puff.age += dt;
      puff.y -= dt * 0.08;
      puff.x += dt * puff.drift;
      const k = puff.age / life;
      const r = 10 + 40 * k;
      set(puff.node, { transform: `translate(${fix(puff.x)} ${fix(puff.y)}) rotate(${fix(puff.turn * k)}) scale(${fix(r * 0.9)})`, opacity: fix(0.62 * (1 - k)) });
      if (k >= 1) {
        puff.node.remove();
        live.splice(live.indexOf(puff), 1);
      }
    }
  });
  return () => (on = false);
};

/** Paper scraps and gilt sparks that float up from a burning thing and fade. */
const ashFlakes = (stage: Stage, at: Point, spread: number, rate: number): (() => void) => {
  const where = (): Point => ({ x: at.x + rand(-spread, spread), y: at.y - rand(0, 20) });
  const scraps = sparks(stage, where, rate * 0.7, 'scrap');
  const embers = sparks(stage, where, rate * 0.5, 'ember');
  return () => {
    scraps.stop();
    embers.stop();
  };
};

/** The fire flares up, chars the sweater and leaves a small heap of ash with embers in it. */
export const burnToAsh = async (stage: Stage, flat: Flat): Promise<void> => {
  const { room } = stage;
  const from = room.fire.level;
  void tween(700, (k) => (room.fire.level = lerp(from, 1.7, k)), ease.out);
  const flames = [-54, -24, 6, 36, 62].map((dx, i) => flame(stage, stage.front, flat.x + dx, flat.y + 10 - (i % 2) * 8, 0));
  await tween(600, (k) => flames.forEach((f, i) => (f.size = k * (0.9 + (i % 2) * 0.5))), ease.out);
  const stopFlakes = ashFlakes(stage, { x: flat.x, y: flat.y - 10 }, 50, 14);
  const stopSmoke = puffs(stage, () => ({ x: flat.x, y: flat.y - 50 }), 3);
  await tween(2000, (k) => {
    room.char(flat.node, k);
    set(flat.node, { transform: `${flat.pose} translate(0 ${30 * k}) scale(${1 - 0.25 * k} ${1 - 0.55 * k})` });
  });
  // It falls apart into a heap of ash.
  const heap = g(stage.front, { transform: `translate(${flat.x} ${flat.y + 22})` });
  el('path', { d: 'M -64 0 Q -50 -16 -30 -14 Q -16 -28 4 -22 Q 22 -30 38 -16 Q 58 -16 66 0 Z', fill: '#6a635c', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, heap);
  el('path', { d: 'M -52 -2 l 7 -9 M -40 -2 l 9 -12 M -26 -2 l 9 -14 M -8 -2 l 9 -14 M 10 -2 l 9 -12 M 28 -2 l 8 -10 M 44 -2 l 7 -8', fill: 'none', stroke: INK, 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.45 }, heap);
  el('path', { d: 'M -40 -4 Q -26 -14 -10 -10 Q 8 -18 24 -8', fill: 'none', stroke: '#b5ad9f', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, heap);
  const embers = [-40, -18, 6, 28, 46].map((x, i) => el('use', { href: '#pt-ember', fill: i % 2 ? '#ffd04a' : '#ff7a1a', transform: `translate(${x} ${-6 - (i % 2) * 7}) scale(0.9)` }, heap));
  tick(stage, (_dt, t) => embers.forEach((e, i) => set(e, { opacity: 0.3 + 0.7 * Math.abs(Math.sin(t * 0.004 + i * 1.7)) })));
  set(heap, { opacity: 0 });
  await tween(900, (k) => {
    set(flat.node, { opacity: 1 - k });
    set(heap, { opacity: k });
    flames.forEach((f, i) => (f.size = (1 - k) * (0.9 + (i % 2) * 0.5)));
    room.fire.level = lerp(1.7, 1, k);
  });
  stopFlakes();
  stopSmoke();
  flat.node.remove();
};

/** Wet, frozen wool on the fire: steam, and the fire nearly goes out. Then it catches again. */
export const douse = async (stage: Stage, flat: Flat, whileLow: () => Promise<void>): Promise<void> => {
  const { room } = stage;
  const from = room.fire.level;
  const stopSteam = puffs(stage, () => ({ x: flat.x + rand(-60, 60), y: flat.y - 20 }), 14, '#e8f0f6', 1800);
  await tween(700, (k) => (room.fire.level = lerp(from, 0.18, k)), ease.out);
  await whileLow();
  stopSteam();
  // It sputters, then catches.
  await tween(1400, (k) => (room.fire.level = lerp(0.18, 1, k) * (0.75 + 0.25 * Math.abs(Math.sin(k * 19)))), ease.in);
};

/** The letter on the mantel catches fire and burns away. It does not come back. */
export const burnLetter = async (stage: Stage): Promise<void> => {
  const { room } = stage;
  const letter = room.letter;
  if (!letter.isConnected) return;
  letter.removeAttribute('tabindex');
  letter.removeAttribute('role');
  letter.style.pointerEvents = 'none';
  const dialog = document.querySelector<HTMLDialogElement>('#letter');
  if (dialog?.open) dialog.close();
  const flames = [-24, -6, 12, 28].map((dx) => flame(stage, stage.front, 1028 + dx, 396 - dx * 0.16, 0));
  await tween(700, (k) => flames.forEach((f, i) => (f.size = k * (0.45 + (i % 2) * 0.2))), ease.out);
  const stopFlakes = ashFlakes(stage, { x: 1030, y: 370 }, 34, 10);
  const stopSmoke = puffs(stage, () => ({ x: 1030, y: 330 }), 2);
  await tween(1600, (k) => room.char(letter, k));
  await tween(900, (k) => {
    set(letter, { opacity: 1 - k });
    flames.forEach((f, i) => (f.size = (1 - k) * (0.45 + (i % 2) * 0.2)));
  });
  stopFlakes();
  stopSmoke();
  room.letterGone();
};
