#!/usr/bin/env node
// configPRO : audit de sécurité du projet. Lancé par /configpro:securite et /configpro:deployer.
// 1. Secrets dans les fichiers suivis par git (fichier, ligne, type : jamais la valeur).
// 2. RLS de toutes les migrations Supabase, lues ensemble dans l'ordre.
//   node audit.mjs          → lignes ✅/❌
//   node audit.mjs --json   → { secrets, rls, details }
// Code de sortie 1 s'il y a un ❌.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { estLance } from "../hooks/commun.mjs";
import { secretsParLigne } from "../hooks/lib/secrets.mjs";
import { analyserRls } from "../hooks/lib/sql.mjs";

const TAILLE_MAX = 1024 * 1024;
const LIBELLES = { "sans-rls": "RLS non activée", "sans-policy": "RLS sans aucune policy", "rls-desactivee": "RLS désactivée" };

export function auditer({ fichiers, migrations }) {
  const secrets = fichiers.flatMap(({ chemin, contenu }) => secretsParLigne(contenu).map((s) => ({ chemin, ...s })));
  const rls = analyserRls(migrations.map((m) => m.contenu).join("\n;\n"));
  return { secrets, rls };
}

export function formater({ secrets, rls }) {
  const lignes = [];
  if (!secrets.length) lignes.push("✅ Secrets : aucune clé secrète dans les fichiers suivis par git");
  for (const s of secrets) lignes.push(`❌ Secrets : ${s.chemin} ligne ${s.ligne} (${s.type})`);
  if (!rls.problemes.length) lignes.push("✅ RLS : chaque table a sa RLS et ses policies");
  for (const p of rls.problemes) lignes.push(`❌ RLS : table ${p.table} (${LIBELLES[p.type]})`);
  for (const a of rls.avertissements) lignes.push(`⚠️ RLS : table ${a.table}, une policy d'écriture accepte tout le monde`);
  return lignes;
}

export function lireProjet(cwd) {
  let suivis = [];
  try {
    suivis = execFileSync("git", ["ls-files", "-z"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\0").filter(Boolean);
  } catch {
    // pas un dépôt git : aucun fichier suivi
  }
  const fichiers = [];
  for (const chemin of suivis) {
    try {
      const complet = join(cwd, chemin);
      if (statSync(complet).size > TAILLE_MAX) continue;
      const contenu = readFileSync(complet, "utf8");
      if (!contenu.includes("\0")) fichiers.push({ chemin, contenu });
    } catch {
      // fichier supprimé mais encore suivi : on passe
    }
  }
  let migrations = [];
  try {
    const dossier = join(cwd, "supabase", "migrations");
    migrations = readdirSync(dossier)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((nom) => ({ nom, contenu: readFileSync(join(dossier, nom), "utf8") }));
  } catch {
    // pas de migrations
  }
  return { fichiers, migrations };
}

if (estLance(import.meta.url)) {
  const resultat = auditer(lireProjet(process.cwd()));
  const ok = { secrets: !resultat.secrets.length, rls: !resultat.rls.problemes.length };
  const details = formater(resultat);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ...ok, details }, null, 2));
  else for (const l of details) console.log(l);
  process.exitCode = ok.secrets && ok.rls ? 0 : 1;
}
