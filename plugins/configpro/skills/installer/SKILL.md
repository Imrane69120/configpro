---
name: installer
description: Règle cet ordinateur pour configPRO, une seule fois. Pose le CLAUDE.md global, les règles de sécurité, active les mises à jour automatiques et installe le navigateur de test. À lancer juste après l'installation du plugin.
disable-model-invocation: true
---

Tu règles l'ordinateur de l'élève pour configPRO. Parle en français simple : l'élève n'est pas développeur.

Le dossier de Claude est `~/.claude`, ou la valeur de `CLAUDE_CONFIG_DIR` si elle existe (`echo $CLAUDE_CONFIG_DIR`).

Règle d'or : ne remplace aucun fichier qui existe déjà. S'il existe, fusionne, montre la différence en mots simples et attends son oui.

## 1. Le CLAUDE.md global

Source : `${CLAUDE_PLUGIN_ROOT}/installer/CLAUDE.global.md`. Cible : `CLAUDE.md` dans le dossier de Claude.
- La cible n'existe pas : crée-la avec la source.
- Elle contient déjà `<!-- configpro:debut -->` : remplace seulement le bloc entre `<!-- configpro:debut -->` et `<!-- configpro:fin -->`.
- Sinon : ajoute la source à la fin, après une ligne vide.

Puis pose les questions de la section « Qui je suis », une à la fois, et remplace les crochets par ses réponses, avec ses mots.

## 2. Les réglages

Source : `${CLAUDE_PLUGIN_ROOT}/installer/settings.global.json`. Cible : `settings.json` dans le dossier de Claude. Fusionne clé par clé, sans rien retirer :
- `permissions.deny` et `permissions.ask` : ajoute les règles absentes.
- `permissions.disableBypassPermissionsMode` et `autoCompactWindow` : pose-les s'ils manquent. S'ils existent avec une autre valeur, montre la différence et demande.
- `extraKnownMarketplaces.configpro` : pose-le tel quel. C'est lui qui fait arriver les corrections de la formation.

Vérifie que le fichier se lit encore : `node -e "JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'))" "<chemin du settings.json>"`.

## 3. Règle d'interface et références

Copie, sans écraser :
- `${CLAUDE_PLUGIN_ROOT}/installer/rules/interface.md` vers `rules/interface.md` ;
- `${CLAUDE_PLUGIN_ROOT}/installer/references/outils.md` vers `references/outils.md` ;
- `${CLAUDE_PLUGIN_ROOT}/installer/references/deja-la.md` vers `references/deja-la.md`.

Ces chemins sont relatifs au dossier de Claude. Pose ensuite les questions pour remplir `deja-la.md` : les outils, comptes et abonnements que l'élève a déjà.

## 4. Le navigateur de test

Suis `${CLAUDE_PLUGIN_ROOT}/protocoles/chrome-devtools.md`. Une action de l'élève est nécessaire (relancer l'app, valider une installation) : dis-la en une phrase.

## 5. Fin

Liste ce qui est installé et ce qui ne l'est pas, avec la raison. Termine par :
« C'est prêt. Ouvre le dossier de ton projet, ou un dossier vide pour un nouveau projet, et tape /configpro:demarrer. »
