#!/usr/bin/env node
// Moment : fin de tour (Stop).
// Rôle : pas de « c'est fini » avec des tests rouges.
//
// Le hook ne fait rien tant que le projet n'a pas de fichier .claude/tests-avant-fini.txt.
// Ce fichier contient une seule ligne : la commande qui lance les tests du projet.
// Exemple : npm test
//
// À chaque fin de tour, si le code a changé depuis le dernier passage réussi, le hook lance
// cette commande. Si elle échoue, la fin du tour est refusée avec les dernières lignes de sortie :
// Claude doit corriger le code. Au bout de MAX_BLOCAGES refus dans le même tour, il laisse finir,
// pour ne jamais tourner en rond ; Claude doit alors dire ce qui reste rouge.
//
// Pourquoi : un agent dit souvent « fini » sans relancer les tests. Une règle écrite s'oublie,
// un contrôle automatique ne s'oublie pas.

import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bloquerFinDeTour, estLance, lireEntree } from "../commun.mjs";

export const MAX_BLOCAGES = 3;
const DELAI_MS = 5 * 60 * 1000;

export function lireCommande(projet) {
  const f = join(projet, ".claude", "tests-avant-fini.txt");
  if (!existsSync(f)) return null;
  const ligne = readFileSync(f, "utf8").split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
  return ligne || null;
}

// Empreinte de l'état du code : dernier commit + fichiers modifiés. Hors Git : null (on relance toujours).
function empreinte(projet) {
  const git = (...args) => execFileSync("git", args, { cwd: projet, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    let tete = "";
    try {
      tete = git("rev-parse", "HEAD");
    } catch {
      // dépôt sans commit : pas encore de dernier commit
    }
    return createHash("sha256").update(tete + git("status", "--porcelain") + git("diff")).digest("hex");
  } catch {
    return null;
  }
}

function etatFichier(projet, session) {
  const id = createHash("sha256").update(`${projet}|${session}`).digest("hex").slice(0, 16);
  return join(tmpdir(), `tests-avant-fini-${id}.json`);
}

// La commande vient du fichier de réglage écrit par l'utilisateur : elle passe par le shell exprès
// (npm test, pytest -q…). Le hook proteger-tests empêche l'agent de la réécrire.
export function lancerTests(commande, projet) {
  try {
    execSync(commande, { cwd: projet, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: DELAI_MS });
    return { ok: true, sortie: "" };
  } catch (e) {
    const sortie = `${e.stdout ?? ""}\n${e.stderr ?? ""}`.trim().split("\n").slice(-40).join("\n");
    return { ok: false, sortie: sortie || String(e.message) };
  }
}

async function main() {
  const entree = await lireEntree();
  if (!entree || entree.agent_id) return;
  const projet = entree.cwd || process.cwd();
  const commande = lireCommande(projet);
  if (!commande) return;

  const fichier = etatFichier(projet, entree.session_id ?? "");
  let etat = {};
  try {
    etat = JSON.parse(readFileSync(fichier, "utf8"));
  } catch {
    // premier passage
  }
  if (!entree.stop_hook_active) etat.blocages = 0; // nouveau tour : on repart à zéro

  const avant = empreinte(projet);
  if (avant && avant === etat.dernierSucces) return; // rien n'a changé depuis le dernier passage vert

  const r = lancerTests(commande, projet);
  if (r.ok) {
    etat.dernierSucces = empreinte(projet); // après les tests : un rapport écrit par les tests ne compte pas comme un changement
    writeFileSync(fichier, JSON.stringify(etat));
    return;
  }
  etat.blocages = (etat.blocages ?? 0) + 1;
  writeFileSync(fichier, JSON.stringify(etat));
  if (etat.blocages > MAX_BLOCAGES) return;
  console.log(
    bloquerFinDeTour(
      [
        `Les tests du projet échouent (commande : ${commande}). Tu ne peux pas dire que c'est fini.`,
        "Corrige le code. Ne modifie pas un test existant pour le faire passer.",
        `Si tu ne trouves pas, dis clairement ce qui reste rouge. Essai ${etat.blocages} sur ${MAX_BLOCAGES}.`,
        "Dernières lignes :",
        r.sortie,
      ].join("\n"),
    ),
  );
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
