#!/usr/bin/env node
// Moment : avant un outil (PreToolUse), sur Bash, Write, Edit, MultiEdit et le SQL du MCP Supabase.
// Rôle : rien ne part en production sans la checklist de /configpro:deployer et sans la confirmation de l'élève.
//
// Prod = vercel --prod, git push vers main, migration ou écriture SQL sur la base prod de configpro.json.
// Le tampon .configpro/checklist.json (écrit par scripts/tampon.mjs) doit dater de moins de 30 minutes,
// porter le SHA de HEAD et n'avoir que des résultats verts. Alors la garde demande confirmation.
// Elle refuse aussi d'écrire le tampon autrement que par scripts/tampon.mjs.

import { estLance, lancerGarde, refuserOutil } from "../commun.mjs";
import { contexteProjet } from "../lib/projet.mjs";
import { commandePrincipale, segments } from "../lib/shell.mjs";
import { lectureSeule } from "../lib/sql.mjs";

const MCP_SQL = /^mcp__.*supabase.*__(apply_migration|execute_sql)$/;
const TAMPON = /(?:^|[\\/])\.configpro[\\/]checklist\.json$/;
const TAMPON_CITE = /\.configpro[\\/]checklist\.json/;
const BRANCHES_PROD = new Set(["main", "master"]);
const DUREE_MAX = 30 * 60 * 1000;
const LIBELLES = { build: "Build", lint: "Lint", tests: "Tests", secrets: "Secrets", rls: "RLS", dependances: "Dépendances", supabase: "Supabase", relecture: "Relecture" };

const MSG_DEPLOYER = [
  "Bloqué : mise en production sans vérification.",
  "Pourquoi : la production, c'est ton vrai site et ta vraie base, pour tous tes visiteurs.",
  "À la place : tape /configpro:deployer. Il vérifie le projet, fait relire la sécurité, puis met en ligne avec ta confirmation.",
].join("\n");

const MSG_TAMPON = [
  "Bloqué : le tampon de vérification ne s'écrit qu'avec scripts/tampon.mjs.",
  "Pourquoi : ce tampon autorise la mise en production ; il doit venir d'une vraie vérification.",
  "À la place : passe par /configpro:deployer.",
].join("\n");

const MSG_ERREUR = "Bloqué : la vérification avant la production a échoué. Relance /configpro:deployer.";

function cibleRefspec(r) {
  const cible = r.includes(":") ? r.slice(r.lastIndexOf(":") + 1) : r;
  return cible.replace(/^\+/, "").replace(/^refs\/heads\//, "");
}

function pousseVersProd(args, ctx) {
  if (args.includes("--all") || args.includes("--mirror")) return true;
  const refspecs = args.filter((a) => !a.startsWith("-")).slice(1);
  if (!refspecs.length) return BRANCHES_PROD.has(ctx.branche());
  return refspecs.some((r) => {
    const cible = cibleRefspec(r);
    return BRANCHES_PROD.has(cible) || (cible === "HEAD" && BRANCHES_PROD.has(ctx.branche()));
  });
}

// vercel : prod = promote, rollback, alias set, ou (deploy / sans sous-commande / redeploy) visant la production.
// vercel ls --prod, inspect --prod, build --prod, env ls ne mettent rien en ligne.
function vercelProd(w) {
  const sous = w[1] && !w[1].startsWith("-") ? w[1] : null;
  if (sous === "promote" || sous === "rollback" || (sous === "alias" && w[2] === "set")) return true;
  const visee = w.includes("--prod") || w.includes("--production") || w.includes("--target=production") || w.some((a, i) => a === "--target" && w[i + 1] === "production");
  const sousDeploy = sous === null || ["deploy", "redeploy"].includes(sous) || /[\\/.~]/.test(sous); // un chemin = un déploiement
  return sousDeploy && visee;
}

export function actionProd(entree, ctx) {
  const outil = String(entree?.tool_name ?? "");
  const e = entree?.tool_input ?? {};
  const refProd = () => ctx.config()?.supabase?.prod || null;
  if (MCP_SQL.test(outil)) {
    if (!refProd() || e.project_id !== refProd()) return null;
    if (outil.endsWith("__execute_sql") && lectureSeule(e.query)) return null;
    return "base";
  }
  if (outil !== "Bash" && outil !== "PowerShell") return null;
  for (const segment of segments(e.command)) {
    const w = commandePrincipale(segment);
    if (w[0] === "vercel" && vercelProd(w)) return "site";
    if (w[0] === "gh" && w[1] === "pr" && w[2] === "merge") return "site";
    if (w[0] === "git" && w[1] === "push" && pousseVersProd(w.slice(2), ctx)) return "site";
    if (w[0] === "supabase" && refProd()) {
      if (w[1] === "db" && w[2] === "push" && ctx.refLiee() === refProd()) return "base";
      if (w[1] === "link" && w.some((a, i) => a === `--project-ref=${refProd()}` || (a === "--project-ref" && w[i + 1] === refProd()))) return "base";
    }
  }
  return null;
}

function tamponValide(t, ctx) {
  if (!t || typeof t.resultats !== "object" || t.resultats === null) return false;
  const valeurs = Object.values(t.resultats);
  const age = ctx.maintenant() - Date.parse(t.date);
  return t.sha === ctx.sha() && age <= DUREE_MAX && valeurs.length > 0 && valeurs.every((v) => v === true);
}

export function decider(entree, ctx) {
  const outil = String(entree?.tool_name ?? "");
  const e = entree?.tool_input ?? {};
  if (["Write", "Edit", "MultiEdit"].includes(outil)) return TAMPON.test(String(e.file_path ?? "")) ? { refus: MSG_TAMPON } : null;
  if ((outil === "Bash" || outil === "PowerShell") && TAMPON_CITE.test(String(e.command ?? ""))) return { refus: MSG_TAMPON };
  const action = actionProd(entree, ctx);
  if (!action) return null;
  const t = ctx.tampon();
  if (!tamponValide(t, ctx)) return { refus: MSG_DEPLOYER };
  const coches = Object.keys(t.resultats).map((k) => `${LIBELLES[k] ?? k} ✅`).join(" ");
  const quoi = action === "base" ? "Tu vas modifier la base de PRODUCTION, celle de tes vrais utilisateurs." : "Tu vas mettre ton site en ligne pour tout le monde.";
  return { confirmation: `${quoi}\n${coches}\nConfirme seulement si tu as testé la preview.` };
}

// En cas d'erreur interne : refuser si l'action ressemble à de la prod, laisser passer sinon.
const RESSEMBLE_PROD = /vercel|git\s|gh\s+pr|supabase|apply_migration|execute_sql|checklist\.json/;
const surErreur = (entree) => (RESSEMBLE_PROD.test(JSON.stringify(entree ?? {})) ? refuserOutil(MSG_ERREUR) : "");

if (estLance(import.meta.url)) lancerGarde(decider, contexteProjet, surErreur).catch(() => process.exit(0));
