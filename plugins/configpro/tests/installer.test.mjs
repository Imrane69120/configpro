import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { MARQUEUR } from "../hooks/accueil.mjs";
import { frontmatter, RACINE } from "./aide.mjs";

const lire = (...p) => readFileSync(join(RACINE, ...p), "utf8");

test("CLAUDE.global.md : marqueurs, sections configPRO, moins de 120 lignes", () => {
  const t = lire("installer", "CLAUDE.global.md");
  assert.ok(t.startsWith(MARQUEUR));
  assert.ok(t.trimEnd().endsWith("<!-- configpro:fin -->"));
  for (const titre of ["## Méthode (superpowers)", "## Sécurité de mes apps", "# Compact instructions"]) assert.ok(t.includes(titre), titre);
  assert.ok(t.split("\n").length < 120, `${t.split("\n").length} lignes`);
  assert.ok(t.indexOf("## Sécurité de mes apps") < t.indexOf("## Où chercher le reste"));
});

test("settings.global.json : .env.example lisible, mise à jour automatique de configPRO", () => {
  const s = JSON.parse(lire("installer", "settings.global.json"));
  assert.ok(s.permissions.deny.includes("Read(**/.env.local)"));
  assert.ok(!s.permissions.deny.includes("Read(**/.env.*)"));
  assert.ok(s.permissions.deny.includes("Bash(git push --force-with-lease *)"));
  assert.ok(s.permissions.ask.includes("Bash(git push origin main*)"));
  assert.equal(s.permissions.disableBypassPermissionsMode, "disable");
  assert.deepEqual(s.extraKnownMarketplaces.configpro, { source: { source: "github", repo: "Imrane69120/configpro" }, autoUpdate: true });
});

test("installer se lance seulement à la main", () => {
  assert.equal(frontmatter(join(RACINE, "skills", "installer", "SKILL.md"))["disable-model-invocation"], "true");
});
