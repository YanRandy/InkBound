import { parsePack, type ContentPack } from '@inkbound/content-schema';
import { describe, expect, it } from 'vitest';
import {
  CareerError,
  FRIENDSHIP_THRESHOLD,
  availableActions,
  careerAct,
  careerDate,
  careerGrade,
  failRate,
  newCareer,
  nextObjective,
  objectiveNow,
  previewTraining,
  toVeteran,
  trialChance,
  type CareerAction,
  type CareerState,
} from './career.js';

function pack(over: { retries?: number; target?: number } = {}): ContentPack {
  return parsePack({
    meta: { slug: 'test_pack', title: 't.pack', version: '0.1.0', book: null },
    power: { tiers: [{ key: 'novice', label: 't.novice', ord: 0, star: 1, powerIndex: 1 }] },
    stats: [
      { key: 'body', label: 's.body' },
      { key: 'mind', label: 's.mind' },
      { key: 'luck', label: 's.luck' },
    ],
    currencies: [
      { key: 'coin', role: 'soft', label: 'c.coin' },
      { key: 'jade', role: 'premium', label: 'c.jade' },
      { key: 'tl', role: 'pull_ticket_limited', label: 'c.tl' },
      { key: 'ts', role: 'pull_ticket_standard', label: 'c.ts' },
      { key: 'shard', role: 'exchange', label: 'c.shard' },
    ],
    characters: [
      {
        key: 'hero',
        category: 'mc',
        variants: [
          {
            key: 'hero.base',
            name: 'ch.hero',
            pullClass: 'high',
            baseStar: 1,
            maxStar: 1,
            statsUsed: ['body', 'mind', 'luck'],
            growth: { body: 0.2 },
            forms: [{ index: 1, star: 1, powerTier: 'novice' }],
          },
        ],
      },
      {
        key: 'mentor',
        category: 'main',
        variants: [
          {
            key: 'mentor.base',
            name: 'ch.mentor',
            pullClass: 'mid',
            baseStar: 1,
            maxStar: 1,
            statsUsed: ['body', 'mind', 'luck'],
            forms: [{ index: 1, star: 1, powerTier: 'novice' }],
          },
        ],
      },
    ],
    careerScenarios: [
      {
        key: 'sc',
        title: 'sc.t',
        turns: 24,
        turnsPerYear: 12,
        retries: over.retries ?? 1,
        facilities: [
          { key: 'gym', label: 'f.gym', stat: 'body', gains: { body: 10, luck: 2 }, energy: -20 },
          { key: 'lib', label: 'f.lib', stat: 'mind', gains: { mind: 9 }, energy: -5 },
          { key: 'casino', label: 'f.cas', stat: 'luck', gains: { luck: 8 }, energy: -15 },
        ],
        objectives: [
          { key: 'o1', label: 'o.1', turn: 5, stats: ['body'], target: over.target ?? 100 },
          { key: 'o2', label: 'o.2', turn: 23, stats: ['body', 'mind', 'luck'], target: 400 },
        ],
      },
    ],
    supportCards: [
      {
        key: 'card.mentor',
        character: 'mentor',
        specialty: 'body',
        trainingBonus: 0.2,
        friendshipBonus: 0.5,
        specialtyRate: 100,
        startBond: 0,
      },
    ],
  });
}

const start = (p = pack(), seed = 's1') =>
  newCareer(p, { scenario: 'sc', trainee: 'hero', deck: ['card.mentor'], seed });

/** Bot simple : repos sous 50 d'énergie, sortie si moral bas, sinon l'installation qui rapporte le plus. */
function bot(p: ContentPack, s: CareerState): CareerAction {
  const acts = availableActions(p, s);
  if (acts.includes('trial')) return { type: 'trial' };
  if (acts.includes('retry')) return { type: 'retry' };
  if (acts.includes('infirmary')) return { type: 'infirmary' };
  if (s.energy < 45) return { type: 'rest' };
  if (s.motivation < 0) return { type: 'outing' };
  const best = ['gym', 'lib', 'casino']
    .map((f) => ({
      f,
      sum: Object.values(previewTraining(p, s, f).gains).reduce((a, b) => a + b, 0),
    }))
    .sort((a, b) => b.sum - a.sum)[0]!;
  return { type: 'train', facility: best.f };
}

