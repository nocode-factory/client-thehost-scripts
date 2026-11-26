---
name: maintenance
description: Créer, modifier, ranger ou optimiser les instructions Claude Code du dépôt (CLAUDE.md, .claude/rules, .claude/skills, .claude/knowledge). Déclencher dès qu'une convention change, qu'une règle est ajoutée ou déplacée, ou qu'une instruction semble ignorée, dupliquée ou trop longue.
---

# maintenance

Objectif : des instructions exactes, sans doublon, chargées seulement quand
elles servent.

## 1. Mécanismes de chargement (Claude Code)

| Fichier | Chargé |
|---|---|
| `CLAUDE.md` | toujours |
| `.claude/rules/*.md` sans `paths` | toujours |
| `.claude/rules/*.md` avec `paths` | quand Claude lit un fichier ciblé |
| `.claude/skills/<nom>/SKILL.md` | description toujours, contenu à l'invocation |
| `.claude/knowledge/*.md`, `docs/` | seulement si Claude les ouvre (référencés par chemin) |

En cas de doute sur un comportement : vérifier la doc officielle
(https://code.claude.com/docs/en/memory, https://code.claude.com/docs/en/skills).

## 2. Choisir l'emplacement

| Contenu | Emplacement |
|---|---|
| Principe valable partout, court | `CLAUDE.md` |
| Règle valable partout (git, sécurité) | `.claude/rules/<domaine>.md` sans `paths` |
| Règle liée à des fichiers | `.claude/rules/<domaine>.md` avec `paths` |
| Procédure en plusieurs étapes | `.claude/skills/<nom>/SKILL.md` |
| Piège technique vérifié, détail | `.claude/knowledge/<sujet>.md` |
| Décision, incident, version | `docs/journal.md` |
| Contrôle vérifiable par machine | `scripts/` + CI |

Préférer enrichir un fichier existant plutôt qu'en créer un.

## 3. Écrire

- Prescriptif, une idée par ligne, aucun doublon entre fichiers : renvoyer par
  chemin, jamais par `@` (un `@` force le chargement permanent).
- `paths` au plus serré.
- Budgets : `CLAUDE.md` ≤ 80 lignes, règle ≤ 80, skill ≤ 200, knowledge ≤ 200.
- Description de skill : quoi + quand, avec les mots de l'utilisateur.
- Zéro tiret cadratin. Français.

## 4. Valider

1. `npm run check:instructions` : vert.
2. Relire les fichiers touchés : aucune contradiction.
3. Commit `Instructions : <ce qui change>`.
