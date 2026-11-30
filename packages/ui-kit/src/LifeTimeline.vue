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
  padding: 0 0 0 0.85rem;
  border-left: 1px solid transparent;
  border-image: linear-gradient(180deg, var(--ink-gold, #b8892b), transparent) 1;
}
.ink-timeline__item {
  position: relative;
  display: grid;
  grid-template-columns: 4.5rem 1fr;
  gap: 0.5rem;
  padding: 0.4rem 0;
  font-size: 0.9rem;
}
.ink-timeline__item::before {
  content: '';
  position: absolute;
  left: calc(-0.85rem - 4.5px);
  top: 0.8rem;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ink-gold, #b8892b);
  box-shadow: 0 0 8px var(--ink-glow, transparent);
}
.ink-timeline__turn {
  color: var(--ink-muted, #6b6457);
  font-variant-numeric: tabular-nums;
}
</style>
