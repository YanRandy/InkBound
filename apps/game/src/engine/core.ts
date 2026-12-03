import type { ContentPack } from '@inkbound/content-schema';
import {
  availableChoices,
  compilePack,
  createGameState,
  loadSave,
  nextEvent,
  serializeState,
  step,
  type CompiledPack,
  type GameModeId,
  type GameState,
} from '@inkbound/engine';

/** Ce que l'interface affiche à un instant donné. Les textes sont des clés i18n. */
export interface TurnView {
  readonly state: GameState;
  readonly event: { readonly key: string; readonly text: string } | null;
  readonly choices: readonly { readonly id: string; readonly text: string }[];
  readonly ended: GameState['ended'];
}

export interface PackInfo {
  readonly slug: string;
  readonly version: string;
  readonly stats: readonly { readonly key: string; readonly label: string }[];
}

/**
 * Façade du moteur pour l'app : tout ce qui tourne dans le Web Worker.
 * Classe pure (aucun accès au DOM, aux workers ou au stockage) : testable directement.
 */
export class EngineCore {
  private cp: CompiledPack;

  constructor(pack: ContentPack) {
    this.cp = compilePack(pack);
  }

  /** Remplace le pack (version publiée téléchargée au démarrage). Les parties en cours restent valides tant que les clés existent. */
  usePack(pack: ContentPack): PackInfo {
    this.cp = compilePack(pack);
    return this.info();
  }

  info(): PackInfo {
    const { meta, stats } = this.cp.pack;
    return {
      slug: meta.slug,
      version: meta.version,
      stats: stats.map((s) => ({ key: s.key, label: s.label })),
    };
  }

  /** Nouvelle partie : avance directement jusqu'au premier événement. */
  newGame(mode: GameModeId, seed: string): TurnView {
    const { slug, version } = this.cp.pack.meta;
    return this.view(nextEvent(createGameState({ pack: { slug, version }, mode, seed }), this.cp));
  }

  /** Applique un choix puis avance jusqu'à l'événement suivant (ou la fin). */
  choose(state: GameState, choiceId: string): TurnView {
    return this.view(
      nextEvent(step(state, { type: 'choose', choice: choiceId }, this.cp), this.cp),
    );
  }

  view(state: GameState): TurnView {
    const ev = state.currentEvent ? this.cp.events.get(state.currentEvent) : undefined;
    return {
      state,
      event: ev ? { key: ev.def.key, text: ev.def.text } : null,
      choices: ev
        ? availableChoices(state, this.cp).map((c) => ({ id: c.def.id, text: c.def.text }))
        : [],
      ended: state.ended,
    };
  }

  save(state: GameState): string {
    return serializeState(state);
  }

  /** Recharge une sauvegarde (avec migration si besoin) ; refuse une sauvegarde d'un autre pack. */
  load(json: string): { view: TurnView; migrated: string[] } {
    const { state, migrated } = loadSave(json);
    if (state.pack.slug !== this.cp.pack.meta.slug) {
      throw new Error(`cette sauvegarde appartient au pack « ${state.pack.slug} »`);
    }
    return { view: this.view(nextEvent(state, this.cp)), migrated };
  }
}
