import { describe, expect, it } from 'vitest';
import { uiMessages } from './ui';

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('textes de l’interface', () => {
  it('FR et EN ont exactement les mêmes clés', () => {
    expect(keys(uiMessages.en).sort()).toEqual(keys(uiMessages.fr).sort());
  });
});
