import { describe, expect, it } from 'vitest';
import { statRank, toHanzi } from './rank';

describe('statRank', () => {
  it('va de G à S selon la part du plafond', () => {
    expect(statRank(0, 40)).toBe('G');
    expect(statRank(6, 40)).toBe('F');
    expect(statRank(20, 40)).toBe('C');
    expect(statRank(39, 40)).toBe('S');
    expect(statRank(80, 40)).toBe('S');
  });
  it('reste à G si le plafond est invalide', () => {
    expect(statRank(10, 0)).toBe('G');
  });
});

describe('toHanzi', () => {
  it.each([
    [0, '〇'],
    [7, '七'],
    [10, '十'],
    [14, '十四'],
    [20, '二十'],
    [62, '六十二'],
    [100, '一百'],
    [105, '一百零五'],
    [112, '一百一十二'],
  ])('%i → %s', (n, s) => expect(toHanzi(n)).toBe(s));
  it('laisse les nombres hors plage en chiffres', () => {
    expect(toHanzi(250)).toBe('250');
  });
});
