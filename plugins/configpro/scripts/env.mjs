#!/usr/bin/env node
// configPRO : range une clé sans jamais l'afficher, vérifie les clés, les envoie à Vercel.
// Lancé par Claude depuis le skill /configpro:cles. Aucune valeur n'est jamais écrite à l'écran.
//   node env.mjs ranger NOM [preview|development|production]
//   node env.mjs verifier
//   node env.mjs vers-vercel preview|development|production
// Réécriture en Node de ranger-cle.sh et cles-vers-vercel.sh (kit GTM), pour Mac, Windows et Linux.

import { execFileSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estLance } from "../hooks/commun.mjs";

const NOM_VALIDE = /^[A-Z][A-Z0-9_]*$/;
const CIBLES = new Set(["preview", "development", "production"]);
// Ces trois clés viennent du projet Supabase prod : jamais copiées depuis .env.local (projet dev).
export const SUPABASE_PROD = new Set(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]);

export function lireVariables(texte) {
  const res = new Map();
  for (const ligne of String(texte ?? "").split(/\r?\n/)) {
    const m = ligne.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (m) res.set(m[1], m[2]);
  }
  return res;
}

export function remplacerVariable(texte, nom, valeur) {
  const lignes = String(texte ?? "")
    .split(/\r?\n/)
    .filter((l) => !l.startsWith(`${nom}=`));
  while (lignes.length && lignes[lignes.length - 1] === "") lignes.pop();
  lignes.push(`${nom}=${valeur}`);
  return `${lignes.join("\n")}\n`;
}

export function problemeValeur(valeur) {
  if (!valeur) return "Le presse-papier est vide. Recopie la valeur sur le site, puis redis copié.";
  if (/\s/.test(valeur)) return "Le presse-papier contient une phrase, pas une clé. Recopie seulement la clé.";
  return null;
}

const MSG_VERCEL_ABSENT = "La commande vercel n'est pas installée : npm i -g vercel";
const vercelAbsent = (e) => e?.code === "ENOENT";

const reussite = (ligne) => ({ code: 0, lignes: [ligne] });
const echec = (ligne) => ({ code: 1, lignes: [ligne] });

export function executer(args, d) {
  const [action, nom, cible] = args;
  const lire = (fichier) => {
    try {
      return d.lireFichier(join(d.cwd, fichier));
    } catch {
      return null;
    }
  };

  if (action === "ranger") {
    if (!NOM_VALIDE.test(nom ?? "")) return echec("Donne un nom en majuscules, par exemple SUPABASE_SECRET_KEY.");
    if (cible && !CIBLES.has(cible)) return echec("La cible doit être preview, development ou production.");
    let valeur;
    try {
      valeur = String(d.lirePressePapier()).trim();
    } catch {
      return echec("Presse-papier introuvable sur cet ordinateur. Colle la clé toi-même dans .env.local, sur une ligne NOM=valeur.");
    }
    const probleme = problemeValeur(valeur);
    if (probleme) return echec(probleme);
    let ou;
    if (cible) {
      try {
        d.envoyerVercel(nom, cible, valeur);
      } catch (e) {
        return echec(vercelAbsent(e) ? MSG_VERCEL_ABSENT : "Vercel a refusé. Lance vercel link dans ce dossier, puis recommence.");
      }
      ou = `Vercel (${cible})`;
    } else {
      d.ecrireFichier(join(d.cwd, ".env.local"), remplacerVariable(lire(".env.local"), nom, valeur));
      ou = ".env.local";
    }
    d.viderPressePapier();
    return reussite(`${nom} rangée dans ${ou}, ${valeur.length} caractères. Presse-papier vidé.`);
  }

  if (action === "verifier") {
    const exemple = lire(".env.example");
    if (exemple === null) return echec("Pas de .env.example dans ce dossier. Lance /configpro:demarrer d'abord.");
    const local = lireVariables(lire(".env.local"));
    const lignes = [...lireVariables(exemple).keys()].map((n) => `${local.get(n) ? "✅" : "❌"} ${n}`);
    return { code: lignes.some((l) => l.startsWith("❌")) ? 1 : 0, lignes };
  }

  if (action === "vers-vercel") {
    const environnement = nom;
    if (!CIBLES.has(environnement ?? "")) return echec("Indique preview, development ou production.");
    const local = lireVariables(lire(".env.local"));
    if (!local.size) return echec("Pas de clé dans .env.local. Range-les d'abord avec /configpro:cles.");
    const lignes = [];
    let code = 0;
    for (const [n, v] of local) {
      if (environnement === "production" && SUPABASE_PROD.has(n)) {
        lignes.push(`${n} : à ajouter avec la valeur du projet prod (ranger ${n} production)`);
        continue;
      }
      try {
        d.envoyerVercel(n, environnement, v);
        lignes.push(`${n} : ajoutée`);
      } catch (e) {
        code = 1;
        if (vercelAbsent(e)) {
          lignes.push(MSG_VERCEL_ABSENT);
          break;
        }
        lignes.push(`${n} : refusée par Vercel. Lance vercel link, puis recommence.`);
      }
    }
    return { code, lignes };
  }

  return echec("Utilisation : env.mjs ranger NOM [preview|development|production] | verifier | vers-vercel CIBLE");
}

function lirePressePapier() {
  const essais =
    process.platform === "win32"
      ? [["powershell.exe", ["-NoProfile", "-Command", "Get-Clipboard"]]]
      : process.platform === "darwin"
        ? [["pbpaste", []]]
        : [["wl-paste", ["--no-newline"]], ["xclip", ["-selection", "clipboard", "-o"]], ["xsel", ["--clipboard", "--output"]]];
  for (const [commande, args] of essais) {
    try {
      return execFileSync(commande, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      // on essaie l'outil suivant
    }
  }
  throw new Error("presse-papier introuvable");
}

function viderPressePapier() {
  try {
    if (process.platform === "win32") execFileSync("powershell.exe", ["-NoProfile", "-Command", "Set-Clipboard -Value ' '"], { stdio: "ignore" });
    else if (process.platform === "darwin") execFileSync("pbcopy", [], { input: "", stdio: ["pipe", "ignore", "ignore"] });
    else execFileSync("wl-copy", ["--clear"], { stdio: "ignore" });
  } catch {
    // vider est un plus : on ne bloque pas
  }
}

const reels = {
  cwd: process.cwd(),
  lireFichier: (p) => readFileSync(p, "utf8"),
  ecrireFichier: (p, t) => {
    writeFileSync(p, t);
    try {
      chmodSync(p, 0o600);
    } catch {
      // Windows : pas de droits Unix
    }
  },
  lirePressePapier,
  viderPressePapier,
  // La valeur passe par l'entrée standard, jamais dans les arguments. Sur Windows, vercel est un .cmd : il faut un shell.
  envoyerVercel: (nom, cible, valeur) =>
    execFileSync("vercel", ["env", "add", nom, cible, "--force", "--yes"], { input: valeur, stdio: ["pipe", "ignore", "ignore"], shell: process.platform === "win32" }),
};

if (estLance(import.meta.url)) {
  const r = executer(process.argv.slice(2), reels);
  for (const l of r.lignes) console.log(l);
  process.exitCode = r.code;
}
