# Audit du lecteur BD — williamguindon.me/bd
## iPad + cellulaire : rotation, zoom, effets 3D, et le « meilleur lecteur possible » type Apple Books

**Date :** 18 décembre 2026 · **Périmètre :** `bd.html`, `assets/vendor/leafthrough/` (Three.js 0.170.0), `assets/vendor/panzoom/`, 99 pages AVIF 2125×2750, EPUB 70 Mo, PDF 27 Mo
**Public prioritaire :** iPad (portrait + paysage, Split View) et iPhone / Android (portrait + paysage)
**Méthode :** audit initial ligne par ligne + recherche web; corrections suivies de tests Chromium 158 / Playwright 1.66.1

> **Verdict initial (avant correctifs) :** les profils Chromium avaient reproduit le menu Options toujours affiché, la désynchronisation de `?page=12`, un double-tap qui tournait deux pages, et un layout double-page illisible sur téléphone en paysage. Le rapport ci-dessous conserve ces observations comme référence de départ.
>
> **État après correctifs :** ces défauts actionnables ont été corrigés dans la branche de travail. Chromium vérifie maintenant la reprise de page, le mode 2D mobile par défaut, la rotation single/spread, le menu, le double-tap, le pinch, la persistance du zoom, et les replis AVIF→WebP et 3D→2D. Les résultats reproductibles et les limites sont résumés dans l’addendum suivant.
>
> **Limite importante :** iPhone/iPad/Samsung sont des émulations de viewport, de toucher et d’User-Agent **dans Chromium**, pas Safari/WebKit ni des appareils physiques. La rotation, le plein écran, le GPU, la batterie, Split View réel et Samsung Internet réel restent à qualifier sur appareils.

## Addendum — Correctifs appliqués et vérification Chromium

### Correctifs livrés
- Le menu mobile est réellement fermé par défaut, s’ouvre/se ferme sans réinstaller ses gestionnaires et répond à Échap. La zone de commandes inclut les safe areas; les hauteurs de scène utilisent `svh`.
- Le layout passe en page simple sous 1024 px ou en portrait; les téléphones restent en page simple même en paysage. Sur les appareils à pointeur tactile, le mode 2D HD démarre par défaut en portrait/petit écran; iPad paysage large et ordinateur démarrent en 3D. Le moteur Three.js/LeafThrough n’est importé qu’à l’activation du 3D.
- `?page=`/`localStorage` initialise réellement LeafThrough avec `startPage` et `goTo()`, se met à jour à chaque navigation et survit au rechargement. En spread, l’indicateur annonce une plage (ex. « Pages 12–13 / 99 ») et désactive Suivant sur la dernière plage.
- Un tap simple navigue après une courte fenêtre de reconnaissance; le double-tap centre un zoom 2,2× sans faire tourner la page, et double-taper à nouveau ou choisir 100 % réinitialise. Le pinch pilote réellement Panzoom; il fonctionne également quand l’utilisateur a forcé le 3D sur mobile. Le zoom HD reste en place lors du changement de page.
- Les 99 pages ont un fallback WebP local (1600×2071); le test d’échec AVIF a bien basculé sur le WebP. Si le module 3D échoue, le lecteur reste lisible en 2D et affiche un message. Three.js 0.170.0 est servi localement, pas depuis jsDelivr.
- Le service worker autorise maintenant `/bd` et `/bd.html` hors ligne et met en cache la coque/moteur léger. Les images restent cacheables à la demande : cela **ne pré-télécharge pas automatiquement les 99 pages** ni ne garantit une BD complète hors ligne.
- `manifest.json` autorise l’orientation `any`; le code PDF.js/PDF/CBZ mort a été retiré du lecteur BD.

