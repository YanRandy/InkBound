<template>
  <div
    class="sr"
    :data-best="best"
    role="dialog"
    aria-modal="true"
    :aria-label="t('gacha.title')"
    @keydown.esc="finish"
  >
    <!-- Phase 1 : le sceau d'encre, dont la couleur annonce le meilleur rang -->
    <Transition name="sr-fade">
      <button
        v-if="phase === 'ink'"
        type="button"
        class="sr__ink"
        :aria-label="t('gacha.skip')"
        @click="phase = 'cards'"
      >
        <span class="sr__ring" aria-hidden="true"></span>
        <span class="sr__seal" aria-hidden="true">召</span>
        <span class="sr__rays" aria-hidden="true"></span>
      </button>
    </Transition>

    <!-- Phase 2 : les cartes se retournent l'une après l'autre -->
    <div v-if="phase === 'cards'" class="sr__stage" :class="{ single: results.length === 1 }">
      <ul class="sr__cards">
        <li
          v-for="(r, i) in results"
          :key="i"
          class="card"
          :class="[`card--${r.rank}`, { flipped: i < shown, featured: r.featured }]"
          :style="{ '--i': i }"
        >
          <div class="card__inner">
            <div class="card__back" aria-hidden="true"><span>墨</span></div>
            <div class="card__front">
              <img v-if="portraitOf(r.item)" class="card__img" :src="portraitOf(r.item)" alt="" />
              <span v-else class="card__img card__img--none" aria-hidden="true">{{
                nameOf(r.item).charAt(0)
              }}</span>
              <span class="card__stars" :aria-label="`${starsOf(r.item)} ★`">{{
                '★'.repeat(starsOf(r.item))
              }}</span>
              <span class="card__name">{{ nameOf(r.item) }}</span>
              <span v-if="r.isNew" class="card__tag card__tag--new">{{ t('gacha.new') }}</span>
              <span v-else-if="r.step !== null" class="card__tag">{{
                t('gacha.form', { n: r.step + 1 })
              }}</span>
              <span v-else class="card__tag">{{ t('gacha.maxed') }}</span>
              <span v-if="r.shards" class="card__shards">{{
                t('gacha.shards', { n: r.shards })
              }}</span>
              <span v-if="r.welcome" class="card__ribbon">{{ t('gacha.welcomeTag') }}</span>
              <span v-else-if="r.lost" class="card__ribbon card__ribbon--lost">{{
                t('gacha.lostTag')
              }}</span>
            </div>
          </div>
        </li>
      </ul>
      <div class="sr__actions">
        <button
          v-if="shown < results.length"
          type="button"
          class="sr__btn sr__btn--ghost"
          @click="shown = results.length"
        >
          {{ t('gacha.skip') }}
        </button>
        <button v-else ref="okBtn" type="button" class="sr__btn" @click="finish">
          {{ t('gacha.ok') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { PullOutcome } from '../lib/gacha-service';

const props = defineProps<{
  results: PullOutcome[];
  nameOf: (key: string) => string;
  portraitOf: (key: string) => string | undefined;
  starsOf: (key: string) => number;
}>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();

const phase = ref<'ink' | 'cards'>('ink');
const shown = ref(0);
const okBtn = ref<HTMLButtonElement | null>(null);
const best = computed(() =>
  props.results.some((r) => r.rank === 'high')
    ? 'high'
    : props.results.some((r) => r.rank === 'mid')
      ? 'mid'
      : 'common',
);
const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let timers: ReturnType<typeof setTimeout>[] = [];
function later(fn: () => void, ms: number): void {
  timers.push(setTimeout(fn, reduced ? 0 : ms));
}

/** Les cartes se retournent une à une ; les hauts rangs prennent un peu plus de temps. */
function flipNext(): void {
  if (shown.value >= props.results.length) {
    void nextTick(() => okBtn.value?.focus());
    return;
  }
  const r = props.results[shown.value]!;
  shown.value++;
  later(flipNext, props.results.length === 1 ? 0 : r.rank === 'high' ? 520 : 170);
}

watch(phase, (p) => p === 'cards' && later(flipNext, 260));
watch(shown, (n) => n === props.results.length && void nextTick(() => okBtn.value?.focus()));
onMounted(() => later(() => (phase.value = 'cards'), best.value === 'high' ? 1700 : 1200));
onBeforeUnmount(() => timers.forEach(clearTimeout));

function finish(): void {
  timers.forEach(clearTimeout);
  timers = [];
  emit('done');
}
</script>

<style scoped>
.sr {
  --glow: #9fb4d8;
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 50% 45%, #1d2230 0%, #07080c 75%);
  color: #fff;
  font-family: var(--ink-font-body);
  animation: sr-in 0.3s ease-out;
}
.sr[data-best='mid'] {
  --glow: #b58cff;
}
.sr[data-best='high'] {
  --glow: #ffcf5a;
}

/* ── Sceau ── */
.sr__ink {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 0;
  background: none;
  cursor: pointer;
}
.sr__ring {
  position: absolute;
  width: 46vmin;
  height: 46vmin;
  border-radius: 50%;
  border: 3px solid var(--glow);
  box-shadow:
    0 0 40px var(--glow),
    inset 0 0 40px var(--glow);
  animation: sr-ring 1.2s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.sr__seal {
  position: relative;
  font-family: 'Ma Shan Zheng', var(--ink-font-title), serif;
  font-size: 22vmin;
  color: var(--glow);
  text-shadow: 0 0 30px var(--glow);
  animation: sr-seal 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.sr__rays {
  position: absolute;
  width: 120vmax;
  height: 120vmax;
  background: repeating-conic-gradient(
    from 0deg,
    transparent 0deg 8deg,
    color-mix(in srgb, var(--glow) 22%, transparent) 9deg 11deg
  );
  mask: radial-gradient(circle, #000 0%, transparent 60%);
  opacity: 0;
  animation: sr-rays 1.7s ease-out both;
}
.sr[data-best='common'] .sr__rays {
  display: none;
}

/* ── Cartes ── */
.sr__stage {
  width: min(1040px, 94vw);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}
.sr__cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
}
.single .sr__cards {
  grid-template-columns: minmax(0, 240px);
  justify-content: center;
}
@media (max-width: 640px) {
  .sr__cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .sr__cards li:nth-child(10) {
    grid-column: 2;
  }
}
.card {
  aspect-ratio: 3 / 4.2;
  perspective: 900px;
  opacity: 0;
  transform: translateY(18px) scale(0.92);
  animation: card-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: calc(var(--i) * 45ms);
}
.card__inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.55s cubic-bezier(0.34, 1.2, 0.64, 1);
}
.card.flipped .card__inner {
  transform: rotateY(180deg);
}
.card__back,
.card__front {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  backface-visibility: hidden;
  overflow: hidden;
}
.card__back {
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 50% 40%, #3a3f52, #171a24), #171a24;
  border: 2px solid #ffffff22;
  font-family: 'Ma Shan Zheng', serif;
  font-size: 2.6rem;
  color: #ffffff33;
}
.card__front {
  transform: rotateY(180deg);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 8px;
  background: linear-gradient(180deg, #2a3042, #11131b);
  border: 2px solid #8a93a8;
}
.card--mid .card__front {
  background: linear-gradient(180deg, #4a3570, #16111f);
  border-color: #b58cff;
}
.card--high .card__front {
  background: linear-gradient(180deg, #6b4a12, #1c1307);
  border-color: transparent;
  background-clip: padding-box;
  box-shadow:
    0 0 0 2px #ffcf5a,
    0 0 28px #ffcf5a88;
}
.card--high.flipped .card__front::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 30%, #fff8 48%, transparent 66%);
  transform: translateX(-120%);
  animation: shine 1.1s 0.35s ease-out forwards;
}
.card__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 78%;
  object-fit: cover;
  object-position: top;
  mask: linear-gradient(#000 70%, transparent);
}
.card__img--none {
  display: grid;
  place-items: center;
  font-size: 2.4rem;
  font-weight: 800;
  color: #ffffff44;
}
.card__stars {
  position: relative;
  color: #ffcf5a;
  font-size: 0.8rem;
  letter-spacing: -1px;
  text-shadow: 0 1px 2px #000;
}
.card__name {
  position: relative;
  font-weight: 800;
  font-size: 0.85rem;
  line-height: 1.15;
  text-shadow: 0 1px 3px #000;
}
.card__tag {
  position: relative;
  align-self: flex-start;
  margin-top: 4px;
  padding: 0 6px;
  border-radius: 4px;
  background: #ffffff1f;
  font-size: 0.68rem;
  font-weight: 700;
}
.card__tag--new {
  background: #e2456b;
}
.card__shards {
  position: relative;
  margin-top: 2px;
  font-size: 0.68rem;
  color: #9fe3c9;
}
.card__ribbon {
  position: absolute;
  top: 8px;
  left: -2px;
  padding: 2px 8px;
  border-radius: 0 6px 6px 0;
  background: #ffcf5a;
  color: #3a2600;
  font-size: 0.62rem;
  font-weight: 800;
}
.card__ribbon--lost {
  background: #8a93a8;
  color: #11131b;
}
.sr__actions {
  min-height: 48px;
}
.sr__btn {
  min-width: 180px;
  min-height: 48px;
  padding: 0 24px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe08a, #e2a52a);
  color: #3a2600;
  font: inherit;
  font-weight: 800;
  font-size: 1rem;
  cursor: pointer;
  box-shadow: 0 6px 22px #e2a52a66;
  animation: card-in 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.sr__btn--ghost {
  background: #ffffff1a;
  color: #fff;
  box-shadow: none;
}
.sr__btn:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

@keyframes sr-in {
  from {
    opacity: 0;
  }
}
@keyframes sr-ring {
  from {
    transform: scale(0.2);
    opacity: 0;
  }
  60% {
    opacity: 1;
  }
}
@keyframes sr-seal {
  from {
    transform: scale(2.2) rotate(-12deg);
    opacity: 0;
    filter: blur(6px);
  }
}
@keyframes sr-rays {
  40% {
    opacity: 1;
  }
  to {
    opacity: 0.6;
    transform: rotate(40deg);
  }
}
@keyframes card-in {
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes shine {
  to {
    transform: translateX(120%);
  }
}
.sr-fade-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}
.sr-fade-leave-to {
  opacity: 0;
  transform: scale(1.15);
}
@media (prefers-reduced-motion: reduce) {
  .sr,
  .sr__ring,
  .sr__seal,
  .sr__rays,
  .card,
  .card--high.flipped .card__front::after,
  .sr__btn {
    animation: none;
  }
  .card {
    opacity: 1;
    transform: none;
  }
  .card__inner {
    transition: none;
  }
}
</style>
