// The animation clock with no browser in it, so it can be tested.
// Scene tweens and tickers stop while the engine is paused and are dropped by cancel().
// Real ones (the room, the clock zoom) always run.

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
  real: boolean;
}

export type Ticker = (dt: number, time: number) => void;

export class Engine {
  speed = 1;
  paused = false;
  private sceneTime = 0;
  private realTime = 0;
  private readonly tweens = new Set<Tween>();
  private readonly tickers = new Map<Ticker, boolean>();

  /** Scene time in milliseconds. It does not move while paused. */
  now(): number {
    return this.sceneTime;
  }

  /** Advances by `ms` of wall time. A long gap (a hidden tab) counts as 100 ms. */
  step(ms: number): void {
    const dt = Math.min(100, ms) * this.speed;
    this.realTime += dt;
    if (!this.paused) this.sceneTime += dt;
    for (const tween of [...this.tweens]) {
      if (!tween.real && this.paused) continue;
      const time = tween.real ? this.realTime : this.sceneTime;
      const k = Math.min(1, (time - tween.start) / tween.duration);
      tween.step(tween.easing(k));
      if (k >= 1) {
        this.tweens.delete(tween);
        tween.done();
      }
    }
    for (const [ticker, real] of [...this.tickers]) {
      if (real) ticker(dt, this.realTime);
      else if (!this.paused) ticker(dt, this.sceneTime);
    }
  }

  tween(duration: number, step: (k: number) => void, easing: Easing = ease.inOut, real = false): Promise<void> {
    return new Promise((done) => {
      step(easing(0));
      this.tweens.add({ start: real ? this.realTime : this.sceneTime, duration: Math.max(1, duration), step, easing, done, real });
    });
  }

  wait(duration: number, real = false): Promise<void> {
    return this.tween(duration, () => {}, ease.linear, real);
  }

  /** Runs `fn` every frame until the returned function is called. */
  onTick(fn: Ticker, real = false): () => void {
    this.tickers.set(fn, real);
    return () => this.tickers.delete(fn);
  }

  /** Drops every scene tween and ticker. Their promises never settle. */
  cancel(): void {
    for (const tween of [...this.tweens]) if (!tween.real) this.tweens.delete(tween);
    for (const [ticker, real] of [...this.tickers]) if (!real) this.tickers.delete(ticker);
  }
}
