import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { decider } from "../hooks/securite/garde-secrets.mjs";
import { bash, ctx, ecrire, FAUX, lancer, NP } from "./aide.mjs";

const c = ctx();

test("garde-secrets refuse la lecture d'un .env, pas celle de .env.example", () => {
  assert.ok(decider({ tool_name: "Read", tool_input: { file_path: "/p/.env.local" } }, c)?.refus);
  assert.equal(decider({ tool_name: "Read", tool_input: { file_path: "/p/.env.example" } }, c), null);
  assert.ok(decider({ tool_name: "Grep", tool_input: { pattern: "KEY", path: "/p/.env" } }, c)?.refus);
  assert.ok(decider({ tool_name: "Grep", tool_input: { pattern: "KEY", glob: ".env*" } }, c)?.refus);
  assert.equal(decider({ tool_name: "Grep", tool_input: { pattern: "KEY", glob: "*.ts" } }, c), null);
});

test("garde-secrets refuse l'écriture d'un .env", () => {
  assert.match(decider(ecrire("/p/.env.local", "A=1"), c).refus, /configpro:cles/);
});

test("garde-secrets refuse un secret écrit dans le code, laisse passer une clé publique", () => {
  assert.match(decider(ecrire("/p/lib/a.ts", `const k = "${FAUX.stripe}"`), c).refus, /Stripe/);
  assert.match(decider(ecrire("/p/lib/a.ts", `const k = "${FAUX.jwtServiceRole}"`), c).refus, /service_role/);
  assert.equal(decider(ecrire("/p/lib/a.ts", `const k = "${FAUX.sbPublishable}"`), c), null);
});

test("garde-secrets juge un Edit sur le fichier complet", () => {
  const c2 = ctx({ fichiers: { "/p/a.ts": "const k = 'X'" } });
  assert.ok(decider({ tool_name: "Edit", tool_input: { file_path: "/p/a.ts", old_string: "X", new_string: FAUX.sbSecret } }, c2)?.refus);
});

test("garde-secrets refuse NEXT_PUBLIC_ devant un secret", () => {
  assert.ok(decider(ecrire("/p/.env.example", `${NP}SUPABASE_SERVICE_ROLE_KEY=`), c)?.refus);
  assert.equal(decider(ecrire("/p/.env.example", `${NP}TASK_LIMIT=3`), c), null);
  assert.ok(decider(bash(`vercel env add ${NP}STRIPE_SECRET production`), c)?.refus);
});

test("garde-secrets refuse cat .env.local, laisse passer les commandes sûres", () => {
  assert.ok(decider(bash("cat .env.local"), c)?.refus);
  assert.ok(decider(bash("cat .env | grep KEY"), c)?.refus);
  const sures = ["echo .env.local >> .gitignore", "ls -la .env.local", "git check-ignore .env.local", "git rm --cached .env.local", "node /x/scripts/env.mjs verifier", "npm run dev"];
  for (const cmd of sures) assert.equal(decider(bash(cmd), c), null, cmd);
});

test("garde-secrets protège git add et git commit", () => {
  assert.ok(decider(bash("git add .env.local"), c)?.refus);
  assert.ok(decider(bash("git add -A"), ctx({ envEnAttente: [".env.local"] }))?.refus);
  assert.equal(decider(bash("git add -A"), c), null);
  assert.ok(decider(bash('git commit -m "x"'), ctx({ envIndexes: [".env"] }))?.refus);
  assert.ok(decider(bash('git commit -am "x"'), ctx({ envModifies: [".env"] }))?.refus);
  assert.equal(decider(bash('git commit -m "x"'), c), null);
});

test("garde-secrets, script réel : refus au format attendu", () => {
  const r = lancer("hooks/securite/garde-secrets.mjs", { cwd: tmpdir(), tool_name: "Bash", tool_input: { command: "cat .env.local" } });
  assert.equal(r.hookSpecificOutput.permissionDecision, "deny");
  assert.equal(lancer("hooks/securite/garde-secrets.mjs", { cwd: tmpdir(), tool_name: "Bash", tool_input: { command: "ls" } }), null);
});
