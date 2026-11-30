import { describe, expect, it } from 'vitest';
import { ageBand, characterPortrait } from './portraits';

const base = { fy: 'base.webp' };
const stages = {
  fy: [
    { stage: 'lv1', url: 'lv1.webp' },
    { stage: 'lv3', url: 'lv3.webp' },
    { stage: '20', url: 'a20.webp' },
  ],
};

describe('portraits d’évolution', () => {
  it('prend l’étape la plus avancée déjà atteinte', () => {
    expect(characterPortrait('fy', base, stages)).toBe('base.webp');
    expect(characterPortrait('fy', base, stages, { level: 0 })).toBe('base.webp');
    expect(characterPortrait('fy', base, stages, { level: 2 })).toBe('lv1.webp');
    expect(characterPortrait('fy', base, stages, { level: 5 })).toBe('lv3.webp');
    expect(characterPortrait('fy', base, stages, { age: 19 })).toBe('base.webp');
    expect(characterPortrait('fy', base, stages, { age: 25 })).toBe('a20.webp');
  });
  it('sans image : undefined', () => {
    expect(characterPortrait('x', base, stages, { level: 9 })).toBeUndefined();
    expect(ageBand(15)).toBe(15);
  });
});