### Tests exécutés après correctifs
| Profil/contrôle | Résultat Chromium |
|---|---|
| Ordinateur 1365×900, `?page=12` | LeafThrough atteint `ready`; `reader.page=11` (index 0-based), indicateur page 12. Aucun défaut JS/réseau. |
| Android/Pixel, iPhone, Samsung 360×780 | Démarrage 2D, page AVIF visible, aucun téléchargement du moteur 3D avant demande; rotation paysage reste `single`, sans débordement horizontal. |
| iPad simulé 820×1180 → 1180×820 → portrait | `single` + 2D en portrait; passage automatique à `spread` + 3D en paysage large, puis retour 2D/single. Le démarrage 3D après rotation est plus lent sous Chromium headless (SwiftShader), mais a atteint `ready` dans le test dédié. |
| Page directe et reprise | `?page=12` montre effectivement la page 12; après navigation simple, la page 13 est enregistrée dans l’URL et `localStorage`, puis restaurée après reload. |
| Touches et menu | Double-tap 2D : scale 2,2 et aucune navigation; tap simple : une page et URL à jour; menu/Échap et bascule 2D↔3D testés. |
| Pinch synthétique Chromium | Panzoom a réellement changé de scale (≈1,62× en 2D et ≈2,34× en mode 3D explicite); le zoom et la page sont restés stables. Ce test CDP ne remplace pas un pinch Safari réel. |
| Spread direct, pages 13 et 99 | Page 13 se normalise en spread 12–13; fin d’album affichée « Pages 98–99 / 99 », bouton Suivant désactivé et Précédent revient à 96–97. |
| Replis | En bloquant `page-12.avif`, le lecteur a chargé `page-12.webp`; en bloquant Three.js, il est passé en 2D avec message, sans exception JavaScript. Les échecs réseau injectés sont attendus pour ces deux tests. |
| Service worker hors ligne | Après installation, `/bd.html` est bien dans `wg-pwa-v339`; un premier passage 2D contrôlé a mis en cache `page-12.avif`. Hors ligne avec le cache HTTP Chromium désactivé, la navigation a restauré la page 12 et son image (2125 px). Aucun module Three.js/LeafThrough n'a été mis en cache pendant le démarrage 2D. Les autres pages non visitées ne sont pas pré-téléchargées. |

Les profils mobiles et tablettes demeurent des émulations Chromium; l’ouverture Safari réelle, les encoches, les safe areas, le plein écran iOS, le décodage AVIF/WebP sur anciens appareils, les FPS, la mémoire, la chaleur et le hors-ligne sur appareil ne sont **pas certifiés** ici.

---

## 1. Architecture initiale (avant correctifs; référence de l'audit)

```
┌─────────────────────────────────────────────────────────┐
│ bd.html                                                 │
│  ├─ <leaf-through>  (Web Component, Three.js WebGL)     │  ← mode 3D (défaut)
│  │    └─ canvas WebGL + hitArea (pointer events)        │
│  ├─ .bd-hd-layer    (Panzoom, <img> AVIF HD)           │  ← mode 2D + zoom
│  │    └─ .bd-hd-inner (flex, 1 ou 2 pages)              │
│  └─ .bd-toolbar     (← Page x/99 → · Zoom · 2D · FS)   │
└─────────────────────────────────────────────────────────┘
        │                          │
   99× AVIF 2125×2750       Panzoom 4.6.2
   ~1 Mo / page, 98 Mo      (scale 1→5, contain outside)
   + EPUB 70 Mo + PDF 27 Mo
```

- **Layout :** `spread-query="(min-width: 768px), (orientation: landscape) and (min-width: 560px)"` → double page dès 768 px de large, ou en paysage dès 560 px. Sinon page simple.
- **Zoom :** Panzoom sur le calque HD. Double-clic / pincement 2 doigts / molette / boutons +/−/100 %.
- **Modes :** 3D (WebGL) ⇄ 2D (images plates, `display:none` sur le lecteur 3D). URL : `?page=`, `?mode=2d`, `?zoom=`, `?fullscreen=`.
- **Plein écran :** `requestFullscreen()` puis repli `is-theater-fs` (fixed inset 0).

---

## 2. Constatations initiales — bugs reproduits avant correctifs

### B1 · Menu Options toujours visible sur téléphone (confirmé visuellement)
Sur les profils téléphone (393×852 iPhone, 412×915 Android, 360×780 Samsung), le groupe d'actions est `display:flex` alors que `aria-expanded="false"` et que la classe `is-open` est absente. Sur iPhone, sa boîte mesure **190×234 px** et se superpose au coin inférieur droit de la BD. Les captures visuelles iPhone et Android ont été prises et examinées pendant cette passe QA; elles ne sont pas ajoutées au dépôt.

**Cause :** les règles mobiles `.bd-actions-group { display:none }` (vers la ligne 268) et `.bd-mobile-menu-btn { display:inline-flex }` (ligne 264) précèdent les règles de base `.bd-actions-group { display:flex }` (ligne 419) et `.bd-tool-btn { display:inline-flex }` (ligne 425). Les dernières gagnent dans la cascade. Résultat : le panneau « Options » est visible en permanence sur téléphone; le bouton Options est aussi inutilement affiché sur ordinateur et tablette.

**Correctif :** placer les règles mobiles après les règles de base, ou augmenter leur spécificité (`.bd-actions-group:not(.is-open)`, `.bd-tool-btn.bd-mobile-menu-btn`).

