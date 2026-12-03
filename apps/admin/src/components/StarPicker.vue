<template>
  <div class="sp" role="radiogroup" :aria-label="label">
    <button
      v-for="n in max"
      :key="n"
      type="button"
      role="radio"
      class="sp__star"
      :class="{ on: n <= modelValue }"
      :aria-checked="n === modelValue"
      :aria-label="`${n} étoile${n > 1 ? 's' : ''}`"
      :disabled="disabled"
      @click="emit('update:modelValue', n)"
    >
      ★
    </button>
    <span class="sp__n mono">{{ modelValue }}</span>
  </div>
</template>

<script setup lang="ts">
/** Choix d'une étoile universelle 1–10. */
withDefaults(
  defineProps<{ modelValue: number; max?: number; label?: string; disabled?: boolean }>(),
  {
    max: 10,
    label: 'Étoiles',
  },
);
const emit = defineEmits<{ 'update:modelValue': [n: number] }>();
</script>

<style scoped>
.sp {
  display: inline-flex;
  align-items: center;
  gap: 1px;
}
.sp__star {
  width: 18px;
  height: 22px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--line-strong);
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  transition:
    color 0.12s,
    transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sp__star.on {
  color: var(--star);
}
.sp__star:hover:not(:disabled) {
  transform: scale(1.25);
}
.sp__star:disabled {
  cursor: default;
}
.sp__n {
  margin-left: 6px;
  min-width: 1.5em;
  color: var(--muted);
}
</style>
