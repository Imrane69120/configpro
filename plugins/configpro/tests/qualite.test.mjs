// Tests des hooks du pack. Lance : node --test
// Chaque hook est testé deux fois : sa règle seule, puis le vrai script avec une vraie entrée JSON.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import * as bonAgent from "../hooks/qualite/bon-agent.mjs";
import * as garder from "../hooks/qualite/garder-mes-mots.mjs";
import * as parler from "../hooks/qualite/parler-simple.mjs";
import * as proteger from "../hooks/qualite/proteger-tests.mjs";
import * as rappel from "../hooks/qualite/rappel-doc.mjs";

const ICI = join(dirname(fileURLToPath(import.meta.url)), "..", "hooks", "qualite");

// Lance un hook comme Claude Code : JSON sur l'entrée standard, réponse sur la sortie.
function lancer(hook, entree) {
  const r = spawnSync(process.execPath, [join(ICI, hook)], { input: JSON.stringify(entree), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout) : null;
}

function projetTemporaire() {
  const p = mkdtempSync(join(tmpdir(), "pack-hooks-"));
  mkdirSync(join(p, ".claude"));
  return p;
}

// parler-simple
test("parler-simple refuse un compte rendu en jargon", () => {
  const msg = "Fait : revert de 374d9f7 sur la branche, e2e vert, voir src/app/page.tsx et le diff.";
  assert.ok(parler.decider(msg));
});

test("parler-simple laisse passer une réponse claire", () => {
  const msg = "La page d'accueil charge en une seconde.\n- Preuve : capture sur téléphone et ordinateur.\n- Reste : le formulaire de contact.";
  assert.equal(parler.decider(msg), null);
});

test("parler-simple refuse un geste technique demandé à l'humain", () => {
  const msg = "Presque fini.\n\nÀ toi :\n```\nlance git rebase sur la branche puis le build\n```";
  assert.ok(parler.decider(msg).includes("geste technique"));
});

test("parler-simple laisse passer un geste que seul l'humain peut faire", () => {
  const msg = "Tout est prêt.\n\nÀ toi :\n```\nConnecte-toi à ton compte Stripe dans ton navigateur.\n```";
  assert.equal(parler.decider(msg), null);
});

test("parler-simple laisse passer l'explication quand la question était technique", () => {
  const msg = "Le hook bloque sur commit, branche, diff et build dans src/hooks/a.ts.";
  assert.equal(parler.decider(msg, "pourquoi mon hook bloque ?"), null);
});

test("parler-simple ne compte pas un lien cliquable", () => {
  assert.deepEqual(parler.trouverJargon("Voir [le rapport](docs/rapport.md)."), []);
});

test("parler-simple, script réel : bloque une fois, puis laisse finir", () => {
  const msg = "Fait : revert de 374d9f7 sur la branche, e2e vert, voir src/app/page.tsx et le diff.";
  assert.equal(lancer("parler-simple.mjs", { last_assistant_message: msg }).decision, "block");
  assert.equal(lancer("parler-simple.mjs", { last_assistant_message: msg, stop_hook_active: true }), null);
});

// tests-avant-fini
test("tests-avant-fini ne fait rien sans fichier de réglage", () => {
  const p = projetTemporaire();
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "a" }), null);
});

test("tests-avant-fini bloque sur des tests rouges, laisse finir sur des tests verts", () => {
  const p = projetTemporaire();
  const echoue = `${JSON.stringify(process.execPath)} -e "console.log('1 test rouge'); process.exit(1)"`;
  writeFileSync(join(p, ".claude", "tests-avant-fini.txt"), `# commande de test\n${echoue}\n`);
  const r = lancer("tests-avant-fini.mjs", { cwd: p, session_id: "b" });
  assert.equal(r.decision, "block");
  assert.ok(r.reason.includes("1 test rouge"));
  writeFileSync(join(p, ".claude", "tests-avant-fini.txt"), `${JSON.stringify(process.execPath)} -e "process.exit(0)"\n`);
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "b", stop_hook_active: true }), null);
});

