---
name: sauvegarder
description: Sauvegarde le travail en cours sur la branche dev, l'envoie sur GitHub et donne l'adresse de la preview Vercel.
disable-model-invocation: true
---

Tu sauvegardes le travail de l'élève. Parle en français simple.

1. Lance `git branch --show-current`. Si la branche n'est pas `dev`, dis-le et propose `git switch dev` : le travail en cours suit s'il n'y a pas de conflit. Ne sauvegarde jamais sur `main`.
2. Lance `git status --short`. S'il n'y a rien, dis-le et arrête-toi.
3. Lance `git add -A`. Si un garde-fou refuse (un fichier de clés), explique son message et arrête-toi.
4. Écris le message de commit : une ligne en français, au présent, qui dit l'effet pour l'utilisateur (« Ajoute un titre aux notes »). Lance `git commit -m "<message>"`.
5. Lance `git push -u origin dev`. S'il n'y a pas de remote `origin`, aide l'élève à créer le repo GitHub (`gh repo create` si `gh` est installé et connecté, sinon sur github.com), puis recommence.
6. Attends la fin du déploiement Vercel de ce commit (`vercel ls`, ou le statut du commit sur GitHub) et donne l'adresse de la preview.
7. Résume en deux phrases : ce qui est sauvegardé, et où voir la preview.
