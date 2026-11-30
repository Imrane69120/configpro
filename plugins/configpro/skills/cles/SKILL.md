---
name: cles
description: Range une clé secrète (Supabase, Stripe, OpenAI…) sans jamais la lire, vérifie les clés présentes ou les envoie à Vercel. À utiliser dès que l'élève dit « copié », « j'ai copié ma clé », « voilà ma clé », ou parle de variable d'environnement, de .env ou de clé API.
argument-hint: "[ranger NOM [preview|development|production] | verifier | vers-vercel CIBLE]"
---

Une clé ne passe jamais par toi : ni à l'écran, ni dans la conversation, ni dans un fichier que tu écris. Le script la prend dans le presse-papier de l'élève et la range.

Le script : `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs"`. Lance-le depuis le dossier du projet.

## Ranger une clé

1. Si tu ne sais pas encore de quelle clé il s'agit, demande-le en mots simples (« la clé secrète de Supabase »). Choisis le NOM en majuscules, en prenant d'abord les noms de `.env.example`.
2. Dis à l'élève où la copier, en une phrase : le site, la page, le bouton. Attends qu'il dise « copié ».
3. Lance `node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" ranger NOM`. Pour l'envoyer directement à Vercel, ajoute `preview`, `development` ou `production`.
4. Répète au mot près la ligne que le script affiche.

Si l'élève a collé une clé dans la conversation au lieu de la copier, dis-lui de la régénérer sur le site : elle est compromise. Puis rangez la nouvelle.

## Vérifier

`node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" verifier` affiche ✅ ou ❌ pour chaque clé, sans les valeurs.

## Envoyer à Vercel

`node "${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs" vers-vercel preview` envoie les clés de `.env.local` aux previews. Pour la production, les trois clés Supabase viennent du projet prod : lance `ranger NOM production` pour chacune.

## Si le script échoue

Lis son message à l'élève. Ne lis jamais `.env.local` toi-même, même pour aider.
