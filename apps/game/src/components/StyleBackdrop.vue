<template>
  <!-- Décor de fond du style (purement décoratif). -->
  <div class="backdrop" :class="`backdrop--${style}`" aria-hidden="true">
    <template v-if="style === 'academie'">
      <svg class="backdrop__defs" width="0" height="0" focusable="false">
        <defs>
          <linearGradient :id="`${u}-sky`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#7CC8FF" />
            <stop offset=".35" stop-color="#A9DCFF" />
            <stop offset=".62" stop-color="#FFF1D0" />
            <stop offset="1" stop-color="#FFE2B8" />
          </linearGradient>
          <radialGradient :id="`${u}-sun`" cx="78%" cy="12%" r="40%">
            <stop offset="0" stop-color="#FFFBE0" stop-opacity=".95" />
            <stop offset="1" stop-color="#FFFBE0" stop-opacity="0" />
          </radialGradient>
          <linearGradient :id="`${u}-m1`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#9FD8C9" />
            <stop offset="1" stop-color="#CFEEDD" />
          </linearGradient>
          <linearGradient :id="`${u}-m2`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#6CC48A" />
            <stop offset="1" stop-color="#A5E08F" />
          </linearGradient>
        </defs>
      </svg>
      <svg
        class="backdrop__svg backdrop__svg--narrow"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMin slice"
      >
        <rect width="390" height="844" :fill="`url(#${u}-sky)`" />
        <rect width="390" height="844" :fill="`url(#${u}-sun)`" />
        <g fill="#fff" opacity=".9">
          <ellipse cx="70" cy="150" rx="60" ry="18" />
          <ellipse cx="105" cy="140" rx="34" ry="20" />
          <ellipse cx="320" cy="215" rx="70" ry="16" />
          <ellipse cx="290" cy="205" rx="30" ry="17" />
        </g>
        <path
          d="M0 330 L60 250 L110 300 L170 215 L235 290 L300 230 L390 300 L390 470 L0 470Z"
          :fill="`url(#${u}-m1)`"
        />
        <g transform="translate(250 196)">
          <rect x="-2" y="20" width="4" height="22" fill="#C94A3A" />
          <rect x="22" y="20" width="4" height="22" fill="#C94A3A" />
          <path d="M-14 22 Q12 6 38 22 L30 16 Q12 2 -6 16Z" fill="#2F8F7F" />
          <path d="M-6 12 Q12 -2 30 12 L24 8 Q12 -4 0 8Z" fill="#3AA892" />
          <rect x="0" y="22" width="24" height="18" fill="#FFF4DC" />
        </g>
        <path d="M0 410 Q90 360 190 400 T390 380 L390 560 L0 560Z" :fill="`url(#${u}-m2)`" />
        <rect y="540" width="390" height="304" fill="#FFF6E6" />
        <g fill="#FF9FC0">
          <circle class="petal" cx="40" cy="380" r="3" />
          <circle class="petal" cx="350" cy="330" r="2.5" />
          <circle class="petal" cx="300" cy="420" r="3" />
          <circle class="petal" cx="90" cy="300" r="2" />
          <circle class="petal" cx="200" cy="250" r="2.5" />
        </g>
      </svg>
      <svg
        class="backdrop__svg backdrop__svg--wide"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="1600" height="900" :fill="`url(#${u}-sky)`" />
        <rect width="1600" height="900" :fill="`url(#${u}-sun)`" />
        <g fill="#fff" opacity=".9">
          <ellipse cx="200" cy="170" rx="120" ry="30" />
          <ellipse cx="260" cy="150" rx="64" ry="36" />
          <ellipse cx="1200" cy="230" rx="140" ry="28" />
          <ellipse cx="1140" cy="214" rx="60" ry="32" />
          <ellipse cx="720" cy="110" rx="90" ry="20" />
        </g>
        <path
          d="M0 520 L150 400 L300 470 L470 350 L650 450 L820 360 L1000 440 L1180 330 L1350 430 L1600 380 L1600 720 L0 720Z"
          :fill="`url(#${u}-m1)`"
        />
        <g transform="translate(1160 270) scale(2.2)">
          <rect x="-2" y="20" width="4" height="22" fill="#C94A3A" />
          <rect x="22" y="20" width="4" height="22" fill="#C94A3A" />
          <path d="M-14 22 Q12 6 38 22 L30 16 Q12 2 -6 16Z" fill="#2F8F7F" />
          <path d="M-6 12 Q12 -2 30 12 L24 8 Q12 -4 0 8Z" fill="#3AA892" />
          <rect x="0" y="22" width="24" height="18" fill="#FFF4DC" />
        </g>
        <path
          d="M0 640 Q300 560 600 620 T1200 600 T1600 590 L1600 780 L0 780Z"
          :fill="`url(#${u}-m2)`"
        />
        <rect y="760" width="1600" height="140" fill="#FFF6E6" />
        <g fill="#FF9FC0">
          <circle class="petal" cx="140" cy="520" r="4" />
          <circle class="petal" cx="520" cy="300" r="3" />
          <circle class="petal" cx="900" cy="480" r="4" />
          <circle class="petal" cx="1320" cy="560" r="3" />
          <circle class="petal" cx="1480" cy="300" r="3.5" />
          <circle class="petal" cx="760" cy="640" r="3" />
        </g>
      </svg>
    </template>

    <template v-else-if="style === 'rouleau'">
      <svg class="backdrop__defs" width="0" height="0" focusable="false">
        <defs>
          <filter :id="`${u}-paper`">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" />
            <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .08 0" />
          </filter>
          <filter :id="`${u}-soft`"><feGaussianBlur stdDeviation="2.2" /></filter>
          <linearGradient :id="`${u}-i1`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8A8F9E" stop-opacity=".55" />
            <stop offset="1" stop-color="#8A8F9E" stop-opacity="0" />
          </linearGradient>
          <linearGradient :id="`${u}-i2`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#4A5063" stop-opacity=".8" />
            <stop offset=".8" stop-color="#4A5063" stop-opacity="0" />
          </linearGradient>
          <linearGradient :id="`${u}-i3`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#1D1B22" stop-opacity=".92" />
            <stop offset=".75" stop-color="#1D1B22" stop-opacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <svg
        class="backdrop__svg backdrop__svg--narrow"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMin slice"
      >
        <rect width="390" height="844" fill="#F4ECDB" />
        <rect width="390" height="844" :filter="`url(#${u}-paper)`" />
        <circle cx="300" cy="120" r="34" fill="var(--ink-seal)" opacity=".85" />
        <path
          d="M0 210 C40 150 70 170 95 120 C120 160 150 150 175 175 C210 130 240 140 262 95 C290 150 330 160 390 140 L390 330 L0 330Z"
          :fill="`url(#${u}-i1)`"
          :filter="`url(#${u}-soft)`"
        />
        <path
          d="M-10 260 C30 230 50 180 80 150 C100 190 120 200 140 230 C170 200 190 170 215 160 C235 200 260 215 290 240 C320 220 350 205 400 210 L400 380 L-10 380Z"
          :fill="`url(#${u}-i2)`"
          :filter="`url(#${u}-soft)`"
        />
        <path
          d="M190 330 C215 250 240 210 268 175 C285 205 300 235 330 250 C350 240 370 245 400 270 L400 420 L190 420Z"
          :fill="`url(#${u}-i3)`"
        />
        <g fill="none" stroke="#1D1B22" stroke-width="2.2" stroke-linecap="round" class="cranes">
          <path d="M90 92 q10 -8 20 0 q10 -8 20 0" />
          <path d="M130 116 q7 -6 14 0 q7 -6 14 0" />
          <path d="M60 128 q6 -5 12 0 q6 -5 12 0" />
        </g>
        <g opacity=".85">
          <rect x="320" y="285" width="3" height="120" fill="#1D1B22" />
          <rect x="332" y="265" width="3" height="140" fill="#2B2A33" />
          <path
            d="M323 300 l18 -8 M323 330 l-16 -6 M335 290 l16 -10 M335 320 l-14 -4"
            stroke="#1D1B22"
            stroke-width="3"
            stroke-linecap="round"
          />
        </g>
        <rect
          y="300"
          width="390"
          height="80"
          fill="#F4ECDB"
          opacity=".6"
          :filter="`url(#${u}-soft)`"
        />
      </svg>
      <svg
        class="backdrop__svg backdrop__svg--wide"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="1600" height="900" fill="#F4ECDB" />
        <rect width="1600" height="900" :filter="`url(#${u}-paper)`" />
        <circle cx="1250" cy="170" r="60" fill="var(--ink-seal)" opacity=".85" />
        <path
          d="M0 360 C120 260 220 300 300 210 C380 290 470 270 560 320 C660 230 760 250 840 170 C930 280 1050 300 1150 260 C1260 200 1380 240 1600 220 L1600 560 L0 560Z"
          :fill="`url(#${u}-i1)`"
          :filter="`url(#${u}-soft)`"
        />
        <path
          d="M-20 450 C100 400 170 320 260 280 C330 350 400 370 470 410 C560 360 640 310 720 300 C800 370 880 400 980 430 C1080 380 1180 350 1300 360 C1400 330 1500 340 1620 360 L1620 650 L-20 650Z"
          :fill="`url(#${u}-i2)`"
          :filter="`url(#${u}-soft)`"
        />
        <path
          d="M1000 600 C1080 470 1160 380 1240 300 C1290 360 1340 410 1420 440 C1480 430 1540 440 1620 470 L1620 760 L1000 760Z"
          :fill="`url(#${u}-i3)`"
        />
        <path
          d="M-20 640 C60 560 120 500 180 460 C230 510 280 540 360 580 L360 760 L-20 760Z"
          :fill="`url(#${u}-i3)`"
        />
        <g fill="none" stroke="#1D1B22" stroke-width="3" stroke-linecap="round" class="cranes">
          <path d="M300 150 q14 -11 28 0 q14 -11 28 0" />
          <path d="M370 186 q10 -8 20 0 q10 -8 20 0" />
          <path d="M250 200 q8 -7 16 0 q8 -7 16 0" />
        </g>
        <g opacity=".85">
          <rect x="1450" y="420" width="5" height="300" fill="#1D1B22" />
          <rect x="1472" y="380" width="5" height="340" fill="#2B2A33" />
          <path
            d="M1455 450 l30 -12 M1455 520 l-26 -10 M1477 420 l26 -16 M1477 500 l-24 -6"
            stroke="#1D1B22"
            stroke-width="4"
            stroke-linecap="round"
          />
        </g>
        <rect
          y="520"
          width="1600"
          height="130"
          fill="#F4ECDB"
          opacity=".6"
          :filter="`url(#${u}-soft)`"
        />
      </svg>
    </template>

    <svg v-else class="backdrop__svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice">
      <defs>
        <radialGradient :id="`${u}-night`" cx="50%" cy="0%" r="70%">
          <stop offset="0" stop-color="var(--ink-gold)" stop-opacity=".16" />
          <stop offset="1" stop-color="var(--ink-gold)" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="390" height="844" fill="var(--ink-paper)" />
      <rect width="390" height="844" :fill="`url(#${u}-night)`" />
      <g fill="#E9E4D8" opacity=".35">
        <rect x="40" y="60" width="2" height="2" />
        <rect x="120" y="30" width="2" height="2" />
        <rect x="210" y="80" width="2" height="2" />
        <rect x="300" y="40" width="2" height="2" />
        <rect x="350" y="110" width="2" height="2" />
        <rect x="80" y="150" width="2" height="2" />
        <rect x="260" y="170" width="2" height="2" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import type { ThemeStyle } from '@inkbound/content-schema';
import { useId } from 'vue';

/** Identifiants SVG uniques : Ionic garde plusieurs pages dans le DOM. */
const u = `bk${useId()}`.replace(/[^a-zA-Z0-9-]/g, '');

defineProps<{ style: ThemeStyle }>();
</script>

<style scoped>
.backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: var(--ink-paper);
}
.backdrop__defs {
  position: absolute;
  width: 0;
  height: 0;
}
.backdrop__svg {
  width: 100%;
  height: 100%;
  display: block;
}
/* Deux dessins par style : étroit (téléphone) et large (≥ 960 px). */
.backdrop__svg--wide {
  display: none;
}
@media (min-width: 960px) {
  .backdrop__svg--narrow {
    display: none;
  }
  .backdrop__svg--wide {
    display: block;
  }
}
.petal {
  animation: drift 9s ease-in-out infinite alternate;
}
.petal:nth-child(2n) {
  animation-duration: 12s;
}
.cranes {
  animation: glide 14s ease-in-out infinite alternate;
}
@keyframes drift {
  to {
    transform: translate(18px, 26px);
  }
}
@keyframes glide {
  to {
    transform: translate(22px, -6px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .petal,
  .cranes {
    animation: none;
  }
}
</style>
