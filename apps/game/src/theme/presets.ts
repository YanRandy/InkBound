import type { PackTheme, ThemeColorToken, ThemePreset } from '@inkbound/content-schema';

/** Palette complète d'un préréglage. Les couleurs sont surchargeables par un pack. */
export interface ThemeTokens {
  colors: Record<ThemeColorToken, string>;
  /** Fond secondaire (dégradé des cartes). Dérivé, non surchargeable. */
  surface2: string;
  /** Halo lumineux autour des éléments actifs. */
  glow: string;
  fontTitle: string;
  /** Police du texte narratif des cartes (longue lecture). */
  fontStory: string;
  fontBody: string;
  radius: number;
  /** Ionic doit savoir si le thème est sombre (contraste des composants natifs). */
  dark: boolean;
}

const SERIF = "'Cormorant Garamond', 'Noto Serif SC', 'Noto Serif', Georgia, serif";
const SANS = "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO_TITLE = "'Orbitron', 'Rajdhani', 'Segoe UI', system-ui, sans-serif";

export const THEME_PRESETS: Record<ThemePreset, ThemeTokens> = {
  xianxia: {
    colors: {
      bg: '#0E0C09',
      surface: '#1A1610',
      text: '#F1E9D8',
      muted: '#A89F8A',
      accent: '#E2BE6A',
      accentBright: '#F0D184',
      seal: '#B3261E',
      success: '#4FC3A1',
      border: '#E2BE6A40',
    },
    surface2: '#14110C',
    glow: '#E2BE6A55',
    fontTitle: SERIF,
    fontStory: SERIF,
    fontBody: SANS,
    radius: 16,
    dark: true,
  },
  fantasy: {
    colors: {
      bg: '#F3EBDC',
      surface: '#FBF6EC',
      text: '#2A2118',
      muted: '#7A6A55',
      accent: '#2F7D5B',
      accentBright: '#3FA375',
      seal: '#9C2F23',
      success: '#2F7D5B',
      border: '#7A5A3060',
    },
    surface2: '#EFE4CF',
    glow: '#C79B4A55',
    fontTitle: SERIF,
    fontStory: SERIF,
    fontBody: SANS,
    radius: 14,
    dark: false,
  },
  scifi: {
    colors: {
      bg: '#070B14',
      surface: '#0F1726',
      text: '#E3F1FF',
      muted: '#7E93AE',
      accent: '#3DD6F5',
      accentBright: '#8AF0FF',
      seal: '#FF3D7F',
      success: '#3DF5A8',
      border: '#3DD6F540',
    },
    surface2: '#0A111D',
    glow: '#3DD6F566',
    fontTitle: MONO_TITLE,
    fontStory: SANS,
    fontBody: SANS,
    radius: 6,
    dark: true,
  },
  romance: {
    colors: {
      bg: '#FFF5F7',
      surface: '#FFFFFF',
      text: '#3B2230',
      muted: '#9A7385',
      accent: '#E0608A',
      accentBright: '#F58FB0',
      seal: '#C2185B',
      success: '#4CAF8E',
      border: '#E0608A40',
    },
    surface2: '#FFEAF0',
    glow: '#F58FB055',
    fontTitle: SERIF,
    fontStory: SERIF,
    fontBody: SANS,
    radius: 22,
    dark: false,
  },
  modern: {
    colors: {
      bg: '#14171C',
      surface: '#1E232B',
      text: '#ECEFF3',
      muted: '#8E98A6',
      accent: '#F2A93B',
      accentBright: '#FFC56B',
      seal: '#E5484D',
      success: '#46C17A',
      border: '#FFFFFF1F',
    },
    surface2: '#181C22',
    glow: '#F2A93B44',
    fontTitle: SANS,
    fontStory: SANS,
    fontBody: SANS,
    radius: 12,
    dark: true,
  },
  gothic: {
    colors: {
      bg: '#0B0809',
      surface: '#171012',
      text: '#E9DFDA',
      muted: '#9A8A86',
      accent: '#B9A27A',
      accentBright: '#D8C49A',
      seal: '#8E1B2B',
      success: '#6E9C8A',
      border: '#8E1B2B55',
    },
    surface2: '#120C0E',
    glow: '#8E1B2B66',
    fontTitle: SERIF,
    fontStory: SERIF,
    fontBody: SANS,
    radius: 4,
    dark: true,
  },
};

/** Fusionne le préréglage et les surcharges d'un pack. */
export function resolveTheme(theme: PackTheme): ThemeTokens {
  const base = THEME_PRESETS[theme.preset];
  return {
    ...base,
    colors: { ...base.colors, ...theme.colors },
    radius: theme.radius ?? base.radius,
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
  return {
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
    '--ink-font-title': t.fontTitle,
    '--ink-font-story': t.fontStory,
    '--ink-font-body': t.fontBody,
    '--ion-background-color': c.bg,
    '--ion-background-color-rgb': hexToRgb(c.bg),
    '--ion-text-color': c.text,
    '--ion-text-color-rgb': hexToRgb(c.text),
    '--ion-color-primary': c.accent,
    '--ion-color-primary-rgb': hexToRgb(c.accent),
    '--ion-color-primary-contrast': t.dark ? c.bg : '#FFFFFF',
    '--ion-color-primary-shade': c.accent,
    '--ion-color-primary-tint': c.accentBright,
    '--ion-font-family': t.fontBody,
  };
}

/** Applique le thème au document (attribut `data-theme` + variables CSS). */
export function applyTheme(theme: PackTheme, root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(themeToCssVars(theme))) root.style.setProperty(k, v);
  root.dataset.theme = theme.preset;
  root.classList.toggle('ion-palette-dark', THEME_PRESETS[theme.preset].dark);
  root.style.colorScheme = THEME_PRESETS[theme.preset].dark ? 'dark' : 'light';
}
