import { parsePack } from '@inkbound/content-schema';
import { describe, expect, it } from 'vitest';
import { PackCompileError, compilePack } from './pack.js';
import {
  StepError,
  availableChoices,
  availableEvents,
  nextEvent,
  step,
  type Action,
} from './step.js';
import { createGameState, stateHash, type GameState } from './state.js';

function rawPack() {
  return {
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
            forms: [{ index: 1, star: 1, powerTier: 'novice' }],
          },
        ],
      },
    ],
    tables: [
      {
        key: 'coin_flip',
        entries: [
          { value: 'heads', weight: 1 },
          { value: 'tails', weight: 1 },
        ],
      },
    ],
    events: [
      {
        key: 'ev.birth',
        modes: ['life'],
        once: true,
        weight: 1000,
        when: 'turn == 0',
        text: 'e.birth',
        choices: [
          { id: 'cry', text: 'e.birth.cry', effects: [{ type: 'set_flag', flag: 'born' }] },
        ],
      },
      {
        key: 'ev.train',
        modes: ['life'],
        cooldown: 2,
        when: 'flag.born',
        text: 'e.train',
        choices: [
          {
            id: 'body',
            text: 'e.train.body',
            effects: [{ type: 'stat_add', stat: 'body', amount: 5 }],
          },
          {
            id: 'mind',
            text: 'e.train.mind',
            when: 'stat.body >= 5',
            effects: [{ type: 'stat_add', stat: 'mind', amount: 5 }],
          },
        ],
      },
      {
        key: 'ev.coin',
        modes: ['life'],
        when: 'flag.born',
        text: 'e.coin',
        choices: [
          {
            id: 'flip',
            text: 'e.coin.flip',
            effects: [
              { type: 'roll_table', table: 'coin_flip', into: 'last_flip' },
              { type: 'goto', event: 'ev.coin_result' },
            ],
          },
        ],
      },
      {
        key: 'ev.coin_result',
        modes: ['life'],
        when: 'false',
        text: 'e.coin_result',
        choices: [
          {
            id: 'ok',
            text: 'e.ok',
            effects: [{ type: 'currency_add', currency: 'coin', amount: 1 }],
          },
        ],
      },
      {
        key: 'ev.death',
        modes: ['life'],
        when: 'turn >= 8',
        weight: 100000,
        text: 'e.death',
        choices: [
          { id: 'accept', text: 'e.accept', effects: [{ type: 'end', reason: 'old_age' }] },
        ],
      },
      {
        key: 'ev.career_only',
        modes: ['career'],
        text: 'e.career',
        choices: [{ id: 'x', text: 'e.x' }],
      },
    ],
  };
}

const cp = compilePack(parsePack(rawPack()));
const newLife = (seed: string | number = 'life-1') =>
  createGameState({ pack: { slug: 'test_pack', version: '0.1.0' }, mode: 'life', seed });

/** Bot qui joue jusqu'à la fin en prenant toujours le premier choix disponible. */
function autoplay(seed: string | number): GameState {
  let s = nextEvent(newLife(seed), cp);
  for (let guard = 0; guard < 500 && !s.ended; guard++) {
    const first = availableChoices(s, cp)[0];
    if (!first) throw new Error('aucun choix');
    s = nextEvent(step(s, { type: 'choose', choice: first.def.id }, cp), cp);
  }
  return s;
}

describe('compilePack', () => {
  it('indexe les événements par mode', () => {
    expect(cp.eventsByMode.get('life')?.length).toBe(5);
    expect(cp.eventsByMode.get('career')?.length).toBe(1);
  });

  it('une condition invalide est signalée avec le nom de l’événement', () => {
    const raw = rawPack();
    raw.events[0]!.when = 'turn ==';
    expect(() => compilePack(parsePack(raw))).toThrow(PackCompileError);
    expect(() => compilePack(parsePack(raw))).toThrow(/ev\.birth/);
  });
});

