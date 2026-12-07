/**
 * wg-probatory-tools.js — Outils probatoires Vague 3 (FR / EN / ES)
 * 1. Vérification SHA-256 WebCrypto en direct (crypto.subtle.digest) contre les manifestes officiels
 * 2. Deep-links vérifiables (?file=...&page=N&q=...) & générateur de citations académiques / juridiques
 * 3. Palette de commandes universelle (Cmd+K / Ctrl+K) avec recherche instantanée + OCR plein texte
 * 4. Chiffrement authentifié des archives .wg par mot de passe utilisateur (PBKDF2-SHA256 210k + AES-256-GCM)
 * Zéro dépendance externe · 100 % hors-ligne compatible · Strict CSP ('self')
 */
(function () {
  'use strict';

  const LANG = (() => {
    const htmlLang = ((document.documentElement && document.documentElement.lang) || '').toLowerCase();
    const p = (window.location && window.location.pathname) || '';
    if (htmlLang.startsWith('en') || p === '/en' || p.startsWith('/en/')) return 'en';
    if (htmlLang.startsWith('es') || p === '/es' || p.startsWith('/es/')) return 'es';
    return 'fr';
  })();

  const LANG_PREFIX = LANG === 'en' ? '/en/' : (LANG === 'es' ? '/es/' : '/');

  const I18N = {
    fr: {
      shaVerifying: 'Vérification SHA-256 en direct…',
      shaVerifiedShort: 'SHA-256 vérifié en direct',
      shaComputedShort: 'SHA-256 calculé (WebCrypto)',
      shaMismatchShort: 'Alerte : SHA-256 divergent !',
      shaUnavailableShort: 'WebCrypto indisponible',
      shaInspectorTitle: 'Certificat de vérification cryptographique en direct (WebCrypto)',
      shaStatusVerified: 'INTÉGRITÉ CERTIFIÉE — Le binaire téléchargé correspond octet par octet au registre officiel.',
      shaStatusComputed: 'EMPREINTE CALCULÉE EN DIRECT — Empreinte SHA-256 générée localement par WebCrypto (hors registre statique).',
      shaStatusMismatch: 'ALERTE D’INTÉGRITÉ — L’empreinte calculée diffère du registre officiel !',
      shaStatusError: 'Impossible de lire le flux binaire pour le calcul SHA-256.',
      shaFileLabel: 'Pièce analysée',
      shaSizeLabel: 'Taille binaire',
      shaComputedLabel: 'SHA-256 calculé en direct (crypto.subtle)',
      shaExpectedLabel: 'SHA-256 de référence (Registre officiel)',
      shaSourceLabel: 'Source du registre',
      shaTimeLabel: 'Horodatage local',
      shaReverifyBtn: 'Re-vérifier le binaire en direct',
      shaCopyCertBtn: 'Copier le certificat SHA-256',
      shaCertCopied: 'Certificat SHA-256 copié !',
      close: 'Fermer',
      cancel: 'Annuler',
      copied: 'Copié dans le presse-papiers !',
      deepLinkCopied: 'Deep-link vérifiable copié !',
      citationCopied: 'Citation académique copiée !',
      citeModalTitle: 'Citation académique & Deep-link sur sélection',
      citeExcerptLabel: 'Extrait sélectionné',
      citeFormatLabel: 'Norme bibliographique',
      citeCopyBtn: 'Copier la citation',
      citeCopyLinkBtn: 'Copier uniquement le deep-link',
      citeBannerLabel: 'Extrait cité (p. {page})',
      citeBannerOpenPrecision: 'Surligner dans le lecteur de précision',
      cmdkPlaceholder: 'Rechercher une pièce, un mot-clé OCR, une page (#12) ou une action…',
      cmdkTitle: 'Palette de commandes rapide',
      cmdkSectionActions: 'Actions rapides',
      cmdkSectionDocs: 'Pièces du dossier & Recherche plein texte',
      cmdkEmpty: 'Aucun résultat pour cette requête.',
      cmdkHintNav: '↑↓ Naviguer · Entrée Exécuter · Échap Fermer',
      cmdVerifySha: 'Vérifier l’empreinte SHA-256 en direct (WebCrypto)',
      cmdCopyDeepLink: 'Copier le deep-link & la citation de la sélection / page',
      cmdSplitSync: 'Comparer FR / EN côte à côte (Split-View synchronisé)',
      cmdJumpPage: 'Aller directement à la page {page}',
      cmdFindInDoc: 'Rechercher dans le document actif (Ctrl+F)',
      cmdDownloadOrig: 'Télécharger le PDF original intact (SHA-256)',
      cmdExportWg: 'Exporter mes annotations chiffrées (.wg + mot de passe)',
      cmdImportWg: 'Importer une archive d’annotations (.wg)',
      cmdToggleTheme: 'Basculer le thème Clair / Sombre',
      cmdFullscreen: 'Basculer le mode Plein écran',
      cmdOpenExplorer: 'Ouvrir l’explorateur du dossier journalistes (165 pièces)',
      cmdSwitchLangEn: 'Basculer l’interface en Anglais (EN)',
      cmdSwitchLangEs: 'Basculer l’interface en Espagnol (ES)',
      cmdSwitchLangFr: 'Basculer l’interface en Français (FR)',
      vaultExportTitle: 'Protection par mot de passe de l’archive .wg',
      vaultExportDesc: 'Chiffrez vos annotations et notes locales en AES-256-GCM (PBKDF2-SHA256 · 210 000 itérations) avec votre propre mot de passe. Aucun serveur ne reçoit cette clé.',
      vaultPassLabel: 'Mot de passe personnel (recommandé)',
      vaultPassPlaceholder: 'Saisissez un mot de passe robuste…',
      vaultConfirmLabel: 'Confirmer le mot de passe',
      vaultConfirmPlaceholder: 'Répétez le mot de passe…',
      vaultShowPass: 'Afficher',
      vaultHidePass: 'Masquer',
      vaultMismatchErr: 'Les deux mots de passe ne correspondent pas.',
      vaultShortErr: 'Veuillez choisir un mot de passe d’au moins 6 caractères (ou choisissez l’export portable).',
      vaultStrengthEmpty: 'Sans mot de passe : mode portable standard',
      vaultStrengthWeak: 'Force : Faible (allongez la phrase secrète)',
      vaultStrengthGood: 'Force : Bonne (AES-256-GCM)',
      vaultStrengthStrong: 'Force : Élevée · Protection maximale (AES-256-GCM)',
      vaultExportEncryptedBtn: 'Chiffrer & Télécharger (.wg)',
      vaultExportPortableBtn: 'Exporter sans mot de passe (Portable)',
      vaultDecryptTitle: 'Déchiffrement de l’archive protégée (.wg)',
      vaultDecryptDesc: 'Cette archive .wg est chiffrée par un mot de passe personnel (AES-256-GCM). Saisissez-le pour restaurer vos notes localement :',
      vaultDecryptBtn: 'Déchiffrer & Importer',
      vaultDecryptWrongErr: 'Mot de passe incorrect ou archive .wg altérée. Réessayez.'
    },
    en: {
      shaVerifying: 'Live SHA-256 check…',
      shaVerifiedShort: 'Live SHA-256 verified',
      shaComputedShort: 'SHA-256 computed (WebCrypto)',
      shaMismatchShort: 'Warning: SHA-256 mismatch!',
      shaUnavailableShort: 'WebCrypto unavailable',
      shaInspectorTitle: 'Live Cryptographic Verification Certificate (WebCrypto)',
      shaStatusVerified: 'AUTHENTICITY VERIFIED — Downloaded binary matches the official registry byte-for-byte.',
      shaStatusComputed: 'LIVE DIGEST COMPUTED — SHA-256 digest computed locally via WebCrypto (not in static manifest).',
      shaStatusMismatch: 'INTEGRITY WARNING — Computed SHA-256 digest differs from the official registry!',
      shaStatusError: 'Unable to read binary stream for live SHA-256 verification.',
      shaFileLabel: 'Inspected exhibit',
      shaSizeLabel: 'Binary size',
      shaComputedLabel: 'Live computed SHA-256 (crypto.subtle)',
      shaExpectedLabel: 'Reference SHA-256 (Official Registry)',
      shaSourceLabel: 'Registry source',
      shaTimeLabel: 'Local timestamp',
      shaReverifyBtn: 'Re-verify binary live',
      shaCopyCertBtn: 'Copy SHA-256 certificate',
      shaCertCopied: 'SHA-256 certificate copied!',
      close: 'Close',
      cancel: 'Cancel',
      copied: 'Copied to clipboard!',
      deepLinkCopied: 'Verifiable deep-link copied!',
      citationCopied: 'Academic citation copied!',
      citeModalTitle: 'Academic Citation & Selection Deep-Link',
      citeExcerptLabel: 'Selected excerpt',
      citeFormatLabel: 'Citation style',
      citeCopyBtn: 'Copy citation',
      citeCopyLinkBtn: 'Copy deep-link only',
      citeBannerLabel: 'Cited excerpt (p. {page})',
      citeBannerOpenPrecision: 'Highlight in precision PDF.js reader',
      cmdkPlaceholder: 'Search exhibits, full-text OCR, jump to page (#12) or run an action…',
      cmdkTitle: 'Quick Command Palette',
      cmdkSectionActions: 'Quick Actions',
      cmdkSectionDocs: 'Dossier Exhibits & Full-Text OCR',
      cmdkEmpty: 'No matching exhibit or command.',
      cmdkHintNav: '↑↓ Navigate · Enter Run · Esc Close',
      cmdVerifySha: 'Verify SHA-256 integrity live (WebCrypto)',
      cmdCopyDeepLink: 'Copy academic citation & verifiable deep-link',
      cmdSplitSync: 'Compare FR / EN side-by-side (Synchronized Split-View)',
      cmdJumpPage: 'Jump directly to page {page}',
      cmdFindInDoc: 'Find in current document (Ctrl+F)',
      cmdDownloadOrig: 'Download intact original PDF (SHA-256)',
      cmdExportWg: 'Export encrypted annotations (.wg + password)',
      cmdImportWg: 'Import annotations archive (.wg)',
      cmdToggleTheme: 'Toggle Light / Dark theme',
      cmdFullscreen: 'Toggle Fullscreen mode',
      cmdOpenExplorer: 'Open Press Dossier Explorer (165 exhibits)',
      cmdSwitchLangEn: 'Switch interface to English (EN)',
      cmdSwitchLangEs: 'Switch interface to Spanish (ES)',
      cmdSwitchLangFr: 'Switch interface to French (FR)',
      vaultExportTitle: 'Password Protection for .wg Archive',
      vaultExportDesc: 'Encrypt your local annotations and notes with AES-256-GCM (PBKDF2-SHA256 · 210,000 iterations) using your own password. Zero server transmission.',
      vaultPassLabel: 'Personal password (recommended)',
      vaultPassPlaceholder: 'Enter a strong passphrase…',
      vaultConfirmLabel: 'Confirm password',
      vaultConfirmPlaceholder: 'Re-enter your passphrase…',
      vaultShowPass: 'Show',
      vaultHidePass: 'Hide',
      vaultMismatchErr: 'Passwords do not match.',
      vaultShortErr: 'Please use at least 6 characters (or choose portable export).',
      vaultStrengthEmpty: 'No password: standard portable archive',
      vaultStrengthWeak: 'Strength: Weak (use a longer passphrase)',
      vaultStrengthGood: 'Strength: Good (AES-256-GCM)',
      vaultStrengthStrong: 'Strength: High · Maximum protection (AES-256-GCM)',
      vaultExportEncryptedBtn: 'Encrypt & Download (.wg)',
      vaultExportPortableBtn: 'Export without password (Portable)',
      vaultDecryptTitle: 'Decrypt Protected .wg Archive',
      vaultDecryptDesc: 'This .wg archive is protected with a personal password (AES-256-GCM). Enter it to restore your notes locally:',
      vaultDecryptBtn: 'Decrypt & Import',
      vaultDecryptWrongErr: 'Incorrect password or corrupted .wg archive. Please try again.'
    },
    es: {
      shaVerifying: 'Verificando SHA-256 en vivo…',
      shaVerifiedShort: 'SHA-256 verificado en vivo',
      shaComputedShort: 'SHA-256 calculado (WebCrypto)',
      shaMismatchShort: '¡Alerta: SHA-256 divergente!',
      shaUnavailableShort: 'WebCrypto no disponible',
      shaInspectorTitle: 'Certificado de verificación criptográfica en vivo (WebCrypto)',
      shaStatusVerified: 'INTEGRIDAD CERTIFICADA — El binario descargado coincide byte por byte con el registro oficial.',
      shaStatusComputed: 'HUELLA CALCULADA EN VIVO — Huella SHA-256 generada localmente vía WebCrypto.',
      shaStatusMismatch: 'ALERTA DE INTEGRIDAD — ¡La huella calculada difiere del registro oficial!',
      shaStatusError: 'No se pudo leer el flujo binario para el cálculo SHA-256.',
      shaFileLabel: 'Documento analizado',
      shaSizeLabel: 'Tamaño binario',
      shaComputedLabel: 'SHA-256 calculado en vivo (crypto.subtle)',
      shaExpectedLabel: 'SHA-256 de referencia (Registro oficial)',
      shaSourceLabel: 'Fuente del registro',
      shaTimeLabel: 'Marca de tiempo local',
      shaReverifyBtn: 'Volver a verificar en vivo',
      shaCopyCertBtn: 'Copiar certificado SHA-256',
      shaCertCopied: '¡Certificado SHA-256 copiado!',
      close: 'Cerrar',
      cancel: 'Cancelar',
      copied: '¡Copiado al portapapeles!',
      deepLinkCopied: '¡Enlace profundo verificable copiado!',
      citationCopied: '¡Cita académica copiada!',
      citeModalTitle: 'Cita académica y enlace exacto sobre selección',
      citeExcerptLabel: 'Extracto seleccionado',
      citeFormatLabel: 'Formato bibliográfico',
      citeCopyBtn: 'Copiar cita',
      citeCopyLinkBtn: 'Copiar solo el enlace exacto',
      citeBannerLabel: 'Extracto citado (pág. {page})',
      citeBannerOpenPrecision: 'Resaltar en el lector de precisión PDF.js',
      cmdkPlaceholder: 'Buscar documento, texto OCR, ir a página (#12) o ejecutar acción…',
      cmdkTitle: 'Paleta rápida de comandos',
      cmdkSectionActions: 'Acciones rápidas',
      cmdkSectionDocs: 'Documentos del expediente y búsqueda OCR',
      cmdkEmpty: 'Sin resultados para esta búsqueda.',
      cmdkHintNav: '↑↓ Navegar · Intro Ejecutar · Esc Cerrar',
      cmdVerifySha: 'Verificar huella SHA-256 en vivo (WebCrypto)',
      cmdCopyDeepLink: 'Copiar cita académica y enlace exacto',
      cmdSplitSync: 'Comparar FR / EN lado a lado (Split-View sincronizado)',
      cmdJumpPage: 'Ir directamente a la página {page}',
      cmdFindInDoc: 'Buscar en el documento actual (Ctrl+F)',
      cmdDownloadOrig: 'Descargar PDF original intacto (SHA-256)',
      cmdExportWg: 'Exportar anotaciones cifradas (.wg + contraseña)',
      cmdImportWg: 'Importar archivo de anotaciones (.wg)',
      cmdToggleTheme: 'Cambiar tema Claro / Oscuro',
      cmdFullscreen: 'Alternar pantalla completa',
      cmdOpenExplorer: 'Abrir explorador para periodistas (165 piezas)',
      cmdSwitchLangEn: 'Cambiar interfaz a Inglés (EN)',
      cmdSwitchLangEs: 'Cambiar interfaz a Español (ES)',
      cmdSwitchLangFr: 'Cambiar interfaz a Francés (FR)',
      vaultExportTitle: 'Protección con contraseña del archivo .wg',
      vaultExportDesc: 'Cifre sus anotaciones locales con AES-256-GCM (PBKDF2-SHA256 · 210 000 iteraciones) usando su propia contraseña. Cero transmisión al servidor.',
      vaultPassLabel: 'Contraseña personal (recomendado)',
      vaultPassPlaceholder: 'Ingrese una frase secreta segura…',
      vaultConfirmLabel: 'Confirmar contraseña',
      vaultConfirmPlaceholder: 'Repita la frase secreta…',
      vaultShowPass: 'Mostrar',
      vaultHidePass: 'Ocultar',
      vaultMismatchErr: 'Las contraseñas no coinciden.',
      vaultShortErr: 'Use al menos 6 caracteres (o elija exportación portable).',
      vaultStrengthEmpty: 'Sin contraseña: modo portable estándar',
      vaultStrengthWeak: 'Fuerza: Débil (use una frase más larga)',
      vaultStrengthGood: 'Fuerza: Buena (AES-256-GCM)',
      vaultStrengthStrong: 'Fuerza: Alta · Protección máxima (AES-256-GCM)',
      vaultExportEncryptedBtn: 'Cifrar y Descargar (.wg)',
      vaultExportPortableBtn: 'Exportar sin contraseña (Portable)',
      vaultDecryptTitle: 'Descifrar archivo .wg protegido',
      vaultDecryptDesc: 'Este archivo .wg está protegido con una contraseña personal (AES-256-GCM). Ingrésela para restaurar sus notas localmente:',
      vaultDecryptBtn: 'Descifrar e Importar',
      vaultDecryptWrongErr: 'Contraseña incorrecta o archivo .wg dañado. Inténtelo de nuevo.'
    }
  }[LANG];

  // =========================================================================
  // STYLES PARTAGÉS (Modales SHA-256, Citation, Cmd+K, Coffre .wg)
  // =========================================================================
  function ensureStylesInjected() {
    if (document.getElementById('wg-probatory-tools-css')) return;
    const style = document.createElement('style');
    style.id = 'wg-probatory-tools-css';
    style.textContent = `
      .wg-v3-dialog {
        border: 1px solid rgba(16, 185, 129, 0.32);
        border-radius: 14px;
        padding: 0;
        max-width: 600px;
        width: calc(100vw - 24px);
        background: var(--bg-elevated, #ffffff);
        color: var(--text, #0f172a);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
      }
      html[data-theme="dark"] .wg-v3-dialog {
        background: #0f172a;
        color: #f1f5f9;
        border-color: rgba(16, 185, 129, 0.38);
      }
      .wg-v3-dialog::backdrop {
        background: rgba(2, 6, 23, 0.62);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }
      .wg-v3-dialog-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.22);
      }
      .wg-v3-dialog-title {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
        color: #059669;
      }
      html[data-theme="dark"] .wg-v3-dialog-title { color: #34d399; }
      .wg-v3-close-btn {
        min-width: 44px;
        min-height: 44px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: transparent;
        color: inherit;
        font-size: 20px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        touch-action: manipulation;
      }
      .wg-v3-close-btn:hover { background: rgba(148, 163, 184, 0.14); }
      .wg-v3-dialog-body {
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-height: 72vh;
        overflow-y: auto;
      }
      .wg-v3-dialog-footer {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
        padding: 12px 18px 16px;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
      }
      .wg-v3-btn {
        min-height: 44px;
        padding: 8px 14px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: transparent;
        color: inherit;
        touch-action: manipulation;
      }
      .wg-v3-btn:hover { background: rgba(148, 163, 184, 0.12); }
      .wg-v3-btn-primary {
        background: #059669;
        border-color: #059669;
        color: #ffffff !important;
      }
      .wg-v3-btn-primary:hover { background: #047857; }
      .wg-v3-input, .wg-v3-select, .wg-v3-textarea {
        width: 100%;
        box-sizing: border-box;
        min-height: 44px;
        padding: 9px 12px;
        font-size: 16px !important;
        border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.42);
        background: rgba(248, 250, 252, 0.95);
        color: #0f172a;
        font-family: inherit;
      }
      html[data-theme="dark"] .wg-v3-input,
      html[data-theme="dark"] .wg-v3-select,
      html[data-theme="dark"] .wg-v3-textarea {
        background: #1e293b;
        color: #f8fafc;
        border-color: rgba(148, 163, 184, 0.3);
      }
      .wg-v3-hash-code {
        display: block;
        padding: 8px 10px;
        border-radius: 7px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11.5px;
        word-break: break-all;
        background: rgba(15, 23, 42, 0.06);
        border: 1px solid rgba(148, 163, 184, 0.25);
      }
      html[data-theme="dark"] .wg-v3-hash-code {
        background: rgba(15, 23, 42, 0.65);
      }
      .wg-sha-banner {
        padding: 10px 12px;
        border-radius: 9px;
        font-size: 12.5px;
        font-weight: 700;
        line-height: 1.4;
      }
      .wg-sha-banner.verified {
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.45);
        color: #065f46;
      }
      html[data-theme="dark"] .wg-sha-banner.verified { color: #6ee7b7; }
      .wg-sha-banner.computed {
        background: rgba(14, 165, 233, 0.14);
        border: 1px solid rgba(14, 165, 233, 0.42);
        color: #0369a1;
      }
      html[data-theme="dark"] .wg-sha-banner.computed { color: #7dd3fc; }
      .wg-sha-banner.mismatch, .wg-sha-banner.error {
        background: rgba(239, 68, 68, 0.15);
        border: 1px solid rgba(239, 68, 68, 0.5);
        color: #b91c1c;
      }
      html[data-theme="dark"] .wg-sha-banner.mismatch,
      html[data-theme="dark"] .wg-sha-banner.error { color: #fca5a5; }

      /* Palette Cmd+K */
      #wg-cmdk-dialog {
        max-width: 650px;
        margin-top: 8vh;
      }
      .wg-cmdk-search-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.22);
      }
      .wg-cmdk-input {
        flex: 1;
        border: none !important;
        outline: none !important;
        background: transparent !important;
        font-size: 16px !important;
        min-height: 44px;
        color: inherit;
      }
      .wg-cmdk-list {
        max-height: 56vh;
        overflow-y: auto;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .wg-cmdk-section-label {
        font-size: 10.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #64748b;
        padding: 6px 10px 3px;
      }
      .wg-cmdk-item {
        min-height: 44px;
        padding: 8px 12px;
        border-radius: 8px;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        font-family: inherit;
        touch-action: manipulation;
      }
      .wg-cmdk-item.active, .wg-cmdk-item:hover {
        background: rgba(16, 185, 129, 0.14);
      }
      .wg-cmdk-item-main {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .wg-cmdk-item-title {
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .wg-cmdk-item-sub {
        font-size: 11px;
        color: #64748b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      html[data-theme="dark"] .wg-cmdk-item-sub { color: #94a3b8; }
      .wg-cmdk-kbd {
        font-size: 10.5px;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 5px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: #64748b;
        flex-shrink: 0;
      }
      .wg-cmdk-footer {
        padding: 8px 14px;
        font-size: 11px;
        color: #64748b;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .viewer-integrity-badge[role="button"] {
        cursor: pointer;
        user-select: none;
        transition: background 0.18s ease, border-color 0.18s ease, transform 0.12s ease;
      }
      .viewer-integrity-badge[role="button"]:hover {
        border-color: #10b981;
        background: rgba(16, 185, 129, 0.16);
      }
      .viewer-integrity-badge.is-verified {
        border-color: #10b981 !important;
        background: rgba(16, 185, 129, 0.16) !important;
        color: #059669 !important;
      }
      html[data-theme="dark"] .viewer-integrity-badge.is-verified {
        color: #34d399 !important;
      }
      .viewer-integrity-badge.is-mismatch {
        border-color: #ef4444 !important;
        background: rgba(239, 68, 68, 0.18) !important;
        color: #dc2626 !important;
      }
      .wg-cmdk-trigger-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        min-height: 32px;
        border-radius: 7px;
        border: 1px solid var(--line, rgba(148, 163, 184, 0.35));
        background: var(--bg-card, rgba(248, 250, 252, 0.8));
        color: inherit;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }
      @media (max-width: 880px), (pointer: coarse) {
        .wg-cmdk-trigger-btn,
        .viewer-integrity-badge[role="button"] {
          min-height: 44px !important;
          min-width: 44px !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function showQuickToast(msg) {
    const existingToast = document.getElementById('viewer-toast') || document.getElementById('drive-toast');
    if (existingToast) {
      (window.WGIcons ? window.WGIcons.setLabel(existingToast, msg) : existingToast.textContent = msg);
      existingToast.classList.add('visible', 'show');
      setTimeout(() => existingToast.classList.remove('visible', 'show'), 3200);
      return;
    }
    let t = document.getElementById('wg-v3-floating-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'wg-v3-floating-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      t.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:99999;background:#064e3b;color:#fff;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 10px 25px rgba(0,0,0,0.3);transition:opacity 0.2s ease;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._hideTimer);
    t._hideTimer = setTimeout(() => { t.style.opacity = '0'; }, 3000);
  }

  // =========================================================================
  // 1. VÉRIFICATION SHA-256 WEBCRYPTO EN DIRECT
  // =========================================================================
  let manifestIndexPromise = null;
  const liveVerificationCache = new Map();

  function normalizeDocLookupKey(rawPath) {
    if (!rawPath) return '';
    let s = String(rawPath).trim();
    try {
      if (s.startsWith('http://') || s.startsWith('https://')) {
        const u = new URL(s, window.location.origin);
        s = u.pathname;
      }
      s = decodeURIComponent(s);
    } catch (_) {}
    s = s.split('?')[0].split('#')[0].replace(/^(\.\/|\/)+/, '').normalize('NFC');
    return s;
  }

  async function ensureManifestHashIndex() {
    if (manifestIndexPromise) return manifestIndexPromise;
    manifestIndexPromise = (async () => {
      const byPath = new Map();
      const byFilename = new Map();

      const registerEntry = (relPath, hash256, source, extra = {}) => {
        if (!relPath || !hash256 || !/^[a-f0-9]{64}$/i.test(hash256)) return;
        const norm = normalizeDocLookupKey(relPath);
        const lower256 = hash256.toLowerCase();
        const lower512 = extra.sha512 && /^[a-f0-9]{128}$/i.test(extra.sha512) ? extra.sha512.toLowerCase() : null;
        const merge = (prev) => ({
          sha256: prev && prev.locked ? prev.sha256 : lower256,
          sha512: (prev && prev.sha512) || lower512,
          sealedAt: (prev && prev.sealedAt) || extra.sealedAt || null,
          source: (prev && prev.locked) ? prev.source : source,
          locked: Boolean((prev && prev.locked) || extra.locked)
        });
        byPath.set(norm, merge(byPath.get(norm)));
        if (!norm.startsWith('assets/docs/')) {
          byPath.set('assets/docs/' + norm, merge(byPath.get('assets/docs/' + norm)));
        }
        const fname = norm.split('/').pop();
        if (fname) {
          byFilename.set(fname, merge(byFilename.get(fname)));
        }
      };

      await Promise.allSettled([
        fetch('/data/immutable-hashes.json').then(async (r) => {
          if (!r.ok) return;
          const json = await r.json();
          if (json && json.entries && typeof json.entries === 'object') {
            for (const [k, val] of Object.entries(json.entries)) {
              if (val && val.sha256) {
                registerEntry(k, val.sha256, 'data/immutable-hashes.json', {
                  sha512: val.sha512,
                  sealedAt: val.sealed_at || json.generated_at,
                  locked: true
                });
              }
            }
          }
        }),
        fetch('/data/pqc-manifest.json').then(async (r) => {
          if (!r.ok) return;
          const json = await r.json();
          if (json && Array.isArray(json.entries)) {
            for (const entry of json.entries) {
              if (entry && entry.path && entry.sha256) {
                registerEntry(entry.path, entry.sha256, 'data/pqc-manifest.json', {
                  sha512: entry.sha512,
                  sealedAt: json.generated_at
                });
              }
            }
          }
        }),
        fetch('/data/docs-sha256.txt').then(async (r) => {
          if (!r.ok) return;
          const txt = await r.text();
          for (const line of txt.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const m = trimmed.match(/^([a-fA-F0-9]{64})\s+(.+)$/);
            if (m) registerEntry(m[2].trim(), m[1], 'data/docs-sha256.txt');
          }
        }),
        fetch('/data/dossier-blossom-manifest.json').then(async (r) => {
          if (!r.ok) return;
          const json = await r.json();
          if (json && typeof json === 'object') {
            for (const [k, val] of Object.entries(json)) {
              if (val && val.sha256) {
                registerEntry(k, val.sha256, 'data/dossier-blossom-manifest.json');
              }
            }
          }
        })
      ]);

      return { byPath, byFilename };
    })();
    return manifestIndexPromise;
  }

  function resolveLocalFetchUrl(rawPath) {
    const clean = normalizeDocLookupKey(rawPath);
    if (!clean) return '';
    let rel = clean;
    if (
      rel.startsWith('00_DOSSIER_POUR_JOURNALISTES_BIFFE/') ||
      rel.startsWith('00_Pieces_Officielles_Site_Natif/') ||
      rel.startsWith('00_Petition_0546_Reponses_Federales/')
    ) {
      if (rel.startsWith('00_Pieces_Officielles_Site_Natif/')) {
        rel = 'assets/docs/' + rel.slice('00_Pieces_Officielles_Site_Natif/'.length);
      } else if (rel.startsWith('00_Petition_0546_Reponses_Federales/')) {
        rel = 'assets/docs/' + rel.slice('00_Petition_0546_Reponses_Federales/'.length);
      } else {
        rel = 'assets/docs/' + rel;
      }
    }
    return '/' + rel.split('/').map(seg => encodeURIComponent(seg)).join('/');
  }

  async function computeBufferDigestHex(algo, arrayBuffer) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('WebCrypto API unavailable');
    }
    const digest = await window.crypto.subtle.digest(algo, arrayBuffer);
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  async function computeBufferSha256Hex(arrayBuffer) {
    return computeBufferDigestHex('SHA-256', arrayBuffer);
  }

  async function verifyLiveSha256(filePathOrUrl, options = {}) {
    const normKey = normalizeDocLookupKey(filePathOrUrl);
    if (!normKey) {
      return { ok: false, status: 'error', computedHash: null, expectedHash: null, byteLength: 0 };
    }
    if (!options.force && liveVerificationCache.has(normKey)) {
      return liveVerificationCache.get(normKey);
    }

    const index = await ensureManifestHashIndex();
    const fname = normKey.split('/').pop() || '';
    const refEntry =
      index.byPath.get(normKey) ||
      index.byPath.get(normKey.replace(/^assets\/docs\//, '')) ||
      index.byFilename.get(fname) ||
      (options.expectedSha256 && /^[a-f0-9]{64}$/i.test(options.expectedSha256)
        ? { sha256: options.expectedSha256.toLowerCase(), source: 'DOCS_CATALOG' }
        : null);

    try {
      let buffer = null;
      const fetchUrl = resolveLocalFetchUrl(normKey);
      if (fetchUrl) {
        try {
          const resp = await fetch(fetchUrl, { cache: options.force ? 'reload' : 'force-cache' });
          if (resp.ok) {
            buffer = await resp.arrayBuffer();
          }
        } catch (_) {}
      }
      if (!buffer && typeof options.getRawBytes === 'function') {
        const raw = await options.getRawBytes();
        if (raw) {
          buffer = raw.buffer ? raw.buffer.slice(raw.byteOffset || 0, (raw.byteOffset || 0) + raw.byteLength) : raw;
        }
      }
      if (!buffer) {
        throw new Error('Binary unavailable');
      }

      const [computedHash, computedSha512] = await Promise.all([
        computeBufferDigestHex('SHA-256', buffer),
        computeBufferDigestHex('SHA-512', buffer)
      ]);
      const expectedHash = refEntry ? refEntry.sha256 : null;
      const expectedSha512 = refEntry && refEntry.sha512 ? refEntry.sha512 : null;
      const sha256Match = expectedHash ? computedHash === expectedHash : true;
      const sha512Match = expectedSha512 ? computedSha512 === expectedSha512 : true;
      const status = (expectedHash || expectedSha512)
        ? ((sha256Match && sha512Match) ? 'verified' : 'mismatch')
        : 'computed';

      const result = {
        ok: status === 'verified' || status === 'computed',
        status,
        file: normKey,
        computedHash,
        expectedHash,
        computedSha512,
        expectedSha512,
        sealedAt: refEntry && refEntry.sealedAt ? refEntry.sealedAt : null,
        source: refEntry ? refEntry.source : 'WebCrypto (local)',
        byteLength: buffer.byteLength || 0,
        verifiedAt: new Date().toISOString()
      };
      liveVerificationCache.set(normKey, result);
      return result;
    } catch (err) {
      return {
        ok: false,
        status: 'error',
        file: normKey,
        computedHash: null,
        expectedHash: refEntry ? refEntry.sha256 : null,
        source: refEntry ? refEntry.source : null,
        byteLength: 0,
        verifiedAt: new Date().toISOString(),
        error: err && err.message ? err.message : String(err)
      };
    }
  }

  function removeTamperLockOverlay() {
    const existing = document.getElementById('wg-tamper-lock-overlay');
    if (existing) existing.remove();
  }

  function showTamperLockOverlay(result) {
    removeTamperLockOverlay();
    const copy = LANG === 'en' ? {
      title: 'EXHIBIT INACCESSIBLE — INTEGRITY CHECK FAILED',
      lead: 'The SHA-256 / SHA-512 hash does not match the engraved registry. This exhibit may have been altered, modified, or is no longer validated.',
      explain: 'In accordance with the append-only chain-of-custody protocol, any modified file is automatically blocked and rendered inaccessible. A new hash and timestamp are required for any new version.',
      fileLabel: 'Blocked exhibit',
      sealedLabel: 'Reference timestamp',
      exp256: 'Expected SHA-256 (engraved)',
      got256: 'Computed SHA-256 (live)',
      exp512: 'Expected SHA-512 (engraved)',
      got512: 'Computed SHA-512 (live)',
      backBtn: 'Return to official registry'
    } : LANG === 'es' ? {
      title: 'PIEZA INACCESIBLE — INTEGRIDAD COMPROMETIDA',
      lead: 'El hash SHA-256 / SHA-512 no coincide con el registro grabado. Esta pieza pudo haber sido alterada, modificada o ya no está validada.',
      explain: 'Según el protocolo inmutable de cadena de custodia, cualquier archivo modificado queda bloqueado e inaccesible. Toda nueva versión exige un nuevo hash y una nueva marca de tiempo.',
      fileLabel: 'Pieza bloqueada',
      sealedLabel: 'Marca de tiempo de referencia',
      exp256: 'SHA-256 esperado (grabado)',
      got256: 'SHA-256 calculado (en vivo)',
      exp512: 'SHA-512 esperado (grabado)',
      got512: 'SHA-512 calculado (en vivo)',
      backBtn: 'Volver al registro oficial'
    } : {
      title: 'PIÈCE INACCESSIBLE — INTÉGRITÉ COMPROMISE',
      lead: 'Le hash SHA-256 / SHA-512 ne semble pas identique au registre gravé. Cette pièce a possiblement été altérée, modifiée ou n’est plus validée.',
      explain: 'Conformément au protocole immuable (append-only) de chaîne de garde, tout document modifié après scellement est automatiquement bloqué et rendu inaccessible. Toute nouvelle version exige un nouveau hash et un nouvel horodatage.',
      fileLabel: 'Pièce bloquée',
      sealedLabel: 'Horodatage de référence',
      exp256: 'SHA-256 attendu (gravé en dur)',
      got256: 'SHA-256 calculé en direct',
      exp512: 'SHA-512 attendu (gravé en dur)',
      got512: 'SHA-512 calculé en direct',
      backBtn: 'Retourner au registre officiel'
    };

    const overlay = document.createElement('div');
    overlay.id = 'wg-tamper-lock-overlay';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483640;background:rgba(15,23,42,0.97);color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;overflow-y:auto;font-family:system-ui,-apple-system,sans-serif;';

    const box = document.createElement('div');
    box.style.cssText = 'max-width:780px;width:100%;background:#111827;border:2px solid #ef4444;border-radius:14px;padding:28px;box-shadow:0 25px 60px rgba(0,0,0,0.65);';

    const rowHtml = (label, val, color) =>
      `<div style="margin-bottom:10px;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin-bottom:3px;">${label}</div><code style="display:block;word-break:break-all;background:#020617;border:1px solid #334155;border-radius:6px;padding:8px 10px;font-size:12px;color:${color};">${escapeHtml(val || '—')}</code></div>`;

    box.innerHTML =
      `<div style="display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#fca5a5;font-weight:700;font-size:12px;margin-bottom:14px;">⛔ ${escapeHtml(copy.title)}</div>` +
      `<p style="font-size:17px;font-weight:700;line-height:1.45;margin:0 0 10px;color:#ffffff;">${escapeHtml(copy.lead)}</p>` +
      `<p style="font-size:14px;line-height:1.55;margin:0 0 18px;color:#cbd5e1;">${escapeHtml(copy.explain)}</p>` +
      rowHtml(copy.fileLabel, result.file, '#e2e8f0') +
      (result.sealedAt ? rowHtml(copy.sealedLabel, result.sealedAt + (result.source ? ' · ' + result.source : ''), '#e2e8f0') : '') +
      rowHtml(copy.exp256, result.expectedHash, '#86efac') +
      rowHtml(copy.got256, result.computedHash, '#fca5a5') +
      (result.expectedSha512 ? rowHtml(copy.exp512, result.expectedSha512, '#86efac') : '') +
      (result.computedSha512 ? rowHtml(copy.got512, result.computedSha512, '#fca5a5') : '') +
      `<div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap;"><a href="${escapeHtml(window.location.pathname)}" style="display:inline-flex;align-items:center;padding:10px 16px;border-radius:8px;background:#ef4444;color:#fff;font-weight:700;text-decoration:none;font-size:14px;">${escapeHtml(copy.backBtn)}</a></div>`;

    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }

  function updateIntegrityBadges(result) {
    const badges = document.querySelectorAll('.viewer-integrity-badge');
    badges.forEach((b) => {
      b.classList.remove('is-verified', 'is-mismatch');
      const labelSpan = b.querySelector('span') || b;
      if (!result) return;
      if (result.status === 'verified') {
        b.classList.add('is-verified');
        (window.WGIcons ? window.WGIcons.setLabel(labelSpan, `${I18N.shaVerifiedShort} · ${result.computedHash.slice(0, 10)}…`) : labelSpan.textContent = `${I18N.shaVerifiedShort} · ${result.computedHash.slice(0, 10)}…`);
        b.title = `${I18N.shaStatusVerified}\nSHA-256: ${result.computedHash}` + (result.computedSha512 ? `\nSHA-512: ${result.computedSha512.slice(0, 24)}…` : '');
      } else if (result.status === 'computed' && result.computedHash) {
        b.classList.add('is-verified');
        (window.WGIcons ? window.WGIcons.setLabel(labelSpan, `${I18N.shaComputedShort} · ${result.computedHash.slice(0, 10)}…`) : labelSpan.textContent = `${I18N.shaComputedShort} · ${result.computedHash.slice(0, 10)}…`);
        b.title = `SHA-256: ${result.computedHash}`;
      } else if (result.status === 'mismatch') {
        b.classList.add('is-mismatch');
        (window.WGIcons ? window.WGIcons.setLabel(labelSpan, I18N.shaMismatchShort) : labelSpan.textContent = I18N.shaMismatchShort);
      }
    });

    if (result && result.status === 'mismatch') {
      showTamperLockOverlay(result);
    } else if (result && (result.status === 'verified' || result.status === 'computed')) {
      removeTamperLockOverlay();
    }

    const licenseHashEl = document.getElementById('license-doc-hash');
    if (licenseHashEl && result && result.computedHash) {
      licenseHashEl.textContent = result.computedHash;
    }
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  }

  async function openSha256Inspector(filePathOrUrl, options = {}) {
    ensureStylesInjected();
    let dlg = document.getElementById('wg-sha256-inspector-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'wg-sha256-inspector-dialog';
      dlg.className = 'wg-v3-dialog';
      dlg.innerHTML = `
        <div class="wg-v3-dialog-header">
          <h3 class="wg-v3-dialog-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="shield-lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
            <span>${I18N.shaInspectorTitle}</span>
          </h3>
          <button type="button" class="wg-v3-close-btn" data-close-sha aria-label="${I18N.close}">&times;</button>
        </div>
        <div class="wg-v3-dialog-body" id="wg-sha256-inspector-body"></div>
        <div class="wg-v3-dialog-footer">
          <button type="button" class="wg-v3-btn" id="wg-sha256-reverify-btn">${I18N.shaReverifyBtn}</button>
          <button type="button" class="wg-v3-btn wg-v3-btn-primary" id="wg-sha256-copy-cert-btn">${I18N.shaCopyCertBtn}</button>
          <button type="button" class="wg-v3-btn" data-close-sha>${I18N.close}</button>
        </div>
      `;
      document.body.appendChild(dlg);
      dlg.querySelectorAll('[data-close-sha]').forEach((btn) => {
        btn.addEventListener('click', () => dlg.close());
      });
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }

    const body = dlg.querySelector('#wg-sha256-inspector-body');
    const renderLoading = () => {
      body.innerHTML = `<div class="wg-sha-banner computed">${I18N.shaVerifying}</div>`;
    };

    const runCheck = async (forceReload) => {
      renderLoading();
      const res = await verifyLiveSha256(filePathOrUrl, Object.assign({}, options, { force: !!forceReload }));
      updateIntegrityBadges(res);
      const bannerText =
        res.status === 'verified' ? I18N.shaStatusVerified :
        res.status === 'computed' ? I18N.shaStatusComputed :
        res.status === 'mismatch' ? I18N.shaStatusMismatch :
        I18N.shaStatusError;

      body.innerHTML = '';
      const banner = document.createElement('div');
      banner.className = `wg-sha-banner ${res.status}`;
      (window.WGIcons ? window.WGIcons.setLabel(banner, bannerText) : banner.textContent = bannerText);
      body.appendChild(banner);

      const sha512ComputedLabel =
        LANG === 'en' ? 'Live computed SHA-512 (crypto.subtle)' :
        LANG === 'es' ? 'SHA-512 calculado en vivo (crypto.subtle)' :
        'SHA-512 calculé en direct (crypto.subtle)';
      const sha512ExpectedLabel =
        LANG === 'en' ? 'Reference SHA-512 (Official Registry)' :
        LANG === 'es' ? 'SHA-512 de referencia (Registro oficial)' :
        'SHA-512 de référence (Registre officiel)';

      const fields = [
        [I18N.shaFileLabel, res.file || String(filePathOrUrl || '')],
        [I18N.shaSizeLabel, formatBytes(res.byteLength)],
        [I18N.shaComputedLabel, res.computedHash || '—', true],
        [I18N.shaExpectedLabel, res.expectedHash || '—', true],
        [sha512ComputedLabel, res.computedSha512 || '—', true],
        [sha512ExpectedLabel, res.expectedSha512 || '—', true],
        [I18N.shaSourceLabel, res.source || '—'],
        [I18N.shaTimeLabel, res.verifiedAt || new Date().toISOString()]
      ];
      for (const [label, val, mono] of fields) {
        const wrap = document.createElement('div');
        const lbl = document.createElement('div');
        lbl.style.cssText = 'font-size:11.5px;font-weight:700;color:#64748b;margin-bottom:3px;';
        lbl.textContent = label;
        const content = document.createElement(mono ? 'code' : 'div');
        if (mono) content.className = 'wg-v3-hash-code';
        else content.style.cssText = 'font-size:13px;font-weight:600;word-break:break-word;';
        content.textContent = val;
        wrap.appendChild(lbl);
        wrap.appendChild(content);
        body.appendChild(wrap);
      }

      const copyBtn = dlg.querySelector('#wg-sha256-copy-cert-btn');
      copyBtn.onclick = () => {
        const cert = [
          '=== WG SHA-256 / SHA-512 LIVE VERIFICATION ===',
          `File          : ${res.file}`,
          `Bytes         : ${res.byteLength}`,
          `Status        : ${res.status.toUpperCase()}`,
          `SHA-256 Live  : ${res.computedHash || 'N/A'}`,
          `SHA-256 Ref   : ${res.expectedHash || 'N/A'} (${res.source || 'local'})`,
          `SHA-512 Live  : ${res.computedSha512 || 'N/A'}`,
          `SHA-512 Ref   : ${res.expectedSha512 || 'N/A'}`,
          `VerifiedAt    : ${res.verifiedAt}`,
          `Origin        : ${window.location.href}`
        ].join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cert).then(() => showQuickToast(I18N.shaCertCopied)).catch(() => {});
        }
      };

      const reverifyBtn = dlg.querySelector('#wg-sha256-reverify-btn');
      reverifyBtn.onclick = () => runCheck(true);
      return res;
    };

    if (!dlg.open && typeof dlg.showModal === 'function') {
      dlg.showModal();
    }
    return runCheck(false);
  }

  // =========================================================================
  // 2. DEEP-LINK VÉRIFIABLE & CITATION ACADÉMIQUE SUR SÉLECTION
  // =========================================================================
  function cleanExcerpt(rawText, maxLen = 220) {
    const collapsed = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (collapsed.length <= maxLen) return collapsed;
    const cut = collapsed.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut) + '…';
  }

  function buildDeepLink({ file, page = 1, excerpt = '', reader = 'lecteur' } = {}) {
    const cleanFile = normalizeDocLookupKey(file || '');
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const baseReader = reader === 'viewer'
      ? (LANG === 'fr' ? '/viewer.html' : `${LANG_PREFIX}viewer`)
      : (LANG === 'fr' ? '/lecteur.html' : `${LANG_PREFIX}lecteur`);
    const u = new URL(baseReader, 'https://williamguindon.me');
    if (cleanFile) u.searchParams.set('file', cleanFile);
    u.searchParams.set('page', String(pageNum));
    const shortQuote = cleanExcerpt(excerpt, 160).replace(/…$/, '').trim();
    if (shortQuote) u.searchParams.set('q', shortQuote);
    u.hash = `page=${pageNum}`;
    return u.toString();
  }

  function formatAcademicCitation({
    style = 'apa',
    title = 'Document officiel SEM-26-003',
    author = 'Dossier public SEM-26-003 (CCE / ACEUM)',
    year = '2026',
    page = 1,
    excerpt = '',
    sha256 = '',
    url = ''
  } = {}) {
    const pNum = Math.max(1, parseInt(page, 10) || 1);
    const q = cleanExcerpt(excerpt, 280);
    const quoteFormatted = q
      ? (LANG === 'en' ? `“${q}”` : `« ${q} »`)
      : '';
    const shortSha = sha256 ? sha256.slice(0, 16) + '…' : '';
    const pageLabel = LANG === 'es' ? `pág. ${pNum}` : `p. ${pNum}`;

    if (style === 'iso690') {
      return [
        `${author}. ${title} [online]. Dossier SEM-26-003, ${year}, ${pageLabel}.`,
        quoteFormatted ? (LANG === 'en' ? `Excerpt: ${quoteFormatted}.` : `Extrait : ${quoteFormatted}.`) : '',
        sha256 ? `SHA-256: ${sha256}.` : '',
        url ? `<${url}>` : ''
      ].filter(Boolean).join(' ');
    }

    if (style === 'mcgill') {
      return [
        `${title}, SEM-26-003 (${year}), ${pageLabel}`,
        quoteFormatted ? `: ${quoteFormatted}` : '',
        shortSha ? ` [SHA-256: ${shortSha}]` : '',
        url ? ` <${url}>` : ''
      ].join('');
    }

    if (style === 'markdown') {
      const quoteLine = quoteFormatted ? `> ${quoteFormatted}\n\n` : '';
      return `${quoteLine}— **${title}** (${author}, ${year}, ${pageLabel}${shortSha ? `, SHA-256 \`${shortSha}\`` : ''})${url ? ` · [Deep-link](${url})` : ''}`;
    }

    // Default: APA 7th + Integrity
    return [
      `${author} (${year}). ${title} (${pageLabel}). Dossier SEM-26-003.`,
      quoteFormatted ? `${quoteFormatted}` : '',
      shortSha ? `[SHA-256: ${shortSha}]` : '',
      url || ''
    ].filter(Boolean).join(' ');
  }

  async function openCitationModal(params = {}) {
    ensureStylesInjected();
    let sha = params.sha256 || '';
    if (!sha && params.file) {
      const v = await verifyLiveSha256(params.file);
      if (v && (v.computedHash || v.expectedHash)) {
        sha = v.computedHash || v.expectedHash;
      }
    }
    const deepLink = params.url || buildDeepLink({
      file: params.file,
      page: params.page || 1,
      excerpt: params.excerpt || '',
      reader: 'lecteur'
    });

    let dlg = document.getElementById('wg-citation-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'wg-citation-dialog';
      dlg.className = 'wg-v3-dialog';
      dlg.innerHTML = `
        <div class="wg-v3-dialog-header">
          <h3 class="wg-v3-dialog-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="link-chain" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <span>${I18N.citeModalTitle}</span>
          </h3>
          <button type="button" class="wg-v3-close-btn" data-close-cite aria-label="${I18N.close}">&times;</button>
        </div>
        <div class="wg-v3-dialog-body">
          <div>
            <label for="wg-cite-style-select" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${I18N.citeFormatLabel}</label>
            <select id="wg-cite-style-select" class="wg-v3-select">
              <option value="apa">APA 7 / Académique (+ SHA-256)</option>
              <option value="mcgill">Juridique (McGill / ACEUM)</option>
              <option value="iso690">ISO 690 (Archivistique complète)</option>
              <option value="markdown">Markdown (Presse &amp; Recherche)</option>
            </select>
          </div>
          <div>
            <label for="wg-cite-output" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${I18N.citeExcerptLabel}</label>
            <textarea id="wg-cite-output" class="wg-v3-textarea" rows="5" readonly></textarea>
          </div>
          <div>
            <code id="wg-cite-deeplink-preview" class="wg-v3-hash-code"></code>
          </div>
        </div>
        <div class="wg-v3-dialog-footer">
          <button type="button" class="wg-v3-btn" id="wg-cite-copy-link-btn">${I18N.citeCopyLinkBtn}</button>
          <button type="button" class="wg-v3-btn wg-v3-btn-primary" id="wg-cite-copy-btn">${I18N.citeCopyBtn}</button>
          <button type="button" class="wg-v3-btn" data-close-cite>${I18N.close}</button>
        </div>
      `;
      document.body.appendChild(dlg);
      dlg.querySelectorAll('[data-close-cite]').forEach((b) => b.addEventListener('click', () => dlg.close()));
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }

    const styleSelect = dlg.querySelector('#wg-cite-style-select');
    const outputEl = dlg.querySelector('#wg-cite-output');
    const linkEl = dlg.querySelector('#wg-cite-deeplink-preview');
    linkEl.textContent = deepLink;

    const refreshOutput = () => {
      outputEl.value = formatAcademicCitation({
        style: styleSelect.value,
        title: params.title,
        author: params.author,
        year: params.year || '2026',
        page: params.page || 1,
        excerpt: params.excerpt || '',
        sha256: sha,
        url: deepLink
      });
    };
    styleSelect.onchange = refreshOutput;
    refreshOutput();

    dlg.querySelector('#wg-cite-copy-btn').onclick = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(outputEl.value).then(() => {
          showQuickToast(I18N.citationCopied);
          dlg.close();
        }).catch(() => {});
      }
    };
    dlg.querySelector('#wg-cite-copy-link-btn').onclick = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(deepLink).then(() => {
          showQuickToast(I18N.deepLinkCopied);
          dlg.close();
        }).catch(() => {});
      }
    };

    if (!dlg.open && typeof dlg.showModal === 'function') {
      dlg.showModal();
    }
  }

  function extractUrlDeepLinkQuery() {
    const searchParams = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
    const hashParams = new URLSearchParams(hashRaw);
    const quote = (searchParams.get('q') || searchParams.get('cite') || hashParams.get('q') || hashParams.get('cite') || '').trim();
    const page = parseInt(searchParams.get('page') || hashParams.get('page') || '1', 10) || 1;
    return { quote, page };
  }

  // =========================================================================
  // 3. CHIFFREMENT .WG PAR MOT DE PASSE UTILISATEUR (PBKDF2 210k + AES-256-GCM)
  // =========================================================================
  const WG_CIPHER_V1_PREFIX = 'WG_SEC_V1:';
  const WG_CIPHER_V2_PREFIX = 'WG_SEC_V2:';
  const PBKDF2_V2_ITERATIONS = 210000;
  const PBKDF2_V1_ITERATIONS = 100000;

  function getInternalVaultMasterKey() {
    const p1 = [87, 71, 45, 83, 69, 77, 50, 54, 48, 48, 51];
    const p2 = [67, 67, 69, 45, 67, 85, 83, 77, 65];
    const p3 = [84, 79, 85, 82, 66, 73, 69, 82, 69];
    const p4 = [66, 76, 65, 73, 78, 86, 73, 76, 76, 69, 45, 86, 65, 85, 76, 84];
    const p5 = [50, 48, 50, 54, 49, 48, 49, 54];
    return [p1, p2, p3, p4, p5].map(a => String.fromCharCode(...a)).join('-');
  }

  function getLegacyVaultMasterKey() {
    const f1 = [87, 71, 45, 83, 69, 77, 50, 54, 48, 48, 51];
    const f2 = [66, 76, 65, 73, 78, 86, 73, 76, 76, 69];
    const f3 = [83, 84, 65, 66, 76, 69, 88];
    const f4 = [80, 82, 79, 84, 69, 67, 84, 73, 79, 78, 45, 86, 65, 85, 76, 84];
    const f5 = [50, 48, 50, 54, 49, 48, 49, 54];
    return [f1, f2, f3, f4, f5].map(a => String.fromCharCode(...a)).join('-');
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deriveAesGcmKey(passphrase, salt, iterations) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  function assessPasswordStrength(pass) {
    const s = String(pass || '');
    if (!s) return { level: 0, label: I18N.vaultStrengthEmpty, color: '#64748b' };
    let score = 0;
    if (s.length >= 8) score++;
    if (s.length >= 12) score++;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
    if (/\d/.test(s) || /[^A-Za-z0-9]/.test(s)) score++;
    if (score <= 1) return { level: 1, label: I18N.vaultStrengthWeak, color: '#d97706' };
    if (score <= 2) return { level: 2, label: I18N.vaultStrengthGood, color: '#059669' };
    return { level: 3, label: I18N.vaultStrengthStrong, color: '#10b981' };
  }

  function inspectWgEnvelope(fileText) {
    const trimmed = String(fileText || '').trim();
    if (trimmed.startsWith(WG_CIPHER_V2_PREFIX)) {
      try {
        const bytes = base64ToBytes(trimmed.slice(WG_CIPHER_V2_PREFIX.length).trim());
        if (bytes.length >= 32 && bytes[0] === 0x57 && bytes[1] === 0x47 && bytes[2] === 0x02) {
          return { version: 2, requiresPassword: bytes[3] === 1 };
        }
      } catch (_) {}
      return { version: 2, requiresPassword: true };
    }
    if (trimmed.startsWith(WG_CIPHER_V1_PREFIX)) {
      return { version: 1, requiresPassword: null };
    }
    return { version: 0, requiresPassword: false };
  }

  async function encryptVaultPayload(plaintext, userPassphrase) {
    const cleanUserPass = (userPassphrase && String(userPassphrase).trim().length > 0)
      ? String(userPassphrase).trim()
      : '';
    const hasUserPass = cleanUserPass.length > 0;
    const pass = hasUserPass ? cleanUserPass : getInternalVaultMasterKey();
    const header = new Uint8Array([0x57, 0x47, 0x02, hasUserPass ? 0x01 : 0x00]);
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesGcmKey(pass, salt, PBKDF2_V2_ITERATIONS);
    const enc = new TextEncoder();
    const cipherBuf = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: header },
      key,
      enc.encode(plaintext)
    );
    const cipherBytes = new Uint8Array(cipherBuf);
    const combined = new Uint8Array(header.length + salt.length + iv.length + cipherBytes.length);
    combined.set(header, 0);
    combined.set(salt, 4);
    combined.set(iv, 20);
    combined.set(cipherBytes, 32);
    return WG_CIPHER_V2_PREFIX + bytesToBase64(combined);
  }

  async function decryptVaultPayload(fileText, userPassphrase) {
    const trimmed = String(fileText || '').trim();
    const cleanPass = (userPassphrase && String(userPassphrase).trim().length > 0)
      ? String(userPassphrase).trim()
      : '';

    if (trimmed.startsWith(WG_CIPHER_V2_PREFIX)) {
      const bytes = base64ToBytes(trimmed.slice(WG_CIPHER_V2_PREFIX.length).trim());
      if (bytes.length < 33 || bytes[0] !== 0x57 || bytes[1] !== 0x47 || bytes[2] !== 0x02) {
        throw new Error('Invalid WG_SEC_V2 header');
      }
      const header = bytes.slice(0, 4);
      const requiresUserPass = bytes[3] === 0x01;
      const salt = bytes.slice(4, 20);
      const iv = bytes.slice(20, 32);
      const cipherData = bytes.slice(32);

      if (requiresUserPass && !cleanPass) {
        const err = new Error('PASSWORD_REQUIRED');
        err.code = 'PASSWORD_REQUIRED';
        throw err;
      }

      const candidateKeys = requiresUserPass
        ? [cleanPass]
        : (cleanPass ? [cleanPass, getInternalVaultMasterKey()] : [getInternalVaultMasterKey()]);

      for (const candidate of candidateKeys) {
        try {
          const key = await deriveAesGcmKey(candidate, salt, PBKDF2_V2_ITERATIONS);
          const decBuf = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv, additionalData: header },
            key,
            cipherData
          );
          return JSON.parse(new TextDecoder().decode(decBuf));
        } catch (_) {}
      }
      const wrongErr = new Error(I18N.vaultDecryptWrongErr);
      wrongErr.code = 'WRONG_PASSWORD';
      throw wrongErr;
    }

    if (trimmed.startsWith(WG_CIPHER_V1_PREFIX)) {
      const bytes = base64ToBytes(trimmed.slice(WG_CIPHER_V1_PREFIX.length).trim());
      if (bytes.length < 28) throw new Error('Incomplete WG_SEC_V1 payload');
      const salt = bytes.slice(0, 16);
      const iv = bytes.slice(16, 28);
      const cipherData = bytes.slice(28);
      const tryKeys = [];
      if (cleanPass) tryKeys.push(cleanPass);
      tryKeys.push(getInternalVaultMasterKey(), getLegacyVaultMasterKey());

      for (const candidate of tryKeys) {
        try {
          const key = await deriveAesGcmKey(candidate, salt, PBKDF2_V1_ITERATIONS);
          const decBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherData);
          return JSON.parse(new TextDecoder().decode(decBuf));
        } catch (_) {}
      }
      const wrongErr = new Error(I18N.vaultDecryptWrongErr);
      wrongErr.code = cleanPass ? 'WRONG_PASSWORD' : 'PASSWORD_REQUIRED';
      throw wrongErr;
    }

    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.format === 'wg-annotations-v1') return parsed;
    throw new Error('Invalid .wg format');
  }

  function openExportPasswordDialog({ initialPassphrase = '' } = {}) {
    ensureStylesInjected();
    return new Promise((resolve) => {
      let dlg = document.getElementById('wg-vault-export-dialog');
      if (dlg) dlg.remove();

      dlg = document.createElement('dialog');
      dlg.id = 'wg-vault-export-dialog';
      dlg.className = 'wg-v3-dialog';
      dlg.innerHTML = `
        <div class="wg-v3-dialog-header">
          <h3 class="wg-v3-dialog-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            <span>${I18N.vaultExportTitle}</span>
          </h3>
          <button type="button" class="wg-v3-close-btn" data-cancel-vault aria-label="${I18N.cancel}">&times;</button>
        </div>
        <form id="wg-vault-export-form" class="wg-v3-dialog-body">
          <p style="margin:0;font-size:12.5px;line-height:1.45;color:#64748b;">${I18N.vaultExportDesc}</p>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <label for="wg-vault-modal-pass" style="font-size:12px;font-weight:700;">${I18N.vaultPassLabel}</label>
              <button type="button" id="wg-vault-toggle-vis" style="background:none;border:none;color:#059669;font-size:11.5px;font-weight:700;cursor:pointer;padding:4px;">${I18N.vaultShowPass}</button>
            </div>
            <input id="wg-vault-modal-pass" type="password" class="wg-v3-input" autocomplete="new-password" placeholder="${I18N.vaultPassPlaceholder}">
          </div>
          <div>
            <label for="wg-vault-modal-confirm" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${I18N.vaultConfirmLabel}</label>
            <input id="wg-vault-modal-confirm" type="password" class="wg-v3-input" autocomplete="new-password" placeholder="${I18N.vaultConfirmPlaceholder}">
          </div>
          <div id="wg-vault-strength-bar" style="font-size:11.5px;font-weight:700;"></div>
          <div id="wg-vault-export-err" style="display:none;font-size:12px;font-weight:700;color:#dc2626;"></div>
          <div class="wg-v3-dialog-footer" style="padding:8px 0 0;border-top:none;">
            <button type="button" class="wg-v3-btn" id="wg-vault-export-portable-btn">${I18N.vaultExportPortableBtn}</button>
            <button type="submit" class="wg-v3-btn wg-v3-btn-primary" id="wg-vault-export-enc-btn">${I18N.vaultExportEncryptedBtn}</button>
          </div>
        </form>
      `;
      document.body.appendChild(dlg);

      const passEl = dlg.querySelector('#wg-vault-modal-pass');
      const confEl = dlg.querySelector('#wg-vault-modal-confirm');
      const strengthEl = dlg.querySelector('#wg-vault-strength-bar');
      const errEl = dlg.querySelector('#wg-vault-export-err');
      const toggleVis = dlg.querySelector('#wg-vault-toggle-vis');

      if (initialPassphrase) {
        passEl.value = initialPassphrase;
        confEl.value = initialPassphrase;
      }

      const updateStrength = () => {
        const st = assessPasswordStrength(passEl.value);
        strengthEl.textContent = st.label;
        strengthEl.style.color = st.color;
        errEl.style.display = 'none';
      };
      passEl.addEventListener('input', updateStrength);
      confEl.addEventListener('input', () => { errEl.style.display = 'none'; });
      updateStrength();

      toggleVis.addEventListener('click', () => {
        const nextType = passEl.type === 'password' ? 'text' : 'password';
        passEl.type = nextType;
        confEl.type = nextType;
        (window.WGIcons ? window.WGIcons.setLabel(toggleVis, nextType === 'password' ? I18N.vaultShowPass : I18N.vaultHidePass) : toggleVis.textContent = nextType === 'password' ? I18N.vaultShowPass : I18N.vaultHidePass);
      });

      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        try { dlg.close(); } catch (_) {}
        dlg.remove();
        resolve(result);
      };

      dlg.querySelectorAll('[data-cancel-vault]').forEach((b) => b.addEventListener('click', () => finish(null)));
      dlg.addEventListener('cancel', () => finish(null));
      dlg.querySelector('#wg-vault-export-portable-btn').addEventListener('click', () => {
        finish({ mode: 'portable', passphrase: '' });
      });

      dlg.querySelector('#wg-vault-export-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const p1 = passEl.value.trim();
        const p2 = confEl.value.trim();
        if (p1.length < 6) {
          errEl.textContent = I18N.vaultShortErr;
          errEl.style.display = 'block';
          passEl.focus();
          return;
        }
        if (p1 !== p2) {
          errEl.textContent = I18N.vaultMismatchErr;
          errEl.style.display = 'block';
          confEl.focus();
          return;
        }
        finish({ mode: 'encrypted', passphrase: p1 });
      });

      if (typeof dlg.showModal === 'function') dlg.showModal();
      setTimeout(() => passEl.focus(), 40);
    });
  }

  function openDecryptPasswordDialog(fileText, filename = '') {
    ensureStylesInjected();
    return new Promise((resolve, reject) => {
      let dlg = document.getElementById('wg-vault-decrypt-dialog');
      if (dlg) dlg.remove();

      dlg = document.createElement('dialog');
      dlg.id = 'wg-vault-decrypt-dialog';
      dlg.className = 'wg-v3-dialog';
      dlg.innerHTML = `
        <div class="wg-v3-dialog-header">
          <h3 class="wg-v3-dialog-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            <span>${I18N.vaultDecryptTitle}</span>
          </h3>
          <button type="button" class="wg-v3-close-btn" data-cancel-dec aria-label="${I18N.cancel}">&times;</button>
        </div>
        <form id="wg-vault-decrypt-form" class="wg-v3-dialog-body">
          <p style="margin:0;font-size:12.5px;line-height:1.45;color:#64748b;">${I18N.vaultDecryptDesc}</p>
          ${filename ? `<code class="wg-v3-hash-code">${filename.replace(/[<>&]/g, '')}</code>` : ''}
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <label for="wg-vault-dec-pass" style="font-size:12px;font-weight:700;">${I18N.vaultPassLabel}</label>
              <button type="button" id="wg-vault-dec-vis" style="background:none;border:none;color:#059669;font-size:11.5px;font-weight:700;cursor:pointer;padding:4px;">${I18N.vaultShowPass}</button>
            </div>
            <input id="wg-vault-dec-pass" type="password" class="wg-v3-input" autocomplete="current-password" placeholder="${I18N.vaultPassPlaceholder}">
          </div>
          <div id="wg-vault-dec-err" style="display:none;font-size:12px;font-weight:700;color:#dc2626;"></div>
          <div class="wg-v3-dialog-footer" style="padding:8px 0 0;border-top:none;">
            <button type="button" class="wg-v3-btn" data-cancel-dec>${I18N.cancel}</button>
            <button type="submit" class="wg-v3-btn wg-v3-btn-primary">${I18N.vaultDecryptBtn}</button>
          </div>
        </form>
      `;
      document.body.appendChild(dlg);

      const passEl = dlg.querySelector('#wg-vault-dec-pass');
      const errEl = dlg.querySelector('#wg-vault-dec-err');
      const visBtn = dlg.querySelector('#wg-vault-dec-vis');

      visBtn.addEventListener('click', () => {
        const nextType = passEl.type === 'password' ? 'text' : 'password';
        passEl.type = nextType;
        (window.WGIcons ? window.WGIcons.setLabel(visBtn, nextType === 'password' ? I18N.vaultShowPass : I18N.vaultHidePass) : visBtn.textContent = nextType === 'password' ? I18N.vaultShowPass : I18N.vaultHidePass);
      });

      let settled = false;
      const cancelDialog = () => {
        if (settled) return;
        settled = true;
        try { dlg.close(); } catch (_) {}
        dlg.remove();
        reject(new Error('USER_CANCELLED'));
      };

      dlg.querySelectorAll('[data-cancel-dec]').forEach((b) => b.addEventListener('click', cancelDialog));
      dlg.addEventListener('cancel', cancelDialog);

      dlg.querySelector('#wg-vault-decrypt-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const entered = passEl.value.trim();
        if (!entered) {
          passEl.focus();
          return;
        }
        try {
          const decrypted = await decryptVaultPayload(fileText, entered);
          settled = true;
          try { dlg.close(); } catch (_) {}
          dlg.remove();
          resolve(decrypted);
        } catch (_) {
          errEl.textContent = I18N.vaultDecryptWrongErr;
          errEl.style.display = 'block';
          passEl.select();
        }
      });

      if (typeof dlg.showModal === 'function') dlg.showModal();
      setTimeout(() => passEl.focus(), 40);
    });
  }

  // =========================================================================
  // 4. PALETTE DE COMMANDES UNIVERSELLE (Cmd+K / Ctrl+K)
  // =========================================================================
  let ocrCorpusPromise = null;
  let customContextProvider = null;

  function registerReaderContext(providerFn) {
    customContextProvider = providerFn;
  }

  function normalizeSearchText(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  async function ensureOcrCorpus() {
    if (ocrCorpusPromise) return ocrCorpusPromise;
    ocrCorpusPromise = (async () => {
      try {
        const r = await fetch('/data/dossier-search-index.json');
        if (!r.ok) return [];
        const data = await r.json();
        return ((data && data.docs) || []).map((d) => ({
          path: d.p,
          title: d.t || d.p,
          raw: d.c || '',
          norm: normalizeSearchText((d.t || '') + ' ' + (d.p || '') + ' ' + (d.c || ''))
        }));
      } catch (_) {
        ocrCorpusPromise = null;
        return [];
      }
    })();
    return ocrCorpusPromise;
  }

  function detectCounterpartDoc(filePath) {
    const clean = normalizeDocLookupKey(filePath);
    const pairs = {
      'assets/docs/89-pp_fr.pdf': 'assets/docs/89-pp_en.pdf',
      'assets/docs/89-pp_en.pdf': 'assets/docs/89-pp_fr.pdf',
      'assets/docs/72-rsp_fr.pdf': 'assets/docs/72-rsp_en.pdf',
      'assets/docs/72-rsp_en.pdf': 'assets/docs/72-rsp_fr.pdf',
      'assets/docs/73-rec_fr.pdf': 'assets/docs/73-rec_en.pdf',
      'assets/docs/73-rec_en.pdf': 'assets/docs/73-rec_fr.pdf',
      'assets/docs/26-2-det2_fr.pdf': 'assets/docs/26-2-det2_en.pdf',
      'assets/docs/26-2-det2_en.pdf': 'assets/docs/26-2-det2_fr.pdf',
      'assets/docs/26-3-rsub_fr_redacted.pdf': 'assets/docs/26-3-rsub_en.pdf',
      'assets/docs/26-3-rsub_fr_clean.pdf': 'assets/docs/26-3-rsub_en.pdf',
      'assets/docs/26-3-rsub_en.pdf': 'assets/docs/26-3-rsub_fr_redacted.pdf',
      'assets/docs/26-3-rsub_es.pdf': 'assets/docs/26-3-rsub_fr_redacted.pdf',
      'assets/docs/chronologie-cce-sem26003-fr.pdf': 'assets/docs/chronologie-cce-sem26003-en.pdf',
      'assets/docs/chronologie-cce-sem26003-en.pdf': 'assets/docs/chronologie-cce-sem26003-fr.pdf',
      'assets/docs/chronologie-cce-sem26003-es.pdf': 'assets/docs/chronologie-cce-sem26003-fr.pdf'
    };
    return pairs[clean] || 'assets/docs/72-rsp_fr.pdf';
  }

  function getContextualActions(rawQuery) {
    const ctx = typeof customContextProvider === 'function' ? (customContextProvider() || {}) : {};
    const pathname = window.location.pathname || '';
    const isExplorer = pathname.includes('dossier-journalistes');
    const isLecteur = pathname.includes('lecteur');
    const isViewer = pathname.includes('viewer');
    const currentFile = ctx.currentFile || new URLSearchParams(window.location.search).get('file') || 'assets/docs/89-pp_fr.pdf';
    const currentPage = ctx.currentPage || 1;

    const actions = [];

    // Saut direct de page (#12, p12, page 12, :12)
    const pageMatch = String(rawQuery || '').trim().match(/^(?:#|p(?:age)?\s*|:)(\d{1,4})$/i);
    if (pageMatch && (isLecteur || isViewer)) {
      const targetP = Math.max(1, parseInt(pageMatch[1], 10));
      actions.push({
        id: 'jump-page',
        title: I18N.cmdJumpPage.replace('{page}', String(targetP)),
        sub: currentFile,
        kbd: '↵',
        run: () => {
          if (typeof ctx.jumpToPage === 'function') {
            ctx.jumpToPage(targetP);
          } else {
            window.location.hash = `page=${targetP}`;
          }
        }
      });
    }

    if (!isExplorer || ctx.currentFile) {
      actions.push({
        id: 'verify-sha256',
        title: I18N.cmdVerifySha,
        sub: currentFile,
        kbd: 'SHA-256',
        run: () => openSha256Inspector(currentFile, { getRawBytes: ctx.getRawBytes, expectedSha256: ctx.expectedSha256 })
      });
    }

    if (isLecteur || isViewer) {
      actions.push({
        id: 'cite-deeplink',
        title: I18N.cmdCopyDeepLink,
        sub: `${currentFile} · p. ${currentPage}`,
        kbd: 'Cite',
        run: () => {
          const selText = typeof ctx.getSelectedText === 'function'
            ? ctx.getSelectedText()
            : (window.getSelection ? window.getSelection().toString().trim() : '');
          openCitationModal({
            file: currentFile,
            page: currentPage,
            excerpt: selText,
            title: ctx.docTitle || document.title.split('—')[0].trim(),
            author: ctx.docAuthor || 'Dossier public SEM-26-003 (CCE / ACEUM)',
            sha256: ctx.expectedSha256 || ''
          });
        }
      });

      actions.push({
        id: 'split-sync',
        title: I18N.cmdSplitSync,
        sub: `${currentFile} ⇄ ${detectCounterpartDoc(currentFile)}`,
        kbd: 'FR/EN',
        run: () => {
          if (typeof ctx.toggleSplitSync === 'function') {
            ctx.toggleSplitSync();
          } else {
            const counterpart = detectCounterpartDoc(currentFile);
            const targetBase = LANG === 'fr' ? '/lecteur.html' : `${LANG_PREFIX}lecteur.html`;
            const u = new URL(targetBase, window.location.origin);
            u.searchParams.set('file', currentFile);
            u.searchParams.set('compare', counterpart);
            u.searchParams.set('split', '1');
            u.searchParams.set('sync', '1');
            u.searchParams.set('mode', 'custom');
            window.location.href = u.pathname + u.search + `#page=${currentPage}`;
          }
        }
      });
    }

    if (isLecteur && typeof ctx.openFindbar === 'function') {
      actions.push({
        id: 'find-in-doc',
        title: I18N.cmdFindInDoc,
        sub: 'Ctrl+F / Cmd+F',
        kbd: '⌘F',
        run: () => ctx.openFindbar()
      });
    }

    if (typeof window.exportAnnotationsVaultFile === 'function') {
      actions.push({
        id: 'export-wg',
        title: I18N.cmdExportWg,
        sub: 'PBKDF2-SHA256 · AES-256-GCM',
        kbd: '.wg',
        run: () => window.exportAnnotationsVaultFile()
      });
    }

    const vaultFileInput = document.getElementById('wg-vault-file-input');
    if (vaultFileInput) {
      actions.push({
        id: 'import-wg',
        title: I18N.cmdImportWg,
        sub: 'AES-256-GCM / Portable',
        kbd: '.wg',
        run: () => vaultFileInput.click()
      });
    }

    const dlBtn = document.getElementById('btn-download');
    if (dlBtn) {
      actions.push({
        id: 'download-orig',
        title: I18N.cmdDownloadOrig,
        sub: currentFile,
        kbd: 'PDF',
        run: () => dlBtn.click()
      });
    }

    if (!isExplorer) {
      actions.push({
        id: 'open-explorer',
        title: I18N.cmdOpenExplorer,
        sub: `${LANG_PREFIX}dossier-journalistes.html`,
        kbd: '↗',
        run: () => {
          window.location.href = LANG === 'fr' ? '/dossier-journalistes.html' : `${LANG_PREFIX}dossier-journalistes`;
        }
      });
    }

    actions.push({
      id: 'toggle-theme',
      title: I18N.cmdToggleTheme,
      sub: 'Light / Dark',
      kbd: '◐',
      run: () => {
        const btn = document.getElementById('btn-theme-toggle') || document.getElementById('btn-theme-toggle-dj');
        if (btn) btn.click();
      }
    });

    if (LANG !== 'fr') {
      actions.push({
        id: 'lang-fr',
        title: I18N.cmdSwitchLangFr,
        sub: 'Français (FR)',
        kbd: 'FR',
        run: () => switchPageLang('fr')
      });
    }
    if (LANG !== 'en') {
      actions.push({
        id: 'lang-en',
        title: I18N.cmdSwitchLangEn,
        sub: 'English (EN)',
        kbd: 'EN',
        run: () => switchPageLang('en')
      });
    }
    if (LANG !== 'es') {
      actions.push({
        id: 'lang-es',
        title: I18N.cmdSwitchLangEs,
        sub: 'Español (ES)',
        kbd: 'ES',
        run: () => switchPageLang('es')
      });
    }

    return actions;
  }

  function switchPageLang(targetLang) {
    const p = window.location.pathname || '';
    const basePage = p.includes('dossier-journalistes')
      ? 'dossier-journalistes'
      : (p.includes('lecteur') ? 'lecteur' : 'viewer');
    const dest = targetLang === 'fr'
      ? `/${basePage}.html`
      : `/${targetLang}/${basePage}.html`;
    window.location.href = dest + window.location.search + window.location.hash;
  }

  function openExhibitFromPalette(docPath, queryTerms = '') {
    const pathname = window.location.pathname || '';
    if (pathname.includes('dossier-journalistes')) {
      // Sélection par comparaison d'attribut (pas de interpolation de chaîne dans un sélecteur CSS),
      // pour éviter tout risque d'injection via docPath.
      const candidates = document.querySelectorAll('.drive-item');
      let item = null;
      for (const candidate of candidates) {
        if (candidate.getAttribute('data-fullpath') === docPath) {
          item = candidate;
          break;
        }
      }
      if (item) {
        const link = item.querySelector('.drive-item-name') || item;
        link.click();
        return;
      }
    }
    const cleanRel = resolveLocalFetchUrl(docPath).replace(/^\/+/, '');
    const isLecteur = pathname.includes('lecteur');
    const base = isLecteur
      ? (LANG === 'fr' ? '/lecteur.html' : `${LANG_PREFIX}lecteur.html`)
      : (LANG === 'fr' ? '/viewer.html' : `${LANG_PREFIX}viewer.html`);
    const u = new URL(base, window.location.origin);
    u.searchParams.set('file', cleanRel);
    if (queryTerms) u.searchParams.set('q', queryTerms);
    if (isLecteur) u.searchParams.set('mode', 'custom');
    window.location.href = u.pathname + u.search;
  }

  async function openCommandPalette() {
    // Si exécuté dans une iframe du dossier journalistes, déléguer au parent même-origine
    if (window.self !== window.top) {
      try {
        if (window.parent && window.parent.location.origin === window.location.origin && window.parent.WGProbatoryTools) {
          window.parent.WGProbatoryTools.openCommandPalette();
          return;
        }
      } catch (_) {}
    }

    ensureStylesInjected();
    let dlg = document.getElementById('wg-cmdk-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'wg-cmdk-dialog';
      dlg.className = 'wg-v3-dialog';
      dlg.setAttribute('aria-label', I18N.cmdkTitle);
      dlg.innerHTML = `
        <div class="wg-cmdk-search-row">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="1.75" aria-hidden="true" class="wg-icon" data-wg-icon="search" stroke-linecap="round" stroke-linejoin="round" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="wg-cmdk-input" type="search" role="combobox" aria-expanded="true" aria-controls="wg-cmdk-results" autocomplete="off" class="wg-cmdk-input" placeholder="${I18N.cmdkPlaceholder}">
          <button type="button" class="wg-v3-close-btn" id="wg-cmdk-close" aria-label="${I18N.close}">&times;</button>
        </div>
        <div id="wg-cmdk-results" role="listbox" class="wg-cmdk-list"></div>
        <div class="wg-cmdk-footer">
          <span>${I18N.cmdkHintNav}</span>
          <span>SEM-26-003 · ⌘K</span>
        </div>
      `;
      document.body.appendChild(dlg);
      dlg.querySelector('#wg-cmdk-close').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }

    const input = dlg.querySelector('#wg-cmdk-input');
    const listEl = dlg.querySelector('#wg-cmdk-results');
    let activeIdx = 0;
    let currentItems = [];
    let corpus = [];

    ensureOcrCorpus().then((loaded) => {
      corpus = loaded || [];
      if (dlg.open && input.value.trim().length > 0) renderResults();
    });

    function buildOcrSnippet(raw, terms) {
      const norm = normalizeSearchText(raw);
      let pos = -1;
      for (const t of terms) {
        const idx = norm.indexOf(t);
        if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx;
      }
      if (pos === -1) return '';
      const start = Math.max(0, pos - 36);
      const end = Math.min(raw.length, pos + 84);
      return (start > 0 ? '…' : '') + raw.slice(start, end).replace(/\s+/g, ' ').trim() + (end < raw.length ? '…' : '');
    }

    function renderResults() {
      const rawQ = input.value || '';
      const qNorm = normalizeSearchText(rawQ.trim());
      const terms = qNorm.split(/\s+/).filter(Boolean);

      const allActions = getContextualActions(rawQ);
      const matchedActions = terms.length === 0
        ? allActions
        : allActions.filter((a) => {
            const hay = normalizeSearchText(a.title + ' ' + (a.sub || '') + ' ' + (a.kbd || ''));
            return terms.every((t) => hay.includes(t));
          });

      const docItems = [];
      const seenPaths = new Set();

      // 1. DOM .drive-item si présents
      document.querySelectorAll('.drive-item[data-fullpath]').forEach((el) => {
        const fp = el.getAttribute('data-fullpath') || '';
        if (!fp || seenPaths.has(fp)) return;
        const nameEl = el.querySelector('.drive-item-name');
        const label = (nameEl ? nameEl.textContent : fp).trim();
        const hay = normalizeSearchText(label + ' ' + fp);
        if (terms.length === 0 ? docItems.length < 8 : terms.every((t) => hay.includes(t))) {
          seenPaths.add(fp);
          docItems.push({
            id: 'doc:' + fp,
            title: label,
            sub: fp,
            kbd: fp.split('.').pop().toUpperCase(),
            run: () => openExhibitFromPalette(fp, rawQ.trim())
          });
        }
      });

      // 2. Corpus OCR plein texte (/data/dossier-search-index.json)
      if (corpus.length > 0 && (terms.length > 0 || docItems.length === 0)) {
        for (const entry of corpus) {
          if (seenPaths.has(entry.path)) continue;
          if (terms.length === 0) {
            if (docItems.length >= 10) break;
            seenPaths.add(entry.path);
            docItems.push({
              id: 'ocr:' + entry.path,
              title: entry.title,
              sub: entry.path,
              kbd: 'PDF',
              run: () => openExhibitFromPalette(entry.path, '')
            });
          } else if (terms.every((t) => entry.norm.includes(t))) {
            seenPaths.add(entry.path);
            const snippet = buildOcrSnippet(entry.raw, terms);
            docItems.push({
              id: 'ocr:' + entry.path,
              title: entry.title,
              sub: snippet || entry.path,
              kbd: 'OCR',
              run: () => openExhibitFromPalette(entry.path, rawQ.trim())
            });
            if (docItems.length >= 18) break;
          }
        }
      }

      currentItems = [...matchedActions, ...docItems.slice(0, 18)];
      if (activeIdx >= currentItems.length) activeIdx = 0;

      listEl.innerHTML = '';
      if (currentItems.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:20px;text-align:center;font-size:13px;color:#64748b;';
        empty.textContent = I18N.cmdkEmpty;
        listEl.appendChild(empty);
        return;
      }

      let idxCounter = 0;
      const appendGroup = (label, arr) => {
        if (arr.length === 0) return;
        const sec = document.createElement('div');
        sec.className = 'wg-cmdk-section-label';
        sec.textContent = label;
        listEl.appendChild(sec);
        for (const item of arr) {
          const itemIndex = idxCounter++;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.role = 'option';
          btn.className = 'wg-cmdk-item' + (itemIndex === activeIdx ? ' active' : '');
          btn.setAttribute('aria-selected', itemIndex === activeIdx ? 'true' : 'false');
          const mainDiv = document.createElement('div');
          mainDiv.className = 'wg-cmdk-item-main';
          const tSpan = document.createElement('span');
          tSpan.className = 'wg-cmdk-item-title';
          tSpan.textContent = item.title;
          const sSpan = document.createElement('span');
          sSpan.className = 'wg-cmdk-item-sub';
          sSpan.textContent = item.sub || '';
          mainDiv.appendChild(tSpan);
          if (item.sub) mainDiv.appendChild(sSpan);
          btn.appendChild(mainDiv);
          if (item.kbd) {
            const kbd = document.createElement('span');
            kbd.className = 'wg-cmdk-kbd';
            kbd.textContent = item.kbd;
            btn.appendChild(kbd);
          }
          btn.addEventListener('mouseenter', () => {
            activeIdx = itemIndex;
            syncActiveVisual();
          });
          btn.addEventListener('click', () => {
            dlg.close();
            item.run();
          });
          listEl.appendChild(btn);
        }
      };

      appendGroup(I18N.cmdkSectionActions, matchedActions);
      appendGroup(I18N.cmdkSectionDocs, docItems.slice(0, 18));
    }

    function syncActiveVisual() {
      const buttons = listEl.querySelectorAll('.wg-cmdk-item');
      buttons.forEach((b, i) => {
        const isAct = i === activeIdx;
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        if (isAct) b.scrollIntoView({ block: 'nearest' });
      });
    }

    input.oninput = () => {
      activeIdx = 0;
      renderResults();
    };

    input.onkeydown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentItems.length > 0) {
          activeIdx = (activeIdx + 1) % currentItems.length;
          syncActiveVisual();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentItems.length > 0) {
          activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
          syncActiveVisual();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = currentItems[activeIdx];
        if (chosen) {
          dlg.close();
          chosen.run();
        }
      }
    };

    input.value = '';
    activeIdx = 0;
    renderResults();
    if (!dlg.open && typeof dlg.showModal === 'function') {
      dlg.showModal();
    }
    setTimeout(() => input.focus(), 30);
  }

  // Raccourci global Cmd+K / Ctrl+K + liaison automatique des déclencheurs UI
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      e.stopPropagation();
      openCommandPalette();
    }
  }, true);

  function bindAutoTriggers() {
    ensureStylesInjected();
    document.querySelectorAll('#btn-cmd-palette, [data-wg-cmdk]').forEach((btn) => {
      if (btn._wgCmdkBound) return;
      btn._wgCmdkBound = true;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openCommandPalette();
      });
    });

    document.querySelectorAll('.viewer-integrity-badge').forEach((badge) => {
      if (badge._wgShaBound) return;
      badge._wgShaBound = true;
      badge.setAttribute('role', 'button');
      badge.setAttribute('tabindex', '0');
      const activate = () => {
        const ctx = typeof customContextProvider === 'function' ? (customContextProvider() || {}) : {};
        const file = ctx.currentFile || new URLSearchParams(window.location.search).get('file') || 'assets/docs/89-pp_fr.pdf';
        openSha256Inspector(file, { getRawBytes: ctx.getRawBytes, expectedSha256: ctx.expectedSha256 });
      };
      badge.addEventListener('click', activate);
      badge.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindAutoTriggers);
  } else {
    bindAutoTriggers();
  }

  window.WGVaultCrypto = {
    WG_CIPHER_V1_PREFIX,
    WG_CIPHER_V2_PREFIX,
    PBKDF2_V2_ITERATIONS,
    assessPasswordStrength,
    inspectWgEnvelope,
    encryptVaultPayload,
    decryptVaultPayload,
    openExportPasswordDialog,
    openDecryptPasswordDialog
  };

  window.WGProbatoryTools = {
    LANG,
    I18N,
    verifyLiveSha256,
    updateIntegrityBadges,
    openSha256Inspector,
    buildDeepLink,
    formatAcademicCitation,
    openCitationModal,
    extractUrlDeepLinkQuery,
    detectCounterpartDoc,
    openCommandPalette,
    registerReaderContext,
    bindAutoTriggers,
    showQuickToast
  };
})();
