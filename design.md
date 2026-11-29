# Charte de Design & Système Visuel — williamguindon.me

> **Référence officielle du Design System, de l'identité de marque et de l'ergonomie (UI/UX) du site williamguindon.me.**
> Ce document définit les normes graphiques, les tokens CSS, les composants réutilisables, l'accessibilité et les directives techniques pour toute modification de l'interface.

---

## 1. Philosophie & Principes Directeurs

Le design de `williamguindon.me` repose sur un équilibre unique :
1. **Rigueur institutionnelle & probatoire** : Le site constitue une pièce au dossier public de la communication citoyenne internationale **SEM-26-003** devant la Commission de coopération environnementale (CCE / ACEUM). L'interface doit inspirer la même crédibilité qu'un greffe ou un registre officiel.
2. **Identité écologique vivante** : Préservation de la **Grande Tourbière de Blainville**, des milieux humides et de la biodiversité. La palette s'ancre dans les teintes de flore boréale, d'émeraude, de mousse et de tourbe.
3. **Sobriété numérique & haute performance** :
   - Zéro framework CSS lourd, zéro bundler runtime.
   - Feuille unique modulaire native (`style.css`).
   - Polices système haute fidélité (0 Ko de latence réseau).
   - Chargement instantané et résilience en mode hors ligne via Service Worker.
4. **Confidentialité & Zéro Pistage** :
   - Aucun cookie tiers obligatoire, aucun traceur intrusif.
   - Lecteurs vidéo HTML5 natifs hébergés sur GitHub Releases.
   - Architecture respectueuse de la vie privée et conforme aux normes OPSEC.

---

## 2. Design Tokens & Variables CSS

Tous les styles s'appuient sur les variables déclarées dans `style.css` sous `:root` et adaptées sous `[data-theme="dark"]`.

### 2.1. Palette de Couleurs

| Rôle | Token | Valeur Clair | Valeur Sombre (`data-theme="dark"`) | Usage |
|---|---|---|---|---|
| **Accent Principal** | `--accent` | `#22c55e` (Émeraude) | `#22c55e` | Boutons d'action, succès, accent du monogramme |
| **Vert Institutionnel** | `--accent-deep` | `#166534` (Vert forêt) | `#4ade80` (Jade clair) | Liens textuels, titres certifiés, brand primary |
| **Voile d'accent** | `--accent-wash` | `#f0fdf4` | `rgba(34, 197, 94, 0.08)` | Fonds de badges, surbrillances douces |
| **Terre / Sédiments** | `--earth` | `#a85507` (Terre cuite) | `#f59e0b` (Ambre) | Historique BAPE, sédiments tourbeux, alertes modérées |
| **Voile Terre** | `--earth-wash` | `#fef3c7` | `rgba(245, 158, 11, 0.08)` | Encadrés d'avertissement historique |
| **Alerte & Urgence** | `--alert-red` / inline | `#e11d48` / `#dc2626` | `#f43f5e` / `#ef4444` | Délais critiques, cadmium, dossier SEM-26-003 |
| **Arrière-plan Fond** | `--bg` | `#f7f9f7` (Blanc brumeux) | `#0b0f0c` (Noir tourbière) | Fond général de la page |
| **Surface Carte** | `--bg-card` | `#ffffff` | `#121814` | Conteneurs de cartes, panneaux, modales |
| **Texte Principal** | `--text` | `#131715` | `#f0f4f1` | Titres et corps de texte à fort contraste |
| **Texte Atténué** | `--text-muted` | `#3c4940` | `#9bb0a2` | Paragraphes secondaires, métadonnées, dates |
| **Texte Estompé** | `--text-faint` | `#6c7c72` | `#63776a` | Notes de bas de page, mentions secondaires |
| **Lignes & Séparateurs**| `--line` | `#e2e8f0` | `#1c2620` | Bordures de cartes, séparateurs, filets |

### 2.2. Échelle de Profondeur & Z-Index

```css
--z-base: 2;         /* Contenus relatifs standards */
--z-banner: 10;      /* Bannières informatives inline */
--z-header: 1000;    /* Barre de navigation fixe supérieure */
--z-dropdown: 1200;  /* Menus déroulants et sous-menus */
--z-overlay: 1500;   /* Voiles d'arrière-plan semi-transparents */
--z-modal: 2000;     /* Dialogues modaux et fenêtres de lecture */
--z-toast: 3000;     /* Notifications temporaires et alertes sentinelle */
--z-max: 10000;      /* Verrous d'urgence, mode panique, plein écran */
```

### 2.3. Typographie

Aucune police externe (type Google Fonts) n'est requise. L'interface utilise la pile système native optimisée :

- **Titres & Corps (`--font-heading`, `--font-body`)** :
  ```css
  -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif
  ```
- **Monospace & Données Probatoires (SHA-256, Horodatages, PGP, Nostr)** :
  ```css
  ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace
  ```
- **Règles typographiques** :
  - Corps de texte : `font-size: 1rem; line-height: 1.75; -webkit-font-smoothing: antialiased;`
  - Titres `h1` : `font-weight: 800; line-height: 1.2; letter-spacing: -0.02em;`
  - Titres `h2` : `font-weight: 750; line-height: 1.25; margin-top: 1.8rem; margin-bottom: 0.8rem;`
  - Liens : Soulignement discret avec décalage (`text-underline-offset: 2.5px; text-decoration-color: rgba(22, 101, 52, 0.4);`).

---

## 3. Identité de Marque (Brand Kit)

### 3.1. Monogramme WG
Le monogramme officiel « **WG** » entrelacé représente l'engagement citoyen et la défense de la nature par sa barre d'accentuation émeraude.

