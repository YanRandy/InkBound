<template>
  <Transition name="ink-card" appear mode="out-in">
    <article :key="eventKey" class="ink-card" :aria-label="title ?? undefined">
      <header v-if="title" class="ink-card__title">{{ title }}</header>
      <p class="ink-card__text">{{ text }}</p>
      <div class="ink-card__choices" role="group">
        <slot />
      </div>
    </article>
  </Transition>
</template>

<script setup lang="ts">
defineProps<{
  /** Clé unique de l'événement : change → nouvelle animation d'entrée. */
  eventKey: string;
  /** Texte déjà traduit. */
  text: string;
  /** Petit titre au-dessus (ex. « Tour 12 »). */
  title?: string | null;
}>();
</script>

<style scoped>
.ink-card {
  position: relative;
  background:
    radial-gradient(
      120% 80% at 50% 0%,
      color-mix(in srgb, var(--ink-gold, #b8892b) 10%, transparent),
      transparent 60%
    ),
    linear-gradient(
      180deg,
      var(--ink-paper-2, #ebe3d2),
      var(--ink-surface-2, var(--ink-paper-2, #ebe3d2))
    );
  border: 1px solid var(--ink-border, color-mix(in srgb, var(--ink-ink, #1b1a17) 15%, transparent));
  border-radius: var(--ink-radius, 14px);
  padding: 1.4rem 1.25rem 1.1rem;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--ink-gold, #b8892b) 8%, transparent) inset,
    0 18px 40px -18px rgb(0 0 0 / 0.55),
    0 0 32px -12px var(--ink-glow, transparent);
}
/* Liseré lumineux en haut de la carte. */
.ink-card::before {
  content: '';
  position: absolute;
  inset: 0 18% auto;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--ink-gold-bright, var(--ink-gold, #b8892b)),
    transparent
  );
}
.ink-card__title {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  color: var(--ink-gold, #b8892b);
  margin-bottom: 0.6rem;
}
.ink-card__text {
  font-family: var(--ink-font-story, var(--ink-font-title, Georgia, serif));
  font-size: 1.22rem;
  line-height: 1.55;
  margin: 0 0 1.1rem;
}
.ink-card__choices {
  display: grid;
  gap: 0.55rem;
}
.ink-card-enter-active {
  transition:
    opacity 0.32s ease-out,
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}
.ink-card-leave-active {
  transition:
    opacity 0.16s ease-in,
    transform 0.16s ease-in;
}
.ink-card-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.985);
}
.ink-card-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
/* Les choix arrivent l'un après l'autre, sans flou (le flou coûte cher sur mobile). */
.ink-card-enter-active .ink-card__choices > * {
  animation: ink-choice-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ink-card-enter-active .ink-card__choices > :nth-child(2) {
  animation-delay: 0.05s;
}
.ink-card-enter-active .ink-card__choices > :nth-child(3) {
  animation-delay: 0.1s;
}
.ink-card-enter-active .ink-card__choices > :nth-child(4) {
  animation-delay: 0.15s;
}
.ink-card-enter-active .ink-card__choices > :nth-child(n + 5) {
  animation-delay: 0.2s;
}
@keyframes ink-choice-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ink-card-enter-active,
  .ink-card-leave-active {
    transition: none;
  }
  .ink-card-enter-active .ink-card__choices > * {
    animation: none;
  }
}
</style>
