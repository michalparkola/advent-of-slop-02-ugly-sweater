import { describe, expect, it } from 'vitest';
import {
  RAVENS_COOKIE,
  ScenePicker,
  HOUR,
  keyStep,
  pickHand,
  pointerAngle,
  clockAngles,
  dragHand,
  hasSeenRavens,
  isNight,
  isRavensHourOnClock,
  warsawDayMs,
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

const MIN = 60_000;

describe('warsawDayMs', () => {
  it('counts from Warsaw midnight in winter (UTC+1)', () => {
    expect(warsawDayMs(new Date('2026-12-01T23:30:00Z'))).toBe(30 * MIN);
  });
  it('counts from Warsaw midnight in summer (UTC+2)', () => {
    expect(warsawDayMs(new Date('2026-07-01T22:15:00Z'))).toBe(15 * MIN);
  });
  it('keeps seconds and milliseconds', () => {
    expect(warsawDayMs(new Date('2026-12-02T10:00:05.250Z'))).toBe(11 * HOUR + 5250);
  });
});

describe('clockAngles', () => {
  it('points both hands up at 12:00', () => {
    const a = clockAngles(12 * HOUR);
    expect(a.hour % 360).toBeCloseTo(0);
    expect(a.minute % 360).toBeCloseTo(0);
  });
  it('shows 3:30', () => {
    const a = clockAngles(15 * HOUR + 30 * MIN);
    expect(a.hour % 360).toBeCloseTo(105);
    expect(a.minute % 360).toBeCloseTo(180);
  });
  it('turns the minute hand once per hour and does not wrap', () => {
    const a = clockAngles(15 * HOUR);
    const b = clockAngles(16 * HOUR);
    expect(b.minute - a.minute).toBeCloseTo(360);
    expect(b.hour - a.hour).toBeCloseTo(30);
  });
  it('moves the second hand 6 degrees a second', () => {
    expect(clockAngles(10_000).second).toBeCloseTo(60);
  });
});

describe('isRavensHourOnClock', () => {
  it('is true from 00:00 to 00:59', () => {
    expect(isRavensHourOnClock(0)).toBe(true);
    expect(isRavensHourOnClock(59 * MIN)).toBe(true);
  });
  it('is false at 01:00 and at 23:59', () => {
    expect(isRavensHourOnClock(HOUR)).toBe(false);
    expect(isRavensHourOnClock(23 * HOUR + 59 * MIN)).toBe(false);
  });
  it('wraps times past one day and before zero', () => {
    expect(isRavensHourOnClock(24 * HOUR + 10 * MIN)).toBe(true);
    expect(isRavensHourOnClock(-50 * MIN)).toBe(false);
    expect(isRavensHourOnClock(-23 * HOUR - 30 * MIN)).toBe(true);
  });
});

describe('isNight', () => {
  it('is night from 18:00 to 05:59', () => {
    expect(isNight(0)).toBe(true);
    expect(isNight(5 * HOUR + 59 * MIN)).toBe(true);
    expect(isNight(18 * HOUR)).toBe(true);
  });
  it('is day from 06:00 to 17:59', () => {
    expect(isNight(6 * HOUR)).toBe(false);
    expect(isNight(17 * HOUR + 59 * MIN)).toBe(false);
  });
});

describe('dragHand', () => {
  it('moves the minute hand forward through midnight', () => {
    // 23:55, minute hand at 330 degrees; drag it to 6 degrees (one minute past).
    expect(dragHand(23 * HOUR + 55 * MIN, 'minute', 6)).toBe(24 * HOUR + MIN);
  });
  it('moves the minute hand back by the short way', () => {
    expect(dragHand(10 * HOUR + 5 * MIN, 'minute', 0)).toBe(10 * HOUR);
    expect(dragHand(10 * HOUR + 5 * MIN, 'minute', 330)).toBe(9 * HOUR + 55 * MIN);
  });
  it('moves the hour hand by the short way, an hour per 30 degrees', () => {
    // 11:00, hour hand at 330 degrees; drag it to 30 degrees: 13:00.
    expect(dragHand(11 * HOUR, 'hour', 30)).toBe(13 * HOUR);
    expect(dragHand(13 * HOUR, 'hour', 0)).toBe(12 * HOUR);
  });
});

describe('pointerAngle', () => {
  it('is 0 at twelve and grows clockwise', () => {
    expect(pointerAngle(0, -10)).toBeCloseTo(0);
    expect(pointerAngle(10, 0)).toBeCloseTo(90);
    expect(pointerAngle(0, 10)).toBeCloseTo(180);
    expect(pointerAngle(-10, 0)).toBeCloseTo(270);
  });
});

describe('pickHand', () => {
  const threeOClock = 3 * HOUR; // hour hand at 90, minute hand at 0
  it('takes the minute hand beyond the tip of the hour hand', () => {
    expect(pickHand(40, 90, threeOClock)).toBe('minute');
  });
  it('takes the hand nearer in angle inside the hour hand', () => {
    expect(pickHand(20, 80, threeOClock)).toBe('hour');
    expect(pickHand(20, 350, threeOClock)).toBe('minute');
  });
});

describe('keyStep', () => {
  it('moves a minute with left and right, an hour with up and down', () => {
    expect(keyStep('ArrowRight')).toBe(60_000);
    expect(keyStep('ArrowLeft')).toBe(-60_000);
    expect(keyStep('ArrowUp')).toBe(HOUR);
    expect(keyStep('ArrowDown')).toBe(-HOUR);
    expect(keyStep('a')).toBeUndefined();
  });
});
