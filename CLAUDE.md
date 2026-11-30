# Instructions pour Claude

1. Lis **`CONTEXT.md`** en premier : décisions, état actuel, prochaine étape.
2. Avant de commencer un sprint, consulte `TODO.md` et les questions ouvertes de `docs/06-ideas-and-questions.md`.
3. Réponds et documente **en français**.
4. Ne committe jamais `sources/` (EPUB/PDF protégés par le droit d'auteur) ni de secrets.
5. Le moteur (`packages/engine`) reste **pur, déterministe et sans aucun vocabulaire d'un livre**.
6. À la fin d'une session : mets à jour `CONTEXT.md` (État actuel), `TODO.md` et `CHANGELOG.md`.
7. **Commits** : aucune mention de Claude (ni `Co-Authored-By`, ni lien de session). Auteur = identité Git de Narovana.
8. **Push** : uniquement Narovana. Claude commit en local et ne fait **jamais** `git push`.
