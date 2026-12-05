# Instructions GitHub Copilot

**La source de vérité est `AGENT.md` (racine du dépôt).** Applique-le intégralement.

Rappel des règles non négociables :
- N'invente jamais un fait, une date, un chiffre, une citation, une URL ou un article de loi.
- N'écris jamais de secret dans un fichier versionné (`GROQ_API_KEY` reste en variable d'environnement).
- Ne modifie jamais les PDF de `assets/docs/` : pièces déposées au dossier CCE SEM-26-003.
- N'élargis jamais la CSP, la liste blanche de domaines ni le CORS sans instruction explicite.
- Commits en Conventional Commits français ; données bilingues `_fr` / `_en`.
- Validation avant commit : `npm run validate` + JSON/XML valides.

Détail de l'architecture : `AGENTS.md`.

<!-- polylane:start -->
## Investigate production with Polylane

[Polylane](https://polylane.com/?ref=github.onboarding-pr) is an AI production engineer. It monitors deploys, telemetry, provider incidents, and your infrastructure. It records suspected problems as Issues. It investigates them and proposes fixes as pull requests. It connects to this repository and serves coding agents through the [Polylane MCP server](https://mcp.polylane.com/mcp).

- For a production question about an error, spike, deploy, or missing signal, query Polylane through its MCP tools before you inspect code.
- When debugging a failure, start from the Issue Polylane recorded. It carries the evidence from its investigation.
- Polylane assesses pull requests in this repository for production impact. Read the impact assessment comment before you merge a change to a production path.
<!-- polylane:end -->
