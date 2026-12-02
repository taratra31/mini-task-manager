# Séquence — Création d'une tâche

Parcours nominal : formulaire → validation client → store → `POST /api/tasks` → validation serveur → Prisma → `201` → ajout dans le store.
Parcours d'erreur : validation client (aucun appel réseau) ou erreur serveur (`400`) → message affiché, modale conservée, aucun ajout local.

```mermaid
sequenceDiagram
    autonumber
    actor U as Membre de l'équipe
    participant Modal as TaskFormModal
    participant Store as Zustand store
    participant Client as lib/api.ts
    participant Ctrl as TasksController
    participant Pipe as ValidationPipe
    participant Service as TasksService
    participant Prisma as PrismaService
    participant DB as SQLite / PostgreSQL

    U->>Modal: Remplit et soumet le formulaire
    Modal->>Modal: Validation client (titre, longueurs, priorité)
    alt Formulaire invalide
        Modal-->>U: Messages d'erreur, aucun appel API
    else Formulaire valide
        Modal->>Store: addTask(dto)
        Store->>Client: POST /api/tasks (JSON)
        Client->>Ctrl: POST /api/tasks
        Ctrl->>Pipe: Validation du DTO (class-validator)
        alt DTO invalide
            Pipe-->>Ctrl: BadRequestException
            Ctrl-->>Client: 400 + message
            Client-->>Store: throw ApiError
            Store-->>Modal: error défini, aucune tâche ajoutée
            Modal-->>U: Erreur lisible, saisie conservée
        else DTO valide
            Ctrl->>Service: create(dto)
            Service->>Service: trim du titre, défauts status=TODO, priority=MEDIUM
            opt assigneeId fourni
                Service->>Prisma: user.findUnique(assigneeId)
                Prisma->>DB: SELECT user
                DB-->>Prisma: user ou null
                Prisma-->>Service: user ou null
            end
            alt assigneeId fourni mais utilisateur inexistant
                Service-->>Ctrl: BadRequestException
                Ctrl-->>Client: 400 + message
                Client-->>Store: throw ApiError
                Store-->>Modal: error défini
                Modal-->>U: Erreur lisible, saisie conservée
            else assigné valide ou aucun assigné
                Service->>Prisma: task.create(data)
                Prisma->>DB: INSERT task
                DB-->>Prisma: ligne créée
                Prisma-->>Service: Task
                Service-->>Ctrl: Task
                Ctrl-->>Client: 201 Created + Task
                Client-->>Store: Task
                Store->>Store: tasks = [task, ...tasks]
                Store-->>Modal: succès
                Modal-->>U: Modale fermée, carte visible
            end
        end
    end
```

## Choix et justifications

| Choix                                      | Justification                                                                                                                                               |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Validation **avant** l'appel API           | Exigence « validation côté client » ; évite un aller-retour inutile et garde la modale réactive.                                                            |
| Pas d'optimistic update à la création      | Le sujet n'exige l'optimisme que pour le changement de statut. Attendre le `201` évite de gérer des identifiants temporaires et un rollback supplémentaire. |
| `201 Created` + entité complète            | Code HTTP exigé, et la réponse contient les valeurs calculées par le serveur (`id`, défauts, `createdAt`) : le store n'invente rien.                        |
| Défauts appliqués côté serveur             | `status=TODO` et `priority=MEDIUM` restent vrais même si un autre client appelle l'API directement.                                                         |
| Existence de l'assigné vérifiée en service | La FK protège l'intégrité, mais une erreur Prisma brute produirait un `500`. Le service renvoie un `400` lisible.                                           |
| `400` et non `404` pour un assigné inconnu | La ressource ciblée est la collection de tâches ; l'assigné est une donnée du corps invalide.                                                               |
| Ajout en tête de liste                     | La tâche nouvellement créée est immédiatement visible ; le tri définitif n'est pas demandé.                                                                 |
| En cas d'échec                             | Le store ne modifie pas `tasks`, expose `error`, la modale reste ouverte avec les données saisies.                                                          |

## Cohérence

- Champs et défauts identiques à `database-erd.md`.
- Route, code `201` et corps alignés avec le contrat REST de `architecture.md`.
- L'action `addTask` fait partie des actions typées exigées par le sujet.
- Les branches d'erreur se terminent sans exécuter la création : le diagramme ne montre jamais un `201` après un `400`.
