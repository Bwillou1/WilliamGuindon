# Audit de conformité — Les 13 chartes vs. le site réel

**Date de l'audit :** 28 décembre 2026
**Objet :** vérifier, pour chaque charte fondamentale, si le site fait **toujours** ce qu'elle dit, si quelque chose a **changé**, ce qui a été **ajouté** depuis, et ce qui n'est **plus vrai**.

> **Statut du document :** instantané pris **avant** les corrections. Les chartes 01, 02, 03, 05, 07, 08, 09, 10, 11, 12, 13 ainsi que la nétiquette, la confidentialité et le hub ont été corrigés le 28 décembre 2026.

**Auteur de l'audit :** agent Arena (lecture intégrale du dépôt, aucune modification de page à ce stade).

---

## 1. Ce qui a été lu et comparé

| Élément | Volume |
|---|---|
| Pages HTML du dépôt (FR + EN + ES + sous-dossiers) | **260** |
| URL déclarées au sitemap | **202** |
| Liens internes vérifiés | **28 717** |
| Chartes fondamentales (FR) | **13** |
| Traductions EN/ES de ces chartes | **20** (3 chartes sans EN ni ES) |
| Documents légaux associés (licence, conditions, confidentialité, nétiquette, tiers, traduction, veille, réciprocité) | **8** |
| Pages d'enquête, presse, données, API, IA, archives | toutes |
| Fichiers techniques | `_headers` (CSP), `wrangler.toml`, `workers/*.js`, `data/*.json`, `docs-sha256.txt`, `dossier-blossom-manifest.json`, `dossier-search-index.json`, `api/corpus.json`, `mirrors.json`, `sitemap.xml`, `llms.txt`, `pages-index.csv`, `scripts/*` |

Ce que je n'ai **pas** pu vérifier : le contenu réel des services externes (Internet Archive, IPFS, Codeberg, Hugging Face), l'état des boîtes courriel, et l'existence physique du ZIP « 222 pièces » (absent du dépôt).

---

## 2. Verdict en une page

| # | Charte | Version affichée | Verdict | En un mot |
|---|---|---|---|---|
| 01 | Déontologie de l'information | v1.0 — Sept. 2026 | 🟠 **Décalée** | Le texte cite des faits de novembre et décembre, la version dit septembre. |
| 02 | Indépendance & intégrité | v1.2 — 30 sept. 2026 | 🟠 **Décalée** | Idem. Le fond (aucun don, aucune affiliation) tient toujours. |
| 03 | Éthique de l'IA | v1.0 — Sept. 2026 | 🔴 **Contredite** | Le site accepte aujourd'hui les clés API du visiteur et 6 fournisseurs ; la charte dit le contraire. L'assistant « Liam » est en pause. |
| 04 | Anti-SLAPP | v1.0 — Sept. 2026 | 🟢 **Tenue** | Rien à corriger sur le fond. |
| 05 | Embargo & presse | *aucune version, aucune date* | 🟠 **Incomplète** | Sections 4 et 5 manquantes, numérotation cassée. |
| 06 | Cadre des experts | v1.0 — Sept. 2026 | 🟢 **Tenue** | Les « 16 scientifiques et juristes » sont cohérents partout. |
| 07 | Traçabilité des preuves | v1.0 — Sept. 2026 | 🟠 **Partielle** | Les outils existent (SHA-256, `.ots`), mais le registre ne couvre que 4 pièces testables et 7 reçus. |
| 08 | OpSec lanceurs d'alerte | v1.0 — Sept. 2026 | 🟠 **Partielle** | Pas d'adresse `.onion` réelle ; `archive@` renvoie une copie vers Gmail ; le site publie un téléphone. |
| 09 | Statut de citoyen mineur | *aucune version* | 🟠 **À surveiller** | Exact aujourd'hui (15 ans), faux le 3 août 2027. Aucune version EN/ES. |
| 10 | Vie privée & parents | *aucune version* | 🔴 **Contredite** | Un numéro de téléphone personnel est publié sur 6+ pages et dans la vCard. |
| 11 | Exactitude & relations médias | *n'existe pas* | 🔴 **Fantôme** | Le hub pointe vers la section 6 de la page Embargo, pas vers une charte. |
| 12 | Protection de l'archive | v1.0 — 26 sept. 2026 | 🔴 **Contredite** | « 222 pièces », « 12 chartes », renvoi vers une « Charte 11 » qui n'existe pas, fixité démentie par des ajouts de décembre. |
| 13 | Correspondance & diffusion | *aucune version* | 🟢 **Tenue** | Le scellement SHA-256/512 + FreeTSA + OpenTimestamps est réellement codé. Un angle mort : la copie Gmail. |

