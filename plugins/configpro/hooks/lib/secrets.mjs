// Reconnaît une clé secrète dans un texte. Rend son type en français, jamais sa valeur.

const MOTIFS = [
  { type: "clé secrète Supabase", re: /\bsb_secret_[A-Za-z0-9_-]{10,}/ },
  { type: "clé Stripe", re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}/ },
  { type: "clé Anthropic", re: /\bsk-ant-[A-Za-z0-9_-]{10,}/ },
  { type: "clé OpenAI", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/ },
  { type: "jeton GitHub", re: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/ },
  { type: "clé AWS", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { type: "clé privée", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

const JWT = /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

function chargeJwt(jeton) {
  try {
    return JSON.parse(Buffer.from(jeton.split(".")[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function trouverSecret(texte) {
  const t = String(texte ?? "");
  for (const { type, re } of MOTIFS) if (re.test(t)) return type;
  for (const m of t.matchAll(JWT)) if (chargeJwt(m[0])?.role === "service_role") return "clé service_role Supabase";
  return null;
}

// Un nom NEXT_PUBLIC_… qui désigne un secret : le préfixe l'enverrait dans le navigateur.
const FOURNISSEURS_SECRETS = ["OPENAI", "ANTHROPIC", "MISTRAL", "GROQ", "RESEND", "REPLICATE"];

export function trouverNomPublicSecret(texte) {
  for (const m of String(texte ?? "").matchAll(/\bNEXT_PUBLIC_([A-Z0-9_]+)/g)) {
    const parties = m[1].split("_");
    const mot = (liste) => parties.some((p) => liste.includes(p));
    const stripeSecret = parties.includes("STRIPE") && !parties.includes("PUBLISHABLE");
    if (m[1].includes("SERVICE_ROLE") || mot(["SECRET", "PRIVATE", "SK", "PASSWORD"]) || mot(FOURNISSEURS_SECRETS) || stripeSecret) return m[0];
  }
  return null;
}

export function secretsParLigne(texte) {
  return String(texte ?? "")
    .split(/\r?\n/)
    .map((l, i) => ({ ligne: i + 1, type: trouverSecret(l) }))
    .filter((x) => x.type);
}
