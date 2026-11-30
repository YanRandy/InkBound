<template>
  <button type="button" class="ink-choice" :disabled="disabled" @click="emit('select')">
    <span class="ink-choice__index" aria-hidden="true">{{ index }}</span>
    <span class="ink-choice__body">
      <span class="ink-choice__label">{{ label }}</span>
      <!-- Aperçu des effets du choix (facultatif) -->
      <span v-if="$slots.default" class="ink-choice__fx"><slot /></span>
    </span>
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
.ink-choice__body {
  display: grid;
  gap: 5px;
  min-width: 0;
}
.ink-choice__fx {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.ink-choice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: 48px;
  text-align: left;
  font: inherit;
  color: inherit;
  background: color-mix(in srgb, var(--ink-paper, #f4efe4) 70%, transparent);
  border: 1px solid var(--ink-border, color-mix(in srgb, var(--ink-ink, #1b1a17) 20%, transparent));
  border-radius: calc(var(--ink-radius, 14px) - 4px);
  padding: 0.75rem 0.9rem;
  cursor: pointer;
  transition:
    border-color 0.2s,
    box-shadow 0.2s,
    background 0.2s,
    opacity 0.2s 0.15s,
    transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}
.ink-choice:hover:not(:disabled),
.ink-choice:focus-visible {
  border-color: var(--ink-gold, #b8892b);
  background: color-mix(in srgb, var(--ink-gold, #b8892b) 9%, var(--ink-paper, #f4efe4));
  box-shadow: 0 0 18px -6px var(--ink-glow, transparent);
  outline: none;
}
.ink-choice:focus-visible {
  outline: 2px solid var(--ink-gold-bright, var(--ink-gold, #b8892b));
  outline-offset: 2px;
}
.ink-choice:active:not(:disabled) {
  transform: scale(0.98);
  transition-duration: 0.06s;
}
.ink-choice:disabled {
  opacity: 0.5;
  cursor: wait;
}
.ink-choice__index {
  flex: none;
  display: grid;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;
  border-radius: 50%;
  font-family: var(--ink-font-body, system-ui, sans-serif);
  font-size: 0.8rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink-gold, #b8892b);
  border: 1px solid var(--ink-gold, #b8892b);
  background: radial-gradient(
    circle at 35% 30%,
    color-mix(in srgb, var(--ink-gold, #b8892b) 30%, transparent),
    transparent 70%
  );
}
</style>
