import assert from "node:assert/strict";
import { test } from "node:test";
import { decider } from "../hooks/securite/garde-commandes.mjs";
import { bash, lancer } from "./aide.mjs";

const executeSql = (query) => ({ tool_name: "mcp__plugin_supabase_supabase__execute_sql", tool_input: { project_id: "x", query } });

test("garde-commandes refuse rm récursif sous toutes ses formes", () => {
  for (const cmd of ["rm -rf src", "rm -rf node_modules src", "rm -rf ../node_modules", "rm -rf node_modules/x", "rm -fr x", "rm -r -f x", "rm -R x", "sudo rm -rf /", "rm --recursive x", "cd a && rm -rf b"])
    assert.match(decider(bash(cmd))?.refus ?? "", /corbeille/, cmd);
  for (const cmd of ["rm fichier.txt", "rm -f a.log", "npm run build"]) assert.equal(decider(bash(cmd)), null, cmd);
});

test("garde-commandes autorise rm récursif sur les dossiers qui se régénèrent", () => {
  for (const cmd of ["rm -rf node_modules", "rm -rf ./node_modules", "rm -rf .next", "rm -rf dist build .turbo coverage out", "rm -rf .vercel/output", "rm -rf ./.next ./dist", "rm -rf node_modules/"])
    assert.equal(decider(bash(cmd)), null, cmd);
  assert.match(decider(bash("rm -rf src"))?.refus ?? "", /Finder ou l'Explorateur/);
});

test("garde-commandes traite PowerShell comme Bash", () => {
  assert.match(decider({ tool_name: "PowerShell", tool_input: { command: "rm -rf src" } })?.refus ?? "", /corbeille/);
  assert.ok(decider({ tool_name: "PowerShell", tool_input: { command: "git -C . push --force" } })?.refus);
});

test("garde-commandes refuse les push forcés", () => {
  for (const cmd of ["git push --force", "git push -f origin dev", "git push --force-with-lease", "git push origin +dev", "git push -fu origin dev"])
    assert.ok(decider(bash(cmd))?.refus, cmd);
  assert.equal(decider(bash("git push -u origin dev")), null);
});

test("garde-commandes refuse reset --hard et clean -f", () => {
  assert.ok(decider(bash("git reset --hard HEAD~1"))?.refus);
  assert.ok(decider(bash("git clean -fd"))?.refus);
  assert.equal(decider(bash("git reset HEAD~1")), null);
  assert.equal(decider(bash("git clean -n")), null);
});

test("garde-commandes : SQL destructeur dans psql, supabase et execute_sql, pas dans un message de commit", () => {
  assert.ok(decider(bash(`psql "$DB" -c "drop table notes"`))?.refus);
  assert.ok(decider(executeSql("delete from notes"))?.refus);
  assert.ok(decider(executeSql("truncate notes"))?.refus);
  assert.equal(decider(bash('git commit -m "drop table notes"')), null);
  assert.equal(decider(executeSql("select * from notes")), null);
});

test("garde-commandes refuse supabase db reset sur la base distante", () => {
  assert.ok(decider(bash("supabase db reset --linked"))?.refus);
  assert.ok(decider(bash("npx supabase db reset --db-url postgres://x"))?.refus);
  assert.equal(decider(bash("supabase db reset")), null);
});

test("garde-commandes, script réel : refus au format attendu", () => {
  assert.equal(lancer("hooks/securite/garde-commandes.mjs", bash("rm -rf src")).hookSpecificOutput.permissionDecision, "deny");
});
