// What every scene does: walk in, talk, throw the sweater off, run, and the clock that rewinds it all.
import { ease, lerp, onTick, tween, wait } from './anim';
import type { Guy } from './guy';
import { DOOR, W, type Room } from './room';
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
  onKilled,
});

export const tick = (stage: Stage, fn: (dt: number, t: number) => void): (() => void) => {
  const stop = onTick(fn);
  stage.stops.push(stop);
  return stop;
};

/** A speech bubble that follows `anchor`, the point its tail touches. */
export const bubble = (stage: Stage, anchor: () => Point, text: string, shout = false): (() => void) => {
  const group = g(stage.room.fxFront, { class: shout ? 'bubble shout' : 'bubble' });
  const body = el('rect', { rx: 18, fill: '#fffdf6', stroke: '#2a1a12', 'stroke-width': shout ? 5 : 3 }, group);
  const tail = el('path', { fill: '#fffdf6', stroke: '#2a1a12', 'stroke-width': shout ? 5 : 3, 'stroke-linejoin': 'round' }, group);
  const label = el('text', { 'text-anchor': 'middle', 'font-size': shout ? 38 : 30, fill: shout ? '#b3202c' : '#2a1a12' }, group);
  label.textContent = text;
  const box = label.getBBox();
  const w = Math.max(80, box.width + 40);
  const h = box.height + 22;
  set(body, { x: -w / 2, y: -h, width: w, height: h });
  set(label, { x: 0, y: -h / 2 + box.height * 0.32 });
  // Cover the tail's join with the box.
  const cover = el('rect', { x: -14, y: -6, width: 28, height: 8, fill: '#fffdf6' }, group);
  const place = (): void => {
    const a = anchor();
    const x = Math.min(W - w / 2 - 10, Math.max(w / 2 + 10, a.x));
    const y = Math.max(h + 10, a.y - 26);
    const tx = Math.min(w / 2 - 30, Math.max(-w / 2 + 30, a.x - x));
    set(group, { transform: `translate(${x} ${y})` });
    set(tail, { d: `M ${tx - 14} -2 L ${a.x - x} ${a.y - y} L ${tx + 14} -2` });
    set(cover, { x: tx - 13 });
  };
  place();
  const stop = onTick(place);
  void tween(160, (k) => set(group, { opacity: k }), ease.out);
  return () => {
    stop();
    group.remove();
  };
};

export const say = async (stage: Stage, anchor: () => Point, text: string, duration: number, shout = false): Promise<void> => {
  const remove = bubble(stage, anchor, text, shout);
  await wait(duration);
  remove();
};

export const overHead = (guy: Guy) => (): Point => guy.world(0, -462);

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
  const from = stage.room.clock.offset;
  return tween(duration, (k) => (stage.room.clock.offset = from + hours * 3_600_000 * k), ease.in);
};

export interface Flat {
  node: SVGGElement;
  x: number;
  y: number;
}

/** Pulls the sweater over the head and throws it on the floor. */
export const rip = async (stage: Stage, guy: Guy, landing?: Point): Promise<Flat> => {
  const sweater = guy.sweater as Sweater;
  guy.setFace('scream');
  guy.shake = 0;
  await guy.arms(172, 172, 240);
  guy.hideSweater();
  const node = g(stage.front, { class: 'thrown' });
  drawFlatSweater(node, sweater);
  const start = guy.world(0, MOTIF_Y - 40);
  const end = landing ?? { x: guy.x + 170, y: 846 };
  const flat: Flat = { node, x: start.x, y: start.y };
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
      flat.y = lerp(top.y, end.y, k);
      set(node, { transform: `translate(${flat.x} ${flat.y}) rotate(${lerp(30, -6, k)}) scale(${s0 * lerp(1, 0.95, k)} ${s0 * lerp(0.8, 0.45, k)})` });
    },
    ease.in,
  );
  return flat;
};

/** Runs out of the door, arms flailing, and slams it. */
export const runOut = async (stage: Stage, guy: Guy, words = 'NOPE!'): Promise<void> => {
  guy.setFace('scream');
  void say(stage, overHead(guy), words, 1000, true);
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
  const from = room.clock.offset;
  await tween(
    3400,
    (k) => {
      room.clock.offset = from * (1 - k);
      set(room.veil, { opacity: 0.55 * Math.sin(Math.PI * k) });
      for (const undo of stage.undo) undo(k);
      const fade = 1 - Math.max(0, (k - 0.55) / 0.45);
      set(stage.back, { opacity: fade });
      set(stage.front, { opacity: fade });
    },
    ease.inOut,
  );
  room.clock.offset = 0;
  for (const stop of stage.stops) stop();
  stage.back.remove();
  stage.front.remove();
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
