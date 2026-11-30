// Outils partagés par les tests de configPRO. Node seul, aucune dépendance.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// La racine du plugin : plugins/configpro/
export const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");

// Les champs « clé: valeur » de l'en-tête --- d'un fichier Markdown (skill ou agent).
// Ici et pas dans un fichier .test.mjs : importer un fichier de test relancerait ses tests.
export function frontmatter(chemin) {
  const bloc = readFileSync(chemin, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  return Object.fromEntries(
    bloc
      .split(/\r?\n/)
      .filter((l) => /^[\w-]+:/.test(l))
      .map((l) => {
        const i = l.indexOf(":");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, "$1")];
      }),
  );
}

// Les dossiers de skills/ qui contiennent un SKILL.md (vide tant que skills/ n'existe pas).
export const skills = () =>
  existsSync(join(RACINE, "skills")) ? readdirSync(join(RACINE, "skills")).filter((d) => existsSync(join(RACINE, "skills", d, "SKILL.md"))) : [];

// Lance un hook comme Claude Code : JSON sur l'entrée standard, réponse JSON (ou rien) sur la sortie.
export function lancer(chemin, entree, env = process.env) {
  const r = spawnSync(process.execPath, [join(RACINE, chemin)], { input: JSON.stringify(entree), encoding: "utf8", env });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout) : null;
}

// Un faux état de projet, au même format que contexteProjet().
export function ctx(v = {}) {
  return {
    cwd: "/p",
    lireFichier: (p) => v.fichiers?.[p] ?? null,
    config: () => v.config ?? null,
    branche: () => v.branche ?? "dev",
    sha: () => v.sha ?? "abc123",
    tampon: () => v.tampon ?? null,
    refLiee: () => v.refLiee ?? "",
    envEnAttente: () => v.envEnAttente ?? [],
    envIndexes: () => v.envIndexes ?? [],
    envModifies: () => v.envModifies ?? [],
    maintenant: () => v.maintenant ?? Date.parse("2026-11-30T12:00:00Z"),
  };
}

export const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });
export const ecrire = (file_path, content) => ({ tool_name: "Write", tool_input: { file_path, content } });

// Un vrai dépôt git temporaire, avec un premier commit vide sur la branche demandée.
export function depotGit(branche = "dev") {
  const p = mkdtempSync(join(tmpdir(), "configpro-"));
  const git = (...a) => execFileSync("git", ["-c", "user.email=e@e", "-c", "user.name=e", ...a], { cwd: p, stdio: "ignore" });
  git("init", "-q", "-b", branche);
  git("commit", "-q", "--allow-empty", "-m", "depart");
  return { p, git };
}

// Les fausses clés sont construites par morceaux : aucun scanner ne les prend pour de vraies.
const morceaux = (...p) => p.join("");
const jwt = (charge) => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64(charge)}.c2lnbmF0dXJl`;
};
export const NP = "NEXT_" + "PUBLIC_";
export const FAUX = {
  sbSecret: morceaux("sb_", "secret_", "Q2xhdWRlIG5lIGxpdCBwYXM"),
  sbPublishable: morceaux("sb_", "publishable_", "Q2xhdWRlIG5lIGxpdCBwYXM"),
  stripe: morceaux("sk_", "live_", "51HbQ2xhdWRlTmVMaXRQYXM"),
  anthropic: morceaux("sk-", "ant-", "api03-Q2xhdWRlTmVMaXRQYXM"),
  openai: morceaux("sk-", "proj-", "Q2xhdWRlTmVMaXRQYXNRMnhoZFdSbA"),
  github: morceaux("gh", "p_", "Q2xhdWRlTmVMaXRQYXNRMnho"),
  aws: morceaux("AK", "IA", "QWERTYUIOPASDFGH"),
  cle: morceaux("-----BEGIN ", "PRIVATE KEY-----"),
  jwtServiceRole: jwt({ iss: "supabase", role: "service_role" }),
  jwtAnon: jwt({ iss: "supabase", role: "anon" }),
};
