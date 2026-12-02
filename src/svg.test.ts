import { describe, expect, it } from 'vitest';
import { mix } from './svg';

describe('mix', () => {
  it('returns the first colour at 0 and the second at 1', () => {
    expect(mix('#b3202c', '#ffffff', 0)).toBe('#b3202c');
    expect(mix('#b3202c', '#ffffff', 1)).toBe('#ffffff');
  });

  it('blends each channel and rounds it', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#ff0000', '#0000ff', 0.25)).toBe('#bf0040');
  });

  it('accepts three-digit colours', () => {
    expect(mix('#000', '#fff', 1)).toBe('#ffffff');
  });
});
