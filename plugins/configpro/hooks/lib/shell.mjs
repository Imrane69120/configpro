// Découpe grossière d'une commande shell, juste assez pour les gardes. Ce n'est pas un vrai parseur.

// Segments séparés par ;, &&, ||, | et les retours à la ligne.
export function segments(commande) {
  return String(commande ?? "")
    .split(/\|\||&&|;|\||\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Mots d'un segment ; les guillemets simples et doubles regroupent.
export function mots(segment) {
  const res = [];
  for (const m of String(segment ?? "").matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) res.push(m[1] ?? m[2] ?? m[3]);
  return res;
}

const PREFIXES = new Set(["sudo", "npx", "bunx", "pnpx", "command", "exec"]);

// La commande réellement lancée : sans les affectations FOO=bar, sans sudo/npx devant, sans chemin.
export function commandePrincipale(segment) {
  const w = mots(segment);
  let i = 0;
  for (;;) {
    if (i < w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[i])) {
      i++;
      continue;
    }
    if (i < w.length && PREFIXES.has(w[i])) {
      i++;
      while (i < w.length && w[i].startsWith("-")) i++;
      continue;
    }
    if (w[i] === "pnpm" && w[i + 1] === "dlx") {
      i += 2;
      continue;
    }
    break;
  }
  const reste = w.slice(i);
  if (reste.length) reste[0] = reste[0].split(/[\\/]/).pop().replace(/\.exe$/i, "");
  return reste;
}
