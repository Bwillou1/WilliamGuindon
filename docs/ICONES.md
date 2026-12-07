# Pictogrammes du site

## Sources et portée

`assets/js/site-icons.js` contient les 300 géométries UI et les 15 pictogrammes de
formats fournis par le propriétaire, ainsi que 17 compléments sémantiques nommés.
Aucun CDN, police d’icônes ou paquet de production supplémentaire n’est nécessaire.
Les avis de licence figurent dans `THIRD-PARTY-NOTICES.md`.

La migration modifie réellement les SVG et les glyphes d’interface dans les sources
HTML, les fragments, les scripts générateurs et les gestionnaires HTML. Elle ne se
limite pas à charger une bibliothèque sur les pages. Les pseudo-éléments CSS utilisent
les mêmes géométries sous forme de masques dans `assets/icons/`. Le petit projet React
`cosmic-space-background` utilise ces géométries dans `UiIcon.tsx`, sans changer son
rendu de nébuleuse ni ses interactions.

Le moteur partagé assure ensuite les changements dynamiques : libellés de boutons,
confirmations, résultats chargés, fragments de navigation et lignes du dossier.
`WGIcons.setLabel(element, text)` conserve la sûreté de `textContent` : le texte est
affecté comme texte, puis seuls les pictogrammes reconnus deviennent des SVG locaux.
Le retour reste la chaîne affectée. Aucun HTML fourni par un visiteur ou un modèle
n’est interprété. Les affectations migrées ont un repli texte si le moteur ne charge pas.
Les boîtes de dialogue natives, titres, attributs accessibles et textes à copier restent
textuels ; ils ne peuvent pas recevoir de SVG.

Le choix des fichiers suit l’extension réelle (y compris doubles extensions, URL
encodées, paramètres de lecteur et types MIME), pas le dossier parent. Une commande
« Télécharger », « Lire » ou « Partager » conserve son pictogramme d’action. Le dossier
journalistes comporte 165 lignes de fichiers statiques par langue ; son moteur peut
réconcilier ce catalogue au chargement avec les données locales. Les SVG statiques sont
corrects avant même l’exécution du JavaScript.

## Ce qui doit rester intact

Les marques/logos, signatures, illustrations, graphiques, courbes, cartes et œuvres
exportées ne sont pas des pictogrammes de commande. Les exceptions SVG sont classées
par empreinte dans `scripts/site-icons-map.json` et identifiées par `data-wg-preserve`.
Les citations, messages cités, blocs de code et zones éditables sont protégés. Les
symboles mathématiques et les indications de touches telles que `⌘K` restent du texte.

Les pièces probatoires, données du dossier, dépendances embarquées/minifiées, CSP,
domaines autorisés et règles d’authentification ne sont pas modifiés. Dans la sentinelle,
seuls les pictogrammes des chaînes de présentation changent, pas la logique de sécurité.

## Vérifications reproductibles

```sh
npm run test:icons
npm run icons:check
npm run validate
npm test
npm --prefix cosmic-space-background run lint
npm --prefix cosmic-space-background run build
```

`icons:check` audite les HTML first-party (y compris fragments), les scripts servis
first-party et les feuilles CSS ; il refuse les géométries inconnues, noms invalides,
glyphes CSS restants, erreurs de syntaxe nouvelles et migrations non appliquées.
`icons:migrate` applique les changements reconnus par plages de source, sans
re-sérialiser/reformater les pages. Une nouvelle géométrie inconnue doit être examinée,
puis associée sémantiquement ou classée comme illustration ; ne pas l’ignorer en bloc.
Les géométries React sont également comparées au jeu commun dans les tests.

Deux scripts inline déjà invalides dans `en/live.html` et `es/live.html`, ainsi qu’un
gestionnaire `onclick` déjà invalide dans `wmail.html`, sont signalés séparément par
empreinte exacte. L’audit ne les présente pas comme valides et refuse une nouvelle
empreinte invalide. Ils ne sont pas réparés par cette migration visuelle.

Essai navigateur isolé, facultatif (les paquets ne sont ni servis ni versionnés) :

```sh
npm install --prefix .cache/browser --no-package-lock --no-audit --no-fund playwright-core @sparticuz/chromium
node scripts/check-icons-browser.cjs
```

Cet essai exécute les vraies pages et scripts dans Chromium, bloque les requêtes
externes et sert les fichiers du dépôt par interception locale. Il ne contourne ni
ne modifie la sentinelle. Il couvre l’accueil et le dossier FR à 1440 px, le dossier
EN à 390 px, ES à 320 px et Agir à 390 px : SVG visibles et dimensionnés, absence de
remplissage opaque, formats de fichiers, dépliage réel d’un dossier, libellé dynamique
et écouteur de clic conservé. Captures/résultats : `.cache/icon-browser/`.
Les services distants, le rendu effectif des PDF et Safari matériel ne sont pas validés
par ce test local.

## Résultats de la vérification du 7 décembre 2026

- 12 tests d’icônes réussis ; audit de 252 ressources : aucune migration restante,
  géométrie inconnue ou nouvelle erreur de syntaxe détectée.
- Moteur DOM exécuté sur les 209 pages qui le chargent ; cinq cas Chromium réussis.
- Comparaison avec les sources sauvegardées avant la migration : sur 216 HTML/fragments,
  aucun écart des destinations/identifiants de liens et fichiers, citations/blocs protégés,
  SVG explicitement préservés ou texte documentaire (hors pictogrammes et espacement).
- Analyse syntaxique comparée de la sentinelle : logique identique hors chaînes d’icônes.
- Validation des assets/service worker, JSON et XML réussie ; vérification TypeScript et
  build Vite de l’expérience cosmique réussis.
- La suite générale conserve 10 échecs préexistants de `chat-ai-ovh.test.js` ; ne pas
  interpréter les tests d’icônes réussis comme une suite générale entièrement verte.

Lors de la synchronisation finale avec `main`, la redirection récente d’`assistant.html`
vers la page d’attente a été conservée. Les pictogrammes de la nouvelle page `a-venir.html`
ont été harmonisés, en préservant son terrain topographique, son monogramme et le logo
Facebook. Après synchronisation : audit de 254 ressources sans migration restante,
12 tests d’icônes réussis et validation des assets réussie.
