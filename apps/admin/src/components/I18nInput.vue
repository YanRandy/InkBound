<template>
  <input
    class="input"
    :value="d.text(textKey, locale)"
    :placeholder="placeholder ?? locale.toUpperCase()"
    :disabled="!d.editable || !textKey"
    :aria-label="`${label ?? 'Texte'} (${locale.toUpperCase()})`"
    @change="d.setText(textKey, locale, ($event.target as HTMLInputElement).value)"
  />
</template>

<script setup lang="ts">
import { useDraft } from '../stores/draft';

/** Champ de texte traduit : lit et écrit content.texts pour une clé i18n et une langue. */
defineProps<{ textKey: string; locale: string; label?: string; placeholder?: string }>();
const d = useDraft();
</script>
