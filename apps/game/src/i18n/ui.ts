/** Textes de l'interface (indépendants du livre). Les textes du livre viennent du pack. */
export const uiMessages = {
  fr: {
    app: { title: 'InkBound', tagline: 'Chaque livre devient une vie à jouer.' },
    home: { newLife: 'Nouvelle vie', continue: 'Continuer ma vie', pack: 'Livre : {name}' },
    newLife: {
      title: 'Nouvelle vie',
      seed: 'Graine (facultatif)',
      seedHint: 'La même graine redonne la même naissance. Laisse vide pour le hasard.',
      start: 'Naître',
    },
    play: {
      age: 'Âge : {n} | Âge : {n} an | Âge : {n} ans',
      stats: 'Stats',
      thinking: 'Le destin se décide…',
      journey: 'Parcours',
      journeyEmpty: 'Ta vie commence.',
    },
    summary: {
      title: 'Bilan de la vie',
      age: '{n} an | {n} an | {n} ans',
      ended: 'Fin : {reason}, à {n} ans',
      timeline: 'Ta vie',
      flags: 'Marques du destin',
      again: 'Revivre',
      home: 'Accueil',
    },
    reasons: { old_age: 'vieillesse paisible', death: 'mort' },
    lang: 'Langue',
  },
  en: {
    app: { title: 'InkBound', tagline: 'Every book becomes a life to play.' },
    home: { newLife: 'New life', continue: 'Continue my life', pack: 'Book: {name}' },
    newLife: {
      title: 'New life',
      seed: 'Seed (optional)',
      seedHint: 'The same seed gives the same birth. Leave empty for randomness.',
      start: 'Be born',
    },
    play: {
      age: 'Age: {n}',
      stats: 'Stats',
      thinking: 'Fate is deciding…',
      journey: 'Journey',
      journeyEmpty: 'Your life begins.',
    },
    summary: {
      title: 'Life summary',
      age: 'age {n}',
      ended: 'End: {reason}, at age {n}',
      timeline: 'Your life',
      flags: 'Marks of fate',
      again: 'Live again',
      home: 'Home',
    },
    reasons: { old_age: 'peaceful old age', death: 'death' },
    lang: 'Language',
  },
} as const;

export type Locale = keyof typeof uiMessages;
export const LOCALES: readonly Locale[] = ['fr', 'en'];