**Bilan : 4 tenues · 6 décalées ou partielles · 3 contredites.**
Et **10 objets nouveaux** que le site exploite aujourd'hui sans qu'aucune charte ne les encadre (§ 5).

---

## 3. Charte par charte

### 01 — Déontologie de l'information
**La charte promet :** faits vérifiés avant diffusion, distinction faits/opinions, rectification publique, protection des mineurs, supervision humaine de l'IA, droit de réponse.

**Ce que le site fait :**
- Le texte **cite déjà** la décision CCE 89/PP du 25 novembre 2026 et le report au 19 février 2027 — donc réécrit **après** sa propre date de version (septembre).
- Aucune page de **registre des rectifications** : la promesse « note d'erratum publique » n'a pas d'instrument. Le mot « rectification » n'existe que dans les textes, jamais dans un journal daté.
- « Citoyen mineur de 15 ans » : exact jusqu'au **3 août 2027** (né le 3 août 2011, confirmé sur le site).

**Verdict :** 🟠 contenu à jour, **versionnage faux**. Il faut une v1.3 datée avec la nature du changement.

**À trancher :** où vit le registre des rectifications ? (page dédiée, section du hub, ou journal dans `data/` ?)

---

### 02 — Indépendance politique & intégrité financière
**La charte promet :** aucune affiliation partisane, aucune coalition, autofinancement, **aucun don**, honoraires de conférence sans droit de regard, aucun conflit d'intérêts familial.

**Ce que le site fait :**
- ✅ Aucun lien de don, aucune cagnotte, aucune boutique : conforme. La page Agir dit explicitement « refuse tout don d'argent ».
- ✅ Aucune mention de Climat Québec ou de la coalition ailleurs que dans la clarification.
- 🟠 La charte cite **72-RSP (16 oct.), 89/PP (25 nov.) et le report du 19 février 2027** tout en restant « v1.2 — 30 septembre 2026 ».
- ⚠️ Point non traité : la page `acces-refuse.html` **refuse les visiteurs venant de sites tiers** (script `security-guard.js`). C'est une restriction réelle qui n'apparaît dans aucune charte, et qui frotte avec « partage loyal encouragé » (A.4).

**Verdict :** 🟠 fond tenu, versionnage faux, une pratique non documentée.

---

### 03 — Éthique et encadrement de l'IA
**La charte promet (§8) :** « Le clavardage ne demande pas de clé API personnelle ni de connexion à une instance locale. Le calcul IA est effectué directement par OVHcloud AI Endpoints. »

**Ce que le site fait réellement :**
- `assets/js/chat-ai.js` stocke des clés **par fournisseur** : `byo_gemini_key`, `byo_openai_key`, `byo_claude_key`, `byo_mistral_key`, `byo_openrouter_key`, `byo_huggingface_key`.
- La CSP (`_headers`) autorise `api.openai.com`, `api.anthropic.com`, `api.mistral.ai`, `generativelanguage.googleapis.com`, `openrouter.ai`, `huggingface.co` **et** `localhost:11434` / `127.0.0.1:1234` (Ollama, LM Studio).
- Donc : **clé API personnelle = oui**, **instance locale = oui**. La phrase de la charte est fausse depuis la mise en place du mode « apportez votre IA ».
- L'assistant est désormais **« Liam »**, et il est **en pause** : « OVHcloud AI Endpoints a réduit son niveau anonyme à 1 requête par année » (`ai.html`). La charte le décrit comme disponible.
- La charte parle du « modèle Bonsai 27B (Qwen) » : cette information n'apparaît nulle part sur le site public.
- Le **serveur MCP public** (`/mcp`, `.well-known/mcp.json`) et le **dataset Hugging Face** (`Williesssss/sem-26-003`) ne sont couverts par aucun article.

