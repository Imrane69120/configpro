# Maintenir configPRO

Pour Imrane. Les élèves n'ont pas besoin de ce fichier.

## Publier une correction

1. Modifie le plugin dans `plugins/configpro/`.
2. Lance `npm test` : tout doit être vert.
3. Augmente `version` dans `plugins/configpro/.claude-plugin/plugin.json` (par exemple `1.0.0` → `1.0.1`). Sans ce changement, les élèves gardent l'ancienne version.
4. Lance `claude plugin validate .` puis `claude plugin validate plugins/configpro`.
5. Commit, puis push sur `main`. La CI relance les tests sur Mac, Windows et Linux.

Les élèves reçoivent la correction à la prochaine mise à jour automatique, quelques minutes après le début d'une session. `/configpro:installer` l'a activée chez eux avec `autoUpdate: true`.

## Tester avant une promo

Sur un Mac et sur un PC Windows neufs, avec seulement l'app Claude :
1. le prompt d'installation du README ;
2. `/reload-plugins`, puis `/configpro:installer` ;
3. un dossier vide, puis `/configpro:demarrer` ;
4. « ajoute un titre aux notes » ;
5. `/configpro:verify`, `/configpro:sauvegarder`, puis `/configpro:deployer`.

Note ce qui coince. Quatre points sont à surveiller :
- l'installation quand la commande `claude` n'existe pas ;
- la connexion de Supabase depuis l'app ;
- l'affichage de la confirmation avant la prod ;
- un refus « jargon » sur un message de superpowers.

## Lancer les evals

```
claude plugin eval plugins/configpro --scaffold --allow-tools "Bash(node *)" "Bash(git *)" "Bash(npm audit*)" --runs 1
```

Les evals coûtent des tokens : lance-les avant une promo, ou après un changement de skill.

## Où est quoi

- Hooks : `plugins/configpro/hooks/` (qualité, sécurité, accueil, `lib/` partagée)
- Skills : `plugins/configpro/skills/`
- Ce que l'installeur pose chez l'élève : `plugins/configpro/installer/`
- Ce que `/configpro:demarrer` pose dans un projet : `plugins/configpro/modeles/`
- Conception (spec et plan) : `docs/conception/`
