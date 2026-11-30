import { describe, expect, it } from 'vitest';
import { randomSeed } from './seed';

describe('randomSeed', () => {
  it('8 caractères lisibles, différents à chaque appel', () => {
    const a = randomSeed();
    expect(a).toMatch(/^[a-z2-9]{8}$/);
    expect(new Set(Array.from({ length: 50 }, randomSeed)).size).toBe(50);
  });
});
