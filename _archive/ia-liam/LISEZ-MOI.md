# Archive — Assistant IA « Liam » (retiré du site)

**Statut :** archivé, **non déployé, non chargé**.
**Date de retrait :** 28 décembre 2026.

## Ce que contient ce dossier

- `chat-ai.js` — ancien module de clavardage (interface + appels OVHcloud AI Endpoints, mode « apportez votre clé »).
- `liam-ia-chat.zip` — la même chose empaquetée, pour conservation/téléchargement.
- `LISEZ-MOI.md` — ce fichier.

## Pourquoi il est ici et plus dans `assets/js/`

Le module n'était plus utilisé : OVHcloud a réduit le quota anonyme de son service AI Endpoints à **1 requête par année**, et l'assistant n'a pas été réactivé. Il était néanmoins chargé sur 8 pages (dont l'accueil), pour ~220 Ko, sans utilité.

Le code est **conservé** : rien n'est supprimé.

## Comment le réactiver (si un jour)

1. Copier `chat-ai.js` dans `assets/js/` :
   `git mv _archive/ia-liam/chat-ai.js assets/js/chat-ai.js`
2. Réajouter la balise dans les pages concernées, avant `</body>` :
   `<script src="assets/js/chat-ai.js?v=20261208-mcp-onsite" defer></script>`
   (les pages d'origine : `index.html`, `en/index.html`, `es/index.html`, `apropos.html`, `registre.html`, `edition-speciale-reconciliation.html` et ses versions EN/ES)
3. Réautoriser les fournisseurs dans `_headers` (`connect-src`) si le mode « apportez votre clé » est réutilisé :
   `https://generativelanguage.googleapis.com https://api.openai.com https://api.anthropic.com https://api.mistral.ai https://openrouter.ai https://oai.endpoints.kepler.ai.cloud.ovh.net http://localhost:11434 http://127.0.0.1:11434 http://localhost:1234 http://127.0.0.1:1234`
4. Retirer `_archive/` de `.assetsignore` si le dossier doit redevenir public.

## Ce qui remplace l'assistant

Le **serveur MCP public** : <https://williamguindon.me/mcp> — lecture seule du corpus public, aucune clé API, aucun historique côté éditeur. L'utilisateur interroge le dossier avec son propre outil d'IA.

## Tests

`chat-ai-ovh.test.js` a été déplacé ici avec le module, pour ne plus être exécuté par `npm test`
(`node --test scripts/*.test.js`). Il se lance manuellement :
`node --test _archive/ia-liam/chat-ai-ovh.test.js`
