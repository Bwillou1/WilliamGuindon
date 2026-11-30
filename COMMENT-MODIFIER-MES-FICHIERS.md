# 📖 Guide Simple : Comment modifier vos documents et votre portail

> Ce guide vous explique en 3 minutes comment changer les titres, les icônes ou ajouter des fichiers sur votre lecteur documentaire, **sans toucher au code**.

---

## ⚡ 1. Où tout se modifie ?

Tout se passe dans un seul fichier : **`opendocket.config.json`** (à la racine du site).

---

## ✏️ 2. Comment changer le titre d'un document ?

1. Ouvrez `opendocket.config.json`.
2. Cherchez le document que vous voulez modifier (avec `Ctrl + F` ou `Cmd + F`).
3. Changez simplement le texte dans la langue de votre choix :

```json
"name": {
  "fr": "Votre titre en français ici",
  "en": "Your title in English here",
  "es": "Su título en español aquí"
}
```

Dès que vous enregistrez, le titre change automatiquement sur le site pour tous les visiteurs !

---

## 🎨 3. Comment changer l'icône d'un document ?

Sur la ligne `"icon"`, écrivez l'un de ces mots selon le type de fichier :

| Mot à écrire | Icône affichée | Quand l'utiliser ? |
|---|---|---|
| `"legal"` | ⚖️ Balance de justice (vert) | Décisions de la CCE, lois, ordonnances |
| `"toxic"` | ☣️ Danger / Alerte (rouge) | Études cadmium, rejets polluants, BAPE |
| `"shield"` | 🛡️ Bouclier officiel (émeraude) | Pièces certifiées, lettres officielles |
| `"csv"` | 📊 Tableau de données (bleu) | Relevés Excel / CSV, matrices de mesures |
| `"pdf"` | 📄 Document PDF classique (rouge) | Rapports généraux, mémoires citoyens |
| `"folder"` | 📁 Dossier (vert foncé) | Pour les dossiers principaux |

---

## ➕ 4. Comment ajouter un nouveau document ?

1. **Déposez votre fichier** PDF (ou CSV) dans le dossier `assets/docs/`.
2. **Ouvrez `opendocket.config.json`** et ajoutez ce bloc sous le dossier de votre choix :

```json
{
  "id": "mon-nouveau-document",
  "name": {
    "fr": "Nom de mon document en français",
    "en": "Name of my document in English",
    "es": "Nombre de mi documento en español"
  },
  "file": "assets/docs/nom-de-mon-fichier.pdf",
  "icon": "legal",
  "badge": "PDF"
}
```

3. **Ouvrez votre terminal et tapez cette commande :**
```bash
node scripts/docket-cli.js scan
```
➡️ **C'est tout !** Le script calcule automatiquement l'empreinte de sécurité SHA-256 et synchronise le lecteur.

---

## 🛡️ 5. Activer ou couper la protection Anti-IA

Dans le fichier, tout en haut :
* Mettez `"enabled": true` pour bloquer les robots aspirateurs d'intelligence artificielle.
* Mettez `"enabled": false` si vous voulez autoriser l'indexation complète.

---

## ❓ 6. Commandes magiques à retenir (dans le terminal)

* `node scripts/docket-cli.js status` : Affiche le résumé de toutes vos pièces et leur poids.
* `node scripts/docket-cli.js scan` : Calcule les empreintes SHA-256 de vos nouveaux fichiers.
* `node scripts/docket-cli.js validate` : Vérifie qu'aucun fichier ne manque et que tout est parfait.
