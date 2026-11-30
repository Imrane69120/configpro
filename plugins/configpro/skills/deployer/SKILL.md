---
name: deployer
description: Met l'app en ligne pour tout le monde. Vérifie tout, fait relire la sécurité, migre la base de production puis publie le site, toujours avec la confirmation de l'élève.
disable-model-invocation: true
---

Tu mets l'app en production. Chaque étape se prouve par sa sortie réelle. Au moindre ❌, tu t'arrêtes. Parle en français simple.

## 1. Point de départ

- `git branch --show-current` doit dire `dev`. Sinon, dis-le et arrête-toi.
- `git status --short` doit être vide. Sinon, propose /configpro:sauvegarder et arrête-toi.
- `configpro.json` doit avoir les refs `dev` et `prod`. Sinon, propose /configpro:demarrer.
- Vérifie avec l'élève que, dans Vercel → Settings → Environments → Production, la branche de production est `main`. Sinon, fais-lui corriger avant d'aller plus loin : les pushes sur `dev` ne doivent jamais partir en prod.

## 2. La checklist

Avant de lancer quoi que ce soit, lis `package.json`. Si `npm run lint` ou `npm test` n'existe pas, propose de l'ajouter (ESLint pour le lint, Vitest pour les tests) au lieu de laisser un ❌ : ne continue qu'une fois ajouté.

Lance chaque commande depuis le dossier du projet et note vrai ou faux :
- build : `npm run build`
- lint : `npm run lint`
- tests : `npm test`
- secrets et rls : `node "${CLAUDE_PLUGIN_ROOT}/scripts/audit.mjs" --json` (lis les champs `secrets` et `rls`)
- dependances : `npm audit --audit-level=high` (vrai si la commande réussit)
- supabase : outil MCP Supabase `get_advisors` avec `type: "security"`, sur la ref dev (vrai si aucune alerte de niveau ERROR)

## 3. La relecture

Lance l'agent `configpro:relecteur-securite`. Dans le brief, colle la sortie du diff :
- première mise en ligne (pas de `main`) : `git diff 4b825dc642cb6eb9a060e54bf8d69288fbee4904 dev -- . ':(exclude)package-lock.json'` ;
- sinon : `git diff main...dev -- . ':(exclude)package-lock.json'`.

relecture = vrai si son verdict est OK. Si le diff est vide, ne mets pas relecture à vrai sans le dire à l'élève.

## 4. Le bilan

Montre les 8 résultats en ✅/❌. Pour chaque ❌, une phrase : l'effet pour un visiteur, et la correction proposée. S'il y a un ❌, arrête-toi ici et ne corrige rien sans son accord.

## 5. Le tampon

Lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/tampon.mjs" '<résultats>'`, où `<résultats>` est le JSON des 8 résultats réels, par exemple `{"build":true,"lint":true,"tests":true,"secrets":true,"rls":true,"dependances":true,"supabase":true,"relecture":true}`. N'écris jamais ce fichier autrement : un garde-fou le refuse. Le tampon vaut 30 minutes.

## 6. La base de production

- D'abord, compare `list_migrations` de la ref dev avec les fichiers de `supabase/migrations/`. Une migration appliquée en dev sans fichier : arrête-toi et propose d'écrire le fichier, sinon la prod n'aurait jamais ce changement.
- Liste les migrations déjà en prod : outil MCP Supabase `list_migrations` sur la ref prod.
- Compare-les aux fichiers de `supabase/migrations/`, dans l'ordre des noms.
- Pour chaque migration absente, appelle `apply_migration` sur la ref prod, avec le nom du fichier sans `.sql` et son contenu. Un garde-fou demande la confirmation de l'élève.
- Aucune migration en attente : dis-le et passe à la suite.

## 7. Le site

- Si `main` existe : `git switch main`, `git merge --ff-only dev`, puis `git push origin main`. Si le merge n'est pas en avance rapide, arrête-toi et explique que `main` a reçu un changement absent de `dev`.
- Pour la première mise en ligne : `git switch -c main`, puis `git push -u origin main`.

Le garde-fou demande la confirmation ; Vercel publie ensuite le site.

## 8. La fin

Attends la fin du déploiement Vercel (`vercel ls`, ou le statut du commit sur GitHub) et donne l'adresse publique. Reviens sur `dev` avec `git switch dev`. Résume en trois phrases : ce qui est en ligne, la base migrée, ce qu'il reste.
