# Mini Task Manager — Kanban

Un petit tableau Kanban en deux parties : une API NestJS et une interface Next.js.

Chaque tâche a un titre, une priorité, une description, une personne assignée et un statut :
**À faire**, **En cours** ou **Terminé**. On peut la créer, la modifier, la supprimer et la
déplacer d'une colonne à l'autre.

## Technologies

- **Frontend** : Next.js 16 (App Router), React 19, TypeScript, Zustand, Tailwind CSS
- **Backend** : NestJS, TypeScript
- **Base de données** : SQLite avec Prisma
- **Tests** : Jest, Supertest, Testing Library

## Installation et lancement

Il faut Node.js 20.19 ou plus, et npm 10 ou plus.

```bash
npm install          # installe les dépendances et prépare Prisma
npm run db:migrate   # crée la base SQLite
npm run db:seed      # ajoute les utilisateurs de démonstration
npm run dev          # lance l'API et le frontend
```

Une fois lancé :

- Interface : http://localhost:3000
- API : http://localhost:4000/api
- Santé de l'API : http://localhost:4000/api/health

Pour lancer seulement une partie :

```bash
npm run dev:api   # API seule
npm run dev:web   # frontend seul
```

## Configuration

Copier les fichiers d'exemple :

- `apps/api/.env.example` → `apps/api/.env`
- `apps/web/.env.example` → `apps/web/.env.local`

| Fichier               | Variable              | Valeur par défaut           |
| --------------------- | --------------------- | --------------------------- |
| `apps/api/.env`       | `PORT`                | `4000`                      |
|                       | `DATABASE_URL`        | `file:./dev.db`             |
|                       | `CORS_ORIGIN`         | `http://localhost:3000`     |
| `apps/web/.env.local` | `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` |

Les fichiers `.env` ne sont pas versionnés. Seuls les `.env.example` le sont.

## Commandes utiles

| Commande            | Rôle                                      |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Lance l'API et le frontend                |
| `npm run build`     | Compile tout le projet                    |
| `npm test`          | Lance les tests API et frontend           |
| `npm run test:e2e`  | Lance les tests e2e de l'API              |
| `npm run lint`      | Vérifie le code avec ESLint               |
| `npm run typecheck` | Vérifie les types TypeScript              |
| `npm run format`    | Formate le code avec Prettier             |
| `npm run db:reset`  | Réinitialise la base (relancer `db:seed`) |
| `npm run db:studio` | Ouvre Prisma Studio                       |

## Fonctionnalités

### Interface

- Trois colonnes avec le nombre de tâches dans chaque en-tête.
- Cartes avec titre, priorité, description et personne assignée.
- Création et modification dans une modale.
- Suppression avec confirmation.
- Changement de statut par glisser-déposer ou avec les boutons ← / →.
- Mise à jour optimiste : l'interface réagit tout de suite et revient en arrière si l'API échoue.
- Recherche par titre et filtre par personne assignée.
- États de chargement, d'erreur et de liste vide.
- Utilisation possible sur mobile.
- Glisser-déposer au clavier, avec annonces pour les lecteurs d'écran.

### API

- Liste, création, consultation, modification et suppression des tâches.
- Trois statuts : `TODO`, `IN_PROGRESS`, `DONE`.
- Trois priorités : `LOW`, `MEDIUM`, `HIGH`.
- Assignation à un utilisateur, ou à personne.
- Filtres par statut et par personne assignée, recherche par titre.
- Validation des données et erreurs HTTP claires.
- CORS activé pour le frontend.

## API

Base URL : `http://localhost:4000/api`

| Méthode  | Route        | Rôle                          |
| -------- | ------------ | ----------------------------- |
| `GET`    | `/health`    | Vérifier que l'API fonctionne |
| `GET`    | `/users`     | Liste des utilisateurs        |
| `GET`    | `/tasks`     | Liste des tâches              |
| `GET`    | `/tasks/:id` | Détail d'une tâche            |
| `POST`   | `/tasks`     | Créer une tâche               |
| `PATCH`  | `/tasks/:id` | Modifier une tâche            |
| `DELETE` | `/tasks/:id` | Supprimer une tâche           |

`GET /tasks` accepte trois filtres optionnels : `status`, `assigneeId` et `search`.

Quelques règles :

- Le titre est obligatoire : 1 à 120 caractères après suppression des espaces.
- La description est optionnelle : 1000 caractères maximum.
- Une tâche peut être assignée à un utilisateur existant, ou à personne.
- Un `PATCH` vide renvoie `400`.
- Une tâche inconnue renvoie `404`.
- Toutes les erreurs ont le même format : `{ statusCode, message, error, path, timestamp }`.

## Organisation du projet

```text
apps/
├── api/       API NestJS (routes, validation, Prisma, tests)
└── web/       Interface Next.js (composants, store Zustand, styles)
packages/
└── shared/    Types et constantes partagés entre l'API et le web
```

Quelques fichiers importants :

- `apps/api/prisma/schema.prisma` : modèles `User` et `Task`.
- `apps/api/src/modules/tasks` : logique des tâches.
- `apps/web/src/stores/task-store.ts` : état et actions Zustand.
- `apps/web/src/components/board` : tableau, colonnes, cartes et modales.
- `packages/shared/src/contracts` : types communs.

## Choix techniques

- **Monorepo avec npm workspaces** : une seule installation, un seul lockfile, et des types
  partagés entre l'API et le frontend.
- **SQLite + Prisma** : aucun service externe à installer. Le passage à PostgreSQL reste simple.
- **Statut et priorité en texte** : SQLite ne gère pas les enums Prisma. Les valeurs sont définies
  dans `packages/shared` et validées avec `class-validator`.
- **Une seule route `PATCH /tasks/:id`** pour toutes les modifications partielles : le frontend
  l'utilise aussi pour changer le statut ou la personne assignée.
- **Zustand pour l'état** : les tâches, les utilisateurs, les filtres et les modales sont dans un
  store typé. Les tâches filtrées sont calculées avec un sélecteur, pas stockées en double.
- **Mise à jour optimiste** : le statut change immédiatement dans l'interface, puis revient à
  l'ancienne valeur si l'API renvoie une erreur.
- **Filtres côté client** : la recherche et le filtre par personne sont instantanés. L'API propose
  aussi ses propres filtres.
- **Tailwind CSS** : mise en page rapide et responsive, sans gros fichier CSS.
- **`@dnd-kit`** : glisser-déposer entre colonnes, avec une alternative au clavier.

## Tests

```bash
npm test          # 16 tests API + 18 tests web
npm run test:e2e  # 8 tests e2e sur l'API
```

Les tests API couvrent les services, la validation et les routes avec Supertest.
Les tests web couvrent le store Zustand, le composant `Board`, les filtres et le glisser-déposer.

## Temps passé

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

## Ce que je ferais avec plus de temps

- Ajouter le réordonnancement des cartes dans une même colonne.
- Garder les filtres dans l'URL ou dans le `localStorage`.
- Ajouter Swagger pour documenter l'API.
- Ajouter un `docker-compose.yml` pour tout lancer en une commande.
- Compléter les tests avec un parcours navigateur de bout en bout.

## Ce qui n'est pas inclus

- Authentification et gestion des comptes.
- Synchronisation en temps réel entre plusieurs utilisateurs.
- Pagination ou tri côté API.

## Usage de l'IA

J'ai utilisé un assistant IA pour accélérer l'écriture, la relecture et la documentation. J'ai
vérifié et testé le code, les choix techniques et les comportements importants (validation,
rollback, gestion des erreurs). Chaque partie peut être expliquée en entretien.
