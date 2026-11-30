#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur Read, Edit, Write, MultiEdit, Grep et Bash.
// Rôle : une clé secrète ne passe jamais par Claude, ni par le code, ni par git.
//
// Refuse : lire ou écrire un fichier .env (sauf .env.example) ; écrire une clé secrète dans un fichier ;
// un nom NEXT_PUBLIC_ devant un secret ; ajouter un .env à git.
// Pourquoi : une clé lue par Claude passe dans la conversation ; une clé dans le code finit sur GitHub ;
// une variable NEXT_PUBLIC_ part dans le navigateur de chaque visiteur.

import { estLance, lancerGarde } from "../commun.mjs";
import { contenuApres } from "../lib/edition.mjs";
import { estFichierEnvProtege, fichiersEnvCites } from "../lib/fichiers-env.mjs";
import { contexteProjet } from "../lib/projet.mjs";
import { trouverNomPublicSecret, trouverSecret } from "../lib/secrets.mjs";
import { commandePrincipale, segments } from "../lib/shell.mjs";

const MSG_ENV = [
  "Bloqué : ce fichier contient tes clés secrètes. Claude ne doit ni le lire ni l'écrire.",
  "Pourquoi : une clé lue par Claude passe dans la conversation, d'où elle peut fuiter.",
  "À la place : copie ta clé sur le site, puis dis copié : /configpro:cles la range sans la lire. Pour voir quelles clés sont là : /configpro:cles verifier.",
].join("\n");

const msgSecret = (type) =>
  [
    `Bloqué : un secret (${type}) allait être écrit dans un fichier.`,
    "Pourquoi : un fichier finit sur GitHub, et une clé publiée peut être utilisée par n'importe qui.",
    "À la place : range la clé avec /configpro:cles, puis lis-la dans le code avec process.env.NOM_DE_LA_CLE, côté serveur.",
  ].join("\n");

const msgPublic = (nom) =>
  [
    `Bloqué : ${nom} est un secret qui porte le préfixe NEXT_PUBLIC_.`,
    "Pourquoi : le préfixe NEXT_PUBLIC_ envoie la valeur dans le navigateur de chaque visiteur.",
    "À la place : retire NEXT_PUBLIC_ du nom et utilise la clé seulement côté serveur (server action ou route API).",
  ].join("\n");

const MSG_GIT = [
  "Bloqué : un fichier de clés (.env) allait partir dans git.",
  "Pourquoi : tout ce qui est dans git finit sur GitHub, avec tes clés.",
  "À la place : ajoute .env et .env.* au .gitignore (en gardant !.env.example), puis recommence.",
].join("\n");

const SURS = new Set(["ls", "test", "[", "touch"]);
const GLOB_ENV = /(?:^|[\\/{,])\.env(?!\.example\b)/;

function segmentSur(w, segment) {
  const [c, s] = w;
  if (SURS.has(c)) return true;
  if (c === "git" && ["status", "check-ignore", "ls-files"].includes(s)) return true;
  if (c === "git" && s === "rm" && w.includes("--cached")) return true;
  if ((c === "echo" || c === "printf") && />>?\s*\.gitignore\b/.test(segment)) return true;
  return false;
}

function deciderBash(commande, ctx) {
  const nom = trouverNomPublicSecret(commande);
  if (nom) return { refus: msgPublic(nom) };
  for (const segment of segments(commande)) {
    const w = commandePrincipale(segment);
    if (w[0] === "git" && w[1] === "add") {
      if (fichiersEnvCites(segment).length) return { refus: MSG_GIT };
      const large = w.slice(2).some((a) => ["-A", "--all", ".", ":/"].includes(a));
      if (large && ctx.envEnAttente().length) return { refus: MSG_GIT };
      continue;
    }
    if (w[0] === "git" && w[1] === "commit") {
      const tout = w.slice(2).some((a) => a === "--all" || /^-[a-zA-Z]*a/.test(a));
      if (ctx.envIndexes().length || (tout && ctx.envModifies().length)) return { refus: MSG_GIT };
      continue;
    }
    if (fichiersEnvCites(segment).length && !segmentSur(w, segment)) return { refus: MSG_ENV };
  }
  return null;
}

export function decider(entree, ctx) {
  const outil = entree?.tool_name;
  const e = entree?.tool_input ?? {};
  if (outil === "Read" || outil === "Grep") {
    const chemins = [e.file_path, e.path].filter(Boolean).map(String);
    const viseEnv = chemins.some((c) => estFichierEnvProtege(c) || fichiersEnvCites(c).length) || (e.glob && GLOB_ENV.test(String(e.glob)));
    return viseEnv ? { refus: MSG_ENV } : null;
  }
  if (outil === "Edit" || outil === "Write" || outil === "MultiEdit") {
    if (estFichierEnvProtege(e.file_path)) return { refus: MSG_ENV };
    const contenu = contenuApres(outil, e, ctx.lireFichier) ?? "";
    const type = trouverSecret(contenu);
    if (type) return { refus: msgSecret(type) };
    const nom = trouverNomPublicSecret(contenu);
    return nom ? { refus: msgPublic(nom) } : null;
  }
  if (outil === "Bash" || outil === "PowerShell") return deciderBash(String(e.command ?? ""), ctx);
  return null;
}

if (estLance(import.meta.url)) lancerGarde(decider, contexteProjet).catch(() => process.exit(0));
