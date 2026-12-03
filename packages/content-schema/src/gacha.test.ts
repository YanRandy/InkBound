import { describe, expect, it } from 'vitest';
import { BANNER_PRESETS, BannerRules } from './gacha.js';

describe('préréglages de bannières', () => {
  it('chaque préréglage est valide', () => {
    for (const [type, preset] of Object.entries(BANNER_PRESETS)) {
      const r = BannerRules.safeParse(preset);
      expect(r.success, `${type} : ${r.success ? '' : r.error.message}`).toBe(true);
    }
  });
  it('règles incohérentes refusées', () => {
    expect(
      BannerRules.safeParse({ ...BANNER_PRESETS.standard, welcomeGuaranteeEligible: true }).success,
    ).toBe(false);
    expect(
      BannerRules.safeParse({
        ...BANNER_PRESETS.char_limited,
        costCurrencyRole: 'pull_ticket_standard',
      }).success,
    ).toBe(false);
  });
});
