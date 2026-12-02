# Rapport final — Mini Task Manager

## 1. Objectif

Réaliser un mini tableau de tâches Kanban avec une API NestJS et une interface Next.js, dans le
cadre du test technique. Le projet doit permettre de créer, modifier, supprimer et assigner des
tâches, puis de les déplacer entre trois colonnes : **À faire**, **En cours** et **Terminé**.

Le rendu doit aussi contenir une base de données relationnelle, des types partagés, des tests, un
README et un dépôt Git.

## 2. Résultat

Le projet est terminé et publié :

- **Dépôt GitHub** : https://github.com/taratra31/mini-task-manager
- **Branche** : `main`
- **Commits** : 6 commits lisibles
- **Statut** : public
- **Application** : interface sur `http://localhost:3000`, API sur `http://localhost:4000/api`

## 3. Stack utilisée

| Couche          | Technologies                                             |
| --------------- | -------------------------------------------------------- |
| Frontend        | Next.js 16 (App Router), React 19, TypeScript, Zustand 5 |
| Style           | Tailwind CSS 4                                           |
| Backend         | NestJS 12 (ESM), TypeScript                              |
| Base            | SQLite avec Prisma 6                                     |
| Tests           | Jest 30, Supertest, Testing Library                      |
| Glisser-déposer | `@dnd-kit/core` 6                                        |
| Monorepo        | npm workspaces                                           |
| Qualité         | ESLint, Prettier                                         |

## 4. Architecture

```text
.
├── apps/
│   ├── api/                  # API NestJS
│   │   ├── prisma/           # schéma, migration, seed
│   │   ├── src/              # modules, filtres, configuration
│   │   └── test/             # tests e2e Supertest
│   └── web/                  # interface Next.js
│       └── src/
│           ├── app/          # layout, page, styles
│           ├── components/   # board, cartes, modales, UI
│           ├── hooks/        # chargement initial
│           ├── lib/          # client API, validation, drag and drop
│           └── stores/       # store Zustand
├── packages/
│   └── shared/               # types et constantes partagés
└── docs/
    ├── diagrams/             # diagrammes de conception
    └── reports/              # rapports d'étapes
```

Le monorepo permet d'installer toutes les applications avec un seul `npm install` et de partager
les types entre le frontend et le backend.

## 5. Backend

### Modèle de données

**User**

- `id` : UUID
- `name` : nom affiché
- `email` : unique
- `createdAt`, `updatedAt`

**Task**

- `id` : UUID
- `title` : titre obligatoire
- `description` : texte optionnel
- `status` : `TODO`, `IN_PROGRESS` ou `DONE`
- `priority` : `LOW`, `MEDIUM` ou `HIGH`
- `assigneeId` : utilisateur optionnel
- relation `assignee` vers `User`
- `createdAt`, `updatedAt`

La base contient aussi des index sur `status` et `assigneeId` pour les filtres.

### Routes REST

| Méthode  | Route            | Rôle                        |
| -------- | ---------------- | --------------------------- |
| `GET`    | `/api/health`    | Santé de l'API              |
| `GET`    | `/api/users`     | Liste des utilisateurs      |
| `GET`    | `/api/tasks`     | Liste des tâches            |
| `GET`    | `/api/tasks/:id` | Détail d'une tâche          |
| `POST`   | `/api/tasks`     | Créer une tâche (`201`)     |
| `PATCH`  | `/api/tasks/:id` | Modifier une tâche          |
| `DELETE` | `/api/tasks/:id` | Supprimer une tâche (`204`) |

`GET /api/tasks` accepte trois filtres optionnels : `status`, `assigneeId` et `search`.

### Validation et erreurs

- `ValidationPipe` global avec `class-validator`.
- Titre : 1 à 120 caractères après suppression des espaces.
- Description : 1000 caractères maximum.
- Statut et priorité limités aux valeurs partagées.
- Assignation à un utilisateur existant, ou à personne.
- Un `PATCH` vide renvoie `400`.
- Une tâche inconnue renvoie `404`.
- Les erreurs utilisent un format commun :
  `{ statusCode, message, error, path, timestamp }`.
