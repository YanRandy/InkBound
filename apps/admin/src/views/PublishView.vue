<template>
  <div class="pb">
    <header>
      <h1>Publier</h1>
      <p class="muted">
        Le brouillon est assemblé et vérifié par le même code que le jeu, puis figé avec ses
        traductions. Pour l’instant l’app embarque encore le pack YAML : le téléchargement des
        versions publiées arrive avec le Sprint 5.
      </p>
    </header>

    <div class="pb__grid">
      <section class="card">
        <div class="card__head">
          <h2>Vérification</h2>
          <span class="pill" :class="report.ok ? 'pill--ok' : 'pill--error'">
            {{ report.ok ? 'Pack valide' : `${report.errors.length} problème(s)` }}
          </span>
        </div>
        <div class="card__body">
          <dl class="counts">
            <div v-for="c in counts" :key="c.label">
              <dt>{{ c.label }}</dt>
              <dd>{{ c.n }}</dd>
            </div>
          </dl>
          <div v-if="report.errors.length" class="issues">
            <h3>À corriger avant de publier</h3>
            <ul>
              <li v-for="(e, i) in report.errors" :key="i">
                <code>{{ e.path }}</code> {{ e.message }}
              </li>
            </ul>
          </div>
          <div v-if="report.warnings.length" class="issues issues--warn">
            <h3>Traductions manquantes ({{ report.warnings.length }})</h3>
            <p class="muted">Elles ne bloquent pas : le jeu affiche alors la langue par défaut.</p>
            <ul>
              <li v-for="(w, i) in report.warnings.slice(0, 12)" :key="i">
                <code>{{ w.path }}</code> {{ w.message }}
              </li>
              <li v-if="report.warnings.length > 12" class="muted">
                … et {{ report.warnings.length - 12 }} autres
              </li>
            </ul>
          </div>
          <p v-if="report.ok && !report.warnings.length" class="ok">✓ Tout est en ordre.</p>
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>Nouvelle version</h2></div>
        <div class="card__body form">
          <p v-if="!d.editable" class="banner banner--info">
            Cette version est déjà {{ d.info?.status === 'published' ? 'publiée' : 'archivée' }}.
          </p>
          <template v-else>
            <fieldset class="bumps" :disabled="!s.canPublish">
              <legend>Type de changement</legend>
              <label v-for="b in bumps" :key="b.part" class="bump" :class="{ on: part === b.part }">
                <input v-model="part" type="radio" name="bump" :value="b.part" />
                <span class="mono bump__v">{{ b.semver }}</span>
                <span class="bump__txt">
                  <b>{{ b.label }}</b>
                  <span class="muted">{{ b.hint }}</span>
                </span>
              </label>
            </fieldset>
            <label class="field">
              <span>Notes de version</span>
              <textarea
                v-model="notes"
                class="input notes"
                rows="3"
                placeholder="Ce qui change pour les joueurs…"
                :disabled="!s.canPublish"
              ></textarea>
            </label>
            <p v-if="!s.canPublish" class="banner banner--info">
              Seul un compte <b>admin</b> publie (permission <code>pack.publish</code>).
            </p>
            <p v-if="error" class="banner banner--error" role="alert">{{ error }}</p>
            <button
              class="btn btn--gold publish"
              type="button"
              :disabled="!report.ok || !s.canPublish || busy"
              @click="publish"
            >
              {{ busy ? 'Publication…' : `Publier ${target}` }}
            </button>
          </template>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { bumpSemver } from '@inkbound/content-db';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useDraft } from '../stores/draft';
import { useSession } from '../stores/session';

const d = useDraft();
const s = useSession();
const router = useRouter();
const part = ref<'patch' | 'minor' | 'major'>('minor');
const notes = ref('');
const busy = ref(false);
const error = ref<string | null>(null);

const report = computed(() => d.report!);
/** La SemVer part de la version sur laquelle le brouillon est basé (brouillon = base + 0.0.1). */
const base = computed(() => {
  const [a = 0, b = 0, c = 0] = (d.info?.semver ?? '0.0.1').split('.').map(Number);
  return `${a}.${b}.${Math.max(0, c - 1)}`;
});
const bumps = computed(() => [
  {
    part: 'patch' as const,
    semver: bumpSemver(base.value, 'patch'),
    label: 'Correction',
    hint: 'Textes, petites retouches',
  },
  {
    part: 'minor' as const,
    semver: bumpSemver(base.value, 'minor'),
    label: 'Contenu',
    hint: 'Personnages, paliers, équilibrage',
  },
  {
    part: 'major' as const,
    semver: bumpSemver(base.value, 'major'),
    label: 'Refonte',
    hint: 'Sauvegardes à migrer',
  },
]);
const target = computed(() => bumps.value.find((b) => b.part === part.value)!.semver);

const counts = computed(() => {
  const r = d.rows!;
  return [
    { label: 'Paliers', n: r.power_tiers.length },
    { label: 'Stats', n: r.stat_defs.length },
    { label: 'Monnaies', n: r.currency_defs.length },
    { label: 'Personnages', n: r.characters.length },
    { label: 'Variantes', n: r.character_variants.length },
    { label: 'Événements', n: r.items.filter((i) => i.kind === 'event').length },
    { label: 'Textes', n: r.texts.length },
  ];
});

async function publish(): Promise<void> {
  error.value = null;
  busy.value = true;
  try {
    await d.flush();
    const r = d.report!;
    if (!r.ok || !r.pack) throw new Error('Le pack n’est plus valide.');
    // Le pack compilé emporte ses traductions : c'est tout ce qu'un client doit télécharger.
    const compiled = { ...r.pack, meta: { ...r.pack.meta, version: target.value }, i18n: r.i18n };
    await d.repo!.publish(d.info!.id, target.value, compiled, notes.value.trim());
    await router.push({ path: '/', query: { published: `${d.slug}@${target.value}` } });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.pb {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
header p {
  margin: 4px 0 0;
  max-width: 680px;
}
.pb__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(320px, 1fr);
  gap: 16px;
  align-items: start;
}
.counts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 8px;
  margin: 0 0 16px;
}
.counts div {
  padding: 10px;
  border-radius: 8px;
  background: var(--panel-2);
}
.counts dt {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
}
.counts dd {
  margin: 2px 0 0;
  font-size: 1.3rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.issues {
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--seal-soft);
  color: #7d261d;
}
.issues + .issues {
  margin-top: 12px;
}
.issues--warn {
  background: var(--gold-soft);
  color: #5e420b;
}
.issues ul {
  margin: 6px 0 0;
  padding-left: 18px;
}
.issues li {
  margin: 2px 0;
}
.issues p {
  margin: 2px 0 0;
}
.ok {
  color: var(--jade);
  font-weight: 700;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.form p {
  margin: 0;
}
.bumps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
}
.bumps legend {
  margin-bottom: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.bump {
  display: grid;
  grid-template-columns: auto 64px 1fr;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background 0.15s;
}
.bump.on {
  border-color: var(--gold);
  background: #fffaf0;
}
.bump__v {
  font-weight: 700;
}
.bump__txt {
  display: flex;
  flex-direction: column;
  font-size: 0.85rem;
}
.notes {
  min-height: 72px;
  padding: 8px 9px;
  resize: vertical;
}
.publish {
  min-height: 42px;
  justify-content: center;
}
</style>
