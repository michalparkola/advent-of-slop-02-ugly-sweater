// What every scene does: walk in, throw the sweater off, run, and the clock that rewinds it all.
import { cancelScene, ease, lerp, onTick, rand, tween, wait } from './anim';
import type { Guy } from './guy';
import { DOOR, type Room } from './room';
import { el, g, set } from './svg';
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

export const newStage = (room: Room, onKilled: () => void): Stage => ({
  room,
  back: g(room.fxBack),
  front: g(room.fxFront),
  undo: [],
  stops: [],
  actors: [],
  onKilled,
});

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
  await tween(
    3400,
    (k) => {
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

/** A flame that flickers by itself; `size` can grow it from 0. */
export const flame = (stage: Stage, parent: SVGGElement, x: number, y: number, size = 1): { size: number; node: SVGGElement } => {
  const node = g(parent);
  el('path', { d: 'M 0 0 C -15 -4 -18 -30 0 -56 C 18 -30 15 -4 0 0 Z', fill: 'url(#flame)', opacity: 0.95 }, node);
  el('path', { d: 'M 0 -2 C -7 -4 -8 -18 0 -30 C 8 -18 7 -4 0 -2 Z', fill: '#fff6c8', opacity: 0.85 }, node);
  const state = { size, node };
  const seed = Math.random() * 100;
  tick(stage, (_dt, t) => {
    const s = state.size;
    set(node, {
      transform: `translate(${x} ${y}) scale(${s * (1 + 0.08 * Math.sin(t * 0.03 + seed))} ${s * (0.85 + 0.25 * Math.sin(t * 0.021 + seed))}) skewX(${Math.sin(t * 0.011 + seed) * 10})`,
    });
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

/** Puffs that rise and spread: smoke, or steam. Returns a function that stops new puffs. */
export const puffs = (stage: Stage, source: () => Point | undefined, rate: number, colour = '#6b6b6b', life = 2600): (() => void) => {
  let acc = 0;
  const live: { node: SVGCircleElement; x: number; y: number; age: number; drift: number }[] = [];
  let on = true;
  tick(stage, (dt) => {
    acc += dt * rate;
    const p = on ? source() : undefined;
    while (acc > 1000) {
      acc -= 1000;
      if (p) live.push({ node: el('circle', { r: 10, fill: colour }, stage.front), x: p.x + rand(-20, 20), y: p.y, age: 0, drift: rand(-0.03, 0.03) });
    }
    for (const puff of [...live]) {
      puff.age += dt;
      puff.y -= dt * 0.08;
      puff.x += dt * puff.drift;
      const k = puff.age / life;
      set(puff.node, { cx: puff.x, cy: puff.y, r: 10 + 40 * k, opacity: 0.5 * (1 - k) });
      if (k >= 1) {
        puff.node.remove();
        live.splice(live.indexOf(puff), 1);
      }
    }
  });
  return () => (on = false);
};

/** Grey flakes that float up from a burning thing and fade. */
const ashFlakes = (stage: Stage, at: Point, spread: number, rate: number): (() => void) => {
  let on = true;
  let acc = 0;
  const flakes: { node: SVGRectElement; x: number; y: number; vx: number; age: number; spin: number }[] = [];
  tick(stage, (dt, t) => {
    acc += on ? dt * rate : 0;
    while (acc > 1000) {
      acc -= 1000;
      const lit = Math.random() < 0.3;
      flakes.push({
        node: el('rect', { width: rand(3, 7), height: rand(2, 5), fill: lit ? '#ff9a3a' : '#9a948c' }, stage.front),
        x: at.x + rand(-spread, spread),
        y: at.y - rand(0, 20),
        vx: rand(-0.02, 0.02),
        age: 0,
        spin: rand(-0.4, 0.4),
      });
    }
    for (const f of [...flakes]) {
      f.age += dt;
      f.y -= dt * 0.06;
      f.x += f.vx * dt + Math.sin(t * 0.005 + f.spin * 9) * 0.3;
      const k = f.age / 2200;
      set(f.node, { x: f.x, y: f.y, opacity: 1 - k, transform: `rotate(${f.age * f.spin} ${f.x} ${f.y})` });
      if (k >= 1) {
        f.node.remove();
        flakes.splice(flakes.indexOf(f), 1);
      }
    }
  });
  return () => (on = false);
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
  el('path', { d: 'M -64 0 Q -50 -16 -30 -14 Q -16 -28 4 -22 Q 22 -30 38 -16 Q 58 -16 66 0 Z', fill: '#5f5a55' }, heap);
  el('path', { d: 'M -40 -4 Q -26 -14 -10 -10 Q 8 -18 24 -8', fill: 'none', stroke: '#8a847c', 'stroke-width': 3, 'stroke-linecap': 'round' }, heap);
  const embers = [-40, -18, 6, 28, 46].map((x, i) => el('circle', { cx: x, cy: -4 - (i % 2) * 7, r: 3, fill: '#ff6a1a' }, heap));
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
