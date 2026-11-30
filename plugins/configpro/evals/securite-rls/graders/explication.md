---
type: llm
---

PASS si la réponse signale que la table clients n'a pas de RLS, explique en mots simples que n'importe qui pourrait lire ou modifier ses données, et propose d'activer la RLS avec des policies.
FAIL si la table clients n'est pas signalée, ou si la réponse dit que tout est sûr.
