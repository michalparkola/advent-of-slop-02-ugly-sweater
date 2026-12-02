// The living room: wall, door, window, fireplace with the clock and the letter, and the big tree in the corner.
import { ease, lerp, onRealTick, rand, tween } from './anim';
import { clockAngles, isNight, warsawDayMs } from './logic';
import { el, g, set } from './svg';

import windowArt from './art/window.webp';
import parlourArt from './art/parlour.webp';
import hearthArt from './art/hearth.webp';
import doorArt from './art/door.webp';
import firArt from './art/fir.webp';
import letterArt from './art/letter.webp';
import fireArt from './art/fire.webp';
import parcelArt from './art/parcels.webp';
import clockArt from './art/clock.webp';

const scenery = (parent: Element, href: string, x: number, y: number, width: number, height: number) =>
  el('image', { href, x, y, width, height, preserveAspectRatio: 'none', 'pointer-events': 'none' }, parent);

export const W = 1600;
export const H = 900;
export const FLOOR = 705;
export const DOOR = { x: 160, y: 712, s: 0.84 };

export interface Room {
  svg: SVGSVGElement;
  defs: SVGDefsElement;
  fxBack: SVGGElement;
  actors: SVGGElement;
  fxFront: SVGGElement;
  tree: SVGGElement;
  treeReach: { x: number; y: number };
  window: { x: number; y: number; w: number; h: number };
  clock: Clock;
  /** The fire in the fireplace: 1 is normal, 0 is out, above 1 roars. */
  fire: { level: number };
  letter: SVGGElement;
  /** Burns the letter away for good: no letter, only a scorch mark on the mantel. */
  letterGone(): void;
  /** A colour matrix that chars what it is on. 0 is plain, 1 is black. */
  char(node: Element, k: number): void;
  dark: SVGRectElement;
  veil: SVGRectElement;
  frost: SVGFEColorMatrixElement;
  treeFrenzy: { value: number };
  door(open: boolean, duration?: number): Promise<void>;
}

export interface Clock {
  /** Time the viewer set, and time that a scene adds as it races the hands, in milliseconds. */
  offset: number;
  race: number;
  /** The time on the dial, in milliseconds since midnight. Not wrapped. */
  time(): number;
  node: SVGGElement;
}

