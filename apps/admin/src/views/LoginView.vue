<template>
  <main class="login">
    <form class="card login__card" @submit.prevent="submit">
      <h1>Connexion à l’admin</h1>
      <p class="muted">Réservé aux comptes <b>admin</b> et <b>dev</b>.</p>
      <label class="field">
        <span>E-mail</span>
        <input v-model.trim="mail" class="input" type="email" required autocomplete="username" />
      </label>
      <label class="field">
        <span>Mot de passe</span>
        <input
          v-model="password"
          class="input"
          type="password"
          required
          autocomplete="current-password"
        />
      </label>
      <p v-if="s.error" class="banner banner--error" role="alert">{{ s.error }}</p>
      <button class="btn btn--primary" type="submit" :disabled="busy">Se connecter</button>
      <p class="muted login__hint">
        En local : <code>admin@inkbound.local</code> / <code>inkbound-local</code> (après
        <code>pnpm db:start</code>).
      </p>
    </form>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSession } from '../stores/session';

const s = useSession();
const router = useRouter();
const route = useRoute();
const mail = ref('');
const password = ref('');
const busy = ref(false);

async function submit(): Promise<void> {
  busy.value = true;
  const ok = await s.signIn(mail.value, password.value);
  busy.value = false;
  if (ok) await router.replace(typeof route.query.next === 'string' ? route.query.next : '/');
}
</script>

<style scoped>
.login {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 24px;
}
.login__card {
  width: min(400px, 100%);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 28px;
}
.login__card p {
  margin: 0;
}
.login__hint {
  font-size: 0.8rem;
}
</style>
