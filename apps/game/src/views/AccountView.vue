<template>
  <ion-page :class="['account', `account--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <main class="ac">
        <header class="ac__head">
          <button type="button" class="ac__back" :aria-label="t('career.back')" @click="goHome">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <h1 class="ac__title">{{ t('account.title') }}</h1>
        </header>

        <!-- Pas de serveur configuré -->
        <section v-if="!account.available" class="ac__card">
          <p>{{ t('account.noServer') }}</p>
        </section>

        <!-- Profil -->
        <section v-else-if="account.signedIn" class="ac__card">
          <div class="ac__who">
            <span class="ac__avatar" aria-hidden="true">{{ initial }}</span>
            <div>
              <p class="ac__name">{{ account.profile?.display_name ?? '…' }}</p>
              <p class="ac__mail">{{ account.email }}</p>
            </div>
          </div>
          <ul class="ac__roles" :aria-label="t('account.roles')">
            <li v-for="r in account.roles" :key="r" :data-role="r">{{ t(`account.role_${r}`) }}</li>
          </ul>

          <form class="ac__form" @submit.prevent="saveProfile">
            <label class="ac__field">
              <span>{{ t('account.displayName') }}</span>
              <input v-model.trim="name" maxlength="40" required autocomplete="nickname" />
            </label>
            <label class="ac__field">
              <span>{{ t('account.language') }}</span>
              <select v-model="lang">
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </label>
            <ion-button type="submit" expand="block" :disabled="account.busy || !dirty">
              {{ savedFlash ? t('account.saved') : t('account.save') }}
            </ion-button>
          </form>

          <div class="ac__cloud">
            <h2>{{ t('account.cloud') }}</h2>
            <p>{{ t('account.cloudOn') }}</p>
            <p class="ac__sync">
              {{
                account.syncedAt
                  ? t('account.lastSync', { at: syncLabel })
                  : t('account.neverSynced')
              }}
            </p>
            <p v-if="account.conflict" class="ac__warn" role="status">
              {{ t('account.conflict') }}
            </p>
          </div>

          <p v-if="account.error" class="ac__err" role="alert">{{ t(account.error) }}</p>
          <ion-button expand="block" fill="outline" @click="account.signOut()">{{
            t('account.signOut')
          }}</ion-button>
        </section>

        <!-- Connexion / inscription -->
        <section v-else class="ac__card">
          <p class="ac__why">{{ t('account.why') }}</p>
          <form class="ac__form" @submit.prevent="submit">
            <label v-if="mode === 'signUp'" class="ac__field">
              <span>{{ t('account.displayName') }}</span>
              <input v-model.trim="name" maxlength="40" required autocomplete="nickname" />
            </label>
            <label class="ac__field">
              <span>{{ t('account.email') }}</span>
              <input
                v-model.trim="mail"
                type="email"
                required
                autocomplete="email"
                inputmode="email"
              />
            </label>
            <label class="ac__field">
              <span>{{ t('account.password') }}</span>
              <input
                v-model="password"
                type="password"
                required
                :minlength="mode === 'signUp' ? 8 : undefined"
                :autocomplete="mode === 'signUp' ? 'new-password' : 'current-password'"
              />
              <small v-if="mode === 'signUp'">{{ t('account.passwordHint') }}</small>
            </label>
            <p v-if="account.error" class="ac__err" role="alert">{{ t(account.error) }}</p>
            <p v-if="checkMail" class="ac__ok" role="status">{{ t('account.checkMail') }}</p>
            <ion-button type="submit" expand="block" :disabled="account.busy">
              {{ mode === 'signIn' ? t('account.signIn') : t('account.signUp') }}
            </ion-button>
          </form>
          <button type="button" class="ac__switch" @click="toggleMode">
            {{ mode === 'signIn' ? t('account.switchToSignUp') : t('account.switchToSignIn') }}
          </button>
          <p class="ac__offline">{{ t('account.offline') }}</p>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage } from '@ionic/vue';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import { setLocale } from '../i18n';
import type { Locale } from '../i18n/ui';
import { useAccountStore } from '../stores/account';
import { currentTheme } from '../theme/presets';

const { t, locale } = useI18n();
const router = useRouter();
const account = useAccountStore();
const style = computed(() => currentTheme.value.style);

const mode = ref<'signIn' | 'signUp'>('signIn');
const mail = ref('');
const password = ref('');
const name = ref(account.profile?.display_name ?? '');
const lang = ref<'fr' | 'en'>(account.profile?.locale ?? (locale.value as 'fr' | 'en'));
const checkMail = ref(false);
const savedFlash = ref(false);

