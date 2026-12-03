# Développement & déploiement — williamguindon.me

Ce document complète `README.md`, `AGENT.md` et `AGENTS.md` pour l'installation en local,
l'exécution des contrôles d'intégrité / tests unitaires et le déploiement des Workers Cloudflare.

## Prérequis

- Node.js >= 20 (`package.json` déclare `engines.node >= 20`)
- `wrangler` (CLI Cloudflare) pour déployer les Workers
- Python 3.x (validation JSON/XML en CI et scripts d'internationalisation)

## Scripts npm principaux

| Commande | Rôle |
| --- | --- |
| `npm test` | Exécute `scripts/validate-assets.js` (assets critiques, `sw.js`, licences tierces, CVE-2024-4367, liens internes, SEO, parité `openapi.json`) puis la suite unitaire `node --test scripts/*.test.js`. |
| `npm run test:unit` | Exécute uniquement les tests unitaires Node (`scripts/*.test.js`). |
| `npm run validate` | Exécute uniquement `node scripts/validate-assets.js`. |
| `npm run lint` | Exécute ESLint avec `.eslintrc.js` (identique au job `.github/workflows/eslint.yml`). |
| `npm run sync:cec` | `node scripts/sync-cec.js` — met à jour `status.json` (exécuté par CI). |
| `npm run generate:api` | `node scripts/generate-corpus-api.js` — régénère le corpus public et resynchronise `openapi.json` ↔ `api/openapi.json` ainsi que `apis.json` ↔ `.well-known/apis.json`. |
| `npm run update:dates` | Simulation sans écriture (`dry-run` par défaut) des dates dynamiques (âge au 3 août, millésime CCE à Noël). |
| `npm run update:dates:write` | Applique sur disque les remplacements de dates dynamiques (`--write`). |
| `npm run deploy:worker` | `wrangler deploy` — déploie `workers/groq-chat.js` (environnement par défaut de `wrangler.toml`). |
| `npm run deploy:worker:archive` | `wrangler deploy --env archive-probatoire` — déploie `workers/archive-probatoire.js`. |
| `npm run deploy:worker:og` | `wrangler deploy --env og-card` — déploie `workers/og-card.ts`. |

## Variables d'environnement et secrets

Aucun secret n'est commité dans le dépôt (vérifié par Gitleaks dans `.github/workflows/ci.yml`).
Ils sont injectés via GitHub Secrets (CI) ou `wrangler secret put` (Cloudflare Workers).

| Variable | Composant | Requis ? | Usage |
| --- | --- | --- | --- |
| `GITHUB_ARCHIVE_TOKEN` | Worker `archive-probatoire` | Oui | Jeton GitHub ayant droit d'écriture vers le dépôt d'archivage privé. |
| `GITHUB_ARCHIVE_REPO` | Worker `archive-probatoire` | Oui | Cible `owner/repo` du coffre d'archivage probatoire. |
| `REPAIR_SECRET` | Worker `archive-probatoire` | Oui | Secret requis en temps constant sur `POST /repair` (en-tête `X-Repair-Token` ou `Authorization: Bearer`) et sur le déclencheur courriel `REPARER-ARCHIVES` (avec vérification stricte de l'expéditeur + SPF/DKIM). En son absence, toute action de réparation est refusée (*fail-closed*). |
| `SITE_TITLE` | Worker `og-card` (`[env.og-card.vars]`) | Non | Titre par défaut des cartes OpenGraph SVG dynamiques. |
| `AHREFS_API_TOKEN` | `scripts/sentinel-bot.js` | Non | Jeton d'audit Ahrefs (bascule en audit structurel local s'il est absent). |
| `CDSE_CLIENT_ID`, `CDSE_CLIENT_SECRET` | `update_image.py` (`update.yml`) | Oui (CI satellite) | Identifiants Copernicus Data Space Ecosystem (Sentinel-2). |
| `RELEASE_CCE_DECISION` | `scripts/sync-cec.js` | Non | Positionner à `true` pour lever l'embargo éditorial au-delà du 6e jalon CCE. |

## Déploiement des Workers Cloudflare

1. **`workers/groq-chat.js`** — ancienne route IA neutralisée (`/api/groq-chat*`, réponse HTTP 410, aucun appel sortant).
   Le chat utilise désormais OVHcloud directement ; les lecteurs utilisent les services de traduction Google déjà intégrés (ou leurs liens externes si indisponibles).
   **Migration de production à effectuer par l’exploitant Cloudflare :**
   ```bash
   npm run deploy:worker
   wrangler secret delete GROQ_API_KEY
   ```
   Vérifier ensuite que POST et OPTIONS sur les anciennes routes (domaines apex et www, ainsi que l’URL workers.dev éventuelle) répondent 410. Révoquer également la clé chez le fournisseur. Ne pas supprimer simplement le fichier : cela laisserait l’ancien déploiement actif. Ces opérations nécessitent les droits Cloudflare et ne sont pas exécutées par les tests locaux. Les autres environnements Worker ne sont pas modifiés.

2. **`workers/archive-probatoire.js`** — Scellement probatoire des courriels (`[env.archive-probatoire]`, `workers_dev = false`).
   ```bash
   wrangler secret put GITHUB_ARCHIVE_TOKEN --env archive-probatoire
   wrangler secret put GITHUB_ARCHIVE_REPO --env archive-probatoire
   wrangler secret put REPAIR_SECRET --env archive-probatoire
   npm run deploy:worker:archive
   ```
   Puis associer l'adresse `archive@williamguindon.me` à `williamguindon-archive-probatoire` dans *Cloudflare Dashboard → Email → Email Routing → Email Workers*.
3. **`workers/og-card.ts`** — Générateur SVG OpenGraph (`/api/og-card*`, `[env.og-card]`).
   ```bash
   npm run deploy:worker:og
   ```

## Qualité de code & vérifications avant commit

```bash
npm test
npm run lint
```

## Test navigateur du panneau IA (facultatif, Linux)

Ce contrôle utilise Chromium en local avec Playwright, sans ajout de dépendance à l'application :

```sh
npm install --prefix .cache/ai-browser --no-save --package-lock=false --ignore-scripts playwright-core@1.65.2 @sparticuz/chromium@158.0.0
node scripts/check-ai-browser.cjs
```

Il exécute les vrais scripts du site : ouverture du panneau, acceptation des conditions,
saisie/envoi, rendu du raisonnement, navigation compacte quand le site est réduit, retour
au bureau à la fermeture et absence de blocage des raccourcis F12/capture/copie.
Les tailles vont de 320 × 568 à 1 440 × 900 ; les écrans FR, EN et ES sont contrôlés.
Les connexions externes sont bloquées et la réponse IA est simulée : **ce n'est pas un test de
disponibilité des fournisseurs IA**. Les captures et binaires restent dans `.cache/` (ignoré par Git).
Les bibliothèques Linux nécessaires au navigateur de test sont extraites de son paquet npm.

## Assistant : flux, disponibilité et mémoire

- Le modèle prioritaire est essayé avant les relais OVHcloud. Un HTTP 429 suspend le modèle concerné pour `Retry-After` (secondes ou date HTTP), sinon 60 secondes. Ce délai est une estimation locale ; ce n’est ni une mesure du quota ni une garantie de disponibilité. Le prioritaire est réessayé à la prochaine question après expiration. Les modèles encore suspendus ne sont pas appelés.
- Le volet Réflexion existe dès l’envoi et reçoit les seuls éléments effectivement transmis par le fournisseur (SSE). Aucun raisonnement non transmis n’est reconstitué. Un endpoint JSON ne permet pas l’affichage progressif. Une réponse interrompue n’est pas présentée comme complète.
- Jusqu’à 50 messages sont conservés localement, ainsi que le message d’ouverture (4 000 caractères maximum). Le contexte envoyé est borné à 24 messages et 28 000 caractères, avec priorité au début et aux échanges récents. Les échanges intermédiaires peuvent être omis ; il n’existe pas de résumé automatique ni de mémoire illimitée. Le bouton d’effacement supprime aussi l’ouverture.

## Sources primaires de l’assistant et citations exactes

Le répertoire `data/ai-documents/` contient le texte extrait **page par page** de dix PDF publics explicitement sélectionnés (111 pages repérées, dont 108 transcrites : communication SEM révisée, décisions/notifications CCE, pétition 0546 et réponses ECCC/MPO). Ce n’est pas une copie de toutes les pièces du dossier et, notamment, aucun rapport BAPE complet n’y est ajouté sans son original local. Les PDF originaux ne sont jamais modifiés.

Régénération reproductible :
```bash
python3 -m pip install -r scripts/requirements-ai-documents.txt
python3 scripts/build-ai-documents.py
npm test
```

L’extracteur emploie la couche texte embarquée, **pas un OCR**. Les pages trop pauvres en texte sont signalées comme indisponibles ; les éléments uniquement graphiques, signatures et mise en page des tableaux doivent toujours être contrôlés dans le PDF. Les SHA-256 et numéros de pages sont conservés. L’outil n’est pas exécuté automatiquement dans le navigateur ; seuls les JSON publics pertinents sont chargés depuis le site. Les TXT individuels et le fichier regroupé proviennent exactement de ces mêmes pages préparées, sans lecture de PDF à la demande.

La notification 89/PP française tient entièrement dans le budget de contexte primaire (13 pages envoyées ensemble). Pour une pièce trop longue ou plusieurs documents, le budget de 70 000 caractères conserve des pages entières, avec des voisines lorsque possible. Les pages transmises/omises et la couverture partielle sont annoncées explicitement dans le contexte. Une question de suivi courte peut réutiliser le sujet de la question précédente. Cela ne crée pas une mémoire illimitée.

Pour les demandes de citations/articles/paragraphes **exacts**, la sortie du modèle est contrainte à des sélections de citations : identifiant de document, page PDF et texte. L’application vérifie que chaque citation existe sur la page fournie, puis construit elle-même les liens ; les titres, commentaires ou numéros de paragraphes inventés ne sont pas repris. Si la preuve manque ou que la sortie est invalide, une réponse de limite remplace le texte non justifié. Cela vérifie la présence littérale des citations, **pas automatiquement toute leur pertinence ni toute interprétation juridique**. Les questions générales restent génératives et doivent être vérifiées.

La fiche éditoriale `89-pp-reference.json` reprend les **17 lignes du tableau 1** (regroupements du PDF conservés) et des ancrages aux paragraphes 22, 26 et 28. Elle distingue la notification procédurale du 25 novembre de l’admissibilité du 17 août. Chaque citation de la fiche est testée contre le texte source et son empreinte ; si l’original change, contrôler manuellement la fiche avant de mettre à jour son empreinte. Pour la question ciblée sur les dispositions de 89/PP, cette fiche vérifiée remplace toute liste improvisée par le modèle.

Le volet Réflexion reste du texte généré par le prestataire, **non vérifié**, ce qui est indiqué à l’écran. En mode citations exactes, la sortie finale brute n’est pas affichée pendant le flux : elle est contrôlée avant rendu. Le modèle OVH prioritaire reste inchangé.

Les délais HTTP `Retry-After` numériques (y compris décimaux) et les dates HTTP sont interprétés séparément. Une date utilise l’horloge `Date` du serveur si l’en-tête est accessible au navigateur, sinon l’horloge locale. Au-delà de cinq minutes, l’interface affiche une échéance lisible au lieu de millions de secondes. Le délai n’est pas raccourci artificiellement : disponibilité et quota relèvent du fournisseur. Sans en-tête exploitable, le délai local reste de 60 secondes.

### Bibliothèque TXT et protection des coordonnées

- `data/ai-documents/catalogue.txt` : liste des pièces, liens TXT/PDF et pages disponibles/manquantes.
- `data/ai-documents/dossier-principal.txt` : tous les textes préparés réunis, avec sommaire, identifiants, pages et empreintes des PDF.
- Un TXT par pièce, référencé par `manifest.json` (`txt`, `availablePageCount`). Les exports sont accessibles dans l’onglet Liens IA et dans les index LLM.
- La communication révisée est extraite uniquement du PDF public caviardé, jamais de la version `clean`. Sa page de garde n’est pas extraite : un caviardage visuel peut laisser des coordonnées lisibles dans la couche texte. La page reste signalée comme absente ; ses renseignements ne sont pas reconstitués.
- Les motifs de courriels, codes postaux et téléphones sont omis dans les transcriptions, y compris pour les pièces déjà préparées. Le marqueur `[COORDONNEES_OMISES]` ne peut pas être présenté comme une citation exacte du PDF. Ce filtre par motifs n’est pas une certification d’anonymisation exhaustive. Les mêmes coordonnées repérées sur la couverture ont aussi été omises du corpus historique `llms-full.txt` consulté par le clavardage. Il ne s’agit pas d’un audit ou d’une suppression globale des coordonnées publiques du site. Les originaux restent inchangés et l’historique Git n’est pas réécrit ; ces changements ne prouvent pas la purge des anciennes copies ou caches déjà diffusés.
- Les pages 1–2 de la pétition BVG n’ont pas de texte extractible ; elles sont signalées sans OCR ni restitution inventée. Les annexes extérieures ne sont pas implicitement incluses.
- Jusqu’à cinq pièces explicitement reconnues peuvent alimenter une comparaison. Sous le plafond de 70 000 caractères, les petites pièces sont réservées et le budget restant partagé entre les longues. Une SEM volumineuse n’évince donc plus toutes les réponses ministérielles. Le simple identifiant SEM-26-003 dans une question sur 89/PP n’évince pas non plus les treize pages de cette décision.

### Cartes éditoriales de Liam et routage local

`assets/js/chat-ai.js` contient un catalogue fermé de douze cartes : `contact`, `press`, `act`, `share`, `profile`, `glossary`, `discover`, `timeline`, `capabilities`, `privacy`, `laws`, `petition`. Chaque carte regroupe 3–5 éléments, une icône SVG et un traitement visuel propre (frise verticale, lexique, fiche presse, contact, actions, etc.). Deux variantes alternent dans la conversation ; les contacts et liens restent identiques, avec un ordre différent sur les cartes d’action. FR/EN/ES sont préparés à l’avance ; les titres officiels français des textes juridiques sont conservés.

- `selectLiamCards` reconnaît des formulations de navigation courtes. `sendChatMessage` traite ces demandes **après consentement et contrôles administratifs/archive**, mais **avant** toute récupération documentaire ou requête au service IA. Une mention explicite « Carte préparée · sans appel IA » évite de faire passer ces réponses pour une génération. Il ne s’agit ni d’une compréhension universelle des intentions ni d’un mode entièrement hors ligne.
- Une question complexe, une demande de citation/analyse ou une négation n’active pas la voie locale. Une carte pertinente peut compléter la réponse générée (deux au maximum), sans remplacer son analyse, son contrôle des citations ou ses sources. Le modèle prioritaire et les relais ne changent pas. Les raccourcis de pied de réponse permettent d’ouvrir localement les capacités et la confidentialité de Liam.
- Les coordonnées viennent des pages publiques `contact.html` / `presse.html` : courriel avec `cc=parents@williamguindon.me`, téléphone direct `tel:` et courriel presse prérempli. Elles ne proviennent jamais de la couche texte d’un PDF caviardé. Aucun lien Messenger direct n’étant confirmé, la carte l’indique sans bouton fictif ; confirmer le lien avec l’auteur avant de l’activer.
- Le partage et la copie emploient seulement l’URL publique constante du site, jamais la question ni l’historique. L’identifiant public Session peut également être copié. Web Share / Clipboard sont déclenchés par clic ; une copie manuelle est proposée si les API sont indisponibles ou refusées. Annuler le partage n’est pas présenté comme un succès.
- La pétition parlementaire e-7834 est distincte de la pétition environnementale BVG 0546. La carte renvoie au lien parlementaire déjà publié, sans prétendre que la signature est encore ouverte ni inventer un nombre de signatures. La frise expose cinq pièces datées de 2026, pas un état procédural en temps réel. La carte des lois renvoie aux pages du tableau de 89/PP et au dossier Loi 93 ; elle ne constate aucune infraction.
- L’historique stocke seulement des identifiants de cartes et des variantes pour leur rendu, plus le texte destiné au contexte de conversation. Au rechargement, les cartes sont reconstruites depuis le catalogue fermé (aucune URL/structure de carte provenant de l’IA ou du stockage). Les autres réponses historiques gardent leur assainissement existant. Des cartes et questions locales peuvent être renvoyées comme contexte lors d’une future question générée : le pré-consentement et les politiques FR/EN/ES le précisent. Effacer l’historique reste possible.

Vérifications : `npm test`, ESLint ciblé et `node scripts/check-ai-browser.cjs`. La suite navigateur couvre les douze intentions locales sans appel fournisseur (FR mobile et bureau, EN mobile, ES 320 px), courriel/CC/téléphone, copie/partage et leur repli, variantes, restauration, bouton de capacité, retour à une analyse générée avec carte complémentaire, et les régressions 89/PP/429/flux/mémoire. La compilation WASM du module de recherche Pagefind peut être bloquée par la CSP existante du serveur statique de test ; ce cas précis, indépendant des cartes, est signalé séparément sans assouplir la CSP.
