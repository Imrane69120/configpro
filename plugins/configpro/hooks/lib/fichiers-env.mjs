// Reconnaît les fichiers de clés (.env, .env.local…). Seul .env.example est permis : il ne contient que des noms.

const AUTORISES = new Set([".env.example"]);

export function estFichierEnvProtege(chemin) {
  if (!chemin) return false;
  const nom = String(chemin).split(/[\\/]/).pop();
  if (AUTORISES.has(nom)) return false;
  return nom === ".env" || nom.startsWith(".env.");
}

// Un nom .env… précédé d'un séparateur (espace, guillemet, =, <, >, (, :, /, \) et suivi d'une fin de mot.
// « process.env.X » et « env.mjs » ne sont pas des fichiers : ils ne correspondent pas.
const MOTIF_ENV = /(?:^|[\s'"`=<>(:/\\])(\.env(?:\.[A-Za-z0-9_.-]+)?)(?=$|[\s'"`)<>;,|&])/g;

export function fichiersEnvCites(texte) {
  const res = [];
  for (const m of String(texte ?? "").matchAll(MOTIF_ENV)) if (estFichierEnvProtege(m[1])) res.push(m[1]);
  return res;
}
