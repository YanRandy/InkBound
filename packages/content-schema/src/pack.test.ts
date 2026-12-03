import { describe, expect, it } from 'vitest';
import {
  BANNER_PRESETS,
  BannerRules,
  CharacterVariant,
  ContentPack,
  PowerSystem,
  parsePack,
} from './index.js';

/** Mini pack valide (Village de Bambou, sans lien avec un livre). */
function validPack() {
  return {
    meta: { slug: 'demo_bamboo', title: 'demo.pack.title', version: '0.1.0', book: null },
    power: {
      tiers: [
        { key: 'novice', label: 'demo.tier.novice', ord: 0, star: 1, powerIndex: 1 },
        { key: 'adept', label: 'demo.tier.adept', ord: 1, star: 2, powerIndex: 2 },
        { key: 'master', label: 'demo.tier.master', ord: 2, star: 4, powerIndex: 5 },
      ],
    },
    stats: [
      { key: 'body', label: 'demo.stat.body' },
      { key: 'mind', label: 'demo.stat.mind' },
      { key: 'luck', label: 'demo.stat.luck' },
    ],
    currencies: [
      { key: 'coin', role: 'soft', label: 'demo.cur.coin' },
      { key: 'jade', role: 'premium', label: 'demo.cur.jade' },
      { key: 'ticket_l', role: 'pull_ticket_limited', label: 'demo.cur.ticket_l' },
      { key: 'ticket_s', role: 'pull_ticket_standard', label: 'demo.cur.ticket_s' },
      { key: 'shard', role: 'exchange', label: 'demo.cur.shard' },
    ],
    characters: [
      {
        key: 'mei',
        category: 'mc',
        variants: [
          {
            key: 'mei.village',
            name: 'demo.char.mei',
            pullClass: 'high',
            isGacha: false,
            baseStar: 1,
            maxStar: 4,
            statsUsed: ['body', 'mind', 'luck'],
            growth: { mind: 0.2 },
            forms: [
              { index: 1, star: 1, powerTier: 'novice' },
              { index: 2, star: 2, powerTier: 'adept' },
              { index: 3, star: 4, powerTier: 'master' },
            ],
          },
        ],
      },
    ],
    events: [
      {
        key: 'demo.ev.well',
        modes: ['life'],
        text: 'demo.ev.well.text',
        choices: [
          {
            id: 'drink',
            text: 'demo.ev.well.drink',
            effects: [{ type: 'stat_add', stat: 'body', amount: 5 }],
          },
          { id: 'leave', text: 'demo.ev.well.leave' },
        ],
      },
    ],
  };
}

describe('ContentPack', () => {
  it('accepte un pack valide et applique les valeurs par défaut', () => {
    const p = parsePack(validPack());
    expect(p.artifacts).toEqual([]);
    expect(p.events[0]?.weight).toBe(100);
    expect(p.characters[0]?.variants[0]?.isGacha).toBe(false);
  });

  it('Q5 : la variante de base du MC est toujours offerte, jamais au gacha', () => {
    const raw = validPack();
    raw.characters[0]!.variants[0]!.isGacha = true;
    expect(parsePack(raw).characters[0]!.variants[0]!.isGacha).toBe(false);
  });

  it('exige exactement un MC', () => {
    const raw = validPack();
    raw.characters[0]!.category = 'main';
    expect(() => parsePack(raw)).toThrow(/exactement 1 MC/);
  });

  it('exige les monnaies obligatoires (dont les deux tickets séparés)', () => {
    const raw = validPack();
    raw.currencies = raw.currencies.filter((c) => c.role !== 'pull_ticket_standard');
    expect(() => parsePack(raw)).toThrow(/pull_ticket_standard/);
  });

  it('détecte une stat inconnue dans un événement', () => {
    const raw = validPack();
    raw.events[0]!.choices[0]!.effects = [{ type: 'stat_add', stat: 'charisma', amount: 1 }];
    expect(ContentPack.safeParse(raw).success).toBe(false);
  });

  it('si des drapeaux sont déclarés, set_flag doit en utiliser un', () => {
    const raw = validPack();
    raw.events[0]!.choices[1]!.effects = [{ type: 'set_flag', flag: 'secret' }] as never;
    expect(parsePack(raw).flags).toEqual([]); // aucun déclaré : libre
    const declared = { ...raw, flags: [{ key: 'brave', label: 'demo.flag.brave' }] };
    expect(() => parsePack(declared)).toThrow(/drapeau non déclaré/);
  });

  it('détecte un goto vers un événement inexistant', () => {
    const raw = validPack();
    raw.events[0]!.choices[1]!.effects = [{ type: 'goto', event: 'demo.ev.nowhere' }] as never;
    expect(() => parsePack(raw)).toThrow(/goto/);
  });
});

describe('PowerSystem', () => {
  it('refuse des étoiles décroissantes', () => {
    const r = PowerSystem.safeParse({
      tiers: [
        { key: 'a', label: 'x.a', ord: 0, star: 3, powerIndex: 1 },
        { key: 'b', label: 'x.b', ord: 1, star: 2, powerIndex: 2 },
      ],
    });
    expect(r.success).toBe(false);
  });

  it("autorise un livre qui n'atteint pas 10★", () => {
    const r = PowerSystem.safeParse({
      tiers: [{ key: 'a', label: 'x.a', ord: 0, star: 9, powerIndex: 1 }],
    });
    expect(r.success).toBe(true);
  });
});

describe('CharacterVariant', () => {
  it('exige que la dernière forme corresponde à maxStar', () => {
    const v = validPack().characters[0]!.variants[0]!;
    const r = CharacterVariant.safeParse({ ...v, maxStar: 5 });
    expect(r.success).toBe(false);
  });

  it('refuse une croissance sur une stat non utilisée', () => {
    const v = validPack().characters[0]!.variants[0]!;
    const r = CharacterVariant.safeParse({ ...v, growth: { speed: 0.1 } });
    expect(r.success).toBe(false);
  });
});

describe('BannerRules', () => {
  it('les préréglages respectent le brief v0.3', () => {
    const char = BannerRules.parse(BANNER_PRESETS.char_limited);
    const art = BannerRules.parse(BANNER_PRESETS.artifact_limited);
    const std = BannerRules.parse(BANNER_PRESETS.standard);
    expect(char.hardPity).toBe(60);
    expect(char.featuredRate).toBe(0.5);
    expect(art.featuredRate).toBe(0.75);
    expect(std.welcomeGuaranteeEligible).toBe(false);
    expect(std.costCurrencyRole).toBe('pull_ticket_standard');
  });

  it('refuse le bonus de bienvenue sur la bannière standard', () => {
    const r = BannerRules.safeParse({ ...BANNER_PRESETS.standard, welcomeGuaranteeEligible: true });
    expect(r.success).toBe(false);
  });

  it('refuse un ticket standard sur une bannière limitée', () => {
    const r = BannerRules.safeParse({
      ...BANNER_PRESETS.char_limited,
      costCurrencyRole: 'pull_ticket_standard',
    });
    expect(r.success).toBe(false);
  });
});
