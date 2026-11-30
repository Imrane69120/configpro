import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { auditer, formater } from "../scripts/audit.mjs";
import { CLES, construireTampon } from "../scripts/tampon.mjs";
import { depotGit, FAUX, lancer, RACINE } from "./aide.mjs";

const node = (script, args, cwd) => spawnSync(process.execPath, [join(RACINE, "scripts", script), ...args], { cwd, encoding: "utf8" });

test("auditer trouve un secret avec sa ligne, sans la valeur", () => {
  const l = formater(auditer({ fichiers: [{ chemin: "lib/a.ts", contenu: `x\nconst k = "${FAUX.stripe}"` }], migrations: [] }));
  assert.ok(l.includes("❌ Secrets : lib/a.ts ligne 2 (clé Stripe)"));
  assert.ok(!l.join("\n").includes(FAUX.stripe));
});

test("auditer lit toutes les migrations ensemble, dans l'ordre", () => {
  const r = auditer({
    fichiers: [],
    migrations: [
      { nom: "0001.sql", contenu: "create table notes (id int);" },
      { nom: "0002.sql", contenu: "alter table notes enable row level security; create policy p on notes for select using (true);" },
    ],
  });
  assert.deepEqual(formater(r), ["✅ Secrets : aucune clé secrète dans les fichiers suivis par git", "✅ RLS : chaque table a sa RLS et ses policies"]);
});

test("audit.mjs --json, script réel : une table sans RLS", () => {
  const { p, git } = depotGit("dev");
  mkdirSync(join(p, "supabase", "migrations"), { recursive: true });
  writeFileSync(join(p, "supabase", "migrations", "0001_clients.sql"), "create table clients (id int);\n");
  git("add", "-A");
  const r = node("audit.mjs", ["--json"], p);
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.equal(j.secrets, true);
  assert.equal(j.rls, false);
  assert.ok(j.details.some((l) => l.includes("clients")));
});

const TOUT_VRAI = Object.fromEntries(CLES.map((k) => [k, true]));
const SHA = "a".repeat(40);

test("construireTampon garde les 8 résultats, dans l'ordre", () => {
  const t = construireTampon({ ...TOUT_VRAI, autre: true }, SHA, "2026-11-30T12:00:00.000Z");
  assert.deepEqual(Object.keys(t.resultats), CLES);
  assert.equal(t.sha, SHA);
});

test("construireTampon refuse un résultat manquant ou pas booléen, et l'absence de commit", () => {
  assert.throws(() => construireTampon({ build: true }, SHA, "d"), /manquants/);
  assert.throws(() => construireTampon({ ...TOUT_VRAI, rls: "oui" }, SHA, "d"), /rls/);
  assert.throws(() => construireTampon(TOUT_VRAI, "", "d"), /sauvegarde/);
});

test("tampon.mjs, script réel : la garde prod demande ensuite confirmation pour main", () => {
  const { p } = depotGit("main");
  const r = node("tampon.mjs", [JSON.stringify(TOUT_VRAI)], p);
  assert.equal(r.status, 0, r.stderr);
  assert.match(JSON.parse(readFileSync(join(p, ".configpro", "checklist.json"), "utf8")).sha, /^[0-9a-f]{40}$/);
  const d = lancer("hooks/securite/garde-prod.mjs", { cwd: p, tool_name: "Bash", tool_input: { command: "git push origin main" } });
  assert.equal(d.hookSpecificOutput.permissionDecision, "ask");
});
