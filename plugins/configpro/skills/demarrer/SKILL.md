---
name: demarrer
description: Équipe le projet ouvert pour configPRO, qu'il soit nouveau ou existant. Crée l'app si le dossier est vide, pose les fichiers de sécurité, relie Supabase et Vercel, range les clés et fait le premier push sur dev.
disable-model-invocation: true
---

Tu équipes le projet ouvert pour configPRO. Parle en français simple, une étape à la fois. Dis en une phrase ce que tu fais avant chaque étape. Quand l'élève doit agir sur un site, donne-lui exactement où cliquer, puis attends qu'il ait fini.

Les modèles sont dans `${CLAUDE_PLUGIN_ROOT}/modeles/`. Le script des clés est `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs"`.

## 1. L'ordinateur est-il réglé ?

Cherche `<!-- configpro:debut -->` dans le `CLAUDE.md` du dossier de Claude (`~/.claude`, ou `CLAUDE_CONFIG_DIR`). Absent : dis « Lance d'abord /configpro:installer, une seule fois sur cet ordinateur. » et arrête-toi.

## 2. L'app

- **Dossier vide** : propose de créer l'app, puis, avec son oui, lance `npx create-next-app@latest . --ts --tailwind --eslint --app --use-npm --yes`. Branche Supabase côté serveur et navigateur en suivant la doc officielle de `@supabase/ssr` pour la version installée (le skill supabase t'aide). Ajoute Vitest avec un premier test, et un script `test` dans `package.json`.
- **Dossier existant** : vérifie que `package.json` dépend de `next`. Sinon, dis ce que configPRO ne couvrira pas (la RLS, la mise en prod) et continue avec le reste.

## 3. Les fichiers de sécurité (sans rien écraser)

- `configpro.json` ← `${CLAUDE_PLUGIN_ROOT}/modeles/configpro.json`, s'il manque.
- `.env.example` ← `${CLAUDE_PLUGIN_ROOT}/modeles/env.example.txt`, s'il manque. S'il existe, ajoute seulement les noms absents.
- `.gitignore` : ajoute les lignes de `${CLAUDE_PLUGIN_ROOT}/modeles/gitignore.txt` qui manquent.
- `.claude/proteges.txt` ← `${CLAUDE_PLUGIN_ROOT}/modeles/proteges.txt`, s'il manque.
- `.claude/tests-avant-fini.txt` : trouve la commande de tests du projet (souvent `npm test`), lance-la, et écris-la seule sur une ligne une fois qu'elle passe.

## 4. Git

`git init` s'il n'y a pas de dépôt. Fais un premier commit si besoin, puis crée la branche `dev` et place-toi dessus : `git switch -c dev`, ou `git switch dev` si elle existe.

## 5. Supabase : deux projets

Guide l'élève sur supabase.com pour créer deux projets gratuits, `<nom-de-l-app>-dev` et `<nom-de-l-app>-prod`. Demande la référence de chacun (dans Project Settings, la « Reference ID » : elle n'est pas secrète) et écris-les dans `configpro.json`. Guide ensuite la connexion du plugin Supabase à son compte, puis vérifie qu'un outil MCP Supabase répond (par exemple `list_tables` sur la ref dev).

## 6. Les clés du projet dev

Pour chaque nom de `.env.example`, l'un après l'autre :
1. dis où la copier sur Supabase (projet dev, Project Settings, API Keys ; l'URL est dans Data API) ;
2. attends « copié » ;
3. lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" ranger <NOM>`.

Puis lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" verifier`. Tout doit être ✅. Ne lis jamais `.env.local` toi-même.

## 7. La première table

S'il n'y a aucun fichier dans `supabase/migrations/`, propose la table d'exemple : copie `${CLAUDE_PLUGIN_ROOT}/modeles/table-avec-rls.sql` dans `supabase/migrations/0001_notes.sql`. Applique-la à la base de dev avec l'outil MCP Supabase `apply_migration` (ref dev, nom `notes`).

## 8. Vercel

- Vérifie `vercel --version`. Si la commande est absente, lance `npm i -g vercel`.
- Lance `vercel link --yes`. Si une connexion est demandée, c'est un geste « À toi » : l'élève tape `vercel login` dans son terminal, puis tu relances `vercel link --yes`.
- Lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" vers-vercel preview`.
- Pour la production, chaque clé Supabase vient du projet prod. Pour chacune : dis où la copier sur le projet prod, attends « copié », puis lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" ranger <NOM> production`.

## 9. Premier envoi

Avant le premier push, guide l'élève dans Vercel → Settings → Environments → Production → Branch = `main`, pour que les pushes sur `dev` ne partent jamais en production. Attends son « fait ».

S'il n'y a pas de remote `origin`, aide l'élève à créer le repo GitHub (`gh repo create` si `gh` est installé et connecté, sinon sur github.com). Relie ensuite le repo au projet Vercel, puis lance `git add -A`, `git commit -m "Démarre le projet avec configPRO"` et `git push -u origin dev`. Attends la preview Vercel et donne son adresse.

## 10. Le résumé

En cinq phrases :
- ce qui est en place ;
- où voir la preview ;
- où sont rangées les clés ;
- comment sauvegarder (/configpro:sauvegarder) ;
- comment mettre en ligne (/configpro:deployer).

Propose enfin une première petite fonctionnalité, par exemple « ajouter un titre aux notes ».
