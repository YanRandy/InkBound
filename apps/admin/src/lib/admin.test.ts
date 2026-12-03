import { splitPack } from '@inkbound/content-db';
import { loadPackDir } from '@inkbound/pack-tools';
import { resolve } from 'node:path';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDraft } from '../stores/draft';
import { freeKey, isContentKey, textPrefix } from './keys';
import { memoryRepo } from './memory-repo';

const { pack, i18n } = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village'));
const seed = () => [{ slug: pack.meta.slug, book: pack.meta.book, rows: splitPack(pack, i18n) }];

describe('dépôt de contenu (mode démo)', () => {
  it('mêmes règles que la base : un brouillon, version figée, SemVer croissante', async () => {
    const repo = memoryRepo(seed());
    const [p] = await repo.listPacks();
    const pub = p!.versions[0]!;
    expect(pub.status).toBe('published');
    await expect(repo.upsert(pub.id, 'stat_defs', { key: 'x' })).rejects.toThrow('figée');

    const id = await repo.createDraft(pack.meta.slug);
    await expect(repo.createDraft(pack.meta.slug)).rejects.toThrow('brouillon existe');
    expect((await repo.loadRows(id)).meta.version).toBe('0.1.1');

    await expect(repo.publish(id, '0.0.5', {}, '')).rejects.toThrow('dépasser');
    await repo.publish(id, '0.2.0', {}, 'notes');
    const [after] = await repo.listPacks();
    expect(after!.versions.map((v) => `${v.semver} ${v.status}`)).toEqual([
      '0.2.0 published',
      '0.1.0 archived',
    ]);
  });

  it('supprimer un personnage supprime ses variantes', async () => {
    const repo = memoryRepo(seed());
    const id = await repo.createDraft(pack.meta.slug);
    await repo.remove(id, 'characters', { key: 'bao' });
    const rows = await repo.loadRows(id);
    expect(rows.characters.some((c) => c.key === 'bao')).toBe(false);
    expect(rows.character_variants.some((v) => v.character_key === 'bao')).toBe(false);
  });
});

describe('édition d’un brouillon', () => {
  beforeEach(() => setActivePinia(createPinia()));

  async function openDraft() {
    const repo = memoryRepo(seed());
    const id = await repo.createDraft(pack.meta.slug);
    const [p] = await repo.listPacks();
    const d = useDraft();
    await d.open(
      repo,
      pack.meta.slug,
      p!.versions.find((v) => v.id === id)!,
    );
    return { repo, id, d };
  }

  it('applique tout de suite, enregistre ensuite, et revalide le pack', async () => {
    const { repo, id, d } = await openDraft();
    expect(d.report?.ok).toBe(true);
    const t = d.rows!.power_tiers.find((x) => x.key === 'adept')!;
    d.put('power_tiers', { ...t, star: 1, data: { ...t.data, star: 1 } });
    expect(d.report?.ok).toBe(false);
    expect(d.saving + 0).toBe(0); // envoi différé
    await d.flush();
    expect((await repo.loadRows(id)).power_tiers.find((x) => x.key === 'adept')!.star).toBe(1);
  });

  it('change une clé : l’ancienne ligne disparaît', async () => {
    const { repo, id, d } = await openDraft();
    const s = d.rows!.stat_defs[0]!;
    d.put('stat_defs', { ...s, key: 'vigor', data: { ...s.data, key: 'vigor' } }, { key: s.key });
    await d.flush();
    const keys = (await repo.loadRows(id)).stat_defs.map((x) => x.key);
    expect(keys).toContain('vigor');
    expect(keys).not.toContain(s.key);
  });

  it('textes : écrire, vider = supprimer', async () => {
    const { d } = await openDraft();
    d.setText('demo.tier.adept', 'en', 'Adept+');
    expect(d.text('demo.tier.adept', 'en')).toBe('Adept+');
    d.setText('demo.tier.adept', 'en', ' ');
    expect(d.text('demo.tier.adept', 'en')).toBe('');
    expect(d.report?.warnings.some((w) => w.message.includes('demo.tier.adept'))).toBe(true);
  });

  it('une version publiée ne se modifie pas', async () => {
    const repo = memoryRepo(seed());
    const [p] = await repo.listPacks();
    const d = useDraft();
    await d.open(repo, pack.meta.slug, p!.versions[0]!);
    expect(d.editable).toBe(false);
    const before = d.rows!.stat_defs.length;
    d.remove('stat_defs', { key: d.rows!.stat_defs[0]!.key });
    expect(d.rows!.stat_defs.length).toBe(before);
  });

  it('clés', () => {
    expect(textPrefix('demo.pack.title')).toBe('demo');
    expect(freeKey('tier', ['tier', 'tier_2'])).toBe('tier_3');
    expect(isContentKey('fang_yuan.qing_mao')).toBe(true);
    expect(isContentKey('Fang Yuan')).toBe(false);
  });
});
