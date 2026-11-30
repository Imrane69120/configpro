// Outils partagés par les hooks du pack. Node.js seul, aucune dépendance.

import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

// Vrai quand le fichier est lancé par Claude Code, faux quand un test l'importe.
export function estLance(metaUrl) {
  if (!process.argv[1]) return false;
  const reel = (chemin) => {
    try {
      return realpathSync(chemin);
    } catch {
      return chemin;
    }
  };
  // Les deux côtés passent par realpath : un lien symbolique vers le hook compte comme le hook.
  return pathToFileURL(reel(fileURLToPath(metaUrl))).href === pathToFileURL(reel(process.argv[1])).href;
}

// Claude Code envoie un objet JSON sur l'entrée standard. Entrée illisible : on rend null.
export async function lireEntree() {
  let texte = "";
  for await (const morceau of process.stdin) texte += morceau;
  try {
    return JSON.parse(texte);
  } catch {
    return null;
  }
}

// Texte tapé par l'humain dans une ligne du journal de session, sinon null.
export function texteHumain(entree) {
  if (entree?.type !== "user" || entree.isMeta || entree.isSidechain || entree.isCompactSummary) return null;
  if (entree.origin && entree.origin.kind !== "human") return null;
  const c = entree.message?.content;
  if (typeof c === "string") return c;
  if (!Array.isArray(c) || c.some((b) => b?.type === "tool_result")) return null;
  const t = c.filter((b) => b?.type === "text").map((b) => b.text ?? "").join(" ");
  return t || null;
}

// Dernier message tapé par l'humain dans le journal de session (chaîne vide si rien).
export function dernierMessageHumain(cheminJournal) {
  let lignes;
  try {
    lignes = readFileSync(cheminJournal, "utf8").split("\n");
  } catch {
    return "";
  }
  for (let i = lignes.length - 1; i >= 0; i--) {
    if (!lignes[i].includes('"type":"user"')) continue;
    try {
      const t = texteHumain(JSON.parse(lignes[i]));
      if (t && !t.trim().startsWith("<")) return t;
    } catch {
      // ligne coupée : on passe
    }
  }
  return "";
}

// Réponses au format attendu par Claude Code.
export const bloquerFinDeTour = (raison) => JSON.stringify({ decision: "block", reason: raison });
export const refuserOutil = (raison) =>
  JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: raison },
  });
export const ajouterContexte = (evenement, texte) =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: evenement, additionalContext: texte } });

// configPRO : demander la confirmation de l'humain avant un outil.
export const demanderConfirmation = (raison) =>
  JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: raison },
  });

// configPRO : une décision de garde ({ refus }, { confirmation } ou { contexte }) au format de Claude Code.
export function repondreOutil(decision) {
  if (decision?.refus) return refuserOutil(decision.refus);
  if (decision?.confirmation) return demanderConfirmation(decision.confirmation);
  if (decision?.contexte) return ajouterContexte("PreToolUse", decision.contexte);
  return "";
}

// configPRO : lance une garde PreToolUse. Lit l'entrée, décide, répond.
// Une erreur interne appelle surErreur(entree), qui rend la réponse à donner ("" pour laisser passer).
export async function lancerGarde(decider, fabriquerContexte, surErreur = () => "") {
  const entree = await lireEntree();
  let sortie;
  try {
    sortie = repondreOutil(decider(entree, fabriquerContexte(entree?.cwd)));
  } catch {
    sortie = surErreur(entree);
  }
  if (sortie) console.log(sortie);
}
