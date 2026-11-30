import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { decider } from "../hooks/securite/garde-prod.mjs";
import { bash, ctx, depotGit, ecrire, lancer } from "./aide.mjs";

const CONFIG = { supabase: { dev: "refdev", prod: "refprod" } };
const MAINTENANT = Date.parse("2026-11-30T12:00:00Z");
const RESULTATS = { build: true, lint: true, tests: true, secrets: true, rls: true, dependances: true, supabase: true, relecture: true };
const TAMPON_OK = { sha: "abc123", date: "2026-11-30T11:50:00Z", resultats: RESULTATS };
const migration = (project_id) => ({ tool_name: "mcp__plugin_supabase_supabase__apply_migration", tool_input: { project_id, name: "ajout_titre", query: "alter table notes add column titre text;" } });

test("garde-prod : ce qui ne touche pas la prod passe", () => {
  const c = ctx({ config: CONFIG, branche: "dev" });
  for (const cmd of ["git push origin dev", "git push -u origin dev", "git push", "vercel", "vercel deploy", "npm run build"]) assert.equal(decider(bash(cmd), c), null, cmd);
  assert.equal(decider(migration("refdev"), c), null);
  assert.equal(decider({ tool_name: "mcp__plugin_supabase_supabase__execute_sql", tool_input: { project_id: "refprod", query: "select count(*) from notes" } }, c), null);
});

test("garde-prod refuse la prod sans tampon", () => {
  const c = ctx({ config: CONFIG, branche: "dev" });
  for (const cmd of ["vercel --prod", "npx vercel deploy --prod", "git push origin main", "git push origin dev:main", "git push --all"])
    assert.match(decider(bash(cmd), c)?.refus ?? "", /configpro:deployer/, cmd);
  assert.match(decider(bash("git push"), ctx({ config: CONFIG, branche: "main" }))?.refus ?? "", /configpro:deployer/);
  assert.ok(decider(migration("refprod"), c)?.refus);
});

test("garde-prod refuse un tampon périmé, d'un autre commit ou avec un rouge", () => {
  const base = { config: CONFIG, branche: "main", sha: "abc123", maintenant: MAINTENANT };
  assert.ok(decider(bash("git push origin main"), ctx({ ...base, tampon: { ...TAMPON_OK, date: "2026-11-30T11:00:00Z" } }))?.refus);
  assert.ok(decider(bash("git push origin main"), ctx({ ...base, tampon: { ...TAMPON_OK, sha: "autre" } }))?.refus);
  assert.ok(decider(bash("git push origin main"), ctx({ ...base, tampon: { ...TAMPON_OK, resultats: { ...RESULTATS, rls: false } } }))?.refus);
});

test("garde-prod demande confirmation avec un tampon valide", () => {
  const c = ctx({ config: CONFIG, branche: "main", sha: "abc123", tampon: TAMPON_OK, maintenant: MAINTENANT });
  const site = decider(bash("git push origin main"), c).confirmation;
  assert.match(site, /en ligne pour tout le monde/);
  assert.match(site, /RLS ✅/);
  assert.match(decider(migration("refprod"), c).confirmation, /PRODUCTION/);
});

test("garde-prod : supabase db push et link vers la prod", () => {
  assert.ok(decider(bash("supabase db push"), ctx({ config: CONFIG, refLiee: "refprod" }))?.refus);
  assert.equal(decider(bash("supabase db push"), ctx({ config: CONFIG, refLiee: "refdev" })), null);
  assert.ok(decider(bash("supabase link --project-ref refprod"), ctx({ config: CONFIG }))?.refus);
});

test("garde-prod protège le tampon", () => {
  const c = ctx({ config: CONFIG });
  assert.ok(decider(ecrire("/p/.configpro/checklist.json", "{}"), c)?.refus);
  assert.ok(decider(bash("echo {} > .configpro/checklist.json"), c)?.refus);
  assert.equal(decider(bash("node /x/scripts/tampon.mjs '{}'"), c), null);
  assert.equal(decider(ecrire("/p/app/page.tsx", "x"), c), null);
});

test("garde-prod, script réel : refuse un push sur main sans tampon", () => {
  const { p } = depotGit("main");
  const r = lancer("hooks/securite/garde-prod.mjs", { cwd: p, tool_name: "Bash", tool_input: { command: "git push origin main" } });
  assert.equal(r.hookSpecificOutput.permissionDecision, "deny");
});

test("garde-prod : vercel, seules les vraies actions de prod sont refusées", () => {
  const c = ctx({ config: CONFIG, branche: "dev" });
  for (const cmd of ["vercel --prod", "vercel deploy --prod", "vercel --production", "vercel deploy --target production", "vercel deploy --target=production", "vercel promote x", "vercel rollback", "vercel redeploy dpl_x --target=production", "vercel alias set a b", "vercel@latest --prod", "vercel.cmd deploy --prod"])
    assert.match(decider(bash(cmd), c)?.refus ?? "", /configpro:deployer/, cmd);
  for (const cmd of ["vercel ls --prod", "vercel inspect --prod", "vercel build --prod", "vercel env ls", "vercel ls", "vercel alias ls", "vercel deploy --target=preview"])
    assert.equal(decider(bash(cmd), c), null, cmd);
});

test("garde-prod : gh pr merge est une action prod", () => {
  assert.match(decider(bash("gh pr merge 12 --squash"), ctx({ config: CONFIG }))?.refus ?? "", /configpro:deployer/);
  assert.equal(decider(bash("gh pr view 12"), ctx({ config: CONFIG })), null);
});

test("garde-prod : git -C … push origin main est vu", () => {
  assert.ok(decider(bash("git -C . push origin main"), ctx({ config: CONFIG }))?.refus);
});

test("garde-prod : PowerShell est traité comme Bash", () => {
  assert.ok(decider({ tool_name: "PowerShell", tool_input: { command: "vercel --prod" } }, ctx({ config: CONFIG }))?.refus);
  assert.ok(decider({ tool_name: "PowerShell", tool_input: { command: "echo x > .configpro/checklist.json" } }, ctx({ config: CONFIG }))?.refus);
});

test("garde-prod, script réel : depuis un sous-dossier, la ref prod sans tampon est refusée", () => {
  const { p } = depotGit("dev");
  writeFileSync(join(p, "configpro.json"), JSON.stringify(CONFIG));
  mkdirSync(join(p, "src"));
  const sortie = lancer("hooks/securite/garde-prod.mjs", { ...migration("refprod"), cwd: join(p, "src") });
  assert.equal(sortie.hookSpecificOutput.permissionDecision, "deny");
});
