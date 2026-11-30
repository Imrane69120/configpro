# La rétro, chaque erreur rend le harness plus solide

Une rétro est un bilan de session. Le but n'est pas de juger l'agent. Le but est de changer son environnement pour que l'erreur ne revienne pas.

## Quand la faire

- À la fin d'un chantier, ou d'une journée de travail.
- Dès que tu corriges l'agent deux fois sur la même chose.
- Après un fini qui ne l'était pas.

## Comment

Tape la commande, puis lis les propositions classées de la plus grave à la moins grave :

```
/retro
```

Le skill relit la session et cherche dans sept familles : trouver les fichiers, contrôles automatiques, règles de relecture, règles trop longues, outils trop coûteux, consignes sans effet, information qui manquait à l'agent.

## Où ranger chaque leçon

Prends la première ligne qui marche.

| La leçon est | Elle va dans |
|---|---|
| Détectable par une machine (un motif, un mot, un fichier touché) | Un hook ou un test. C'est le plus solide. |
| Une préférence ou une correction de ta part | Une fiche de mémoire, avec tes mots, la date et la raison. |
| Une règle valable dans tous tes projets | Une ligne du `CLAUDE.md` global. |
| Un détail long ou rare (un outil, un piège, un coût) | Un fichier de références, appelé par une ligne du `CLAUDE.md`. |
| Une procédure que tu répètes | Un skill. |
| Une règle valable pour un seul projet | Le `CLAUDE.md` du projet. |

## Le prompt de fin de rétro

```
Applique les propositions de la rétro que j'ai validées, une par une.
Pour un contrôle : écris d'abord son test avec le cas réel de cette session, montre qu'il refuse, puis branche-le.
Pour une règle : une ligne, une idée, dans le bon fichier. Retire une ancienne règle si elle fait doublon.
Montre-moi la liste des fichiers changés et la preuve de chaque contrôle.
```

## Garder les règles courtes

- Le `CLAUDE.md` global reste sous 120 lignes. Au-delà, l'agent suit moins bien chaque règle.
- Une règle qui n'a jamais changé le comportement de l'agent se retire.
- Une règle que l'agent oublie souvent devient un contrôle automatique.
- Si tu utilises plusieurs agents (Claude, Codex, un autre), garde une seule source de règles et recopie-la dans chaque outil. Une règle écrite deux fois finit par diverger.
