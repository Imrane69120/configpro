---
paths:
  - "**/*.{tsx,jsx,css,scss,html,vue,svelte,astro,mdx}"
---

# Interface niveau agence, pas niveau modèle par défaut

<!-- À copier dans ~/.claude/rules/. Le bloc paths du haut fait que Claude lit cette règle
     seulement quand il ouvre ou modifie un fichier d'interface. Le reste du temps, elle ne coûte rien. -->

## Ordre de travail
- Pars d'une référence : le `DESIGN.md` du projet, une capture validée ou une app que j'aime.
- Respecte le design system déjà présent avant d'en inventer un.
- Hiérarchie, espacements et typographie d'abord. L'animation vient ensuite, sobre, et respecte `prefers-reduced-motion`.

## Défauts interdits, sauf demande explicite
- Fond crème ou blanc cassé.
- Mot d'accent en italique ou en couleur dans un titre.
- Labels numérotés `01 / 02 / 03`, labels décoratifs en police à chasse fixe.
- Boutons pilule partout, dégradé violet-bleu générique, emojis à la place d'icônes.
- Grille de trois cartes identiques en haut de page, fenêtre modale pour une démo.
- Bordure ou bande de couleur sur un seul côté d'un bloc (carte, encadré, citation, bloc de code). Marque une catégorie par un fond teinté, une pastille ou une bordure fine sur tout le tour.
- Texte qui comble le vide : aide superflue, légende qui décrit l'image, morale sous un bouton.
- Décor photo collé autour d'un écran produit faible : refais l'écran lui-même.

Si un premier rendu tombe dans un autre défaut, nomme-le et ajoute-le à cette liste.

## Cohérence, un rôle et un style
- Un titre de section, une carte, un bouton, une puce ont le même style sur tout le site. Réutilise l'existant avant d'en créer un.
- Toute valeur vient des jetons du projet (tailles de texte, couleurs, arrondis, espacements). Pas de valeur isolée nouvelle : prends le jeton le plus proche, ou ajoute le jeton dans le même changement.
- Mesure, n'estime pas : relève les styles calculés de la page rendue et compare chaque section à sa voisine.

## Preuve avant de dire fini
- Capture à 390 px et à 1440 px de large, dans une vraie taille de fenêtre. Relis la capture, liste les écarts, corrige.
- Contraste AA (4,5:1), focus visible, cibles tactiles de 44 px au moins.
- Puis l'agent `visual-critic` juge l'écran sans avoir vu le code. Sous 8 sur 10, corrige et fais-le repasser une fois.
- Des tests verts ne prouvent pas qu'un écran est beau.
