<template>
  <div class="app">
    <header class="top">
      <RouterLink to="/" class="brand" aria-label="Accueil de l’admin">
        <span class="brand__mark" aria-hidden="true">墨</span>
        <span><b>Ink</b>Bound <span class="brand__sub">Admin</span></span>
      </RouterLink>
      <span
        v-if="s.serverless"
        class="pill pill--draft"
        title="Aucun serveur configuré : les modifications restent en mémoire"
      >
        Mode démo
      </span>
      <span class="spacer"></span>
      <template v-if="s.repo">
        <span class="who">
          <span class="who__mail">{{ s.email }}</span>
          <span v-for="r in shownRoles" :key="r" class="pill">{{ r }}</span>
        </span>
        <button v-if="!s.serverless" class="btn btn--sm btn--ghost" type="button" @click="logout">
          Se déconnecter
        </button>
      </template>
    </header>
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, RouterView, useRouter } from 'vue-router';
import { useSession } from './stores/session';

const s = useSession();
const router = useRouter();
const shownRoles = computed(() => s.roles.filter((r) => r !== 'user'));
async function logout(): Promise<void> {
  await s.signOut();
  await router.replace('/login');
}
</script>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.top {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 54px;
  padding: 0 20px;
  background: var(--ink);
  color: #f3ecdd;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  font-size: 1.05rem;
}
.brand b {
  color: #e8c46d;
}
.brand__mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 7px;
  background: #b23a2e;
  color: #fff;
  font-size: 1rem;
}
.brand__sub {
  margin-left: 4px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #ffffff1a;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.who {
  display: flex;
  align-items: center;
  gap: 6px;
}
.who__mail {
  color: #cfc5b3;
  font-size: 0.85rem;
}
.who .pill {
  background: #ffffff14;
  border-color: #ffffff26;
  color: #f3ecdd;
}
.top .btn--ghost {
  color: #f3ecdd;
}
.top .btn--ghost:hover {
  background: #ffffff14;
}
.page-enter-active,
.page-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.page-leave-to {
  opacity: 0;
}
</style>