- CORS activé pour le frontend.

### Données de démonstration

Le seed ajoute trois utilisateurs : **Alice Martin**, **Bob Durand** et **Chloé Bernard**.
Aucune tâche n'est créée au départ, ce qui permet de voir l'état vide du tableau.

## 6. Frontend

### Écran principal

- Trois colonnes avec compteur : **À faire**, **En cours**, **Terminé**.
- Cartes avec titre, badge de priorité, description et personne assignée.
- Création et modification dans une modale.
- Suppression avec confirmation.
- Assignation rapide depuis chaque carte.
- Recherche par titre et filtre par personne assignée.
- États de chargement, d'erreur et de liste vide.
- Mise en page responsive pour mobile et desktop.
- Interface en français.

### Store Zustand

Le store contient les tâches, les utilisateurs, les filtres, l'état de chargement, les erreurs et
les dialogues.

Actions exposées :

- `fetchTasks`
- `fetchUsers`
- `addTask`
- `updateTask`
- `moveTask`
- `assignTask`
- `deleteTask`
- actions de filtres et de dialogues

Les tâches filtrées et les colonnes sont calculées avec des sélecteurs, sans duplication d'état.

### Mise à jour optimiste

Le changement de statut est appliqué immédiatement dans l'interface. Si l'API échoue, l'ancien
statut est restauré et un message d'erreur en français est affiché. Un seul déplacement est autorisé
à la fois par tâche.

### Glisser-déposer

- `DndContext` avec `PointerSensor` (seuil de 6 px) et `KeyboardSensor`.
- Poignée dédiée sur chaque carte.
- Chaque colonne est une zone de dépôt, avec surlignage au survol.
- Aperçu flottant pendant le déplacement.
- Utilisation au clavier : **Espace/Entrée**, flèches, **Entrée** pour déposer, **Échap** pour
  annuler.
- Annonces pour les lecteurs d'écran.
- Les boutons ← / → restent disponibles comme alternative.

## 7. Tests et qualité

| Vérification           | Résultat                |
| ---------------------- | ----------------------- |
| `npm run format:check` | OK                      |
| `npm run lint`         | OK (API, Web, Shared)   |
| `npm run typecheck`    | OK (API, Web, Shared)   |
| `npm run build`        | OK (shared → API → Web) |
| `npm test` — API       | 16 tests, 3 suites      |
| `npm test` — Web       | 18 tests, 4 suites      |
| `npm run test:e2e`     | 8 tests e2e sur l'API   |

Les tests API couvrent les services, la validation et les routes avec Supertest.
Les tests Web couvrent :

- le store Zustand : chargement, erreurs, création, assignation, suppression, filtres, déplacement
  optimiste et rollback ;
- le composant `Board` : colonnes, compteurs, cartes, recherche, filtre, état vide et validation du
  formulaire ;
- la résolution des zones de dépôt du glisser-déposer.

Commandes utiles :

```bash
npm install          # installation
npm run db:migrate   # création de la base
npm run db:seed      # utilisateurs de démonstration
npm run dev          # API + frontend
npm test             # tests API + Web
npm run test:e2e     # tests e2e
npm run build        # build complet
```

## 8. Vérifications fonctionnelles

Un parcours réel a été effectué dans le navigateur, avec l'API connectée :

1. Création d'une tâche avec description, priorité et assignation.
2. Déplacement entre les trois colonnes.
3. Modification du titre et de la priorité.
4. Recherche par titre.
5. Filtre par personne assignée.
6. Réassignation depuis une carte.
7. Suppression avec confirmation.
8. Glisser-déposer au pointeur, avec persistance vérifiée côté API.
9. Glisser-déposer au clavier, avec annonces lecteur d'écran.
10. Rollback vérifié lorsqu'une tâche est supprimée pendant un déplacement.

