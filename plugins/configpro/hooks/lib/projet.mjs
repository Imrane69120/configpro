// L'état du projet dont une garde a besoin. Chaque valeur est lue à la demande, une seule fois.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { estFichierEnvProtege } from "./fichiers-env.mjs";

function git(cwd, args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5000 });
  } catch {
    return "";
  }
}

function lireTexte(chemin) {
  try {
    return readFileSync(chemin, "utf8");
  } catch {
    return null;
  }
}

function lireJson(chemin) {
  try {
    return JSON.parse(readFileSync(chemin, "utf8"));
  } catch {
    return null;
  }
}

const lignesNonVides = (texte) => texte.split("\n").filter((l) => l.trim());

// La racine du projet : le plus proche dossier parent qui a configpro.json, sinon la racine git, sinon cwd.
function racineProjet(cwd) {
  let d = resolve(cwd);
  for (;;) {
    if (existsSync(join(d, "configpro.json"))) return d;
    const parent = dirname(d);
    if (parent === d) break;
    d = parent;
  }
  const racineGit = git(cwd, ["rev-parse", "--show-toplevel"]).trim();
  return racineGit ? resolve(racineGit) : cwd;
}

export function contexteProjet(cwd = process.cwd()) {
  const memo = new Map();
  const une = (cle, calcul) => () => {
    if (!memo.has(cle)) memo.set(cle, calcul());
    return memo.get(cle);
  };
  const racine = une("racine", () => racineProjet(cwd));
  return {
    cwd,
    lireFichier: (chemin) => lireTexte(resolve(cwd, String(chemin ?? ""))),
    config: une("config", () => lireJson(join(racine(), "configpro.json"))),
    branche: une("branche", () => git(cwd, ["branch", "--show-current"]).trim()),
    sha: une("sha", () => git(cwd, ["rev-parse", "HEAD"]).trim()),
    tampon: une("tampon", () => lireJson(join(racine(), ".configpro", "checklist.json"))),
    refLiee: une("refLiee", () => (lireTexte(join(racine(), "supabase", ".temp", "project-ref")) ?? "").trim()),
    // « git status --porcelain » : 2 lettres d'état, une espace, puis le chemin.
    envEnAttente: une("envEnAttente", () =>
      lignesNonVides(git(cwd, ["status", "--porcelain", "--untracked-files=all"])).map((l) => l.slice(3).trim()).filter(estFichierEnvProtege),
    ),
    envIndexes: une("envIndexes", () => lignesNonVides(git(cwd, ["diff", "--cached", "--name-only"])).map((l) => l.trim()).filter(estFichierEnvProtege)),
    envModifies: une("envModifies", () => lignesNonVides(git(cwd, ["diff", "--name-only"])).map((l) => l.trim()).filter(estFichierEnvProtege)),
    maintenant: () => Date.now(),
  };
}