- **Fichiers vectoriels & matriciels officiels** :
  - Standard (Fond clair) : `assets/img/wg-monogram.svg` / `assets/img/wg-monogram-1024.webp`
  - Inversé (Fond sombre) : `assets/img/wg-monogram-reversed.svg` / `assets/img/wg-lockup-dark.png`
  - Format Carré / Favicon / PWA : `assets/img/wg-monogram-square.svg` / `favicon.svg` / `apple-touch-icon.png`
  - Poids cible : SVG vectoriel `< 3 Ko`.

### 3.2. Formats Médias & Règles d'Intégrité
- **Images** : Format `.webp` en priorité (avec secours `.jpg` ou `.png`). Les images probatoires de la tourbière sont documentées dans `assets/media/` et cataloguées dans `data/photos.json`.
- **Vidéos** : Strictement hébergées en externe via la release GitHub [`videos`](https://github.com/Bwillou1/WilliamGuindon/releases/tag/videos). **Interdiction formelle de committer des fichiers `.mp4` lourds dans l'arbre Git**.

---

## 4. Composants UI & Motifs Récurrents

### 4.1. Boutons (`.btn`)
- **Bouton Primaire (`.btn-primary`)** :
  Fond vert émeraude (`#059669` / `#22c55e`), texte blanc, `border-radius: 8px; font-weight: 700;`. Utilisé pour les actions principales (consulter une pièce, agir, télécharger).
- **Bouton Contour (`.btn-outline`)** :
  Fond transparent, bordure fine `1px solid var(--line)`, texte `var(--text)`.
- **Bouton Alerte / Urgence (`.btn-danger`)** :
  Fond rouge framboise (`#e11d48`), texte blanc, utilisé pour les alertes cadmium ou sorties rapides.

### 4.2. Badges & Pastilles de Statut (`.pill`)
- **Badge Dossier CCE** : `background: rgba(16, 185, 129, 0.15); color: #059669; border: 1px solid rgba(16, 185, 129, 0.35);`
- **Badge Alerte Procédurale** : `background: rgba(225, 29, 72, 0.12); color: #be123c; border: 1px solid rgba(225, 29, 72, 0.3);`
- **Badge Historique / BAPE** : `background: rgba(245, 158, 11, 0.12); color: #a85507; border: 1px solid rgba(245, 158, 11, 0.3);`

### 4.3. Panneaux Documentaires & Cartes de Presse (`.press-card`)
- Carte blanche avec liseré subtil `1px solid var(--line)`.
- En-tête avec métadonnées datées et logo institutionnel de la source.
- Corps avec typographie claire, extrait fidèle et bouton de déclenchement modal.
- `border-radius: 12px; box-shadow: var(--shadow); transition: transform 0.2s, box-shadow 0.2s;`.

### 4.4. Lecteurs Vidéo HTML5 Natifs (Anti-Cookies)
- Conteneur 16:9 (`aspect-ratio: 16/9; border-radius: 10px; background: #000; overflow: hidden;`).
- Balise native :
  ```html
  <video controls playsinline preload="metadata" poster="/assets/media/image.webp">
    <source src="https://github.com/Bwillou1/WilliamGuindon/releases/download/videos/fichier.mp4" type="video/mp4">
    Votre navigateur ne prend pas en charge la lecture vidéo HTML5 native.
  </video>
  ```
- Zéro traceur tiers, arrêt automatique (`video.pause()`) à la fermeture de la boîte modale `<dialog>`.

### 4.5. Lecteurs de Documents Probatoires
- Visualiseur de pièces juridiques alimenté par PDF.js et EmbedPDF sous `viewer.html` et `lecteur.html`.
- Paramètre de sécurité obligatoire : `isEvalSupported: false` (mitigation active contre CVE-2024-4367).

---

## 5. Ergonomie, Accessibilité & Standards

1. **Accessibilité (a11y - WCAG 2.1 AA)** :
   - Contrastes minimaux de 4.5:1 pour le texte courant et 3:1 pour les grands titres.
   - Toujours conserver le lien d'accès direct `<a href="#main-content" class="skip-link">`.
   - Attributs ARIA stricts sur les boutons (`aria-expanded`, `aria-label`, `aria-controls`).
   - Cibles tactiles d'au moins 44 × 44 px sur les périphériques mobiles.
2. **Support Clavier & Sortie Rapide** :
   - Les modales se ferment à la touche `Escape`.
   - Dans `opsec.html`, la touche `Espace` et le bouton de sortie déclenchent la redirection d'urgence vers un site météo neutre sans historique.
3. **Responsive Breakpoints** :
   - `sm` : `< 640px` (mise en page mono-colonne, navigation compacte).
   - `md` : `640px – 1024px` (grilles adaptatives 2 colonnes, tiroirs latéraux).
   - `lg` : `> 1024px` (largeur maximale conteneur 960px ou 1200px selon le gabarit).
4. **Mode Sombre Respectueux** :
   - Prise en compte automatique de `prefers-color-scheme: dark`.
   - Bouton d'inversion manuelle synchronisé dans `localStorage` sans scintillement (FOUC) grâce à l'exécution inline d'amorce dans le `<head>`.

---

## 6. Règles d'Or pour les Modifications Futures

1. **Ne jamais injecter de dépendance CSS externe** via CDN non documentée ou rompant la Content Security Policy (`style-src`).
2. **Tester systématiquement en mode clair et en mode sombre** avant toute validation.
3. **Conserver l'équivalence bilingue/trilingue** : toute modification structurelle d'une page doit être répercutée dans `/en/` et `/es/` avec les mêmes attributs de style.
4. **Exécuter `npm run validate`** après toute retouche d'interface pour certifier la conformité des liens, des assets et de la syntaxe.
