#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur Edit, Write et MultiEdit.
// Rôle : un agent ne modifie pas un test existant pour faire passer un contrôle.
//
// Le hook ne fait rien tant que le projet n'a pas de fichier .claude/proteges.txt.
// Ce fichier liste les fichiers protégés, un motif par ligne. Exemple :
//   tests/**
//   **/*.test.ts
//
// Un fichier protégé qui existe déjà ne se modifie pas. Créer un NOUVEAU test reste permis.
// Les deux fichiers de réglage (.claude/proteges.txt et .claude/tests-avant-fini.txt) se créent
// une fois, puis sont protégés aussi : l'agent ne peut pas retirer la garde lui-même.
//
// Pourquoi : quand un test échoue, le chemin le plus court pour un agent est de changer le test.
// Un test existant est la référence fixe. S'il doit vraiment changer, c'est ta décision :
// tu modifies toi-même le fichier, ou tu retires le motif de proteges.txt.
//
// Limite : une commande du terminal (echo, sed) peut encore écrire dans un fichier. Ce hook
// arrête l'erreur honnête, pas la triche volontaire. Le hook tests-avant-fini relance les tests
// à chaque fin de tour, quoi qu'il arrive.

import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
import { estLance, lireEntree, refuserOutil } from "../commun.mjs";

const REGLAGES = [".claude/proteges.txt", ".claude/tests-avant-fini.txt"];

// Motif simple vers expression régulière : ** = n'importe quels dossiers, * = un nom, ? = un caractère.
export function motifVersRegex(motif) {
  let re = "";
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i];
    if (c === "*" && motif[i + 1] === "*") {
      re += motif[i + 2] === "/" ? "(?:.*/)?" : ".*";
      i += motif[i + 2] === "/" ? 2 : 1;
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

export function lireMotifs(projet) {
  const f = join(projet, ".claude", "proteges.txt");
  if (!existsSync(f)) return null;
  return readFileSync(f, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

export function decider({ projet, fichier, motifs, existe }) {
  if (!motifs || !fichier) return null;
  const abs = isAbsolute(fichier) ? fichier : join(projet, fichier);
  const rel = relative(projet, abs).split(sep).join("/");
  if (rel.startsWith("..")) return null; // hors du projet
  if (REGLAGES.includes(rel) && existe) {
    return "Ce fichier règle la garde des tests. Seul l'utilisateur le modifie. Explique-lui ce que tu veux changer et pourquoi.";
  }
  if (!existe) return null; // nouveau fichier : permis
  if (!motifs.some((m) => motifVersRegex(m).test(rel))) return null;
  return [
    `Le fichier ${rel} est un test protégé. Un test existant est la référence fixe : il ne change pas pour faire passer un contrôle.`,
    "Corrige le code, ou ajoute un nouveau test dans un nouveau fichier.",
    "Si ce test doit vraiment changer, arrête-toi et explique pourquoi à l'utilisateur : c'est sa décision.",
  ].join("\n");
}

async function main() {
  const entree = await lireEntree();
  const projet = entree?.cwd || process.cwd();
  const fichier = entree?.tool_input?.file_path;
  const motifs = lireMotifs(projet);
  if (!motifs || !fichier) return;
  const abs = isAbsolute(fichier) ? fichier : join(projet, fichier);
  const raison = decider({ projet, fichier, motifs, existe: existsSync(abs) });
  if (raison) console.log(refuserOutil(raison));
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
