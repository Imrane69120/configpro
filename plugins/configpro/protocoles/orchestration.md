# Orchestration, une session qui coordonne et des agents qui exécutent

Lis ce fichier quand un chantier dépasse une seule tâche. Pour une tâche simple, une session suffit.

## Les rôles

- **La session principale** comprend la demande, découpe, délègue et vérifie. Elle ne modifie pas un fichier qu'un autre agent modifie.
- **Un sous-agent** fait une tâche courte et bornée : chercher, lire, relire, capturer. Il part d'un contexte vierge et rend un résumé.
- **Une session indépendante** est une autre conversation Claude Code, ouverte à part. Elle porte un chantier long que tu veux suivre, corriger et reprendre.

## Sous-agent ou session indépendante

| Besoin | Choix |
|---|---|
| Chercher un fichier, lire une doc, relire un diff | Sous-agent |
| Une critique visuelle, une revue adverse | Sous-agent neuf, sans outil d'écriture |
| Un chantier de plus d'une heure, ou à reprendre demain | Session indépendante |
| Corriger tes réglages globaux (`~/.claude`) | Session indépendante, ouverte hors de tout projet |
| Un regard vraiment neuf sur une décision | Session indépendante, avec un brief riche |

Un sous-agent sans contexte devine. Pour corriger ta config ou juger une décision, ouvre une vraie session à part. Donne-lui un brief riche : la demande mot pour mot, ce qui a déjà été essayé, les fichiers à lire, ce qui est exclu.

## Le bon modèle au bon poste

| Tâche | Modèle | Effort |
|---|---|---|
| Chercher, lire, résumer | `haiku` | bas ou moyen |
| Tâche répétitive et cadrée (captures, retouches CSS, script court) | `sonnet` | moyen ou haut |
| Logique difficile, architecture, revue large | `opus` | haut |
| Revue adverse, critique visuelle, choix de goût | `opus` | très haut |

- Fixe le modèle dans chaque agent (`model:` et `effort:` dans le fichier de `~/.claude/agents/`), sinon il prend celui de la session.
- Deux gros modèles en parallèle au plus. Au-delà, passe en `sonnet`.
- Regarde ton quota avant de lancer plusieurs agents (`/usage` dans Claude Code). Au-delà de 75 %, passe l'exécution en `sonnet`.
- Forfait Pro : un sous-agent à la fois, et pas de revue sur un petit changement.

## Le brief d'un agent, en 4 points

1. La demande exacte de l'utilisateur, mot pour mot.
2. Les fichiers permis, et ce qui est hors périmètre.
3. La commande qui prouve que c'est fini.
4. Le format du retour, court.

Un brief sans ces 4 points donne un agent qui devine. Ne lui donne pas ta conclusion : donne-lui la question et les faits. Un agent à qui tu donnes ton hypothèse a tendance à la confirmer.

## Écrire à plusieurs sans se marcher dessus

- Un seul agent écrit dans un périmètre donné. Deux agents ne touchent jamais le même fichier en même temps.
- Deux agents qui écrivent en parallèle travaillent chacun dans sa copie isolée du dépôt (un worktree Git, option `isolation: worktree`).
- La session principale fusionne, puis relance les tests.

## La revue

- Changement à risque (connexion, mots de passe, données, paiement, envoi d'un message) : une seule revue adverse par zone, par un agent neuf sans outil d'écriture.
- Il reçoit la demande et le diff, jamais l'avis de l'auteur.
- L'auteur corrige ce qui touche la justesse ou la demande. Il signale le reste.
- Après correction : une seule relecture, avec le diff de la correction. Pas de troisième tour.

## La preuve

- Une preuve est une exécution réelle : commande lancée, page rendue, capture relue. Un avis n'est pas une preuve.
- Vérifie toi-même les preuves qu'un agent te rend. Un agent peut se tromper avec assurance.
- Arrête un agent muet depuis 30 minutes. Relance-le avec un brief plus étroit.

## Où garder le travail

- Un dossier temporaire (`/tmp`) se vide au redémarrage de l'ordinateur. Garde brouillons, scripts et captures d'un chantier dans un dossier durable du projet.
- Un chantier long garde un seul fichier `PASSATION.md` à la racine du projet. Chaque mise à jour remplace la précédente.

```
- Demande (mot pour mot) :
- Dossier, branche, dernier commit testé :
- Agents lancés (lequel, sur quoi, état) :
- Preuves déjà obtenues (quoi, sur quel commit) :
- Prochaine action :
```

Une nouvelle session lit ce fichier d'abord, vérifie ses faits par commande, puis continue.
