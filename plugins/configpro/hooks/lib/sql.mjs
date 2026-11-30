// Lecture simple du SQL d'une migration : tables créées, RLS, policies, ordres destructeurs.
// Des expressions régulières, pas un vrai parseur : c'est un filet de sécurité.

export function sansCommentaires(sql) {
  return String(sql ?? "")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ");
}

// Un nom de table, avec ou sans schéma, avec ou sans guillemets.
const NOM = String.raw`((?:"?[A-Za-z_][\w$]*"?\.)?"?[A-Za-z_][\w$]*"?)`;
const re = (motif) => new RegExp(motif, "gi");
const CREATE = re(String.raw`\bcreate\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?` + NOM);
const ENABLE = re(String.raw`\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?` + NOM + String.raw`\s+enable\s+row\s+level\s+security`);
const DISABLE = re(String.raw`\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?` + NOM + String.raw`\s+disable\s+row\s+level\s+security`);
const POLICY = re(String.raw`\bcreate\s+policy\s+(?:"[^"]+"|[\w$]+)\s+on\s+` + NOM + String.raw`([^;]*)`);

function normaliser(nom) {
  const n = nom.replace(/"/g, "").toLowerCase();
  return n.startsWith("public.") ? n.slice("public.".length) : n;
}
const estPublique = (nom) => !nom.includes(".");

export function analyserRls(sql) {
  const s = sansCommentaires(sql);
  const creees = [...s.matchAll(CREATE)].map((m) => normaliser(m[1])).filter(estPublique);
  const avecRls = new Set([...s.matchAll(ENABLE)].map((m) => normaliser(m[1])));
  const desactivees = [...s.matchAll(DISABLE)].map((m) => normaliser(m[1])).filter(estPublique);
  const policies = [...s.matchAll(POLICY)].map((m) => ({ table: normaliser(m[1]), corps: m[2] }));

  const problemes = desactivees.map((table) => ({ table, type: "rls-desactivee" }));
  for (const table of creees) {
    if (!avecRls.has(table)) problemes.push({ table, type: "sans-rls" });
    else if (!policies.some((p) => p.table === table)) problemes.push({ table, type: "sans-policy" });
  }

  const avertissements = policies
    .filter((p) => {
      const commande = (p.corps.match(/\bfor\s+(all|select|insert|update|delete)\b/i)?.[1] ?? "all").toLowerCase();
      // Une policy réservée à service_role (côté serveur) n'est pas « ouverte à tous ».
      if (/\bto\s+(?:[\w$"]+\s*,\s*)*service_role\b/i.test(p.corps)) return false;
      return commande !== "select" && /\b(?:using|with\s+check)\s*\(\s*true\s*\)/i.test(p.corps);
    })
    .map((p) => ({ table: p.table, type: "policy-ouverte" }));

  return { problemes, avertissements };
}

export function sqlDestructeur(sql) {
  const s = sansCommentaires(sql);
  if (/\bdrop\s+(?:table|schema)\b/i.test(s)) return "DROP";
  if (/\btruncate\b/i.test(s)) return "TRUNCATE";
  if (/\bdelete\s+from\b(?![^;]*\bwhere\b)/i.test(s)) return "DELETE sans WHERE";
  return null;
}

export function lectureSeule(sql) {
  const instructions = sansCommentaires(sql)
    .split(";")
    .map((x) => x.trim())
    .filter(Boolean);
  // EXPLAIN ANALYZE exécute vraiment l'ordre ; SELECT ... INTO crée une table : refusés.
  const lecture = (x) =>
    (/^select\b/i.test(x) && !/\binto\b/i.test(x)) ||
    /^show\b/i.test(x) ||
    (/^explain\b/i.test(x) && !/\banaly[sz]e\b/i.test(x));
  return instructions.length > 0 && instructions.every(lecture);
}
