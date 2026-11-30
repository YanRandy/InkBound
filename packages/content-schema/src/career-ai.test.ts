import { describe, expect, it } from 'vitest';
import { CareerScenario, SupportCard } from './career.js';
import {
  CareerSuggestion,
  careerFromSuggestion,
  careerPrompt,
  objectiveTargetPerStat,
  reviewCareerSuggestion,
} from './career-ai.js';

const STATS = ['body', 'mind', 'spirit', 'luck', 'craft'];
const raw = {
  title: 'Académie du clan Gu Yue',
  facilities: [
    { name: 'Terrain d’entraînement', stat: 'body', also: ['spirit'] },
    { name: 'Pavillon des livres', stat: 'mind', also: ['craft'], calm: true },
    { name: 'Grotte des pierres primordiales', stat: 'spirit', also: ['body', 'mind'] },
    { name: 'Marché du village', stat: 'luck', also: ['craft'] },
    { name: 'Atelier des Gu', stat: 'craft', also: ['body'] },
  ],
  objectives: [
    { name: 'Éveil de l’ouverture', at: 0.25, stats: ['spirit', 'body'] },
    { name: 'Examen de rang', at: 0.5, stats: ['mind', 'spirit', 'craft'] },
    { name: 'Tribulation finale', at: 1, stats: STATS },
  ],
  supporters: [
    { character: 'elder', specialty: 'spirit', importance: 3 },
    { character: 'rival', specialty: 'body', importance: 2 },
    { character: 'merchant', specialty: 'luck', importance: 1 },
  ],
  confidence: 0.8,
};

describe('carrière tirée d’un livre', () => {
  it('valide la réponse de l’IA et la relit', () => {
    const s = CareerSuggestion.parse(raw);
    expect(
      reviewCareerSuggestion(s, { stats: STATS, characters: ['elder', 'rival', 'merchant'] }),
    ).toEqual([]);
    const bad = CareerSuggestion.parse({
      ...raw,
      confidence: 0.4,
      supporters: [{ character: 'ghost', specialty: 'x', importance: 1 }],
    });
    expect(reviewCareerSuggestion(bad, { stats: STATS, characters: [] })).toHaveLength(3);
  });

  it('refuse les nombres d’équilibrage inventés par l’IA', () => {
    expect(() =>
      CareerSuggestion.parse({
        ...raw,
        facilities: raw.facilities.map((f) => ({ ...f, gains: { body: 99 } })),
      }),
    ).toThrow();
  });

  it('compile un scénario jouable et calibré', () => {
    const { scenario, supportCards, texts } = careerFromSuggestion(CareerSuggestion.parse(raw), {
      key: 'ri.career.gu_yue',
      prefix: 'ri.career',
    });
    expect(CareerScenario.parse(scenario)).toBeTruthy();
    supportCards.forEach((c) => expect(SupportCard.parse(c)).toBeTruthy());
    expect(scenario.objectives.map((o) => o.turn)).toEqual([11, 23, 47]);
    // Mêmes ordres de grandeur que la démo (240 / 520 / 1350).
    expect(scenario.objectives.map((o) => o.target)).toEqual([250, 525, 1350]);
    expect(scenario.facilities[1]!.energy).toBe(-6);
    expect(supportCards.map((c) => c.rarity)).toEqual(['SSR', 'SSR', 'R']);
    expect(texts[scenario.title]).toBe('Académie du clan Gu Yue');
    expect(objectiveTargetPerStat(0)).toBe(80);
  });

  it('génère des instructions qui listent les stats et interdisent l’équilibrage', () => {
    const p = careerPrompt([{ key: 'body', label: 'Corps' }]);
    expect(p).toContain('body (Corps)');
    expect(p).toContain('AUCUN nombre');
  });
});
