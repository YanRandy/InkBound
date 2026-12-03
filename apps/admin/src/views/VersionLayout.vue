<template>
  <div class="ver">
    <aside class="side">
      <RouterLink to="/" class="side__back">← Packs</RouterLink>
      <div v-if="d.info" class="side__id">
        <h2>{{ slug }}</h2>
        <div class="side__ver">
          <span class="mono">{{ d.info.semver }}</span>
          <span class="pill" :class="`pill--${d.info.status}`">{{ STATUS[d.info.status] }}</span>
        </div>
      </div>
      <nav class="side__nav" aria-label="Sections du pack">
        <RouterLink
          v-for="t in tabs"
          :key="t.to"
          :to="`/v/${slug}/${id}/${t.to}`"
          class="side__link"
        >
          <span class="side__icon" aria-hidden="true">{{ t.icon }}</span>
          <span>{{ t.label }}</span>
          <span v-if="t.count !== undefined" class="side__count">{{ t.count }}</span>
        </RouterLink>
      </nav>
      <div class="side__status" aria-live="polite">
        <template v-if="d.editable">
          <span v-if="d.saveError" class="pill pill--error" :title="d.saveError"
            >Erreur d’enregistrement</span
          >
          <span v-else-if="d.saving > 0" class="pill">Enregistrement…</span>
          <span v-else-if="d.lastSaved" class="pill pill--ok">Enregistré</span>
        </template>
        <RouterLink
          v-if="d.report"
          :to="`/v/${slug}/${id}/publish`"
          class="side__check"
          :class="d.report.ok ? 'is-ok' : 'is-bad'"
        >
          {{
            d.report.ok
              ? '✓ Pack valide'
              : `✕ ${d.report.errors.length} problème${d.report.errors.length > 1 ? 's' : ''}`
          }}
        </RouterLink>
      </div>
    </aside>

    <section class="main">
      <p v-if="error" class="banner banner--error" role="alert">{{ error }}</p>
      <p v-else-if="d.info && !d.editable" class="banner banner--info readonly">
        Version {{ STATUS[d.info.status].toLowerCase() }} : lecture seule. Pour la modifier, crée un
        brouillon depuis la liste des packs.
      </p>
      <div v-if="!d.rows && !error" class="empty">Chargement…</div>
      <RouterView v-else-if="d.rows" v-slot="{ Component }">
        <Transition name="tab" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink, RouterView } from 'vue-router';
import { useDraft } from '../stores/draft';
import { useSession } from '../stores/session';

const props = defineProps<{ slug: string; id: string }>();
const STATUS = { draft: 'Brouillon', published: 'Publiée', archived: 'Archivée' } as const;
const s = useSession();
const d = useDraft();
const error = ref<string | null>(null);

const tabs = computed(() => [
  { to: 'power', label: 'Puissance', icon: '★', count: d.rows?.power_tiers.length },
  {
    to: 'registry',
    label: 'Stats et monnaies',
    icon: '◈',
    count: d.rows ? d.rows.stat_defs.length + d.rows.currency_defs.length : undefined,
  },
  { to: 'characters', label: 'Personnages', icon: '☯', count: d.rows?.characters.length },
  { to: 'publish', label: 'Publier', icon: '⇪', count: undefined },
]);

async function load(): Promise<void> {
  error.value = null;
  d.close();
  try {
    const packs = await s.repo!.listPacks();
    const v = packs.find((p) => p.slug === props.slug)?.versions.find((x) => x.id === props.id);
    if (!v) throw new Error('Version introuvable.');
    await d.open(s.repo!, props.slug, v);
  } catch (e) {
    error.value = (e as Error).message;
  }
}
watch(() => props.id, load, { immediate: true });
onBeforeUnmount(() => void d.flush());
</script>

<style scoped>
.ver {
  flex: 1;
  display: grid;
  grid-template-columns: 230px 1fr;
  min-height: 0;
}
.side {
  position: sticky;
  top: 54px;
  height: calc(100vh - 54px);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 12px;
  border-right: 1px solid var(--line);
  background: var(--panel-2);
}
.side__back {
  color: var(--muted);
  font-size: 0.85rem;
  text-decoration: none;
  padding: 0 8px;
}
.side__back:hover {
  color: var(--ink);
}
.side__id {
  padding: 0 8px;
}
.side__ver {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
.side__nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.side__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  color: var(--ink);
  text-decoration: none;
  font-weight: 600;
  transition: background 0.15s;
}
.side__link:hover {
  background: #efe9dc;
}
.side__link.router-link-active {
  background: var(--ink);
  color: #fff;
}
.side__icon {
  width: 18px;
  text-align: center;
  color: var(--gold);
}
.side__link.router-link-active .side__icon {
  color: #e8c46d;
}
.side__count {
  margin-left: auto;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.7;
}
.side__status {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 0 8px;
}
.side__check {
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: none;
}
.side__check.is-ok {
  color: var(--jade);
}
.side__check.is-bad {
  color: var(--seal);
}
.main {
  min-width: 0;
  padding: 24px 28px 48px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tab-enter-active,
.tab-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.tab-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.tab-leave-to {
  opacity: 0;
}
</style>
