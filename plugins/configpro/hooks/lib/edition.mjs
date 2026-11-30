// Le contenu complet d'un fichier après une écriture de Claude (Write, Edit ou MultiEdit).
// Une garde juge ce contenu final, pas seulement le morceau modifié.

function appliquer(texte, { old_string = "", new_string = "", replace_all = false } = {}) {
  if (!old_string) return texte + new_string;
  return replace_all ? texte.split(old_string).join(new_string) : texte.replace(old_string, () => new_string);
}

export function contenuApres(outil, entree, lireFichier) {
  if (!entree) return null;
  if (outil === "Write") return String(entree.content ?? "");
  if (outil !== "Edit" && outil !== "MultiEdit") return null;
  const actuel = lireFichier(entree.file_path) ?? "";
  if (outil === "Edit") return appliquer(actuel, entree);
  return (entree.edits ?? []).reduce(appliquer, actuel);
}
