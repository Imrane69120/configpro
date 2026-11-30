import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { decider } from "../hooks/securite/garde-rls.mjs";
import { ctx, ecrire, lancer, RACINE } from "./aide.mjs";

const USE_CLIENT = "'use " + "client'";
const MIG = "/p/supabase/migrations/0002_clients.sql";
const MODELE = readFileSync(join(RACINE, "modeles", "table-avec-rls.sql"), "utf8");

test("garde-rls refuse une migration sans RLS, avec le chemin du modèle", () => {
  const d = decider(ecrire(MIG, "create table clients (id int);"), ctx());
  assert.match(d.refus, /clients/);
  assert.match(d.refus, /table-avec-rls\.sql/);
});

test("garde-rls accepte le modèle de table", () => {
  assert.equal(decider(ecrire(MIG, MODELE), ctx()), null);
});

test("garde-rls juge le fichier après un Edit", () => {
  const c = ctx({ fichiers: { [MIG]: MODELE } });
  const edit = { tool_name: "Edit", tool_input: { file_path: MIG, old_string: "alter table public.notes enable row level security;", new_string: "" } };
  assert.match(decider(edit, c).refus, /notes/);
});

test("garde-rls juge le SQL du MCP Supabase", () => {
  const appel = { tool_name: "mcp__plugin_supabase_supabase__apply_migration", tool_input: { project_id: "x", name: "n", query: "create table t (id int);" } };
  assert.ok(decider(appel, ctx())?.refus);
});

test("garde-rls avertit sur une policy d'écriture ouverte à tous", () => {
  const sql = `${MODELE}\ncreate policy "ouvert" on public.notes for insert with check (true);`;
  assert.match(decider(ecrire(MIG, sql), ctx()).contexte, /notes/);
});

test("garde-rls refuse une clé secrète dans un fichier client, pas côté serveur", () => {
  assert.ok(decider(ecrire("/p/app/page.tsx", `${USE_CLIENT}\nconst k = process.env.SUPABASE_SECRET_KEY`), ctx())?.refus);
  assert.equal(decider(ecrire("/p/app/actions.ts", "const k = process.env.SUPABASE_SECRET_KEY"), ctx()), null);
});

test("garde-rls ignore un fichier SQL hors des migrations", () => {
  assert.equal(decider(ecrire("/p/notes.sql", "create table x (id int);"), ctx()), null);
});

test("garde-rls, script réel : refus au format attendu", () => {
  const r = lancer("hooks/securite/garde-rls.mjs", { cwd: tmpdir(), tool_name: "Write", tool_input: { file_path: join(tmpdir(), "supabase", "migrations", "1.sql"), content: "create table x (id int);" } });
  assert.equal(r.hookSpecificOutput.permissionDecision, "deny");
});
