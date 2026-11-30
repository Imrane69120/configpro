---
name: to-spec
description: "Turn the current conversation (often a /grill-me) and docs/PROBLEME.md into a one-page PRD with a business section, written to docs/PRD.md. No interview: synthesis only."
disable-model-invocation: true
---

This skill turns what you already know into a PRD: the conversation, `docs/PROBLEME.md` and `offre.json` if they exist, and the codebase if there is one. Do NOT interview the user and do NOT write code.

## Process

1. Read `docs/PROBLEME.md`, `offre.json` and any existing `docs/PRD.md`, if present. Reuse the user's own words.
2. If one missing fact would change the scope, ask that single question, then continue. Otherwise write the PRD and mark each unproven number or guess with `(ex.)`.
3. Write `docs/PRD.md` with the template below, in the language the user writes in. One page: short sentences, no file paths, no code.
4. Show the user the path, then the 3 weakest points of the PRD (vague sentence, unmeasurable criterion, risky assumption).

## Template

```markdown
# PRD : <product name>, version 1

## Pour qui
The paying customer in one precise sentence (not "small businesses" but "SEO agencies of 5 to 20 people in France that sell audits").

## Le problème
What the customer struggles with today, how they handle it now, what it costs them.

## La promesse
<Product> helps <customer> <get result> by <how>, unlike <current alternative>, which <limit>.

## Le business
- Prix envisagé : <price and model> (ex.)
- Les 3 premiers canaux pour trouver des clients : <channel 1>, <channel 2>, <channel 3>
- Les 3 hypothèses à tester en 2 semaines, pour moins de 100 € : each with its test

## Le parcours
5 to 8 numbered steps of the main use, from the user's point of view. Most important first.

## Les règles
Decisions that do not move (what the product never does, what a human must approve).

## Les limites
Cost per use, maximum volume, anything that stops the product.

## Hors version 1
What someone might expect and is not in version 1.

## C'est réussi quand
- Produit : 2 or 3 checkable criteria.
- Business : 3 numbers to reach in 90 days (ex.).

## Questions ouvertes
Each with who decides.
```
