#!/usr/bin/env node
// Moment : reprise après un résumé de conversation (SessionStart, source « compact »).
// Rôle : redonner à Claude tes derniers messages, mot pour mot.
//
// Quand la conversation devient longue, Claude Code la résume. Le résumé perd souvent une
// correction ou un refus que tu avais donné. Tes propres mots, eux, sont encore dans le journal
// de la session. Ce hook les relit et les remet dans le contexte, du plus ancien au plus récent,
// jusqu'à BUDGET caractères.
//
// Pourquoi : après un résumé, l'agent refait parfois exactement ce que tu avais refusé.
// Avec tes mots sous les yeux, il garde tes décisions.

import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { ajouterContexte, estLance, lireEntree, texteHumain } from "../commun.mjs";

export const BUDGET = 9000; // caractères, sous le plafond de 10 000 de Claude Code
const MAX_PAR_MESSAGE = 700;

// Garde ce que l'humain a tapé ; retire les rappels système et remplace les longs collages.
export function nettoyer(brut) {
  let t = brut
    .replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, "[collage]")
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "")
    .trim();
  if (!t || t.startsWith("<") || t.startsWith("[Request interrupted")) return null;
  // Début et fin : la consigne qui compte est souvent à la fin du message.
  if (t.length > MAX_PAR_MESSAGE) t = `${t.slice(0, 460)} [...] ${t.slice(-220)}`;
  return t;
}

// Du plus récent au plus ancien jusqu'au budget, puis remis dans l'ordre. Sans doublon.
export function choisir(messages, budget = BUDGET) {
  const choisis = [];
  const vus = new Set();
  let taille = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (vus.has(messages[i])) continue;
    vus.add(messages[i]);
    const ligne = `- ${messages[i]}`;
    if (taille + ligne.length + 1 > budget) break;
    choisis.unshift(ligne);
    taille += ligne.length + 1;
  }
  return choisis;
}

export async function lireMessages(chemin) {
  const messages = [];
  const lignes = createInterface({ input: createReadStream(chemin, "utf8"), crlfDelay: Infinity });
  for await (const ligne of lignes) {
    if (!ligne.includes('"type":"user"')) continue; // filtre rapide : le journal peut peser des centaines de Mo
    try {
      const brut = texteHumain(JSON.parse(ligne));
      const t = brut && nettoyer(brut);
      if (t) messages.push(t);
    } catch {
      // ligne illisible : on passe
    }
  }
  return messages;
}

async function main() {
  const entree = await lireEntree();
  if (!entree || entree.source !== "compact" || entree.agent_id) return;
  if (!entree.transcript_path || !existsSync(entree.transcript_path)) return;
  const tous = await lireMessages(entree.transcript_path);
  const choisis = choisir(tous);
  if (!choisis.length) return;
  const entete =
    `Rappel de mes ${choisis.length} derniers messages (sur ${tous.length} dans cette session), mot pour mot, ` +
    "du plus ancien au plus récent. Mes corrections, décisions et refus restent valables. En cas de contradiction, " +
    "le plus récent gagne. Ne relance pas une demande déjà traitée. Le dernier message peut être la demande en cours : " +
    "poursuis le travail que décrit le résumé.";
  console.log(ajouterContexte("SessionStart", `${entete}\n${choisis.join("\n")}`));
}

if (estLance(import.meta.url)) main().catch(() => process.exit(0));