describe('step — déroulé', () => {
  it('tour 0 : seule la naissance est possible', () => {
    const s = newLife();
    expect(availableEvents(s, cp).map((e) => e.def.key)).toEqual(['ev.birth']);
    const drawn = step(s, { type: 'draw' }, cp);
    expect(drawn.currentEvent).toBe('ev.birth');
  });

  it('choisir applique les effets, journalise et passe au tour suivant', () => {
    let s = step(newLife(), { type: 'draw' }, cp);
    s = step(s, { type: 'choose', choice: 'cry' }, cp);
    expect(s.flags.born).toBe(true);
    expect(s.turn).toBe(1);
    expect(s.currentEvent).toBeNull();
    expect(s.log).toEqual([{ turn: 0, event: 'ev.birth', choice: 'cry' }]);
  });

  it('un événement unique (once) ne revient jamais', () => {
    let s = step(newLife(), { type: 'draw' }, cp);
    s = step(s, { type: 'choose', choice: 'cry' }, cp);
    expect(availableEvents(s, cp).some((e) => e.def.key === 'ev.birth')).toBe(false);
  });

  it('cooldown : ev.train revient au plus tôt 2 tours après', () => {
    const s: GameState = {
      ...newLife(),
      turn: 5,
      flags: { born: true },
      lastSeen: { 'ev.train': 4 },
    };
    expect(availableEvents(s, cp).some((e) => e.def.key === 'ev.train')).toBe(false);
    expect(availableEvents({ ...s, turn: 6 }, cp).some((e) => e.def.key === 'ev.train')).toBe(true);
  });

  it('un choix peut être masqué par sa condition', () => {
    const s: GameState = { ...newLife(), flags: { born: true }, currentEvent: 'ev.train' };
    expect(availableChoices(s, cp).map((c) => c.def.id)).toEqual(['body']);
    const strong: GameState = { ...s, stats: { body: 5 } };
    expect(availableChoices(strong, cp).map((c) => c.def.id)).toEqual(['body', 'mind']);
    expect(() => step(s, { type: 'choose', choice: 'mind' }, cp)).toThrow(StepError);
  });

  it('goto enchaîne dans le même tour, même si la condition de la cible est fausse', () => {
    let s: GameState = { ...newLife(), turn: 3, flags: { born: true }, currentEvent: 'ev.coin' };
    s = step(s, { type: 'choose', choice: 'flip' }, cp);
    expect(s.currentEvent).toBe('ev.coin_result');
    expect(s.turn).toBe(3);
    expect(['heads', 'tails']).toContain(s.vars.last_flip);
    s = step(s, { type: 'choose', choice: 'ok' }, cp);
    expect(s.currencies.coin).toBe(1);
    expect(s.turn).toBe(4);
  });

  it('les événements d’un autre mode ne sortent jamais', () => {
    const s: GameState = { ...newLife(), turn: 2, flags: { born: true } };
    expect(availableEvents(s, cp).some((e) => e.def.key === 'ev.career_only')).toBe(false);
  });

  it('draw sans événement possible ne change rien ; advance passe le tour', () => {
    const s: GameState = { ...newLife(), turn: 2 }; // pas né : rien de possible
    expect(step(s, { type: 'draw' }, cp)).toBe(s);
    expect(step(s, { type: 'advance' }, cp).turn).toBe(3);
  });

  it('actions interdites → StepError', () => {
    const drawn = step(newLife(), { type: 'draw' }, cp);
    const bad: [GameState, Action][] = [
      [drawn, { type: 'draw' }],
      [drawn, { type: 'advance' }],
      [newLife(), { type: 'choose', choice: 'cry' }],
      [{ ...newLife(), ended: { reason: 'x', turn: 0 } }, { type: 'draw' }],
    ];
    for (const [s, a] of bad) expect(() => step(s, a, cp)).toThrow(StepError);
  });

  it('step ne modifie jamais l’état reçu', () => {
    const s = step(newLife(), { type: 'draw' }, cp);
    const h = stateHash(s);
    step(s, { type: 'choose', choice: 'cry' }, cp);
    expect(stateHash(s)).toBe(h);
  });
});

describe('nextEvent', () => {
  it('saute les tours vides jusqu’au prochain événement', () => {
    const s: GameState = { ...newLife(), turn: 2 }; // pas né : rien avant la mort au tour 8
    const n = nextEvent(s, cp);
    expect(n.currentEvent).toBe('ev.death');
    expect(n.turn).toBe(8);
  });

  it('ne touche pas un état qui attend une réponse ou qui est fini', () => {
    const waiting = step(newLife(), { type: 'draw' }, cp);
    expect(nextEvent(waiting, cp)).toBe(waiting);
    const ended: GameState = { ...newLife(), ended: { reason: 'x', turn: 0 } };
    expect(nextEvent(ended, cp)).toBe(ended);
  });

  it('signale un contenu bloqué', () => {
    const s: GameState = { ...newLife(), turn: 2 };
    expect(() => nextEvent(s, cp, 3)).toThrow(/contenu bloqué/);
  });
});

describe('step — partie complète et déterminisme', () => {
  it('une vie se termine (mort au tour 8 au plus tard)', () => {
    const end = autoplay('full');
    expect(end.ended?.reason).toBe('old_age');
    expect(end.turn).toBeLessThanOrEqual(9);
  });

  it('même graine → même hash final ; 200 graines → au moins 2 histoires différentes', () => {
    expect(stateHash(autoplay(42))).toBe(stateHash(autoplay(42)));
    const hashes = new Set(Array.from({ length: 200 }, (_, i) => stateHash(autoplay(i))));
    expect(hashes.size).toBeGreaterThan(1);
  });
});