**Verdict :** 🔴 contradiction factuelle + objets non encadrés. C'est la charte la plus urgente.

**À trancher :** officialise-t-on le BYOK (et alors on réécrit §8 + la section 5 de la confidentialité), ou on le retire ?

---

### 04 — Anti-SLAPP
**La charte promet :** bonne foi, ton mesuré, pas de harcèlement, recours aux art. 51 et s. C.p.c., parents dans toute démarche juridique, droit de réponse.

**Ce que le site fait :** cohérent partout (communiqués, presse, archive). Aucune page ne promet l'inverse. Le rôle des parents est mentionné de la même façon dans les chartes 9, 10 et 12.

**Verdict :** 🟢 tenue.

---

### 05 — Embargo & relations médias
**La charte promet :** transmission anticipée identifiée avec heure de levée, respect confraternel, entrevues avec accord parental.

**Ce que le site fait :** la page **saute de la section 3 à la section 6**. Les sections 4 et 5 ont disparu (ou n'ont jamais été écrites). Aucune version, aucune date, aucun numéro de charte.

**Verdict :** 🟠 document incomplet. Et c'est ce même fichier qui sert de « Charte 11 » (voir ci-dessous).

---

### 06 — Cadre consultatif des experts
**La charte promet :** données rapportées fidèlement, avis d'expert distingué des faits, pas d'avis rémunéré conditionnel, relecture avant publication, aucune cession du contrôle éditorial.

**Ce que le site fait :** la page Portrait et le mémoire parlent bien de **16 chercheurs, scientifiques, biologistes et juristes** bénévoles (novembre 2026). Le hub reprend « 16 ». Cohérent.

**Verdict :** 🟢 tenue. Seule remarque : aucun mécanisme public ne permet de vérifier qu'une relecture a eu lieu.

---

### 07 — Traçabilité des preuves
**La charte promet :** originaux conservés, SHA-256, ancrage OpenTimestamps dans Bitcoin, reçus `.ots`, registre interne daté, stockage contrôlé.

**Ce que le site fait :**
- ✅ Le vérificateur SHA-256 existe et les 8 empreintes qu'il affiche sont bien dans `data/docs-sha256.txt`.
- ✅ Des reçus `.ots` existent réellement (`data/locke-head-history.json.ots`, `assets/docs/petition-546/*.zip.ots`, etc.).
- 🟠 Mais : **7 reçus `.ots`** pour **169 empreintes** déclarées, et le vérificateur ne propose que **4 pièces**. L'écart entre « l'ensemble des éléments probatoires » et ce qui est réellement scellé n'est pas expliqué.
- 🔴 Le compteur de pièces (« 222 ») est faux (voir charte 12).

**Verdict :** 🟠 l'outil est réel, la couverture annoncée ne l'est pas.

---

### 08 — Sécurité opérationnelle (OpSec)
**La charte promet :** mode OpSec strict, Session, PGP, SwissTransfer, `archive@williamguindon.me` scellé (SHA-256/512 + RFC 3161 + OpenTimestamps), **Tor v3** et **IPFS/IPNS** synchronisés à chaque commit, protection de l'identité du mineur.

**Ce que le site fait :**
- ✅ Mode OpSec réellement implémenté (`?opsec=1`, clé `wg_opsec_mode`).
- ✅ `archive-probatoire.js` code bien : SHA-256 **et** SHA-512, FreeTSA RFC 3161, ancrage OTS.
- 🟠 **Tor :** aucune adresse `.onion` dans le dépôt. `data/mirrors.json` déclare `tor_onion.url = https://williamguindon.me` (Cloudflare Onion Routing). Ce n'est pas faux, mais ce n'est pas un miroir `.onion` — la page laisse croire à un réseau Tor v3 dédié.
- 🟠 **IPFS :** CID présent, mais rien ne prouve une resynchronisation à chaque commit (le `lastUpdated` de `mirrors.json` est le **26 septembre**).
- 🔴 **Gmail :** `wrangler.toml` configure `send_email` vers `guindonwilliam2@gmail.com` : chaque courriel scellé repart chez Google. Aucune charte ne le dit.
- 🔴 **Téléphone :** « Ne jamais inclure de données personnelles de William » — alors que le site publie son numéro (voir charte 10).

**Verdict :** 🟠 promesses techniques tenues à 80 %, mais trois écarts de confidentialité réels.

---

### 09 — Statut de citoyen mineur
**La charte promet :** mineur de 15 ans (né en août 2011), correspondances reçues directement, attestation CCE du 25 septembre 2026, appui Liebel & Meade du 14 octobre 2026, entrevues avec accord parental.

**Ce que le site fait :** tout est cohérent, dates comprises. **215 pages** affichent « 15 ans ».

**Verdict :** 🟠 exact **aujourd'hui**, faux le **3 août 2027**. Et cette charte n'existe ni en anglais ni en espagnol.

**À trancher :** on remplace l'âge par « mineur (né en 2011) » avec âge calculé, ou on accepte de rééditer chaque année ?

---

### 10 — Vie privée & protection familiale
**La charte promet :** sphère familiale protégée, correspondances reçues par William, discrétion sur les parents.

**Ce que le site fait :**
- 🔴 Le numéro **+1 514-565-1108** est publié sur `contact.html`, `presse.html`, `conference.html`, `liens.html`, `index.html` (FR/EN/ES) et dans `vcard.vcf` + `william-guindon.vcf`.
- 🔴 La vCard contient aussi une adresse de domicile (ville : Blainville), pour un mineur.
- 🟠 La charte 12 dit pourtant : « Tout contact légal doit impérativement transiter par le **canal officiel électronique unique** » et vise explicitement les démarches **téléphoniques**.
- 🟠 La page n'est liée que depuis **9 pages** sur 103 (quasi orpheline) et n'existe pas en EN/ES.

**Verdict :** 🔴 contradiction directe entre la politique de protection et la fiche contact publique.

---

### 11 — « Lignes directrices d'exactitude & relations médias »
**La charte promet (selon le hub) :** intégrité factuelle, transparence sur la sélection documentaire, préférences de collaboration avec les médias — « Charte Fondamentale 11 · 1er octobre 2026 ».

**Ce que le site fait :** `politiques.html` renvoie vers `embargo.html#politique-exactitude-medias`, qui est **la section 6** de la page Embargo (« Sélection de la revue de presse »). Il n'y a **ni préambule, ni articles, ni version, ni date**, et les articles 4 et 5 n'existent pas.

**Verdict :** 🔴 la charte 11 **n'existe pas**. Le registre annonce un document qui n'a jamais été écrit.

---

### 12 — Protection de l'archive documentaire
**La charte promet :** fixité de l'archive, couverture rétroactive, DMCA, procédure de biffure (5/15 jours), protection du mineur, **222 pièces**, ZIP scellé SHA-256 `3209f9…`, audit du 26 septembre, « le registre passe de 11 à 12 chartes ».

**Ce que le site fait :**
- 🔴 **« 222 pièces »** est codé en dur sur **83 pages**, dont l'explorateur. Les chiffres réels du dépôt :

| Compteur | Valeur réelle |
|---|---|
| Fichiers dans le dossier journalistes | **137** |
| Fichiers dans `assets/docs` | **184** (dont 82 PDF) |
| Entrées du manifeste Blossom | **176** |
| Empreintes dans `docs-sha256.txt` | **169** |
| Documents dans `api/corpus.json` | **143** |
| Documents dans l'index de recherche | **85** |

Aucun ne dit 222. Et l'index de recherche date du **25 novembre** : les pièces de décembre n'y sont pas.
- 🔴 **« 11 → 12 chartes »** est faux : il y en a **13**. La page `api/index.html` dit encore « 12 chartes fondamentales ».
- 🔴 L'article 14.2 renvoie à « la Charte 11 (Publication des annexes et respect du droit d'auteur) » : ce titre n'existe plus (la 11 est devenue « Exactitude »… qui elle-même n'existe pas).
- 🔴 **Fixité démentie :** l'archive a reçu des pièces après le 26 septembre (72-RSP du 16 oct., 89/PP du 25 nov., relevé ECCC du **14 décembre**). Aucun journal public de ces ajouts, alors que la charte promet « jamais en silence ».
- 🟠 **Hash du ZIP :** `3209f9…` est affiché comme sceau, mais le ZIP n'existe pas dans le dépôt : il est **assemblé dans le navigateur** à partir des fichiers courants (`Assemblage de l'archive ZIP locale`). Un sceau figé sur un contenu variable ne prouve rien, et aucun `.ots` ne couvre `3209f9`.
- 🟠 **Audit du 26 septembre :** annoncé, jamais publié, alors que l'article 12 dit qu'il peut être communiqué sur demande.

**Verdict :** 🔴 c'est la charte qui a le plus vieilli. Trois de ses affirmations centrales sont fausses.

---

### 13 — Correspondance, archivage & diffusion
**La charte promet :** capture RFC 822, SHA-256 + SHA-512, RFC 3161 (FreeTSA eIDAS), ancrage OTS Bitcoin jusqu'en 2040, anonymisation intégrale des échanges privés, diffusion des propos de personnalités publiques dans l'exercice de leurs fonctions.

**Ce que le site fait :**
- ✅ Tout est réellement codé dans `workers/archive-probatoire.js` (les 10 étapes annoncées).
- ✅ Aucune adresse courriel de tiers dans `wmail.html` / `age.html` : l'anonymisation tient pour les échanges publiés.
- 🟠 **Angle mort :** l'archive scellée est **renvoyée à une adresse Gmail** (`guindonwilliam2@gmail.com`). Ni la charte 13, ni la confidentialité ne mentionnent ce transfert vers Google.
- 🟠 Pas de version ni de date, alors que le document est en vigueur.
- 🟠 Les 6 pièces de la pétition 0546 (10 nov.) sont scellées `.ots` : bonne pratique, mais non mentionnée.

**Verdict :** 🟢 sur le fond technique, 🟠 sur la transparence (Gmail) et le versionnage.

---

## 4. Constats transversaux (les vrais problèmes)

1. **Il n'existe aucune source de vérité unique.** Le nombre de chartes vaut 12 ici, 13 là ; la date du hub (26 sept.) contredit ses propres cartes (28 sept., 1er oct.) ; les chiffres de pièces changent d'une page à l'autre.
2. **Les dates de version ne veulent plus rien dire.** Trois chartes citent des événements postérieurs à leur date affichée (01, 02, 03). Quatre n'ont aucune version (05, 09, 10, 13).
3. **Le hub n'est pas un registre.** Il n'a ni tableau version/date/empreinte/statut, ni entrée pour l'Avis de réciprocité (`reciprocite.html`), ni la charte 11 réelle. En EN/ES, le champ date est **vide** (« Mise à jour : »).
4. **Chiffres codés en dur** sur 83 pages (« 222 pièces »), alors que six compteurs techniques existent déjà dans `data/`.
5. **Chartes orphelines :** la 10 est liée depuis 9 pages, la 13 depuis 6. Aucune des deux n'est dans la navigation.
6. **Traductions figées :** aucune page EN/ES de politique ne mentionne 72-RSP, 89/PP ni le 19 février 2027. Trois chartes (08, 09, 10) n'ont ni EN ni ES.
7. **Objets nouveaux non encadrés :** Liam/MCP, BYOK + modèles locaux, dataset Hugging Face, mur citoyen (490 témoignages), blocage des référents (`acces-refuse`), API publique, numéro de téléphone.
8. **Promesses de procédure sans instrument :** registre des rectifications, registre des biffures, audit d'archive, journal des ajouts.
9. **Deux pratiques contredisent les textes :** téléphone public (charte 10/12) et copie Gmail des courriels scellés (charte 13).
10. **Le sitemap ignore** `privacy.html`, `terms.html` et `reciprocite.html` ; `pages-index.csv` ne couvre que 50 pages et saute plusieurs politiques.

---

## 5. Ce que le site a ajouté et que les chartes ne voient pas

| Ajout récent | Où | Couvert par une charte ? |
|---|---|---|
| Assistant « Liam » + serveur MCP public | `ai.html`, `.well-known/mcp.json`, `workers/mcp-server.js` | ❌ (03 décrit un assistant OVH sans nom) |
| « Apportez votre IA » (6 fournisseurs + local) | `chat-ai.js`, CSP `_headers` | ❌ (03 dit l'inverse) |
| Dataset Hugging Face | `huggingface.co/datasets/Williesssss/sem-26-003` | ❌ (ni licence, ni périmètre) |
| Mur citoyen (490 témoignages anonymes) | `commentaires.html` | 🟠 (nétiquette générique, pas de consentement/modération du mur) |
| Blocage des visiteurs référents | `security-guard.js`, `acces-refuse.html` | ❌ (contredit A.4) |
| API publique + OpenAPI | `api/`, `openapi.json`, `apis.json` | 🟠 (licence globale, pas de conditions d'API) |
| Téléphone + adresse vCard | `contact.html`, `*.vcf` | ❌ (contredit 10 et 12) |
| Pétition e-7834 | `agir.html` (lien noscommunes) | ✅ (aucune collecte locale) |

---

## 6. Les 10 questions que je te pose

1. **Les « 222 pièces »** : c'est un chiffre historique à conserver, ou on affiche les vrais compteurs (176 fichiers / 169 hash / 85 documents indexés) calculés depuis `data/` ?
2. **Le téléphone +1 514-565-1108** : tu le gardes public (et alors on réécrit les chartes 10 et 12), ou on le retire des pages et de la vCard ?
3. **Liam / OVH** : on écrit noir sur blanc « suspendu depuis décembre 2026, quota OVH épuisé », ou on retire la section 7-8 de la charte 03 en attendant ?
4. **Les clés API du visiteur** : on officialise le BYOK (OpenAI, Anthropic, Mistral, Gemini, OpenRouter, Hugging Face, local) dans la charte 03 **et** dans la confidentialité, ou on le désactive ?
5. **La charte 11** : on écrit une vraie charte « Exactitude & relations médias » de 5-6 articles, ou on la supprime et on fond son contenu dans 01 et 05 ?
6. **La fixité de l'archive** : elle part du 26 septembre — donc les pièces d'octobre, novembre et décembre doivent-elles aller dans un « Supplément daté » public, ou la fixité commence-t-elle maintenant ?
7. **La copie Gmail** de `archive@` : on la documente (charte 13 + confidentialité), ou on l'arrête ?
8. **Le blocage des référents** (`acces-refuse.html`) : tu veux le garder ? Parce qu'il contredit « partage loyal encouragé » et gêne les journalistes qui cliquent depuis un moteur de recherche.
9. **Les traductions** : je crée les 3 chartes manquantes (OpSec, Statut mineur, Vie privée) et je resynchronise les 10 autres, ou on reste en français avec mention « version française seule officielle » ?
10. **Le versionnage** : on passe à un tableau unique `v1.3 — 28 déc. 2026 — nature du changement — empreinte` en tête de chaque charte, alimenté par un seul fichier de vérité ?

---

## 7. Ce que je propose de faire ensuite (dès que tu réponds)

1. Créer `data/chartes-registre.json` : une seule source de vérité (n°, titre, version, date, statut, chemin, empreinte, langues).
2. En tirer le hub `politiques.html` (FR/EN/ES) avec tableau, dates réelles, entrée Réciprocité, charte 11 réelle.
3. Remplacer les 83 « 222 » par un compteur calculé.
4. Réécrire les § fautifs des chartes 03, 05, 11, 12 et ajouter un article « Liam/MCP/BYOK ».
5. Ajouter un journal public des révisions (une ligne par changement, datée) et un registre des rectifications.
6. Aligner les 20 traductions et créer les 6 manquantes si tu dis oui.

*Rapport généré le 28 décembre 2026. Aucune page du site n'a été modifiée à ce stade.*
