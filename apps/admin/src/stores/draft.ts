import { compileRows, type PackRows } from '@inkbound/content-db';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { rowKey, type ContentRepo, type RowTable, type VersionInfo } from '../lib/repo';

type AnyRow = Record<string, unknown>;

/**
 * La version ouverte dans l'éditeur : ses lignes, leur sauvegarde et la validation en direct.
 * Chaque modification est appliquée tout de suite à l'écran, puis envoyée (regroupée par ligne).
 */
export const useDraft = defineStore('draft', () => {
  const repo = shallowRef<ContentRepo | null>(null);
  const info = ref<VersionInfo | null>(null);
  const slug = ref('');
  const rows = ref<PackRows | null>(null);
  const saving = ref(0);
  const saveError = ref<string | null>(null);
  const lastSaved = ref<string | null>(null);
  const locales = ['fr', 'en'] as const;

  const editable = computed(() => info.value?.status === 'draft');
  /** Validation complète par le schéma du jeu, recalculée à chaque modification. */
  const report = computed(() => (rows.value ? compileRows(rows.value) : null));

  async function open(r: ContentRepo, packSlug: string, v: VersionInfo): Promise<void> {
    repo.value = r;
    slug.value = packSlug;
    info.value = v;
    rows.value = await r.loadRows(v.id);
    saveError.value = null;
  }

  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  /** Les envois partent un par un, dans l'ordre (un personnage avant ses variantes). */
  let chain: Promise<void> = Promise.resolve();
  function queue(id: string, fn: () => Promise<void>, delay = 400): void {
    clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => {
        timers.delete(id);
        saving.value++;
        chain = chain.then(async () => {
          try {
            await fn();
            saveError.value = null;
            lastSaved.value = new Date().toISOString();
          } catch (e) {
            saveError.value = (e as Error).message;
          } finally {
            saving.value--;
          }
        });
      }, delay),
    );
  }

  function list<T extends RowTable>(table: T): AnyRow[] {
    return rows.value![table] as unknown as AnyRow[];
  }

  /** Remplace (ou ajoute) une ligne ; si sa clé change, l'ancienne ligne est supprimée. */
  function put(table: RowTable, row: AnyRow, previousKey?: AnyRow): void {
    if (!rows.value || !editable.value || !info.value) return;
    const items = list(table);
    const k = previousKey ?? rowKey(table, row);
    const i = items.findIndex((r) => Object.entries(k).every(([a, b]) => r[a] === b));
    if (i >= 0) items.splice(i, 1, row);
    else items.push(row);
    const id = info.value.id;
    const keyChanged =
      previousKey && JSON.stringify(previousKey) !== JSON.stringify(rowKey(table, row));
    queue(`${table}:${JSON.stringify(rowKey(table, row))}`, async () => {
      if (keyChanged) await repo.value!.remove(id, table, previousKey);
      await repo.value!.upsert(id, table, row);
    });
  }

  function remove(table: RowTable, key: AnyRow): void {
    if (!rows.value || !editable.value || !info.value) return;
    const items = list(table);
    const i = items.findIndex((r) => Object.entries(key).every(([a, b]) => r[a] === b));
    if (i >= 0) items.splice(i, 1);
    if (table === 'characters')
      rows.value.character_variants = rows.value.character_variants.filter(
        (v) => v.character_key !== key.key,
      );
    const id = info.value.id;
    queue(`${table}:${JSON.stringify(key)}`, () => repo.value!.remove(id, table, key), 0);
  }

  /** Texte d'une clé i18n (vide si absent). */
  function text(key: string | undefined, locale: string = 'fr'): string {
    if (!key || !rows.value) return '';
    return rows.value.texts.find((t) => t.key === key && t.locale === locale)?.text ?? '';
  }
  function setText(key: string, locale: string, value: string): void {
    if (!rows.value) return;
    if (value.trim() === '') remove('texts', { locale, key });
    else put('texts', { locale, key, text: value });
  }

  /** Attend la fin des envois en cours (avant publication ou changement de version). */
  async function flush(): Promise<void> {
    while (timers.size > 0 || saving.value > 0) await new Promise((r) => setTimeout(r, 50));
  }

  function close(): void {
    rows.value = null;
    info.value = null;
  }

  return {
    repo,
    info,
    slug,
    rows,
    saving,
    saveError,
    lastSaved,
    locales,
    editable,
    report,
    open,
    put,
    remove,
    text,
    setText,
    flush,
    close,
  };
});
