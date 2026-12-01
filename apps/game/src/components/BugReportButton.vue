<template>
  <template v-if="visible">
    <button
      type="button"
      class="bug-fab"
      :aria-label="t('bug.button')"
      :title="t('bug.button')"
      @click="open = true"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M8 6a4 4 0 0 1 8 0M7 10h10v5a5 5 0 0 1-10 0zM12 10v10M4 13h3M17 13h3M5 8l2 2M19 8l-2 2M5 19l2-2M19 19l-2-2"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </svg>
    </button>
    <Transition name="bug-sheet">
      <div
        v-if="open"
        class="bug-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="t('bug.title')"
        @keydown.esc="open = false"
      >
        <div class="bug-sheet__scrim" @click="open = false"></div>
        <form class="bug-sheet__card" @submit.prevent="send">
          <h2>{{ t('bug.title') }}</h2>
          <label>
            <span>{{ t('bug.describe') }}</span>
            <textarea
              ref="area"
              v-model.trim="text"
              rows="5"
              minlength="5"
              maxlength="4000"
              required
              :placeholder="t('bug.placeholder')"
            ></textarea>
          </label>
          <small>{{ t('bug.context') }}</small>
          <p v-if="account.error" class="bug-sheet__err" role="alert">{{ t(account.error) }}</p>
          <div class="bug-sheet__actions">
            <button type="button" class="bug-sheet__ghost" @click="open = false">
              {{ t('bug.cancel') }}
            </button>
            <button
              type="submit"
              class="bug-sheet__send"
              :disabled="account.busy || text.length < 5"
            >
              {{ t('bug.send') }}
            </button>
          </div>
        </form>
      </div>
    </Transition>
    <Transition name="bug-toast">
      <p v-if="thanks" class="bug-toast" role="status">{{ t('bug.thanks') }}</p>
    </Transition>
  </template>
</template>

<script setup lang="ts">
import { ENGINE_VERSION } from '@inkbound/engine';
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useAccountStore } from '../stores/account';

/** Contexte de partie joint au rapport (graine, tour…), fourni par l'écran. */
const props = defineProps<{ context?: () => Record<string, unknown> }>();

const { t, locale } = useI18n();
const route = useRoute();
const account = useAccountStore();
const open = ref(false);
const text = ref('');
const thanks = ref(false);
const area = ref<HTMLTextAreaElement | null>(null);

/** Seulement pour les rôles qui ont bugs.report (bêta, dev, admin) quand le flag est actif. */
const visible = computed(
  () =>
    account.signedIn &&
    account.hasFeature('bug_report_button') &&
    account.roles.some((r) => r === 'beta_tester' || r === 'dev' || r === 'admin'),
);

watch(open, async (v) => {
  if (v) {
    account.error = null;
    await nextTick();
    area.value?.focus();
  }
});

async function send(): Promise<void> {
  const ok = await account.reportBug(text.value, {
    route: route.fullPath,
    locale: locale.value,
    engineVersion: ENGINE_VERSION,
    userAgent: navigator.userAgent,
    viewport: `${innerWidth}×${innerHeight}`,
    ...(props.context?.() ?? {}),
  });
  if (!ok) return;
  open.value = false;
  text.value = '';
  thanks.value = true;
  setTimeout(() => (thanks.value = false), 2400);
}
</script>

<style scoped>
.bug-fab {
  position: fixed;
  right: 14px;
  bottom: calc(env(safe-area-inset-bottom) + 86px);
  z-index: 20;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: 1px solid var(--ink-border);
  border-radius: 50%;
  color: var(--ink-ink);
  background: color-mix(in srgb, var(--ink-paper) 90%, transparent);
  box-shadow: 0 4px 14px #0003;
  cursor: pointer;
  opacity: 0.75;
  transition:
    opacity 0.2s,
    transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.bug-fab:hover,
.bug-fab:focus-visible {
  opacity: 1;
  transform: scale(1.08);
}
.bug-sheet {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  align-items: end;
  justify-items: center;
}
.bug-sheet__scrim {
  position: absolute;
  inset: 0;
  background: #0007;
}
.bug-sheet__card {
  position: relative;
  width: min(520px, 100%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 18px calc(env(safe-area-inset-bottom) + 18px);
  border-radius: 18px 18px 0 0;
  background: var(--ink-paper);
  color: var(--ink-ink);
  font-family: var(--ink-font-body);
}
@media (min-width: 700px) {
  .bug-sheet {
    align-items: center;
  }
  .bug-sheet__card {
    border-radius: 18px;
  }
}
.bug-sheet__card h2 {
  margin: 0;
  font-family: var(--ink-font-title);
}
.bug-sheet__card label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-weight: 700;
  font-size: 0.85rem;
}
.bug-sheet__card textarea {
  padding: 10px;
  border-radius: var(--ink-radius);
  border: 1px solid var(--ink-border);
  background: var(--ink-paper-2);
  color: var(--ink-ink);
  font: inherit;
  font-weight: 400;
  resize: vertical;
}
.bug-sheet__card small {
  color: var(--ink-muted);
}
.bug-sheet__err {
  margin: 0;
  color: var(--ink-seal);
  font-weight: 700;
}
.bug-sheet__actions {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 8px;
}
.bug-sheet__actions button {
  min-height: 46px;
  border: 0;
  border-radius: var(--ink-radius);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}
.bug-sheet__ghost {
  color: var(--ink-ink);
  background: var(--ink-surface-2);
}
.bug-sheet__send {
  color: #fff;
  background: var(--ink-seal);
}
.bug-sheet__send:disabled {
  opacity: 0.5;
  cursor: default;
}
.bug-sheet-enter-active,
.bug-sheet-leave-active {
  transition: opacity 0.25s ease;
}
.bug-sheet-enter-active .bug-sheet__card {
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.bug-sheet-leave-active .bug-sheet__card {
  transition: transform 0.2s ease-in;
}
.bug-sheet-enter-from,
.bug-sheet-leave-to {
  opacity: 0;
}
.bug-sheet-enter-from .bug-sheet__card,
.bug-sheet-leave-to .bug-sheet__card {
  transform: translateY(40px);
}
.bug-toast {
  position: fixed;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 24px);
  z-index: 41;
  translate: -50% 0;
  margin: 0;
  padding: 10px 16px;
  border-radius: 999px;
  color: #fff;
  background: var(--ink-jade);
  font-weight: 700;
  box-shadow: 0 6px 18px #0004;
}
.bug-toast-enter-active,
.bug-toast-leave-active {
  transition:
    opacity 0.25s,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.bug-toast-enter-from,
.bug-toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
@media (prefers-reduced-motion: reduce) {
  .bug-fab,
  .bug-sheet-enter-active,
  .bug-sheet-leave-active,
  .bug-sheet-enter-active .bug-sheet__card,
  .bug-sheet-leave-active .bug-sheet__card,
  .bug-toast-enter-active,
  .bug-toast-leave-active {
    transition: none;
  }
}
</style>
