# Modèle de données (ERD) — Mini Task Manager

Deux entités : `User` (membres seedés, lecture seule) et `Task`. Une tâche peut être **non assignée** (`assigneeId = NULL`).

```mermaid
erDiagram
    USER o|--o{ TASK : "est assignée à"

    USER {
        uuid id PK "généré par la base"
        string name "obligatoire, 1 à 80 caractères"
        string email UK "obligatoire, unique, format email"
        datetime createdAt "valeur par défaut now"
        datetime updatedAt "mise à jour automatique"
    }

    TASK {
        uuid id PK "généré par la base"
        string title "obligatoire, 1 à 120 caractères, trim"
        text description "optionnel, max 1000 caractères"
        string status "TODO / IN_PROGRESS / DONE, défaut TODO"
        string priority "LOW / MEDIUM / HIGH, défaut MEDIUM"
        uuid assigneeId FK "optionnel, référence USER.id"
        datetime createdAt "valeur par défaut now"
        datetime updatedAt "mise à jour automatique"
    }
```

Légende cardinalités : un `USER` possède **0 ou plusieurs** tâches (marqueur `o{` côté `TASK`) ; une `TASK` est assignée à **0 ou 1** `USER` (marqueur `o|` côté `USER`). L'absence d'assignation est donc valide.

## Règles de validation et contraintes

| Entité | Champ         | Type / contrainte                     | Défaut       | Validation                                                                        |
| ------ | ------------- | ------------------------------------- | ------------ | --------------------------------------------------------------------------------- |
| User   | `id`          | UUID, PK                              | `uuid()`     | —                                                                                 |
| User   | `name`        | varChar(80), NOT NULL                 | —            | `@IsString`, `@Length(1, 80)`, trim                                               |
| User   | `email`       | varChar(160), NOT NULL, **UNIQUE**    | —            | `@IsEmail`                                                                        |
| Task   | `id`          | UUID, PK                              | `uuid()`     | —                                                                                 |
| Task   | `title`       | varChar(120), NOT NULL                | —            | `@IsString`, `@Length(1, 120)`, trim, non vide                                    |
| Task   | `description` | TEXT, NULL                            | `NULL`       | `@IsOptional`, `@IsString`, `@MaxLength(1000)` ; chaîne vide normalisée en `NULL` |
| Task   | `status`      | varChar, NOT NULL, valeurs contrôlées | `TODO`       | `@IsIn(TASK_STATUSES)`                                                            |
| Task   | `priority`    | varChar, NOT NULL, valeurs contrôlées | `MEDIUM`     | `@IsIn(TASK_PRIORITIES)`                                                          |
| Task   | `assigneeId`  | UUID, NULL, FK → `User.id`            | `NULL`       | `@IsOptional`, `@IsUUID` + existence vérifiée en service                          |
| Task   | `createdAt`   | datetime, NOT NULL                    | `now()`      | lecture seule                                                                     |
| Task   | `updatedAt`   | datetime, NOT NULL                    | `@updatedAt` | lecture seule                                                                     |

### Intégrité référentielle

- FK `Task.assigneeId → User.id` avec `ON DELETE SET NULL` : la suppression d'un membre ne supprime jamais ses tâches (défensif ; la suppression d'utilisateur n'est pas exposée par l'API).
- Aucune suppression en cascade.

### Index

| Index                 | Raison                       |
| --------------------- | ---------------------------- |
| `Task.status`         | filtre par colonne / statut  |
| `Task.assigneeId`     | filtre par personne assignée |
| `User.email` (unique) | unicité métier               |

La recherche `title` se fait en `contains` : sur SQLite, `LIKE` est insensible à la casse pour l'ASCII. La pagination/tri étant un bonus non retenu, aucun index dédié au tri n'est ajouté.

## Données seedées

Trois membres sont créés au démarrage (`prisma/seed.ts`) pour que l'assignation et le filtre soient immédiatement utilisables : par exemple Alice Martin, Bob Durand, Chloé Bernard. Aucune tâche n'est seedée (l'état vide doit rester démontrable).

## Choix et justifications

| Choix                                             | Justification                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User` séparé de `Task`                           | Exigé par le sujet : « Les utilisateurs ont leur propre table en base, liée aux tâches. »                                                                                                                                                                                                                                                                                                                                                          |
| `assigneeId` nullable                             | Exigence : « Une tâche peut être assignée à un utilisateur, ou à personne. » La relation reste une FK, pas une colonne texte libre.                                                                                                                                                                                                                                                                                                                |
| UUID plutôt qu'auto-incrément                     | Identifiants non devinables, validables via `@IsUUID`, et stables côté client ; `ParseUUIDPipe` renvoie un 400 propre sur un id malformé.                                                                                                                                                                                                                                                                                                          |
| Priorité à 3 niveaux                              | Le sujet impose une priorité sans en fixer les valeurs. Trois niveaux (`LOW`, `MEDIUM`, `HIGH`) suffisent pour un badge lisible et un défaut neutre (`MEDIUM`).                                                                                                                                                                                                                                                                                    |
| Statuts/priorités en `String` + listes `as const` | **SQLite ne supporte pas les enums Prisma.** On stocke des chaînes contraintes, avec `TASK_STATUSES` / `TASK_PRIORITIES` (`as const`) et unions TypeScript dans `packages/shared`, puis `@IsIn(...)` dans les DTO. Toutes les écritures passant par l'API validée, la garantie est applicative ; un `CHECK` SQL brut en migration reste possible mais n'est pas nécessaire. Passage à PostgreSQL : colonnes inchangées, ou enum natif si souhaité. |
| Description optionnelle, null plutôt que `""`     | Évite deux représentations du vide et simplifie l'affichage de l'extrait.                                                                                                                                                                                                                                                                                                                                                                          |
| `updatedAt`                                       | Traçabilité minimale et gratuite, utile pour un futur tri (non implémenté).                                                                                                                                                                                                                                                                                                                                                                        |
| Pas de table `Board`/`Column`                     | Les trois colonnes correspondent aux trois statuts imposés par le sujet ; ce ne sont pas des entités dynamiques. Une table de colonnes reviendrait à ajouter une fonctionnalité non demandée.                                                                                                                                                                                                                                                      |
| `User.email` unique                               | Identifiant naturel d'un membre, utile au seed et à la lisibilité. Aucune authentification ni gestion de compte ne s'y rattache, donc aucune donnée sensible n'est exposée au-delà de `name` et `email`.                                                                                                                                                                                                                                           |

## Cohérence avec les autres diagrammes

- Les valeurs `TODO`, `IN_PROGRESS`, `DONE` sont identiques dans `use-case.md`, `architecture.md` et les deux séquences.
- `assigneeId` null est représenté dans la séquence de création (bloc `opt`) et dans l'action `assignTask(null)`.
- Le contrat REST (`PATCH /api/tasks/:id` partiel) ne permet de modifier que les champs listés ici.
