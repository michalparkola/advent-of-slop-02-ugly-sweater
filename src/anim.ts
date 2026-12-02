// One animation loop for the whole page: tweens that a scene can await, and tickers that run every frame.

export type Easing = (k: number) => number;

export const ease = {
  linear: (k: number) => k,
  in: (k: number) => k * k * k,
  out: (k: number) => 1 - (1 - k) ** 3,
  inOut: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  outBack: (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2,
} satisfies Record<string, Easing>;

interface Tween {
  start: number;
  duration: number;
  step: (k: number) => void;
  easing: Easing;
  done: () => void;
}

type Ticker = (dt: number, time: number) => void;

let speed = 1;
let time = 0;
let lastFrame: number | undefined;
const tweens = new Set<Tween>();
const tickers = new Set<Ticker>();

/** Plays everything faster or slower. Used by the development switches. */
export const setSpeed = (value: number): void => {
  speed = value;
};

export const now = (): number => time;

const frame = (stamp: number): void => {
  // A hidden tab stops frames; do not jump ahead by the whole pause.
  const dt = Math.min(100, lastFrame === undefined ? 16 : stamp - lastFrame) * speed;
  lastFrame = stamp;
  time += dt;
  for (const tween of [...tweens]) {
    const k = Math.min(1, (time - tween.start) / tween.duration);
    tween.step(tween.easing(k));
    if (k >= 1) {
      tweens.delete(tween);
      tween.done();
    }
  }
  for (const ticker of [...tickers]) ticker(dt, time);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

export const tween = (duration: number, step: (k: number) => void, easing: Easing = ease.inOut): Promise<void> =>
  new Promise((done) => {
    step(easing(0));
    tweens.add({ start: time, duration: Math.max(1, duration), step, easing, done });
  });

export const wait = (duration: number): Promise<void> => tween(duration, () => {}, ease.linear);

/** Runs `fn` every frame until the returned function is called. */
export const onTick = (fn: Ticker): (() => void) => {
  tickers.add(fn);
  return () => tickers.delete(fn);
};

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;