### B2 · `?page=12` désynchronise l'indicateur et la page réellement rendue (confirmé)
Dans les profils 3D, `?page=12` affiche **« Page 12 / 99 »**, mais `reader.page` reste `0` et le canvas montre toujours la couverture. Le test direct `?page=12&mode=2d`, lui, affiche bien la page 12 en HD. `element.js` expose `get page()` sans setter; les affectations `reader.page = …` ne déplacent donc pas le moteur.

**Correctif :** appeler `reader.goTo(initialPageZero)` après `ready`, puis synchroniser la page lors du retour 2D→3D.

### B3 · Le double-tap tactile tourne deux pages au lieu de zoomer (reproduit dans Chromium mobile)
Sur le profil tactile iPhone simulé, deux taps rapides sur la BD font passer de la page 12 à 13 puis 14; aucun événement `dblclick` n'est émis et l'état Zoom reste désactivé. Le texte d'aide promet pourtant le double-clic. **Le test est Chromium avec toucher émulé, pas Safari iOS** : il confirme le défaut dans ce moteur, mais le geste devra être rejoué sur vrai iOS.

**Correctif :** implémenter la reconnaissance du double-tap tactile et empêcher le premier tap de tourner une page si un second tap suit; garder le bouton Zoom comme solution accessible.

### B4 · Le menu ne bascule plus après activation du mode 2D (confirmé)
`apply2DMode()` réinstalle les listeners du bouton Options et du document à chaque appel, en plus des listeners déjà installés au chargement. En émulation mobile, après le passage en 2D, un tap sur Options ne change plus `aria-expanded` (les handlers se neutralisent). Sur un lien direct `?mode=2d`, le premier tap ne modifie pas non plus cet état. Le défaut CSS B1 masque en partie le problème car le panneau reste visible.

**Correctif :** installer les listeners une seule fois, hors de `apply2DMode()`.

### B5 · Les téléphones passent en double page en paysage (mesuré)
Le test `setViewportSize()` + événement `orientationchange` reproduit la règle de layout et mesure les images HD :

| Profil émulé dans Chromium | Portrait (layout; page) | Paysage (layout; chaque page HD) |
|---|---|---|
| iPhone, 393×852 → 852×393 | single; 358×463 px | spread; **202×262 px** |
| Android, 412×915 → 915×412 | single; 376×487 px | spread; **212×275 px** |
| Samsung Galaxy, 360×780 → 780×360 | single; 326×422 px | spread; **185×240 px** |
| iPad, 820×1180 → 1180×820 | spread dès le portrait | spread en paysage |

Les nombres mesurent les `<img>` du mode 2D à l'échelle 1, sans zoom. En paysage téléphone, la BD se lit à peine sans zoom; sur iPad portrait, deux pages occupent environ 380 px chacune.

**Correctif :** garder `single` sur téléphone même en paysage; n'activer `spread` que sur un viewport tablette/ordinateur assez large (par ex. ≥1024 px en paysage), puis valider le seuil sur appareils réels.

### B6 · Résultats positifs et limites de performance du test
- Les profils Android, iPhone-User-Agent, iPad-User-Agent et Samsung-User-Agent ont tous chargé des pages AVIF et atteint l'état leafthrough `ready`; **aucun `pageerror`, aucune erreur console, aucun échec réseau ni réponse 4xx** n'a été relevé dans ces profils.
- Le pincement synthétisé par Chromium a zoomé localement le calque Panzoom à environ **1,67×**; `visualViewport.scale` est resté à 1. Donc le conflit « Safari intercepte forcément le pinch » n'est **pas reproduit** dans Chromium; Safari réel reste à tester.
- Le mode 2D et les images AVIF fonctionnent dans les cinq profils. Le bouton Zoom affiche bien l'état actif.
- Au clavier en mode 2D desktop, une flèche droite de la page 12 avance à la page 14 (un seul pas de spread); **le double-tour clavier soupçonné par l'audit statique n'a pas été reproduit**.
- Le profil desktop 1365×900 est resté en `loading` après 7 s avec WebGL/SwiftShader headless, sans erreur JavaScript ou réseau. Ce résultat peut venir du rendu logiciel de l'environnement de test; il ne suffit pas à conclure à un échec sur PC réel.

### Risques statiques non prouvés sur appareil
L'estimation mémoire WebGL (textures RGBA, DPR, ombres), l'absence de fallback AVIF pour d'anciens Safari, l'importmap/Three.js si jsDelivr est bloqué, et les timings iOS `orientationchange` restent des **risques à vérifier sur vrais appareils**. Chromium avec User-Agent iPhone/iPad n'émule pas WebKit, l'API Fullscreen d'iOS, ses limites GPU, les barres Safari ni le comportement d'un vrai Samsung Internet.
---

