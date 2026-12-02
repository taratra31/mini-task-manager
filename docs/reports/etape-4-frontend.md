# Étape 4 — Frontend Kanban

## Objectif

Construire l'interface Next.js du Mini Task Manager, connectée à l'API NestJS existante, avec
Tailwind CSS et Zustand, puis la valider par des tests et un parcours réel dans le navigateur.

## Fonctionnalités livrées

- Tableau Kanban à 3 colonnes : **À faire**, **En cours**, **Terminé**, avec compteur par colonne.
- Cartes : titre, priorité, description, personne assignée.
- Création et modification via une modale (titre, description, priorité, assignation).
- Suppression avec confirmation explicite.
- Changement de statut par **glisser-déposer** entre colonnes ou par boutons ←/→, avec mise à jour
  optimiste et rollback. Le glisser-déposer est également utilisable au clavier
  (Espace/Entrée + flèches) avec annonces lecteur d'écran.
- Assignation rapide depuis chaque carte.
- Recherche par titre et filtre par personne assignée (côté client).
- États de chargement (skeleton), d'erreur (bouton _Réessayer_) et vides.
- Interface responsive mobile/desktop, design SaaS sobre, textes en français.

## Architecture

```text
apps/web/src/
├── app/                     # layout, page, styles Tailwind v4
├── components/
│   ├── board/               # Board, BoardColumn, TaskCard, FiltersBar, modales
│   └── ui/                  # Button, Badge, Avatar, Modal, Field, ErrorAlert…
├── constants/               # libellés/styles statuts et priorités
├── hooks/                   # useBoardData (chargement initial)
├── lib/                     # api.ts, task-form.ts, drag-and-drop.ts, utils.ts, env.ts
├── stores/                  # task-store.ts + tests
└── types/                   # types frontend-only
```

### Store Zustand

État : `tasks`, `users`, `loadState`, `error`, `filters`, `dialog`, `pendingMoves`,
`pendingAssignments`.

Actions : `fetchTasks`, `fetchUsers`, `addTask`, `updateTask`, `moveTask`, `assignTask`,
`deleteTask`, plus les actions de filtres et de dialogues.

- `moveTask` applique le statut immédiatement, remplace la tâche par la réponse serveur en cas de
  succès, et restaure le statut précédent avec un message français en cas d'échec.
- Les colonnes et les résultats filtrés sont **dérivés** par sélecteurs (pas de duplication d'état).
- Un seul déplacement ou une seule assignation en vol par tâche.

### Client API et validation

- `tasksApi` / `usersApi` typés à partir de `@kanban/shared`.
- `ApiClientError` conserve le statut HTTP ; les erreurs 400/404/5xx et les pannes réseau sont
  traduites en messages courts et actionnables.
- `validateTaskForm` applique les règles du backend : titre requis (1–120 après trim), description
  ≤ 1000 (vide → `null`), priorité valide, assignation optionnelle.

### Glisser-déposer

- `Board` fournit un `DndContext` (`PointerSensor` avec seuil de 6 px + `KeyboardSensor`) et un
  `DragOverlay` pour l'aperçu.
- Chaque carte est une source `useDraggable` (poignée dédiée) et chaque colonne une cible
  `useDroppable`.
- Le dépôt délègue à `moveTask` : même mise à jour optimiste, même rollback que les boutons.
- Les annonces ARIA décrivent la prise, le survol et le dépôt ; la carte source reste en place avec
  un style atténué pendant le glissement.

### Accessibilité

Modales `role="dialog"` avec `aria-modal`, fermeture par Échap/backdrop, verrouillage du scroll,
libellés ARIA sur les actions, focus visible, glisser-déposer clavier avec annonces.

## Tests et vérifications

| Vérification             | Résultat                                     |
| ------------------------ | -------------------------------------------- |
| `npm run format:check`   | OK                                           |
| `npm run lint`           | OK (API + Web + Shared)                      |
| `npm run typecheck`      | OK (API + Web + Shared)                      |
| `npm run build`          | OK (shared → API → Web, 3 routes statiques)  |
| `npm test` — API         | 16 tests, 3 suites                           |
| `npm test` — Web         | 18 tests, 4 suites                           |
| `npm run test:e2e` (API) | 8 tests (vérifié à l'étape 3, API inchangée) |
| Parcours navigateur réel | OK, aucune erreur console                    |

Tests Web ajoutés :

- `stores/task-store.test.ts` : chargement, erreur, création, assignation, suppression, filtres,
  déplacement optimiste et **rollback**.
- `components/board/Board.test.tsx` : colonnes/compteurs, contenu des cartes, recherche, filtre,
  état vide, validation client du formulaire.
- `lib/drag-and-drop.test.ts` : colonne cible valide, dépôt sur la même colonne, cible inconnue ou
  hors colonne.

## Validation de l'intégration réelle

Parcours effectué dans le navigateur sur `http://localhost:3000`, avec l'API sur
`http://localhost:4000/api` :

1. Création d'une tâche avec description, priorité haute et assignation à Bob Durand.
2. Déplacement **À faire → En cours → Terminé**.
3. Modification du titre et de la priorité (haute → basse).
4. Recherche par titre et filtre par personne assignée.
5. Réassignation rapide à Chloé Bernard depuis la carte.
6. Suppression avec confirmation.
7. Glisser-déposer au pointeur entre colonnes, avec persistance vérifiée côté API, puis remise dans
   sa colonne d'origine. Test également au clavier (Espace, flèches, Entrée) avec annonces lecteur
   d'écran. Aucune erreur console.

La tâche de vérification a ensuite été supprimée. La tâche déjà présente dans la base de
développement a été déplacée puis remise dans sa colonne d'origine au moment du test. État final :
1 tâche, 3 utilisateurs.

## Limites assumées

- Pas de réordonnancement manuel des cartes à l'intérieur d'une colonne (le glisser-déposer sert au
  changement de statut).
- Filtres appliqués côté client ; les filtres API existent mais ne sont pas utilisés par le web.
- Pas d'authentification, de gestion des utilisateurs ni de notifications temps réel.
- Le dépôt Git a été initialisé après cette étape et publié sur GitHub :
  https://github.com/taratra31/mini-task-manager.

## Prochaine étape

Étape validée. Le projet complet est publié sur GitHub.