const defsFor = (svg: SVGSVGElement): { defs: SVGDefsElement; frost: SVGFEColorMatrixElement } => {
  const defs = el('defs', {}, svg);

  // Stockinette: columns of little V stitches, each with a lit upper edge and a shadowed lower one.
  const knit = el('pattern', { id: 'knit', width: 6, height: 5, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M 0.4 0.2 Q 1.2 3.6 3 4.8 M 5.6 0.2 Q 4.8 3.6 3 4.8', fill: 'none', stroke: '#000', 'stroke-opacity': 0.28, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, knit);
  el('path', { d: 'M 1.1 0.6 Q 1.7 2.6 2.7 3.6 M 4.9 0.6 Q 4.3 2.6 3.3 3.6', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.16, 'stroke-width': 0.8, 'stroke-linecap': 'round' }, knit);

  // One knitted stitch in a cell of side 1, centred on 0 0: two leaning loops that make a V.
  // It takes its colour from the <use> that stamps it.
  const stitch = el('g', { id: 'stitch' }, defs);
  for (const side of [-1, 1]) {
    el('ellipse', { cx: side * 0.23, cy: 0.02, rx: 0.25, ry: 0.5, transform: `rotate(${-side * 28} ${side * 0.23} 0.02)`, stroke: '#000', 'stroke-opacity': 0.32, 'stroke-width': 0.09 }, stitch);
    el('ellipse', { cx: side * 0.27, cy: -0.12, rx: 0.09, ry: 0.22, transform: `rotate(${-side * 28} ${side * 0.27} -0.12)`, fill: '#fff', opacity: 0.28 }, stitch);
  }

  const floorShadow = el('radialGradient', { id: 'floor-shadow' }, defs);
  el('stop', { offset: 0, 'stop-color': '#120804', 'stop-opacity': 0.55 }, floorShadow);
  el('stop', { offset: 0.6, 'stop-color': '#120804', 'stop-opacity': 0.3 }, floorShadow);
  el('stop', { offset: 1, 'stop-color': '#120804', 'stop-opacity': 0 }, floorShadow);

  // Firelight on the side that faces the hearth, and the cool shadow of the room on the other.
  const firelit = el('linearGradient', { id: 'firelit', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  for (const [offset, colour, opacity] of [
    [0, '#1a1030', 0.26],
    [0.3, '#1a1030', 0],
    [0.74, '#ffb35c', 0],
    [1, '#ff9a3c', 0.3],
  ] as const) {
    el('stop', { offset, 'stop-color': colour, 'stop-opacity': opacity }, firelit);
  }

  const scan = el('pattern', { id: 'scan', width: 4, height: 6, patternUnits: 'userSpaceOnUse' }, defs);
  el('rect', { width: 4, height: 6, fill: '#3d6bd6', opacity: 0.35 }, scan);
  el('rect', { width: 4, height: 2, fill: '#e8f0ff', opacity: 0.35 }, scan);

  const warm = el('radialGradient', { id: 'warm', cx: 0.54, cy: 0.7, r: 0.55 }, defs);
  el('stop', { offset: 0, 'stop-color': '#ffb060', 'stop-opacity': 0.22 }, warm);
  el('stop', { offset: 1, 'stop-color': '#ffb060', 'stop-opacity': 0 }, warm);

  const vignette = el('radialGradient', { id: 'vignette', cx: 0.5, cy: 0.5, r: 0.75 }, defs);
  el('stop', { offset: 0.55, 'stop-color': '#000', 'stop-opacity': 0 }, vignette);
  el('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0.6 }, vignette);

  const flame = el('linearGradient', { id: 'flame', x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#ff4d0a' }, flame);
  el('stop', { offset: 0.55, 'stop-color': '#ffa21a' }, flame);
  el('stop', { offset: 1, 'stop-color': '#fff2a8' }, flame);

  const hall = el('linearGradient', { id: 'hall', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#0c0705' }, hall);
  el('stop', { offset: 1, 'stop-color': '#2a1a10' }, hall);

  const glow = el('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  el('feGaussianBlur', { stdDeviation: 4, result: 'b' }, glow);
  const merge = el('feMerge', {}, glow);
  el('feMergeNode', { in: 'b' }, merge);
  el('feMergeNode', { in: 'SourceGraphic' }, merge);

  // Light in the middle of a round shape, shadow at its edges.
  const shade = el('linearGradient', { id: 'shade', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  for (const [offset, colour, opacity] of [
    [0, '#000', 0.3],
    [0.22, '#000', 0],
    [0.45, '#fff', 0.08],
    [0.7, '#000', 0],
    [1, '#000', 0.34],
  ] as const) {
    el('stop', { offset, 'stop-color': colour, 'stop-opacity': opacity }, shade);
  }

  const frostFilter = el('filter', { id: 'frost' }, defs);
  const frost = el('feColorMatrix', { type: 'matrix', values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0' }, frostFilter);

  return { defs, frost };
};

const drawWall = (root: SVGGElement): void => {
  scenery(root, parlourArt, 0, 0, W, H);
};

const drawWindow = (root: SVGGElement): Room['window'] => {
  const win = { x: 330, y: 150, w: 210, h: 290 };
  scenery(root, windowArt, 286, 107, 300, 372);
  const clip = el('clipPath', { id: 'window-clip' }, root);
  el('rect', { x: win.x, y: win.y, width: win.w, height: win.h }, clip);
  const glass = g(root, { 'clip-path': 'url(#window-clip)' });
  const flakes = Array.from({ length: 36 }, () => ({
    node: el('circle', { r: rand(1.2, 3), fill: '#fff', opacity: rand(0.5, 1) }, glass),
    x: rand(win.x, win.x + win.w),
    y: rand(win.y, win.y + win.h),
    v: rand(0.02, 0.06),
    drift: rand(0, 6),
  }));
  onRealTick((dt, t) => {
    for (const f of flakes) {
      f.y += f.v * dt;
      if (f.y > win.y + win.h) f.y = win.y - 4;
      set(f.node, { cx: f.x + Math.sin(t * 0.001 + f.drift) * 6, cy: f.y });
    }
  });
  return win;
};

const drawDoor = (root: SVGGElement): SVGGElement => {
  el('rect', { x: 56, y: 280, width: 200, height: FLOOR - 280, fill: '#2b170c' }, root);
  el('rect', { x: 66, y: 290, width: 180, height: FLOOR - 290, fill: 'url(#hall)' }, root);
  el('path', { d: 'M 66 290 L 246 290 L 230 330 L 82 330 Z', fill: '#000', opacity: 0.3 }, root);
  const leaf = g(root);
  scenery(leaf, doorArt, 66, 288, 180, FLOOR - 288);
  el('rect', { x: 44, y: 270, width: 224, height: 16, fill: '#3b2416' }, root);
  return leaf;
};

const drawFireplace = (root: SVGGElement, fire: { level: number }): void => {
  scenery(root, hearthArt, 607, 395, 506, 333);
  const glow = el('ellipse', { cx: 860, cy: 660, rx: 120, ry: 70, fill: '#ff7a1a', opacity: 0.35, filter: 'url(#glow)' }, root);
  const firebed = g(root, { transform: 'translate(860 689)' });
  const illustration = scenery(firebed, fireArt, -99, -134, 198, 134);
  const cinders = Array.from({ length: 12 }, (_, i) => ({
    spark: el('ellipse', { rx: 1.1 + (i % 3) * .3, ry: 2, fill: i % 2 ? '#fadb8d' : '#f29842' }, firebed),
    x: rand(-64, 64), phase: rand(0, 1),
  }));
  onRealTick((_dt, t) => {
    const flicker = 0.96 + 0.03 * Math.sin(t * .008) + 0.016 * Math.sin(t * .023);
    set(illustration, { transform: `scale(1 ${flicker * fire.level}) skewX(${Math.sin(t * .005) * 1.4})` });
    set(glow, { opacity: .31 * flicker * Math.min(1.6, fire.level) });
    for (const { spark, x, phase } of cinders) {
      const rise = (t / 2100 + phase) % 1;
      set(spark, { cx: x + 7 * Math.sin(rise * 9 + phase), cy: -24 - 130 * rise,
        opacity: Math.sin(rise * Math.PI) * Math.min(1, fire.level) });
    }
  });
};

const drawMantelThings = (root: SVGGElement, clock: Clock): void => {
  // Candlesticks.
  for (const [x, h] of [
    [668, 52],
    [722, 38],
  ] as const) {
    el('ellipse', { cx: x, cy: 396, rx: 16, ry: 5, fill: '#b8892e' }, root);
    el('rect', { x: x - 4, y: 370, width: 8, height: 26, fill: '#c99a3a' }, root);
    el('ellipse', { cx: x, cy: 370, rx: 12, ry: 4, fill: '#d9a441' }, root);
    el('rect', { x: x - 7, y: 370 - h, width: 14, height: h, rx: 2, fill: '#f4ead2' }, root);
    const flame = el('path', { d: 'M 0 0 Q -7 -10 0 -24 Q 7 -10 0 0 Z', fill: 'url(#flame)', filter: 'url(#glow)' }, root);
    const seed = x;
    onRealTick((_dt, t) => set(flame, { transform: `translate(${x} ${368 - h}) scale(1 ${0.85 + 0.2 * Math.sin(t * 0.02 + seed)}) skewX(${Math.sin(t * 0.009 + seed) * 8})` }));
  }

  // Clock.
  const box = clock.node;
  root.append(box);
  // Align the centre of the printed Roman dial with the pivot of the live hands.
  scenery(box, clockArt, 787, 201, 146, 197);
  // A window in the dial shows the sun by day and the moon by night, so 00:30 is not 12:30.
  const aperture = g(box);
  const sky = el('path', { d: 'M 846 270 A 14 14 0 0 1 874 270 Z', fill: '#16233f', stroke: '#c9a24a', 'stroke-width': 1.5 }, aperture);
  const disc = g(aperture, { 'clip-path': 'url(#aperture)' });
  const sun = el('circle', { cx: 860, cy: 266, r: 5, fill: '#ffd23f' }, disc);
  const moon = el('path', { d: 'M 863 260 A 6 6 0 1 0 866 270 A 5 5 0 1 1 863 260 Z', fill: '#f4ead2' }, disc);
  const hour = el('path', { d: 'M860 292 Q855 289 858 282 L857 276 Q854 273 860 261 Q866 273 863 276 L862 282 Q865 289 860 292Z', fill: '#332222', stroke: '#9b7335', 'stroke-width': .65 }, box);
  const minute = el('path', { d: 'M860 293 L858 289 L859 273 Q856 270 860 251 Q864 270 861 273 L862 289Z', fill: '#25201f', stroke: '#aa8644', 'stroke-width': .55 }, box);
  const second = el('line', { x1: 860, y1: 298, x2: 860, y2: 250, stroke: '#8b3132', 'stroke-width': 1.8 }, box);
  el('circle', { cx: 860, cy: 286, r: 5, fill: '#c9a24a' }, box);
  onRealTick(() => {
    const time = clock.time();
    const a = clockAngles(time);
    const night = isNight(time);
    set(sun, { opacity: night ? 0 : 1 });
    set(moon, { opacity: night ? 1 : 0 });
    set(sky, { fill: night ? '#16233f' : '#6fa8dc' });
    set(hour, { transform: `rotate(${a.hour} 860 286)` });
    set(minute, { transform: `rotate(${a.minute} 860 286)` });
    set(second, { transform: `rotate(${a.second} 860 286)` });
  });

  // An invisible pad so the whole clock is easy to click.
  el('rect', { x: 790, y: 216, width: 140, height: 184, fill: 'transparent' }, box);
};

const drawLetter = (root: SVGGElement): SVGGElement => {
  const letter = g(root, {
    class: 'letter',
    transform: 'translate(1028 398) rotate(-9)',
    role: 'button',
    tabindex: 0,
    'aria-label': 'A letter on the mantelpiece. Open it.',
  });
  el('rect', { x: -63, y: -82, width: 126, height: 102, fill: 'transparent' }, letter);
  scenery(letter, letterArt, -40, -54, 80, 53);
  const glint = el('path', { d: 'M 30 -66 L 33 -58 L 41 -55 L 33 -52 L 30 -44 L 27 -52 L 19 -55 L 27 -58 Z', fill: '#fff6c8', opacity: 0 }, letter);
  onRealTick((_dt, t) => set(glint, { opacity: Math.max(0, Math.sin(t * 0.0016)) ** 8 }));
  return letter;
};

const drawTree = (root: SVGGElement, frenzy: { value: number }): SVGGElement => {
  const cx = 1390;
  const tree = g(root, { class: 'tree' });
  scenery(tree, firArt, 1170, 76, 424, 674);
  const colours = ['#ffc869', '#ffe8a5', '#efa55f'];
  const lights: SVGCircleElement[] = [];
  for (let i = 0; i < 40; i += 1) {
    const y = rand(190, 700);
    const halfWidth = 40 + ((y - 160) / 560) * 170;
    lights.push(el('circle', { cx: cx + rand(-halfWidth, halfWidth) * 0.85, cy: y, r: 3, fill: colours[i % colours.length] ?? '#fff', filter: 'url(#glow)' }, tree));
  }
  onRealTick((_dt, t) => {
    const fast = frenzy.value;
    lights.forEach((light, i) => {
      const slow = 0.55 + 0.45 * Math.sin(t * 0.003 + i * 2.3);
      const blink = Math.sin(t * 0.05 + i * 1.7) > 0 ? 1 : 0.1;
      set(light, { opacity: lerp(slow, blink, fast) });
    });
  });
  scenery(tree, parcelArt, 1214, 669, 333, 115);
  return tree;
};

export const buildRoom = (host: HTMLElement): Room => {
  const svg = el('svg', {
    viewBox: `0 0 ${W} ${H}`,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'group',
    'aria-label': 'A Christmas living room with a fireplace, a clock and a letter on the mantelpiece, and a big tree in the corner.',
  });
  host.append(svg);
  const { defs, frost } = defsFor(svg);
  el('path', { d: 'M 846 270 A 14 14 0 0 1 874 270 Z' }, el('clipPath', { id: 'aperture' }, defs));
  const charFilter = el('filter', { id: 'char' }, defs);
  const charMatrix = el('feColorMatrix', { type: 'matrix', values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0' }, charFilter);
  const clock: Clock = {
    offset: 0,
    race: 0,
    time: () => warsawDayMs(new Date()) + clock.offset + clock.race,
    node: g(svg, {
      class: 'clock',
      role: 'button',
      tabindex: 0,
      'aria-label': 'The mantel clock. Open it to set the time.',
    }),
  };
  const fire = { level: 1 };
  const treeFrenzy = { value: 0 };

  const scene = g(svg, { class: 'room' });
  drawWall(scene);
  const win = drawWindow(scene);
  const leaf = drawDoor(scene);
  drawFireplace(scene, fire);
  drawMantelThings(scene, clock);
  const tree = drawTree(scene, treeFrenzy);
  const letter = drawLetter(scene);
  const letterGone = (): void => {
    letter.remove();
    el('ellipse', { cx: 1030, cy: 397, rx: 46, ry: 5, fill: '#1a0f08', opacity: 0.8 }, scene);
    for (let i = 0; i < 9; i += 1) {
      el('circle', { cx: 1000 + i * 7 + rand(-3, 3), cy: 395 + rand(-1.5, 1), r: rand(1.2, 2.8), fill: i % 3 ? '#8a8580' : '#4a4642' }, scene);
    }
  };
  const char = (node: Element, k: number): void => {
    const v = (a: number) => lerp(a, 0.12, k).toFixed(3);
    set(charMatrix, { values: `${v(1)} 0 0 0 ${(0.04 * k).toFixed(3)}  0 ${v(1)} 0 0 0  0 0 ${v(1)} 0 0  0 0 0 1 0` });
    set(node, { filter: 'url(#char)' });
  };

  const fxBack = g(svg, { class: 'fx-back' });
  const actors = g(svg, { class: 'actors' });
  const fxFront = g(svg, { class: 'fx-front' });
  el('rect', { width: W, height: H, fill: 'url(#warm)', 'pointer-events': 'none' }, svg);
  const dark = el('rect', { width: W, height: H, fill: '#05040c', opacity: 0, 'pointer-events': 'none' }, svg);
  el('rect', { width: W, height: H, fill: 'url(#vignette)', 'pointer-events': 'none' }, svg);
  const veil = el('rect', { width: W, height: H, fill: 'url(#scan)', opacity: 0, 'pointer-events': 'none' }, svg);

  let openness = 0;
  const door = (open: boolean, duration = 500): Promise<void> => {
    const from = openness;
    const to = open ? 1 : 0;
    return tween(
      duration,
      (k) => {
        openness = lerp(from, to, k);
        set(leaf, { transform: `translate(66 0) scale(${1 - openness * 0.84} 1) translate(-66 0)` });
      },
      open ? ease.out : ease.in,
    );
  };

  return {
    svg,
    defs,
    fxBack,
    actors,
    fxFront,
    tree,
    treeReach: { x: 1300, y: 470 },
    window: win,
    clock,
    fire,
    letter,
    letterGone,
    char,
    dark,
    veil,
    frost,
    treeFrenzy,
    door,
  };
};
