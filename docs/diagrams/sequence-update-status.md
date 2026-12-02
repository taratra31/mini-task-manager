# Séquence — Changement de statut (optimistic update + rollback)

Parcours nominal : clic → mise à jour immédiate du store → `PATCH /api/tasks/:id` → confirmation serveur.
Parcours d'échec : validation, tâche absente (`404`), erreur serveur (`5xx`) ou réseau → restauration du statut précédent et message d'erreur.

```mermaid
sequenceDiagram
    autonumber
    actor U as Membre de l'équipe
    participant Card as TaskCard / boutons ← →
    participant Store as Zustand store
    participant Sel as Sélecteurs dérivés
    participant Client as lib/api.ts
    participant Ctrl as TasksController
    participant Pipe as ValidationPipe
    participant Service as TasksService
    participant Prisma as PrismaService
    participant DB as SQLite / PostgreSQL

    U->>Card: Clique sur → (ou choisit un statut)
    Card->>Store: moveTask(taskId, DONE)
    Store->>Store: previousStatus = task.status
    Store->>Store: task.status = DONE (mutation immuable, optimiste)
    Store-->>Sel: nouvel état
    Sel-->>U: Carte déplacée et compteurs recalculés immédiatement
    Note over Store: L'UI est déjà à jour, aucun appel bloquant

    Store->>Client: PATCH /api/tasks/:id (status=DONE)
    Client->>Ctrl: PATCH /api/tasks/:id
    Ctrl->>Pipe: Validation du DTO (TaskStatus)
    alt DTO invalide
        Pipe-->>Ctrl: BadRequestException
        Ctrl-->>Client: 400 + message
        Client-->>Store: throw ApiError
        Store->>Store: task.status = previousStatus (rollback)
        Store->>Store: error = "Impossible de changer le statut"
        Store-->>Sel: ancien état restauré
        Sel-->>U: Carte revenue dans sa colonne + message d'erreur
    else DTO valide
        Ctrl->>Service: update(id, status)
        Service->>Prisma: task.update(where id, data status)
        Prisma->>DB: UPDATE task SET status = DONE WHERE id = ...
        alt Tâche introuvable (P2025) ou erreur base
            DB-->>Prisma: 0 ligne ou exception
            Prisma-->>Service: P2025 ou exception
            Service-->>Ctrl: NotFoundException ou exception
            Ctrl-->>Client: 404 / 5xx + message
            Client-->>Store: throw ApiError
            Store->>Store: task.status = previousStatus (rollback)
            Store->>Store: error = "Impossible de changer le statut"
            Store-->>Sel: ancien état restauré
            Sel-->>U: Carte revenue dans sa colonne + message d'erreur
        else Mise à jour réussie
            DB-->>Prisma: ligne mise à jour
            Prisma-->>Service: Task
            Service-->>Ctrl: Task
            Ctrl-->>Client: 200 OK + Task
            Client-->>Store: Task (source de vérité)
            Store->>Store: remplace la tâche par la réponse serveur
            Store-->>Sel: état confirmé
            Sel-->>U: Carte stable, aucune erreur
        end
    end
    Note over Client,Store: Erreur réseau → même rollback via le catch de l'action
```

## Choix et justifications

| Choix                                                | Justification                                                                                                                                                                                                         |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mise à jour locale **avant** l'appel                 | Exigence explicite du sujet : « le changement de statut est optimiste : l'interface se met à jour tout de suite ».                                                                                                    |
| Sauvegarde de `previousStatus`                       | Seule information nécessaire au rollback. Restaurer toute la tâche est inutile ici, car seule la propriété `status` a été modifiée.                                                                                   |
| Mutation immuable (`map` + copie)                    | Déclenche le rendu React et garde un historique cohérent ; les sélecteurs recalculent colonnes et compteurs sans duplication d'état.                                                                                  |
| Rollback sur **toute** erreur (4xx, 5xx, réseau)     | L'interface ne doit jamais afficher un état que le serveur n'a pas accepté. Le rollback couvre aussi une tâche supprimée entre-temps (`404`).                                                                         |
| Remplacement par la réponse serveur en cas de succès | Le serveur reste la source de vérité (`updatedAt`, normalisations éventuelles) ; évite une divergence silencieuse.                                                                                                    |
| `200` + `Task` (pas `204`)                           | Le store a besoin de l'état confirmé pour remplacer l'optimiste. Un `204` forcerait un re-fetch ou une reconstruction locale.                                                                                         |
| Message d'erreur non bloquant                        | Un bandeau/toast suffit ; la modale n'est pas concernée par un changement de statut.                                                                                                                                  |
| Un seul `PATCH` en vol par tâche                     | Garde d'implémentation : les clics répétés pendant la requête sont ignorés pour éviter qu'un rollback tardif n'écrase une action plus récente. Ce n'est pas une fonctionnalité, uniquement une garantie de cohérence. |

## Cohérence

- `TODO`, `IN_PROGRESS`, `DONE` identiques à `database-erd.md` et `use-case.md`.
- Route `PATCH /api/tasks/:id` et corps `status=DONE` identiques au contrat de `architecture.md`.
- L'action `moveTask` fait partie des actions typées exigées par le sujet ; `assignTask` suit le même transport (`PATCH` partiel) sans être optimiste, le sujet ne l'exigeant pas.
- Le rollback n'apparaît que dans la branche d'échec : le succès et l'échec sont des branches exclusives.
