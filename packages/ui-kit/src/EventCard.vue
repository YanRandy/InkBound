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
  background: var(--ink-paper-2, #ebe3d2);
  border: 1px solid color-mix(in srgb, var(--ink-ink, #1b1a17) 15%, transparent);
  border-radius: var(--ink-radius, 14px);
  padding: 1.25rem 1.25rem 1rem;
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.08);
}
.ink-card__title {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-muted, #6b6457);
  margin-bottom: 0.5rem;
}
.ink-card__text {
  font-family: var(--ink-font-title, Georgia, serif);
  font-size: 1.15rem;
  line-height: 1.5;
  margin: 0 0 1rem;
}
.ink-card__choices {
  display: grid;
  gap: 0.5rem;
}
.ink-card-enter-active,
.ink-card-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.ink-card-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.ink-card-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .ink-card-enter-active,
  .ink-card-leave-active {
    transition: none;
  }
}
</style>
