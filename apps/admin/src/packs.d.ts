declare module 'virtual:inkbound/pack/*' {
  import type { ContentPack } from '@inkbound/content-schema';
  const data: {
    pack: ContentPack;
    i18n: Record<string, Record<string, string>>;
    /** URL du portrait de chaque personnage qui en a un (clé du personnage → URL). */
    portraits: Record<string, string>;
    /** Portraits d'évolution (`<clé>@lv2.webp`, `<clé>@20.webp`) : clé du personnage → étapes. */
    portraitStages: Record<string, { stage: string; url: string }[]>;
  };
  export default data;
}
