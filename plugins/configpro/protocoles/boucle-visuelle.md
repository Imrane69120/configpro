# La boucle de retour visuel

Un écran n'est pas fini parce que l'agent le dit. Il est fini quand une capture le montre, et qu'un second regard l'a noté.

Prérequis : `chrome-devtools.md` fait (par /configpro:installer), l'agent `configpro:visual-critic` (installé avec configPRO) et la règle `~/.claude/rules/interface.md` (posée par /configpro:installer).

## La boucle, en 6 temps

1. **Une référence d'abord.** Avant le code, donne une capture d'une app que tu aimes, ou le `DESIGN.md` du projet. Sans référence, l'agent produit un rendu moyen.
2. **L'agent construit**, puis lance l'app sur ton ordinateur.
3. **Il capture lui-même**, dans une vraie taille de fenêtre (`resize_page`, largeur et hauteur), puis il relit chaque capture. Tailles par défaut : téléphone 390×664, portable 1440×787.
4. **Il mesure** dans la page : aucun défilement horizontal, aucun texte coupé, texte lisible, contraste suffisant (4,5 pour 1 au moins), cibles cliquables de 44 px au moins, aucune erreur dans la console.
5. **Un second agent juge**, sans avoir vu le code : le `visual-critic`. Il ouvre l'app, fait ses propres captures et rend une note sur 10 avec ses constats prouvés.
6. **Sous 8 sur 10**, l'agent corrige les constats et le critique repasse une fois. Au-dessus, l'écran part, avec ses captures.

## Les règles qui font la différence

- `emulate` seul est interdit pour une capture : il dessine un petit cadre dans une grande fenêtre. `resize_page` d'abord, puis contrôle de `innerWidth` et `innerHeight`.
- Une capture non relue ne prouve rien. L'agent la regarde avant d'en parler.
- Le critique n'a aucun outil d'écriture. Il juge, il ne corrige pas.
- Un constat sans capture ni mesure ne compte pas.
- Un critique, une passe, une correction, une seconde passe. Pas de boucle sans fin.

## Défauts à refuser d'office

Fond crème non demandé, dégradé violet-bleu générique, emojis à la place d'icônes, trois cartes identiques en haut de page, boutons pilule partout, mots en italique de couleur dans un titre, bordure de couleur sur un seul côté d'une carte, texte qui comble le vide.

## Le prompt à donner

```
Fais la boucle visuelle sur <adresse de l'app>.
Référence : <capture ou DESIGN.md>.
Capture en 390x664 et 1440x787 avec resize_page, relis tes captures, corrige.
Puis lance l'agent configpro:visual-critic. Sous 8 sur 10, corrige ses constats et relance-le une fois.
```
