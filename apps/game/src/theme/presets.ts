import {
  themeStyle,
  type PackTheme,
  type ThemeColorToken,
  type ThemePreset,
  type ThemeStyle,
} from '@inkbound/content-schema';
import { shallowRef } from 'vue';

/** Base d'un style : fonds, texte, polices, forme. */
export interface StyleBase {
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  border: string;
  fontTitle: string;
  /** Texte narratif des événements (longue lecture). */
  fontStory: string;
  fontBody: string;
  fontMono: string;
  radius: number;
  dark: boolean;
}

/** Couleurs d'une palette pour un fond sombre ou clair. */
export interface PaletteShade {
  accent: string;
  accentBright: string;
  seal: string;
  success: string;
  glow: string;
  /** Une couleur par stat, dans l'ordre du pack (le cycle recommence au-delà). */
  stats: readonly string[];
}

const INTER = "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SLAB = "'Zilla Slab', 'Roboto Slab', Georgia, serif";
const MONO = "'IBM Plex Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace";
const ROUNDED = "'M PLUS Rounded 1c', 'Nunito', " + INTER;
const BRUSH = "'Ma Shan Zheng', 'Noto Serif SC', 'Cormorant Garamond', serif";
const CINZEL = "Cinzel, 'Cormorant Garamond', Georgia, serif";
const GARAMOND = "'Cormorant Garamond', 'Noto Serif SC', Georgia, serif";

export const STYLE_BASES: Record<ThemeStyle, StyleBase> = {
  chronique: {
    bg: '#11131B',
    surface: '#191C27',
    surface2: '#1F2330',
    text: '#E9E4D8',
    muted: '#9A9EB2',
    border: '#2A2F3F',
    fontTitle: SLAB,
    fontStory: INTER,
    fontBody: INTER,
    fontMono: MONO,
    radius: 10,
    dark: true,
  },
  academie: {
    bg: '#FFF6E6',
    surface: '#FFFFFF',
    surface2: '#FFF9F0',
    text: '#3A2F3A',
    muted: '#7A6A60',
    border: '#EADCC8',
    fontTitle: ROUNDED,
    fontStory: ROUNDED,
    fontBody: ROUNDED,
    fontMono: ROUNDED,
    radius: 16,
    dark: false,
  },
  rouleau: {
    bg: '#F4ECDB',
    surface: '#FFFAF0',
    surface2: '#F6EAD2',
    text: '#1D1B22',
    muted: '#5E5A66',
    border: '#D9C7A3',
    fontTitle: CINZEL,
    fontStory: GARAMOND,
    fontBody: INTER,
    fontMono: CINZEL,
    radius: 8,
    dark: false,
  },
};

/** Police calligraphique (rouleau : âge en sinogrammes, sceaux). */
export const BRUSH_FONT = BRUSH;

/** Palettes : une teinte pour fond sombre (`dark`) et une pour fond clair (`light`). */
export const PALETTES: Record<ThemePreset, { dark: PaletteShade; light: PaletteShade }> = {
  xianxia: {
    dark: {
      accent: '#4FC3A1',
      accentBright: '#8AF0CF',
      seal: '#E2564A',
      success: '#4FC3A1',
      glow: '#4FC3A155',
      stats: ['#E8705F', '#6AA8FF', '#4FC3A1', '#F0C45A', '#D97BB8', '#B49CFF'],
    },
    light: {
      accent: '#1F7A60',
      accentBright: '#2F9E7E',
      seal: '#C8392B',
      success: '#1F7A60',
      glow: '#2F9E7E44',
      stats: ['#C8392B', '#33508F', '#2F9E7E', '#B07D1E', '#9B3D6B', '#5B4B9A'],
    },
  },
  fantasy: {
    dark: {
      accent: '#7BD36A',
      accentBright: '#B4F2A3',
      seal: '#E8705F',
      success: '#7BD36A',
      glow: '#7BD36A44',
      stats: ['#FF8A65', '#6AA8FF', '#4FD1B5', '#F0C45A', '#E879A8', '#B49CFF'],
    },
    light: {
      accent: '#2F8A2A',
      accentBright: '#4FB83A',
      seal: '#D9483B',
      success: '#2F8A2A',
      glow: '#7ED95766',
      stats: ['#E0603F', '#3A7DE0', '#1F9E7A', '#C98A12', '#D34F8C', '#7A5AD6'],
    },
  },
  scifi: {
    dark: {
      accent: '#3DD6F5',
      accentBright: '#8AF0FF',
      seal: '#FF3D7F',
      success: '#3DF5A8',
      glow: '#3DD6F566',
      stats: ['#FF5C8A', '#3DD6F5', '#3DF5A8', '#FFD84D', '#B98CFF', '#FF9F43'],
    },
    light: {
      accent: '#0A7EA4',
      accentBright: '#1AA6CF',
      seal: '#D61F69',
      success: '#0E8F63',
      glow: '#3DD6F555',
      stats: ['#D61F69', '#0A7EA4', '#0E8F63', '#B07D00', '#7A4FD6', '#C2570C'],
    },
  },
  romance: {
    dark: {
      accent: '#F58FB0',
      accentBright: '#FFC2D6',
      seal: '#FF6B8A',
      success: '#7FD8B6',
      glow: '#F58FB055',
      stats: ['#FF8FA3', '#8EB8FF', '#7FD8B6', '#FFD27A', '#D7A6FF', '#FFB085'],
    },
    light: {
      accent: '#C2185B',
      accentBright: '#E0608A',
      seal: '#D81B60',
      success: '#2E8B6E',
      glow: '#F58FB055',
      stats: ['#E0447A', '#4F7FE0', '#2BA884', '#B07812', '#A35BD6', '#E07040'],
    },
  },
  modern: {
    dark: {
      accent: '#F2A93B',
      accentBright: '#FFC56B',
      seal: '#E5484D',
      success: '#46C17A',
      glow: '#F2A93B44',
      stats: ['#E5484D', '#5B9DFF', '#46C17A', '#F2A93B', '#C77DFF', '#2EC4C4'],
    },
    light: {
      accent: '#B0620A',
      accentBright: '#D9821F',
      seal: '#C62F35',
      success: '#23864F',
      glow: '#F2A93B44',
      stats: ['#C62F35', '#2F6FD6', '#23864F', '#B0620A', '#8A4FD6', '#0F8A8A'],
    },
  },
  gothic: {
    dark: {
      accent: '#D8C49A',
      accentBright: '#F0E0B8',
      seal: '#C2364A',
      success: '#7FB8A0',
      glow: '#8E1B2B88',
      stats: ['#C2364A', '#8EA4D8', '#7FB8A0', '#D8C49A', '#B07CC6', '#C98A5A'],
    },
    light: {
      accent: '#7A1424',
      accentBright: '#9E2A3A',
      seal: '#8E1B2B',
      success: '#3E6E5C',
      glow: '#8E1B2B44',
      stats: ['#8E1B2B', '#3C4F8A', '#3E6E5C', '#8A6A1E', '#6B3A82', '#8A4A22'],
    },
  },
};

