# Avis et Licences de Logiciels Tiers (Third-Party Notices)

Ce document répertorie les avis légaux, attributions et licences des composants logiciels tiers inclus, distribués ou utilisés par le site officiel de William Guindon ([williamguindon.me](https://williamguindon.me)).

---

## 1. Contenu original du site
Les textes, analyses, documents, images et données originaux produits par William Guindon sont mis à disposition selon les termes de la licence [Creative Commons Attribution - Pas d’Utilisation Commerciale - Pas de Modification 4.0 International (CC BY-NC-ND 4.0)](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr).

© 2026 William Guindon — Blainville, Québec, Canada.

---

## 2. Logiciels tiers distribués

### PDF.js (v3.11.174)
- **Auteurs :** Copyright © 2023 Mozilla Foundation
- **Licence :** Apache License 2.0
- **URL :** https://github.com/mozilla/pdf.js
- **Sécurité & Mitigation CVE-2024-4367 :** La vulnérabilité CVE-2024-4367 (exécution de code JavaScript arbitraire via polices piégées) est neutralisée en conservant le paramètre `isEvalSupported: false` lors de l'instanciation `pdfjsLib.getDocument(...)`. Cible de mise à niveau future : `pdfjs-dist >= 4.2.67` (les 3 composants `pdf.min.js`, `pdf.worker.min.js` et `pdf_viewer.css` devant être migrés de concert).

```text
Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

---

### Video.js 10 (`@videojs/html` v10.4.0)
- **Auteurs :** Copyright © 2025-present Video.js contributors
- **Licence :** Apache License 2.0
- **URL :** https://videojs.org / https://github.com/videojs/vjs
- **Composants distribués localement :** `assets/vendor/videojs/videojs-player.min.js`, `assets/vendor/videojs/videojs-skin.css`, `assets/vendor/videojs/LICENSE` (`<video-player>`, `<video-skin>`, `<audio-player>`, `<audio-skin>`, `<live-video-player>`, `<live-video-skin>`, `<media-dialog>`, `<media-icon>`, `<google-cast>` via `@videojs/google-cast` v10.4.0, `<youtube-video>` via `@videojs/youtube-video` v10.4.0)
- **Avis de marque :** “Video.js” is a registered trademark of Brightcove Inc. The project is maintained independently by the open-source community, governed by the Video.js Technical Steering Committee.

```text
Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

---

### EmbedPDF (v2.15.1)
- **Auteurs :** EmbedPDF Contributors (https://github.com/embedpdf/embed-pdf-viewer)
- **Licence :** MIT License
- **URL :** https://github.com/embedpdf/embed-pdf-viewer
- **Composants :** `@embedpdf/snippet`, `@embedpdf/core`, `@embedpdf/engines`, `@embedpdf/pdfium` (WASM)

```text
MIT License

Copyright (c) 2024-2026 EmbedPDF Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### leafthrough (v0.1.8)
- **Auteur :** Copyright (c) 2026 Dmytro Barylo
- **Licence :** MIT License
- **URL :** https://github.com/dmtrbrl/leafthrough
- **Composants distribués localement :** `assets/vendor/leafthrough/` (`element.js`, `index.js`, `chunk-MJSK3A5O.js`, `LICENSE`, moteur de feuilletage 3D WebGL pour la bande dessinée)

```text
MIT License

Copyright (c) 2026 Dmytro Barylo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Three.js (r170 / v0.170.0)
- **Auteur :** Copyright © 2010–2024 three.js authors
- **Licence :** MIT License
- **URL :** https://threejs.org/ · https://github.com/mrdoob/three.js
- **Composant distribué localement :** `assets/vendor/three/build/three.module.js`; licence incluse dans `assets/vendor/three/LICENSE`
- Utilisé par leafthrough pour le rendu WebGL; servi localement afin que le lecteur ne dépende pas du CDN jsDelivr.

```text
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### @panzoom/panzoom (v4.6.2)
- **Auteur :** Copyright 2016-2019 Timmy Willison
- **Licence :** MIT License
- **URL :** https://github.com/timmywil/panzoom
- **Composants distribués localement :** `assets/vendor/panzoom/panzoom.min.js`, `assets/vendor/panzoom/LICENSE`

```text
Copyright 2016-2019 Timmy Willison

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

---

### pdf-lib (v1.17.1)
- **Auteur :** Andrew Dillon (https://github.com/Hopding/pdf-lib)
- **Licence :** MIT License
- **URL :** https://github.com/Hopding/pdf-lib
- **Composants :** `assets/vendor/pdf-lib/pdf-lib.min.js`

---

### Leaflet (v1.9.4)
- **Auteur :** Volodymyr Agafonkin et contributeurs Leaflet
- **Licence :** BSD-2-Clause License
- **URL :** https://leafletjs.com/ · https://github.com/Leaflet/Leaflet
- **Usage :** Rendu cartographique côté client des fichiers `.kml` / `.geojson` sur fonds OpenStreetMap (chargé dynamiquement depuis `unpkg.com` avec vérification SRI).

---

### Nostr Tools (v2.25.2)
- **Auteur :** fiatjaf et contributeurs
- **Licence :** Unlicense (Domaine Public)
- **URL :** https://github.com/nbd-wtf/nostr-tools

```text
This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.
```

---

### Bibliothèques Cryptographiques (@noble/curves, @noble/hashes, @noble/ciphers, @scure/base, @scure/bip32, @scure/bip39)
- **Auteur :** Copyright (c) 2022-2023 Paul Miller (https://paulmillr.com)
- **Licence :** MIT License

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### GrapesJS (v0.23.6) & GrapesJS Preset Webpage (v1.0.3)
- **Auteurs :** Copyright (c) 2016-2026 Artur Arseniev et contributeurs
- **Licence :** BSD 3-Clause License
- **URL :** https://github.com/GrapesJS/grapesjs
- **Description :** Cadre de travail pour l'éditeur visuel de pages web intégré (`editeur.html` et console d'administration `console-admin.html`), permettant la composition, modification directe et prévisualisation modulaire des pages HTML du site.

```text
BSD 3-Clause License

Copyright (c) 2016-2026, Artur Arseniev
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

---

### Pagefind (v1.5.2)
- **Auteurs :** Copyright (c) 2022-2026 Liam Bigelow, CloudCannon et contributeurs
- **Licence :** MIT License
- **URL :** https://github.com/Pagefind/pagefind / https://pagefind.app
- **Description :** Moteur de recherche statique côté client ultra-performant. Indexe l'intégralité du site et fournit la recherche textuelle instantanée WebAssembly avec surbrillance des termes trouvés, connectée directement au bouton `⌘K Recherche` du site (chargement asynchrone dynamique via `import('/pagefind/pagefind.js')` sans impacter la vitesse de chargement initial).

```text
MIT License

Copyright (c) 2022 CloudCannon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Curtains.js (v8.1.6)
- **Auteur :** Copyright (c) 2019-2026 Martin Laxenaire
- **Licence :** MIT License
- **URL :** https://github.com/martinlaxenaire/curtainsjs
- **Description :** Moteur d'animation et de rendu WebGL interactif haute performance utilisé pour le déplacement 3D par carte de profondeur (depth map displacement) de l'image de la Grande Tourbière au lever du soleil sur la page d'accueil (`index.html`), réagissant dynamiquement au curseur de souris sur ordinateur et à l'orientation / gyroscope sur mobile.

```text
MIT License

Copyright (c) 2019-2026 Martin Laxenaire

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Swup (v4.8.1)
- **Auteur :** Copyright (c) 2017-2026 Georgy Marchuk et contributeurs Swup
- **Licence :** MIT License
- **URL :** https://github.com/swup/swup
- **Description :** Bibliothèque de transition de page et de navigation fluide sans rechargement lourd pour sites statiques. Utilisée avec `cache: false` afin de garantir la récupération systématique des versions les plus récentes en direct du serveur, et configurée avec exclusion stricte de toutes les pages critiques et interactives complexes (WebGL, PDF.js, Leaflet, Nostr, consoles d'administration).

```text
MIT License

Copyright (c) 2017 Georgy Marchuk

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### DOMPurify (v3.2.4)
- **Auteurs :** Copyright (c) 2026 Cure53 et contributeurs DOMPurify
- **Licence :** Apache License 2.0 / Mozilla Public License 2.0
- **URL :** https://github.com/cure53/DOMPurify
- **Description :** Bibliothèque d'assainissement HTML ultra-rapide et tolérante aux pannes pour le DOM. Utilisée pour assainir et neutraliser strictement tout contenu HTML ou Markdown externe (réponses du module IA, flux RSS, messages décentralisés) avant insertion dans le DOM, garantissant une protection absolue contre les attaques XSS.

```text
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   Copyright (c) 2026 Cure53 and other contributors

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
```

---

### Trystero (v0.27.0)
- **Auteur :** Copyright (c) 2021-2026 Dan Motzenbecker
- **Licence :** MIT License
- **URL :** https://github.com/dmotz/trystero
- **Description :** Bibliothèque de mise en réseau P2P WebRTC sans serveur de signalisation central, utilisant les relais Nostr, BitTorrent et MQTT publics pour la mise en relation chiffrée de bout en bout de pairs sans aucun serveur backend. Utilisée pour le mode de révision collaborative en direct du dossier documentaire SEM-26-003.

```text
MIT License

Copyright (c) 2021 Dan Motzenbecker

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
```

---

### Perfect-Cursors (v1.0.5)
- **Auteur :** Copyright (c) 2021-2026 Steve Ruiz (@steveruizok)
- **Licence :** MIT License
- **URL :** https://github.com/steveruizok/perfect-cursors
- **Description :** Moteur d'interpolation et de lissage par splines vectorielles pour curseurs collaboratifs multijoueurs. Calcule les trajectoires à 60/120 ips pour animer avec fluidité les mouvements de souris distants sur les documents officiels partagés.

```text
MIT License

Copyright (c) 2021 Steve Ruiz (@steveruizok)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Yjs (v13.6.23)
- **Auteur :** Copyright (c) 2023-2026 Kevin Jahns
- **Licence :** MIT License
- **URL :** https://github.com/yjs/yjs
- **Description :** Cadre de données CRDT (Conflict-free Replicated Data Types) haute performance pour la synchronisation concurrente et sans conflit d'annotations, surlignages et métadonnées textuelles entre navigateurs pairs.

```text
The MIT License (MIT)

Copyright (c) 2023
  - Kevin Jahns <kevin.jahns@protonmail.com>.
  - Chair of Computer Science 5 (Databases & Information Systems), RWTH Aachen University, Germany

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

---

### Add to Calendar Button (v2)
- **Auteurs :** Copyright (c) 2021-2026 Jens Kuerschner (jekuer) et contributeurs
- **Licence :** Elastic License 2.0 (ELv2) — *logiciel à code source disponible (source-available, non open source OSI)*
- **URL :** https://github.com/jekuer/add-to-calendar-button / https://add-to-calendar-button.com
- **Texte officiel de la licence :** https://github.com/jekuer/add-to-calendar-button/blob/main/LICENSE
- **Description :** Composant Web universel et accessible permettant d'ajouter facilement les événements et rappels officiels (notamment l'échéance CCE du 16 octobre 2026) dans Apple Calendar, Google Calendar, Office 365, Outlook.com, Microsoft Teams, Yahoo et iCal (.ics) sans pistage ni collecte de données personnelles.

> **Note de conformité :** Depuis sa version 2, `add-to-calendar-button` est distribué sous **Elastic License 2.0 (ELv2)** et non sous licence MIT. L'utilisation sur ce site documentaire respecte les conditions d'ELv2 (aucune revente en tant que service géré et aucune suppression des avis de licence).

---

### x-frame-bypass
- **Auteurs :** Copyright (c) Jerzy Głowacki (niutech)
- **Licence :** MIT License
- **URL :** https://github.com/niutech/x-frame-bypass
- **Description :** Web Component étendant les éléments iframe (`HTMLIFrameElement`) permettant l'intégration et la consultation transparente de ressources documentaires, cartographiques et de plateformes citoyennes sans blocage d'en-têtes de cadrage (X-Frame-Options / CSP frame-ancestors) via des proxys CORS sécurisés.

```text
MIT License

Copyright (c) Jerzy Głowacki

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Gutenberg (Web Typography & Print Framework)
- **Auteur :** Copyright (c) 2016 Bård Farstad (bafs)
- **Licence :** MIT License
- **URL :** https://github.com/bafs/gutenberg
- **Description :** Cadre de travail pour la typographie web moderne et les feuilles de style d'impression. Fournit les fondations typographiques, le rythme vertical, les échelles modulaires proportionnelles et la mise en page d'impression de haute précision pour l'ensemble des pages du site, notamment les politiques et chartes éthiques, les communiqués de presse, les déclarations publiques et les pages d'analyses documentaires.

```text
The MIT License (MIT)

Copyright (c) 2016 Bård Farstad

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Satori (HTML/CSS to SVG Vector Engine)
- **Auteurs :** Copyright (c) Vercel, Inc.
- **Licence :** Mozilla Public License 2.0 (MPL-2.0)
- **URL :** https://github.com/vercel/satori
- **Description :** Architecture et principes de rendu vectoriel convertissant le modèle HTML/CSS flexbox en graphiques vectoriels SVG purs et exports Retina 2K pour le studio de création de visuels et de déclarations citoyennes (`studio.html`).

```text
Mozilla Public License Version 2.0
==================================

1. Definitions
--------------
...
Full license text available at: https://www.mozilla.org/en-US/MPL/2.0/
and https://github.com/vercel/satori/blob/main/LICENSE
```

---

### react-anticapture (Anti-Capture & Content Protection Engine)
- **Auteur :** Copyright (c) 2023 Dima Vyshniakov
- **Licence :** MIT License
- **URL :** https://github.com/dimsp4/react-anticapture
- **Description :** Architecture et principes de protection active contre la capture d'écran, l'interception de raccourcis clavier (PrintScreen, Cmd+Shift+3/4/5, Win+Shift+S), la détection de perte de visibilité et la dissuasion de copie/glisser non autorisée sur les zones sensibles du site (`messagerie.html`, signature officielle, synthèses du chat IA et logos médias/partenaires).

```text
MIT License

Copyright (c) 2023 Dima Vyshniakov

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### secure-web (Web Content & Screenshot Protection Utility)
- **Auteur :** Copyright (c) 2024 bmiit145
- **Licence :** MIT License
- **URL :** https://github.com/bmiit145/secure-web
- **Description :** Dispositifs et patrons de sécurité pour la prévention de capture d'écran, blocage d'inspection de code (DevTools, raccourcis clavier F12/Ctrl+Shift+I/Cmd+Opt+I), désactivation du clic droit contextuel et masquage visuel par overlay de sécurité sur les éléments sensibles (module IA, messagerie chiffrée, signatures et logos partenaires).

```text
MIT License

Copyright (c) 2024 bmiit145

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Fusion (Lightweight RSS Reader & Feed Aggregator)
- **Auteur :** Copyright (c) 2024 0x2E
- **Licence :** MIT License
- **URL :** https://github.com/0x2E/fusion
- **Description :** Principes d'architecture logicielle, ergonomie minimaliste et modèle de données pour l'agrégateur et lecteur de flux environnementaux et citoyens (`flux.html`). Permet la synchronisation multicanale sans dépendances lourdes, l'interopérabilité OPML et la consultation hors-ligne ultra-rapide.

```text
MIT License

Copyright (c) 2024 0x2E

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Deep Chat (v2.5.1 — Multi-Provider AI Chat Web Component)
- **Auteurs :** Copyright (c) 2024-2026 Ovidijus Parsiunas et contributeurs
- **Licence :** Apache License 2.0
- **URL :** https://github.com/OvidijusParsiunas/deep-chat
- **Site web :** https://deepchat.dev/
- **Description :** Composant Web d'interface de clavardage IA multi-fournisseurs (Web Component). Permet l'intégration du mode hybride : assistant documentaire officiel par défaut (relayé via le backend du site) et mode BYO-AI direct côté client (Google Gemini, OpenAI, Anthropic Claude, Mistral AI, OpenRouter, Hugging Face, Ollama local, LM Studio local et WebLLM in-browser via WebGPU), garantissant le respect strict de la vie privée sans transfert de clés vers notre serveur.

```text
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
```

---

### PapaParse (v5.5.3 — Fast in-browser CSV parser)
- **Auteurs :** Copyright (c) 2015 Matthew Holt et contributeurs
- **Licence :** MIT License
- **URL :** https://github.com/mholt/PapaParse
- **Description :** Moteur d'analyse et de traitement CSV haute performance côté client utilisé dans l'explorateur documentaire pour journalistes (`dossier-journalistes.html`) pour la lecture directe, le filtrage dynamique et la visualisation tabulaire interactive des données scientifiques et environnementales brutes (observations d'espèces menacées iNaturalist et séries satellitaires Sentinel-2 NDVI).

```text
MIT License

Copyright (c) 2015 Matthew Holt

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### Slideout.js (mango/slideout) & mmenu.js
- **Auteurs :** Mango (Slideout.js) / Frits van Campen & Fred Heusschen (mmenu.js)
- **Licence :** MIT License
- **URL :** https://github.com/mango/slideout & https://mmenujs.com/
- **Description :** Concepts ergonomiques de navigation mobile par tiroir latéral tactile (*drawer off-canvas navigation*), animations accélérées matériellement et isolation de composants ayant inspiré l'architecture du Web Component de navigation unifié `<site-nav>` (`navbar.js`).

```text
MIT License

Copyright (c) Mango, Frits van Campen & Fred Heusschen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### google-scholar-for-github-pages
- **Auteur :** Copyright (c) Christopher McComb (cmccomb)
- **Licence :** MIT License
- **URL :** https://github.com/cmccomb/google-scholar-for-github-pages
- **Description :** Spécifications et gabarits de métadonnées académiques Highwire Press (`citation_*`) et Dublin Core pour l'indexation complète et rigoureuse des soumissions juridiques, pièces documentaires et rapports d'analyse scientifique dans Google Scholar.

```text
MIT License

Copyright (c) Christopher McComb

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### svgasm
- **Auteur :** Copyright 2019-2020 Tom Kwok
- **Licence :** Apache License 2.0
- **URL :** https://github.com/tomkwok/svgasm
- **Description :** Architecture et technique d'animation vectorielle SVG autonome sans dépendance ni exécution JavaScript pour le compte à rebours officiel (`countdown-live.svg`). Permet le défilement et l'animation cadencée des secondes et de l'indicateur d'état en direct via des images-clés CSS (`@keyframes`), assurant un affichage animé même lorsque le SVG est inséré dans une balise image (`<img>`) ou un document statique (Markdown).

```text
Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

---

### Viewer.js (v1.15.2)
- **Auteur :** Copyright 2015-present Chen Fengyuan (fengyuanchen)
- **Licence :** MIT License
- **URL :** https://github.com/fengyuanchen/viewerjs
- **Description :** Bibliothèque JavaScript et CSS de visualisation d'images interactive haute performance (zoom optique, déplacement tactile et souris pan & drag, rotation, basculement horizontal/vertical, plein écran, galerie d'images et navigation) intégrée pour l'ensemble des photographies de terrain, documents graphiques, archives et médias du site (formats JPEG, PNG, WebP, AVIF, TIFF, Web Archive, etc.), avec exclusion des logos, pictogrammes vectoriels et bannières structurelles.

```text
The MIT License (MIT)

Copyright 2015-present Chen Fengyuan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

---

### svg-pan-zoom (v3.6.2)
- **Auteurs :** Copyright © 2009-2010 Andrea Leofreddi (<a.leofreddi@vleo.net>), Alex Bumbu (<http://bumbu.me>), et les contributeurs de svg-pan-zoom.
- **Licence :** BSD-2-Clause
- **URL :** https://github.com/bumbu/svg-pan-zoom
- **Rôle :** Moteur d'interaction vectorielle, de zoom et de panoramique fluide (pan, zoom tactile/molette, centrage et plein écran) pour la frise chronologique officielle du dossier CCE SEM-26-003 (`chronologie-cce-sem26003.svg`).

```text
Copyright 2009-2010 Andrea Leofreddi <a.leofreddi@vleo.net>
All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice, this
  list of conditions and the following disclaimer in the documentation and/or
  other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

---

### 404Runner
- **Auteurs :** Copyright (c) 2020 Jan Kleinert
- **Licence :** MIT License
- **URL :** https://github.com/jankln/404Runner
- **Description :** Architecture et patrons de conception pour l'expérience de repli hors-ligne PWA et les interfaces résilientes sans dépendances externes.

```text
MIT License

Copyright (c) 2020 Jan Kleinert

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### linkedom (v0.18.15 — développement uniquement)
- **Auteur :** Andrea Giammarchi, @WebReflection
- **Licence :** ISC
- **Usage :** dépendance de développement pour exécuter le véritable moteur `assets/js/site-icons.js` dans un DOM de test et auditer/migrer les SVG dans les sources. Aucun code linkedom n’est servi aux visiteurs.

```text
ISC License

Copyright (c) 2021, Andrea Giammarchi, @WebReflection

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE
OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```

### acorn (v8.19.0 — développement uniquement)
- **Licence :** MIT
- **Usage :** analyse syntaxique des scripts et gestion des libellés dynamiques sans exécuter le code. Aucun code de cette dépendance n’est servi aux visiteurs.

```text
MIT License

Copyright (C) 2012-2022 by various contributors (see AUTHORS)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### htmlparser2 (v10.1.0 — développement uniquement)
- **Licence :** MIT
- **Usage :** analyse HTML à offsets pour modifier les seuls pictogrammes, sans re-sérialiser les pages. Aucun code de cette dépendance n’est servi aux visiteurs.

```text
Copyright 2010, 2011, Chris Winberry <chris@winberry.net>. All rights reserved.
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to
deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
IN THE SOFTWARE.
```

### Bibliothèques SVG fournies pour l’harmonisation des icônes
Les 300 géométries UI et les 15 pictogrammes de formats de `assets/js/site-icons.js`
proviennent des fichiers fournis par le propriétaire du site :
`biblioth_que_compl_te_300_ic_nes_ui.html` et
`ic_nes_formats_extensions_probatoires_24_24.html`.
Les avis applicables aux icônes tierces Lucide / Feather déjà intégrées restent
applicables ; cette centralisation ne revendique pas leur propriété et ne change
pas leur licence. Les pages de démonstration et leurs dépendances CDN ne sont pas importées.

---

### js-cloudimage-before-after (v1.0.3)
- **Auteur :** Scaleflex (https://scaleflex.github.io/cloudimage-before-after/)
- **Licence :** MIT License (`assets/vendor/cloudimage-before-after/LICENSE`)
- **URL :** https://github.com/scaleflex/js-cloudimage-before-after

---

## 3. Ressources et services tiers

- **Umami Analytics :** Licence MIT (mesure d'audience sans traceurs publicitaires ni collecte de données personnelles nominatives).
- **html-to-image (v1.11.13) :** Copyright (c) 2017-2025 W.Y. — Licence MIT (`assets/vendor/html-to-image/`), utilisée pour l'export PNG des gabarits Story sur `story-locke-head.html`.
- **Google Traduction :** Outil de traduction automatique fourni par Google à titre d'accessibilité internationale multilingue. Seul le texte original français fait foi juridique.
- **Cal.com :** Plateforme de prise de rendez-vous avec la presse (conditions d'utilisation : [cal.com/terms](https://cal.com/terms)).
- **Meta Platforms (Plugin Page Facebook) :** Flux d'actualités et publications en direct de la page officielle (politique : [facebook.com/privacy/policy](https://www.facebook.com/privacy/policy/)).
- **Google LLC (YouTube No-Cookie) :** Diffusion vidéo et archives citoyennes via le domaine à confidentialité renforcée `youtube-nocookie.com` (politique : [policies.google.com/privacy](https://policies.google.com/privacy)).
- **ImageKit (ik.imagekit.io) :** Réseau de diffusion de contenu média (CDN) et moteur d'optimisation en temps réel pour photographies de terrain et médias ([imagekit.io](https://imagekit.io)).
- **Streamline Icons (StreamlineHQ) & Iconify :** Jeux d'icônes vectorielles et symboles d'interface SVG sous licence libre / MIT / CC BY 4.0 ([streamlinehq.com](https://www.streamlinehq.com/?ref=iconify&utm_source=iconify&utm_medium=partner&utm_campaign=expand-your-collection&tab=all&via=iconify) & [iconify.design](https://iconify.design/)).
- **Lucide Icons & Feather Icons :** Jeux d'icônes vectorielles SVG intégrés sous licence ISC / MIT (Copyright (c) 2022-2026 Lucide Contributors, Copyright (c) 2013-2026 Cole Bemis).
- **Commission de Coopération Environnementale (CCE / cec.org) :** Consultation en direct des données et pièces officielles du registre public SEM-26-003 ([cec.org](https://www.cec.org)).
- **Short.io (Short.cm Inc. / wg.s.gy) :** Service de redirection et domaine court officiel de William Guindon (`https://wg.s.gy/`) utilisé pour simplifier et sécuriser la diffusion et le partage des pièces documentaires officielles ([short.io](https://short.io)).
- **uMap / OpenStreetMap Suisse (umap.osm.ch) :** Service libre de cartographie vectorielle et interactive basé sur les données ouvertes OpenStreetMap.
- **OpenStreetMap :** © Les contributeurs d'OpenStreetMap (données sous licence Open Database License - ODbL).
- **Open Web Calendar (quelltext.eu) :** Service externe optionnel sous licence **GNU GPL-2.0-only** ([github.com/niccokunzmann/open-web-calendar](https://github.com/niccokunzmann/open-web-calendar)), cité uniquement comme lien de consultation externe pour le flux `.ics` public ; aucun code GPL n'est copié ou hébergé dans ce dépôt (le calendrier affiché sur `williamguindon.me` utilise un rendu JavaScript natif local à partir de `data/calendar.json`).
- **ReplayWeb.page (Webrecorder) :** Lecteur d'archives web WACZ sous licence **GNU AGPL-3.0** ([github.com/webrecorder/replayweb.page](https://github.com/webrecorder/replayweb.page)), utilisé via intégration externe (`<iframe>` vers `https://replayweb.page/`) pour lire le fichier `.wacz` auto-hébergé (`assets/docs/lobby-canada-17.wacz`) sur `/archive.html` et `/dossier-journalistes.html`. Aucun code AGPL-3.0 n'est copié ou hébergé dans ce dépôt. Merci à l'équipe de Webrecorder pour cet outil de préservation numérique.

---

## 4. Marques et médias cités
Les logotypes de presse (*La Presse*, *Le Devoir*, *CBC/Radio-Canada*, *TVBL*, *Curium*, *The Rover*, *Les As de l'info*) sont utilisés à des fins d'information et de citation documentaire. Ils restent la propriété intégrale de leurs détenteurs respectifs.