watch(
  () => account.profile,
  (p) => {
    if (p) {
      name.value = p.display_name;
      lang.value = p.locale;
    }
  },
  { immediate: true },
);

const initial = computed(() =>
  (account.profile?.display_name ?? account.email ?? '?').charAt(0).toUpperCase(),
);
const dirty = computed(
  () =>
    !!account.profile &&
    (name.value !== account.profile.display_name || lang.value !== account.profile.locale),
);
const syncLabel = computed(() =>
  account.syncedAt
    ? new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'short' }).format(
        new Date(account.syncedAt),
      )
    : '',
);

function toggleMode(): void {
  mode.value = mode.value === 'signIn' ? 'signUp' : 'signIn';
  account.error = null;
  checkMail.value = false;
}

async function submit(): Promise<void> {
  checkMail.value = false;
  if (mode.value === 'signIn') {
    if (await account.signIn(mail.value, password.value)) password.value = '';
    return;
  }
  const ok = await account.signUp(mail.value, password.value, name.value, locale.value);
  // Projet avec confirmation par e-mail : pas encore de session.
  if (ok && !account.signedIn) checkMail.value = true;
  if (ok) password.value = '';
}

async function saveProfile(): Promise<void> {
  if (await account.updateProfile({ display_name: name.value, locale: lang.value })) {
    setLocale(lang.value as Locale);
    savedFlash.value = true;
    setTimeout(() => (savedFlash.value = false), 1600);
  }
}

function goHome(): void {
  void router.replace('/');
}
</script>

<style scoped>
.ac {
  position: relative;
  z-index: 1;
  max-width: 460px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 24px);
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: var(--ink-ink);
  font-family: var(--ink-font-body);
}
.ac__head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ac__back {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: var(--ink-ink);
  background: color-mix(in srgb, var(--ink-ink) 8%, transparent);
  cursor: pointer;
}
.ac__title {
  margin: 0;
  font-family: var(--ink-font-title);
  font-size: 1.5rem;
}
.ac__card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border-radius: calc(var(--ink-radius) + 4px);
  background: color-mix(in srgb, var(--ink-paper-2) 94%, transparent);
  border: 1px solid var(--ink-border);
  box-shadow: 0 10px 30px #0002;
  animation: ac-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ac__card p {
  margin: 0;
}
.ac__why,
.ac__offline {
  color: var(--ink-muted);
  font-size: 0.9rem;
}
.ac__form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ac__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.85rem;
  font-weight: 700;
}
.ac__field input,
.ac__field select {
  min-height: 44px;
  padding: 0 12px;
  border-radius: var(--ink-radius);
  border: 1px solid var(--ink-border);
  background: var(--ink-paper);
  color: var(--ink-ink);
  font: inherit;
  font-weight: 400;
  font-size: 1rem;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}
.ac__field input:focus-visible,
.ac__field select:focus-visible {
  outline: none;
  border-color: var(--ink-gold);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ink-gold) 30%, transparent);
}
.ac__field small {
  font-weight: 400;
  color: var(--ink-muted);
}
.ac__switch {
  border: 0;
  background: none;
  color: var(--ink-gold);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.ac__err {
  color: var(--ink-seal);
  font-weight: 700;
}
.ac__ok {
  color: var(--ink-jade);
  font-weight: 700;
}
.ac__warn {
  padding: 8px 10px;
  border-radius: var(--ink-radius);
  background: color-mix(in srgb, var(--ink-gold) 16%, transparent);
  font-size: 0.85rem;
}
.ac__who {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ac__avatar {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-family: var(--ink-font-title);
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--ink-paper);
  background: linear-gradient(135deg, var(--ink-gold), var(--ink-seal));
}
.ac__name {
  font-family: var(--ink-font-title);
  font-size: 1.25rem;
  font-weight: 700;
}
.ac__mail {
  color: var(--ink-muted);
  font-size: 0.85rem;
}
.ac__roles {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ac__roles li {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 800;
  background: var(--ink-surface-2);
}
.ac__roles li[data-role='admin'] {
  color: #fff;
  background: var(--ink-seal);
}
.ac__roles li[data-role='dev'] {
  color: #fff;
  background: #5b6ee1;
}
.ac__roles li[data-role='beta_tester'] {
  color: #3a2600;
  background: var(--ink-gold);
}
.ac__cloud h2 {
  margin: 0 0 4px;
  font-family: var(--ink-font-title);
  font-size: 1rem;
}
.ac__cloud p {
  font-size: 0.88rem;
}
.ac__sync {
  margin-top: 4px !important;
  font-family: var(--ink-font-mono);
  font-size: 0.78rem !important;
  color: var(--ink-muted);
}
@keyframes ac-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ac__card {
    animation: none;
  }
}
</style>
