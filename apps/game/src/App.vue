<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet, useBackButton } from '@ionic/vue';
import { useRoute } from 'vue-router';
import { exitApp } from './lib/platform';

const route = useRoute();

// Android : sur l'accueil, le bouton retour ferme l'app (ailleurs, Ionic revient en arrière).
useBackButton(-1, () => {
  if (route.path === '/') void exitApp();
});
</script>
