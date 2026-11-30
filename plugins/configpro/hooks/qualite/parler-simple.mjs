#!/usr/bin/env node
// Moment : fin de tour (Stop).
// Rôle : refuser une fois une réponse écrite en jargon de développeur.
//
// La fin du tour est refusée si le dernier message de Claude :
//  - empile au moins SEUIL mots de jargon (chemins de fichiers, empreintes de commit, mots de dev) ;
//  - ou demande à l'humain un geste technique dans son bloc « À toi : ».
// Claude réécrit alors sa réponse en mots simples. Le hook ne bloque qu'une fois par tour.
//
// Exception : si ta dernière question parlait elle-même de technique (hook, Git, fichier…),
// l'explication technique passe. Le bloc « À toi : » reste contrôlé.
//
// Pourquoi : un agent qui finit sur « ok pour rebase la branche et relancer le e2e ? » demande
// une décision à quelqu'un qui ne peut pas la prendre. Ce contrôle force l'agent à trancher
// lui-même et à parler d'effet pour l'utilisateur.
//
// Adapter : change SEUIL ou complète MOTS_DEV avec le jargon qui te gêne.

import { bloquerFinDeTour, dernierMessageHumain, estLance, lireEntree } from "../commun.mjs";

export const SEUIL = 4;
const MOTS_DEV =
  /\b(?:commit|revert|merge|rebase|worktree|branche|e2e|tsc|lint|diff|SHA|PID|lockfile|fixture|mock|proxy|endpoint|payload|stack trace|refactor|hook|regex|build|deploy)\b/giu;
const JARGON = [
  /(?<![\p{L}\d/])(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![\p{L}\d])/gu, // empreinte de commit
  /(?<![\w(/])(?:[\w.-]+\/)+[\w.-]+\.(?:ts|tsx|js|mjs|md|json|sh|py|yaml|yml|css|html)\b/g, // chemin de fichier
  MOTS_DEV,
];
const QUESTION_TECHNIQUE =
  /\b(?:hooks?|skills?|settings|CLAUDE\.md|terminal|commande|git|github|code|fichiers?|config|mcp|agents?|bug)\b/i;

// Un lien Markdown [texte](chemin) se clique : ce n'est pas du jargon dans la phrase.
const sansLiens = (t) => t.replace(/!?\[[^\]]*\]\([^)]*\)/g, " ");

export function trouverJargon(texte) {
  const t = sansLiens(texte);
  const vus = new Set();
  for (const re of JARGON) for (const m of t.matchAll(re)) vus.add(m[0].toLowerCase());
  return [...vus];
}

export function decider(texte, questionHumain = "") {
  if (!texte) return null;
  const blocAToi = texte.match(/À toi\s*:?[^\n]*\n+```[^\n]*\n([\s\S]*?)```/i)?.[1] ?? "";
  const dansAToi = trouverJargon(blocAToi);
  const partout = trouverJargon(texte);
  const questionTechnique = QUESTION_TECHNIQUE.test(questionHumain);
  if (!dansAToi.length && (questionTechnique || partout.length < SEUIL)) return null;
  return [
    dansAToi.length
      ? `Tu demandes un geste technique (${dansAToi.slice(0, 4).join(", ")}). Fais-le toi-même et dis ton choix en une phrase.`
      : `Ta réponse est en jargon (${partout.slice(0, 6).join(", ")}).`,
    "L'utilisateur n'est pas développeur. Réécris en mots simples : l'effet pour l'utilisateur final, la preuve, ce qui reste.",
    "Le bloc À toi sert seulement à un geste que lui seul peut faire : se connecter, payer, choisir entre deux options produit.",
  ].join("\n");
}

async function main() {
  const entree = await lireEntree();
  // stop_hook_active : on a déjà bloqué ce tour. agent_id : c'est un sous-agent, il parle à l'agent principal.
  if (!entree || entree.stop_hook_active || entree.agent_id) return;
  const question = entree.transcript_path ? dernierMessageHumain(entree.transcript_path) : "";
  const raison = decider(entree.last_assistant_message ?? "", question);
  if (raison) console.log(bloquerFinDeTour(raison));
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
