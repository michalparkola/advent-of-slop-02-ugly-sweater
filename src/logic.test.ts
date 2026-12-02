import { describe, expect, it } from 'vitest';
import {
  RAVENS_COOKIE,
  ScenePicker,
  clockAngles,
  hasSeenRavens,
  isMidnightHourInWarsaw,
  ravensCookie,
  shouldPlayRavens,
} from './logic';

// A random source that always returns the same values, in order, then repeats them.
const sequence = (...values: number[]): (() => number) => {
  let i = 0;
  return () => {
    const value = values[i % values.length] ?? 0;
    i += 1;
    return value;
  };
};

describe('ScenePicker', () => {
  const ids = ['tree', 'threads', 'candles', 'snowman', 'gingerbread'] as const;

  it('plays every variant once before any repeats', () => {
    const picker = new ScenePicker(ids, Math.random);
    const first = Array.from({ length: ids.length }, () => picker.next());
    expect(new Set(first).size).toBe(ids.length);
  });

  it('does not repeat the last scene of a round as the first of the next', () => {
    for (let run = 0; run < 200; run += 1) {
      const picker = new ScenePicker(ids, Math.random);
      let previous = '';
      for (let n = 0; n < ids.length * 6; n += 1) {
        const scene = picker.next();
        expect(scene).not.toBe(previous);
        previous = scene;
      }
    }
  });

  it('starts every round with the full pool again', () => {
    const picker = new ScenePicker(ids, Math.random);
    for (let round = 0; round < 4; round += 1) {
      const played = Array.from({ length: ids.length }, () => picker.next());
      expect([...played].sort()).toEqual([...ids].sort());
    }
  });

  it('uses the random source to choose', () => {
    // Always the first remaining candidate.
    const picker = new ScenePicker(ids, sequence(0));
    expect(picker.next()).toBe('tree');
    expect(picker.next()).toBe('threads');
  });

  it('can be told which scene played last, so it is not chosen first', () => {
    const picker = new ScenePicker(ids, sequence(0));
    picker.markPlayed('tree');
    expect(picker.next()).toBe('threads');
  });
});

describe('isMidnightHourInWarsaw', () => {
  it('is true at 00:30 in Warsaw in winter (UTC+1)', () => {
    expect(isMidnightHourInWarsaw(new Date('2026-12-02T23:30:00Z'))).toBe(true);
  });
  it('is true at 00:00 exactly', () => {
    expect(isMidnightHourInWarsaw(new Date('2026-12-02T23:00:00Z'))).toBe(true);
  });
  it('is false at 23:59 in Warsaw', () => {
    expect(isMidnightHourInWarsaw(new Date('2026-12-02T22:59:00Z'))).toBe(false);
  });
  it('is false at 01:00 in Warsaw', () => {
    expect(isMidnightHourInWarsaw(new Date('2026-12-03T00:00:00Z'))).toBe(false);
  });
  it('follows summer time (UTC+2)', () => {
    expect(isMidnightHourInWarsaw(new Date('2026-07-01T22:30:00Z'))).toBe(true);
    expect(isMidnightHourInWarsaw(new Date('2026-07-01T23:30:00Z'))).toBe(false);
  });
});

describe('ravens cookie', () => {
  it('is not seen with no cookies', () => {
    expect(hasSeenRavens('')).toBe(false);
  });
  it('is seen when the cookie is among others', () => {
    expect(hasSeenRavens(`a=1; ${RAVENS_COOKIE}=1; b=2`)).toBe(true);
  });
  it('does not match a cookie whose name only ends the same', () => {
    expect(hasSeenRavens(`x${RAVENS_COOKIE}=1`)).toBe(false);
  });
  it('writes a cookie that lasts and is read back as seen', () => {
    const written = ravensCookie();
    expect(written).toMatch(/max-age=\d{8,}/);
    expect(hasSeenRavens(written.split(';')[0] ?? '')).toBe(true);
  });
});

describe('shouldPlayRavens', () => {
  const midnight = new Date('2026-12-02T23:30:00Z');
  const noon = new Date('2026-12-02T11:00:00Z');
  it('plays in the midnight hour for a first-time viewer', () => {
    expect(shouldPlayRavens(midnight, '')).toBe(true);
  });
  it('does not play for a viewer who has seen it', () => {
    expect(shouldPlayRavens(midnight, `${RAVENS_COOKIE}=1`)).toBe(false);
  });
  it('does not play outside the midnight hour', () => {
    expect(shouldPlayRavens(noon, '')).toBe(false);
  });
});

describe('clockAngles', () => {
  it('points both hands up at 12:00', () => {
    const a = clockAngles(new Date(2026, 11, 2, 12, 0, 0), 0);
    expect(a.hour).toBeCloseTo(0);
    expect(a.minute).toBeCloseTo(0);
  });
  it('shows 3:30', () => {
    const a = clockAngles(new Date(2026, 11, 2, 15, 30, 0), 0);
    expect(a.hour).toBeCloseTo(105);
    expect(a.minute).toBeCloseTo(180);
  });
  it('adds the offset as extra time, so an hour turns the minute hand once', () => {
    const now = new Date(2026, 11, 2, 15, 30, 0);
    const a = clockAngles(now, 0);
    const b = clockAngles(now, 3_600_000);
    expect(b.minute - a.minute).toBeCloseTo(360);
    expect(b.hour - a.hour).toBeCloseTo(30);
  });
});