export interface ResolvedTheme {
  style: ThemeStyle;
  preset: ThemePreset;
  base: StyleBase;
  colors: Record<ThemeColorToken, string>;
  surface2: string;
  glow: string;
  stats: readonly string[];
  radius: number;
  dark: boolean;
}

/** Fusionne style + palette (teinte claire ou sombre) + surcharges du pack. */
export function resolveTheme(theme: PackTheme): ResolvedTheme {
  const style = themeStyle(theme);
  const base = STYLE_BASES[style];
  const shade = PALETTES[theme.preset][base.dark ? 'dark' : 'light'];
  return {
    style,
    preset: theme.preset,
    base,
    colors: {
      bg: base.bg,
      surface: base.surface,
      text: base.text,
      muted: base.muted,
      border: base.border,
      accent: shade.accent,
      accentBright: shade.accentBright,
      seal: shade.seal,
      success: shade.success,
      ...theme.colors,
    },
    surface2: base.surface2,
    glow: shade.glow,
    stats: shade.stats,
    radius: theme.radius ?? base.radius,
    dark: base.dark,
  };
}

/** `#rrggbb` → `r, g, b` (pour les variables `-rgb` d'Ionic). */
export function hexToRgb(hex: string): string {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = Number.parseInt(h.slice(0, 6), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/** Variables CSS à poser sur la racine du document. Fonction pure (testable). */
export function themeToCssVars(theme: PackTheme): Record<string, string> {
  const t = resolveTheme(theme);
  const c = t.colors;
  const vars: Record<string, string> = {
    '--ink-paper': c.bg,
    '--ink-paper-2': c.surface,
    '--ink-surface-2': t.surface2,
    '--ink-ink': c.text,
    '--ink-muted': c.muted,
    '--ink-gold': c.accent,
    '--ink-gold-bright': c.accentBright,
    '--ink-seal': c.seal,
    '--ink-jade': c.success,
    '--ink-border': c.border,
    '--ink-glow': t.glow,
    '--ink-radius': `${t.radius}px`,
    '--ink-font-title': t.base.fontTitle,
    '--ink-font-story': t.base.fontStory,
    '--ink-font-body': t.base.fontBody,
    '--ink-font-mono': t.base.fontMono,
    '--ink-font-brush': BRUSH,
    '--ion-background-color': c.bg,
    '--ion-background-color-rgb': hexToRgb(c.bg),
    '--ion-text-color': c.text,
    '--ion-text-color-rgb': hexToRgb(c.text),
    '--ion-color-primary': c.accent,
    '--ion-color-primary-rgb': hexToRgb(c.accent),
    '--ion-color-primary-contrast': t.dark ? c.bg : '#FFFFFF',
    '--ion-color-primary-shade': c.accent,
    '--ion-color-primary-tint': c.accentBright,
    '--ion-font-family': t.base.fontBody,
  };
  t.stats.forEach((s, i) => (vars[`--ink-stat-${i + 1}`] = s));
  return vars;
}

/** Thème actuellement appliqué (les vues choisissent leur mise en page avec). */
export const currentTheme = shallowRef<ResolvedTheme>(resolveTheme({ preset: 'xianxia' }));

/** Applique le thème au document (`data-style`, `data-theme` + variables CSS). */
export function applyTheme(theme: PackTheme, root: HTMLElement = document.documentElement): void {
  const t = resolveTheme(theme);
  for (const [k, v] of Object.entries(themeToCssVars(theme))) root.style.setProperty(k, v);
  root.dataset.style = t.style;
  root.dataset.theme = t.preset;
  root.classList.toggle('ion-palette-dark', t.dark);
  root.style.colorScheme = t.dark ? 'dark' : 'light';
  currentTheme.value = t;
}
