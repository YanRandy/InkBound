import { DslSyntaxError, tokenize, type Token } from './lexer.js';

/** Arbre syntaxique du DSL. */
export type Node =
  | { readonly k: 'lit'; readonly v: number | string | boolean }
  | { readonly k: 'path'; readonly path: string }
  | { readonly k: 'list'; readonly items: readonly Node[] }
  | { readonly k: 'call'; readonly fn: string; readonly args: readonly Node[] }
  | { readonly k: 'not'; readonly e: Node }
  | { readonly k: 'neg'; readonly e: Node }
  | { readonly k: 'and' | 'or'; readonly l: Node; readonly r: Node }
  | {
      readonly k: 'cmp';
      readonly op: '==' | '!=' | '<' | '<=' | '>' | '>=';
      readonly l: Node;
      readonly r: Node;
    }
  | {
      readonly k: 'arith';
      readonly op: '+' | '-' | '*' | '/' | '%';
      readonly l: Node;
      readonly r: Node;
    }
  | { readonly k: 'between'; readonly e: Node; readonly lo: Node; readonly hi: Node }
  | { readonly k: 'in'; readonly e: Node; readonly list: Node };

/**
 * Parseur à descente récursive. Priorités (de la plus faible à la plus forte) :
 * or · and · not · comparaison / between / in · + - · * / % · moins unaire · primaire
 */
export function parse(src: string): Node {
  const t = tokenize(src);
  let i = 0;
  const peek = (): Token => t[i] as Token;
  const next = (): Token => t[i++] as Token;
  const is = (type: Token['type'], value?: string) =>
    peek().type === type && (value === undefined || peek().value === value);
  const expect = (type: Token['type'], value: string) => {
    if (!is(type, value)) throw new DslSyntaxError(`« ${value} » attendu`, src, peek().pos);
    return next();
  };

  const orExpr = (): Node => {
    let l = andExpr();
    while (is('op', '||') || is('kw', 'or')) {
      next();
      l = { k: 'or', l, r: andExpr() };
    }
    return l;
  };

  const andExpr = (): Node => {
    let l = notExpr();
    while (is('op', '&&') || is('kw', 'and')) {
      next();
      l = { k: 'and', l, r: notExpr() };
    }
    return l;
  };

  const notExpr = (): Node => {
    if (is('op', '!') || is('kw', 'not')) {
      next();
      return { k: 'not', e: notExpr() };
    }
    return comparison();
  };

  const comparison = (): Node => {
    const l = additive();
    const tok = peek();
    if (tok.type === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(tok.value)) {
      next();
      const r = additive();
      return { k: 'cmp', op: tok.value as '==', l, r };
    }
    if (is('kw', 'between')) {
      next();
      const lo = additive();
      expect('kw', 'and');
      const hi = additive();
      return { k: 'between', e: l, lo, hi };
    }
    if (is('kw', 'in')) {
      next();
      return { k: 'in', e: l, list: additive() };
    }
    return l;
  };

  const additive = (): Node => {
    let l = multiplicative();
    while (is('op', '+') || is('op', '-')) {
      const op = next().value as '+' | '-';
      l = { k: 'arith', op, l, r: multiplicative() };
    }
    return l;
  };

  const multiplicative = (): Node => {
    let l = unary();
    while (is('op', '*') || is('op', '/') || is('op', '%')) {
      const op = next().value as '*' | '/' | '%';
      l = { k: 'arith', op, l, r: unary() };
    }
    return l;
  };

  const unary = (): Node => {
    if (is('op', '-')) {
      next();
      return { k: 'neg', e: unary() };
    }
    return primary();
  };

  const primary = (): Node => {
    const tok = peek();
    if (tok.type === 'num') {
      next();
      return { k: 'lit', v: Number(tok.value) };
    }
    if (tok.type === 'str') {
      next();
      return { k: 'lit', v: tok.value };
    }
    if (tok.type === 'kw' && (tok.value === 'true' || tok.value === 'false')) {
      next();
      return { k: 'lit', v: tok.value === 'true' };
    }
    if (tok.type === 'ident') {
      next();
      if (is('punct', '(')) {
        next();
        const args: Node[] = [];
        if (!is('punct', ')')) {
          args.push(orExpr());
          while (is('punct', ',')) {
            next();
            args.push(orExpr());
          }
        }
        expect('punct', ')');
        return { k: 'call', fn: tok.value, args };
      }
      return { k: 'path', path: tok.value };
    }
    if (is('punct', '(')) {
      next();
      const e = orExpr();
      expect('punct', ')');
      return e;
    }
    if (is('punct', '[')) {
      next();
      const items: Node[] = [];
      if (!is('punct', ']')) {
        items.push(orExpr());
        while (is('punct', ',')) {
          next();
          items.push(orExpr());
        }
      }
      expect('punct', ']');
      return { k: 'list', items };
    }
    if (tok.type === 'eof') throw new DslSyntaxError('expression incomplète', src, tok.pos);
    throw new DslSyntaxError(`« ${tok.value} » inattendu`, src, tok.pos);
  };

  if (is('eof')) throw new DslSyntaxError('expression vide', src, 0);
  const ast = orExpr();
  if (!is('eof')) throw new DslSyntaxError(`« ${peek().value} » inattendu`, src, peek().pos);
  return ast;
}

/** Tous les chemins lus par une expression (pour pré-indexer les événements). */
export function collectPaths(node: Node, out: Set<string> = new Set()): Set<string> {
  switch (node.k) {
    case 'path':
      out.add(node.path);
      break;
    case 'lit':
      break;
    case 'list':
      node.items.forEach((n) => collectPaths(n, out));
      break;
    case 'call':
      node.args.forEach((n) => collectPaths(n, out));
      break;
    case 'not':
    case 'neg':
      collectPaths(node.e, out);
      break;
    case 'between':
      [node.e, node.lo, node.hi].forEach((n) => collectPaths(n, out));
      break;
    case 'in':
      collectPaths(node.e, out);
      collectPaths(node.list, out);
      break;
    default:
      collectPaths(node.l, out);
      collectPaths(node.r, out);
  }
  return out;
}
