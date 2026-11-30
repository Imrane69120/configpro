# Les prompts configPRO

Copie le bloc qui correspond à ta situation et colle-le dans Claude Code.

## Installer configPRO

```
Installe configPRO Claude sur mon ordinateur.
1. Lance dans le terminal : claude plugin install configpro --marketplace Imrane69120/configpro
   Si l'option --marketplace est refusée, lance plutôt
   claude plugin marketplace add Imrane69120/configpro
   puis claude plugin install configpro@configpro
   Si la commande claude n'existe pas, ne lance rien d'autre : dis-le-moi et donne-moi la marche à suivre.
2. Vérifie avec claude plugin list : configpro, superpowers, vercel et supabase doivent y être.
3. Dis-moi de taper /reload-plugins, puis /configpro:installer.
```

## Démarrer un nouveau projet

Ouvre un dossier vide, puis :

```
/configpro:demarrer
```

## Équiper un projet qui existe déjà

Ouvre le dossier du projet, puis :

```
/configpro:demarrer
```

## Ranger une clé

Copie la clé sur le site (Supabase, Stripe…), puis :

```
copié
```

## Mettre en ligne

```
/configpro:deployer
```

## Mettre à jour configPRO

```
Mets à jour configPRO Claude : lance claude plugin update configpro@configpro, puis dis-moi de taper /reload-plugins.
```

## Désinstaller

```
Désinstalle configPRO Claude.
1. Lance : claude plugin uninstall configpro@configpro
2. Dans le CLAUDE.md de mon dossier Claude, retire le bloc entre <!-- configpro:debut --> et <!-- configpro:fin -->. Montre-moi la différence avant.
3. Dans le settings.json de mon dossier Claude, retire l'entrée extraKnownMarketplaces.configpro et garde le reste. Montre-moi la différence avant.
4. Demande-moi si je garde superpowers, vercel et supabase. Si je dis non, lance claude plugin prune.
```

## Un garde-fou m'a bloqué

```
Un garde-fou vient de bloquer une action. Explique-moi en mots simples ce qu'il a empêché, pourquoi c'était dangereux, et la bonne façon de faire.
```

## Demander de l'aide à la formation

```
Prépare un message d'aide pour la formation : le résultat de claude plugin list, la dernière commande que tu as lancée, le message d'erreur exact (sans aucune clé), et ce que j'essayais de faire, en deux phrases.
```
