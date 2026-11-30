<template>
  <!-- Personnage par défaut du style Académie (en attendant l'art du pack). -->
  <svg class="chibi" viewBox="0 0 250 340" role="img" :aria-label="label">
    <defs>
      <linearGradient :id="`${u}-robe`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5FD3B3" />
        <stop offset="1" stop-color="#2FA585" />
      </linearGradient>
      <radialGradient :id="`${u}-glow`" cx="50%" cy="55%" r="50%">
        <stop offset="0" stop-color="#fff" stop-opacity=".9" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="125" cy="190" rx="125" ry="150" :fill="`url(#${u}-glow)`" />
    <g class="chibi__body">
      <path d="M45 340 Q50 235 125 225 Q200 235 205 340Z" :fill="`url(#${u}-robe)`" />
      <path d="M95 232 L125 300 L155 232" fill="none" stroke="#F0C45A" stroke-width="7" />
      <path d="M100 232 L125 288 L150 232Z" fill="#FFF4DC" />
      <rect x="70" y="300" width="110" height="14" rx="4" fill="#E2453A" />
      <rect x="113" y="212" width="24" height="22" rx="8" fill="#F6D2B4" />
      <circle cx="68" cy="70" r="26" fill="#2B1D33" />
      <circle cx="182" cy="70" r="26" fill="#2B1D33" />
      <g fill="#E2453A">
        <path d="M56 84 l-16 -8 2 16Z M56 84 l-8 14 14 -2Z" />
        <path d="M194 84 l16 -8 -2 16Z M194 84 l8 14 -14 -2Z" />
        <circle cx="56" cy="84" r="4" />
        <circle cx="194" cy="84" r="4" />
      </g>
      <ellipse cx="125" cy="140" rx="70" ry="76" fill="#2B1D33" />
      <ellipse cx="125" cy="150" rx="58" ry="62" fill="#FFE2CC" />
      <path
        d="M62 128 Q90 70 125 78 Q160 70 188 128 Q170 100 140 108 Q125 92 110 108 Q80 100 62 128Z"
        fill="#2B1D33"
      />
      <g class="chibi__eyes">
        <ellipse cx="100" cy="156" rx="12" ry="16" fill="#3B2A52" />
        <ellipse cx="150" cy="156" rx="12" ry="16" fill="#3B2A52" />
        <ellipse cx="100" cy="160" rx="9" ry="11" fill="#4FC3A1" />
        <ellipse cx="150" cy="160" rx="9" ry="11" fill="#4FC3A1" />
        <circle cx="96" cy="150" r="4.5" fill="#fff" />
        <circle cx="146" cy="150" r="4.5" fill="#fff" />
        <circle cx="104" cy="166" r="2" fill="#fff" />
        <circle cx="154" cy="166" r="2" fill="#fff" />
      </g>
      <ellipse cx="84" cy="182" rx="11" ry="6" fill="#FF9FB0" opacity=".6" />
      <ellipse cx="166" cy="182" rx="11" ry="6" fill="#FF9FB0" opacity=".6" />
      <path
        d="M116 190 Q125 198 134 190"
        fill="none"
        stroke="#A8505A"
        stroke-width="3"
        stroke-linecap="round"
      />
      <circle cx="125" cy="110" r="5" fill="#E2453A" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ label: string }>();
const u = `ch${useId()}`.replace(/[^a-zA-Z0-9-]/g, '');
</script>

<style scoped>
.chibi {
  display: block;
  width: 100%;
  height: auto;
}
/* Respiration légère, comme un personnage d'écran d'entraînement. */
.chibi__body {
  transform-origin: 50% 100%;
  animation: breathe 3.2s ease-in-out infinite;
}
.chibi__eyes {
  transform-origin: 50% 47%;
  animation: blink 5s infinite;
}
@keyframes breathe {
  50% {
    transform: scale(1.012, 0.992);
  }
}
@keyframes blink {
  0%,
  96%,
  100% {
    transform: scaleY(1);
  }
  98% {
    transform: scaleY(0.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .chibi__body,
  .chibi__eyes {
    animation: none;
  }
}
</style>
