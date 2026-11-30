# configPRO Claude

Le kit Claude Code des élèves : une méthode de travail, des garde-fous de sécurité et des commandes en français pour construire une app Next.js + Supabase + Vercel, puis la mettre en ligne, de l'idée à la preuve.

Tu l'installes une fois sur ton ordinateur. Ensuite, il t'accompagne dans tous tes projets.

## Installer en 3 étapes

**Il te faut** : Claude Code (l'app Claude, onglet Code, ou le terminal), Node.js en version LTS ([nodejs.org](https://nodejs.org)) et git.

### Étape 1 : copie ce prompt et colle-le dans Claude Code

```
Installe configPRO Claude sur mon ordinateur.
1. Lance dans le terminal, l'une après l'autre :
   claude plugin marketplace add Imrane69120/configpro
   claude plugin install configpro@configpro
   Si la commande claude n'existe pas, ne lance rien d'autre : dis-le-moi et donne-moi la marche à suivre.
2. Vérifie avec claude plugin list : configpro, superpowers, vercel et supabase doivent y être.
3. Dis-moi de taper /reload-plugins, puis /configpro:installer.
```

### Étape 2 : règle ton ordinateur, une seule fois

Tape `/reload-plugins`, ou ouvre une nouvelle session, puis :

```
/configpro:installer
```

Claude te pose quelques questions et règle tout.

### Étape 3 : dans chaque projet

Ouvre le dossier de ton projet, ou un dossier vide pour un nouveau projet, puis :

```
/configpro:demarrer
```

## Autres façons d'installer

- **En une seule commande**, avec Claude Code 2.1.292 ou plus récent : `claude plugin install configpro --marketplace Imrane69120/configpro`.
- **Dans le terminal**, pendant une session Claude Code : `/plugin install configpro --marketplace Imrane69120/configpro`, puis choisis « Install for you ».
- **Dans l'app Claude** : une fois la marketplace ajoutée par le prompt de l'étape 1, le bouton **+** à côté de la zone de saisie, puis **Add plugins**, montre configPRO.

## Tes commandes

| Quand | Tape | Ce que tu obtiens |
|---|---|---|
| Tu as une idée de produit | `/configpro:grill-me` | Claude t'interroge jusqu'à un plan clair : pour qui, qui paie, combien |
| Tu veux ton cahier des charges | `/configpro:to-spec` | `docs/PRD.md`, une page |
| Tu veux construire | décris ce que tu veux | Claude conçoit, planifie et code, tests compris |
| Tu veux une preuve que ça marche | `/configpro:verify` | PASS, FAIL ou NOT PROVEN, avec des captures |
| Tu as une clé à ranger | copie-la, puis dis « copié » | La clé est rangée sans que Claude la voie |
| Tu veux sauvegarder | `/configpro:sauvegarder` | Ton travail sur GitHub et une adresse de preview |
| Tu veux savoir si c'est sûr | `/configpro:securite` | Une liste ✅/❌ et quoi corriger |
| Tu veux mettre en ligne | `/configpro:deployer` | Vérifications, puis ton site en ligne après ta confirmation |
| Tu ne comprends pas quelque chose | `/configpro:expliquer` | Une explication en français simple |
| La même erreur revient | `/configpro:retro` | Ce qu'il faut changer pour qu'elle ne revienne pas |

## Ce que configPRO fait pour toi, sans que tu le demandes

- **Tes clés ne passent jamais par Claude** : il ne peut ni lire ni écrire tes fichiers de clés, et il refuse de mettre une clé dans le code.
- **Tes tables Supabase sont protégées** : une table sans règles d'accès (RLS) est refusée, avec le modèle à suivre.
- **Rien ne part en ligne par accident** : la mise en ligne passe par une checklist, puis par ta confirmation.
- **Rien ne s'efface pour de bon** : les suppressions définitives et les retours en arrière qui perdent ton travail sont bloqués.
- **Claude prouve avant de dire « fini »** : si tes tests sont rouges, il ne peut pas dire que c'est terminé.
- **Claude te parle simplement** : une réponse pleine de jargon est refusée une fois, et il la réécrit.

## Mettre à jour

C'est automatique : les corrections de la formation arrivent toutes seules. Quand Claude affiche « Plugin updated », tape `/reload-plugins`. Pour forcer une mise à jour, utilise le prompt « Mettre à jour » de [docs/PROMPTS.md](docs/PROMPTS.md).

## Désinstaller

Utilise le prompt « Désinstaller » de [docs/PROMPTS.md](docs/PROMPTS.md).

## Problèmes fréquents

- **« La commande claude est introuvable »** : l'app Claude ne l'installe pas toute seule. Installe Claude Code en suivant la page officielle [code.claude.com/docs/en/setup](https://code.claude.com/docs/en/setup), puis recolle le prompt de l'étape 1.
- **Les commandes `/configpro:` n'apparaissent pas** : tape `/reload-plugins`, ou ouvre une nouvelle session.
- **Un garde-fou a bloqué une action** : c'est voulu. Dis « explique-moi ce blocage » : Claude t'explique pourquoi et la bonne façon de faire.
- **« Le presse-papier est vide »** : recopie la clé sur le site, puis redis « copié ».

Tous les prompts utiles sont dans [docs/PROMPTS.md](docs/PROMPTS.md).

## Bonus orchestration

La fiche pour faire travailler plusieurs sessions Claude Code en parallèle. Une session principale découpe le chantier, lance les agents, vérifie leur travail et fusionne. Chaque règle vient de vrais chantiers, de 6 à 92 agents chacun.

- [Lire la fiche en ligne](https://claude.ai/artifact/GHXaRVBmAzz7myrb3ha9wA)
- [La fiche en fichier](docs/bonus/orchestration-multi-sessions.html), à télécharger puis à ouvrir dans ton navigateur

![Le schéma d’ensemble, du déclencheur à toi](docs/bonus/captures/0-schema-ensemble.png)

![Session, sous-agent, fil](docs/bonus/captures/1-session-sous-agent-fil.png)

![Où faire tourner l’orchestration](docs/bonus/captures/2-ou-faire-tourner.png)

![Avant de relancer, classe chaque fil](docs/bonus/captures/3-classer-chaque-fil.png)

## Licence

MIT. `grill-me` et `to-spec` sont adaptés de [mattpocock/skills](https://github.com/mattpocock/skills) (MIT).