function playOut(p: ContentPack, seed: string): CareerState {
  let s = start(p, seed);
  for (let i = 0; i < 200 && !s.ended; i++) s = careerAct(p, s, bot(p, s)).state;
  return s;
}

describe('carrière : départ et calendrier', () => {
  it('démarre à pleine énergie, moral normal, cartes placées', () => {
    const s = start();
    expect(s.energy).toBe(100);
    expect(s.motivation).toBe(0);
    expect(s.stats).toEqual({ body: 80, mind: 80, luck: 80 });
    expect(Object.values(s.placement).flat().length).toBeLessThanOrEqual(1);
  });

  it('refuse plus de 6 cartes et un scénario inconnu', () => {
    const p = pack();
    expect(() =>
      newCareer(p, {
        scenario: 'sc',
        trainee: 'hero',
        deck: Array(7).fill('card.mentor'),
        seed: 'x',
      }),
    ).toThrow(CareerError);
    expect(() => newCareer(p, { scenario: 'nope', trainee: 'hero', deck: [], seed: 'x' })).toThrow(
      CareerError,
    );
  });

  it('donne année, mois et moitié de mois', () => {
    expect(careerDate({ turnsPerYear: 24 }, 0)).toEqual({ year: 1, month: 0, late: false });
    expect(careerDate({ turnsPerYear: 24 }, 1)).toEqual({ year: 1, month: 0, late: true });
    expect(careerDate({ turnsPerYear: 24 }, 25)).toEqual({ year: 2, month: 0, late: true });
  });
});

describe('carrière : entraînement', () => {
  it('le risque d’échec est nul au-dessus de 50 d’énergie puis grimpe', () => {
    expect(failRate(100, false)).toBe(0);
    expect(failRate(50, false)).toBe(0);
    expect(failRate(30, false)).toBe(36);
    expect(failRate(0, false)).toBe(90);
    expect(failRate(60, true)).toBe(15);
  });

  it('l’aperçu applique croissance, carte, niveau et moral', () => {
    const p = pack();
    const s: CareerState = {
      ...start(p),
      placement: { gym: ['card.mentor'], lib: [], casino: [] },
    };
    const pv = previewTraining(p, s, 'gym');
    // body : (10 + 1 carte) × 1,2 (carte) × 1,2 (croissance) = 15,84 → 16
    expect(pv.gains.body).toBe(16);
    expect(pv.gains.luck).toBe(4); // (2 + 1) × 1,2 = 3,6 → 4
    expect(pv.cards).toEqual(['card.mentor']);
    expect(pv.friendship).toEqual([]);
    const great = previewTraining(p, { ...s, motivation: 2 }, 'gym');
    expect(great.gains.body).toBeGreaterThan(pv.gains.body!);
  });

  it('entraînement d’amitié quand le lien est au max, à la spécialité', () => {
    const p = pack();
    const s: CareerState = {
      ...start(p),
      placement: { gym: ['card.mentor'], lib: [], casino: [] },
      bonds: { 'card.mentor': FRIENDSHIP_THRESHOLD },
    };
    const pv = previewTraining(p, s, 'gym');
    expect(pv.friendship).toEqual(['card.mentor']);
    expect(pv.gains.body).toBe(24); // 15,84 × 1,5
  });

  it('s’entraîner fait monter les stats, coûte de l’énergie, renforce le lien et le niveau', () => {
    const p = pack();
    const s0: CareerState = {
      ...start(p),
      placement: { gym: ['card.mentor'], lib: [], casino: [] },
    };
    const { state, entry } = careerAct(p, s0, { type: 'train', facility: 'gym' });
    expect(entry.outcome).toBe('ok');
    expect(state.stats.body).toBe(96);
    expect(state.energy).toBe(80);
    expect(state.bonds['card.mentor']).toBe(7);
    expect(state.facilityCounts.gym).toBe(1);
    expect(state.turn).toBe(1);
  });

  it('un échec fait perdre de la stat principale et du moral', () => {
    const p = pack();
    // Énergie 0 : 90 % d'échec ; on cherche une graine qui échoue.
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const s: CareerState = { ...start(p, seed), energy: 0 };
      const r = careerAct(p, s, { type: 'train', facility: 'gym' });
      if (r.entry.outcome === 'fail') {
        expect(r.state.stats.body).toBeLessThan(80);
        expect(r.state.motivation).toBe(-1);
        return;
      }
    }
    throw new Error('aucun échec sur 5 graines à 90 %');
  });

  it('repos et sortie : énergie et moral', () => {
    const p = pack();
    const tired: CareerState = { ...start(p), energy: 10, motivation: -1 };
    expect(careerAct(p, tired, { type: 'rest' }).state.energy).toBeGreaterThanOrEqual(40);
    const out = careerAct(p, tired, { type: 'outing' }).state;
    expect(out.motivation).toBe(0);
    expect(out.energy).toBe(20);
  });
});