## 3. Rotation — mesures initiales avant correctifs

### R-1 · La double page est forcée là où les mesures la rendent minuscule (confirmé en Chromium)
La règle réelle est `spread-query="(min-width: 768px), (orientation: landscape) and (min-width: 560px)"`. Le test de rotation confirme : iPad portrait 820 px = spread; iPhone paysage 852 px = spread; téléphones Galaxy/Android en paysage = spread. Dans le mode HD, chaque page en paysage téléphone fait seulement **185–212 px de large** et **240–275 px de haut** à l'échelle 1. Ce sont des mesures Chromium; le vrai Safari peut calculer quelques pixels différemment.

Apple Books privilégie généralement une page sur les petits écrans et deux colonnes sur grand écran/tablette [8](https://mediahub.lazada.com.ph/how-to-customize-your-apple-books-reading-settings-for-maximum-comfort-ph/). Kindle Panel View existe justement parce qu'une page entière ne tient pas sur petit écran [9](https://kdp.amazon.com/en_US/help/topic/G9GSTY4LTRT39D4Z).

**Correctif :** garder `single` sur téléphone en portrait **et paysage**; activer `spread` seulement sur tablette/ordinateur, par exemple `min-width: 1024px` en paysage. Test réel recommandé sur iPad en Split View avant de fixer le seuil.

### R-2 · `orientationchange` attend 120 ms — risque iOS non validé en vrai
Le code attend 120 ms, puis recalcule le layout et force un `resize`. En Chromium émulé, le changement de taille + événement `orientationchange` a bien recalculé le layout et les images. Ce test ne reproduit pas la temporisation de WebKit; une source de terrain rapporte que certaines versions iOS stabilisent `innerWidth/innerHeight` après **500 ms ou plus** [7](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14). Le canvas déformé / la zone tactile décalée restent donc un **risque**, pas un bug reproduit ici.

**À valider :** tourner un vrai iPhone/iPad plusieurs fois, puis attendre la stabilité des dimensions (poll/débounce jusqu'à 2 s) avant de redessiner.

### R-3 · `dvh` et barre Safari — piste de performance, non reproduite
Le stage mobile utilise `72dvh` et leafthrough redimensionne son renderer dans un `ResizeObserver`. Des rapports WebKit relient des redimensionnements WebGL fréquents aux crashs d'onglet [6](https://github.com/kevinletchford/letchford/pull/13), mais notre Chromium headless ne simule pas les barres d'adresse de Safari : aucun crash dû à `dvh` n'a été observé.

**À valider :** faire défiler/afficher-masquer la barre Safari sur appareil réel et surveiller les redimensionnements. Si cela saccade, essayer `svh` ou ignorer les changements de hauteur seuls.

### R-4 · PWA verrouillée en portrait
`manifest.json` : `"orientation": "portrait-primary"`. Installée sur l'écran d'accueil, l'app **refuse le paysage** — or c'est là que la BD se lit le mieux sur iPad. (iOS ignore de toute façon ce champ [7](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14), mais Android le respecte.)

**Correctif :** `"orientation": "any"` (ou une entrée dédiée `/bd` en paysage).

### R-5 · `viewport-fit=cover` est présent; les marges safe-area manquent dans le lecteur
`bd.html` a bien `<meta name="viewport" content="… viewport-fit=cover">`, mais ses styles n'utilisent pas `env(safe-area-inset-*)`. En paysage avec encoche/Dynamic Island et en théâtre plein écran, les contrôles pourraient être trop près du bord. Le profil Chromium n'émule pas les zones d'encoche ni les insets iOS; l'obstruction n'a pas été reproduite.

**À valider :** tester sur iPhone/iPad en paysage et théâtre; ajouter du padding safe-area si les contrôles chevauchent l'encoche.

### R-6 · Pas de listener `visualViewport` — Split View à vérifier
`bd.html` n'écoute pas directement `visualViewport.resize`; leafthrough observe néanmoins son conteneur avec `ResizeObserver` et la fenêtre avec `resize`. Il n'est donc pas démontré que le canvas reste à l'ancienne taille. Split View/Slide Over n'ont pas été simulés fidèlement par Chromium dans cette passe.

**À valider :** réduire/agrandir une vraie fenêtre iPad en Split View et vérifier canvas, hit-area et lisibilité; n'ajouter `visualViewport.resize` que si le layout le nécessite.

---

## 4. Zoom et gestes — constats initiaux, puis pistes de validation Safari

### Z-1 · Pinch — fonctionnel dans Chromium, Safari réel à valider
Dans l'émulation tactile Chromium, le geste pinch a zoomé le calque Panzoom à **~1,67×** et `visualViewport.scale` est resté à 1 : le zoom s'est appliqué à la BD, pas à la page. Le conflit « Safari intercepte forcément le pinch » n'est donc pas démontré. La page emploie `touch-action: pan-y` sur le stage et le calque HD; le résultat peut différer dans WebKit, qui doit être testé sur iPhone/iPad réels.

**À valider avant changement :** vérifier pinch, translation et dézoom sur Safari réel, pendant et hors du mode 2D. Ne pas désactiver le pinch navigateur globalement sans s'assurer que l'accessibilité et le zoom de page restent possibles.

### Z-2 · Le « double-clic pour zoomer » ne marche pas dans le test tactile Chromium
Deux taps rapides sur l'iPhone émulé ont déclenché deux tours de page; aucun `dblclick` n'a été reçu, et le zoom est resté éteint. Ce n'est pas une validation de Safari réel, mais c'est déjà un défaut reproductible sur mobile Chromium.

**Correctif :** reconnaître le double-tap tactile (deux `pointerup` rapprochés) et différer brièvement l'action du premier tap pour ne pas tourner de page quand le second arrive; garder le bouton **Zoom** visible comme solution principale.

### Z-3 · `syncZoomUI` — risque d'état incohérent (analyse statique initiale)
Dans la version initiale, le code quittait `syncZoomUI()` tôt si `active === zoomActive`, avant `setOptions()`. Cette sortie anticipée a été supprimée : l'état UI et les options Panzoom sont maintenant resynchronisés à chaque changement. Les tests Chromium de pinch, double-tap et reset sont passés; les échelles limites et les boutons pendant un chargement restent à vérifier sur Safari/appareil réel.

### Z-4 · Molette : différence entre aide et handler (analyse statique initiale)
Le handler exige maintenant `e.ctrlKey || e.metaKey`; la molette ordinaire n'est plus capturée par le lecteur. La vérification physique souris/trackpad reste à faire.

### Z-5 · Calque HD / géométrie 3D — à comparer sur appareil
Le calque HD utilise `max-width:49%`/`max-height:98%`, alors que leafthrough calcule son cadrage avec bleed/perspective. C'est une différence de stratégie de layout, mais aucun saut de taille n'a été mesuré dans cette passe; vérifier une transition 3D→zoom sur vrai appareil avant de corriger.

### Z-6 · Pan `contain: 'outside'` — limite non mesurée
L'option Panzoom permet de déplacer l'image au-delà du cadre. Cela peut laisser une partie de page hors écran; le cas n'a pas été reproduit dans cette passe. Tester jusqu'à 5×, aux quatre bords et au reset avant de décider d'un mode de containment.

---

## 5. Effets 3D, performance et batterie — risques à mesurer sur vrai matériel

| # | Constat de code | Risque (non mesuré dans cette passe) | Piste de test/correctif |
|---|---|---|---|
| E-1 | `maxPixelRatio: 3` + `antialias: true` + shadow map 2048 | Coût GPU/chaleur/batterie potentiellement élevé sur mobile; aucune mesure de FPS ou température disponible | Mesurer sur vrais appareils; plafonner DPR/ombres seulement si nécessaire |
| E-2 | `filter: drop-shadow(0 28px 28px)` appliqué au magazine | Filtre/compositing peut alourdir le rendu sur iOS | Comparer avec/sans filtre sur iPhone/iPad |
| E-3 | `curl: 0.45`, `maxTilt: 25`; leafthrough écoute `prefers-reduced-motion` mais `bd.html` ne propose pas de contrôle | Mouvement 3D peut gêner certaines personnes | Vérifier le mode réduit de leafthrough; proposer un défaut 2D si besoin |
| E-4 | `image-rendering: high-quality` sur les `<img>` HD | Bénéfice navigateur incertain; aucun gain mesuré | Comparer visuellement et en performance avant de retirer |
| E-5 | `CONCURRENCY: 4` × AVIF ~1 Mo | Pic de décodage possible; 200–400 ms/page était une estimation, non mesurée ici | Profiler sur téléphone 4G réel; réduire la concurrence seulement si jank confirmé |
| E-6 | Pas de Wake Lock dans `bd.html` | L'écran peut s'éteindre pendant la lecture selon appareil/réglages | Tester; proposer un contrôle explicite si besoin (prise en charge mobile variable) |
| E-7 | UA iPadOS peut se présenter comme « Mac » | Des comportements basés sur UA peuvent manquer le tactile | Utiliser `pointer: coarse`/capacités plutôt que l'UA pour adapter l'UI |

---

## 6. Données, réseau, offline

- **195 Mo d'assets au total** (environ 98 Mo AVIF + 27 Mo PDF + 70 Mo EPUB). À 10 Mbps, télécharger les 99 AVIF au complet prendrait théoriquement ~80 s, mais le lecteur charge les pages progressivement : ce n'est pas le temps d'ouverture initial mesuré. L'EPUB/PDF restent de gros téléchargements cellulaires. Pas de preview basse résolution ni de message spécifique de chargement/erreur; leafthrough expose `data-state="loading"/"ready"`, que `bd.html` ne présente pas à l'utilisateur.
- **Correction après relecture de `sw.js` : les AVIF peuvent être mis en cache.** Même si l'expression régulière ne nomme pas `.avif`, `isAcceleratedLocalAsset` accepte `event.request.destination === 'image'`, et les réponses `image/*` sont éligibles dans `isCacheable()`. C'est du cache à la demande après une visite en ligne, pas un préchargement garanti.
- **État actuel hors ligne :** `/bd` et `/bd.html` sont autorisés par `isOfflineAllowedHtml`. J'ai installé le service worker dans Chromium, visité `/bd.html?mode=2d&page=12` sous son contrôle, confirmé la mise en cache de la coque et de l'AVIF page 12, puis rechargé hors ligne avec le cache HTTP navigateur désactivé : la page 12 et l'image restent lisibles. Le moteur 3D n'est pas mis en cache au démarrage 2D. Les images sont mises en cache à la demande; les pages non visitées ne sont pas disponibles hors ligne. Le plafond de 256 entrées est partagé avec le reste du site; quota et première visite hors ligne restent à vérifier sur appareil.
- **`Cache-Control: immutable 1 an` sur `/assets/*`** : une page corrigée sans changer son nom peut rester servie depuis le cache navigateur/CDN jusqu'à un an.
- **EPUB 70 Mo sur iOS :** l'attribut `download` est ignoré par Safari → le fichier part en Fichiers, l'utilisateur ne sait pas qu'il faut « Partager → Livres ». Aucune instruction.
- **PDF 27 Mo en `target="_blank"` :** nouvel onglet + visionneuse Safari basique (pas de « ajuster à la largeur »), risque d'OOM sur vieux iPad. Mieux : ton `viewer.html?file=…` existant.

---

## 7. Ce qu'Apple Books fait mieux (benchmark)

| Fonction | Apple Books | Ton lecteur actuel | Écart |
|---|---|---|---|
| Reprise de lecture | Page mémorisée, « Continuer » | `localStorage` + `?page=` sont synchronisés et repris après reload | ✅ dans Chromium |
| Zoom | Borné, centré sur le doigt, rebond élastique, **reste zoomé** page suivante (mode scroll) | Pinch/double-tap et zoom persistant sont vérifiés en Chromium; containment `outside` reste à éprouver jusqu'aux bords | ⚠️ |
| Orientation | Portrait 1 col / paysage iPad 2 col / paysage iPhone 1 col | Single sur téléphone, spread seulement ≥1024 px paysage; iPad/tablette paysage testé en émulation | ✅ Chromium; appareil réel à valider |
| Gestes | Tap bords = page, centre = contrôles, pinch = zoom | Navigation par tap, double-tap 2,2× et pinch testés; pas de Guided View par panneaux | ⚠️ |
| Thèmes | Blanc / Sépia / Gris / Nuit + luminosité | Blanc fixe, éblouissant la nuit | ❌ |
| Accessibilité | VoiceOver, Dynamic Type, texte sélectionnable (EPUB) | Pages raster avec alt générique; leafthrough a une région `aria-live`, et l'indicateur extérieur annonce la page/plage, mais les lecteurs d'écran restent à vérifier | ⚠️ |
| Hors-ligne | Téléchargé = toujours là | `/bd` et `/bd.html` peuvent ouvrir la coque hors ligne après installation/cache; les pages sont à la demande, sans pré-téléchargement des 99 | ⚠️ |
| Plein écran iPhone | Natif (app) | `requestFullscreen()` avec repli théâtre CSS; comportement Safari iPhone réel non vérifié dans cette passe | ⚠️ à tester sur appareil |
| Batterie / perf | 2D, 60 fps, zéro GPU | WebGL 3D par défaut, DPR 3 | ⚠️ |
| Partage | Partager / AirDrop natif | Aucun `navigator.share` | ❌ |

**Leçon Kindle/Comixology :** sur petit écran, la page entière est illisible — Panel View / Guided View zoome **panneau par panneau** au double-tap [9](https://kdp.amazon.com/en_US/help/topic/G9GSTY4LTRT39D4Z) [10](https://www.comicsbeat.com/comixology-announces-that-guided-view-has-arrived-to-the-kindle-web-reader/). C'est exactement le mode qui manque à ton lecteur pour le cellulaire.

---

## 8. Le meilleur lecteur possible — spec cible

### 8.1 Trois modes, un seul geste par mode (comme Apple Books)
1. **Mode 3D** (desktop + iPad paysage) : le spectacle actuel, mais avec `preload: 2`, DPR 2, shadow 1024.
2. **Mode 2D « Livre »** (défaut iPad portrait + cellulaire) : 1 page, tap bords = tourner, centre = contrôles, pinch = zoom borné qui **persiste** d'une page à l'autre. C'est le mode Apple Books.
3. **Mode « Panneaux »** (cellulaire, optionnel) : double-tap = zoom 150 % centré sur le panneau, tap suivant = panneau suivant (Guided View simplifié). Sans détection IA : zoom fixe 1,5×–2× centré sur le tap, navigation par tap.

### 8.2 Règles non négociables
- **Un geste = une action.** Le pinch a passé le test Chromium; garder ce comportement et valider séparément Safari/WebKit réel (voir Z-1).
- **Le zoom ne se perd jamais** sans action explicite (bouton 100 % ou double-tap).
- **La page ne se perd jamais** : `localStorage wg_bd_page` + `history.replaceState(?page=)` à chaque tour.
- **Rotation = re-layout, jamais de re-création WebGL** : debounce + stabilité, pas de `remount()` sauvage.
- **Échec = message, jamais page blanche** : AVIF → WebP → message + bouton « Mode 2D ».

### 8.3 Roadmap actualisée

**Fait et vérifié en Chromium**
- [x] Corriger le menu mobile et installer ses gestionnaires une seule fois.
- [x] Initialiser la page demandée réellement dans 3D avec `startPage`/`goTo`, et conserver page/URL/localStorage.
- [x] Garder les téléphones en single en paysage; activer spread à partir de 1024 px en paysage; ajouter le mode 2D adaptatif.
- [x] Reconnaître le double-tap tactile sans navigation parasite; zoom tactile/pinch, molette Ctrl/Meta seulement, zoom conservé au changement de page.
- [x] Repli AVIF→WebP, échec moteur→2D avec message, modules 3D locaux et chargés à la demande.
- [x] Retirer le code PDF/CBZ inutilisé de `bd.html`; orientation PWA `any`; `svh` et safe areas.

**À valider encore sur vrai matériel / à améliorer ensuite**
- [ ] Safari/WebKit sur iPhone et iPad : ouverture, rotation avec barres Safari, pinch simultané à la translation, double-tap, plein écran/théâtre et reprise.
- [ ] Vrai Android et Samsung Internet; Split View iPad, seuils de layout, orientation et VoiceOver.
- [ ] Hors ligne en première visite et après cache : la coque est autorisée, mais les 99 pages ne sont pas pré-téléchargées; vérifier le comportement réel du service worker et du quota.
- [ ] Profilage GPU/CPU, mémoire, chaleur et batterie sur appareil; tester chargement/déchargement/rechargement du 3D.
- [ ] Essayer Panzoom jusqu'à 5×, quatre bords, molette/trackpad physique et boutons +/- aux limites.
- [ ] Fonctionnalités produit non implémentées : thèmes sépia/nuit, partage natif, Wake Lock, Guided View/panneaux, aide iOS EPUB, intégration du PDF viewer, alt descriptifs par page et tailles/annonces accessibles.

**Sprint 3 — Niveau Apple Books (1 semaine)**
- [ ] Reprise de lecture (`localStorage` + URL synchronisée)
- [ ] Wake Lock + bouton Partager (`navigator.share`)
- [ ] SW : autoriser `/bd` et `/bd.html` hors-ligne et proposer un téléchargement explicite/préchargement; AVIF déjà cacheables à la demande
- [ ] Thèmes Sépia / Nuit (filtre sur le calque HD)
- [ ] Mode Panneaux (zoom 1,5× au tap, navigation panneau par panneau)
- [ ] EPUB : aide iOS « Partager → Livres » ; PDF : passer par `viewer.html`
- [ ] Accessibilité : `aria-live` « Page X sur 99 », alt par page, focus visible, cibles ≥ 44 px

---

## 9. Matrice de test minimale sur appareils réels (reste à faire)

Les tests ci-dessus sont des émulations Chromium, pas des appareils physiques. Cette matrice reste à exécuter au minimum sur iPhone/iPad Safari et un vrai Android/Samsung Internet avant de valider une correction.

| Test | iPad portrait | iPad paysage | iPhone portrait | iPhone paysage | Desktop |
|---|---|---|---|---|---|
| Ouverture (4G, cache vide) | ☐ < 5 s, page 1 visible | ☐ | ☐ | ☐ | ☐ |
| Rotation portrait→paysage→portrait | ☐ pas de saut, pas de crash | ☐ | ☐ | ☐ | — |
| Pinch zoom 1→5×→100 % | ☐ borné, rebond, pas de zoom page | ☐ | ☐ | ☐ | — |
| Double-tap zoom | ☐ | ☐ | ☐ | ☐ | ☐ (dblclick) |
| 20 tours de page rapides | ☐ pas de page blanche | ☐ | ☐ | ☐ | ☐ |
| Mode 2D ⇄ 3D × 3 | ☐ menu OK, page conservée | ☐ | ☐ | ☐ | ☐ |
| Plein écran / théâtre | ☐ | ☐ | ☐ (théâtre) | ☐ | ☐ |
| Refresh en page 50 | ☐ reprend page 50 | ☐ | ☐ | ☐ | ☐ |
| Hors-ligne (mode avion) | ☐ pages en cache | ☐ | ☐ | ☐ | ☐ |
| Clavier (flèches) | ☐ 1 tour / flèche | ☐ | — | — | ☐ |
| Split View 1/2 | ☐ single, lisible | ☐ | — | — | — |
| Écran éteint 60 s (Wake Lock) | ☐ reste allumé | ☐ | ☐ | ☐ | — |

---

## 10. Chiffres clés (pour décider)

- **1 page AVIF :** 2125×2750, ~1 Mo fichier, **23,4 Mo** en texture GPU.
- **99 pages :** 98 Mo réseau, **~2,3 Go** si tout était en GPU (d'où le `preload` borné).
- **EPUB 70 Mo / PDF 27 Mo :** à traiter comme des *téléchargements*, pas comme de la lecture web sur cellulaire.
- **Seuil spread lisible :** ≥ 1024 px de large **en paysage** (≈ 590 px/page sur iPad paysage). En dessous, single + zoom.

---

## Sources

- [1](https://www.testmuai.com/learning-hub/avif-browser-support/) Support AVIF navigateur (Safari iOS 16+)
- [2](https://github.com/LuisAhumadaMartens/alumbra/issues/24) Fullscreen API : iPad oui, iPhone non (WebKit 206854)
- [3](https://css-tricks.com/almanac/properties/t/touch-action/) `touch-action` : Safari = `auto` / `manipulation` seulement
- [4](https://github.com/ewajs/apsis/pull/90) Double-tap zoom page : `touch-action: manipulation` sur `:root`
- [5](https://github.com/AlaThat/FamilyCalendar/pull/18) Fix double-tap zoom iPad en gardant le pinch
- [6](https://github.com/kevinletchford/letchford/pull/13) Crash Safari : réallocations WebGL à chaque toggle de barre d'adresse
- [7](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14) Guide iOS : rotation 500 ms+, `100dvh` cold-start, `safe-area`
- [8](https://mediahub.lazada.com.ph/how-to-customize-your-apple-books-reading-settings-for-maximum-comfort-ph/) Apple Books : portrait 1 col / iPad 2 col, thèmes, zoom
- [9](https://kdp.amazon.com/en_US/help/topic/G9GSTY4LTRT39D4Z) Kindle Panel View : zoom panneau par panneau (150 % par défaut)
- [10](https://www.comicsbeat.com/comixology-announces-that-guided-view-has-arrived-to-the-kindle-web-reader/) Comixology Guided View : double-clic panneau, flèches, vitesse d'animation

---

*Rapport mis à jour après audit statique (`bd.html`, leafthrough, Panzoom, `sw.js`, `_headers`, `manifest.json`) et QA Chromium 158 / Playwright 1.66.1 sur serveur local. Three.js 0.170.0 a été servi depuis le paquet npm local dans le test, car l'accès CDN n'était pas disponible. Profils testés : desktop, Android/Pixel, iPhone Safari-User-Agent, iPad Safari-User-Agent et Samsung Internet-User-Agent; ce sont des viewports/gestes émulés dans Chromium, pas Safari/WebKit ni des appareils physiques. Le comportement des vrais appareils, GPU, barres d'adresse Safari, plein écran iOS et Samsung Internet reste à valider selon la matrice §9.*
