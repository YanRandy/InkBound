import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useSession } from './stores/session';

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
  { path: '/', name: 'packs', component: () => import('./views/PacksView.vue') },
  {
    path: '/banners/:slug',
    name: 'banners',
    component: () => import('./views/BannersView.vue'),
    props: true,
  },
  {
    path: '/v/:slug/:id',
    component: () => import('./views/VersionLayout.vue'),
    props: true,
    children: [
      { path: '', redirect: (to) => `/v/${String(to.params.slug)}/${String(to.params.id)}/power` },
      { path: 'power', name: 'power', component: () => import('./views/PowerView.vue') },
      { path: 'registry', name: 'registry', component: () => import('./views/RegistryView.vue') },
      {
        path: 'characters',
        name: 'characters',
        component: () => import('./views/CharactersView.vue'),
      },
      { path: 'publish', name: 'publish', component: () => import('./views/PublishView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes });

// Seuls les rôles admin et dev entrent (le mode démo, sans serveur, est ouvert).
router.beforeEach((to) => {
  const s = useSession();
  if (to.name !== 'login' && !s.repo) return { name: 'login', query: { next: to.fullPath } };
  return true;
});
