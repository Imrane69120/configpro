// L'état du projet dont une garde a besoin. Chaque valeur est lue à la demande, une seule fois.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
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

export function contexteProjet(cwd = process.cwd()) {
  const memo = new Map();
  const une = (cle, calcul) => () => {
    if (!memo.has(cle)) memo.set(cle, calcul());
    return memo.get(cle);
  };
  return {
    cwd,
    lireFichier: (chemin) => lireTexte(resolve(cwd, String(chemin ?? ""))),
    config: une("config", () => lireJson(join(cwd, "configpro.json"))),
    branche: une("branche", () => git(cwd, ["branch", "--show-current"]).trim()),
    sha: une("sha", () => git(cwd, ["rev-parse", "HEAD"]).trim()),
    tampon: une("tampon", () => lireJson(join(cwd, ".configpro", "checklist.json"))),
    refLiee: une("refLiee", () => (lireTexte(join(cwd, "supabase", ".temp", "project-ref")) ?? "").trim()),
    // « git status --porcelain » : 2 lettres d'état, une espace, puis le chemin.
    envEnAttente: une("envEnAttente", () =>
      lignesNonVides(git(cwd, ["status", "--porcelain", "--untracked-files=all"])).map((l) => l.slice(3).trim()).filter(estFichierEnvProtege),
    ),
    envIndexes: une("envIndexes", () => lignesNonVides(git(cwd, ["diff", "--cached", "--name-only"])).map((l) => l.trim()).filter(estFichierEnvProtege)),
    envModifies: une("envModifies", () => lignesNonVides(git(cwd, ["diff", "--name-only"])).map((l) => l.trim()).filter(estFichierEnvProtege)),
    maintenant: () => Date.now(),
  };
}
