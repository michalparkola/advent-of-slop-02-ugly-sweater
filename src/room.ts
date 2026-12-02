// The living room: wall, door, window, fireplace with the clock and the letter, and the big tree in the corner.
import { ease, lerp, onRealTick, rand, tween } from './anim';
import { clockAngles, isNight, warsawDayMs } from './logic';
import { el, g, set } from './svg';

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

  const wall = el('pattern', { id: 'wallpaper', width: 56, height: 56, patternUnits: 'userSpaceOnUse' }, defs);
  el('rect', { width: 56, height: 56, fill: '#1f4a37' }, wall);
  el('rect', { x: 0, width: 5, height: 56, fill: '#24543f' }, wall);
  el('rect', { x: 28, width: 2, height: 56, fill: '#2a5d46' }, wall);
  el('path', { d: 'M 14 18 L 20 28 L 14 38 L 8 28 Z', fill: '#c9a24a', opacity: 0.28 }, wall);
  el('path', { d: 'M 42 46 L 46 52 L 42 58 L 38 52 Z M 42 -10 L 46 -4 L 42 2 L 38 -4 Z', fill: '#c9a24a', opacity: 0.18 }, wall);

  const bricks = el('pattern', { id: 'bricks', width: 60, height: 30, patternUnits: 'userSpaceOnUse' }, defs);
  el('rect', { width: 60, height: 30, fill: '#6e2a1f' }, bricks);
  el('path', { d: 'M 0 1 H 60 M 0 16 H 60 M 30 1 V 15 M 0 16 V 30 M 60 16 V 30', stroke: '#4a1a12', 'stroke-width': 3 }, bricks);
  el('rect', { x: 4, y: 4, width: 22, height: 4, fill: '#8a3a2a', opacity: 0.6 }, bricks);
  el('rect', { x: 36, y: 19, width: 18, height: 4, fill: '#8a3a2a', opacity: 0.6 }, bricks);

  const knit = el('pattern', { id: 'knit', width: 8, height: 8, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M 0 1 L 4 6.5 L 8 1', fill: 'none', stroke: '#000', 'stroke-opacity': 0.22, 'stroke-width': 1.4 }, knit);
  el('path', { d: 'M 1 3 L 4 7', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.1, 'stroke-width': 1 }, knit);

  const scan = el('pattern', { id: 'scan', width: 4, height: 6, patternUnits: 'userSpaceOnUse' }, defs);
  el('rect', { width: 4, height: 6, fill: '#3d6bd6', opacity: 0.35 }, scan);
  el('rect', { width: 4, height: 2, fill: '#e8f0ff', opacity: 0.35 }, scan);

  const sky = el('linearGradient', { id: 'sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#0b1633' }, sky);
  el('stop', { offset: 1, 'stop-color': '#2c4b86' }, sky);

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
  el('rect', { width: W, height: FLOOR, fill: 'url(#wallpaper)' }, root);
  el('rect', { width: W, height: 26, fill: '#3b2416' }, root);
  el('rect', { y: 26, width: W, height: 6, fill: '#5b3a22' }, root);
  el('rect', { y: 552, width: W, height: FLOOR - 552, fill: '#55311d' }, root);
  for (let x = 20; x < W; x += 150) {
    el('rect', { x, y: 576, width: 120, height: 104, rx: 3, fill: 'none', stroke: '#3e2213', 'stroke-width': 4 }, root);
  }
  el('rect', { y: 548, width: W, height: 12, fill: '#7a4a2c' }, root);

  // Floor boards that run towards the back.
  el('rect', { y: FLOOR, width: W, height: H - FLOOR, fill: '#6b3d20' }, root);
  for (let i = -14; i <= 14; i += 1) {
    el('line', { x1: 800 + i * 62, y1: FLOOR, x2: 800 + i * 170, y2: H, stroke: '#4f2b15', 'stroke-width': 3 }, root);
  }
  for (const y of [736, 778, 834]) el('line', { x1: 0, y1: y, x2: W, y2: y, stroke: '#5a3219', 'stroke-width': 2 }, root);
  el('rect', { y: FLOOR - 12, width: W, height: 16, fill: '#2e1a0e' }, root);

  // Rug.
  el('ellipse', { cx: 720, cy: 812, rx: 440, ry: 72, fill: '#7c1720' }, root);
  el('ellipse', { cx: 720, cy: 812, rx: 400, ry: 56, fill: 'none', stroke: '#d9a441', 'stroke-width': 5, 'stroke-dasharray': '18 10' }, root);
  el('ellipse', { cx: 720, cy: 812, rx: 300, ry: 36, fill: 'none', stroke: '#e9d6a6', 'stroke-width': 3 }, root);
};

const drawWindow = (root: SVGGElement): Room['window'] => {
  const win = { x: 330, y: 150, w: 210, h: 290 };
  const clip = el('clipPath', { id: 'window-clip' }, root);
  el('rect', { x: win.x, y: win.y, width: win.w, height: win.h }, clip);
  const glass = g(root, { 'clip-path': 'url(#window-clip)' });
  el('rect', { x: win.x, y: win.y, width: win.w, height: win.h, fill: 'url(#sky)' }, glass);
  el('circle', { cx: 492, cy: 200, r: 19, fill: '#f6efcf' }, glass);
  el('circle', { cx: 500, cy: 194, r: 17, fill: '#16264f', opacity: 0.35 }, glass);
  el('path', { d: 'M 330 400 Q 400 360 460 392 Q 510 370 540 384 V 440 H 330 Z', fill: '#dfe8f5' }, glass);
  el('path', { d: 'M 360 392 L 376 352 L 392 392 Z M 470 392 L 488 340 L 506 392 Z', fill: '#16402e' }, glass);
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
  el('rect', { x: win.x, y: win.y, width: win.w, height: win.h, fill: 'none', stroke: '#e9dfc7', 'stroke-width': 12 }, root);
  el('path', { d: `M ${win.x + win.w / 2} ${win.y} V ${win.y + win.h} M ${win.x} ${win.y + 130} H ${win.x + win.w}`, stroke: '#e9dfc7', 'stroke-width': 8 }, root);
  el('rect', { x: 316, y: 438, width: 238, height: 18, rx: 3, fill: '#d8ccb0' }, root);
  el('path', { d: 'M 336 438 Q 360 426 390 434 Q 430 424 470 434 Q 510 426 534 438 Z', fill: '#fff' }, root);
  // Curtains and valance.
  for (const side of [-1, 1]) {
    const x = side < 0 ? 300 : 570;
    const inner = side < 0 ? 372 : 498;
    el('path', { d: `M ${x} 140 L ${inner} 140 Q ${inner - side * 10} 260 ${x + side * -14} 330 Q ${x - side * 12} 460 ${x} 520 Z`, fill: '#8c1d24' }, root);
    el('path', { d: `M ${(x + inner) / 2} 150 Q ${(x + inner) / 2 - side * 10} 260 ${x - side * 10} 330`, fill: 'none', stroke: '#6a121a', 'stroke-width': 4 }, root);
    el('ellipse', { cx: x - side * 12, cy: 330, rx: 14, ry: 8, fill: '#d9a441' }, root);
  }
  el('rect', { x: 292, y: 124, width: 286, height: 30, rx: 4, fill: '#6a121a' }, root);
  for (let x = 300; x < 572; x += 34) el('path', { d: `M ${x} 152 Q ${x + 17} 172 ${x + 34} 152 Z`, fill: '#6a121a' }, root);
  return win;
};

const drawDoor = (root: SVGGElement): SVGGElement => {
  el('rect', { x: 56, y: 280, width: 200, height: FLOOR - 280, fill: '#2b170c' }, root);
  el('rect', { x: 66, y: 290, width: 180, height: FLOOR - 290, fill: 'url(#hall)' }, root);
  el('path', { d: 'M 66 290 L 246 290 L 230 330 L 82 330 Z', fill: '#000', opacity: 0.3 }, root);
  const leaf = g(root);
  el('rect', { x: 66, y: 290, width: 180, height: FLOOR - 290, fill: '#7a3f1d', stroke: '#4c260f', 'stroke-width': 3 }, leaf);
  el('rect', { x: 88, y: 314, width: 136, height: 150, rx: 4, fill: 'none', stroke: '#5a2d12', 'stroke-width': 6 }, leaf);
  el('rect', { x: 88, y: 486, width: 136, height: 190, rx: 4, fill: 'none', stroke: '#5a2d12', 'stroke-width': 6 }, leaf);
  el('circle', { cx: 224, cy: 500, r: 8, fill: '#d9a441' }, leaf);
  // A small wreath on the door.
  el('circle', { cx: 156, cy: 388, r: 34, fill: 'none', stroke: '#1f5c2c', 'stroke-width': 16 }, leaf);
  el('circle', { cx: 156, cy: 388, r: 34, fill: 'none', stroke: '#2f7a3b', 'stroke-width': 6, 'stroke-dasharray': '4 8' }, leaf);
  el('path', { d: 'M 146 420 L 156 410 L 166 420 L 156 432 Z', fill: '#c21d2c' }, leaf);
  el('rect', { x: 44, y: 270, width: 224, height: 16, fill: '#3b2416' }, root);
  return leaf;
};

const drawFireplace = (root: SVGGElement, fire: { level: number }): void => {
  el('rect', { x: 650, y: 420, width: 420, height: FLOOR - 420, fill: 'url(#bricks)' }, root);
  el('path', { d: 'M 735 705 V 545 Q 735 492 788 492 H 932 Q 985 492 985 545 V 705 Z', fill: '#120906' }, root);
  const glow = el('ellipse', { cx: 860, cy: 660, rx: 120, ry: 70, fill: '#ff7a1a', opacity: 0.35, filter: 'url(#glow)' }, root);
  const flames = [
    { x: 800, h: 90, w: 32 },
    { x: 860, h: 130, w: 44 },
    { x: 918, h: 100, w: 34 },
    { x: 830, h: 70, w: 24 },
    { x: 892, h: 76, w: 26 },
  ].map((f, i) => ({
    ...f,
    i,
    node: el('path', { d: `M ${-f.w} 0 Q ${-f.w} ${-f.h * 0.5} 0 ${-f.h} Q ${f.w} ${-f.h * 0.5} ${f.w} 0 Z`, fill: 'url(#flame)' }, root),
  }));
  onRealTick((_dt, t) => {
    for (const f of flames) {
      const k = (0.82 + 0.22 * Math.sin(t * 0.011 + f.i * 2.1) + 0.06 * Math.sin(t * 0.031 + f.i)) * fire.level;
      const w = (1 + 0.06 * Math.sin(t * 0.017 + f.i)) * Math.min(1.3, 0.35 + 0.65 * fire.level);
      set(f.node, { transform: `translate(${f.x} 682) scale(${w} ${k}) skewX(${Math.sin(t * 0.007 + f.i) * 6})` });
    }
    set(glow, { opacity: (0.3 + 0.08 * Math.sin(t * 0.013)) * Math.min(1.6, fire.level) });
  });
  el('rect', { x: 780, y: 672, width: 160, height: 22, rx: 11, fill: '#5a3418', transform: 'rotate(-4 860 683)' }, root);
  el('rect', { x: 790, y: 680, width: 150, height: 20, rx: 10, fill: '#4a2a14', transform: 'rotate(5 860 690)' }, root);
  el('path', { d: 'M 770 700 V 660 M 800 700 V 650 M 920 700 V 650 M 950 700 V 660 M 764 690 H 956', stroke: '#111', 'stroke-width': 6 }, root);
  el('rect', { x: 630, y: 698, width: 460, height: 30, rx: 3, fill: '#6d635a' }, root);
  el('rect', { x: 630, y: 698, width: 460, height: 6, fill: '#8a8076' }, root);
  // Mantel.
  el('rect', { x: 640, y: 424, width: 440, height: 18, fill: '#3a2010' }, root);
  el('rect', { x: 622, y: 396, width: 476, height: 30, rx: 3, fill: '#4a2a17' }, root);
  el('rect', { x: 622, y: 396, width: 476, height: 5, fill: '#6b4226' }, root);
};

const drawGarlandAndStockings = (root: SVGGElement): void => {
  const lights: SVGCircleElement[] = [];
  const colours = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7cff6b', '#ff7ae0'];
  for (const x of [700, 1020]) {
    const colour = x === 700 ? '#c21d2c' : '#1f7a3b';
    el('path', { d: `M ${x - 22} 446 V 520 Q ${x - 22} 546 ${x + 4} 546 H ${x + 38} Q ${x + 50} 546 ${x + 50} 530 Q ${x + 50} 516 ${x + 30} 514 L ${x + 22} 514 V 446 Z`, fill: colour }, root);
    el('rect', { x: x - 28, y: 440, width: 56, height: 22, rx: 8, fill: '#f4ead2' }, root);
  }
  let d = 'M 630 432';
  for (let x = 630; x < 1090; x += 46) d += ` Q ${x + 23} 470 ${x + 46} 432`;
  el('path', { d, fill: 'none', stroke: '#1d5228', 'stroke-width': 16, 'stroke-linecap': 'round' }, root);
  el('path', { d, fill: 'none', stroke: '#2f7a3b', 'stroke-width': 6, 'stroke-dasharray': '3 7' }, root);
  for (let x = 640, i = 0; x < 1090; x += 23, i += 1) {
    const y = 432 + Math.abs(Math.sin(((x - 630) / 46) * Math.PI)) * 18;
    lights.push(el('circle', { cx: x, cy: y + 4, r: 4.5, fill: colours[i % colours.length] ?? '#fff' }, root));
  }
  onRealTick((_dt, t) => {
    lights.forEach((light, i) => set(light, { opacity: 0.55 + 0.45 * Math.sin(t * 0.004 + i * 1.3) }));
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
  el('path', { d: 'M 796 398 V 276 Q 796 220 860 220 Q 924 220 924 276 V 398 Z', fill: '#5b3217', stroke: '#3a1f0d', 'stroke-width': 4 }, box);
  el('rect', { x: 788, y: 388, width: 144, height: 10, rx: 3, fill: '#3a1f0d' }, box);
  el('circle', { cx: 860, cy: 286, r: 52, fill: '#f5ecd4', stroke: '#c9a24a', 'stroke-width': 6 }, box);
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    const r1 = i % 3 === 0 ? 38 : 42;
    el('line', { x1: 860 + Math.sin(a) * r1, y1: 286 - Math.cos(a) * r1, x2: 860 + Math.sin(a) * 47, y2: 286 - Math.cos(a) * 47, stroke: '#3a1f0d', 'stroke-width': i % 3 === 0 ? 4 : 2 }, box);
  }
  // A window in the dial shows the sun by day and the moon by night, so 00:30 is not 12:30.
  const aperture = g(box);
  const sky = el('path', { d: 'M 846 270 A 14 14 0 0 1 874 270 Z', fill: '#16233f', stroke: '#c9a24a', 'stroke-width': 1.5 }, aperture);
  const disc = g(aperture, { 'clip-path': 'url(#aperture)' });
  const sun = el('circle', { cx: 860, cy: 266, r: 5, fill: '#ffd23f' }, disc);
  const moon = el('path', { d: 'M 863 260 A 6 6 0 1 0 866 270 A 5 5 0 1 1 863 260 Z', fill: '#f4ead2' }, disc);
  el('rect', { x: 838, y: 346, width: 44, height: 40, rx: 4, fill: '#1c0f06' }, box);
  const pendulum = g(box);
  el('line', { x1: 860, y1: 346, x2: 860, y2: 372, stroke: '#c9a24a', 'stroke-width': 2 }, pendulum);
  el('circle', { cx: 860, cy: 376, r: 7, fill: '#d9a441' }, pendulum);
  const hour = el('line', { x1: 860, y1: 292, x2: 860, y2: 258, stroke: '#2a1408', 'stroke-width': 7, 'stroke-linecap': 'round' }, box);
  const minute = el('line', { x1: 860, y1: 294, x2: 860, y2: 244, stroke: '#2a1408', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, box);
  const second = el('line', { x1: 860, y1: 298, x2: 860, y2: 242, stroke: '#b3202c', 'stroke-width': 1.8 }, box);
  el('circle', { cx: 860, cy: 286, r: 5, fill: '#c9a24a' }, box);
  onRealTick((_dt, t) => {
    const time = clock.time();
    const a = clockAngles(time);
    const night = isNight(time);
    set(sun, { opacity: night ? 0 : 1 });
    set(moon, { opacity: night ? 1 : 0 });
    set(sky, { fill: night ? '#16233f' : '#6fa8dc' });
    set(hour, { transform: `rotate(${a.hour} 860 286)` });
    set(minute, { transform: `rotate(${a.minute} 860 286)` });
    set(second, { transform: `rotate(${a.second} 860 286)` });
    set(pendulum, { transform: `rotate(${Math.sin(t * 0.00314) * 14} 860 346)` });
  });

  // Wreath above the mantel.
  el('circle', { cx: 860, cy: 128, r: 56, fill: 'none', stroke: '#1d5228', 'stroke-width': 28 }, root);
  el('circle', { cx: 860, cy: 128, r: 56, fill: 'none', stroke: '#2f7a3b', 'stroke-width': 10, 'stroke-dasharray': '5 9' }, root);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    el('circle', { cx: 860 + Math.cos(a) * 56, cy: 128 + Math.sin(a) * 56, r: 6, fill: '#d22630' }, root);
  }
  el('path', { d: 'M 860 186 L 826 166 L 830 202 Z M 860 186 L 894 166 L 890 202 Z', fill: '#c21d2c' }, root);
  el('path', { d: 'M 860 186 L 846 230 M 860 186 L 876 228', stroke: '#c21d2c', 'stroke-width': 8 }, root);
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
  el('rect', { x: -44, y: -70, width: 88, height: 70, fill: 'transparent' }, letter);
  el('rect', { x: -38, y: -56, width: 76, height: 54, rx: 3, fill: '#efe1bf', stroke: '#b89c66', 'stroke-width': 2, class: 'paper' }, letter);
  el('path', { d: 'M -38 -56 L 0 -26 L 38 -56', fill: 'none', stroke: '#b89c66', 'stroke-width': 2 }, letter);
  el('circle', { cx: 0, cy: -26, r: 8, fill: '#8f1620' }, letter);
  el('path', { d: 'M -4 -28 L 0 -22 L 4 -28', fill: 'none', stroke: '#d65060', 'stroke-width': 1.6 }, letter);
  const glint = el('path', { d: 'M 30 -66 L 33 -58 L 41 -55 L 33 -52 L 30 -44 L 27 -52 L 19 -55 L 27 -58 Z', fill: '#fff6c8', opacity: 0 }, letter);
  onRealTick((_dt, t) => set(glint, { opacity: Math.max(0, Math.sin(t * 0.0016)) ** 8 }));
  return letter;
};

const drawTree = (root: SVGGElement, frenzy: { value: number }): SVGGElement => {
  const cx = 1390;
  const tree = g(root, { class: 'tree' });
  el('rect', { x: 1374, y: 690, width: 32, height: 52, fill: '#4a2a14' }, tree);
  el('ellipse', { cx, cy: 744, rx: 120, ry: 20, fill: '#8c1d24' }, tree);
  const tiers = [
    [150, 300, 70],
    [228, 404, 108],
    [318, 512, 142],
    [418, 620, 172],
    [516, 718, 196],
  ] as const;
  for (const [top, bottom, w] of [...tiers].reverse()) {
    let d = `M ${cx} ${top} L ${cx + w} ${bottom}`;
    const steps = 5;
    for (let i = 0; i < steps; i += 1) {
      const x1 = cx + w - ((i + 1) * 2 * w) / steps;
      d += ` Q ${x1 + w / steps} ${bottom + 18} ${x1} ${bottom}`;
    }
    d += ' Z';
    el('path', { d, fill: '#1c5a2c', stroke: '#123f1e', 'stroke-width': 3 }, tree);
    el('path', { d: `M ${cx} ${top + 8} L ${cx + w * 0.9} ${bottom - 4} L ${cx + w * 0.4} ${bottom - 2} Z`, fill: '#0f3a1a', opacity: 0.35 }, tree);
  }
  for (const [y, w] of [
    [270, 60],
    [380, 96],
    [486, 128],
    [596, 160],
  ] as const) {
    el('path', { d: `M ${cx - w} ${y - 30} Q ${cx} ${y + 20} ${cx + w} ${y - 50}`, fill: 'none', stroke: '#e8c04a', 'stroke-width': 4, 'stroke-dasharray': '2 5' }, tree);
  }
  const ornaments: [number, number, string][] = [
    [1360, 280, '#d22630'], [1420, 350, '#3d7be0'], [1340, 420, '#e8c04a'], [1440, 460, '#d22630'],
    [1300, 540, '#c0c6d0'], [1400, 560, '#3d7be0'], [1480, 590, '#e8c04a'], [1330, 650, '#d22630'],
    [1430, 680, '#c0c6d0'], [1260, 690, '#e8c04a'], [1520, 700, '#d22630'], [1380, 470, '#c0c6d0'],
  ];
  for (const [x, y, colour] of ornaments) {
    el('circle', { cx: x, cy: y, r: 12, fill: colour }, tree);
    el('circle', { cx: x - 4, cy: y - 4, r: 3.5, fill: '#fff', opacity: 0.6 }, tree);
    el('rect', { x: x - 4, y: y - 16, width: 8, height: 5, fill: '#c9a24a' }, tree);
  }
  const colours = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7cff6b', '#ff7ae0'];
  const lights: SVGCircleElement[] = [];
  for (let i = 0; i < 40; i += 1) {
    const y = rand(190, 700);
    const halfWidth = 40 + ((y - 160) / 560) * 170;
    lights.push(el('circle', { cx: cx + rand(-halfWidth, halfWidth) * 0.85, cy: y, r: 5, fill: colours[i % colours.length] ?? '#fff', filter: 'url(#glow)' }, tree));
  }
  onRealTick((_dt, t) => {
    const fast = frenzy.value;
    lights.forEach((light, i) => {
      const slow = 0.55 + 0.45 * Math.sin(t * 0.003 + i * 2.3);
      const blink = Math.sin(t * 0.05 + i * 1.7) > 0 ? 1 : 0.1;
      set(light, { opacity: lerp(slow, blink, fast) });
    });
  });
  el('path', { d: starPath(cx, 140, 34, 14), fill: '#ffd23f', stroke: '#e0a800', 'stroke-width': 2, filter: 'url(#glow)' }, tree);
  // Presents.
  const present = (x: number, y: number, w: number, h: number, box: string, ribbon: string): void => {
    el('rect', { x, y, width: w, height: h, fill: box }, tree);
    el('rect', { x: x + w / 2 - 6, y, width: 12, height: h, fill: ribbon }, tree);
    el('rect', { x, y: y + h / 2 - 5, width: w, height: 10, fill: ribbon }, tree);
    el('path', { d: `M ${x + w / 2} ${y} q -22 -22 -24 -4 q 4 8 24 4 q 22 -22 24 -4 q -4 8 -24 4`, fill: ribbon }, tree);
  };
  present(1226, 700, 84, 64, '#b3202c', '#e8c04a');
  present(1452, 688, 92, 80, '#2c5aa8', '#f4ead2');
  present(1330, 730, 62, 46, '#2f8a3b', '#d22630');
  return tree;
};

const starPath = (cx: number, cy: number, outer: number, inner: number): string => {
  let d = '';
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'} ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r} `;
  }
  return `${d}Z`;
};

export const buildRoom = (host: HTMLElement): Room => {
  const svg = el('svg', {
    viewBox: `0 0 ${W} ${H}`,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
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
  drawGarlandAndStockings(scene);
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
