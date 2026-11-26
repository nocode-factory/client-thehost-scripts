---
name: save-it
description: Sauvegarder une connaissance pour les prochaines sessions (règle de code, procédure, piège technique, décision, incident). Déclencher sur « save-it », « sauvegarde ça », « retiens ça », « mémorise », ou quand une règle ou un piège vient d'être établi.
---

# save-it

1. Formuler la connaissance en une ou deux phrases prescriptives, vérifiées
   (jamais une supposition).
2. Ranger selon le tableau du skill `maintenance` (section 2).
3. Vérifiable par machine ? Ajouter le contrôle dans `scripts/` (et la CI)
   dans le même commit.
4. Décision, incident ou version publiée : une ligne datée dans
   `docs/journal.md`.
5. `npm run check`.
6. Répondre en une ligne par fichier : quoi, où.

Ne pas sauvegarder : l'état d'une session, ce que le code ou git montrent déjà,
un doublon d'une règle existante, une donnée client ou un secret (dépôt public).
