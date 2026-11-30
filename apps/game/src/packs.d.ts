declare module 'virtual:inkbound/pack/*' {
  import type { ContentPack } from '@inkbound/content-schema';
  const data: {
    pack: ContentPack;
    i18n: Record<string, Record<string, string>>;
    /** URL du portrait de chaque personnage qui en a un (clé du personnage → URL). */
    portraits: Record<string, string>;
  };
  export default data;
}
