import type { Choice, ContentPack, GameEvent, RollTable } from '@inkbound/content-schema';
import { compileExpr, type CompiledExpr } from '../dsl/index.js';
import { STATE_FUNCTION_NAMES } from './context.js';
import type { GameModeId } from './state.js';

export interface CompiledChoice {
  readonly def: Choice;
  readonly when: CompiledExpr | null;
}

export interface CompiledEvent {
  readonly def: GameEvent;
  readonly when: CompiledExpr | null;
  readonly choices: readonly CompiledChoice[];
}

/** Pack prêt à jouer : conditions compilées, index par mode et par clé. */
export interface CompiledPack {
  readonly pack: ContentPack;
  readonly events: ReadonlyMap<string, CompiledEvent>;
  readonly eventsByMode: ReadonlyMap<GameModeId, readonly CompiledEvent[]>;
  readonly tables: ReadonlyMap<string, RollTable>;
}

export class PackCompileError extends Error {
  override name = 'PackCompileError';
}

const compileWhen = (src: string | undefined, where: string): CompiledExpr | null => {
  if (src === undefined) return null;
  try {
    return compileExpr(src, { contextFns: STATE_FUNCTION_NAMES });
  } catch (e) {
    throw new PackCompileError(`${where} : ${(e as Error).message}`);
  }
};

/**
 * Compile toutes les conditions du pack UNE fois. Toute erreur de syntaxe
 * remonte ici avec le nom de l'événement fautif (pas en pleine partie).
 */
export function compilePack(pack: ContentPack): CompiledPack {
  const events = new Map<string, CompiledEvent>();
  const byMode = new Map<GameModeId, CompiledEvent[]>();

  for (const def of pack.events) {
    const ce: CompiledEvent = {
      def,
      when: compileWhen(def.when, `événement ${def.key}`),
      choices: def.choices.map((c) => ({
        def: c,
        when: compileWhen(c.when, `${def.key} › choix ${c.id}`),
      })),
    };
    events.set(def.key, ce);
    for (const m of def.modes) {
      const list = byMode.get(m) ?? [];
      list.push(ce);
      byMode.set(m, list);
    }
  }

  return {
    pack,
    events,
    eventsByMode: byMode,
    tables: new Map(pack.tables.map((t) => [t.key, t])),
  };
}