test("tests-avant-fini laisse finir après 3 refus dans le même tour", () => {
  const p = projetTemporaire();
  writeFileSync(join(p, ".claude", "tests-avant-fini.txt"), `${JSON.stringify(process.execPath)} -e "process.exit(1)"\n`);
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "c" }).decision, "block");
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "c", stop_hook_active: true }).decision, "block");
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "c", stop_hook_active: true }).decision, "block");
  assert.equal(lancer("tests-avant-fini.mjs", { cwd: p, session_id: "c", stop_hook_active: true }), null);
});

test("tests-avant-fini ne relance pas les tests si le code n'a pas changé", () => {
  const p = projetTemporaire();
  execFileSync("git", ["init", "-q"], { cwd: p });
  const compteur = join(p, "passages.txt");
  const script = `require('fs').appendFileSync(${JSON.stringify(compteur)}, 'x')`;
  writeFileSync(join(p, ".claude", "tests-avant-fini.txt"), `${JSON.stringify(process.execPath)} -e ${JSON.stringify(script)}\n`);
  lancer("tests-avant-fini.mjs", { cwd: p, session_id: "d" });
  lancer("tests-avant-fini.mjs", { cwd: p, session_id: "d" });
  lancer("tests-avant-fini.mjs", { cwd: p, session_id: "d" });
  const passages = execFileSync(process.execPath, ["-e", `process.stdout.write(String(require('fs').readFileSync(${JSON.stringify(compteur)},'utf8').length))`], { encoding: "utf8" });
  assert.equal(Number(passages), 1, `tests lancés ${passages} fois`);
  // Un vrai changement de code relance les tests.
  writeFileSync(join(p, "app.js"), "console.log(1)\n");
  lancer("tests-avant-fini.mjs", { cwd: p, session_id: "d" });
  const apres = execFileSync(process.execPath, ["-e", `process.stdout.write(String(require('fs').readFileSync(${JSON.stringify(compteur)},'utf8').length))`], { encoding: "utf8" });
  assert.equal(Number(apres), 2);
});

// proteger-tests
test("proteger-tests : motifs simples", () => {
  assert.ok(proteger.motifVersRegex("tests/**").test("tests/a/b.test.ts"));
  assert.ok(proteger.motifVersRegex("**/*.test.ts").test("src/a.test.ts"));
  assert.ok(proteger.motifVersRegex("**/*.test.ts").test("a.test.ts"));
  assert.equal(proteger.motifVersRegex("**/*.test.ts").test("src/a.ts"), false);
});

test("proteger-tests refuse un test existant, permet un nouveau test", () => {
  const motifs = ["**/*.test.ts"];
  const projet = "/p";
  assert.ok(proteger.decider({ projet, fichier: "/p/src/a.test.ts", motifs, existe: true }));
  assert.equal(proteger.decider({ projet, fichier: "/p/src/b.test.ts", motifs, existe: false }), null);
  assert.equal(proteger.decider({ projet, fichier: "/p/src/a.ts", motifs, existe: true }), null);
});

test("proteger-tests protège ses propres réglages", () => {
  assert.ok(proteger.decider({ projet: "/p", fichier: "/p/.claude/proteges.txt", motifs: [], existe: true }));
  assert.ok(proteger.decider({ projet: "/p", fichier: "/p/.claude/tests-avant-fini.txt", motifs: [], existe: true }));
  // Première installation : le fichier de réglage n'existe pas encore, sa création est permise.
  assert.equal(proteger.decider({ projet: "/p", fichier: "/p/.claude/tests-avant-fini.txt", motifs: [], existe: false }), null);
});

test("proteger-tests, script réel : refuse l'écriture d'un test existant", () => {
  const p = projetTemporaire();
  writeFileSync(join(p, ".claude", "proteges.txt"), "tests/**\n");
  mkdirSync(join(p, "tests"));
  writeFileSync(join(p, "tests", "a.test.js"), "// test\n");
  const r = lancer("proteger-tests.mjs", { cwd: p, tool_name: "Edit", tool_input: { file_path: join(p, "tests", "a.test.js") } });
  assert.equal(r.hookSpecificOutput.permissionDecision, "deny");
  assert.equal(lancer("proteger-tests.mjs", { cwd: p, tool_name: "Write", tool_input: { file_path: join(p, "tests", "b.test.js") } }), null);
});

// garder-mes-mots
test("garder-mes-mots garde les plus récents sous le budget, dans l'ordre", () => {
  const r = garder.choisir(["un", "deux", "trois"], 16);
  assert.deepEqual(r, ["- deux", "- trois"]);
});