describe('carrière : objectifs', () => {
  it('le tour d’un objectif est réservé à l’épreuve', () => {
    const p = pack();
    const s: CareerState = { ...start(p), turn: 5 };
    expect(objectiveNow(p, s)?.key).toBe('o1');
    expect(availableActions(p, s)).toEqual(['trial']);
    expect(() => careerAct(p, s, { type: 'rest' })).toThrow(CareerError);
    expect(nextObjective(p, start(p))?.key).toBe('o1');
  });

  it('épreuve réussie : objectif validé et bonus', () => {
    const p = pack({ target: 50 });
    const s: CareerState = { ...start(p), turn: 5 };
    expect(trialChance(p, s, 'o1')).toBe(0.98);
    let r = careerAct(p, s, { type: 'trial' });
    for (const seed of ['b', 'c', 'd'])
      if (r.entry.outcome !== 'passed')
        r = careerAct(p, { ...s, ...start(p, seed), turn: 5 }, { type: 'trial' });
    expect(r.entry.outcome).toBe('passed');
    expect(r.state.objectivesPassed).toEqual(['o1']);
    expect(r.state.turn).toBe(6);
  });

  it('épreuve ratée : on reste sur le tour, réessai (réveil) ou abandon', () => {
    const p = pack({ target: 10_000, retries: 1 });
    const s: CareerState = { ...start(p), turn: 5 };
    expect(trialChance(p, s, 'o1')).toBe(0.05);
    let r = careerAct(p, s, { type: 'trial' });
    if (r.entry.outcome === 'passed') return; // 5 % de chance : rien d'autre à vérifier
    expect(r.state.turn).toBe(5);
    expect(availableActions(p, r.state)).toEqual(['retry', 'giveup']);
    const give = careerAct(p, r.state, { type: 'giveup' }).state;
    expect(give.ended?.reason).toBe('failed_objective');
    r = careerAct(p, r.state, { type: 'retry' });
    if (r.entry.outcome === 'failed') {
      expect(r.state.retriesLeft).toBe(0);
      expect(r.state.ended?.reason).toBe('failed_objective');
    }
  });
});

describe('carrière : fin, note et déterminisme', () => {
  it('même graine, mêmes actions → même carrière', () => {
    const p = pack();
    expect(playOut(p, 'z9')).toEqual(playOut(p, 'z9'));
  });

  it('une carrière se termine et produit un Vétéran noté', () => {
    const p = pack({ target: 60 });
    const s = playOut(p, 'vet');
    expect(s.ended).not.toBeNull();
    const v = toVeteran(p, s);
    expect(v.character).toBe('hero');
    expect(v.score).toBeGreaterThan(0);
    expect(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS']).toContain(v.grade);
    expect(careerGrade(p, s)).toBe(v.grade);
  });

  it('jamais de stat au-dessus du plafond ni d’énergie hors 0-100', () => {
    const p = pack({ target: 60 });
    for (const seed of ['p1', 'p2', 'p3', 'p4']) {
      let s = start(p, seed);
      for (let i = 0; i < 200 && !s.ended; i++) {
        s = careerAct(p, s, bot(p, s)).state;
        expect(s.energy).toBeGreaterThanOrEqual(0);
        expect(s.energy).toBeLessThanOrEqual(100);
        for (const v of Object.values(s.stats)) expect(v).toBeLessThanOrEqual(1200);
      }
    }
  });
});
