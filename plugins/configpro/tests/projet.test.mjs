import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { repondreOutil } from "../hooks/commun.mjs";
import { contexteProjet } from "../hooks/lib/projet.mjs";
import { depotGit } from "./aide.mjs";

test("contexteProjet lit configpro.json, la branche, le SHA, le tampon et la ref liée", () => {
  const { p } = depotGit("dev");
  writeFileSync(join(p, "configpro.json"), JSON.stringify({ supabase: { dev: "d", prod: "refprod" } }));
  mkdirSync(join(p, ".configpro"));
  writeFileSync(join(p, ".configpro", "checklist.json"), JSON.stringify({ sha: "s" }));
  mkdirSync(join(p, "supabase", ".temp"), { recursive: true });
  writeFileSync(join(p, "supabase", ".temp", "project-ref"), "refprod\n");
  const c = contexteProjet(p);
  assert.equal(c.config().supabase.prod, "refprod");
  assert.equal(c.branche(), "dev");
  assert.match(c.sha(), /^[0-9a-f]{40}$/);
  assert.equal(c.tampon().sha, "s");
  assert.equal(c.refLiee(), "refprod");
  assert.ok(c.lireFichier("configpro.json").includes("refprod"));
  assert.equal(c.lireFichier("absent.txt"), null);
});

test("contexteProjet voit un .env non ignoré, et plus une fois ignoré", () => {
  const { p } = depotGit("dev");
  writeFileSync(join(p, ".env.local"), "A=1\n");
  assert.deepEqual(contexteProjet(p).envEnAttente(), [".env.local"]);
  writeFileSync(join(p, ".gitignore"), ".env*\n!.env.example\n");
  assert.deepEqual(contexteProjet(p).envEnAttente(), []);
});

test("contexteProjet hors d'un dépôt git ne plante pas", () => {
  const c = contexteProjet(join(depotGit().p, "inexistant"));
  assert.equal(c.branche(), "");
  assert.deepEqual(c.envIndexes(), []);
  assert.equal(c.config(), null);
});

test("repondreOutil traduit une décision de garde", () => {
  assert.equal(JSON.parse(repondreOutil({ refus: "non" })).hookSpecificOutput.permissionDecision, "deny");
  const ask = JSON.parse(repondreOutil({ confirmation: "sûr ?" })).hookSpecificOutput;
  assert.equal(ask.permissionDecision, "ask");
  assert.equal(ask.permissionDecisionReason, "sûr ?");
  assert.equal(JSON.parse(repondreOutil({ contexte: "info" })).hookSpecificOutput.additionalContext, "info");
  assert.equal(repondreOutil(null), "");
});

test("contexteProjet retrouve la racine du projet depuis un sous-dossier", () => {
  const { p } = depotGit("dev");
  writeFileSync(join(p, "configpro.json"), JSON.stringify({ supabase: { dev: "d", prod: "refprod" } }));
  mkdirSync(join(p, ".configpro"));
  writeFileSync(join(p, ".configpro", "checklist.json"), JSON.stringify({ sha: "s" }));
  mkdirSync(join(p, "supabase", ".temp"), { recursive: true });
  writeFileSync(join(p, "supabase", ".temp", "project-ref"), "refprod\n");
  mkdirSync(join(p, "src", "app"), { recursive: true });
  for (const sous of ["src", join("src", "app")]) {
    const c = contexteProjet(join(p, sous));
    assert.equal(c.config().supabase.prod, "refprod");
    assert.equal(c.tampon().sha, "s");
    assert.equal(c.refLiee(), "refprod");
  }
});

test("contexteProjet remonte jusqu'à configpro.json même sans git", () => {
  const p = mkdtempSync(join(tmpdir(), "configpro-sans-git-"));
  writeFileSync(join(p, "configpro.json"), JSON.stringify({ supabase: { prod: "r" } }));
  mkdirSync(join(p, "a", "b"), { recursive: true });
  assert.equal(contexteProjet(join(p, "a", "b")).config().supabase.prod, "r");
});
