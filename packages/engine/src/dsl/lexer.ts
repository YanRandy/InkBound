/**
 * Lexer du DSL de conditions. Exemple : `stat.soul >= 500 && flag.awakened`.
 */

export type TokenType = 'num' | 'str' | 'ident' | 'op' | 'punct' | 'kw' | 'eof';

export interface Token {
  readonly type: TokenType;
  readonly value: string;
  /** Position (index du caractère) dans la source, pour des erreurs lisibles. */
  readonly pos: number;
}

export class DslSyntaxError extends Error {
  constructor(
    message: string,
    readonly source: string,
    readonly pos: number,
  ) {
    super(`${message} (position ${pos})\n  ${source}\n  ${' '.repeat(pos)}^`);
    this.name = 'DslSyntaxError';
  }
}

export const KEYWORDS = new Set(['and', 'or', 'not', 'true', 'false', 'between', 'in']);

const OPERATORS = ['&&', '||', '==', '!=', '<=', '>=', '<', '>', '!', '+', '-', '*', '/', '%'];
const PUNCT = new Set(['(', ')', '[', ']', ',']);

export function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i] as string;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    // Nombre : 12, 3.5, .5
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const start = i;
      while (/[0-9_]/.test(src[i] ?? '')) i++;
      if (src[i] === '.' && /[0-9]/.test(src[i + 1] ?? '')) {
        i++;
        while (/[0-9_]/.test(src[i] ?? '')) i++;
      }
      tokens.push({ type: 'num', value: src.slice(start, i).replaceAll('_', ''), pos: start });
      continue;
    }
    // Chaîne : 'texte' ou "texte"
    if (c === "'" || c === '"') {
      const start = i;
      i++;
      let out = '';
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\' && i + 1 < src.length) {
          out += src[i + 1];
          i += 2;
        } else {
          out += src[i];
          i++;
        }
      }
      if (src[i] !== c) throw new DslSyntaxError('chaîne non terminée', src, start);
      i++;
      tokens.push({ type: 'str', value: out, pos: start });
      continue;
    }
    // Identifiant ou chemin : stat.soul, flag.awakened, has.liquor_worm
    if (/[A-Za-z_]/.test(c)) {
      const start = i;
      while (/[A-Za-z0-9_.]/.test(src[i] ?? '')) i++;
      const word = src.slice(start, i);
      if (word.endsWith('.') || word.includes('..')) {
        throw new DslSyntaxError(`chemin invalide « ${word} »`, src, start);
      }
      tokens.push({ type: KEYWORDS.has(word) ? 'kw' : 'ident', value: word, pos: start });
      continue;
    }
    const op = OPERATORS.find((o) => src.startsWith(o, i));
    if (op) {
      tokens.push({ type: 'op', value: op, pos: i });
      i += op.length;
      continue;
    }
    if (PUNCT.has(c)) {
      tokens.push({ type: 'punct', value: c, pos: i });
      i++;
      continue;
    }
    throw new DslSyntaxError(`caractère inattendu « ${c} »`, src, i);
  }
  tokens.push({ type: 'eof', value: '', pos: src.length });
  return tokens;
}
