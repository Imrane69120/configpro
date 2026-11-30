import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { frontmatter, RACINE, skills } from "./aide.mjs";

function fichiersMd(dossier) {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiersMd(join(dossier, e.name)) : e.name.endsWith(".md") ? [join(dossier, e.name)] : [],
  );
}

test("chaque skill a un nom égal à son dossier et une description", () => {
  for (const s of skills()) {
    const f = frontmatter(join(RACINE, "skills", s, "SKILL.md"));
    assert.equal(f.name, s);
    assert.ok((f.description ?? "").length > 20, s);
  }
});

test("aucun texte ne renvoie vers un skill retiré", () => {
  const interdits = [/\/krypton\b/, /\/implement-spec\b/, /(^|\s)\/brainstorm\b/, /Skill tool with `writing-for-agents`/];
  for (const dossier of ["skills", "protocoles", "agents", "installer"])
    for (const f of fichiersMd(join(RACINE, dossier))) {
      const texte = readFileSync(f, "utf8");
      for (const re of interdits) assert.equal(re.test(texte), false, `${f} contient ${re}`);
    }
});

test("les 11 skills sont là, avec le bon mode de lancement", () => {
  const aLaMain = { "grill-me": true, "to-spec": true, retro: true, installer: true, demarrer: true, sauvegarder: true, deployer: true, verify: false, cles: false, securite: false, expliquer: false };
  assert.deepEqual(skills().sort(), Object.keys(aLaMain).sort());
  for (const [s, manuel] of Object.entries(aLaMain))
    assert.equal(frontmatter(join(RACINE, "skills", s, "SKILL.md"))["disable-model-invocation"] === "true", manuel, s);
});

test("deployer suit l'ordre : checklist, relecture, tampon, base, site", () => {
  const t = readFileSync(join(RACINE, "skills", "deployer", "SKILL.md"), "utf8");
  const ordre = ["scripts/audit.mjs", "configpro:relecteur-securite", "scripts/tampon.mjs", "apply_migration", "git merge --ff-only dev"];
  const positions = ordre.map((m) => t.indexOf(m));
  assert.ok(positions.every((p) => p >= 0), JSON.stringify(positions));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});
