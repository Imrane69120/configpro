#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur l'outil Agent (lancement d'un sous-agent).
// Rôle : envoyer chaque tâche au bon sous-agent, avec le bon modèle.
//
// Deux règles :
//  1. Un sous-agent Explore (chercher et lire) tourne sur le petit modèle Haiku.
//     Lancé avec un gros modèle, il est refusé : chercher ne demande pas de jugement.
//  2. Un relecteur de code (code-reviewer ou tout agent dont le nom contient « review »)
//     est refusé pour une critique visuelle : il ne peut ni ouvrir l'app ni faire une capture.
//     La critique visuelle passe par l'agent visual-critic.
//
// Pourquoi : sans ce contrôle, des centaines de recherches simples partent sur le modèle le plus
// cher, et un relecteur de code note un écran qu'il n'a jamais vu.

import { estLance, lireEntree, refuserOutil } from "../commun.mjs";

const BRIEF_VISUEL = [/\.png\b/i, /\bcaptures?\b/i, /\bscreenshots?\b/i, /critique visuelle/i, /\brendu (?:réel|visuel)\b/i, /boucle visuelle/i];

export function decider(entree) {
  if (!entree || typeof entree !== "object") return null;
  const type = String(entree.subagent_type ?? "");

  if (type === "Explore") {
    const modele = String(entree.model ?? "").trim().toLowerCase();
    if (!modele || modele.includes("haiku")) return null;
    return [
      `Explore refusé avec le modèle ${entree.model} : Explore sert à chercher et lire, il tourne sur haiku.`,
      "Relance Explore avec model haiku, ou sans model.",
      "Pour un jugement (revue, stratégie, priorités), prends un autre agent avec le modèle voulu.",
    ].join("\n");
  }

  if (/review/i.test(type)) {
    const brief = `${entree.description ?? ""}\n${entree.prompt ?? ""}`;
    if (!BRIEF_VISUEL.some((re) => re.test(brief))) return null;
    return [
      `${type} refusé pour une critique visuelle : il ne voit que du code, il ne peut ni ouvrir l'app ni faire une capture.`,
      "Relance avec subagent_type configpro:visual-critic. Donne-lui l'adresse de l'app, la référence et la demande mot pour mot.",
    ].join("\n");
  }

  return null;
}

async function main() {
  const entree = await lireEntree();
  const raison = decider(entree?.tool_input);
  if (raison) console.log(refuserOutil(raison));
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
