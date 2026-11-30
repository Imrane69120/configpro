import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { decider, MARQUEUR } from "../hooks/accueil.mjs";
import { lancer, RACINE } from "./aide.mjs";

const fauxLire = (fichiers) => (chemin) => fichiers[chemin] ?? null;
const D = join("/maison", ".claude");
const P = "/projet";

test("accueil propose /configpro:installer tant que l'ordinateur n'est pas réglé", () => {
  assert.match(decider({ cwd: P, dossierClaude: D, lire: fauxLire({}) }), /configpro:installer/);
});

test("accueil propose /configpro:demarrer dans un projet Next.js non équipé", () => {
  const fichiers = { [join(D, "CLAUDE.md")]: `x\n${MARQUEUR}\ny`, [join(P, "package.json")]: JSON.stringify({ dependencies: { next: "16.0.0" } }) };
  assert.match(decider({ cwd: P, dossierClaude: D, lire: fauxLire(fichiers) }), /configpro:demarrer/);
});

test("accueil se tait quand tout est en place, ou hors d'un projet Next.js", () => {
  const regle = { [join(D, "CLAUDE.md")]: MARQUEUR };
  assert.equal(decider({ cwd: P, dossierClaude: D, lire: fauxLire({ ...regle, [join(P, "package.json")]: "{}" }) }), null);
  assert.equal(decider({ cwd: P, dossierClaude: D, lire: fauxLire({ ...regle, [join(P, "package.json")]: JSON.stringify({ dependencies: { next: "1" } }), [join(P, "configpro.json")]: "{}" }) }), null);
  assert.equal(decider({ cwd: P, dossierClaude: D, lire: fauxLire(regle) }), null);
});

test("accueil, script réel : lit CLAUDE_CONFIG_DIR", () => {
  const dossier = mkdtempSync(join(tmpdir(), "configpro-claude-"));
  const env = { ...process.env, CLAUDE_CONFIG_DIR: dossier };
  assert.match(lancer("hooks/accueil.mjs", { cwd: dossier }, env).hookSpecificOutput.additionalContext, /configpro:installer/);
  writeFileSync(join(dossier, "CLAUDE.md"), MARQUEUR);
  assert.equal(lancer("hooks/accueil.mjs", { cwd: dossier }, env), null);
});

const config = JSON.parse(readFileSync(join(RACINE, "hooks", "hooks.json"), "utf8"));
const commandes = Object.values(config.hooks).flatMap((groupes) => groupes.flatMap((g) => g.hooks));
const fichierDe = (h) => h.args[0].replace("${CLAUDE_PLUGIN_ROOT}", RACINE);

test("hooks.json : chaque hook est lancé par node en forme exec, et son fichier existe", () => {
  for (const h of commandes) {
    assert.equal(h.type, "command");
    assert.equal(h.command, "node");
    assert.ok(h.args[0].startsWith("${CLAUDE_PLUGIN_ROOT}/hooks/"), h.args[0]);
    assert.ok(existsSync(fichierDe(h)), fichierDe(h));
  }
});

test("hooks.json : les 11 hooks sont branchés, une fois chacun", () => {
  const branches = commandes.map((h) => h.args[0].replace("${CLAUDE_PLUGIN_ROOT}/hooks/", ""));
  const attendus = [
    ...readdirSync(join(RACINE, "hooks", "qualite")).map((f) => `qualite/${f}`),
    ...readdirSync(join(RACINE, "hooks", "securite")).map((f) => `securite/${f}`),
    "accueil.mjs",
  ];
  assert.equal(attendus.length, 11);
  assert.deepEqual([...branches].sort(), attendus.sort());
});

test("hooks.json : les matchers regex sont ancrés", () => {
  for (const groupes of Object.values(config.hooks))
    for (const g of groupes) {
      if (!g.matcher || !/[^A-Za-z0-9_\- ,|]/.test(g.matcher)) continue;
      const re = new RegExp(g.matcher);
      for (const intrus of ["NotebookEdit", "TodoWrite", "BashOutput"]) assert.equal(re.test(intrus), false, `${g.matcher} attrape ${intrus}`);
    }
});

test("hooks.json : chaque hook accepte une entrée vide sans planter", () => {
  const maison = mkdtempSync(join(tmpdir(), "configpro-maison-"));
  mkdirSync(join(maison, ".claude"));
  const env = { ...process.env, HOME: maison, USERPROFILE: maison, CLAUDE_CONFIG_DIR: join(maison, ".claude") };
  for (const h of commandes) {
    const r = spawnSync(process.execPath, [fichierDe(h)], { input: "{}", encoding: "utf8", cwd: maison, env });
    assert.equal(r.status, 0, `${h.args[0]} : ${r.stderr}`);
    if (r.stdout.trim()) JSON.parse(r.stdout);
  }
});

test("hooks.json : PowerShell est surveillé par les gardes secrets, commandes et prod", () => {
  for (const garde of ["garde-secrets", "garde-commandes", "garde-prod"]) {
    const g = config.hooks.PreToolUse.find((x) => x.hooks.some((h) => h.args[0].endsWith(`${garde}.mjs`)));
    assert.ok(new RegExp(g.matcher).test("PowerShell"), garde);
    assert.ok(new RegExp(g.matcher).test("Bash"), garde);
  }
});
