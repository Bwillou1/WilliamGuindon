# Suspension technique du site — mode d'emploi

> État actuel : **site masqué** (calque de suspension actif), **code et documents intacts**.

## Ce qui a été fait

Un **calque de suspension** plein écran est posé par-dessus chaque page publique.
Aucun contenu n'a été supprimé, aucun fichier HTML n'a été vidé : le site complet
est toujours dans le dépôt et dans le DOM de chaque page, simplement recouvert.

Message affiché (français, anglais, espagnol selon la langue du visiteur) :

- le site est en pause à cause de la **limite de ressources imposée par l'hébergement OVH**,
  que tu ne veux/peux pas payer ;
- des excuses explicites, notamment parce que **Liam (l'assistant du site) ne peut pas fonctionner** ;
- ce qui reste **offert gratuitement** :
  - le **prompt système officiel** du dossier, à télécharger (`assets/data/prompt-systeme-sem-26-003.txt`)
    ou à copier en un clic ;
  - la **configuration MCP publique** (`https://williamguindon.me/mcp`), prête à coller dans
    Claude / ChatGPT / Cursor ;
  - les liens vers le **dépôt GitHub** et le **registre CCE** ;
  - le **courriel de contact**.

## Fichiers ajoutés

| Fichier | Rôle |
| --- | --- |
| `assets/js/wg-suspension.js` | Le calque : lecture du drapeau, rendu, boutons de copie. Aucun style inline. |
| `assets/js/wg-suspension-i18n.js` | Les textes FR / EN / ES (à modifier pour ajuster le message). |
| `assets/data/prompt-systeme-sem-26-003.txt` | Le prompt officiel, téléchargeable et copiable. |
| `SUSPENSION.md` | Ce document. |

Chaque page HTML charge ces deux scripts (`wg-suspension-i18n.js` puis
`wg-suspension.js`, avec `?v=20261208`), et `assets/js/security-guard.js` les
injecte aussi en filet de sécurité, ce qui couvre les pages ajoutées plus tard.

## Le drapeau (dans `/data/site-state.json`)

```json
"suspensionActive": true,
"suspensionUntil": 0,
"suspensionSince": "2026-12-08T00:00:00.000Z",
"suspensionMessage": "",
"suspensionShowBackLink": true
```

- `suspensionActive: false` → **retour immédiat du site complet** (le cache local se
  rafraîchit seul en moins de 5 minutes ; pour forcer, voir plus bas).
- `suspensionUntil` : horodatage en millisecondes. `0` = pas d'échéance. Si une date
  future est fournie, le site **réapparaît automatiquement** à cette date.
- `suspensionMessage` : texte libre affiché en plus du message standard
  (ex. « Retour prévu le 15 janvier »). Vide = rien.
- `suspensionShowBackLink` : `false` retire le bouton « Retour au site ».

Le fichier est servi avec `Cache-Control: public, max-age=0, must-revalidate`
(règle déjà présente dans `_headers`), donc une modification est prise en compte
à la visite suivante.

## Leviers d'urgence (pour toi uniquement)

| URL | Effet |
| --- | --- |
| `https://williamguindon.me/?suspension=0` | Voit le site normalement pendant cette visite |
| `https://williamguindon.me/registre.html?atelier=1` | Idem, avec un bandeau de rappel |
| `…?suspension=1` | Force le calque, même en local |
| `admin.html`, `console-admin.html`, `editeur.html`, `state.html`, `studio.html` | Jamais masquées |

Le calque utilise aussi l'état mémorisé par `security-guard.js` : si tu actives
depuis la console une maintenance / un blackout, il ne se superpose pas (un seul
calque à la fois).

## Réactiver le site en 30 secondes

1. Ouvrir `data/site-state.json`.
2. Passer `"suspensionActive": true` à `false`.
3. Enregistrer / committer. C'est tout : le contenu, la navigation, les PDF,
   Liam et le MCP reprennent exactement comme avant.

Pour purger le cache d'un appareil déjà venu : visiter une page avec
`?suspension=0`, ou vider le cache du site. Le Service Worker passe en
`wg-pwa-v326`, ce qui renouvelle aussi le cache automatiquement.

## Notes

- `google57da095d83ebd58e.html` (vérification Google) et `navbar.html` (fragment
  inclus par d'autres pages) ne sont pas masqués : ce ne sont pas des pages de contenu.
- Les fichiers de données restent publics (`status.json`, `api/v1/*.json`, `llms.txt`,
  PDF, archives) : c'est volontaire, ils doivent rester accessibles aux IA et aux
  journalistes. Seule la **consultation visuelle** du site est suspendue.
