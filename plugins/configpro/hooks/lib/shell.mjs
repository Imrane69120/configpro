// Découpe grossière d'une commande shell, juste assez pour les gardes. Ce n'est pas un vrai parseur.
//
// Limites connues, volontairement NON gérées :
//   - les substitutions de commande $(…) et les accents graves `…` ;
//   - l'obfuscation, par exemple .e""nv ou r\m ;
//   - les guillemets non fermés.
// Les règles « deny » des réglages (settings) sont la deuxième ceinture : elles rattrapent ce que ces gardes laissent passer.

// Segments séparés par ;, &&, ||, |, & (arrière-plan) et les retours à la ligne, hors des guillemets.
// Le & d'une redirection (2>&1, >&2, &>f) ne coupe pas.
export function segments(commande) {
  const s = String(commande ?? "");
  const res = [];
  let cur = "";
  let q = null; // guillemet ouvert : ' ou "
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
      cur += c;
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      cur += c;
      continue;
    }
    const redirection = c === "&" && (s[i + 1] === ">" || /[<>]/.test(s[i - 1] ?? ""));
    if (c === ";" || c === "|" || c === "\n" || (c === "&" && !redirection)) {
      res.push(cur);
      cur = "";
      continue;
    }
    cur += c;
  }
  res.push(cur);
  return res.map((x) => x.trim()).filter(Boolean);
}

// Mots d'un segment : un mot est une suite de caractères non blancs et de chaînes entre guillemets ; les guillemets sont retirés.
export function mots(segment) {
  const brut = String(segment ?? "").match(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g) ?? [];
  return brut.map((m) => m.replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => a ?? b));
}

const PREFIXES = new Set(["sudo", "npx", "bunx", "pnpx", "command", "exec", "env", "nohup", "time"]);
// Options de sudo qui prennent une valeur à part (« sudo -u root »).
const SUDO_AVEC_VALEUR = new Set(["-u", "-g", "-C", "-D", "-p", "-r", "-t", "-U", "-h"]);
// Lanceurs en deux mots : pnpm exec X, pnpm dlx X, yarn dlx X, npm exec X, bun x X.
const LANCEURS = { pnpm: ["exec", "dlx"], yarn: ["dlx"], npm: ["exec"], bun: ["x"] };

// La commande réellement lancée : sans les affectations FOO=bar, sans sudo/env/nohup/npx… devant, sans chemin.
export function commandePrincipale(segment) {
  const w = mots(segment);
  let i = 0;
  for (;;) {
    if (i < w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[i])) {
      i++;
      continue;
    }
    if (i < w.length && PREFIXES.has(w[i])) {
      const sudo = w[i] === "sudo";
      i++;
      while (i < w.length && w[i].startsWith("-")) {
        if (w[i] === "--") {
          i++;
          break;
        }
        i += sudo && SUDO_AVEC_VALEUR.has(w[i]) ? 2 : 1;
      }
      continue;
    }
    if (Object.hasOwn(LANCEURS, w[i]) && LANCEURS[w[i]].includes(w[i + 1])) {
      i += 2;
      while (i < w.length && w[i].startsWith("-")) {
        if (w[i++] === "--") break;
      }
      continue;
    }
    break;
  }
  const reste = w.slice(i);
  if (reste.length) reste[0] = reste[0].split(/[\\/]/).pop().replace(/(?!^)@.*$/, "").replace(/\.(exe|cmd|bat|ps1)$/i, "");
  if (reste[0] === "git") return ["git", ...sansOptionsGlobalesGit(reste.slice(1))];
  return reste;
}

// Options globales de git placées avant la sous-commande : git -C dossier push, git -c a=b add…
const GIT_AVEC_VALEUR = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path"]);
function sansOptionsGlobalesGit(args) {
  let i = 0;
  while (i < args.length && args[i].startsWith("-")) {
    const a = args[i];
    if (GIT_AVEC_VALEUR.has(a)) i += 2;
    else if (/^--(?:git-dir|work-tree|namespace|exec-path)=/.test(a) || a === "--no-pager" || a === "--paginate" || a === "--no-optional-locks" || a === "--bare" || a === "--no-replace-objects") i++;
    else break;
  }
  return args.slice(i);
}
