import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { frontmatter, RACINE } from "./aide.mjs";

const skill = (s) => join(RACINE, "skills", s, "SKILL.md");

test("cles, securite et expliquer se lancent aussi d'eux-mêmes ; sauvegarder seulement à la main", () => {
  for (const s of ["cles", "securite", "expliquer"]) assert.notEqual(frontmatter(skill(s))["disable-model-invocation"], "true", s);
  assert.equal(frontmatter(skill("sauvegarder"))["disable-model-invocation"], "true");
});

test("cles et securite appellent leurs scripts par le chemin du plugin", () => {
  assert.ok(readFileSync(skill("cles"), "utf8").includes("${CLAUDE_PLUGIN_ROOT}/scripts/env.mjs"));
  assert.ok(readFileSync(skill("securite"), "utf8").includes("${CLAUDE_PLUGIN_ROOT}/scripts/audit.mjs"));
});

test("relecteur-securite est en lecture seule", () => {
  const f = frontmatter(join(RACINE, "agents", "relecteur-securite.md"));
  assert.equal(f.name, "relecteur-securite");
  assert.equal(f.tools, "Read, Grep, Glob");
});
