import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { ChoiceButton, EventCard, LifeTimeline, StatBar, formatCompact, percentOf } from './index';

describe('formatCompact', () => {
  it.each([
    [0, 'fr', '0'],
    [950, 'fr', '950'],
    [12_345, 'en', '12.3K'],
    [4_200_000, 'en', '4.2M'],
    [Number.NaN, 'fr', '—'],
  ] as const)('%s (%s) → %s', (v, loc, out) => {
    expect(formatCompact(v, loc)).toBe(out);
  });

  it('français : virgule décimale et suffixe « k »', () => {
    expect(formatCompact(12_345, 'fr').replace(/\s/g, ' ')).toMatch(/^12,3\s?k$/);
  });

  it('percentOf borne entre 0 et 100', () => {
    expect(percentOf(50, 200)).toBe(25);
    expect(percentOf(500, 100)).toBe(100);
    expect(percentOf(-5, 100)).toBe(0);
    expect(percentOf(5, 0)).toBe(0);
  });
});

describe('composants', () => {
  it('EventCard affiche le titre, le texte et les choix (slot)', () => {
    const w = mount(EventCard, {
      props: { eventKey: 'ev.x', text: 'Il pleut.', title: 'Tour 3' },
      slots: { default: '<button>Ok</button>' },
    });
    expect(w.text()).toContain('Tour 3');
    expect(w.text()).toContain('Il pleut.');
    expect(w.find('button').text()).toBe('Ok');
  });

  it('ChoiceButton affiche l’aperçu des effets quand on lui en donne', () => {
    const w = mount(ChoiceButton, {
      props: { index: 2, label: 'Méditer' },
      slots: { default: '<span class="fx">+2 Esprit</span>' },
    });
    expect(w.find('.ink-choice__fx .fx').text()).toBe('+2 Esprit');
    expect(
      mount(ChoiceButton, { props: { index: 1, label: 'Plonger' } })
        .find('.ink-choice__fx')
        .exists(),
    ).toBe(false);
  });

  it('ChoiceButton émet « select » au clic, sauf s’il est désactivé', async () => {
    const w = mount(ChoiceButton, { props: { index: 1, label: 'Plonger' } });
    await w.trigger('click');
    expect(w.emitted('select')).toHaveLength(1);
    const off = mount(ChoiceButton, { props: { index: 2, label: 'x', disabled: true } });
    await off.trigger('click');
    expect(off.emitted('select')).toBeUndefined();
  });

  it('StatBar affiche la valeur compacte et remplit la barre', () => {
    const w = mount(StatBar, { props: { label: 'Corps', value: 25, max: 100 } });
    expect(w.text()).toContain('Corps');
    expect(w.text()).toContain('25');
    expect(w.find('.ink-stat__fill').attributes('style')).toContain('width: 25%');
  });

  it('LifeTimeline liste les entrées dans l’ordre', () => {
    const w = mount(LifeTimeline, {
      props: {
        entries: [
          { turnLabel: '0 an', text: 'Naissance' },
          { turnLabel: '5 ans', text: 'Rivière' },
        ],
      },
    });
    expect(w.findAll('li').map((li) => li.text())).toEqual(['0 anNaissance', '5 ansRivière']);
  });
});

describe('useTweenedNumber', () => {
  it('suit la source et finit sur la valeur exacte', async () => {
    const { ref, nextTick } = await import('vue');
    const { useTweenedNumber, easeOutQuart } = await import('./tween');
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    const src = ref(10);
    const shown = useTweenedNumber(() => src.value, 50);
    expect(shown.value).toBe(10);
    src.value = 90;
    await nextTick();
    await new Promise((r) => setTimeout(r, 200));
    expect(shown.value).toBe(90);
  });
});
