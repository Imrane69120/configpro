import assert from "node:assert/strict";
import { test } from "node:test";
import { estFichierEnvProtege, fichiersEnvCites } from "../hooks/lib/fichiers-env.mjs";
import { commandePrincipale, mots, segments } from "../hooks/lib/shell.mjs";

test("segments coupe sur ; && || | et les retours à la ligne", () => {
  assert.deepEqual(segments("a && b || c; d | e\nf"), ["a", "b", "c", "d", "e", "f"]);
  assert.deepEqual(segments(undefined), []);
});

test("mots respecte les guillemets", () => {
  assert.deepEqual(mots(`git commit -m "un message" 'deux mots'`), ["git", "commit", "-m", "un message", "deux mots"]);
});

test("commandePrincipale retire FOO=bar, sudo, npx, pnpm dlx et le chemin", () => {
  assert.deepEqual(commandePrincipale("FOO=1 sudo rm -rf x"), ["rm", "-rf", "x"]);
  assert.deepEqual(commandePrincipale("npx -y vercel --prod"), ["vercel", "--prod"]);
  assert.deepEqual(commandePrincipale("/bin/rm -r x"), ["rm", "-r", "x"]);
  assert.deepEqual(commandePrincipale("pnpm dlx vercel deploy --prod"), ["vercel", "deploy", "--prod"]);
  assert.deepEqual(commandePrincipale("C:\\Git\\usr\\bin\\rm.exe -rf x"), ["rm", "-rf", "x"]);
});

test("estFichierEnvProtege", () => {
  for (const p of [".env", ".env.local", "/a/b/.env.production.local", "C:\\proj\\.env.development"]) assert.ok(estFichierEnvProtege(p), p);
  for (const p of [".env.example", "env.mjs", "/a/.envrc", "src/env.ts", "", undefined]) assert.equal(estFichierEnvProtege(p), false, String(p));
});

test("fichiersEnvCites trouve les .env dans une commande ou du code", () => {
  assert.deepEqual(fichiersEnvCites("cat .env.local"), [".env.local"]);
  assert.deepEqual(fichiersEnvCites("cat ./.env | grep X"), [".env"]);
  assert.deepEqual(fichiersEnvCites(`node -e "require('fs').readFileSync('.env.local')"`), [".env.local"]);
  assert.deepEqual(fichiersEnvCites("echo $X >.env.production"), [".env.production"]);
  assert.deepEqual(fichiersEnvCites("cp .env.example .env.local"), [".env.local"]);
  assert.deepEqual(fichiersEnvCites("node /x/scripts/env.mjs verifier"), []);
  assert.deepEqual(fichiersEnvCites("console.log(process.env.SECRET)"), []);
});
