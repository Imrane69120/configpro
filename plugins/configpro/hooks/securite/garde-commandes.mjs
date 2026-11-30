#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur Bash et execute_sql du MCP Supabase.
// Rôle : refuser les commandes qui détruisent sans retour (fichiers, historique git, données).
// Elle double les « deny » des réglages pour les formes qu'un motif de permission rate (rm -r -f, -fu…).

import { estLance, lancerGarde } from "../commun.mjs";
import { commandePrincipale, segments } from "../lib/shell.mjs";
import { sqlDestructeur } from "../lib/sql.mjs";

const MCP_EXECUTE = /^mcp__.*supabase.*__execute_sql$/;

const MSG_RM = [
  "Bloqué : suppression d'un dossier entier (rm récursif).",
  "Pourquoi : rien ne passe par la corbeille, la suppression est définitive.",
  "À la place : sur Mac « trash <chemin> » (corbeille), sinon demande à l'élève de supprimer depuis le Finder ou l'Explorateur.",
].join("\n");

const MSG_FORCE = [
  "Bloqué : push forcé.",
  "Pourquoi : il écrase l'historique sur GitHub, et le travail écrasé est perdu.",
  "À la place : récupère d'abord les changements (git pull), puis pousse normalement.",
].join("\n");

const MSG_PERTE = [
  "Bloqué : cette commande efface le travail non sauvegardé.",
  "Pourquoi : les fichiers modifiés ou créés depuis la dernière sauvegarde seraient perdus pour de bon.",
  "À la place : pour revenir en arrière, utilise git revert (annule un commit) ou git stash (met de côté).",
].join("\n");

const msgSql = (quoi) =>
  [
    `Bloqué : ordre SQL destructeur (${quoi}).`,
    "Pourquoi : il efface des données ou des tables, sans retour possible.",
    "À la place : écris une migration qui dit précisément ce qui change, et teste-la sur la base de dev.",
  ].join("\n");

const MSG_RESET = [
  "Bloqué : remise à zéro de la base distante.",
  "Pourquoi : toutes les données de cette base seraient effacées.",
  "À la place : corrige avec une nouvelle migration.",
].join("\n");

// Dossiers qui se régénèrent tout seuls (npm install, build) : les supprimer ne perd rien.
const REGENERABLES = new Set(["node_modules", ".next", "dist", "build", ".turbo", "coverage", "out", ".vercel/output"]);
function cibleRegenerable(c) {
  const chemin = c.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/\/+$/, "");
  return REGENERABLES.has(chemin);
}
// Les cibles d'un rm : les mots qui ne sont pas des options (tout ce qui suit -- est une cible).
function ciblesRm(args) {
  const fin = args.indexOf("--");
  return [...args.slice(0, fin < 0 ? args.length : fin).filter((a) => !a.startsWith("-")), ...(fin < 0 ? [] : args.slice(fin + 1))];
}

const optionCourte = (a, lettre) => /^-[a-zA-Z]+$/.test(a) && a.includes(lettre);
const recursif = (a) => a === "--recursive" || optionCourte(a, "r") || optionCourte(a, "R");
const pushForce = (a) => a === "--force" || a.startsWith("--force-with-lease") || optionCourte(a, "f") || a.startsWith("+");
const cleanForce = (a) => a === "--force" || optionCourte(a, "f");

export function decider(entree) {
  const outil = String(entree?.tool_name ?? "");
  const e = entree?.tool_input ?? {};
  if (MCP_EXECUTE.test(outil)) {
    const quoi = sqlDestructeur(e.query);
    return quoi ? { refus: msgSql(quoi) } : null;
  }
  if (outil !== "Bash" && outil !== "PowerShell") return null;
  for (const segment of segments(e.command)) {
    const w = commandePrincipale(segment);
    const [c, s] = w;
    if (c === "rm" && w.slice(1).some(recursif)) {
      const cibles = ciblesRm(w.slice(1));
      if (!cibles.length || !cibles.every(cibleRegenerable)) return { refus: MSG_RM };
      continue;
    }
    if (c === "git" && s === "push" && w.slice(2).some(pushForce)) return { refus: MSG_FORCE };
    if (c === "git" && s === "reset" && w.includes("--hard")) return { refus: MSG_PERTE };
    if (c === "git" && s === "clean" && w.slice(2).some(cleanForce)) return { refus: MSG_PERTE };
    if (c === "supabase" && s === "db" && w[2] === "reset" && w.some((a) => a === "--linked" || a.startsWith("--db-url"))) return { refus: MSG_RESET };
    if (c === "psql" || c === "supabase") {
      const quoi = sqlDestructeur(segment);
      if (quoi) return { refus: msgSql(quoi) };
    }
  }
  return null;
}

if (estLance(import.meta.url)) lancerGarde(decider, () => null).catch(() => process.exit(0));
