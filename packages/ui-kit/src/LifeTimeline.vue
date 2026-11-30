<template>
  <ol class="ink-timeline">
    <li v-for="(e, i) in entries" :key="i" class="ink-timeline__item">
      <span class="ink-timeline__turn">{{ e.turnLabel }}</span>
      <span class="ink-timeline__text">{{ e.text }}</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
export interface TimelineEntry {
  /** Ex. « 12 ans » ou « Tour 12 ». */
  readonly turnLabel: string;
  /** Texte déjà traduit (choix fait, ou résumé). */
  readonly text: string;
}
defineProps<{ entries: readonly TimelineEntry[] }>();
</script>

<style scoped>
.ink-timeline {
  list-style: none;
  margin: 0;
  padding: 0 0 0 0.75rem;
  border-left: 2px solid color-mix(in srgb, var(--ink-seal, #b3261e) 50%, transparent);
}
.ink-timeline__item {
  position: relative;
  display: grid;
  grid-template-columns: 4.5rem 1fr;
  gap: 0.5rem;
  padding: 0.35rem 0;
  font-size: 0.9rem;
}
.ink-timeline__item::before {
  content: '';
  position: absolute;
  left: calc(-0.75rem - 5px);
  top: 0.75rem;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ink-seal, #b3261e);
}
.ink-timeline__turn {
  color: var(--ink-muted, #6b6457);
  font-variant-numeric: tabular-nums;
}
</style>
