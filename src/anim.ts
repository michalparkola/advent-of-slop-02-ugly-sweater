// One animation loop for the whole page: tweens that a scene can await, and tickers that run every frame.
import { Engine, type Easing, type Ticker, ease } from './engine';

export { ease, type Easing };

const engine = new Engine();
let lastFrame: number | undefined;
const frame = (stamp: number): void => {
  engine.step(lastFrame === undefined ? 16 : stamp - lastFrame);
  lastFrame = stamp;
  requestAnimationFrame(frame);
};

export const startAnimation = (): void => {
  requestAnimationFrame(frame);
};

/** Plays everything faster or slower. Used by the development switches. */
export const setSpeed = (value: number): void => {
  engine.speed = value;
};

/** Freezes the scene. The room and the clock zoom keep moving. */
export const setPaused = (value: boolean): void => {
  engine.paused = value;
};

/** Stops the scene that plays now, for good. */
export const cancelScene = (): void => engine.cancel();

export const now = (): number => engine.now();

export const tween = (duration: number, step: (k: number) => void, easing: Easing = ease.inOut): Promise<void> =>
  engine.tween(duration, step, easing);

export const wait = (duration: number): Promise<void> => engine.wait(duration);

/** Runs `fn` every frame until the returned function is called. */
export const onTick = (fn: Ticker): (() => void) => engine.onTick(fn);

/** A tween and a ticker that run while the scene is paused, and survive a cancel. */
export const realTween = (duration: number, step: (k: number) => void, easing: Easing = ease.inOut): Promise<void> =>
  engine.tween(duration, step, easing, true);
export const onRealTick = (fn: Ticker): (() => void) => engine.onTick(fn, true);

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;
