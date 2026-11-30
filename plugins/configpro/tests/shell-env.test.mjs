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

test("segments : & simple, redirections, guillemets", () => {
  assert.deepEqual(segments("a & b"), ["a", "b"]);
  assert.deepEqual(segments("cmd 2>&1 | tee x"), ["cmd 2>&1", "tee x"]);
  assert.deepEqual(segments("cmd &>f ; ls"), ["cmd &>f", "ls"]);
  assert.deepEqual(segments('git commit -m "a; b" && ls'), ['git commit -m "a; b"', "ls"]);
  assert.deepEqual(segments('grep "a|b" f'), ['grep "a|b" f']);
  assert.deepEqual(segments("echo 'a & b' & ls"), ["echo 'a & b'", "ls"]);
});

test("mots : guillemets au milieu d'un mot", () => {
  assert.deepEqual(mots('FOO="a b" rm x'), ["FOO=a b", "rm", "x"]);
});

test("commandePrincipale : env, nohup, time, sudo -u, exec, --", () => {
  assert.deepEqual(commandePrincipale("sudo -u root rm -rf x"), ["rm", "-rf", "x"]);
  assert.deepEqual(commandePrincipale("env FOO=1 rm x"), ["rm", "x"]);
  assert.deepEqual(commandePrincipale("env -i FOO=1 rm x"), ["rm", "x"]);
  assert.deepEqual(commandePrincipale("nohup rm x"), ["rm", "x"]);
  assert.deepEqual(commandePrincipale("time rm x"), ["rm", "x"]);
  assert.deepEqual(commandePrincipale("pnpm exec vercel --prod"), ["vercel", "--prod"]);
  assert.deepEqual(commandePrincipale("yarn dlx vercel"), ["vercel"]);
  assert.deepEqual(commandePrincipale("npm exec -- vercel"), ["vercel"]);
  assert.deepEqual(commandePrincipale("bun x vercel"), ["vercel"]);
  assert.deepEqual(commandePrincipale('FOO="a b" rm x'), ["rm", "x"]);
});

test("estFichierEnvProtege : insensible à la casse", () => {
  for (const p of [".ENV", ".Env.local", "/a/.ENV.PRODUCTION"]) assert.ok(estFichierEnvProtege(p), p);
  for (const p of [".env.EXAMPLE", ".ENV.example"]) assert.equal(estFichierEnvProtege(p), false, p);
  assert.ok(fichiersEnvCites("cat .ENV").length > 0);
  assert.deepEqual(fichiersEnvCites("cp .ENV.example x"), []);
});

test("fichiersEnvCites : globs", () => {
  for (const c of ["cat .env*", "cat .env.*", "cat {.env,.env.local}", "cat .env.[a-z]*", 'cat ".env"*'])
    assert.ok(fichiersEnvCites(c).length > 0, c);
  assert.deepEqual(fichiersEnvCites("cat .env.example"), []);
});

test("fichiersEnvCites : ponctuation finale et faux positifs", () => {
  assert.deepEqual(fichiersEnvCites("echo voir .env.example."), []);
  assert.deepEqual(fichiersEnvCites("voir .env.local."), [".env.local"]);
  assert.deepEqual(fichiersEnvCites("ls .env.example"), []);
  assert.deepEqual(fichiersEnvCites("process.env.SECRET"), []);
  assert.deepEqual(fichiersEnvCites("env.mjs"), []);
  assert.equal(estFichierEnvProtege(".envrc"), false);
  assert.deepEqual(fichiersEnvCites("cat .envrc"), []);
});

test("commandePrincipale saute les options globales de git", () => {
  assert.deepEqual(commandePrincipale("git -C /x push origin main"), ["git", "push", "origin", "main"]);
  assert.deepEqual(commandePrincipale("git -c a=b -C . add -A"), ["git", "add", "-A"]);
  assert.deepEqual(commandePrincipale("git --no-pager --git-dir=.git --work-tree=. push"), ["git", "push"]);
  assert.deepEqual(commandePrincipale("git --git-dir .git --work-tree . status"), ["git", "status"]);
});

test("commandePrincipale retire @version et les extensions .cmd .bat .ps1", () => {
  assert.deepEqual(commandePrincipale("npx vercel@latest --prod"), ["vercel", "--prod"]);
  assert.deepEqual(commandePrincipale("vercel.cmd --prod"), ["vercel", "--prod"]);
  assert.deepEqual(commandePrincipale("C:\\x\\vercel.ps1 ls"), ["vercel", "ls"]);
  assert.deepEqual(commandePrincipale("deploy.bat"), ["deploy"]);
});

test("commandePrincipale ne plante pas sur un mot qui est une propriété d'objet", () => {
  assert.deepEqual(commandePrincipale("toString"), ["toString"]);
  for (const seg of segments("toString; cat .env.local")) assert.doesNotThrow(() => commandePrincipale(seg));
  assert.deepEqual(commandePrincipale("constructor x"), ["constructor", "x"]);
  assert.deepEqual(commandePrincipale("__proto__ x"), ["__proto__", "x"]);
});
