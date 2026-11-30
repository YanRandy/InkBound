import { collectPaths, parse, type Node } from './parser.js';

/** Valeurs manipulées par le DSL. `undefined` = donnée absente. */
export type DslValue = number | string | boolean | undefined | readonly DslValue[];

/** Ce que le moteur fournit à une expression au moment de l'évaluer. */
export interface DslContext {
  /** Lit un chemin, ex. `stat.soul`, `flag.awakened`, `mode`. */
  resolve(path: string): DslValue;
  /** Fonctions qui dépendent du contexte (ex. `has('objet')` lit l'inventaire de la partie). */
  readonly fns?: Readonly<Record<string, DslFn>>;
}

export interface CompileOptions {
  /** Fonctions fixes, ajoutées aux fonctions intégrées. */
  readonly fns?: Readonly<Record<string, DslFn>>;
  /** Noms des fonctions fournies par le contexte à l'évaluation (`DslContext.fns`). */
  readonly contextFns?: readonly string[];
}

export type DslFn = (...args: DslValue[]) => DslValue;

export class DslRuntimeError extends Error {
  override name = 'DslRuntimeError';
}

/** Fonctions disponibles par défaut dans toutes les expressions. */
export const BUILTINS: Readonly<Record<string, DslFn>> = {
  min: (...a) => Math.min(...a.map(num)),
  max: (...a) => Math.max(...a.map(num)),
  abs: (x) => Math.abs(num(x)),
  floor: (x) => Math.floor(num(x)),
  ceil: (x) => Math.ceil(num(x)),
  clamp: (x, lo, hi) => Math.min(Math.max(num(x), num(lo)), num(hi)),
};

/** Une donnée absente vaut 0 dans un calcul ; un booléen ou un texte, c'est une erreur. */
function num(v: DslValue): number {
  if (v === undefined) return 0;
  if (typeof v === 'number') return v;
  throw new DslRuntimeError(`nombre attendu, reçu ${JSON.stringify(v)}`);
}

export function truthy(v: DslValue): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return v !== undefined && v !== false && v !== 0 && v !== '';
}

function compare(op: string, a: DslValue, b: DslValue): boolean {
  if (op === '==') return a === b;
  if (op === '!=') return a !== b;
  // Ordre : seulement entre deux nombres (absent = 0) ou deux textes.
  if (typeof a === 'string' && typeof b === 'string') {
    return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
  }
  if ((typeof a === 'number' || a === undefined) && (typeof b === 'number' || b === undefined)) {
    const x = a ?? 0;
    const y = b ?? 0;
    return op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y;
  }
  return false;
}

type Compiled = (ctx: DslContext) => DslValue;

function build(
  n: Node,
  fns: Readonly<Record<string, DslFn>>,
  contextFns: ReadonlySet<string> = new Set(),
): Compiled {
  const b = (x: Node) => build(x, fns, contextFns);
  switch (n.k) {
    case 'lit': {
      const v = n.v;
      return () => v;
    }
    case 'path': {
      const p = n.path;
      return (ctx) => ctx.resolve(p);
    }
    case 'list': {
      const items = n.items.map(b);
      return (ctx) => items.map((f) => f(ctx));
    }
    case 'call': {
      const name = n.fn;
      const args = n.args.map(b);
      const fixed = fns[name];
      if (fixed) return (ctx) => fixed(...args.map((f) => f(ctx)));
      if (!contextFns.has(name)) throw new DslRuntimeError(`fonction inconnue « ${name} »`);
      return (ctx) => {
        const fn = ctx.fns?.[name];
        if (!fn) throw new DslRuntimeError(`le contexte ne fournit pas la fonction « ${name} »`);
        return fn(...args.map((f) => f(ctx)));
      };
    }
    case 'not': {
      const e = b(n.e);
      return (ctx) => !truthy(e(ctx));
    }
    case 'neg': {
      const e = b(n.e);
      return (ctx) => -num(e(ctx));
    }
    case 'and': {
      const l = b(n.l);
      const r = b(n.r);
      return (ctx) => truthy(l(ctx)) && truthy(r(ctx));
    }
    case 'or': {
      const l = b(n.l);
      const r = b(n.r);
      return (ctx) => truthy(l(ctx)) || truthy(r(ctx));
    }
    case 'cmp': {
      const l = b(n.l);
      const r = b(n.r);
      const op = n.op;
      return (ctx) => compare(op, l(ctx), r(ctx));
    }
    case 'arith': {
      const l = b(n.l);
      const r = b(n.r);
      switch (n.op) {
        case '+':
          return (ctx) => num(l(ctx)) + num(r(ctx));
        case '-':
          return (ctx) => num(l(ctx)) - num(r(ctx));
        case '*':
          return (ctx) => num(l(ctx)) * num(r(ctx));
        case '/':
          return (ctx) => {
            const d = num(r(ctx));
            if (d === 0) throw new DslRuntimeError('division par zéro');
            return num(l(ctx)) / d;
          };
        case '%':
          return (ctx) => {
            const d = num(r(ctx));
            if (d === 0) throw new DslRuntimeError('modulo par zéro');
            return num(l(ctx)) % d;
          };
      }
      break;
    }
    case 'between': {
      const e = b(n.e);
      const lo = b(n.lo);
      const hi = b(n.hi);
      return (ctx) => {
        const v = e(ctx);
        return compare('>=', v, lo(ctx)) && compare('<=', v, hi(ctx));
      };
    }
    case 'in': {
      const e = b(n.e);
      const list = b(n.list);
      return (ctx) => {
        const l = list(ctx);
        if (!Array.isArray(l)) throw new DslRuntimeError('`in` attend une liste [ … ]');
        const v = e(ctx);
        return l.includes(v);
      };
    }
  }
  throw new DslRuntimeError('nœud inconnu');
}

export interface CompiledExpr {
  readonly source: string;
  /** Chemins lus par l'expression (pré-indexation). */
  readonly paths: ReadonlySet<string>;
  /** Valeur brute. */
  evaluate(ctx: DslContext): DslValue;
  /** Valeur interprétée comme une condition. */
  test(ctx: DslContext): boolean;
}

/**
 * Compile une expression une seule fois (au chargement du pack) en fonctions JS.
 * Aucun `eval`, aucun `new Function`.
 */
export function compileExpr(source: string, options: CompileOptions = {}): CompiledExpr {
  const ast = parse(source);
  const fn = build(ast, { ...BUILTINS, ...options.fns }, new Set(options.contextFns ?? []));
  const paths: ReadonlySet<string> = collectPaths(ast);
  return {
    source,
    paths,
    evaluate: fn,
    test: (ctx) => truthy(fn(ctx)),
  };
}

/** Contexte simple à partir d'un objet plat `{ 'stat.soul': 500, mode: 'life' }` (tests, outils). */
export function objectContext(values: Readonly<Record<string, DslValue>>): DslContext {
  return { resolve: (p) => values[p] };
}
