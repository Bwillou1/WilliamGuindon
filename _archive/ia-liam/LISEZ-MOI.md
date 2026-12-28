# Archive — Assistant IA « Liam » (retiré du site)

**Statut :** moteur d'inférence **archivé, non déployé, non chargé**.
**Date de retrait :** 28 décembre 2026.

## Ce que contient ce dossier

- `chat-ai.js` — ancien module complet : interface **et** appels OVHcloud AI Endpoints, mode « apportez votre clé ».
- `chat-ai-ovh.test.js` — suite de tests du moteur.
- `liam-ia-chat.zip` — les mêmes fichiers empaquetés, pour conservation/téléchargement.
- `LISEZ-MOI.md` — ce fichier.

## Ce qui reste en ligne

Le **panneau documentaire flottant** (la bulle) est conservé : il affiche le serveur MCP, le prompt officiel et les liens vers les outils externes du lecteur. Il vit dans `assets/js/mcp-panel.js`, chargé par `theme-core.js` (flag `ENABLE_MCP_PANEL`) et explicitement sur 8 pages.

`mcp-panel.js` est une copie de `chat-ai.js` dont le moteur a été neutralisé :

- `const LIAM_ASSISTANT_RETIRED = true;` et `const OVH_CHAT_ENDPOINT = null;` (aucune origine d'inférence dans le fichier) ;
- garde en tête de `sendChatMessage()` et de `callAiDetailed()` : aucun appel réseau n'est possible, le panneau répond par un avis renvoyant vers le MCP ;
- bannière verte en haut de l'onglet de discussion : « assistant retiré du service » ;
- libellé du bouton flottant : « Outils MCP et dossier » (EN : *MCP tools & record*, ES : *Herramientas MCP y expediente*).

Le CSP ne contient plus aucune origine de fournisseur de modèle : même un appel accidentel serait bloqué par le navigateur.

## Comment réactiver le clavardage (si un jour)

1. Copier l'ancien moteur : `cp _archive/ia-liam/chat-ai.js assets/js/chat-ai.js`
2. Recharger ce fichier au lieu de `mcp-panel.js` : dans `assets/js/theme-core.js`, remettre `ENABLE_MCP_PANEL` à `false` et rétablir la balise `assets/js/chat-ai.js?v=20261208-mcp-onsite` sur les 8 pages (`index.html`, `en/index.html`, `es/index.html`, `apropos.html`, `registre.html`, `edition-speciale-reconciliation.html` et ses versions EN/ES), ainsi que dans `theme.js`.
3. Réautoriser les fournisseurs dans `_headers` (`connect-src`) si le mode « apportez votre clé » est réutilisé :
   `https://generativelanguage.googleapis.com https://api.openai.com https://api.anthropic.com https://api.mistral.ai https://openrouter.ai https://oai.endpoints.kepler.ai.cloud.ovh.net http://localhost:11434 http://127.0.0.1:11434 http://localhost:1234 http://127.0.0.1:1234`
4. Remettre `scripts/chat-ai-ovh.test.js` dans `scripts/` et adapter le contrôle `[IA RETIRÉE]` de `scripts/validate-assets.js`.
5. Retirer `_archive/` de `.assetsignore` si le dossier doit redevenir public, et `Disallow: /_archive/` de `robots.txt`.

## Ce qui remplace le clavardage

Le **serveur MCP public** : <https://williamguindon.me/mcp> — lecture seule du corpus public, aucune clé API, aucun historique côté éditeur. L'utilisateur interroge le dossier avec son propre outil d'IA.

## Tests

`chat-ai-ovh.test.js` a été déplacé ici avec le moteur, pour ne plus être exécuté par `npm test`
(`node --test scripts/*.test.js`). Il se lance manuellement :
`node --test _archive/ia-liam/chat-ai-ovh.test.js`