test("garder-mes-mots retire les rappels système et ignore les sorties d'outils", () => {
  assert.equal(garder.nettoyer("<system-reminder>x</system-reminder>  "), null);
  assert.equal(garder.nettoyer("non, garde le bleu <system-reminder>x</system-reminder>"), "non, garde le bleu");
});

test("garder-mes-mots, script réel : réinjecte mes mots après un résumé", () => {
  const p = projetTemporaire();
  const journal = join(p, "session.jsonl");
  const lignes = [
    { type: "user", message: { content: "Fais la page d'accueil en bleu." } },
    { type: "assistant", message: { content: [{ type: "text", text: "Fait." }] } },
    { type: "user", message: { content: [{ type: "tool_result", content: "sortie" }] } },
    { type: "user", message: { content: [{ type: "text", text: "Non, jamais de dégradé." }] } },
  ];
  writeFileSync(journal, lignes.map((l) => JSON.stringify(l)).join("\n"));
  const r = lancer("garder-mes-mots.mjs", { source: "compact", transcript_path: journal });
  const ctx = r.hookSpecificOutput.additionalContext;
  assert.ok(ctx.includes("- Fais la page d'accueil en bleu.\n- Non, jamais de dégradé."));
  assert.ok(!ctx.includes("sortie"));
  assert.equal(lancer("garder-mes-mots.mjs", { source: "startup", transcript_path: journal }), null);
});

// bon-agent
test("bon-agent refuse Explore sur un gros modèle, accepte haiku", () => {
  assert.ok(bonAgent.decider({ subagent_type: "Explore", model: "opus" }));
  assert.equal(bonAgent.decider({ subagent_type: "Explore", model: "haiku" }), null);
  assert.equal(bonAgent.decider({ subagent_type: "Explore" }), null);
});

test("bon-agent envoie la critique visuelle à visual-critic", () => {
  assert.ok(bonAgent.decider({ subagent_type: "code-reviewer", prompt: "Note les captures de l'accueil" }));
  assert.equal(bonAgent.decider({ subagent_type: "code-reviewer", prompt: "Relis ce diff" }), null);
});

test("bon-agent, script réel : refus au format attendu", () => {
  const r = lancer("bon-agent.mjs", { tool_name: "Agent", tool_input: { subagent_type: "Explore", model: "opus" } });
  assert.equal(r.hookSpecificOutput.permissionDecision, "deny");
});

// rappel-doc
test("rappel-doc se déclenche sur un outil connu ou une API à brancher", () => {
  assert.ok(rappel.decider("Ajoute le paiement Stripe sur la page prix"));
  assert.ok(rappel.decider("Branche l'API de mon CRM"));
  assert.equal(rappel.decider("Le titre est trop gros"), null);
});

test("rappel-doc, script réel : ajoute la consigne au contexte", () => {
  const r = lancer("rappel-doc.mjs", { prompt: "Connecte Supabase à mon app" });
  assert.equal(r.hookSpecificOutput.hookEventName, "UserPromptSubmit");
  assert.ok(r.hookSpecificOutput.additionalContext.includes("doc officielle"));
});

// configPRO
test("bon-agent nomme l'agent visuel du plugin", () => {
  assert.ok(bonAgent.decider({ subagent_type: "code-reviewer", prompt: "Note les captures de l'accueil" }).includes("configpro:visual-critic"));
});

test("parler-simple laisse passer les messages types de superpowers (risque R1)", () => {
  const messages = [
    "Spec écrit dans `docs/superpowers/specs/2026-11-30-notes-design.md`. Relis-le et dis-moi si tu veux changer quelque chose avant que j'écrive le plan.",
    "Plan complete and saved to `docs/superpowers/plans/2026-11-30-notes.md`. Two execution options: 1. Subagent-Driven (recommended) 2. Inline Execution. Which approach?",
    "Implementation complete. What would you like to do? 1. Merge back to main locally 2. Push and create a Pull Request 3. Keep the branch as-is 4. Discard this work",
    "Tout est fait et les tests passent.\n- Preuve : 12 tests verts.\n- Pour garder ce travail : tape /configpro:sauvegarder.",
  ];
  for (const m of messages) assert.equal(parler.decider(m), null, m);
});
