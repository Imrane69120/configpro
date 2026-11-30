import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { decider as gardeSecrets } from "../hooks/securite/garde-secrets.mjs";
import { lireVariables } from "../scripts/env.mjs";
import { ctx, ecrire, frontmatter, RACINE } from "./aide.mjs";

const modele = (f) => readFileSync(join(RACINE, "modeles", f), "utf8");

test("le .gitignore modèle protège les clés et le tampon, garde .env.example", () => {
  const g = modele("gitignore.txt").split(/\r?\n/);
  for (const ligne of [".env", ".env.*", "!.env.example", ".configpro/", "node_modules/"]) assert.ok(g.includes(ligne), ligne);
});

test("le .env.example modèle donne les 3 noms Supabase, sans valeur, et passe la garde", () => {
  const texte = modele("env.example.txt");
  assert.deepEqual([...lireVariables(texte).entries()], [["NEXT_PUBLIC_SUPABASE_URL", ""], ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""], ["SUPABASE_SECRET_KEY", ""]]);
  assert.equal(gardeSecrets(ecrire("/p/.env.example", texte), ctx()), null);
});

test("configpro.json et proteges.txt modèles", () => {
  assert.deepEqual(JSON.parse(modele("configpro.json")), { supabase: { dev: "", prod: "" } });
  assert.deepEqual(modele("proteges.txt").trim().split(/\r?\n/), ["tests/**", "**/*.test.ts", "**/*.test.tsx"]);
});

test("demarrer se lance seulement à la main et cite ses modèles", () => {
  const chemin = join(RACINE, "skills", "demarrer", "SKILL.md");
  assert.equal(frontmatter(chemin)["disable-model-invocation"], "true");
  const t = readFileSync(chemin, "utf8");
  for (const f of ["gitignore.txt", "env.example.txt", "configpro.json", "proteges.txt", "table-avec-rls.sql", "scripts/env.mjs"]) assert.ok(t.includes(f), f);
});
