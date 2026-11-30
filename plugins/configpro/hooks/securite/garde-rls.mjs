#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur Write, Edit, MultiEdit et le SQL du MCP Supabase.
// Rôle : chaque table exposée par Supabase a sa RLS et ses policies ; une clé secrète Supabase
// ne part jamais dans le navigateur.
// Pourquoi : sans RLS, la clé publique du site suffit pour lire et modifier toute la table.

import { fileURLToPath } from "node:url";
import { estLance, lancerGarde } from "../commun.mjs";
import { contenuApres } from "../lib/edition.mjs";
import { contexteProjet } from "../lib/projet.mjs";
import { analyserRls } from "../lib/sql.mjs";

export const MODELE = fileURLToPath(new URL("../../modeles/table-avec-rls.sql", import.meta.url));
const MIGRATION = /(?:^|[\\/])supabase[\\/]migrations[\\/][^\\/]+\.sql$/i;
const CODE = /\.(?:ts|tsx|js|jsx|mjs)$/i;
const DIRECTIVE_CLIENT = /^\s*(['"])use client\1/m;
const SECRET_SERVEUR = /SERVICE_ROLE|SUPABASE_SECRET_KEY|sb_secret_/;
const MCP_SQL = /^mcp__.*supabase.*__(apply_migration|execute_sql)$/;

const MESSAGES = {
  "sans-rls": (t) => [
    `Bloqué : la table ${t} est créée sans RLS (Row Level Security, les règles d'accès ligne par ligne).`,
    `Pourquoi : sans RLS, n'importe qui peut lire et modifier ta table ${t} avec la clé publique de ton site.`,
    `À la place : dans la même migration, ajoute « alter table public.${t} enable row level security; » et ses policies. Modèle complet : ${MODELE}`,
  ],
  "sans-policy": (t) => [
    `Bloqué : la table ${t} a la RLS, mais aucune policy.`,
    "Pourquoi : sans policy, personne ne pourra lire la table, même pas toi.",
    `À la place : ajoute ses policies dans la même migration. Modèle : ${MODELE}`,
  ],
  "rls-desactivee": (t) => [
    `Bloqué : cette migration désactive la RLS de la table ${t}.`,
    "Pourquoi : la table redeviendrait lisible et modifiable par tout le monde.",
    "À la place : garde la RLS et corrige plutôt la policy qui bloque.",
  ],
};

const MSG_CLIENT = [
  "Bloqué : une clé secrète Supabase serait utilisée dans un fichier qui tourne dans le navigateur ('use client').",
  "Pourquoi : tout ce qui est dans ce fichier est envoyé à chaque visiteur, clé comprise.",
  "À la place : fais l'appel dans une server action ou une route API, côté serveur.",
].join("\n");

function jugerSql(sql) {
  const { problemes, avertissements } = analyserRls(sql);
  if (problemes.length) return { refus: MESSAGES[problemes[0].type](problemes[0].table).join("\n") };
  if (avertissements.length) {
    const tables = [...new Set(avertissements.map((a) => a.table))].join(", ");
    return {
      contexte: `Attention : une policy d'écriture de ${tables} accepte tout le monde (using (true) ou with check (true)). C'est rarement voulu : l'élève doit confirmer que n'importe quel visiteur peut écrire dans cette table.`,
    };
  }
  return null;
}

export function decider(entree, ctx) {
  const outil = String(entree?.tool_name ?? "");
  const e = entree?.tool_input ?? {};
  if (MCP_SQL.test(outil)) return jugerSql(String(e.query ?? ""));
  if (!["Write", "Edit", "MultiEdit"].includes(outil)) return null;
  const chemin = String(e.file_path ?? "");
  if (MIGRATION.test(chemin)) return jugerSql(contenuApres(outil, e, ctx.lireFichier) ?? "");
  if (CODE.test(chemin)) {
    const contenu = contenuApres(outil, e, ctx.lireFichier) ?? "";
    if (DIRECTIVE_CLIENT.test(contenu) && SECRET_SERVEUR.test(contenu)) return { refus: MSG_CLIENT };
  }
  return null;
}

if (estLance(import.meta.url)) lancerGarde(decider, contexteProjet).catch(() => process.exit(0));
