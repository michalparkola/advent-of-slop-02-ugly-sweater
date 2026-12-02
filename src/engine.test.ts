import { describe, expect, it } from 'vitest';
import { Engine, ease } from './engine';

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('Engine', () => {
  it('finishes a tween after its duration', async () => {
    const e = new Engine();
    const seen: number[] = [];
    let done = false;
    void e.tween(100, (k) => seen.push(k), ease.linear).then(() => (done = true));
    e.step(50);
    await settle();
    expect(done).toBe(false);
    e.step(50);
    await settle();
    expect(done).toBe(true);
    expect(seen.at(-1)).toBe(1);
  });

  it('plays faster with a higher speed', async () => {
    const e = new Engine();
    e.speed = 2;
    let done = false;
    void e.wait(100).then(() => (done = true));
    e.step(50);
    await settle();
    expect(done).toBe(true);
  });

  it('does not let one long frame jump ahead by more than 100 ms', async () => {
    const e = new Engine();
    let done = false;
    void e.wait(150).then(() => (done = true));
    e.step(5000);
    await settle();
    expect(done).toBe(false);
  });

  it('holds scene tweens and tickers while paused, but plays real ones', async () => {
    const e = new Engine();
    let scene = false;
    let real = false;
    let sceneTicks = 0;
    let realTicks = 0;
    void e.wait(50).then(() => (scene = true));
    void e.wait(50, true).then(() => (real = true));
    e.onTick(() => (sceneTicks += 1));
    e.onTick(() => (realTicks += 1), true);
    e.paused = true;
    e.step(60);
    await settle();
    expect(scene).toBe(false);
    expect(real).toBe(true);
    expect(sceneTicks).toBe(0);
    expect(realTicks).toBe(1);
    e.paused = false;
    e.step(60);
    await settle();
    expect(scene).toBe(true);
    expect(sceneTicks).toBe(1);
  });

  it('keeps scene time still while paused', () => {
    const e = new Engine();
    e.step(40);
    e.paused = true;
    e.step(40);
    expect(e.now()).toBe(40);
  });

  it('cancels scene tweens and tickers so they never finish, and keeps real ones', async () => {
    const e = new Engine();
    let scene = false;
    let real = false;
    let sceneTicks = 0;
    let realTicks = 0;
    void e.wait(50).then(() => (scene = true));
    void e.wait(50, true).then(() => (real = true));
    e.onTick(() => (sceneTicks += 1));
    e.onTick(() => (realTicks += 1), true);
    e.cancel();
    e.step(60);
    await settle();
    expect(scene).toBe(false);
    expect(real).toBe(true);
    expect(sceneTicks).toBe(0);
    expect(realTicks).toBe(1);
  });

  it('plays new scene tweens after a cancel', async () => {
    const e = new Engine();
    e.cancel();
    let done = false;
    void e.wait(10).then(() => (done = true));
    e.step(20);
    await settle();
    expect(done).toBe(true);
  });
});
