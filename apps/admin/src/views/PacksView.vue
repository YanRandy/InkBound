<template>
  <main class="packs">
    <div class="packs__head">
      <div>
        <h1>Content packs</h1>
        <p class="muted">
          Un pack par livre. On modifie un <b>brouillon</b>, puis on le publie : le jeu lit la
          dernière version publiée.
        </p>
      </div>
    </div>
    <p v-if="route.query.published" class="banner published" role="status">
      ✓ Version <b>{{ route.query.published }}</b> publiée et figée.
    </p>
    <p v-if="error" class="banner banner--error" role="alert">{{ error }}</p>
    <div v-if="loading" class="empty">Chargement…</div>
    <div v-else-if="packs.length === 0" class="card empty">
      Aucun pack pour l’instant. Le seed local importe le pack de démo.
    </div>
    <section v-for="p in packs" :key="p.slug" class="card pack">
      <div class="card__head">
        <div>
          <h2>{{ p.slug }}</h2>
          <p class="muted">{{ p.book ? `Livre : ${p.book}` : 'Pack de démonstration' }}</p>
        </div>
        <div class="toolbar">
          <RouterLink class="btn" :to="`/banners/${p.slug}`">Bannières</RouterLink>
          <RouterLink
            v-if="draftOf(p)"
            class="btn btn--gold"
            :to="`/v/${p.slug}/${draftOf(p)!.id}`"
          >
            Ouvrir le brouillon {{ draftOf(p)!.semver }}
          </RouterLink>
          <button
            v-else
            class="btn btn--primary"
            type="button"
            :disabled="busy"
            @click="newDraft(p.slug)"
          >
            Créer un brouillon
          </button>
        </div>
      </div>
      <ol class="versions">
        <li v-for="v in p.versions" :key="v.id" class="version">
          <span class="version__dot" :data-status="v.status" aria-hidden="true"></span>
          <RouterLink class="version__semver mono" :to="`/v/${p.slug}/${v.id}`">{{
            v.semver
          }}</RouterLink>
          <span class="pill" :class="`pill--${v.status}`">{{ STATUS[v.status] }}</span>
          <span class="version__notes">{{ v.notes || '—' }}</span>
          <span class="muted version__date">{{ when(v.publishedAt ?? v.updatedAt) }}</span>
        </li>
      </ol>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import type { PackInfo } from '../lib/repo';
import { useSession } from '../stores/session';

const STATUS = { draft: 'Brouillon', published: 'Publiée', archived: 'Archivée' } as const;
const s = useSession();
const router = useRouter();
const route = useRoute();
const packs = ref<PackInfo[]>([]);
const loading = ref(true);
const busy = ref(false);
const error = ref<string | null>(null);

const draftOf = (p: PackInfo) => p.versions.find((v) => v.status === 'draft');
const when = (iso: string) =>
  new Intl.DateTimeFormat('fr', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

async function load(): Promise<void> {
  try {
    packs.value = await s.repo!.listPacks();
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

async function newDraft(slug: string): Promise<void> {
  busy.value = true;
  try {
    const id = await s.repo!.createDraft(slug);
    await router.push(`/v/${slug}/${id}`);
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.packs {
  width: min(980px, 100%);
  margin: 0 auto;
  padding: 28px 20px 48px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.published {
  background: var(--jade-soft);
  color: var(--jade);
  animation: drop 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes drop {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
.packs__head p {
  margin: 4px 0 0;
}
.pack .card__head p {
  margin: 2px 0 0;
  font-size: 0.85rem;
}
.versions {
  list-style: none;
  margin: 0;
  padding: 8px 0;
}
.version {
  position: relative;
  display: grid;
  grid-template-columns: 18px 70px 90px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 7px 16px;
}
.version:hover {
  background: var(--panel-2);
}
.version__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--line-strong);
  justify-self: center;
}
.version__dot[data-status='published'] {
  background: var(--jade);
  box-shadow: 0 0 0 3px var(--jade-soft);
}
.version__dot[data-status='draft'] {
  background: var(--gold);
  box-shadow: 0 0 0 3px var(--gold-soft);
}
.version__semver {
  font-weight: 600;
  text-decoration: none;
}
.version__semver:hover {
  text-decoration: underline;
}
.version__notes {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.version__date {
  font-size: 0.8rem;
}
</style>
