# Chrome DevTools, un navigateur de test pour ton agent

Ce réglage donne à Claude Code un Chrome à lui. L'agent ouvre ton app, clique, fait des captures et lit les erreurs.
Il tourne sans fenêtre et sans tes comptes. Ton Chrome à toi reste intact.

Source : dépôt officiel `ChromeDevTools/chrome-devtools-mcp`, version 1.14.0, fichiers `README.md`, `docs/client-configurations.md`, `docs/configuration.md` et `docs/troubleshooting.md`, lus le 30/11/2026. Commande `claude mcp add` : doc Claude Code, page Connect Claude Code to tools via MCP, lue le 30/11/2026.

## 1. Installer

Il te faut Node.js en version LTS (https://nodejs.org) et Google Chrome.

Dans ton terminal (pas dans Claude Code), tape ces deux commandes, l'une après l'autre :

```
claude plugin marketplace add ChromeDevTools/chrome-devtools-mcp
```

```
claude plugin install chrome-devtools-mcp@chrome-devtools-plugins
```

Quitte Claude Code, puis relance-le. Tape `/mcp` : la ligne `chrome-devtools` doit être verte.

Le plugin installe le serveur et ses skills (débogage, accessibilité, performance).

## 2. Régler sans fenêtre, isolé et net

Crée le fichier `~/.config/cd4a/config.json` (Mac et Linux) avec ce contenu, copie de `chrome-devtools.config.exemple.json` :

```json
{
  "headless": true,
  "isolated": true,
  "usageStatistics": false,
  "chromeArg": ["--force-device-scale-factor=2"]
}
```

| Réglage | Effet |
|---|---|
| `headless` | Chrome tourne sans fenêtre. Il ne passe pas devant ton travail. |
| `isolated` | Chaque session part d'un profil vide, effacé à la fermeture. Aucun de tes comptes. |
| `usageStatistics` | `false` coupe l'envoi de statistiques d'usage à Google. |
| `--force-device-scale-factor=2` | Les captures sont nettes, comme sur un écran Retina. |

Relance Claude Code après chaque changement de ce fichier.

Sur Windows, le fichier va dans `%LOCALAPPDATA%\Google\cd4a\config.json`. Sans ce fichier, l'outil lit aussi `~/.config/cd4a/config.json`.

## 3. Vérifier

Demande à Claude Code :

```
Ouvre https://example.com avec chrome-devtools, fais une capture, puis décris-la.
```

Résultat attendu : une capture lue par l'agent, sans fenêtre Chrome à l'écran.

## Si ça bloque

| Symptôme | Correction |
|---|---|
| `/mcp` montre `chrome-devtools` en rouge | Vérifie Node.js avec `node -v` dans le terminal. Installe la version LTS si la commande échoue. |
| Windows : `Connection closed` au démarrage | Désactive le plugin avec `claude plugin disable chrome-devtools-mcp`. Puis ajoute le serveur à la main dans le terminal : `claude mcp add --scope user chrome-devtools -- cmd /c npx -y chrome-devtools-mcp@latest`. |
| L'installation du plugin échoue (`Failed to clone repository`) | Installe le serveur seul : `claude mcp add --scope user chrome-devtools -- npx chrome-devtools-mcp@latest`. Tu perds les skills du plugin, pas le navigateur. |
| La page demande une connexion | L'agent ne tape jamais ton mot de passe. Connecte-toi toi-même dans ton Chrome, ou donne-lui un compte de test. |

## Quel navigateur pour quoi

| Situation | Navigateur |
|---|---|
| Tester ton app sur ton ordinateur | chrome-devtools, sans fenêtre, profil isolé |
| Mesurer la vitesse, lire la console ou le réseau | chrome-devtools |
| Ouvrir un fichier HTML de ton disque | chrome-devtools ouvre `file://` directement |
| Agir sur un de tes comptes (connexion, 2FA, console d'un service) | Ton propre Chrome. L'extension Claude in Chrome peut y cliquer pour toi. |

Règle : un compte à toi ne s'ouvre que dans ton Chrome. Le navigateur de test sert à tester une app.
