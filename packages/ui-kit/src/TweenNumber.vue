<template>
  <component
    :is="tag"
    class="ink-tween"
    :class="{ 'ink-tween--up': flash === 'up', 'ink-tween--down': flash === 'down' }"
    >{{ text }}</component
  >
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { formatCompact } from './format';
import { useTweenedNumber } from './tween';

const props = withDefaults(
  defineProps<{
    value: number;
    locale?: string;
    compact?: boolean;
    duration?: number;
    tag?: string;
  }>(),
  { locale: 'fr', compact: true, duration: 520, tag: 'span' },
);
const shown = useTweenedNumber(() => props.value, props.duration);
const text = computed(() =>
  props.compact ? formatCompact(shown.value, props.locale) : String(shown.value),
);

/** Petit éclat de couleur quand la valeur monte ou baisse. */
const flash = ref<'up' | 'down' | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.value,
  (to, from) => {
    flash.value = to > from ? 'up' : to < from ? 'down' : null;
    clearTimeout(timer);
    timer = setTimeout(() => (flash.value = null), 700);
  },
);
</script>

<style scoped>
.ink-tween {
  display: inline-block;
  font-variant-numeric: tabular-nums;
  transition:
    color 0.5s ease,
    transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.ink-tween--up {
  color: var(--ink-jade, #2f7d6b);
  transform: scale(1.12);
  transition-duration: 0.12s;
}
.ink-tween--down {
  color: var(--ink-seal, #b23a2e);
  transition-duration: 0.12s;
}
@media (prefers-reduced-motion: reduce) {
  .ink-tween {
    transition: none;
    transform: none;
  }
}
</style>
