---
name: expliquer
description: Explique en français simple, sans jargon, le dernier changement, un fichier, une erreur ou le message d'un garde-fou. À utiliser quand l'élève dit « explique », « je comprends pas », « c'est quoi ce message », ou colle une erreur.
argument-hint: "[fichier, erreur, ou rien pour le dernier changement]"
---

L'élève n'est pas développeur. Explique comme à quelqu'un d'intelligent qui ne code pas.

Quoi expliquer : $ARGUMENTS. Si c'est vide, explique le dernier changement : `git diff HEAD --stat`, puis le détail utile.

Forme :
- Commence par l'effet pour l'utilisateur de l'app, en une phrase.
- Puis 3 à 5 puces courtes : ce qui se passe, dans l'ordre.
- Définis un mot technique entre parenthèses à sa première apparition, ou remplace-le par un mot simple.
- Pour une erreur : ce qui a échoué, la cause probable, ce que tu proposes. Ne lance pas la correction sans son accord.
- Pour un garde-fou : ce qu'il a empêché, pourquoi c'était dangereux, et la bonne façon de faire.
- Termine par une question seulement s'il a quelque chose à choisir.
