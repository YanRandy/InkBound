/** Lettres et chiffres sans ambiguïté (pas de 0/o, ni de 1/l/i). */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Graine aléatoire lisible (8 caractères). L'aléa du navigateur sert UNIQUEMENT à choisir la graine. */
export function randomSeed(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
