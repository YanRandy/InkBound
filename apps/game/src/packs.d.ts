declare module 'virtual:inkbound/pack/*' {
  import type { ContentPack } from '@inkbound/content-schema';
  const data: {
    pack: ContentPack;
    i18n: Record<string, Record<string, string>>;
  };
  export default data;
}
