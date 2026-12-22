# Application Dossier Journalistes (Electron — Hors-ligne + Sync)

Application de bureau dédiée uniquement au **Dossier Journalistes (`dossier-journalistes.html`)** et aux lecteurs PDF associés (`viewer.html`, `lecteur.html`, `assets/docs/*.pdf`).

## Fonctionnement

- **100 % hors-ligne par défaut :** démarre un serveur local sécurisé sur `127.0.0.1` qui sert les fichiers locaux et tous les PDF déjà présents dans le dépôt.
- **Synchronisation incrémentale des nouveaux documents :** dès qu'une connexion Internet est disponible (au démarrage ou via le menu **Dossier → Synchroniser les nouveaux documents**), l'application vérifie `data/docs-sha256.txt` et `dossier-journalistes.html` sur `https://williamguindon.me/`, télécharge uniquement les nouveaux documents manquants et valide leur empreinte **SHA-256**.
- **Périmètre verrouillé :** seules les pages du Dossier Journalistes et les pièces PDF s'ouvrent dans l'application ; les autres liens externes s'ouvrent dans votre navigateur par défaut.

## Installation & Lancement (macOS)

```bash
cd desktop-app
npm install
npm start
```
