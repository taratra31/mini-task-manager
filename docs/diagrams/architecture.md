# Architecture globale — Mini Task Manager

Monorepo npm workspaces existant : `apps/web` (Next.js App Router), `apps/api` (NestJS), `packages/shared` (contrats TypeScript).

```mermaid
flowchart TB
    subgraph Web["apps/web — Next.js 16 App Router (navigateur)"]
        Page["Page unique /<br/>Client Component"]
        UI["Board · Column · TaskCard<br/>TaskFormModal · FiltersBar · états UI"]
        Store["Zustand store<br/>tasks · users · filters · modal<br/>loading · error<br/>fetchTasks · addTask · updateTask<br/>moveTask · assignTask · deleteTask"]
        Selectors["Sélecteurs dérivés<br/>tâches filtrées · compteurs par colonne"]
        ApiClient["lib/api.ts<br/>fetch JSON typé + ApiError"]
    end

    Shared["packages/shared<br/>Task · User · payloads · ApiError<br/>TaskStatus / TaskPriority<br/>(unions + listes as const)"]

    subgraph Api["apps/api — NestJS 12 (ESM, préfixe /api)"]
        Controller["TasksController · UsersController"]
        Pipe["ValidationPipe global<br/>class-validator"]
        Service["TasksService · UsersService<br/>règles métier"]
        PrismaService["PrismaService"]
    end

    Database[("SQLite (développement)<br/>PostgreSQL (production)<br/>via le provider Prisma")]

    Page --> UI
    UI --> Store
    Store --> Selectors
    UI --> Selectors
    Store --> ApiClient
    ApiClient -->|"HTTP JSON · CORS · localhost:4000/api"| Controller
    Controller --> Pipe
    Pipe --> Service
    Service --> PrismaService
    PrismaService --> Database
    Shared -.->|"types (compile-time)"| Page
    Shared -.->|"types (compile-time)"| Controller
```

## Flux de données

1. La page unique est un **Client Component** : toute l'interaction (filtres, modale, changement de statut) est locale.
2. **Zustand est l'unique source de vérité côté client** : `tasks`, `users`, `filters`, `modal`, `loading`, `error`.
3. Les tâches filtrées et les compteurs sont **dérivés par sélecteurs** (`tasks.filter(...)`), jamais stockés en double.
4. Le store appelle `lib/api.ts`, qui centralise l'URL de base (`NEXT_PUBLIC_API_URL`), le `Content-Type` et la conversion des erreurs HTTP en `ApiError`.
5. L'API NestJS expose des contrôleurs fins ; la logique métier (trim, défauts, vérification de l'assigné, 404) vit dans les services ; Prisma isole l'accès aux données.
6. `packages/shared` aligne les types front/back (compile-time uniquement, aucun couplage runtime).

## Contrat REST (conception)

| Méthode | Route            | Corps / query                                                                           | Réponse                                            |
| ------- | ---------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------- |
| GET     | `/api/users`     | —                                                                                       | `200` `User[]`                                     |
| GET     | `/api/tasks`     | `?status=&assigneeId=&search=` (tous optionnels)                                        | `200` `Task[]`                                     |
| GET     | `/api/tasks/:id` | —                                                                                       | `200` `Task`, `400` id invalide, `404` introuvable |
| POST    | `/api/tasks`     | `title` requis ; `description?`, `status?`, `priority?`, `assigneeId?`                  | `201` `Task`, `400` validation                     |
| PATCH   | `/api/tasks/:id` | au moins un champ parmi `title?`, `description?`, `priority?`, `status?`, `assigneeId?` | `200` `Task`, `400`, `404`                         |
| DELETE  | `/api/tasks/:id` | —                                                                                       | `204`, `400` id invalide, `404` introuvable        |

- Un seul `PATCH /api/tasks/:id` porte **toutes** les modifications partielles : les actions de store `moveTask` et `assignTask` sont des intentions UI, mais utilisent le même transport (`{ status }`, respectivement `{ assigneeId }`).
- `assigneeId: null` désassigne la tâche ; `assigneeId` absent ne modifie pas l'assignation.
- `assigneeId` inexistant → `400` (référence invalide), pas `404` : la ressource ciblée par l'URL reste la tâche.
- Le filtre `assigneeId` est une valeur exacte ; sans filtre, les tâches non assignées restent visibles. Aucun filtre « non assignée » n'est ajouté (non demandé).
- `status` et `assigneeId` sont des correspondances exactes ; `search` est un `contains` sur le titre, insensible à la casse avec SQLite.
- Aucune pagination ni tri côté API (bonus non retenus) : `GET /api/tasks` renvoie la liste complète filtrée.

## Configuration et frontières

| Sujet      | Décision                                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ports      | Web `3000`, API `4000`, préfixe global `/api`                                                                                                                                                                         |
| CORS       | `CORS_ORIGIN=http://localhost:3000` (liste séparée par virgules)                                                                                                                                                      |
| Validation | `ValidationPipe` global : `whitelist`, `forbidNonWhitelisted`, `transform` → erreurs `400` lisibles                                                                                                                   |
| Base       | SQLite en développement. Statuts et priorités stockés en chaînes contrôlées (SQLite ne supporte pas les enums Prisma). Passage PostgreSQL = provider + `DATABASE_URL` + migration, sans changement de code applicatif |
| Erreurs    | `ApiError { statusCode, message, error? }` partagé, affiché par le store (`error`)                                                                                                                                    |
| Types      | `packages/shared` compilé (CJS + `.d.ts`) et consommé par les deux apps                                                                                                                                               |
| Rendu      | Pas de SSR ni de Server Component pour le premier chargement (bonus non requis) ; pas d'authentification                                                                                                              |

## Choix et justifications

- **Monorepo** : le sujet l'autorise explicitement et il évite la duplication des types ; c'est aussi la structure déjà en place.
- **Zustand plutôt que React Query/Redux** : imposé par le sujet, et suffisant pour un état unique de board.
- **Un endpoint PATCH unique** : moins de routes, une seule validation, un seul chemin de mise à jour ; les actions distinctes du store gardent la lisibilité côté UI.
- **Services NestJS classiques** : architecture modulaire standard, lisible en entretien et adaptée à 4–6 h ; pas de clean/hexagonale surdimensionnée.
- **Pas de cache ni de persistance client** : les filtres persistés et le cache sont des bonus ; les ajouter introduirait de la complexité non demandée.
- **SQLite** : démarrage sans service externe, suffisant pour le volume du test ; Prisma garde la porte ouverte à PostgreSQL.
