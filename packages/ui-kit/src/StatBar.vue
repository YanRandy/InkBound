<template>
  <div
    class="ink-stat"
    role="meter"
    :aria-label="label"
    :aria-valuenow="value"
    aria-valuemin="0"
    :aria-valuemax="max"
  >
    <span class="ink-stat__label">{{ label }}</span>
    <span class="ink-stat__value">{{ formatted }}</span>
    <span class="ink-stat__track"
      ><span class="ink-stat__fill" :style="{ width: pct + '%' }"
    /></span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCompact, percentOf } from './format';

const props = withDefaults(
  defineProps<{ label: string; value: number; max?: number; locale?: string }>(),
  {
    max: 100,
    locale: 'fr',
  },
);
const formatted = computed(() => formatCompact(props.value, props.locale));
const pct = computed(() => percentOf(props.value, props.max));
</script>

<style scoped>
.ink-stat {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.25rem 0.5rem;
  font-size: 0.85rem;
}
.ink-stat__label {
  color: var(--ink-muted, #6b6457);
  letter-spacing: 0.04em;
}
.ink-stat__value {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--ink-gold, inherit);
}
.ink-stat__track {
  grid-column: 1 / -1;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ink-ink, #1b1a17) 10%, transparent);
  overflow: hidden;
}
.ink-stat__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--ink-jade, #2f7d6b), var(--ink-gold, #b8892b));
  box-shadow: 0 0 10px var(--ink-glow, transparent);
  transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .ink-stat__fill {
    transition: none;
  }
}
</style>
