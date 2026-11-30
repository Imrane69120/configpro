import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { executer, remplacerVariable } from "../scripts/env.mjs";
import { RACINE } from "./aide.mjs";

const CLE = "abc" + "123def456";
const norm = (p) => p.replace(/\\/g, "/");

function faux(fichiers = {}, presse = "") {
  const etat = { ecrits: {}, vercel: [], vide: false };
  etat.d = {
    cwd: "/p",
    lireFichier: (p) => {
      if (!(norm(p) in fichiers)) throw new Error("absent");
      return fichiers[norm(p)];
    },
    ecrireFichier: (p, t) => {
      etat.ecrits[norm(p)] = t;
    },
    lirePressePapier: () => {
      if (presse === null) throw new Error("aucun presse-papier");
      return presse;
    },
    viderPressePapier: () => {
      etat.vide = true;
    },
    envoyerVercel: (n, c, v) => etat.vercel.push([n, c, v]),
  };
  return etat;
}

test("ranger écrit .env.local sans jamais afficher la valeur, puis vide le presse-papier", () => {
  const f = faux({}, `  ${CLE}\n`);
  const r = executer(["ranger", "SUPABASE_SECRET_KEY"], f.d);
  assert.equal(r.code, 0);
  assert.equal(f.ecrits["/p/.env.local"], `SUPABASE_SECRET_KEY=${CLE}\n`);
  assert.ok(!r.lignes.join("\n").includes(CLE));
  assert.match(r.lignes[0], /12 caractères/);
  assert.equal(f.vide, true);
});

test("ranger remplace une clé existante et garde les autres", () => {
  const f = faux({ "/p/.env.local": "A=1\nSUPABASE_SECRET_KEY=ancienne\nB=2\n" }, CLE);
  executer(["ranger", "SUPABASE_SECRET_KEY"], f.d);
  assert.equal(f.ecrits["/p/.env.local"], `A=1\nB=2\nSUPABASE_SECRET_KEY=${CLE}\n`);
  assert.equal(remplacerVariable(null, "A", "1"), "A=1\n");
});

test("ranger refuse un nom invalide, un presse-papier vide, une phrase, un presse-papier introuvable", () => {
  assert.equal(executer(["ranger", "minuscule"], faux({}, CLE).d).code, 1);
  assert.match(executer(["ranger", "A"], faux({}, "  ").d).lignes[0], /vide/);
  assert.match(executer(["ranger", "A"], faux({}, "voici ma clé").d).lignes[0], /phrase/);
  assert.match(executer(["ranger", "A"], faux({}, null).d).lignes[0], /introuvable/);
});

test("ranger vers Vercel n'écrit aucun fichier", () => {
  const f = faux({}, CLE);
  assert.equal(executer(["ranger", "SUPABASE_SECRET_KEY", "production"], f.d).code, 0);
  assert.deepEqual(f.vercel, [["SUPABASE_SECRET_KEY", "production", CLE]]);
  assert.deepEqual(f.ecrits, {});
});

test("verifier donne ✅ ou ❌ par nom, sans valeur", () => {
  const f = faux({ "/p/.env.example": "# commentaire\nA=\nB=\n", "/p/.env.local": `A=${CLE}\nB=\n` });
  const r = executer(["verifier"], f.d);
  assert.deepEqual(r.lignes, ["✅ A", "❌ B"]);
  assert.equal(r.code, 1);
});

test("vers-vercel production saute les clés Supabase du projet dev", () => {
  const f = faux({ "/p/.env.local": `SUPABASE_SECRET_KEY=${CLE}\nSTRIPE_SECRET_KEY=${CLE}\n` });
  const r = executer(["vers-vercel", "production"], f.d);
  assert.deepEqual(f.vercel.map(([n]) => n), ["STRIPE_SECRET_KEY"]);
  assert.ok(r.lignes.some((l) => l.startsWith("SUPABASE_SECRET_KEY : à ajouter")));
});

test("env.mjs, script réel : verifier dans un vrai dossier", () => {
  const p = mkdtempSync(join(tmpdir(), "configpro-env-"));
  writeFileSync(join(p, ".env.example"), "A=\nB=\n");
  writeFileSync(join(p, ".env.local"), `A=${CLE}\n`);
  const r = spawnSync(process.execPath, [join(RACINE, "scripts", "env.mjs"), "verifier"], { cwd: p, encoding: "utf8" });
  assert.equal(r.stdout.replace(/\r/g, ""), "✅ A\n❌ B\n");
  assert.equal(r.status, 1);
});

test("ranger vers Vercel : vercel introuvable donne un message d'installation", () => {
  const f = faux({}, CLE);
  f.d.envoyerVercel = () => {
    throw Object.assign(new Error("spawn vercel ENOENT"), { code: "ENOENT" });
  };
  const r = executer(["ranger", "A", "preview"], f.d);
  assert.equal(r.code, 1);
  assert.match(r.lignes[0], /npm i -g vercel/);
  assert.doesNotMatch(r.lignes[0], /refusé/);
});

test("vers-vercel : vercel introuvable s'arrête avec le message d'installation", () => {
  const f = faux({ "/p/.env.local": "A=1\nB=2\n" }, CLE);
  f.d.envoyerVercel = () => {
    throw Object.assign(new Error("x"), { code: "ENOENT" });
  };
  const r = executer(["vers-vercel", "preview"], f.d);
  assert.equal(r.code, 1);
  assert.match(r.lignes.join("\n"), /npm i -g vercel/);
});