Aucune erreur console n'a été relevée pendant le parcours.

## 9. Git et livraison

Le dépôt a été initialisé avec Git et publié sur GitHub :

**https://github.com/taratra31/mini-task-manager**

Historique :

```text
99a68c9 docs: ajoute le README et les rapports d'étapes
4862941 test(web): couvre le store, le board et le glisser-déposer
6e79f33 feat(web): ajoute le tableau Kanban et le store Zustand
0aec3f0 test(api): couvre les services et les parcours HTTP
81ee187 feat(api): ajoute l'API REST NestJS et Prisma
449d624 chore: initialise le monorepo et les types partagés
```

Le dépôt contient 107 fichiers suivis. Les fichiers sensibles ou générés ne sont pas versionnés :
`.env`, base SQLite, `node_modules`, `.next`, `dist`.

## 10. Temps passé

Environ **6 heures** au total :

| Phase                          |      Temps | Contenu                                                          |
| ------------------------------ | ---------: | ---------------------------------------------------------------- |
| Lecture du sujet et conception |     35 min | Modèle de données, routes, validation, diagrammes                |
| Setup du monorepo              |     25 min | Workspaces, TypeScript, Prisma, base et seed                     |
| API NestJS                     | 1 h 15 min | CRUD, filtres, assignation, validation, erreurs et CORS          |
| Tests API                      |     40 min | Tests unitaires et e2e                                           |
| Frontend : état                |     55 min | Client API, store Zustand, actions et sélecteurs                 |
| Frontend : interface           | 1 h 05 min | Colonnes, cartes, modales, filtres, états et responsive          |
| Glisser-déposer                |     25 min | `@dnd-kit`, rollback, clavier et tests                           |
| README et vérifications        |     40 min | Documentation, build, lint, typecheck et test dans le navigateur |
| **Total**                      |    **6 h** |                                                                  |

Ce temps comprend la conception, le code, les tests et la documentation, pas seulement le temps de
frappe.

## 11. Choix techniques importants

- **Monorepo npm workspaces** : une seule installation et des types partagés entre l'API et le web.
- **SQLite + Prisma** : aucun service externe à installer, et migration simple vers PostgreSQL.
- **Statut et priorité en texte** : SQLite ne gère pas les enums Prisma. Les valeurs sont définies
  dans `packages/shared` et validées côté API.
- **Une seule route `PATCH /tasks/:id`** : elle sert à toutes les modifications partielles,
  y compris le statut et l'assignation.
- **Zustand** : état typé, actions explicites et filtres dérivés par sélecteurs.
- **Mise à jour optimiste avec rollback** : l'interface reste réactive même en cas d'erreur réseau.
- **`@dnd-kit`** : glisser-déposer accessible, avec une alternative au clavier.
- **Filtres côté client** : recherche et filtre instantanés. L'API propose aussi ses propres
  filtres.

## 12. Limites assumées

- Pas d'authentification ni de gestion des comptes : ce n'était pas demandé.
- Pas de synchronisation en temps réel entre plusieurs utilisateurs.
- Pas de réordonnancement des cartes à l'intérieur d'une colonne.
- Pas de pagination ni de tri côté API.
- Les filtres du frontend sont appliqués côté client.
- Pas de Docker ni de Swagger.

## 13. Pistes d'amélioration

- Ajouter le réordonnancement des cartes dans une colonne.
- Persister les filtres dans l'URL ou le `localStorage`.
- Documenter l'API avec Swagger.
- Ajouter un `docker-compose.yml`.
- Ajouter un test navigateur de bout en bout.
- Ajouter une authentification et des rôles.

## 14. Conclusion

Le projet répond aux exigences du sujet :

- API REST validée et testée ;
- frontend Next.js connecté à l'API ;
- store Zustand avec les actions demandées ;
- changement de statut optimiste avec rollback ;
- tests API et Web ;
- README, documentation et dépôt Git public.

L'application est prête à être lancée et testée avec les commandes du README.
