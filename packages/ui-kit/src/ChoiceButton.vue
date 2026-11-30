<template>
  <button type="button" class="ink-choice" :disabled="disabled" @click="emit('select')">
    <span class="ink-choice__index" aria-hidden="true">{{ index }}</span>
    <span class="ink-choice__label">{{ label }}</span>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  /** Numéro affiché (raccourci clavier). */
  index: number;
  /** Texte déjà traduit. */
  label: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{ select: [] }>();
</script>

<style scoped>
.ink-choice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  text-align: left;
  font: inherit;
  color: inherit;
  background: var(--ink-paper, #f4efe4);
  border: 1px solid color-mix(in srgb, var(--ink-ink, #1b1a17) 20%, transparent);
  border-radius: calc(var(--ink-radius, 14px) - 4px);
  padding: 0.75rem 0.9rem;
  cursor: pointer;
  transition:
    border-color 0.15s,
    transform 0.1s;
}
.ink-choice:hover:not(:disabled),
.ink-choice:focus-visible {
  border-color: var(--ink-seal, #b3261e);
  outline: none;
}
.ink-choice:active:not(:disabled) {
  transform: scale(0.99);
}
.ink-choice:disabled {
  opacity: 0.5;
  cursor: wait;
}
.ink-choice__index {
  flex: none;
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  font-size: 0.8rem;
  font-weight: 700;
  color: #fff;
  background: var(--ink-seal, #b3261e);
}
</style>
