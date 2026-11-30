#!/usr/bin/env node
// Moment : début de session (SessionStart : startup, resume, clear).
// Rôle : dire à Claude ce qui manque encore à configPRO, sur cet ordinateur puis dans ce projet.

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { ajouterContexte, estLance, lireEntree } from "./commun.mjs";

export const MARQUEUR = "<!-- configpro:debut -->";
const MSG_INSTALLER = "configPRO est installé, mais cet ordinateur n'est pas encore réglé. La commande /configpro:installer le fait, une seule fois.";
const MSG_DEMARRER = "Ce projet Next.js n'est pas encore équipé de configPRO. La commande /configpro:demarrer le fait.";

function lireTexte(chemin) {
  try {
    return readFileSync(chemin, "utf8");
  } catch {
    return null;
  }
}

export function decider({ cwd, dossierClaude, lire = lireTexte }) {
  if (!(lire(join(dossierClaude, "CLAUDE.md")) ?? "").includes(MARQUEUR)) return MSG_INSTALLER;
  if (lire(join(cwd, "configpro.json")) !== null) return null;
  const pkg = lire(join(cwd, "package.json"));
  if (!pkg) return null;
  try {
    const j = JSON.parse(pkg);
    return { ...j.dependencies, ...j.devDependencies }.next ? MSG_DEMARRER : null;
  } catch {
    return null;
  }
}

async function main() {
  const entree = await lireEntree();
  const dossierClaude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
  const texte = decider({ cwd: entree?.cwd ?? process.cwd(), dossierClaude });
  if (texte) console.log(ajouterContexte("SessionStart", texte));
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
