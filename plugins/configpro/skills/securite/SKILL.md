---
name: securite
description: Audit de sécurité du projet. Cherche les secrets dans le code, la RLS de chaque table Supabase, les alertes de sécurité Supabase et les dépendances vulnérables. À utiliser quand l'élève demande si son app est sûre, avant une démo, ou quand il dit « vérifie la sécurité ».
---

Lance les quatre contrôles, puis rends une liste ✅/❌ en français simple. Pour chaque ❌, dis ce que ça veut dire pour un visiteur, puis quoi faire.

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/audit.mjs"`, depuis le dossier du projet. Il vérifie les secrets dans les fichiers suivis par git et la RLS de toutes les migrations. Il ne lit pas les fichiers pas encore sauvegardés : s'il y en a (`git status --short`), dis-le.
2. Les alertes de sécurité Supabase sur la base de dev. Lis la ref `dev` de `configpro.json`, puis appelle l'outil MCP Supabase `get_advisors` avec `type: "security"`. Si le MCP n'est pas connecté, dis-le et passe au contrôle suivant.
3. `npm audit --audit-level=high`. Seules les failles hautes et critiques comptent.
4. Le résumé : une ligne par contrôle, puis chaque ❌ avec sa correction proposée. Ne corrige rien sans l'accord de l'élève.
