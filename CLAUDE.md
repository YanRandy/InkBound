# Instructions pour Claude

1. Lis **`CONTEXT.md`** en premier (décisions, état, prochaine étape), puis **`docs/MAP.md`** (où est quoi, qui dépend de qui, pièges). Ne rescanne pas le dépôt : ouvre un fichier seulement pour le modifier ou si la carte ne suffit pas.
   - En cours de session, **reviens à `docs/MAP.md`** dès que tu hésites sur un emplacement ou une relation, avant toute recherche large.
   - Après chaque étape qui crée, déplace ou relie quelque chose (fichier, export, table, RPC, route, store), **mets `docs/MAP.md` à jour tout de suite**, et ajoute les nouveaux pièges en §7.
2. Avant de commencer un sprint, consulte `TODO.md` et les questions ouvertes de `docs/06-ideas-and-questions.md`.
3. Réponds et documente **en français**.
4. Ne committe jamais `sources/` (EPUB/PDF protégés par le droit d'auteur) ni de secrets.
5. Le moteur (`packages/engine`) reste **pur, déterministe et sans aucun vocabulaire d'un livre**.
6. À la fin d'une session ou d'un sprint : mets à jour `CONTEXT.md` (État actuel), `docs/MAP.md`, `TODO.md` et `CHANGELOG.md`.
7. **Commits** : aucune mention de Claude (ni `Co-Authored-By`, ni lien de session). Auteur = identité Git de Narovana.
8. **Push** : uniquement Narovana. Claude commit en local et ne fait **jamais** `git push`.
