import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
  { path: '/life/new', name: 'life-new', component: () => import('./views/NewLifeView.vue') },
  { path: '/life/play', name: 'life-play', component: () => import('./views/PlayView.vue') },
  {
    path: '/life/summary',
    name: 'life-summary',
    component: () => import('./views/SummaryView.vue'),
  },
  { path: '/gacha', name: 'gacha', component: () => import('./views/GachaView.vue') },
  { path: '/shop', name: 'shop', component: () => import('./views/ShopView.vue') },
  { path: '/account', name: 'account', component: () => import('./views/AccountView.vue') },
  { path: '/career', name: 'career', component: () => import('./views/CareerView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
