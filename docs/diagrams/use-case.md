# Cas d'utilisation — Mini Task Manager

**Source** : `test-technique-candidat.pdf` (périmètre fonctionnel de la partie 1 et 2).
**Acteur unique** : un membre de l'équipe. Pas d'authentification, pas d'écran de gestion des utilisateurs.

```mermaid
flowchart LR
    Actor(["Membre de l'équipe"])

    subgraph System["Mini Task Manager"]
        direction TB
        UC1(["Consulter le tableau Kanban"])
        UC2(["Consulter la liste des membres"])
        UC3(["Consulter le détail d'une tâche"])
        UC4(["Créer une tâche"])
        UC5(["Modifier une tâche"])
        UC6(["Supprimer une tâche"])
        UC7(["Changer le statut d'une tâche"])
        UC8(["Assigner ou désassigner une tâche"])
        UC9(["Rechercher les tâches par titre"])
        UC10(["Filtrer par statut et par personne assignée"])
        UC11(["Voir les compteurs, l'état de chargement, d'erreur et de liste vide"])
    end

    Actor --> UC1
    Actor --> UC2
    Actor --> UC3
    Actor --> UC4
    Actor --> UC5
    Actor --> UC6
    Actor --> UC7
    Actor --> UC8
    Actor --> UC9
    Actor --> UC10
    Actor --> UC11

    UC4 -.->|"include : validation client"| VALID(["Valider les champs du formulaire"])
    UC5 -.->|"include : validation client"| VALID
    UC6 -.->|"include : confirmation"| CONFIRM(["Confirmer la suppression"])
    UC8 -.->|"include : choix"| CHOOSE(["Choisir un membre ou « Aucun »"])
```

## Choix et justifications

| Élément                                 | Justification                                                                                                                                               |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Un seul acteur                          | Le sujet exclut explicitement l'authentification et la gestion des utilisateurs. Les « membres » sont des données seedées, pas des acteurs du système.      |
| « Consulter la liste des membres »      | Nécessaire au formulaire d'assignation et au filtre par personne (`GET /api/users`).                                                                        |
| « Consulter le détail d'une tâche »     | Exigence de l'API (`consulter`). L'UI mono-page réutilise les données déjà chargées dans le store ; aucune page détail n'est ajoutée.                       |
| « Assigner ou désassigner »             | Une tâche peut être assignée à un utilisateur **ou à personne** : le cas « Aucun » est donc un cas d'utilisation de premier ordre, pas une option cachée.   |
| `<<include>>` validation / confirmation | Règles obligatoires du sujet (validation client, suppression avec confirmation). Ce sont des comportements inclus, pas des fonctionnalités supplémentaires. |
| Pas de cas « Gérer les utilisateurs »   | Hors périmètre : les utilisateurs sont en lecture seule.                                                                                                    |

## Statuts et priorités (référentiel commun)

- Statuts : `TODO` (« À faire »), `IN_PROGRESS` (« En cours »), `DONE` (« Terminé »).
- Priorités : `LOW`, `MEDIUM`, `HIGH` (badge sur la carte).

Le changement de statut est **optimiste** côté UI et se replie en cas d'échec API : ce mécanisme est décrit dans `sequence-update-status.md`, il ne constitue pas un cas d'utilisation distinct.

## Hors périmètre (bonus non retenus)

Glisser-déposer (implémenté depuis comme bonus accessible), persistance des filtres,
docker-compose, Swagger, pagination/tri API, Server Component pour le premier chargement. Aucun
n'est requis par le sujet.
