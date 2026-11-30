/**
 * Générateur pseudo-aléatoire déterministe (SFC32), avec état sérialisable.
 *
 * Pourquoi : même graine + mêmes actions = même partie. Ça permet le debug,
 * les replays et la validation côté serveur (anti-triche).
 * Le moteur n'utilise JAMAIS Math.random : l'aléa passe toujours par un Rng.
 */

/** État complet du générateur : 4 entiers 32 bits non signés. */
export type RngState = readonly [number, number, number, number];

/** Hash d'une chaîne en 4 × 32 bits (cyrb128), pour transformer une graine texte en état. */
export function seedFromString(seed: string): RngState {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export interface WeightedEntry<T> {
  readonly value: T;
  readonly weight: number;
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  private constructor(state: RngState) {
    [this.a, this.b, this.c, this.d] = state;
    // Préchauffage pour décorréler des graines proches.
    for (let i = 0; i < 15; i++) this.nextUint32();
  }

  /** Crée un générateur à partir d'une graine texte ou numérique. */
  static fromSeed(seed: string | number): Rng {
    return new Rng(seedFromString(String(seed)));
  }

  /** Restaure un générateur à partir d'un état sauvegardé (sans préchauffage). */
  static fromState(state: RngState): Rng {
    const r = Object.create(Rng.prototype) as Rng;
    [r.a, r.b, r.c, r.d] = state;
    return r;
  }

  /** État courant, à stocker dans la sauvegarde. */
  getState(): RngState {
    return [this.a >>> 0, this.b >>> 0, this.c >>> 0, this.d >>> 0];
  }

  /** Copie indépendante (même suite de tirages à partir de maintenant). */
  clone(): Rng {
    return Rng.fromState(this.getState());
  }

  /** Entier 32 bits non signé. */
  nextUint32(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    const t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    const r = (t + this.d) | 0;
    this.c = (this.c + r) | 0;
    return r >>> 0;
  }

  /** Flottant dans [0, 1). */
  next(): number {
    return this.nextUint32() / 4294967296;
  }

  /** Entier dans [min, max] (bornes incluses), sans biais de modulo. */
  int(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`int(${min}, ${max}) : bornes invalides`);
    }
    const range = max - min + 1;
    if (range > 4294967296) throw new RangeError('intervalle trop grand');
    const limit = 4294967296 - (4294967296 % range);
    let x: number;
    do {
      x = this.nextUint32();
    } while (x >= limit);
    return min + (x % range);
  }

  /** Vrai avec la probabilité p (0 ≤ p ≤ 1). */
  chance(p: number): boolean {
    if (p <= 0) return false;
    if (p >= 1) return true;
    return this.next() < p;
  }

  /** Élément au hasard dans une liste non vide. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('pick() sur une liste vide');
    return items[this.int(0, items.length - 1)] as T;
  }

  /** Tirage pondéré. Les poids ≤ 0 sont ignorés. */
  weighted<T>(entries: readonly WeightedEntry<T>[]): T {
    let total = 0;
    for (const e of entries) if (e.weight > 0) total += e.weight;
    if (total <= 0) throw new RangeError('weighted() : aucun poids positif');
    let roll = this.next() * total;
    for (const e of entries) {
      if (e.weight <= 0) continue;
      roll -= e.weight;
      if (roll < 0) return e.value;
    }
    // Garde-fou contre les erreurs d'arrondi : dernier élément de poids positif.
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i];
      if (e && e.weight > 0) return e.value;
    }
    throw new RangeError('weighted() : état impossible');
  }

  /** Mélange de Fisher-Yates (renvoie une nouvelle liste). */
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }
}
