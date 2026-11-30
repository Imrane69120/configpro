// Reconnaît les fichiers de clés (.env, .env.local…). Seul .env.example est permis : il ne contient que des noms.
// La comparaison ignore la casse (les disques macOS et Windows ne la distinguent pas).

const AUTORISES = new Set([".env.example"]);

export function estFichierEnvProtege(chemin) {
  if (!chemin) return false;
  const nom = String(chemin).split(/[\\/]/).pop().toLowerCase();
  if (AUTORISES.has(nom)) return false;
  return nom === ".env" || nom.startsWith(".env.");
}

// Un nom .env… (ou un motif glob qui peut en désigner un) précédé d'un séparateur
// (espace, guillemet, =, <, >, (, :, /, \, {, ,) et suivi d'une fin de mot.
// « process.env.X » et « env.mjs » ne sont pas des fichiers : ils ne correspondent pas.
const MOTIF_ENV = /(?:^|[\s'"`=<>(:/\\{,])(\.env(?:[.*?[{][^\s'"`)<>;|&]*)?)(?=$|[\s'"`)<>;,|&])/gi;

export function fichiersEnvCites(texte) {
  const res = [];
  for (const m of String(texte ?? "").matchAll(MOTIF_ENV)) {
    // Un point final est de la ponctuation de phrase, pas un bout de nom.
    const candidat = m[1].replace(/\.+$/, "");
    if (/[*?[{]/.test(candidat)) {
      // Glob : protégé sauf s'il s'agit exactement de .env.example.
      if (candidat.toLowerCase() !== ".env.example") res.push(candidat);
    } else if (estFichierEnvProtege(candidat)) res.push(candidat);
  }
  return res;
}
