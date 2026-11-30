import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RACINE } from "./aide.mjs";

const REPO = join(RACINE, "..", "..");
const lire = (...p) => readFileSync(join(REPO, ...p), "utf8");

test("le README donne la commande d'installation, la voie de secours et les 3 étapes", () => {
  const r = lire("README.md");
  for (const m of ["claude plugin install configpro --marketplace Imrane69120/configpro", "claude plugin marketplace add Imrane69120/configpro", "/reload-plugins", "/configpro:installer", "/configpro:demarrer"]) assert.ok(r.includes(m), m);
});

test("chaque commande /configpro: citée dans la doc existe", () => {
  const texte = lire("README.md") + lire("docs", "PROMPTS.md");
  const cites = new Set([...texte.matchAll(/\/configpro:([a-z-]+)/g)].map((m) => m[1]));
  for (const s of cites) assert.doesNotThrow(() => readFileSync(join(RACINE, "skills", s, "SKILL.md")), s);
});

test("MAINTENANCE explique comment publier une correction", () => {
  const m = lire("MAINTENANCE.md");
  for (const mot of ["version", "plugin.json", "npm test", "claude plugin validate"]) assert.ok(m.includes(mot), mot);
});
