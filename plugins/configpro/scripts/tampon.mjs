#!/usr/bin/env node
// configPRO : écrit le tampon de vérification que la garde prod exige avant une mise en production.
// Lancé seulement par /configpro:deployer, après la checklist :
//   node tampon.mjs '{"build":true,"lint":true,"tests":true,"secrets":true,"rls":true,"dependances":true,"supabase":true,"relecture":true}'

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estLance } from "../hooks/commun.mjs";

export const CLES = ["build", "lint", "tests", "secrets", "rls", "dependances", "supabase", "relecture"];

export function construireTampon(resultats, sha, date) {
  if (!resultats || typeof resultats !== "object") throw new Error("Donne les résultats de la checklist en JSON.");
  const manquants = CLES.filter((k) => typeof resultats[k] !== "boolean");
  if (manquants.length) throw new Error(`Résultats manquants ou pas en vrai/faux : ${manquants.join(", ")}`);
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("Aucun commit trouvé : sauvegarde d'abord avec /configpro:sauvegarder.");
  return { sha, date, resultats: Object.fromEntries(CLES.map((k) => [k, resultats[k]])) };
}

function principal() {
  const cwd = process.cwd();
  let resultats;
  try {
    resultats = JSON.parse(process.argv[2] ?? "null");
  } catch {
    throw new Error("Les résultats doivent être du JSON.");
  }
  let sha = "";
  try {
    sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    // pas de commit : construireTampon le dira
  }
  const tampon = construireTampon(resultats, sha, new Date().toISOString());
  mkdirSync(join(cwd, ".configpro"), { recursive: true });
  writeFileSync(join(cwd, ".configpro", "checklist.json"), `${JSON.stringify(tampon, null, 2)}\n`);
  const verts = Object.values(tampon.resultats).filter(Boolean).length;
  console.log(`Tampon écrit pour ${sha.slice(0, 7)} : ${verts} sur ${CLES.length} au vert. Il vaut 30 minutes.`);
}

if (estLance(import.meta.url)) {
  try {
    principal();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
