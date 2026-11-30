<template>
  <ul class="tiles" :class="`tiles--${variant}`" :aria-label="label">
    <li
      v-for="(s, i) in stats"
      :key="s.key"
      class="tile"
      :style="{ '--c': `var(--ink-stat-${(i % 6) + 1})` }"
    >
      <span class="tile__name">{{ s.label }}</span>
      <Transition name="tile-rank" mode="out-in">
        <span :key="s.rank" class="tile__rank" :aria-label="`${rankWord} ${s.rank}`">{{
          s.rank
        }}</span>
      </Transition>
      <TweenNumber
        v-if="s.value !== undefined"
        class="tile__value"
        :value="s.value"
        :locale="locale"
      />
      <span v-else class="tile__value">{{ s.formatted }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { TweenNumber } from '@inkbound/ui-kit';

export interface TileStat {
  key: string;
  label: string;
  rank: string;
  formatted: string;
  /** Valeur brute : si présente, le chiffre est animé (compteur). */
  value?: number;
}

defineProps<{
  stats: readonly TileStat[];
  /** `tile` : tuiles colorées (Académie) ; `seal` : sceaux (Rouleau). */
  variant: 'tile' | 'seal';
  label: string;
  rankWord: string;
  locale?: string;
}>();
</script>

<style scoped>
.tiles {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(48px, 1fr));
  gap: 6px;
}
.tile {
  display: grid;
  justify-items: center;
  text-align: center;
  overflow: hidden;
}
.tile__value {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

/* Académie : tuile blanche, bandeau coloré, rang en pastille bombée. */
.tiles--tile .tile {
  border-radius: 12px;
  background: #fffaf2;
  box-shadow:
    0 0 0 2px var(--c),
    0 3px 0 var(--c);
  padding-bottom: 6px;
}
.tiles--tile .tile__name {
  width: 100%;
  background: var(--c);
  color: #fff;
  font-weight: 800;
  font-size: 11px;
  padding: 2px 0;
  text-shadow: 0 1px 0 rgb(0 0 0 / 0.25);
}
.tiles--tile .tile__rank {
  width: 32px;
  height: 32px;
  margin-top: 6px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 16px;
  color: #fff;
  border: 2px solid #fff;
  background:
    radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.45), transparent 55%), var(--c);
  box-shadow: 0 2px 0 rgb(0 0 0 / 0.18);
  text-shadow: 0 1px 0 rgb(0 0 0 / 0.3);
}
.tiles--tile .tile__value {
  font-size: 17px;
  color: #4a3d32;
}

/* Rouleau : sceau carré incliné, papier clair. */
.tiles--seal .tile {
  padding: 8px 0 6px;
  border-radius: 10px;
  background: rgb(255 250 240 / 0.88);
  box-shadow:
    0 0 0 1px rgb(29 27 34 / 0.12),
    0 4px 10px rgb(0 0 0 / 0.08);
}
.tiles--seal .tile__rank {
  order: -1;
  width: 34px;
  height: 34px;
  margin-bottom: 4px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  color: #fff;
  font-family: var(--ink-font-mono);
  font-weight: 700;
  font-size: 15px;
  background: var(--c);
  box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.3);
  transform: rotate(-3deg);
}
.tiles--seal .tile__value {
  order: 0;
  font-size: 15px;
}
.tiles--seal .tile__name {
  order: 1;
  font-size: 10.5px;
  color: var(--ink-muted);
}
.tile-rank-enter-active {
  transition:
    transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.2s ease-out;
}
.tile-rank-leave-active {
  transition: opacity 0.12s ease-in;
}
.tile-rank-enter-from {
  opacity: 0;
  transform: scale(1.8);
}
.tile-rank-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .tile-rank-enter-active,
  .tile-rank-leave-active {
    transition: none;
  }
}
</style>
