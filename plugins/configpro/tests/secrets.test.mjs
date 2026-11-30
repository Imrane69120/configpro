import assert from "node:assert/strict";
import { test } from "node:test";
import { secretsParLigne, trouverNomPublicSecret, trouverSecret } from "../hooks/lib/secrets.mjs";
import { FAUX, NP } from "./aide.mjs";

test("trouverSecret reconnaît chaque type", () => {
  assert.equal(trouverSecret(`const k = "${FAUX.sbSecret}"`), "clé secrète Supabase");
  assert.equal(trouverSecret(FAUX.stripe), "clé Stripe");
  assert.equal(trouverSecret(FAUX.anthropic), "clé Anthropic");
  assert.equal(trouverSecret(FAUX.openai), "clé OpenAI");
  assert.equal(trouverSecret(FAUX.github), "jeton GitHub");
  assert.equal(trouverSecret(FAUX.aws), "clé AWS");
  assert.equal(trouverSecret(FAUX.cle), "clé privée");
  assert.equal(trouverSecret(`key: "${FAUX.jwtServiceRole}"`), "clé service_role Supabase");
});

test("trouverSecret laisse passer les clés publiques et le texte normal", () => {
  assert.equal(trouverSecret(FAUX.sbPublishable), null);
  assert.equal(trouverSecret(FAUX.jwtAnon), null);
  assert.equal(trouverSecret("process.env.SUPABASE_SECRET_KEY"), null);
  assert.equal(trouverSecret("class='task-list-item-checkbox'"), null);
  assert.equal(trouverSecret(undefined), null);
});

test("trouverNomPublicSecret", () => {
  assert.equal(trouverNomPublicSecret(`${NP}SUPABASE_SERVICE_ROLE_KEY=x`), `${NP}SUPABASE_SERVICE_ROLE_KEY`);
  assert.equal(trouverNomPublicSecret(`process.env.${NP}STRIPE_SECRET`), `${NP}STRIPE_SECRET`);
  assert.equal(trouverNomPublicSecret(`${NP}SK_KEY`), `${NP}SK_KEY`);
  assert.equal(trouverNomPublicSecret(`${NP}TASK_LIMIT=3`), null);
  assert.equal(trouverNomPublicSecret(`${NP}SUPABASE_PUBLISHABLE_KEY`), null);
});

test("secretsParLigne donne la ligne et le type, jamais la valeur", () => {
  assert.deepEqual(secretsParLigne(`a\nconst k = "${FAUX.stripe}"\n`), [{ ligne: 2, type: "clé Stripe" }]);
});
