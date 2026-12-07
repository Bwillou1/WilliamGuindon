/**
 * EmbedPDF Integration Controller — William Guindon (williamguindon.me)
 * Moteur moderne WebAssembly PDFium pour la lecture haute fidélité
 */
import EmbedPDF from '../vendor/embedpdf/embedpdf.js';

(function () {
  'use strict';

  const VIEWER_UI_LANG = (() => {
    const htmlLang = ((document.documentElement && document.documentElement.lang) || '').toLowerCase();
    const path = (window.location && window.location.pathname) || '';
    if (htmlLang.startsWith('en') || path === '/en' || path.startsWith('/en/')) return 'en';
    if (htmlLang.startsWith('es') || path === '/es' || path.startsWith('/es/')) return 'es';
    return 'fr';
  })();

  const VIEWER_L10N = {
    fr: {
      trashTitle: 'Supprimer la sélection (Corbeille)',
      eraserTitle: 'Gomme (cliquez sur une annotation pour la supprimer)',
      copied: 'Copié !',
      copyHash: 'Copier SHA-256',
      copy: 'Copier',
      linkCopied: 'Lien copié !',
      copyShareLink: 'Copier le lien avec attribution',
      copyTranslation: 'Copier la traduction'
    },
    en: {
      trashTitle: 'Delete selected annotation (Trash)',
      eraserTitle: 'Eraser (click an annotation to delete it)',
      copied: 'Copied!',
      copyHash: 'Copy SHA-256',
      copy: 'Copy',
      linkCopied: 'Link copied!',
      copyShareLink: 'Copy link with attribution',
      copyTranslation: 'Copy translation'
    },
    es: {
      trashTitle: 'Eliminar selección (Papelera)',
      eraserTitle: 'Borrador (haga clic en una anotación para eliminarla)',
      copied: '¡Copiado!',
      copyHash: 'Copiar SHA-256',
      copy: 'Copiar',
      linkCopied: '¡Enlace copiado!',
      copyShareLink: 'Copiar enlace con atribución',
      copyTranslation: 'Copiar traducción'
    }
  }[VIEWER_UI_LANG];

  // Catalogue officiel des pièces documentaires
  const DOCS_CATALOG = {
    'notification-cce-89pp-25-novembre-2026': {
      title: "Notification du Secrétariat CCE rejetant l'exception du Canada (25 novembre 2026)",
      file: "assets/docs/89-pp_fr.pdf",
      badge: "SEM-26-003 · Décision CCE (89/PP · 13 p.)",
      date: "25 novembre 2026",
      pages: 13,
      type: "Notification officielle (Art. 24.27(4)(a) ACEUM)",
      sha256: "4e28047af518df575a53890c09d68d5f5715a341576f5d7a401ae5de063f9b50",
      author: "Secrétariat de la CCE (Paolo Solano, Directeur des affaires juridiques)",
      citation: "Secrétariat de la CCE. (2026). Notification à l'Auteur et au Conseil concernant des procédures notifiées par le Canada en vertu de l'article 24.27(4)(a) de l'Accord Canada–États-Unis–Mexique (A24.27(2)(3)/SEM/26-003/89/PP, 25 novembre 2026). Montréal : CCE.",
      license: "Document public officiel CCE (Distribution : Générale)",
      isOriginalWork: false
    },
    'notification-cce-89pp-25-novembre-2026-en': {
      title: "CEC Secretariat Notification dismissing Canada's pending-proceeding claim (25 November 2026)",
      file: "assets/docs/89-pp_en.pdf",
      badge: "SEM-26-003 · CEC Determination (89/PP · 12 pp.)",
      date: "25 November 2026",
      pages: 12,
      type: "Official Notification (Art. 24.27(4)(a) CUSMA)",
      sha256: "e79ebd5b680019e72c20f363cd1e48a2e3f41c580ad2df3723ab232d9e5e5456",
      author: "CEC Secretariat (Paolo Solano, Director, Legal Affairs and SEM)",
      citation: "CEC Secretariat. (2026). Notification to the Submitters and to Council regarding proceedings notified by Canada under Article 24.27(2) and (3) of the Canada–United States–Mexico Agreement (A24.27(2)(3)/SEM/26-003/89/PP, 25 November 2026). Montreal: CEC.",
      license: "Official CEC Public Record Document (Distribution: General)",
      isOriginalWork: false
    },
    'observations-reponse-canada-17-octobre-2026': {
      title: "Observations de l'auteur sur la réponse du Canada (17 octobre 2026)",
      file: "assets/docs/observations-reponse-canada-sem26003.pdf",
      badge: "SEM-26-003 · Observations citoyennes (17 oct. 2026)",
      date: "17 octobre 2026",
      pages: 3,
      type: "Observations formelles de l'auteur (Art. 24.28 ACEUM)",
      sha256: "b6f045810fdcf995acf5a6b5775cbaace353ba7f7eb3007003c0692a4e281da7",
      author: "William Tristan Logan Théo Guindon (Auteur SEM-26-003)",
      citation: "Guindon, W. (2026). Communication SEM-26-003 (Enfouissement de matières dangereuses à Blainville) — Observations sur la demande de fermeture ou de report formulée dans la réponse du Canada du 16 octobre 2026. Blainville : Secrétariat de la CCE.",
      license: "Document officiel déposé auprès de la CCE (CC BY-NC-ND 4.0)",
      isOriginalWork: true
    },
    'reponse-canada-16-octobre-2026': {
      title: "Réponse officielle du gouvernement du Canada (16 octobre 2026)",
      file: "assets/docs/72-rsp_fr.pdf",
      badge: "SEM-26-003 · Réponse du Canada (72-RSP)",
      date: "16 octobre 2026",
      pages: 2,
      type: "Réponse de la Partie (Art. 24.27(4) ACEUM)",
      sha256: "31ce88255e51b47118532da9e121f52d550ca421f583ebfa20a57cd8b6f0f5e2",
      author: "Sanchez,Amenemhet (ECCC) — Pour le gouvernement du Canada",
      citation: "Gouvernement du Canada. (2026). Réponse de la Partie à la communication SEM-26-003 (Enfouissement de matières dangereuses à Blainville) en vertu de l'article 24.27(4) de l'ACEUM. Ottawa / Montréal.",
      license: "Document officiel déposé auprès de la CCE (Domaine public probatoire)",
      isOriginalWork: false
    },
    'accuse-reception-cce-16-octobre-2026': {
      title: "Accusé de réception du Secrétariat CCE (16 octobre 2026)",
      file: "assets/docs/73-rec_fr.pdf",
      badge: "SEM-26-003 · Greffe CCE (73-REC)",
      date: "16 octobre 2026",
      pages: 1,
      type: "Accusé de réception officiel du greffe",
      sha256: "c7a7498caab9176aa8b80367dedf4b6471dfff26236f4f76ff0d89209f2a7432",
      author: "Secrétariat de la CCE (Paolo Solano)",
      citation: "Secrétariat de la CCE. (2026). Accusé de réception de la réponse du Canada en vertu de l'article 24.27(4) de l'ACEUM (Dossier SEM-26-003). Montréal : CCE.",
      license: "Document officiel du greffe de la CCE (Domaine public probatoire)",
      isOriginalWork: false
    },
    'petition-546-bvg-cedd': {
      title: "Pétition environnementale no 0546 (CEDD / BVG) & Accusé officiel",
      file: "assets/docs/petition-546-cedd-bvg.pdf",
      badge: "Pétition 0546 · CEDD / BVG",
      date: "13 juillet 2026",
      pages: 7,
      type: "Pétition environnementale statutaire (art. 22)",
      sha256: "4f84c0e44495257dbe3b0756bbc8c224b6952cb2ef343b1b53d44051da9dd243",
      author: "William Guindon (pétitionnaire) / BVG",
      citation: "Guindon, W. & BVG. (2026). Pétition environnementale no 0546 : Application des lois environnementales fédérales au site Stablex à Blainville. Ottawa : BVG.",
      license: "Document officiel déposé en vertu de l'art. 22 de la Loi sur le vérificateur général",
      isOriginalWork: true
    },
    'lettre-reponse-signee-eccc-0546': {
      title: "Lettre signée de la ministre d'ECCC (Julie Dabrusin) — Pétition 0546 (10 nov. 2026)",
      file: "assets/docs/petition-546/lettre-reponse-signee-eccc-min-334658.pdf",
      badge: "Pétition 0546 · Lettre ministérielle ECCC (MIN-334658)",
      date: "10 novembre 2026",
      pages: 2,
      type: "Lettre officielle signée (art. 22 LVG)",
      sha256: "b861b65127e1410e5252c232aba08685b98979209fca4a1e1380375038b5b369",
      author: "L'honorable Julie Dabrusin, C.P., députée (Ministre d'ECCC)",
      citation: "Environnement et Changement climatique Canada (ECCC). (2026). Lettre de transmission signée en réponse à la pétition environnementale no 0546 (Réf. MIN-334658, 10 novembre 2026). Ottawa.",
      license: "Document public officiel fédéral (Loi sur le vérificateur général, art. 22)",
      isOriginalWork: false
    },
    'reponse-eccc-petition-0546': {
      title: "Réponse détaillée d'ECCC à la pétition no 0546 (Questions 1–10 et 21–24)",
      file: "assets/docs/petition-546/reponse-eccc-petition-0546-min-334658.pdf",
      badge: "Pétition 0546 · Réponses ECCC (10 nov. 2026)",
      date: "10 novembre 2026",
      pages: 6,
      type: "Réponse ministérielle statutaire (art. 22 LVG)",
      sha256: "d1144562b27f7e9701bf799650c8f6cf70fb8a8dfe9f55bb48a86a892ff7b6e6",
      author: "Environnement et Changement climatique Canada (ECCC)",
      citation: "Environnement et Changement climatique Canada (ECCC). (2026). Réponse ministérielle aux questions 1 à 10 et 21 à 24 de la pétition environnementale no 0546 concernant Stablex et la Grande Tourbière de Blainville (10 novembre 2026). Ottawa.",
      license: "Document public officiel fédéral (Loi sur le vérificateur général, art. 22)",
      isOriginalWork: false
    },
    'reponse-mpo-petition-0546': {
      title: "Lettre signée & Réponse complète du MPO à la pétition no 0546 (FR/EN)",
      file: "assets/docs/petition-546/reponse-mpo-petition-0546-10nov2026.pdf",
      badge: "Pétition 0546 · Réponses MPO / DFO (10 nov. 2026)",
      date: "10 novembre 2026",
      pages: 10,
      type: "Réponse ministérielle statutaire bilingue (art. 22 LVG)",
      sha256: "3c7f3b326b6430d3ffae23d999347be063ff65813422cf641577fd1ca93c8e8f",
      author: "L'honorable Joanne Thompson, C.P., députée (Ministre des Pêches / MPO)",
      citation: "Pêches et Océans Canada (MPO / DFO). (2026). Lettre signée et réponse ministérielle aux questions de la pétition environnementale no 0546 concernant Stablex et la Loi sur les pêches (10 novembre 2026). Ottawa.",
      license: "Document public officiel fédéral (Loi sur le vérificateur général, art. 22)",
      isOriginalWork: false
    },
    'accuse-reception-eccc-0546': {
      title: "Accusé de réception officiel d'ECCC — Pétition 0546 (20 juillet 2026)",
      file: "assets/docs/petition-546/accuse-reception-eccc-min-334658.pdf",
      badge: "Pétition 0546 · Accusé ECCC (MIN-334658)",
      date: "20 juillet 2026",
      pages: 1,
      type: "Accusé de réception ministériel",
      sha256: "5c882f1ff0ec4e1cb0f2d45c6697204a1544ce1fbf100f481fe7f35c0432d599",
      author: "Lisa St-Amour (Correspondance de la direction, ECCC)",
      citation: "Environnement et Changement climatique Canada (ECCC). (2026). Accusé de réception de la pétition environnementale no 0546 (MIN-334658, 20 juillet 2026). Ottawa.",
      license: "Document public officiel fédéral",
      isOriginalWork: false
    },
    'accuse-reception-mpo-0546': {
      title: "Accusé de réception officiel du MPO — Pétition 0546 (22 juillet 2026)",
      file: "assets/docs/petition-546/accuse-reception-mpo-2026-001-02117.pdf",
      badge: "Pétition 0546 · Accusé MPO (2026-001-02117)",
      date: "22 juillet 2026",
      pages: 1,
      type: "Accusé de réception ministériel signé",
      sha256: "661838d6a3e99448ad378f93f880a76506af67a7376dbf1f5d3212ed74b88c71",
      author: "L'honorable Joanne Thompson, C.P., députée (Ministre des Pêches / MPO)",
      citation: "Pêches et Océans Canada (MPO). (2026). Accusé de réception de la pétition environnementale no 0546 (Réf. 2026-001-02117, 22 juillet 2026). Ottawa.",
      license: "Document public officiel fédéral",
      isOriginalWork: false
    },
    'observations-complementaires-10-nov-2026': {
      title: "Observations complémentaires de l'auteur & Annexes 1 à 3 — SEM-26-003 (10 nov. 2026)",
      file: "assets/docs/petition-546/observations-complementaires-sem-26-003-10nov2026.pdf",
      badge: "SEM-26-003 · Observations & Annexes 1–3 (35 p.)",
      date: "10 novembre 2026",
      pages: 35,
      type: "Mémoire complémentaire art. 24.28(1) ACEUM & Annexes",
      sha256: "60fd8d85ccc9d916f87e9584ecfaacbe8c5dbdfbf5dd92e9200215becb56c091",
      author: "William Guindon",
      citation: "Guindon, W. (2026). Observations complémentaires de l'auteur à la suite des réponses à la pétition environnementale no 0546 et annexes 1 à 3 (Communication SEM-26-003, 10 novembre 2026). Montréal : CCE.",
      license: "Creative Commons CC BY-NC-ND 4.0 International",
      isOriginalWork: true
    },
    'dossier-atip-sem-26-003': {
      title: "Annexe 3 — Dossier de preuves ATIP, lobbying et extraits CCE (SEM-26-003)",
      file: "assets/docs/petition-546/dossier-atip-sem-26-003-can-int.pdf",
      badge: "SEM-26-003 · Annexe 3 · Dossier ATIP (7 p.)",
      date: "10 novembre 2026",
      pages: 7,
      type: "Pièces internes ECCC (ATIP), Registre de lobbying & CCE",
      sha256: "c36cb2c5a141edaae6e13ad258a8094fe68a196cbb349b58cf502ba5e14ee251",
      author: "ECCC (ATIP) / Commissariat au lobbying / Secrétariat CCE (compilé par W. Guindon)",
      citation: "Guindon, W. (comp.). (2026). Dossier de preuves — Annexe 3 : Documents internes d'ECCC obtenus par accès à l'information, registre de lobbying et extraits CCE (SEM-26-003, 10 novembre 2026).",
      license: "Documents publics officiels / Compilation CC BY-NC-ND 4.0",
      isOriginalWork: true
    },
    'index-detaille-petition-0546': {
      title: "Index détaillé et synthèse de concordance — Pétition 0546 & SEM-26-003",
      file: "assets/docs/petition-546/index-detaille-petition-0546-sem-26-003.pdf",
      badge: "Pétition 0546 · Index de concordance (3 p.)",
      date: "10 novembre 2026",
      pages: 3,
      type: "Index documentaire et synthèse question par question",
      sha256: "616024317e35793e7e2ead1de1f17a2d29cbf8402d650ef4c62d47b440ba8a4b",
      author: "William Guindon",
      citation: "Guindon, W. (2026). Index détaillé et synthèse de concordance : Réponses fédérales à la pétition environnementale no 0546 et communication SEM-26-003 (10 novembre 2026).",
      license: "Creative Commons CC BY-NC-ND 4.0 International",
      isOriginalWork: true
    },
    'decision-17-aout-2026': {
      title: "Détermination positive du Secrétariat CCE (17 août 2026)",
      file: "assets/docs/26-2-det2_fr.pdf",
      badge: "SEM-26-003 · CCE / ACEUM",
      date: "17 août 2026",
      pages: 28,
      type: "Décision officielle (Art. 24.27(2) et (3))",
      sha256: "33dc8c088e6b9d24b8c8f2ca45b279a7ac4dd2ab15e83c19b3af76e93715e59c",
      author: "Secrétariat de la CCE",
      citation: "Secrétariat de la CCE. (2026). Détermination en vertu des paragraphes 24.27(2) et (3) de l'ACEUM concernant la communication SEM-26-003. Montréal : CCE.",
      license: "Document public officiel CCE (Art. 24.27 de l'ACEUM)",
      isOriginalWork: false
    },
    'soumission-16-juillet-2026': {
      title: "Communication révisée SEM-26-003 (16 juillet 2026)",
      file: "assets/docs/26-3-rsub_fr_redacted.pdf",
      badge: "SEM-26-003 · Soumission Citoyenne",
      date: "16 juillet 2026",
      pages: 15,
      type: "Communication formelle (15 pages)",
      sha256: "d8aade13059b957f7bc6dde13a73b4e996871d95907af1ee42b4f7137b773710",
      author: "William Guindon",
      citation: "Guindon, W. (2026). Soumission révisée SEM-26-003 : Protection de la Grande Tourbière de Blainville et conformité environnementale ACEUM (Art. 24.27). Montréal : CCE.",
      license: "Creative Commons CC BY-NC-ND 4.0 International",
      isOriginalWork: true
    },
    'decision-3-juin-2026': {
      title: "Décision préliminaire du Secrétariat CCE (3 juin 2026)",
      file: "assets/docs/26-3-det_fr.pdf",
      badge: "SEM-26-003 · CCE / ACEUM",
      date: "3 juin 2026",
      pages: 17,
      type: "Décision d'examen initial",
      sha256: "8f8998becc91e8398852a048a5472d498dd888e79874265fe86aa387422aad5b",
      author: "Secrétariat de la CCE",
      citation: "Secrétariat de la CCE. (2026). Détermination préliminaire SEM-26-003 en vertu de l'article 24.27(1). Montréal : CCE.",
      license: "Document public officiel CCE (Art. 24.27 de l'ACEUM)",
      isOriginalWork: false
    },
    'onu-mai-2026': {
      title: "Déposition formelle à l'ONU (Mai 2026)",
      file: "assets/docs/26-3-formal-deposition-and-urgent-appeal.pdf",
      badge: "ONU · Droits Humains",
      date: "Mai 2026",
      pages: 14,
      type: "Mémoire au Rapporteur spécial",
      sha256: "db8818c7668e85efa4e977f5a7a3478f811933fbc20562b22c92fdc193b9767f",
      author: "William Guindon",
      citation: "Guindon, W. (2026). Urgent Appeal and Formal Deposition: Environmental and human rights violations regarding toxic waste expansion in Blainville. Genève : HCDH / ONU.",
      license: "Déposition officielle soumise aux procédures spéciales de l'ONU",
      isOriginalWork: true
    }
  };

  // Liste blanche stricte des documents consultables
  const ALLOWED_DOCS = [
    'assets/docs/89-pp_fr.pdf',
    'assets/docs/89-pp_en.pdf',
    'assets/docs/observations-reponse-canada-sem26003.pdf',
    'assets/docs/72-rsp_fr.pdf',
    'assets/docs/72-rsp_en.pdf',
    'assets/docs/73-rec_fr.pdf',
    'assets/docs/73-rec_en.pdf',
    'assets/docs/petition-546-cedd-bvg.pdf',
    'assets/docs/petition-546/lettre-reponse-signee-eccc-min-334658.pdf',
    'assets/docs/petition-546/reponse-eccc-petition-0546-min-334658.pdf',
    'assets/docs/petition-546/reponse-mpo-petition-0546-10nov2026.pdf',
    'assets/docs/petition-546/accuse-reception-eccc-min-334658.pdf',
    'assets/docs/petition-546/accuse-reception-mpo-2026-001-02117.pdf',
    'assets/docs/petition-546/observations-complementaires-sem-26-003-10nov2026.pdf',
    'assets/docs/petition-546/dossier-atip-sem-26-003-can-int.pdf',
    'assets/docs/petition-546/index-detaille-petition-0546-sem-26-003.pdf',
    'assets/docs/26-2-det2_fr.pdf',
    'assets/docs/26-2-det2_en.pdf',
    'assets/docs/26-3-det_fr.pdf',
    'assets/docs/26-3-rsub_fr_redacted.pdf',
    'assets/docs/26-3-rsub_fr_clean.pdf',
    'assets/docs/26-3-rsub_en.pdf',
    'assets/docs/26-3-rsub_es.pdf',
    'assets/docs/request-terminate-defer-canada-sem26003-en.pdf',
    'assets/docs/declaration-appui-manfred-liebel-e7834.pdf',
    'assets/docs/26-3-formal-deposition-and-urgent-appeal.pdf',
    'assets/docs/26-1-sub_fr.pdf',
    'assets/docs/avis-juridique-protection-tourbiere.pdf',
    'assets/docs/recours-cour-superieure-blainville.pdf',
    'assets/docs/demo/demo-piece-intacte.pdf',
    'assets/docs/demo/demo-piece-alteree.pdf'
  ];

  function encodeLocalDocPath(relPath) {
    const clean = String(relPath || '').replace(/^(\.\/|\/)+/, '').normalize('NFC');
    return clean.split('/').map(seg => {
      let rawSeg = seg;
      try { rawSeg = decodeURIComponent(seg); } catch (_) {}
      return encodeURIComponent(rawSeg.normalize('NFC')).replace(/\(/g, '%28').replace(/\)/g, '%29');
    }).join('/');
  }

  function getSafeDocUrl(rawUrl) {
    const DEFAULT_DOC = 'assets/docs/89-pp_fr.pdf';
    if (!rawUrl || typeof rawUrl !== 'string') return DEFAULT_DOC;
    let clean = rawUrl.trim().normalize('NFC');
    if (clean.startsWith('blob:')) {
      return clean;
    }
    const isDossierSubfile = clean.includes('00_DOSSIER_POUR_JOURNALISTES_BIFFE/');
    // Mappage instantané des pièces phares hébergées localement sur williamguindon.me
    if (!isDossierSubfile && clean.includes('26-3-rsub_fr_redacted')) {
      return 'assets/docs/26-3-rsub_fr_redacted.pdf';
    }
    if (!isDossierSubfile && (clean.includes('26-2-det2_fr') || clean.includes('26-3-det2_fr') || clean.includes('62-DET2_fr'))) {
      return 'assets/docs/26-2-det2_fr.pdf';
    }
    if (!isDossierSubfile && clean.includes('26-3-det_fr')) {
      return 'assets/docs/26-3-det_fr.pdf';
    }
    if (!isDossierSubfile && clean.includes('formal-deposition')) {
      return 'assets/docs/26-3-formal-deposition-and-urgent-appeal.pdf';
    }
    if (!isDossierSubfile && !clean.includes('petition-546/') && (clean.includes('petition-546-cedd-bvg') || clean.includes('Lettre_CEDD_au_petitionnaire'))) {
      return 'assets/docs/petition-546-cedd-bvg.pdf';
    }
    if (!isDossierSubfile && clean.includes('declaration-appui-manfred-liebel')) {
      return 'assets/docs/declaration-appui-manfred-liebel-e7834.pdf';
    }
    try {
      if (clean.startsWith('http://') || clean.startsWith('https://')) {
        const parsed = new URL(clean, window.location.origin);
        if (parsed.origin === window.location.origin) {
          clean = decodeURIComponent(parsed.pathname).normalize('NFC');
        } else if (parsed.protocol === 'https:' && (parsed.hostname === 'archive.org' || parsed.hostname.endsWith('.archive.org'))) {
          const decodedPath = decodeURIComponent(parsed.pathname).normalize('NFC');
          const idx = decodedPath.indexOf('00_DOSSIER_POUR_JOURNALISTES_BIFFE/');
          if (idx !== -1) {
            const sub = decodedPath.substring(idx);
            if (!sub.includes('..') && !sub.includes('\\')) {
              return ('assets/docs/' + sub).normalize('NFC');
            }
          }
          let pathname = parsed.pathname;
          if (pathname.startsWith('/cors/')) {
            pathname = '/download/' + pathname.substring(6);
          }
          return `https://archive.org${pathname}${parsed.search}`;
        } else {
          return DEFAULT_DOC;
        }
      }
    } catch (_) {
      return DEFAULT_DOC;
    }
    let decodedClean = clean;
    try { decodedClean = decodeURIComponent(clean); } catch (_) {}
    const cleanRel = decodedClean.replace(/^(\.\/|\/)+/, '').normalize('NFC');
    if (cleanRel.includes('..') || cleanRel.includes('\\') || cleanRel.includes('://')) {
      return DEFAULT_DOC;
    }
    if (ALLOWED_DOCS.includes(cleanRel)) return cleanRel;
    // Vérification des chemins de documentation officielle (PDF) et dossiers de pièces
    if (cleanRel.startsWith('assets/docs/') && cleanRel.toLowerCase().endsWith('.pdf')) {
      return cleanRel;
    }
    if (cleanRel.startsWith('assets/docs/00_DOSSIER_POUR_JOURNALISTES_BIFFE/') && /\.(?:pdf|png|jpe?g|webp|svg|csv|kml|geojson)$/i.test(cleanRel)) {
      return cleanRel;
    }
    // Fichiers images locaux autorisés
    if (/^assets\/(?:media|docs|uploads|img)\/.*\.(?:jpe?g|png|webp|svg)$/i.test(cleanRel)) {
      return cleanRel;
    }
    return DEFAULT_DOC;
  }

  function getSafeLocalDocUrl(rawUrl) {
    const DEFAULT_DOC = '/assets/docs/89-pp_fr.pdf';
    const safe = getSafeDocUrl(rawUrl);
    if (!safe || typeof safe !== 'string') return DEFAULT_DOC;
    let clean = safe.trim();
    try {
      if (clean.startsWith('http://') || clean.startsWith('https://')) {
        const parsed = new URL(clean, window.location.origin);
        if (parsed.origin === window.location.origin) {
          clean = parsed.pathname;
        } else if (parsed.protocol === 'https:' && (parsed.hostname === 'ia601409.us.archive.org' || parsed.hostname === 'archive.org' || parsed.hostname.endsWith('.archive.org'))) {
          if (/^https:\/\/ia601409\.us\.archive\.org\/[a-zA-Z0-9_\-\.\/ %()]+\.pdf$/i.test(clean) && !clean.includes('..')) {
            return clean;
          }
        }
      }
    } catch (_) {}

    if (clean.startsWith('assets/')) clean = '/' + clean;
    if (/^\/assets\/(?:docs|media|uploads|img)\/[a-zA-Z0-9_\-\.\/ %()]+\.(?:pdf|png|jpe?g|webp|svg|gif|bmp|tiff?)$/i.test(clean) && !clean.includes('..') && !clean.includes('\\')) {
      return clean;
    }
    return DEFAULT_DOC;
  }

  // Éléments du DOM
  const dom = {
    docSelect: document.getElementById('viewer-doc-select'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    btnTranslateDoc: document.getElementById('btn-translate-doc'),
    btnDownload: document.getElementById('btn-download'),
    container: document.getElementById('embedpdf-container'),
    translateDialog: document.getElementById('embedpdf-translate-dialog'),
    translateStatus: document.getElementById('embedpdf-translate-status'),
    translateOutput: document.getElementById('embedpdf-translate-output'),
    selectTranslateLang: document.getElementById('select-embedpdf-translate-lang'),
    btnTranslateAction: document.getElementById('btn-embedpdf-do-translate'),
    btnTranslateCopy: document.getElementById('btn-embedpdf-copy-translate'),
    btnTranslateClose: document.getElementById('btn-embedpdf-translate-close'),
    licenseDialog: document.getElementById('license-download-dialog'),
    btnLicenseClose: document.getElementById('btn-license-dialog-close'),
    btnConfirmDownload: document.getElementById('btn-confirm-download'),
    btnDownloadWatermarked: document.getElementById('btn-download-watermarked'),
    btnExportBibtex: document.getElementById('btn-export-bibtex'),
    btnExportRis: document.getElementById('btn-export-ris'),
    licenseCheckbox: document.getElementById('license-checkbox'),
    btnCopyShareLink: document.getElementById('btn-copy-share-link'),
    btnCopyHash: document.getElementById('btn-copy-hash'),
    btnCopyCitation: document.getElementById('btn-copy-citation'),
    licenseTitle: document.getElementById('license-doc-title'),
    licenseMeta: document.getElementById('license-doc-meta'),
    licenseHash: document.getElementById('license-doc-hash'),
    licenseCitation: document.getElementById('license-citation-text'),
    licenseBadgePill: document.getElementById('license-badge-pill'),
    btnAbout: document.getElementById('btn-viewer-about'),
    aboutDialog: document.getElementById('viewer-about-dialog'),
    btnAboutClose: document.getElementById('btn-viewer-about-close'),
    btnAboutOk: document.getElementById('btn-viewer-about-ok'),
    btnDocDark: document.getElementById('btn-doc-dark-toggle'),
    bilingualBox: document.getElementById('embedpdf-bilingual-box'),
    btnOpenOfficialEnglish: document.getElementById('btn-open-official-english'),
    btnFullDocTranslateExternal: document.getElementById('btn-full-doc-translate-external'),
    btnGoogleTranslateWeb: document.getElementById('btn-google-translate-web'),
    btnDeeplTranslateWeb: document.getElementById('btn-deepl-translate-web'),
    translateDocLabel: document.getElementById('embedpdf-translate-doc-label'),
    textToTranslate: document.getElementById('embedpdf-text-to-translate'),
    btnUseSelection: document.getElementById('btn-use-selection'),
    btnSwitchToPageTranslation: document.getElementById('btn-switch-to-page-translation')
  };

  const BILINGUAL_PAIRS = {
    'assets/docs/72-rsp_fr.pdf': 'assets/docs/72-rsp_en.pdf',
    'assets/docs/72-rsp_en.pdf': 'assets/docs/72-rsp_fr.pdf',
    'assets/docs/73-rec_fr.pdf': 'assets/docs/73-rec_en.pdf',
    'assets/docs/73-rec_en.pdf': 'assets/docs/73-rec_fr.pdf',
    'assets/docs/89-pp_fr.pdf': 'assets/docs/89-pp_en.pdf',
    'assets/docs/89-pp_en.pdf': 'assets/docs/89-pp_fr.pdf'
  };

  const DOCS_TRANSLATIONS = {
    'assets/docs/89-pp_fr.pdf': {
      en: "CEC Secretariat (2026). Notification to the Submitter and the Council regarding proceedings notified by Canada pursuant to Article 24.27(4)(a) of CUSMA (A24.27(2)(3)/SEM/26-003/89/PP, November 25, 2026, 13 pages, signed by Paolo Solano).\n\nSummary:\nThe CEC Secretariat rules that OAG Environmental Petition No. 0546 is not a pending judicial or administrative proceeding under CUSMA Article 24.27(4)(a) (it was initiated by the Submitter, non-binding, and already concluded on November 10, 2026). Noting that the 60-day treaty deadline has already expired, the Secretariat requests Canada to submit the remainder of its response on the merits (Art. 24.27(4)(b)) without delay, subject to public transparency under ECA Article 16.",
      es: "Secretariado de la CCA (2026). Notificación al Peticionario y al Consejo relativa a los procedimientos notificados por Canadá conforme al Artículo 24.27(4)(a) del T-MEC (A24.27(2)(3)/SEM/26-003/89/PP, 25 de noviembre de 2026, 13 páginas, firmada por Paolo Solano).\n\nResumen:\nEl Secretariado determina que la Petición Ambiental n.º 0546 (BVG) no constituye un procedimiento judicial o administrativo pendiente bajo el art. 24.27(4)(a) del T-MEC (ya concluyó el 10 de noviembre de 2026 y carece de facultades coercitivas). Constatando que el plazo de 60 días ya venció, solicita a Canadá presentar el resto de su respuesta sobre el fondo a la brevedad bajo transparencia pública (art. 16 ACA).",
      de: "CCE-Sekretariat (2026). Mitteilung an den Einreicher und den Rat über die von Kanada gemäß Art. 24.27(4)(a) CUSMA angezeigten Verfahren (A24.27(2)(3)/SEM/26-003/89/PP, 25. November 2026, 13 Seiten, unterzeichnet von Paolo Solano).\n\nZusammenfassung:\nDas CCE-Sekretariat weist Kanadas Verfahrenseinrede zurück, stellt fest, dass die 60-Tage-Frist bereits abgelaufen ist, und fordert Kanada auf, seine inhaltliche Stellungnahme unverzüglich einzureichen."
    },
    'assets/docs/89-pp_en.pdf': {
      en: "CEC Secretariat (2026). Notification to the Submitters and to Council regarding proceedings notified by Canada under Article 24.27(2) and (3) of the Canada–United States–Mexico Agreement (A24.27(2)(3)/SEM/26-003/89/PP, 25 November 2026, 12 pages, signed by Paolo Solano).\n\nOriginal English Version.",
      fr: "Secrétariat de la CCE (2026). Notification à l'Auteur et au Conseil concernant des procédures notifiées par le Canada en vertu de l'article 24.27(4)(a) de l'ACEUM (A24.27(2)(3)/SEM/26-003/89/PP, 25 novembre 2026, 12 pages, signée par Paolo Solano).\n\nVersion officielle originale en anglais.",
      es: "Secretariado de la CCA (2026). Notificación al Peticionario y al Consejo relativa a los procedimientos notificados por Canadá conforme al Artículo 24.27(4)(a) del T-MEC (A24.27(2)(3)/SEM/26-003/89/PP, 25 de noviembre de 2026, 12 páginas, firmada por Paolo Solano).\n\nVersión oficial original en inglés.",
      de: "CCE-Sekretariat (2026). Mitteilung an den Einreicher und den Rat über die von Kanada gemäß Art. 24.27(4)(a) CUSMA angezeigten Verfahren (A24.27(2)(3)/SEM/26-003/89/PP, 25. November 2026, 12 Seiten, unterzeichnet von Paolo Solano).\n\nOffizielle englische Originalfassung."
    },
    'assets/docs/observations-reponse-canada-sem26003.pdf': {
      en: "Guindon, W. (2026). Citizen Submission SEM-26-003 (Hazardous Waste Landfill in Blainville) — Formal observations on Canada's request to terminate or defer proceedings under CUSMA Article 24.28.\n\nSummary:\nCitizen submission author William Guindon formally opposes Canada's request of October 16, 2026 to dismiss or defer the proceedings. The observations demonstrate that municipal expropriation litigation does not enforce federal environmental law (Fisheries Act, Species at Risk Act) and that the CEC Secretariat must prepare a factual record.",
      es: "Guindon, W. (2026). Comunicación ciudadana SEM-26-003 (Confinamiento de residuos peligrosos en Blainville) — Observaciones formales sobre la solicitud de terminación o aplazamiento formulada en la respuesta de Canadá del 16 de octubre de 2026.\n\nResumen:\nWilliam Guindon se opone formalmente a la solicitud de Canadá de archivar o aplazar el procedimiento. Demuestra que los litigios locales sobre expropiación municipal no equivalen a la aplicación del derecho ambiental federal canadiense y que la Secretaría de la CCA debe preparar un expediente de hechos.",
      de: "Guindon, W. (2026). Bürgereingabe SEM-26-003 (Sondermülldeponie in Blainville) — Formelle Stellungnahme zum Ersuchen Kanadas auf Verfahrensbeendigung oder -aussetzung nach Art. 24.28 CUSMA/USMCA.\n\nZusammenfassung:\nWilliam Guindon widerspricht dem Antrag der kanadischen Regierung vom 16. Oktober 2026 auf Einstellung des Verfahrens. Er legt dar, dass kommunale Enteignungsverfahren keine Durchsetzung der Bundesumweltgesetze darstellen und das CCE-Sekretariat die Ausarbeitung eines Tatsachenberichts veranlassen muss."
    },
    'assets/docs/72-rsp_fr.pdf': {
      en: "Government of Canada (2026). Partial Notification to SEM-26-003 (Hazardous Waste Landfill in Blainville) under CUSMA Article 24.27(4)(a) (2 pages).\n\nSummary:\nPartial filing submitted by Environment and Climate Change Canada (Amenemhet Sanchez) requesting the CEC Secretariat to terminate or defer examination of submission SEM-26-003 solely by citing OAG Environmental Petition No. 0546, without addressing the merits under Article 24.27(4)(b) (rejected on November 25, 2026 in Notification 89/PP).\n\n💡 An official certified English version of this filing is available directly: click 'Ouvrir la version anglaise officielle' above.",
      es: "Gobierno de Canadá (2026). Notificación parcial sobre la petición SEM-26-003 en virtud del Artículo 24.27(4)(a) del T-MEC (2 páginas).\n\nResumen:\nPresentación parcial de Medio Ambiente y Cambio Climático de Canadá solicitando la terminación o el aplazamiento del expediente invocando únicamente la Petición Ambiental n.º 0546 (rechazada el 25 de noviembre de 2026 mediante la Notificación 89/PP).\n\n💡 La versión oficial en inglés está disponible directamente haciendo clic arriba.",
      de: "Regierung von Kanada (2026). Teilmitteilung zur Eingabe SEM-26-003 gemäß Art. 24.27(4)(a) CUSMA/USMCA (2 Seiten).\n\nZusammenfassung:\nStellungnahme von Environment and Climate Change Canada mit dem Antrag, das Prüfverfahren unter Verweis auf die Umweltpetition Nr. 0546 einzustellen (am 25. November 2026 durch Mitteilung 89/PP zurückgewiesen).\n\n💡 Eine offizielle englische Fassung steht direkt über die Schaltfläche oben bereit."
    },
    'assets/docs/72-rsp_en.pdf': {
      en: "Government of Canada (2026). Party Response to SEM-26-003 (Hazardous Waste Landfill in Blainville) under CUSMA Article 24.27(4).\n\nOfficial English version filed by Environment and Climate Change Canada (Sanchez, Amenemhet) requesting dismissal or deferral under Article 24.27(4)(a).",
      es: "Gobierno de Canadá (2026). Respuesta de la Parte a SEM-26-003 en virtud del Artículo 24.27(4) del T-MEC (Versión oficial en inglés).",
      de: "Regierung von Kanada (2026). Offizielle englische Erwiderung der Vertragspartei auf die Eingabe SEM-26-003 gemäß Art. 24.27(4) CUSMA."
    },
    'assets/docs/73-rec_fr.pdf': {
      en: "CEC Secretariat (2026). Formal Acknowledgement of Receipt of Canada's Response under CUSMA Article 24.27(4) (File SEM-26-003).\n\nSummary:\nOfficial notification issued by the Secretariat of the Commission for Environmental Cooperation confirming the timely filing of the Government of Canada's response.\n\n💡 An official certified English version of this registry notice is available directly: click 'Ouvrir la version anglaise officielle' above.",
      es: "Secretariado de la CCA (2026). Acuse de recibo de la respuesta de Canadá de conformidad con el Artículo 24.27(4) del T-MEC (Expediente SEM-26-003).\n\nResumen:\nNotificación formal del registro de la CCA confirmando la recepción en plazo de la respuesta gubernamental canadiense.",
      de: "CCE-Sekretariat (2026). Empfangsbestätigung der Erwiderung Kanadas gemäß Art. 24.27(4) CUSMA (Akte SEM-26-003).\n\nZusammenfassung:\nFormelle Bestätigung des CCE-Registers über den Eingang der Erwiderung der kanadischen Regierung."
    },
    'assets/docs/73-rec_en.pdf': {
      en: "CEC Secretariat (2026). Formal Acknowledgement of Receipt of Canada's Response under CUSMA Article 24.27(4) (Official English Filing).",
      es: "Secretariado de la CCA (2026). Acuse oficial de recibo en inglés de la respuesta de Canadá (SEM-26-003).",
      de: "CCE-Sekretariat (2026). Offizielle englische Empfangsbestätigung der Erwiderung Kanadas (SEM-26-003)."
    },
    'assets/docs/petition-546-cedd-bvg.pdf': {
      en: "William Guindon & Office of the Auditor General of Canada (2026). Environmental Petition No. 0546: Application of Federal Environmental Laws to the Stablex Site in Blainville (Fisheries Act, SARA, MBCA).\n\nSummary:\nStatutory environmental petition filed pursuant to Section 22 of the Auditor General Act with the Commissioner of the Environment and Sustainable Development (CESD), requesting federal ministers to enforce aquatic habitat and migratory bird protections.",
      es: "William Guindon y Auditoría General de Canadá (2026). Petición ambiental no 0546: Aplicación de leyes ambientales federales en el sitio Stablex en Blainville.\n\nResumen:\nPetición estatutaria presentada bajo el art. 22 de la Ley del Auditor General ante el Comisionado de Medio Ambiente y Desarrollo Sostenible (CEDD).",
      de: "William Guindon & Büro des Generalauditors von Kanada (2026). Umweltpetition Nr. 0546: Vollzug der Bundesumweltgesetze am Standort Stablex in Blainville.\n\nZusammenfassung:\nGesetzliche Umweltpetition nach Art. 22 des Generalauditorgesetzes an den Beauftragten für Umwelt und nachhaltige Entwicklung (CESD)."
    },
    'assets/docs/26-2-det2_fr.pdf': {
      en: "CEC Secretariat (2026). Positive Determination under CUSMA Articles 24.27(2) & 24.27(3) on Submission SEM-26-003 (28 pages).\n\nSummary:\nThe CEC Secretariat concludes that the submission by William Guindon satisfies all requirements of the North American Agreement on Environmental Cooperation and formally instructs Canada to submit its official response within 60 days.",
      es: "Secretariado de la CCA (2026). Determinación favorable de conformidad con los Artículos 24.27(2) y (3) del T-MEC sobre la petición SEM-26-003 (28 páginas).\n\nResumen:\nLa CCA determina que la petición ciudadana cumple con todos los criterios y solicita una respuesta formal al gobierno de Canadá en un plazo de 60 días.",
      de: "CCE-Sekretariat (2026). Positive Feststellung nach Art. 24.27(2) und (3) CUSMA zur Eingabe SEM-26-003 (28 Seiten).\n\nZusammenfassung:\nDas CCE-Sekretariat stellt die Zulässigkeit fest und fordert die kanadische Regierung auf, binnen 60 Tagen eine formelle Antwort einzureichen."
    },
    'assets/docs/26-3-rsub_fr_redacted.pdf': {
      en: "William Guindon (2026). Revised Submission SEM-26-003: Protection of the Grande Tourbière de Blainville and CUSMA environmental compliance (15 pages).\n\nSummary:\nDetailed citizen submission documenting assertions of failure to enforce the federal Fisheries Act and Species at Risk Act in relation to the industrial expansion of hazardous waste disposal cells in Blainville.",
      es: "William Guindon (2026). Petición revisada SEM-26-003: Protección de la Gran Turbera de Blainville y cumplimiento ambiental bajo el T-MEC (15 páginas).\n\nResumen:\nPetición ciudadana revisada que detalla las omisiones en la aplicación efectiva de la legislación ambiental federal canadiense.",
      de: "William Guindon (2026). Überarbeitete Bürgereingabe SEM-26-003: Schutz des Großen Moores von Blainville und Einhaltung des CUSMA (15 Seiten).\n\nZusammenfassung:\nAusführliche Dokumentation der Nichtvollziehung von Bundesumweltgesetzen hinsichtlich der Erweiterung der Sondermülldeponie Stablex."
    },
    'assets/docs/26-3-det_fr.pdf': {
      en: "CEC Secretariat (2026). Preliminary Determination on Submission SEM-26-003 under CUSMA Article 24.27(1) (17 pages).\n\nSummary:\nFirst procedural review determining that the initial citizen submission met basic requirements while setting out the timeline for filing the revised submission.",
      es: "Secretariado de la CCA (2026). Determinación preliminar sobre la petición SEM-26-003 bajo el Artículo 24.27(1) del T-MEC (17 páginas).\n\nResumen:\nDictamen preliminar que establece el calendario procedimental para la versión revisada de la petición.",
      de: "CCE-Sekretariat (2026). Vorläufige Feststellung zur Eingabe SEM-26-003 gemäß Art. 24.27(1) CUSMA (17 Seiten).\n\nZusammenfassung:\nVerfahrensentscheidung des CCE-Sekretariats zur Fristsetzung für die überarbeitete Eingabe."
    },
    'assets/docs/26-3-formal-deposition-and-urgent-appeal.pdf': {
      en: "William Guindon (2026). Urgent Appeal and Formal Deposition: Environmental and human rights violations regarding toxic waste expansion in Blainville (Geneva: UN / OHCHR, 14 pages).\n\nSummary:\nFormal submission addressed to United Nations Special Rapporteurs on toxics and human rights, highlighting toxic exposure risks, youth environmental rights, and international commitments.",
      es: "William Guindon (2026). Llamamiento urgente y deposición formal ante relatores especiales de la ONU (14 páginas).\n\nResumen:\nDenuncia ante los Procedimientos Especiales de la ONU sobre violaciones de derechos ambientales y de la juventud en Blainville.",
      de: "William Guindon (2026). Dringlichkeitsappell und formelle Eingabe an UN-Sonderberichterstatter (Genf: UN / OHCHR, 14 Seiten).\n\nZusammenfassung:\nFormelle Eingabe an die Sonderberichterstatter der Vereinten Nationen bezüglich giftiger Abfälle und Jugendrechte."
    },
    'assets/docs/declaration-appui-manfred-liebel-e7834.pdf': {
      en: "Prof. Dr. Manfred Liebel (TU Berlin) & Philip Meade, M.A. (2026). International Scientific Declaration of Support: Civic Capacity, Youth Agency, and Anti-Adultism.\n\nSummary:\nCertified expert declaration recognizing the legal and civic agency of minor petition authors, and validating William Guindon's leadership in international environmental proceedings.",
      es: "Prof. Dr. Manfred Liebel (TU Berlín) y Philip Meade, M.A. (2026). Declaración científica internacional de apoyo: Capacidad cívica, agencia juvenil y anti-adultismo.\n\nResumen:\nDictamen académico que respalda la plena legitimidad y capacidad jurídica de autores menores de edad en procedimientos ambientales.",
      de: "Prof. Dr. Manfred Liebel (TU Berlin) & Philip Meade, M.A. (2026). Internationale wissenschaftliche Unterstützungserklärung: Bürgerliche Handlungsfähigkeit, Jugend-Agency und Anti-Adultismus.\n\nZusammenfassung:\nWissenschaftliches Gutachten zur Bestätigung der bürgerlichen Handlungsfähigkeit von Minderjährigen im Umwelt- und Völkerrecht."
    }
  };

  let currentTargetFile = 'assets/docs/observations-reponse-canada-sem26003.pdf';
  let embedViewerInstance = null;
  let activeEmbedRegistry = null;
  let isDocDark = false;
  try {
    // Purge de l'ancienne clé corrompue qui forçait automatiquement le mode nuit
    localStorage.removeItem('wg_pdf_doc_dark');
    isDocDark = localStorage.getItem('wg_pdf_doc_dark_user') === 'true';
  } catch (_) {}

  let saveAnnotationTimeout = null;
  let autoSaveIntervalId = null;
  let loadingWatchdogTimer = null;
  let hasLoadedAnnotations = false;
  let hasUserDeletedAnnotations = false;
  let skipUnloadSave = false;
  let hasRegisteredLifecycleListeners = false;
  let wgDeleteSelectedFn = null;
  let wgClearAllFn = null;
  const nativeAnnotationUids = new Set();
  const userAnnotationUids = new Set();

  function getVaultDocKey(file) {
    if (!file || typeof file !== 'string') return '';
    return file.trim().replace(/^(\.\/|\/)+/, '').normalize('NFC');
  }

  function getCanonicalDocStem(pathStr) {
    const norm = getVaultDocKey(pathStr);
    if (!norm) return '';
    const base = norm.split('/').pop() || '';
    return base
      .toLowerCase()
      .replace(/\s*\(\d+\)(?=\.[^.]+$)/, '')
      .replace(/^26-3-det2_fr/, '26-2-det2_fr')
      .trim();
  }

  function isUserAnnotation(annot) {
    if (!annot) return false;
    const rawType = annot.type;
    if (typeof rawType === 'number') {
      // Énumération EmbedPDF :
      // 1: TEXT, 4: LINE, 5: SQUARE, 6: CIRCLE, 7: POLYGON, 8: POLYLINE,
      // 9: HIGHLIGHT, 10: UNDERLINE, 11: SQUIGGLY, 12: STRIKEOUT, 14: CARET, 15: INK, 16: POPUP
      // Rejeter strictement les éléments structurels du document original (2: LINK, 13: STAMP, 17: FILEATTACHMENT, 20: WIDGET/FORM, 24: REDACT)
      if ([2, 13, 17, 20, 24].includes(rawType)) return false;
      return true;
    }
    const typeStr = String(rawType || '').toLowerCase();
    if (typeStr.includes('link') || typeStr.includes('stamp') || typeStr.includes('form') || typeStr.includes('redact') || typeStr.includes('widget')) {
      return false;
    }
    const txt = String(annot.contents || annot.custom?.text || '').toLowerCase();
    if (txt.includes('caviardé') || txt.includes('soumetteur')) return false;
    return true;
  }

  function getVault() {
    try {
      const raw = localStorage.getItem('wg_annotations_vault_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.format === 'wg-annotations-v1' && typeof parsed.documents === 'object') {
          return parsed;
        }
      }
    } catch (_) {}
    return {
      format: 'wg-annotations-v1',
      app: 'williamguindon.me',
      dossier: 'SEM-26-003',
      version: 1,
      updatedAt: new Date().toISOString(),
      documents: {}
    };
  }

  function getSavedAnnotationsForFile(file) {
    const norm = getVaultDocKey(file);
    const keys = [
      `wg_embedpdf_annotations_${encodeURIComponent(norm)}`,
      `wg_embedpdf_annotations_${encodeURIComponent('/' + norm)}`,
      `wg_embedpdf_annotations_${encodeURIComponent(file)}`
    ];
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (_) {}
    }
    try {
      const vault = getVault();
      if (vault && vault.documents) {
        if (vault.documents[norm] && Array.isArray(vault.documents[norm].annotations)) {
          return vault.documents[norm].annotations;
        }
        if (vault.documents['/' + norm] && Array.isArray(vault.documents['/' + norm].annotations)) {
          return vault.documents['/' + norm].annotations;
        }
        const targetStem = getCanonicalDocStem(norm);
        if (targetStem) {
          for (const docKey in vault.documents) {
            if (getCanonicalDocStem(docKey) === targetStem && Array.isArray(vault.documents[docKey].annotations) && vault.documents[docKey].annotations.length > 0) {
              return vault.documents[docKey].annotations;
            }
          }
        }
      }
    } catch (_) {}
    return [];
  }

  function saveToVault(file, annotations) {
    try {
      const vault = getVault();
      vault.updatedAt = new Date().toISOString();
      const normPath = getVaultDocKey(file);
      vault.documents[normPath] = {
        path: normPath,
        annotations: annotations,
        updatedAt: Date.now()
      };
      vault.documents['/' + normPath] = {
        path: '/' + normPath,
        annotations: annotations,
        updatedAt: Date.now()
      };
      localStorage.setItem('wg_annotations_vault_v1', JSON.stringify(vault));
      try {
        window.dispatchEvent(new CustomEvent('wg:annotations-vault-updated', { detail: { path: normPath } }));
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'wg:annotations-vault-updated', path: normPath }, '*');
        }
      } catch (_) {}
    } catch (e) {
      console.warn('Erreur écriture coffre annotations:', e);
    }
  }

  function removeFromVault(file) {
    try {
      const vault = getVault();
      const normPath = getVaultDocKey(file);
      let changed = false;
      if (vault.documents && vault.documents[normPath]) {
        delete vault.documents[normPath];
        changed = true;
      }
      if (vault.documents && vault.documents['/' + normPath]) {
        delete vault.documents['/' + normPath];
        changed = true;
      }
      if (changed) {
        vault.updatedAt = new Date().toISOString();
        localStorage.setItem('wg_annotations_vault_v1', JSON.stringify(vault));
        try {
          window.dispatchEvent(new CustomEvent('wg:annotations-vault-updated', { detail: { path: normPath } }));
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'wg:annotations-vault-updated', path: normPath }, '*');
          }
        } catch (_) {}
      }
    } catch (_) {}
  }

  function getAnnotationPluginApi(registry) {
    if (!registry || typeof registry.getPlugin !== 'function') return null;
    const plugin = registry.getPlugin('annotation');
    if (!plugin) return null;
    return (typeof plugin.provides === 'function') ? plugin.provides() : plugin;
  }

  function extractAnnotationDocState(annotationApi, registry) {
    try {
      const reg = registry || activeEmbedRegistry;
      if (reg && typeof reg.getPlugin === 'function') {
        const plugin = reg.getPlugin('annotation');
        if (plugin && typeof plugin.getActiveDocumentIdOrNull === 'function') {
          const docId = plugin.getActiveDocumentIdOrNull();
          if (!docId) return null;
          if (plugin.state && plugin.state.documents && plugin.state.documents[docId]) {
            return plugin.state.documents[docId];
          }
        }
      }
      if (!annotationApi || typeof annotationApi.getState !== 'function') return null;
      const rawState = annotationApi.getState();
      if (!rawState || typeof rawState !== 'object') return null;
      if (rawState.pages && rawState.byUid) return rawState;
      if (rawState.documents && typeof rawState.documents === 'object') {
        if (rawState.activeDocumentId && rawState.documents[rawState.activeDocumentId]) {
          return rawState.documents[rawState.activeDocumentId];
        }
        const firstDoc = Object.values(rawState.documents)[0];
        if (firstDoc && typeof firstDoc === 'object') return firstDoc;
      }
      return rawState;
    } catch (_) {
      return null;
    }
  }

  function performSaveAnnotations(registry) {
    if (!registry || !hasLoadedAnnotations || skipUnloadSave) return Promise.resolve(false);
    try {
      const annotationApi = getAnnotationPluginApi(registry);
      if (!annotationApi) return Promise.resolve(false);

      const userAnnotations = [];
      const seenUids = new Set();
      const state = extractAnnotationDocState(annotationApi, registry);
      if (!state || !state.byUid) return Promise.resolve(false);

      if (state.pages && state.byUid) {
        for (const pageIdxStr in state.pages) {
          const pageIndex = Number(pageIdxStr);
          const uids = state.pages[pageIdxStr] || [];
          for (const uid of uids) {
            if (seenUids.has(uid)) continue;
            if (nativeAnnotationUids.has(uid) && !userAnnotationUids.has(uid)) continue;
            const entry = state.byUid[uid];
            if (!entry || entry.commitState === 'deleted') continue;
            const annot = entry.object;
            if (!annot || !isUserAnnotation(annot)) continue;

            seenUids.add(uid);
            const copy = JSON.parse(JSON.stringify(annot));
            copy.pageIndex = pageIndex;
            if (copy.id) userAnnotationUids.add(copy.id);

            userAnnotations.push({
              pageIndex: pageIndex,
              annotation: copy
            });
          }
        }
      }

      for (const uid in state.byUid) {
        if (seenUids.has(uid)) continue;
        if (nativeAnnotationUids.has(uid) && !userAnnotationUids.has(uid)) continue;
        const entry = state.byUid[uid];
        if (!entry || entry.commitState === 'deleted') continue;
        const annot = entry.object;
        if (!annot || !isUserAnnotation(annot)) continue;

        seenUids.add(uid);
        const pageIndex = typeof annot.pageIndex === 'number' ? annot.pageIndex : 0;
        const copy = JSON.parse(JSON.stringify(annot));
        copy.pageIndex = pageIndex;
        if (copy.id) userAnnotationUids.add(copy.id);

        userAnnotations.push({
          pageIndex: pageIndex,
          annotation: copy
        });
      }

      if (state.hasPendingChanges && typeof annotationApi.commit === 'function') {
        try { annotationApi.commit(); } catch (_) {}
      }

      const norm = getVaultDocKey(currentTargetFile);
      if (userAnnotations.length > 0) {
        try {
          const key = `wg_embedpdf_annotations_${encodeURIComponent(norm)}`;
          localStorage.setItem(key, JSON.stringify(userAnnotations));
          saveToVault(norm, userAnnotations);
        } catch (_) {}
        if (window.WGAnnotationsIDB && typeof window.WGAnnotationsIDB.setDocumentAnnotations === 'function') {
          return window.WGAnnotationsIDB.setDocumentAnnotations(norm, userAnnotations);
        }
      } else if (hasUserDeletedAnnotations) {
        try {
          const key = `wg_embedpdf_annotations_${encodeURIComponent(norm)}`;
          if (localStorage.getItem(key)) {
            localStorage.removeItem(key);
            localStorage.removeItem(`wg_embedpdf_annotations_${encodeURIComponent('/' + norm)}`);
            removeFromVault(norm);
          }
        } catch (_) {}
        if (window.WGAnnotationsIDB && typeof window.WGAnnotationsIDB.setDocumentAnnotations === 'function') {
          return window.WGAnnotationsIDB.setDocumentAnnotations(norm, []);
        }
      }
      return Promise.resolve(true);
    } catch (err) {
      console.warn('Erreur exécution sauvegarde annotations:', err);
      return Promise.resolve(false);
    }
  }

  function saveCurrentAnnotationsNow() {
    clearTimeout(saveAnnotationTimeout);
    try {
      if (activeEmbedRegistry) {
        return performSaveAnnotations(activeEmbedRegistry);
      }
      if (!embedViewerInstance) return Promise.resolve(false);
      const reg = embedViewerInstance.registry;
      if (!reg || typeof reg.then !== 'function') return Promise.resolve(false);

      return reg.then(registry => {
        activeEmbedRegistry = registry;
        return performSaveAnnotations(registry);
      }).catch(err => {
        console.warn('Erreur sauvegarde synchrone annotations:', err);
        return false;
      });
    } catch (e) {
      console.warn('Erreur sauvegarde annotations:', e);
      return Promise.resolve(false);
    }
  }

  function debounceSaveAnnotations() {
    clearTimeout(saveAnnotationTimeout);
    saveAnnotationTimeout = setTimeout(() => {
      saveCurrentAnnotationsNow();
    }, 80);
  }

  function getEmbedPdfShadowRoot() {
    const hostEl = embedViewerInstance || (dom.container ? dom.container.querySelector('embedpdf-container') : null);
    return hostEl ? (hostEl.shadowRoot || hostEl.root) : null;
  }

  function injectEmbedPDFStyles() {
    const s = getEmbedPdfShadowRoot();
    if (!s) return;

    let style = s.getElementById('wg-embedpdf-custom-ui-rules');
    if (!style) {
      style = document.createElement('style');
      style.id = 'wg-embedpdf-custom-ui-rules';
      s.appendChild(style);
    }
    style.textContent = `
      /* 1. Surlignage et sélection de texte en vert émeraude */
      ::selection {
        background: rgba(16, 185, 129, 0.45) !important;
        color: inherit !important;
      }
      ::-moz-selection {
        background: rgba(16, 185, 129, 0.45) !important;
        color: inherit !important;
      }

      /* 2. Cacher Form, Insert, Redact, Shapes (onglets et menus) */
      [data-epdf-i="shapes-mode"],
      [data-epdf-i="insert-mode"],
      [data-epdf-i="form-mode"],
      [data-epdf-i="redact-mode"],
      [data-epdf-i="mode:shapes"],
      [data-epdf-i="mode:insert"],
      [data-epdf-i="mode:form"],
      [data-epdf-i="mode:redact"],
      [data-epdf-i="overflow-tabs-button"],
      [data-epdf-cat~="annotation-shape"],
      [data-epdf-cat~="mode-shapes"],
      [data-epdf-cat~="mode-insert"],
      [data-epdf-cat~="mode-form"],
      [data-epdf-cat~="mode-redact"],
      [data-epdf-cat~="redaction"],
      [data-epdf-cat~="form"],

      /* Cacher les outils d'insertion et modification de texte direct sur le document (Tt, T->, T↩, Callout) */
      [data-epdf-i="annotation:add-text"],
      [data-epdf-i="annotation:add-callout"],
      [data-epdf-i="annotation:add-insert-text"],
      [data-epdf-i="annotation:add-replace-text"],
      [data-epdf-i="add-text"],
      [data-epdf-i="add-callout"],
      [data-epdf-i="add-insert-text"],
      [data-epdf-i="add-replace-text"],
      [data-epdf-cat~="annotation-text"],
      [data-epdf-cat~="annotation-callout"],
      [data-epdf-cat~="annotation-insert-text"],
      [data-epdf-cat~="annotation-replace-text"],
      button[title*="Texte" i],
      button[title*="Text" i],
      button[title*="Callout" i],
      button[title*="Insert" i],
      button[title*="Replace" i],
      button[aria-label*="Texte" i],
      button[aria-label*="Text" i],
      button[aria-label*="Callout" i],
      button[aria-label*="Insert" i],
      button[aria-label*="Replace" i],

      /* 3. Cacher le menu Document (Open, Close, Security / Protect) et empêcher l'import */
      [data-epdf-i="document-menu-button"],
      [data-epdf-i="document:open"],
      [data-epdf-i="document:close"],
      [data-epdf-i="document:protect"],
      [data-epdf-cat~="document-menu"],
      [data-epdf-i="divider-1"] {
        display: none !important;
      }

      /* 4. Fond vert pâle derrière le document */
      :host, .embedpdf-snippet-root, [data-epdf-i="main-viewport"], .bg-bg-app {
        background-color: var(--viewer-bg, #f0fdf4) !important;
      }

      /* 5. Verrouillage probatoire strict : pas de rotation, pas de suppression, pas d'ajout d'images/liens */
      [class*="rotation" i],
      [class*="rotate-handle" i],
      [data-epdf-handle="rotation"],
      button[title*="Pivoter" i],
      button[title*="Rotate" i],
      svg:has(path[d*="M21 12a9 9 0 1 1-9-9"]) {
        display: none !important;
        pointer-events: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Empêcher la suppression d'éléments probatoires (cacher poubelle de barre contextuelle) */
      button[title*="Supprimer" i],
      button[aria-label*="Supprimer" i],
      button[title*="Delete" i],
      button[aria-label*="Delete" i],
      button:has(svg path[d*="M19 6"]),
      button:has(svg path[d*="19 6"]),
      button:has(svg path[d*="m19 6"]) {
        display: none !important;
      }

      /* Cacher les boutons de lien et de tampon / image de la barre contextuelle */
      button[title*="Lien" i],
      button[title*="Link" i],
      button[title*="Tampon" i],
      button[title*="Stamp" i],
      button[aria-label*="Lien" i],
      button[aria-label*="Link" i],
      button[aria-label*="Tampon" i],
      button[aria-label*="Stamp" i] {
        display: none !important;
      }
    `;

    applyDocDarkMode(isDocDark);
  }

  function applyDocDarkMode(enabled, isManual = false) {
    isDocDark = enabled;
    if (isManual) {
      try {
        localStorage.setItem('wg_pdf_doc_dark_user', enabled ? 'true' : 'false');
      } catch (_) {}
    }
    if (dom.btnDocDark) {
      dom.btnDocDark.classList.toggle('doc-dark-active', enabled);
      dom.btnDocDark.title = enabled
        ? 'Couleur du document : Rétablir clair'
        : 'Couleur du document : Inverser en mode sombre';
    }
    const imgViewerEl = document.getElementById('viewer-image-el');
    if (imgViewerEl) {
      imgViewerEl.classList.toggle('doc-dark-inverted', enabled);
    }
    const s = getEmbedPdfShadowRoot();
    if (s) {
      let style = s.getElementById('wg-doc-dark-mode-style');
      if (enabled) {
        if (!style) {
          style = document.createElement('style');
          style.id = 'wg-doc-dark-mode-style';
          s.appendChild(style);
        }
        style.textContent = `
          /* Inversion sombre haute précision des pages PDF et des tuiles de rendu */
          .bg-bg-app img,
          .bg-bg-app canvas,
          div[style*="transform-origin"] img,
          div[style*="matrix"] img,
          img[src^="blob:"],
          [data-epdf-i="thumbnail"] img,
          .thumbnail-item img,
          [data-epdf-i="page-canvas"],
          .embedpdf-page-canvas {
            filter: invert(0.92) hue-rotate(180deg) brightness(0.95) contrast(1.15) !important;
            background-color: transparent !important;
            transition: filter 0.2s ease-in-out;
          }

          /* Fond sombre pour les conteneurs de page (élimination complète de la feuille blanche) */
          div[style*="background-color: rgb(255, 255, 255)"],
          div[style*="background-color: #fff"],
          div[style*="background-color:#fff"],
          div[style*="background-color: #ffffff"],
          div[style*="background-color:#ffffff"],
          div[style*="backgroundColor: rgb(255, 255, 255)"],
          div[style*="backgroundColor: #fff"],
          div[style*="position: absolute"][style*="transform-origin"],
          div[style*="position:absolute"][style*="transform-origin"],
          div[style*="position: absolute"][style*="matrix"],
          div[style*="position:absolute"][style*="matrix"] {
            background-color: #141a17 !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45) !important;
          }

          /* Fond sombre du viewport de lecture et des zones de défilement */
          :host,
          .bg-bg-app,
          [data-epdf-i="main-viewport"],
          [data-epdf-i="document-viewport"] {
            background-color: #0c1612 !important;
          }

          /* Sélection de texte et surlignage lisibles en mode sombre */
          ::selection {
            background: rgba(16, 185, 129, 0.45) !important;
            color: #ffffff !important;
          }
          ::-moz-selection {
            background: rgba(16, 185, 129, 0.45) !important;
            color: #ffffff !important;
          }
        `;
      } else if (style) {
        style.remove();
      }
    }
  }

  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'light';
  }

  function applyViewerTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('wg_theme', theme);
      localStorage.setItem('william-guindon-theme', theme);
    } catch (_) {}

    if (embedViewerInstance && typeof embedViewerInstance.setTheme === 'function') {
      embedViewerInstance.setTheme(theme);
    }

    // Le thème de l'interface (clair/sombre) ne doit jamais forcer l'inversion sombre des pages du document.
    // Les pages PDF restent en affichage naturel clair sauf si l'utilisateur active explicitement l'inversion.
    if (isDocDark) {
      applyDocDarkMode(true, false);
    } else {
      applyDocDarkMode(false, false);
    }

    setTimeout(injectEmbedPDFStyles, 50);
  }

  function syncDocSelect(targetFile) {
    if (!dom.docSelect) return;
    for (const [key, doc] of Object.entries(DOCS_CATALOG)) {
      if (doc.file === targetFile) {
        dom.docSelect.value = key;
        document.title = `${doc.title} — Lecteur Officiel · William Guindon`;
        return;
      }
    }
    // Si document hors catalogue (ex: archive web, mémoire d'expert, etc.)
    const filename = decodeURIComponent(targetFile.split('/').pop().split('?')[0]);
    const cleanLabel = filename.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
    let foundOption = null;
    for (let opt of dom.docSelect.options) {
      if (opt.value === targetFile) {
        foundOption = opt;
        break;
      }
    }
    if (!foundOption) {
      foundOption = document.createElement('option');
      foundOption.value = targetFile;
      dom.docSelect.appendChild(foundOption);
    }
    foundOption.textContent = `Pièce d'archive : ${cleanLabel}`;
    dom.docSelect.value = targetFile;
    document.title = `${cleanLabel} — Archive SEM-26-003 · William Guindon`;
  }

  const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|tiff?|gif|bmp|svg)(\?.*)?$/i;

  function initImageViewer(targetFile, fullDocUrl) {
    if (!dom.container) return;
    dom.container.innerHTML = '';
    embedViewerInstance = null;

    const filename = decodeURIComponent(targetFile.split('/').pop().split('?')[0]);
    const cleanLabel = filename.replace(/\.[a-zA-Z0-9]+$/i, '').replace(/[-_]/g, ' ');

    const wrap = document.createElement('div');
    wrap.className = 'viewer-image-workspace';
    wrap.id = 'viewer-image-workspace';
    wrap.innerHTML = `
      <div class="viewer-image-toolbar" id="viewer-image-toolbar" role="toolbar" aria-label="Commandes de zoom et déplacement">
        <button type="button" class="tool-btn" id="viewer-img-zoom-out" title="Zoom arrière (- ou Molette bas)" aria-label="Zoom arrière">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="search" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </button>
        <button type="button" class="viewer-image-zoom-badge" id="viewer-img-zoom-reset" title="Réinitialiser l'affichage (Double-clic)" aria-label="Niveau de zoom actuel">
          <span id="viewer-img-zoom-val">100%</span>
        </button>
        <button type="button" class="tool-btn" id="viewer-img-zoom-in" title="Zoom avant (+ ou Molette haut)" aria-label="Zoom avant">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="zoom-in" focusable="false"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg>
        </button>
        <button type="button" class="tool-btn" id="viewer-img-pan-toggle" title="Mode Déplacer (Main / Glisser)" aria-label="Mode déplacement">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="move" focusable="false"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/></svg>
        </button>
        <button type="button" class="tool-btn" id="viewer-img-rotate" title="Pivoter de 90°" aria-label="Pivoter">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="refresh" focusable="false"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
        </button>
      </div>
      <div class="viewer-image-stage" id="viewer-image-stage"></div>
    `;

    const stage = wrap.querySelector('#viewer-image-stage');
    const imgEl = document.createElement('img');
    imgEl.id = 'viewer-image-el';
    imgEl.className = 'viewer-image-el' + (isDocDark ? ' doc-dark-inverted' : '');
    imgEl.alt = cleanLabel;
    imgEl.src = getSafeLocalDocUrl(fullDocUrl);
    stage.appendChild(imgEl);

    dom.container.appendChild(wrap);

    const zoomVal = wrap.querySelector('#viewer-img-zoom-val');
    const panBtn = wrap.querySelector('#viewer-img-pan-toggle');

    let zScale = 1;
    let pX = 0;
    let pY = 0;
    let rot = 0;
    let isDrag = false;
    let dStartX = 0;
    let dStartY = 0;
    let panActive = false;
    let pDist = 0;
    let pScale = 1;

    function applyImgTransform() {
      if (!imgEl) return;
      imgEl.style.transform = `translate(${pX}px, ${pY}px) scale(${zScale}) rotate(${rot}deg)`;
      if (zoomVal) zoomVal.textContent = `${Math.round(zScale * 100)}%`;
      if (stage) stage.classList.toggle('can-pan', zScale > 1 || panActive);
      if (panBtn) panBtn.classList.toggle('active', panActive);
      imgEl.classList.toggle('doc-dark-inverted', isDocDark);
    }

    function setImgZoom(newScale, cX, cY) {
      const clamped = Math.min(Math.max(newScale, 0.4), 6);
      if (clamped === zScale) return;
      if (cX !== undefined && cY !== undefined && stage) {
        const r = stage.getBoundingClientRect();
        const ox = cX - r.left - r.width / 2;
        const oy = cY - r.top - r.height / 2;
        const f = clamped / zScale;
        pX = ox - (ox - pX) * f;
        pY = oy - (oy - pY) * f;
      }
      zScale = clamped;
      if (zScale <= 1 && !panActive) {
        pX = 0;
        pY = 0;
      }
      applyImgTransform();
    }

    function resetImg() {
      zScale = 1;
      pX = 0;
      pY = 0;
      rot = 0;
      panActive = false;
      isDrag = false;
      if (stage) stage.classList.remove('is-panning');
      applyImgTransform();
    }

    wrap.querySelector('#viewer-img-zoom-in').onclick = () => setImgZoom(zScale * 1.3);
    wrap.querySelector('#viewer-img-zoom-out').onclick = () => setImgZoom(zScale / 1.3);
    wrap.querySelector('#viewer-img-zoom-reset').onclick = resetImg;
    wrap.querySelector('#viewer-img-pan-toggle').onclick = () => {
      panActive = !panActive;
      applyImgTransform();
    };
    wrap.querySelector('#viewer-img-rotate').onclick = () => {
      rot = (rot + 90) % 360;
      applyImgTransform();
    };

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const f = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setImgZoom(zScale * f, e.clientX, e.clientY);
    }, { passive: false });

    stage.addEventListener('mousedown', (e) => {
      if (e.target.closest('#viewer-image-toolbar')) return;
      if (zScale > 1 || panActive) {
        isDrag = true;
        dStartX = e.clientX - pX;
        dStartY = e.clientY - pY;
        stage.classList.add('is-panning');
        e.preventDefault();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDrag) return;
      pX = e.clientX - dStartX;
      pY = e.clientY - dStartY;
      applyImgTransform();
    });

    window.addEventListener('mouseup', () => {
      if (isDrag) {
        isDrag = false;
        if (stage) stage.classList.remove('is-panning');
      }
    });

    stage.addEventListener('dblclick', (e) => {
      if (e.target.closest('#viewer-image-toolbar')) return;
      e.preventDefault();
      if (zScale > 1.2) {
        resetImg();
      } else {
        setImgZoom(2.5, e.clientX, e.clientY);
      }
    });

    stage.addEventListener('touchstart', (e) => {
      if (e.target.closest('#viewer-image-toolbar')) return;
      if (e.touches.length === 1 && (zScale > 1 || panActive)) {
        isDrag = true;
        dStartX = e.touches[0].clientX - pX;
        dStartY = e.touches[0].clientY - pY;
      } else if (e.touches.length === 2) {
        isDrag = false;
        pDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pScale = zScale;
      }
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1 && isDrag) {
        e.preventDefault();
        pX = e.touches[0].clientX - dStartX;
        pY = e.touches[0].clientY - dStartY;
        applyImgTransform();
      } else if (e.touches.length === 2 && pDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        setImgZoom(pScale * (dist / pDist));
      }
    }, { passive: false });

    stage.addEventListener('touchend', () => {
      isDrag = false;
      pDist = 0;
    });

    applyImgTransform();
  }

  function initEmbedPDF(fileUrl, forceDirectEngine = false) {
    clearInterval(autoSaveIntervalId);
    autoSaveIntervalId = null;
    clearTimeout(loadingWatchdogTimer);
    loadingWatchdogTimer = null;
    hasLoadedAnnotations = false;
    hasUserDeletedAnnotations = false;
    skipUnloadSave = false;
    activeEmbedRegistry = null;

    currentTargetFile = getSafeDocUrl(fileUrl);
    syncDocSelect(currentTargetFile);

    // Vérification SHA-256 / SHA-512 non bloquante différée après l'initialisation du rendu
    const scheduleIntegrityCheck = () => {
      if (!window.WGProbatoryTools || typeof window.WGProbatoryTools.verifyLiveSha256 !== 'function') return;
      const runVerify = () => {
        const catDoc = getDocMeta(currentTargetFile);
        const refHash = (catDoc && /^[a-f0-9]{64}$/i.test(catDoc.sha256 || '')) ? catDoc.sha256 : null;
        window.WGProbatoryTools.verifyLiveSha256(currentTargetFile, { expectedSha256: refHash })
          .then((res) => {
            if (currentTargetFile === getSafeDocUrl(fileUrl)) {
              window.WGProbatoryTools.updateIntegrityBadges(res);
              if (res && res.status === 'error' && !currentTargetFile.startsWith('blob:')) {
                const checkUrl = currentTargetFile.startsWith('http') ? currentTargetFile : `${window.location.origin}/${encodeLocalDocPath(currentTargetFile)}`;
                fetch(checkUrl, { method: 'HEAD', cache: 'force-cache' })
                  .then((r) => { if (!r.ok && r.status === 404) showMissingDocOverlay(currentTargetFile); })
                  .catch(() => {});
              }
            }
          })
          .catch(() => {});
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(runVerify, { timeout: 600 });
      } else {
        setTimeout(runVerify, 80);
      }
    };

    if (!dom.container) {
      scheduleIntegrityCheck();
      return;
    }
    dom.container.innerHTML = '';

    const themePref = getCurrentTheme() === 'dark' ? 'dark' : 'light';
    const origin = window.location.origin;
    const fullWasmUrl = `${origin}/assets/vendor/embedpdf/pdfium.wasm`;
    const fullDocUrl = (currentTargetFile.startsWith('http://') || currentTargetFile.startsWith('https://') || currentTargetFile.startsWith('blob:') || currentTargetFile.startsWith('data:'))
      ? currentTargetFile
      : `${origin}/${encodeLocalDocPath(currentTargetFile)}`;

    // Si le document est un format image (JPG, PNG, WEBP, TIFF, SVG, etc.)
    if (IMAGE_EXTENSIONS.test(currentTargetFile)) {
      initImageViewer(currentTargetFile, fullDocUrl);
      scheduleIntegrityCheck();
      return;
    }

    const useWorker = !forceDirectEngine && !fullDocUrl.startsWith('blob:');

    try {
      embedViewerInstance = EmbedPDF.init({
        type: 'container',
        target: dom.container,
        src: fullDocUrl,
        wasmUrl: fullWasmUrl,
        worker: useWorker,
        theme: { preference: themePref },
        tabBar: 'never',
        fontFallback: null,
        fonts: {
          ui: null,
          signature: null
        },
        stamp: {
          manifests: []
        },
        i18n: {
          defaultLocale: VIEWER_UI_LANG,
          locales: [
            {
              code: 'fr',
              name: 'Français',
              translations: {
                page: {
                  spreadMode: "Disposition des pages",
                  single: "Une page",
                  twoOdd: "Deux pages (reliure impaire)",
                  twoEven: "Deux pages (reliure paire)",
                  scrollLayout: "Sens de défilement",
                  vertical: "Défilement vertical",
                  horizontal: "Défilement horizontal",
                  rotation: "Rotation des pages",
                  settings: "Options d'affichage",
                  next: "Page suivante",
                  previous: "Page précédente"
                },
                "page.spreadMode": "Disposition des pages",
                "page.single": "Une page",
                "page.twoOdd": "Deux pages (reliure impaire)",
                "page.twoEven": "Deux pages (reliure paire)",
                "page.scrollLayout": "Sens de défilement",
                "page.vertical": "Défilement vertical",
                "page.horizontal": "Défilement horizontal",
                "page.rotation": "Rotation des pages",
                "page.settings": "Options d'affichage",
                "page.next": "Page suivante",
                "page.previous": "Page précédente",

                rotate: {
                  clockwise: "Pivoter vers la droite",
                  counterClockwise: "Pivoter vers la gauche",
                  counterclockwise: "Pivoter vers la gauche"
                },
                "rotate.clockwise": "Pivoter vers la droite",
                "rotate.counterClockwise": "Pivoter vers la gauche",
                "rotate.counterclockwise": "Pivoter vers la gauche",

                document: {
                  fullscreen: "Plein écran",
                  open: "Ouvrir",
                  close: "Fermer",
                  export: "Exporter",
                  print: "Imprimer",
                  menu: "Menu du document"
                },
                "document.fullscreen": "Plein écran",
                "document.open": "Ouvrir",
                "document.close": "Fermer",
                "document.export": "Exporter",
                "document.print": "Imprimer",
                "document.menu": "Menu du document",

                documentError: {
                  title: "Impossible de charger le document",
                  close: "Ouvrir dans le navigateur",
                  errorCode: "Échec de lecture WebAssembly"
                },
                "documentError.title": "Impossible de charger le document",
                "documentError.close": "Ouvrir dans le navigateur",
                "documentError.errorCode": "Échec de lecture WebAssembly",

                zoom: {
                  in: "Zoom avant",
                  out: "Zoom arrière",
                  fitWidth: "Ajuster à la largeur",
                  fitPage: "Ajuster à la page",
                  automatic: "Automatique",
                  level: "Niveau de zoom ({level}%)",
                  marquee: "Zoomer sur une zone",
                  menu: "Menu zoom"
                },
                "zoom.in": "Zoom avant",
                "zoom.out": "Zoom arrière",
                "zoom.fitWidth": "Ajuster à la largeur",
                "zoom.fitPage": "Ajuster à la page",
                "zoom.automatic": "Automatique",
                "zoom.level": "Niveau de zoom ({level}%)",
                "zoom.marquee": "Zoomer sur une zone",

                pan: {
                  toggle: "Déplacer la page (Main)"
                },
                "pan.toggle": "Déplacer la page (Main)",

                pointer: {
                  toggle: "Sélectionner du texte (Curseur)"
                },
                "pointer.toggle": "Sélectionner du texte (Curseur)",

                history: {
                  undo: "Annuler",
                  redo: "Rétablir"
                },
                "history.undo": "Annuler",
                "history.redo": "Rétablir",

                selection: {
                  copy: "Copier",
                  copyToClipboard: "Copier dans le presse-papier"
                },
                "selection.copy": "Copier",
                "selection.copyToClipboard": "Copier dans le presse-papier",

                capture: {
                  screenshot: "Capture d'écran"
                },
                "capture.screenshot": "Capture d'écran",

                menu: {
                  moreOptions: "Plus d'options",
                  viewControls: "Contrôles d'affichage",
                  zoomControls: "Contrôles du zoom"
                },
                "menu.moreOptions": "Plus d'options",
                "menu.viewControls": "Contrôles d'affichage",
                "menu.zoomControls": "Contrôles du zoom",

                mode: {
                  view: "Lire",
                  annotate: "Surligner / Annoter"
                },
                "mode.view": "Lire",
                "mode.annotate": "Surligner / Annoter",

                panel: {
                  sidebar: "Volet latéral",
                  thumbnails: "Vignettes des pages",
                  outline: "Plan du document",
                  search: "Rechercher",
                  comment: "Commentaires",
                  annotationStyle: "Style d'annotation"
                },
                "panel.sidebar": "Volet latéral",
                "panel.thumbnails": "Vignettes des pages",
                "panel.outline": "Plan du document",
                "panel.search": "Rechercher",
                "panel.comment": "Commentaires",
                "panel.annotationStyle": "Style d'annotation",

                common: {
                  back: "Retour",
                  cancel: "Annuler",
                  close: "Fermer"
                },
                "common.back": "Retour",
                "common.cancel": "Annuler",
                "common.close": "Fermer",

                blendMode: {
                  normal: "Normal",
                  multiply: "Produit",
                  screen: "Superposition",
                  overlay: "Incrustation",
                  darken: "Obscurcir",
                  lighten: "Éclaircir",
                  colorDodge: "Densité couleur -",
                  colorBurn: "Densité couleur +",
                  hardLight: "Lumière crue",
                  softLight: "Lumière tamisée",
                  difference: "Différence",
                  exclusion: "Exclusion",
                  hue: "Teinte",
                  saturation: "Saturation",
                  color: "Couleur",
                  luminosity: "Luminosité"
                },
                "blendMode.normal": "Normal",
                "blendMode.multiply": "Produit",
                "blendMode.screen": "Superposition",
                "blendMode.overlay": "Incrustation",
                "blendMode.darken": "Obscurcir",
                "blendMode.lighten": "Éclaircir",
                "blendMode.colorDodge": "Densité couleur -",
                "blendMode.colorBurn": "Densité couleur +",
                "blendMode.hardLight": "Lumière crue",
                "blendMode.softLight": "Lumière tamisée",
                "blendMode.difference": "Différence",
                "blendMode.exclusion": "Exclusion",
                "blendMode.hue": "Teinte",
                "blendMode.saturation": "Saturation",
                "blendMode.color": "Couleur",
                "blendMode.luminosity": "Luminosité",

                annotation: {
                  highlight: "Surligner",
                  underline: "Souligner",
                  strikeout: "Biffer",
                  squiggly: "Soulignement ondulé",
                  ink: "Dessin à main levée",
                  inkHighlighter: "Feutre surligneur",
                  comment: "Note / Commentaire",
                  deleteSelected: "Supprimer la sélection",
                  deleteAllSelected: "Tout supprimer",
                  style: "Style",
                  styles: "Styles d'annotation",
                  defaults: "Valeurs par défaut",
                  strokeColor: "Couleur du trait",
                  fillColor: "Couleur de remplissage",
                  fontColor: "Couleur du texte",
                  fontFamily: "Police",
                  fontSize: "Taille du texte",
                  strokeWidth: "Épaisseur du trait",
                  opacity: "Opacité",
                  blendMode: "Mode de fusion",
                  borderStyle: "Style de bordure",
                  textAlign: "Alignement du texte",
                  verticalAlign: "Alignement vertical",
                  rotation: "Rotation",
                  moreTools: "Plus d'outils",
                  multiSelect: "Sélection multiple",
                  selectAnnotation: "Sélectionner une annotation",
                  group: "Grouper",
                  ungroup: "Dégrouper"
                },
                "annotation.highlight": "Surligner",
                "annotation.underline": "Souligner",
                "annotation.strikeout": "Biffer",
                "annotation.squiggly": "Soulignement ondulé",
                "annotation.ink": "Dessin à main levée",
                "annotation.inkHighlighter": "Feutre surligneur",
                "annotation.comment": "Note / Commentaire",
                "annotation.deleteSelected": "Supprimer la sélection",
                "annotation.deleteAllSelected": "Tout supprimer",
                "annotation.style": "Style",
                "annotation.styles": "Styles d'annotation",
                "annotation.defaults": "Valeurs par défaut",
                "annotation.strokeColor": "Couleur du trait",
                "annotation.fillColor": "Couleur de remplissage",
                "annotation.fontColor": "Couleur du texte",
                "annotation.fontFamily": "Police",
                "annotation.fontSize": "Taille du texte",
                "annotation.strokeWidth": "Épaisseur du trait",
                "annotation.opacity": "Opacité",
                "annotation.blendMode": "Mode de fusion",
                "annotation.borderStyle": "Style de bordure",
                "annotation.textAlign": "Alignement du texte",
                "annotation.verticalAlign": "Alignement vertical",
                "annotation.rotation": "Rotation",
                "annotation.moreTools": "Plus d'outils",
                "annotation.multiSelect": "Sélection multiple",
                "annotation.selectAnnotation": "Sélectionner une annotation",
                "annotation.group": "Grouper",
                "annotation.ungroup": "Dégrouper"
              }
            }
          ]
        },
        disabledCategories: [
          'form',
          'mode-form',
          'insert',
          'mode-insert',
          'redaction',
          'mode-redact',
          'annotation-shape',
          'mode-shapes',
          'shape',
          'document-open',
          'document-close',
          'security',
          'document-protect',
          'annotation-text',
          'annotation-callout',
          'annotation-insert-text',
          'annotation-replace-text',
          'freetext',
          'freeText',
          'freeTextCallout',
          'stamp',
          'link',
          'annotation-link',
          'polygon'
        ],
        theme: {
          preference: themePref,
          light: {
            accent: {
              primary: '#059669',
              primaryHover: '#047857',
              primaryActive: '#065f46',
              primaryLight: 'rgba(16, 185, 129, 0.15)',
              primaryForeground: '#ffffff'
            },
            background: {
              app: '#f0fdf4',
              surface: '#ffffff',
              surfaceAlt: '#f8fafc'
            }
          },
          dark: {
            accent: {
              primary: '#10b981',
              primaryHover: '#34d399',
              primaryActive: '#059669',
              primaryLight: 'rgba(16, 185, 129, 0.25)',
              primaryForeground: '#ffffff'
            },
            background: {
              app: '#0c1612',
              surface: '#15241e',
              surfaceAlt: '#0c1612'
            }
          }
        }
      });

      // Chien de garde (9 s) : si WebAssembly/Worker bloque en navigation privée, bascule sur le lecteur natif
      loadingWatchdogTimer = setTimeout(() => {
        if (activeEmbedRegistry || !dom.container) return;
        dom.container.textContent = '';
        const fallbackIframe = document.createElement('iframe');
        fallbackIframe.style.cssText = 'width:100%;height:100%;border:none;';
        fallbackIframe.src = getSafeLocalDocUrl(fullDocUrl);
        dom.container.appendChild(fallbackIframe);
      }, 9000);

      // Configuration de la persistance et du verrouillage probatoire strict des annotations
      if (embedViewerInstance && embedViewerInstance.registry) {
        embedViewerInstance.registry.then(registry => {
          clearTimeout(loadingWatchdogTimer);
          activeEmbedRegistry = registry;
          const annotationPlugin = registry.getPlugin ? registry.getPlugin('annotation') : null;
          const annotationApi = getAnnotationPluginApi(registry);
          if (!annotationApi) return;

          // 1. Verrouiller au niveau moteur les catégories de modification structurelle du document
          if (typeof annotationApi.setLocked === 'function') {
            try {
              annotationApi.setLocked({
                type: 'include',
                categories: ['form', 'shape', 'annotation-shape', 'freetext', 'annotation-text', 'stamp', 'link', 'redaction', 'insert']
              });
            } catch (_) {}
          }

          function lockNativeElements() {
            try {
              const state = extractAnnotationDocState(annotationApi, registry);
              if (state && state.byUid) {
                for (const uid in state.byUid) {
                  if (!nativeAnnotationUids.has(uid) || userAnnotationUids.has(uid)) continue;
                  const it = state.byUid[uid];
                  if (it && it.object) {
                    if (!it.object.flags) it.object.flags = [];
                    if (!it.object.flags.includes('readOnly')) it.object.flags.push('readOnly');
                    if (!it.object.flags.includes('locked')) it.object.flags.push('locked');
                  }
                }
              }
            } catch (_) {}
          }

          // 2. Empêcher toute suppression ou altération des éléments probatoires originaux
          // Note : annotationApi est un objet gelé (Object.freeze) en mode strict ; on intervient sur l'instance du plugin sous try/catch
          try {
            if (annotationPlugin && typeof annotationPlugin.deleteAnnotation === 'function') {
              const originalDelete = annotationPlugin.deleteAnnotation.bind(annotationPlugin);
              annotationPlugin.deleteAnnotation = function(pageIndex, id, docId) {
                const targetId = (typeof id === 'string') ? id : pageIndex;
                if (nativeAnnotationUids.has(targetId) && !userAnnotationUids.has(targetId)) {
                  console.warn('[Sécurité probatoire] Interdiction formelle de supprimer un élément original du document.');
                  return;
                }
                const res = originalDelete(pageIndex, id, docId);
                debounceSaveAnnotations();
                return res;
              };
            }
            if (annotationPlugin && typeof annotationPlugin.deleteAnnotationsMethod === 'function') {
              const originalDeleteMany = annotationPlugin.deleteAnnotationsMethod.bind(annotationPlugin);
              annotationPlugin.deleteAnnotationsMethod = function(items, docId) {
                const filtered = (items || []).filter(it => {
                  const uid = (it && typeof it === 'object') ? it.id : it;
                  return !nativeAnnotationUids.has(uid) || userAnnotationUids.has(uid);
                });
                if (filtered.length > 0) {
                  const res = originalDeleteMany(filtered, docId);
                  debounceSaveAnnotations();
                  return res;
                }
              };
            }
          } catch (_) {}

          // Accélérer le délai de validation (commitDelay) du dessin à main levée (120 ms au lieu de 800 ms)
          try {
            const tools = (typeof annotationApi.getTools === 'function') ? annotationApi.getTools() : (annotationPlugin && annotationPlugin.state ? annotationPlugin.state.tools : null);
            if (Array.isArray(tools)) {
              for (const t of tools) {
                if (t && t.behavior && typeof t.behavior.commitDelay === 'number') {
                  t.behavior.commitDelay = 120;
                }
              }
            }
          } catch (_) {}

          // 3. Désélectionner immédiatement tout élément natif pour empêcher la sélection et les poignées
          function deselectIfNative() {
            try {
              const sel = annotationApi.getSelectedAnnotation ? annotationApi.getSelectedAnnotation() : null;
              const selId = sel && (sel.object ? sel.object.id : sel.id);
              if (selId && nativeAnnotationUids.has(selId) && !userAnnotationUids.has(selId)) {
                annotationApi.deselectAnnotation();
              }
            } catch (_) {}
          }

          // 4. Restauration des annotations utilisateur dès que le document PDF a chargé ses éléments natifs
          let restoreInProgress = false;
          async function restoreAnnotationsForActiveDoc() {
            if (hasLoadedAnnotations || restoreInProgress) return;
            const state = extractAnnotationDocState(annotationApi, registry);
            if (!state || !state.byUid) return;
            if (annotationPlugin && typeof annotationPlugin.getActiveDocumentIdOrNull === 'function') {
              const docId = annotationPlugin.getActiveDocumentIdOrNull();
              if (!docId || (annotationPlugin.isInitialLoadComplete && !annotationPlugin.isInitialLoadComplete.get(docId))) {
                return;
              }
            }

            restoreInProgress = true;
            try {
              nativeAnnotationUids.clear();
              userAnnotationUids.clear();

              const initialState = extractAnnotationDocState(annotationApi, registry);
              if (initialState && initialState.byUid) {
                for (const uid in initialState.byUid) {
                  nativeAnnotationUids.add(uid);
                }
              }
              lockNativeElements();

              let savedItems = [];
              if (window.WGAnnotationsIDB && typeof window.WGAnnotationsIDB.getDocumentAnnotations === 'function') {
                savedItems = await window.WGAnnotationsIDB.getDocumentAnnotations(currentTargetFile);
              }
              if (!Array.isArray(savedItems) || savedItems.length === 0) {
                savedItems = getSavedAnnotationsForFile(currentTargetFile);
              }

              if (Array.isArray(savedItems) && savedItems.length > 0) {
                const cleanUserItems = [];
                for (const it of savedItems) {
                  const annot = it.annotation || it;
                  if (!annot || !isUserAnnotation(annot)) continue;
                  if (annot.id && nativeAnnotationUids.has(annot.id) && !userAnnotationUids.has(annot.id)) continue;

                  const pageIdx = (typeof it.pageIndex === 'number') ? it.pageIndex : ((typeof annot.pageIndex === 'number') ? annot.pageIndex : 0);
                  const copyAnnot = {
                    ...annot,
                    id: annot.id || ('wg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)),
                    pageIndex: pageIdx
                  };
                  userAnnotationUids.add(copyAnnot.id);

                  cleanUserItems.push({
                    pageIndex: pageIdx,
                    annotation: copyAnnot
                  });
                }

                if (cleanUserItems.length > 0) {
                  annotationApi.importAnnotations(cleanUserItems);
                  if (typeof annotationApi.commit === 'function') {
                    try { annotationApi.commit(); } catch (_) {}
                  }
                  setTimeout(lockNativeElements, 120);
                }
              }
              hasLoadedAnnotations = true;
            } catch (err) {
              console.warn('Erreur restauration annotations:', err);
              hasLoadedAnnotations = true;
            } finally {
              restoreInProgress = false;
            }
          }

          if (typeof annotationApi.onStateChange === 'function') {
            annotationApi.onStateChange(() => {
              deselectIfNative();
              if (!hasLoadedAnnotations) {
                restoreAnnotationsForActiveDoc();
              }
            });
          }

          // 5. Écouter les événements d'annotation (événement 'loaded' + modifications utilisateur)
          if (typeof annotationApi.onAnnotationEvent === 'function') {
            annotationApi.onAnnotationEvent((ev) => {
              if (ev && ev.type === 'loaded') {
                restoreAnnotationsForActiveDoc();
                return;
              }
              if (ev && ev.type === 'delete') {
                hasUserDeletedAnnotations = true;
              }
              deselectIfNative();
              if (hasLoadedAnnotations) {
                debounceSaveAnnotations();
              }
            });
          }

          // Vérification immédiate et périodique légère au cas où l'événement 'loaded' a déjà eu lieu
          let pollCount = 0;
          const readyPoll = setInterval(() => {
            pollCount++;
            if (hasLoadedAnnotations || pollCount > 150) {
              clearInterval(readyPoll);
              return;
            }
            restoreAnnotationsForActiveDoc();
          }, 150);

          // 6. Sauvegarde automatique périodique toutes les 30 secondes (30 000 ms)
          clearInterval(autoSaveIntervalId);
          autoSaveIntervalId = setInterval(() => {
            saveCurrentAnnotationsNow();
          }, 30000);

          // 7. Mode annotation combiné en vue côte à côte (synchronisation barre + outil actif)
          try {
            let hostWin = window;
            try {
              if (window.top && window.top.location && window.top.location.origin === window.location.origin) {
                hostWin = window.top;
              }
            } catch (_) {}
            if (!hostWin.__wgSplitToolSync) {
              hostWin.__wgSplitToolSync = {
                listeners: new Map(),
                lastToolbar: null,
                lastToolId: undefined
              };
            }
            const syncBus = hostWin.__wgSplitToolSync;
            const syncId = 'epdf_' + Math.random().toString(36).slice(2, 10);
            const uiPlugin = registry.getPlugin ? registry.getPlugin('ui') : null;
            const uiApi = uiPlugin && typeof uiPlugin.provides === 'function' ? uiPlugin.provides() : uiPlugin;
            let applyingRemoteSync = false;

            const broadcastSync = (msg) => {
              for (const [id, entry] of Array.from(syncBus.listeners.entries())) {
                if (id === syncId) continue;
                if (!entry || (entry.isAlive && !entry.isAlive())) {
                  syncBus.listeners.delete(id);
                  continue;
                }
                try { entry.apply(msg); } catch (_) {}
              }
            };

            const applyRemoteSync = (msg) => {
              if (!msg) return;
              applyingRemoteSync = true;
              try {
                if (msg.kind === 'toolbar' && uiApi && typeof uiApi.setActiveToolbar === 'function') {
                  const docId = annotationPlugin && typeof annotationPlugin.getActiveDocumentIdOrNull === 'function'
                    ? annotationPlugin.getActiveDocumentIdOrNull()
                    : undefined;
                  uiApi.setActiveToolbar(msg.placement || 'top', msg.slot || 'secondary', msg.toolbarId, docId);
                } else if (msg.kind === 'tool' && typeof annotationApi.setActiveTool === 'function') {
                  annotationApi.setActiveTool(msg.toolId);
                }
              } catch (_) {} finally {
                setTimeout(() => { applyingRemoteSync = false; }, 0);
              }
            };

            syncBus.listeners.set(syncId, {
              apply: applyRemoteSync,
              isAlive: () => !!(dom.container && dom.container.isConnected)
            });

            window.addEventListener('pagehide', () => {
              syncBus.listeners.delete(syncId);
            }, { once: true });

            if (uiApi && typeof uiApi.onToolbarChanged === 'function') {
              uiApi.onToolbarChanged((ev) => {
                if (applyingRemoteSync || !ev) return;
                const toolbarId = ev.toolbarId !== undefined ? ev.toolbarId : (ev.id !== undefined ? ev.id : null);
                const placement = ev.placement || 'top';
                const slot = ev.slot || 'secondary';
                if (placement !== 'top' || slot !== 'secondary') return;
                const msg = { kind: 'toolbar', placement, slot, toolbarId };
                syncBus.lastToolbar = msg;
                broadcastSync(msg);
              });
            }

            if (typeof annotationApi.onActiveToolChange === 'function') {
              annotationApi.onActiveToolChange((ev) => {
                if (applyingRemoteSync) return;
                let toolId = null;
                if (typeof ev === 'string') toolId = ev;
                else if (ev && typeof ev === 'object') {
                  if (ev.tool && typeof ev.tool === 'object') toolId = ev.tool.id || null;
                  else if (typeof ev.tool === 'string') toolId = ev.tool;
                  else if (ev.activeToolId !== undefined) toolId = ev.activeToolId;
                  else if (ev.id !== undefined) toolId = ev.id;
                }
                const msg = { kind: 'tool', toolId };
                syncBus.lastToolId = toolId;
                broadcastSync(msg);
              });
            }

            if (syncBus.listeners.size > 1) {
              setTimeout(() => {
                if (syncBus.lastToolbar && syncBus.lastToolbar.toolbarId) {
                  applyRemoteSync(syncBus.lastToolbar);
                }
                if (syncBus.lastToolId !== undefined && syncBus.lastToolId !== null) {
                  applyRemoteSync({ kind: 'tool', toolId: syncBus.lastToolId });
                }
              }, 350);
            }
          } catch (_) {}

          // 7. Écouteurs de sauvegarde immédiate (gestes de dessin, changement de page, unload, postMessage)
          if (!hasRegisteredLifecycleListeners) {
            hasRegisteredLifecycleListeners = true;
            if (dom.container) {
              const onPointerFinish = () => {
                saveCurrentAnnotationsNow();
                setTimeout(saveCurrentAnnotationsNow, 200);
                setTimeout(saveCurrentAnnotationsNow, 900);
              };
              dom.container.addEventListener('pointerup', onPointerFinish, { passive: true });
              dom.container.addEventListener('mouseup', onPointerFinish, { passive: true });
              dom.container.addEventListener('touchend', onPointerFinish, { passive: true });
            }

            window.addEventListener('beforeunload', saveCurrentAnnotationsNow);
            window.addEventListener('pagehide', saveCurrentAnnotationsNow);
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'hidden') saveCurrentAnnotationsNow();
            });
            window.addEventListener('message', (ev) => {
              if (ev.origin && ev.origin !== window.location.origin) return;
              if (ev.data && ev.data.type === 'wg:reload-annotations-from-storage') {
                skipUnloadSave = true;
                hasLoadedAnnotations = false;
                restoreAnnotationsForActiveDoc().finally(() => {
                  skipUnloadSave = false;
                });
                return;
              }
              if (ev.data && ev.data.type === 'wg:save-annotations-now') {
                const reqId = ev.data.requestId;
                Promise.resolve(saveCurrentAnnotationsNow()).finally(() => {
                  try {
                    const target = ev.source || (window.parent && window.parent !== window ? window.parent : null);
                    if (target && typeof target.postMessage === 'function') {
                      target.postMessage({ type: 'wg:annotations-saved', requestId: reqId }, window.location.origin);
                    }
                  } catch (_) {}
                });
              }
            });

            function deleteSelectedUserAnnotation() {
              const annotationApi = getAnnotationPluginApi(registry);
              if (!annotationApi || typeof annotationApi.getSelectedAnnotation !== 'function') return false;
              const selected = annotationApi.getSelectedAnnotation();
              if (!selected) return false;
              const obj = selected.object || selected;
              const selId = obj && (obj.id || obj.uid);
              const pageIndex = typeof obj?.pageIndex === 'number'
                ? obj.pageIndex
                : (typeof selected.pageIndex === 'number' ? selected.pageIndex : undefined);
              if (!selId || (nativeAnnotationUids.has(selId) && !userAnnotationUids.has(selId))) return false;
              if (pageIndex === undefined) return false;
              if (typeof annotationApi.deleteAnnotation === 'function') {
                annotationApi.deleteAnnotation(pageIndex, selId);
              } else if (typeof annotationApi.deleteAnnotations === 'function') {
                annotationApi.deleteAnnotations([{ pageIndex, id: selId }]);
              } else {
                return false;
              }
              userAnnotationUids.delete(selId);
              hasUserDeletedAnnotations = true;
              if (typeof annotationApi.deselectAnnotation === 'function') annotationApi.deselectAnnotation();
              if (typeof annotationApi.commit === 'function') annotationApi.commit();
              saveCurrentAnnotationsNow();
              return true;
            }

            function clearAllUserAnnotations() {
              const annotationApi = getAnnotationPluginApi(registry);
              if (!annotationApi) return 0;
              const state = extractAnnotationDocState(annotationApi, registry);
              if (!state || !state.byUid) return 0;
              const toDelete = [];
              for (const uid of Object.keys(state.byUid)) {
                const entry = state.byUid[uid];
                const obj = entry && entry.object;
                if (!obj || entry.commitState === 'deleted') continue;
                if (nativeAnnotationUids.has(uid) && !userAnnotationUids.has(uid)) continue;
                if (!isUserAnnotation(obj)) continue;
                toDelete.push({ uid, pageIndex: typeof obj.pageIndex === 'number' ? obj.pageIndex : 0 });
              }
              if (!toDelete.length) return 0;
              if (typeof annotationApi.deleteAnnotations === 'function') {
                annotationApi.deleteAnnotations(toDelete.map((x) => ({ pageIndex: x.pageIndex, id: x.uid })));
              } else if (typeof annotationApi.deleteAnnotation === 'function') {
                toDelete.forEach((x) => annotationApi.deleteAnnotation(x.pageIndex, x.uid));
              }
              toDelete.forEach((x) => userAnnotationUids.delete(x.uid));
              hasUserDeletedAnnotations = true;
              if (typeof annotationApi.deselectAnnotation === 'function') annotationApi.deselectAnnotation();
              if (typeof annotationApi.commit === 'function') annotationApi.commit();
              saveCurrentAnnotationsNow();
              return toDelete.length;
            }

            wgDeleteSelectedFn = deleteSelectedUserAnnotation;
            wgClearAllFn = clearAllUserAnnotations;

            document.addEventListener('keydown', (e) => {
              if (e.key !== 'Delete' && e.key !== 'Backspace') return;
              const targetEl = (typeof e.composedPath === 'function' && e.composedPath()[0]) || e.target;
              if (targetEl && (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable)) {
                return;
              }
              if (deleteSelectedUserAnnotation()) {
                e.preventDefault();
              }
            });
          }
        }).catch(err => {
          clearTimeout(loadingWatchdogTimer);
          console.warn('Erreur registre EmbedPDF:', err);
        });
      }

  function localizeEmbedPdfUI() {
    const s = getEmbedPdfShadowRoot();
    if (!s) return;
    const FR_LABELS = {
      'Hand Tool': 'Main (Déplacer la vue)',
      'Select Text': 'Sélectionner le texte',
      'Highlight': 'Surligner (Vert naturel)',
      'Underline': 'Souligner',
      'Strikeout': 'Barrer',
      'Squiggly': 'Onduler',
      'Ink': 'Dessiner / Stylet',
      'Ink Highlighter': 'Feutre surligneur',
      'Note': 'Note en marge',
      'Comment': 'Commentaire',
      'Zoom In': 'Zoom avant',
      'Zoom Out': 'Zoom arrière',
      'Fit to Width': 'Ajuster à la largeur',
      'Fit to Page': 'Ajuster à la page',
      'Automatic': 'Automatique',
      'Full Screen': 'Plein écran',
      'Thumbnails': 'Vignettes des pages',
      'Outline': 'Plan du document',
      'Search': 'Rechercher dans le document',
      'Print': 'Imprimer',
      'Download': 'Télécharger le PDF',
      'Rotate Clockwise': 'Pivoter vers la droite',
      'Rotate Counterclockwise': 'Pivoter vers la gauche',
      'Settings': 'Paramètres',
      'Annotate': 'Annoter'
    };

    const TEXT_MAP = {
      'page.spreadmode': 'Disposition des pages',
      'page.single': 'Une page',
      'page.twoodd': 'Deux pages (reliure impaire)',
      'page.twoeven': 'Deux pages (reliure paire)',
      'page.scrolllayout': 'Sens de défilement',
      'page.vertical': 'Défilement vertical',
      'page.horizontal': 'Défilement horizontal',
      'page.rotation': 'Rotation des pages',
      'rotate.clockwise': 'Pivoter vers la droite',
      'rotate.counterclockwise': 'Pivoter vers la gauche',
      'document.fullscreen': 'Plein écran',
      'document.open': 'Ouvrir',
      'document.close': 'Fermer',
      'document.print': 'Imprimer',
      'spread mode': 'Disposition des pages',
      'scroll layout': 'Sens de défilement',
      'page rotation': 'Rotation des pages',
      'annotation.styles': 'Styles d’annotation',
      'annotation.style': 'Style',
      'annotation.defaults': 'Valeurs par défaut',
      'annotation.strokecolor': 'Couleur du trait',
      'annotation.fillcolor': 'Couleur de remplissage',
      'annotation.fontcolor': 'Couleur du texte',
      'annotation.fontfamily': 'Police',
      'annotation.fontsize': 'Taille du texte',
      'annotation.strokewidth': 'Épaisseur du trait',
      'annotation.opacity': 'Opacité',
      'annotation.blendmode': 'Mode de fusion',
      'annotation.borderstyle': 'Style de bordure',
      'annotation.textalign': 'Alignement du texte',
      'annotation.verticalalign': 'Alignement vertical',
      'annotation.rotation': 'Rotation',
      'blendmode.normal': 'Normal',
      'blendmode.multiply': 'Produit',
      'blendmode.screen': 'Superposition',
      'blendmode.overlay': 'Incrustation',
      'blendmode.darken': 'Obscurcir',
      'blendmode.lighten': 'Éclaircir',
      'blendmode.colordodge': 'Densité couleur -',
      'blendmode.colorburn': 'Densité couleur +',
      'blendmode.hardlight': 'Lumière crue',
      'blendmode.softlight': 'Lumière tamisée',
      'blendmode.difference': 'Différence',
      'blendmode.exclusion': 'Exclusion',
      'blendmode.hue': 'Teinte',
      'blendmode.saturation': 'Saturation',
      'blendmode.color': 'Couleur',
      'blendmode.luminosity': 'Luminosité'
    };

    if (VIEWER_UI_LANG === 'fr') {
      s.querySelectorAll('button, [title], [aria-label]').forEach(el => {
        const title = el.getAttribute('title');
        if (title && FR_LABELS[title]) {
          el.setAttribute('title', FR_LABELS[title]);
        }
        const aria = el.getAttribute('aria-label');
        if (aria && FR_LABELS[aria]) {
          el.setAttribute('aria-label', FR_LABELS[aria]);
        }
      });

      s.querySelectorAll('*, option').forEach(el => {
        if (el.children.length === 0 && el.textContent) {
          const raw = el.textContent.trim().toLowerCase();
          if (TEXT_MAP[raw]) {
            el.textContent = TEXT_MAP[raw];
          }
        }
      });
    }

    // Injection des vrais boutons Corbeille & Gomme uniquement dans la barre principale d'annotation (à côté de Rétablir/Redo/Rehacer)
    if (!s.getElementById('wg-shadow-annot-trash')) {
      let anchorBtn = null;
      s.querySelectorAll('button').forEach((b) => {
        const lbl = (b.getAttribute('title') || b.getAttribute('aria-label') || '').trim();
        if (lbl === 'Rétablir' || lbl === 'Redo' || lbl === 'Rehacer') {
          anchorBtn = b;
        }
      });
      if (anchorBtn && anchorBtn.parentElement) {
        const subBar = anchorBtn.parentElement;
        const bar = (subBar.parentElement && subBar.parentElement.children.length >= 2) ? subBar.parentElement : subBar;
        bar.style.flexWrap = 'nowrap';
        bar.style.alignItems = 'center';
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.style.cssText = 'display:inline-block;width:1px;height:20px;background:rgba(148,163,184,0.45);margin:0 4px;vertical-align:middle;flex-shrink:0;';

        const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
        const btnDim = isCoarsePointer ? '44px' : '32px';

        const makeIconBtn = (id, title, svgMarkup, hoverColor) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = id;
          btn.title = title;
          btn.setAttribute('aria-label', title);
          btn.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:${btnDim};height:${btnDim};min-width:${btnDim};min-height:${btnDim};border:none;border-radius:6px;background:transparent;color:currentColor;cursor:pointer;padding:0;flex-shrink:0;transition:background 0.15s ease,color 0.15s ease;`;
          btn.innerHTML = svgMarkup;
          btn.addEventListener('mouseenter', () => { btn.style.background = hoverColor; });
          btn.addEventListener('mouseleave', () => { if (!btn.getAttribute('aria-pressed') || btn.getAttribute('aria-pressed') !== 'true') btn.style.background = 'transparent'; });
          return btn;
        };

        const trashIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="trash" focusable="false"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
        const eraserIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="eraser" focusable="false"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>';

        let wgEraserMode = false;
        const trashBtn = makeIconBtn('wg-shadow-annot-trash', VIEWER_L10N.trashTitle, trashIcon, 'rgba(220,38,38,0.12)');
        const eraserBtn = makeIconBtn('wg-shadow-annot-clear', VIEWER_L10N.eraserTitle, eraserIcon, 'rgba(217,119,6,0.14)');

        function setEraserMode(on) {
          wgEraserMode = !!on;
          eraserBtn.setAttribute('aria-pressed', wgEraserMode ? 'true' : 'false');
          eraserBtn.style.background = wgEraserMode ? 'rgba(245,158,11,0.22)' : 'transparent';
          eraserBtn.style.outline = wgEraserMode ? '2px solid #d97706' : 'none';
          if (dom.container) dom.container.style.cursor = wgEraserMode ? 'crosshair' : '';
          if (wgEraserMode) {
            try {
              const api = activeEmbedRegistry ? getAnnotationPluginApi(activeEmbedRegistry) : null;
              if (api && typeof api.setActiveTool === 'function') api.setActiveTool(null);
            } catch (_) {}
            // Désactiver un éventuel outil de dessin actif dans la barre
            s.querySelectorAll('button[aria-pressed="true"], button[data-active="true"]').forEach((b) => {
              if (b !== eraserBtn && b !== trashBtn) {
                try { b.click(); } catch (_) {}
              }
            });
          }
        }

        trashBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setEraserMode(false);
          if (typeof wgDeleteSelectedFn === 'function') wgDeleteSelectedFn();
        });
        eraserBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setEraserMode(!wgEraserMode);
        });

        let eraserPointerDown = false;
        const eraseTouchedAt = () => {
          if (!wgEraserMode || typeof wgDeleteSelectedFn !== 'function') return;
          setTimeout(() => { wgDeleteSelectedFn(); }, 60);
        };
        s.addEventListener('pointerup', (e) => {
          if (!wgEraserMode) return;
          if (e.target && e.target.closest && e.target.closest('#wg-shadow-annot-clear, #wg-shadow-annot-trash')) return;
          eraserPointerDown = false;
          eraseTouchedAt();
        }, true);
        s.addEventListener('pointerdown', (e) => {
          if (!wgEraserMode) return;
          if (e.target && e.target.closest && e.target.closest('#wg-shadow-annot-clear, #wg-shadow-annot-trash')) return;
          eraserPointerDown = true;
          eraseTouchedAt();
        }, true);
        s.addEventListener('pointermove', () => {
          if (wgEraserMode && eraserPointerDown) eraseTouchedAt();
        }, true);
        s.addEventListener('click', (e) => {
          const btn = e.target && e.target.closest ? e.target.closest('button') : null;
          if (!btn || btn === eraserBtn || btn === trashBtn || !wgEraserMode) return;
          const lbl = (btn.getAttribute('title') || btn.getAttribute('aria-label') || btn.textContent || '').trim();
          if (/Surligner|Souligner|Biffer|Onduler|Dessin|Feutre|Note|Commentaire|Lire/i.test(lbl)) {
            setEraserMode(false);
          }
        }, true);

        bar.appendChild(sep);
        bar.appendChild(trashBtn);
        bar.appendChild(eraserBtn);
      }
    }

    // Filet de sécurité anti-blocage : si une modale d'erreur technique apparaît dans le ShadowRoot,
    // offrir une bascule instantanée vers le moteur natif sans laisser l'utilisateur bloqué
    s.querySelectorAll('button').forEach(btn => {
      const text = btn.textContent ? btn.textContent.trim() : '';
      if (text.includes('documentError') || text.includes('Ouvrir dans le navigateur') || text.includes('Fermer') || text.includes('close')) {
        const dialogParent = btn.closest('[role="dialog"]') || btn.parentElement;
        if (dialogParent && (dialogParent.textContent.includes('Failed to fetch') || dialogParent.textContent.includes('documentError') || dialogParent.textContent.includes('Impossible de charger'))) {
          (window.WGIcons ? window.WGIcons.setLabel(btn, 'Ouvrir avec le lecteur du navigateur') : btn.textContent = 'Ouvrir avec le lecteur du navigateur');
          btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dom.container) {
              dom.container.textContent = '';
              const fallbackIframe = document.createElement('iframe');
              fallbackIframe.style.cssText = 'width:100%;height:100%;border:none;';
              fallbackIframe.src = getSafeLocalDocUrl(fullDocUrl);
              dom.container.appendChild(fallbackIframe);
            }
          };
        }
      }
    });
  }

      // Observation et injection continue des styles personnalisés et traductions
      const s = getEmbedPdfShadowRoot();
      if (s) {
        injectEmbedPDFStyles();
        localizeEmbedPdfUI();
        try {
          const obs = new MutationObserver(() => {
            if (!s.getElementById('wg-embedpdf-custom-ui-rules')) {
              injectEmbedPDFStyles();
            }
            if (isDocDark && !s.getElementById('wg-doc-dark-mode-style')) {
              applyDocDarkMode(true);
            }
            localizeEmbedPdfUI();
          });
          obs.observe(s, { childList: true, subtree: true });
        } catch (_) {}
      }
      setTimeout(() => { injectEmbedPDFStyles(); localizeEmbedPdfUI(); }, 80);
      setTimeout(() => { injectEmbedPDFStyles(); localizeEmbedPdfUI(); }, 300);
      setTimeout(() => { injectEmbedPDFStyles(); localizeEmbedPdfUI(); }, 800);
      setTimeout(() => { injectEmbedPDFStyles(); localizeEmbedPdfUI(); }, 1800);

    } catch (err) {
      console.error('Erreur initialisation EmbedPDF:', err);
      // Secours immédiat : lecteur natif si échec de chargement WebAssembly
      dom.container.textContent = '';
      const fallbackIframe = document.createElement('iframe');
      fallbackIframe.style.cssText = 'width:100%;height:100%;border:none;';
      fallbackIframe.src = getSafeLocalDocUrl(fullDocUrl);
      dom.container.appendChild(fallbackIframe);
    }

    scheduleIntegrityCheck();
  }

  // Empêcher l'importation de fichiers PDF externes par glisser-déposer
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  }, false);
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
  }, false);

  function openDocument(fileUrl) {
    const safeFile = getSafeDocUrl(fileUrl);
    if (safeFile === currentTargetFile && (embedViewerInstance || document.getElementById('viewer-image-el'))) return;

    // Mise à jour de l'URL sans rechargement
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('file', safeFile);
    window.history.replaceState({}, '', newUrl.toString());

    initEmbedPDF(safeFile);
  }

  // Bouton Retour : respecte la cible locale ou le portail de réciprocité (/en/, /es/, /reciprocite.html)
  const backBtn = document.querySelector('.viewer-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetHref = backBtn.getAttribute('href');
      if (targetHref && (targetHref.startsWith('/') || targetHref.startsWith('index.html'))) {
        window.location.href = targetHref.startsWith('index.html') ? '/' : targetHref;
      } else if (window.location.pathname.startsWith('/en/')) {
        window.location.href = '/en/';
      } else if (window.location.pathname.startsWith('/es/')) {
        window.location.href = '/es/';
      } else {
        window.location.href = '/';
      }
    });
  }

  // Configuration du sélecteur de documents
  if (dom.docSelect) {
    dom.docSelect.addEventListener('change', () => {
      const val = dom.docSelect.value;
      if (val === '__open_drive__') {
        const langPrefix = window.location.pathname.startsWith('/en/') ? '/en/' : (window.location.pathname.startsWith('/es/') ? '/es/' : '/');
        window.location.href = `${langPrefix}dossier-journalistes.html`;
        return;
      }
      if (DOCS_CATALOG[val]) {
        openDocument(DOCS_CATALOG[val].file);
      } else {
        openDocument(val);
      }
    });
  }

  // Bascule du thème clair/sombre
  if (dom.btnThemeToggle) {
    dom.btnThemeToggle.addEventListener('click', () => {
      const current = getCurrentTheme();
      const next = current === 'dark' ? 'light' : 'dark';
      applyViewerTheme(next);
    });
  }

  // Gestion de la notice de téléchargement et d'intégrité (modale)
  if (dom.btnDownload) {
    dom.btnDownload.addEventListener('click', () => {
      openDownloadLicenseModal();
    });
  }

  function getDocMeta(targetFile) {
    if (!targetFile) return { title: 'Document', file: '' };
    const clean = String(targetFile).replace(/^\/+/, '');
    const filename = clean.split('/').pop();

    for (const doc of Object.values(DOCS_CATALOG)) {
      if (doc.file === targetFile || doc.file === clean || doc.file.endsWith('/' + filename)) return doc;
      if (filename.includes('89-det') && (doc.file.includes('89-pp') || doc.file.includes('89-det'))) return doc;
      if (filename.includes('89-pp') && (doc.file.includes('89-pp') || doc.file.includes('89-det'))) return doc;
    }

    const name = filename || targetFile;
    return {
      title: name,
      badge: "Pièce Documentaire",
      sha256: "Vérification locale recommandée via shasum -a 256",
      citation: `Guindon, W. (2026). Archive documentaire SEM-26-003. ${name}`,
      file: targetFile
    };
  }

  function openDownloadLicenseModal() {
    const meta = getDocMeta(currentTargetFile);
    if (dom.licenseTitle) dom.licenseTitle.textContent = meta.title;
    if (dom.licenseBadgePill) (window.WGIcons ? window.WGIcons.setLabel(dom.licenseBadgePill, meta.badge || "Pièce Officielle") : dom.licenseBadgePill.textContent = meta.badge || "Pièce Officielle");
    if (dom.licenseHash) {
      (window.WGIcons ? window.WGIcons.setLabel(dom.licenseHash, /^[a-f0-9]{64}$/i.test(meta.sha256 || '')
        ? meta.sha256
        : (window.WGProbatoryTools ? window.WGProbatoryTools.I18N.shaVerifying : "Calcul SHA-256 en cours…")) : dom.licenseHash.textContent = /^[a-f0-9]{64}$/i.test(meta.sha256 || '')
        ? meta.sha256
        : (window.WGProbatoryTools ? window.WGProbatoryTools.I18N.shaVerifying : "Calcul SHA-256 en cours…"));
    }
    if (dom.licenseCitation) dom.licenseCitation.textContent = meta.citation || meta.title;

    if (window.WGProbatoryTools && typeof window.WGProbatoryTools.verifyLiveSha256 === 'function') {
      const refHash = /^[a-f0-9]{64}$/i.test(meta.sha256 || '') ? meta.sha256 : null;
      window.WGProbatoryTools.verifyLiveSha256(currentTargetFile, { expectedSha256: refHash })
        .then((res) => {
          if (res && res.computedHash && dom.licenseHash) {
            dom.licenseHash.textContent = res.computedHash;
          }
          window.WGProbatoryTools.updateIntegrityBadges(res);
        })
        .catch(() => {});
    }

    if (dom.licenseDialog && typeof dom.licenseDialog.showModal === 'function') {
      dom.licenseDialog.showModal();
    }
  }

  if (dom.btnLicenseClose) {
    dom.btnLicenseClose.addEventListener('click', () => {
      if (dom.licenseDialog) dom.licenseDialog.close();
    });
  }

  function resolveSafeDownloadTarget() {
    const safeTarget = getSafeDocUrl(currentTargetFile);
    const safeDownloadUrl = new URL(safeTarget, window.location.origin);
    const host = safeDownloadUrl.hostname.toLowerCase();
    const isAllowedArchive = host === 'archive.org' || host === 'web.archive.org' || host.endsWith('.archive.org');
    const finalHref = (safeDownloadUrl.origin === window.location.origin || isAllowedArchive)
      ? safeDownloadUrl.href
      : (window.location.origin + '/assets/docs/observations-reponse-canada-sem26003.pdf');
    const filename = safeTarget.split('/').pop().split('?')[0] || 'document.pdf';
    return { finalHref, filename, isLocalOrigin: safeDownloadUrl.origin === window.location.origin };
  }

  function downloadTextBlob(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (dom.licenseCheckbox) {
    dom.licenseCheckbox.addEventListener('change', () => {
      const disabled = !dom.licenseCheckbox.checked;
      if (dom.btnConfirmDownload) dom.btnConfirmDownload.disabled = disabled;
      if (dom.btnDownloadWatermarked) dom.btnDownloadWatermarked.disabled = disabled;
    });
  }

  // Téléchargement probatoire intact : binaire original strictement identique au SHA-256 affiché et signatures PKCS#7 préservées
  if (dom.btnConfirmDownload) {
    dom.btnConfirmDownload.addEventListener('click', () => {
      const { finalHref, filename } = resolveSafeDownloadTarget();
      if (dom.licenseDialog) dom.licenseDialog.close();
      const a = document.createElement('a');
      a.href = finalHref;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }

  // Copie de travail estampillée (horodatée côté client via pdf-lib, distincte de l'original certifié SHA-256)
  if (dom.btnDownloadWatermarked) {
    dom.btnDownloadWatermarked.addEventListener('click', () => {
      const { finalHref, filename, isLocalOrigin } = resolveSafeDownloadTarget();
      const suffix = VIEWER_UI_LANG === 'en' ? '-working-copy.pdf' : (VIEWER_UI_LANG === 'es' ? '-copia-trabajo.pdf' : '-copie-travail.pdf');
      const stampedName = filename.replace(/\.pdf$/i, '') + suffix;
      if (dom.licenseDialog) dom.licenseDialog.close();

      if (finalHref.toLowerCase().endsWith('.pdf') && isLocalOrigin) {
        const originSource = `https://williamguindon.me${window.location.pathname}${window.location.search || ''}`;
        if (typeof window.wgDownloadWatermarkedPdf === 'function') {
          window.wgDownloadWatermarkedPdf(finalHref, stampedName, originSource);
          return;
        }
        const s = document.createElement('script');
        s.src = '/assets/js/wg-pdf-watermark.js';
        s.onload = () => {
          if (typeof window.wgDownloadWatermarkedPdf === 'function') {
            window.wgDownloadWatermarkedPdf(finalHref, stampedName, originSource);
          }
        };
        document.head.appendChild(s);
        return;
      }

      const a = document.createElement('a');
      a.href = finalHref;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }

  if (dom.btnExportBibtex) {
    dom.btnExportBibtex.addEventListener('click', () => {
      const meta = getDocMeta(currentTargetFile);
      const slug = String(meta.file || currentTargetFile || 'sem26003').split('/').pop().replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_pdf$/i, '');
      const authorField = meta.isOriginalWork ? 'Guindon, William' : (meta.author || 'Commission de coopération environnementale');
      const shaNote = meta.sha256 && /^[a-f0-9]{64}$/i.test(meta.sha256) ? ` · SHA-256: ${meta.sha256}` : '';
      const bib = `@misc{sem26003_${slug},\n  author = {${authorField}},\n  title = {${meta.title}},\n  year = {2026},\n  howpublished = {Registre public CCE SEM-26-003},\n  url = {https://williamguindon.me/viewer.html?file=${encodeURIComponent(currentTargetFile)}},\n  note = {${meta.license || 'Dossier public SEM-26-003'}${shaNote}}\n}\n`;
      downloadTextBlob(`${slug}.bib`, bib, 'application/x-bibtex;charset=utf-8');
    });
  }

  if (dom.btnExportRis) {
    dom.btnExportRis.addEventListener('click', () => {
      const meta = getDocMeta(currentTargetFile);
      const slug = String(meta.file || currentTargetFile || 'sem26003').split('/').pop().replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_pdf$/i, '');
      const authorField = meta.isOriginalWork ? 'Guindon, William' : (meta.author || 'Commission de coopération environnementale');
      const shaNote = meta.sha256 && /^[a-f0-9]{64}$/i.test(meta.sha256) ? ` · SHA-256: ${meta.sha256}` : '';
      const ris = `TY  - ELEC\nAU  - ${authorField}\nTI  - ${meta.title}\nPY  - 2026\nPB  - Commission de coopération environnementale\nUR  - https://williamguindon.me/viewer.html?file=${encodeURIComponent(currentTargetFile)}\nM3  - Dossier CCE SEM-26-003\nN1  - ${meta.license || 'Dossier public SEM-26-003'}${shaNote}\nER  - \n`;
      downloadTextBlob(`${slug}.ris`, ris, 'application/x-research-info-systems;charset=utf-8');
    });
  }

  if (dom.btnCopyHash && dom.licenseHash) {
    const origCopyHashText = (dom.btnCopyHash.textContent || '').trim() || VIEWER_L10N.copyHash;
    dom.btnCopyHash.addEventListener('click', () => {
      navigator.clipboard.writeText(dom.licenseHash.textContent).then(() => {
        (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyHash, VIEWER_L10N.copied) : dom.btnCopyHash.textContent = VIEWER_L10N.copied);
        setTimeout(() => { (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyHash, origCopyHashText) : dom.btnCopyHash.textContent = origCopyHashText); }, 2000);
      });
    });
  }

  if (dom.btnCopyCitation && dom.licenseCitation) {
    const origCopyCiteText = (dom.btnCopyCitation.textContent || '').trim() || VIEWER_L10N.copy;
    dom.btnCopyCitation.addEventListener('click', () => {
      navigator.clipboard.writeText(dom.licenseCitation.textContent).then(() => {
        (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyCitation, VIEWER_L10N.copied) : dom.btnCopyCitation.textContent = VIEWER_L10N.copied);
        setTimeout(() => { (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyCitation, origCopyCiteText) : dom.btnCopyCitation.textContent = origCopyCiteText); }, 2000);
      });
    });
  }

  if (dom.btnCopyShareLink) {
    const origShareText = (dom.btnCopyShareLink.textContent || '').trim() || VIEWER_L10N.copyShareLink;
    dom.btnCopyShareLink.addEventListener('click', () => {
      const langPrefix = VIEWER_UI_LANG === 'en' ? '/en/' : (VIEWER_UI_LANG === 'es' ? '/es/' : '/');
      const shareUrl = `${window.location.origin}${langPrefix}viewer.html?file=${encodeURIComponent(currentTargetFile)}`;
      navigator.clipboard.writeText(shareUrl).then(() => {
        (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyShareLink, VIEWER_L10N.linkCopied) : dom.btnCopyShareLink.textContent = VIEWER_L10N.linkCopied);
        setTimeout(() => { (window.WGIcons ? window.WGIcons.setLabel(dom.btnCopyShareLink, origShareText) : dom.btnCopyShareLink.textContent = origShareText); }, 2500);
      });
    });
  }

  // À propos et Licences
  if (dom.btnAbout && dom.aboutDialog) {
    dom.btnAbout.addEventListener('click', () => {
      if (typeof dom.aboutDialog.showModal === 'function') {
        dom.aboutDialog.showModal();
      }
    });
  }

  if (dom.btnAboutClose && dom.aboutDialog) {
    dom.btnAboutClose.addEventListener('click', () => {
      dom.aboutDialog.close();
    });
  }

  if (dom.btnAboutOk && dom.aboutDialog) {
    dom.btnAboutOk.addEventListener('click', () => {
      dom.aboutDialog.close();
    });
  }

  if (dom.licenseDialog) {
    dom.licenseDialog.addEventListener('click', (e) => {
      const rect = dom.licenseDialog.getBoundingClientRect();
      const isIn = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
      if (!isIn) dom.licenseDialog.close();
    });
  }

  if (dom.aboutDialog) {
    dom.aboutDialog.addEventListener('click', (e) => {
      const rect = dom.aboutDialog.getBoundingClientRect();
      const isIn = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
      if (!isIn) dom.aboutDialog.close();
    });
  }

  // Bascule du mode Document Sombre / Inversion manuelle
  if (dom.btnDocDark) {
    dom.btnDocDark.addEventListener('click', () => {
      applyDocDarkMode(!isDocDark, true);
    });
  }

  function getSelectedDocText() {
    try {
      if (window.getSelection) {
        const sel = window.getSelection().toString().trim();
        if (sel) return sel;
      }
    } catch (_) {}
    return '';
  }

  function getDocTranslationEntry(targetFile) {
    if (!targetFile) return null;
    const clean = String(targetFile).replace(/^\/+/, '');
    if (DOCS_TRANSLATIONS[clean]) return DOCS_TRANSLATIONS[clean];
    if (DOCS_TRANSLATIONS['/' + clean]) return DOCS_TRANSLATIONS['/' + clean];
    const filename = clean.split('/').pop();
    for (const [k, v] of Object.entries(DOCS_TRANSLATIONS)) {
      if (k.endsWith('/' + filename) || k === filename) return v;
    }
    if (filename.includes('89-det') || filename.includes('89-pp')) {
      for (const [k, v] of Object.entries(DOCS_TRANSLATIONS)) {
        if (k.includes('89-pp') || k.includes('89-det')) return v;
      }
    }
    return null;
  }

  function getBilingualPair(targetFile) {
    if (!targetFile) return null;
    const clean = String(targetFile).replace(/^\/+/, '');
    if (BILINGUAL_PAIRS[clean]) return BILINGUAL_PAIRS[clean];
    if (BILINGUAL_PAIRS['/' + clean]) return BILINGUAL_PAIRS['/' + clean];
    const filename = clean.split('/').pop();
    for (const [k, v] of Object.entries(BILINGUAL_PAIRS)) {
      if (k.endsWith('/' + filename) || k === filename) return v;
    }
    return null;
  }

  function updateTranslateModal() {
    const lang = dom.selectTranslateLang ? dom.selectTranslateLang.value : 'en';
    const meta = getDocMeta(currentTargetFile);

    if (dom.translateDocLabel) {
      (window.WGIcons ? window.WGIcons.setLabel(dom.translateDocLabel, meta.title || currentTargetFile) : dom.translateDocLabel.textContent = meta.title || currentTargetFile);
    }

    // Version officielle bilingue si disponible
    const pair = getBilingualPair(currentTargetFile);
    if (pair && dom.bilingualBox) {
      dom.bilingualBox.style.display = 'block';
      if (dom.btnOpenOfficialEnglish) {
        dom.btnOpenOfficialEnglish.onclick = () => {
          openDocument(pair);
          if (dom.translateDialog) dom.translateDialog.close();
        };
      }
    } else if (dom.bilingualBox) {
      dom.bilingualBox.style.display = 'none';
    }

    // Texte source
    const textVal = dom.textToTranslate ? dom.textToTranslate.value.trim() : '';
    const defaultMetaText = `${meta.title}\n\n${meta.citation || ''}\n\nType : ${meta.type || ''}`.trim();

    // Traduction officielle ou extrait
    const docTrans = getDocTranslationEntry(currentTargetFile);
    const officialSummary = (docTrans && docTrans[lang]) ? docTrans[lang] : null;

    if (!textVal || textVal === defaultMetaText) {
      if (officialSummary) {
        if (dom.translateOutput) dom.translateOutput.textContent = officialSummary;
        if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, `Traduction officielle certifiée (${lang.toUpperCase()})`) : dom.translateStatus.textContent = `Traduction officielle certifiée (${lang.toUpperCase()})`);
      } else {
        if (dom.translateOutput) {
          (window.WGIcons ? window.WGIcons.setLabel(dom.translateOutput, `Titre : ${meta.title}\n\nCitation : ${meta.citation || 'SEM-26-003'}\n\n💡 Cliquez sur « Traduire sur Google Traduction ↗ » ci-dessous pour traduire ce document ou un extrait sélectionné.`) : dom.translateOutput.textContent = `Titre : ${meta.title}\n\nCitation : ${meta.citation || 'SEM-26-003'}\n\n💡 Cliquez sur « Traduire sur Google Traduction ↗ » ci-dessous pour traduire ce document ou un extrait sélectionné.`);
        }
        if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, `Notice (${lang.toUpperCase()})`) : dom.translateStatus.textContent = `Notice (${lang.toUpperCase()})`);
      }
    } else {
      // Extrait sélectionné personnalisé
      if (dom.translateOutput) {
        (window.WGIcons ? window.WGIcons.setLabel(dom.translateOutput, `Extrait sélectionné (${textVal.length} caractères) :\n"${textVal}"\n\n👉 Cliquez ci-dessous sur « Traduire sur Google Traduction ↗ » ou « DeepL ↗ » pour ouvrir la traduction instantanée de ce passage sans aucune limite de taille.\n\n${officialSummary ? ('---\nNotice officielle du document :\n' + officialSummary) : ''}`) : dom.translateOutput.textContent = `Extrait sélectionné (${textVal.length} caractères) :\n"${textVal}"\n\n👉 Cliquez ci-dessous sur « Traduire sur Google Traduction ↗ » ou « DeepL ↗ » pour ouvrir la traduction instantanée de ce passage sans aucune limite de taille.\n\n${officialSummary ? ('---\nNotice officielle du document :\n' + officialSummary) : ''}`);
      }
      if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, `Extrait personnalisé (${lang.toUpperCase()})`) : dom.translateStatus.textContent = `Extrait personnalisé (${lang.toUpperCase()})`);
    }

    // Mise à jour des liens externes sécurisés
    const textForExternal = textVal || defaultMetaText;
    if (dom.btnGoogleTranslateWeb) {
      dom.btnGoogleTranslateWeb.href = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(lang)}&text=${encodeURIComponent(textForExternal)}&op=translate`;
    }

    if (dom.btnDeeplTranslateWeb) {
      dom.btnDeeplTranslateWeb.href = `https://www.deepl.com/translator#fr/${encodeURIComponent(lang)}/${encodeURIComponent(textForExternal.slice(0, 1500))}`;
    }

    const fullDocUrl = `https://williamguindon.me/${currentTargetFile}`;
    if (dom.btnFullDocTranslateExternal) {
      dom.btnFullDocTranslateExternal.href = `https://translate.google.com/translate?sl=auto&tl=${encodeURIComponent(lang)}&u=${encodeURIComponent(fullDocUrl)}`;
    }
  }

  if (dom.selectTranslateLang) {
    dom.selectTranslateLang.addEventListener('change', updateTranslateModal);
  }

  if (dom.textToTranslate) {
    dom.textToTranslate.addEventListener('input', updateTranslateModal);
  }

  if (dom.btnUseSelection) {
    dom.btnUseSelection.addEventListener('click', () => {
      const sel = getSelectedDocText();
      if (sel) {
        if (dom.textToTranslate) {
          dom.textToTranslate.value = sel;
          updateTranslateModal();
        }
      } else {
        if (dom.translateStatus) {
          (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, 'Aucun texte sélectionné au curseur') : dom.translateStatus.textContent = 'Aucun texte sélectionné au curseur');
          setTimeout(() => {
            updateTranslateModal();
          }, 2000);
        }
      }
    });
  }

  if (dom.btnTranslateAction) {
    dom.btnTranslateAction.addEventListener('click', async () => {
      const textToTranslate = (dom.textToTranslate && dom.textToTranslate.value.trim()) || '';
      if (!textToTranslate) {
        if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, 'Veuillez saisir ou sélectionner du texte à traduire.') : dom.translateStatus.textContent = 'Veuillez saisir ou sélectionner du texte à traduire.');
        return;
      }

      const targetLang = (dom.selectTranslateLang && dom.selectTranslateLang.value) || 'en';
      if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, `Traduction automatique (${targetLang.toUpperCase()}) via Google Traduction…`) : dom.translateStatus.textContent = `Traduction automatique (${targetLang.toUpperCase()}) via Google Traduction…`);
      if (dom.translateOutput) (window.WGIcons ? window.WGIcons.setLabel(dom.translateOutput, 'Traduction en cours…') : dom.translateOutput.textContent = 'Traduction en cours…');
      try {
        const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(textToTranslate)}`;
        const gtxRes = await fetch(gtxUrl);
        if (gtxRes.ok) {
          const gtxData = await gtxRes.json();
          if (gtxData && Array.isArray(gtxData[0])) {
            const gtxTrans = gtxData[0].map(s => s[0]).join('');
            if (gtxTrans && gtxTrans.trim()) {
              if (dom.translateOutput) dom.translateOutput.textContent = gtxTrans.trim();
              if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, `Traduction automatique (${targetLang.toUpperCase()})`) : dom.translateStatus.textContent = `Traduction automatique (${targetLang.toUpperCase()})`);
              return;
            }
          }
        }
        throw new Error('Service de traduction indisponible');
      } catch (err) {
        if (dom.translateStatus) (window.WGIcons ? window.WGIcons.setLabel(dom.translateStatus, 'Erreur lors de la traduction') : dom.translateStatus.textContent = 'Erreur lors de la traduction');
        if (dom.translateOutput) dom.translateOutput.textContent = `Impossible d'obtenir la traduction automatique (${err.message}). Veuillez utiliser les liens directs vers Google Traduction ou DeepL ci-dessous.`;
      }
    });
  }

  // Gestion de la modale de Traduction (Ouverture & Fermeture sécurisée)
  const closeTranslateModal = () => {
    if (dom.translateDialog) {
      try {
        if (typeof dom.translateDialog.close === 'function') {
          dom.translateDialog.close();
        }
      } catch (err) {}
      dom.translateDialog.removeAttribute('open');
      dom.translateDialog.style.display = 'none';
    }
  };

  const openTranslateModal = () => {
    const sel = getSelectedDocText();
    const meta = getDocMeta(currentTargetFile);
    const defaultMetaText = `${meta.title}\n\n${meta.citation || ''}\n\nType : ${meta.type || ''}`.trim();

    if (dom.textToTranslate) {
      if (sel) {
        dom.textToTranslate.value = sel;
        if (dom.btnTranslateAction) dom.btnTranslateAction.click();
      } else if (!dom.textToTranslate.value.trim()) {
        dom.textToTranslate.value = defaultMetaText;
      }
    }

    updateTranslateModal();
    if (dom.translateDialog) {
      dom.translateDialog.style.display = '';
      if (typeof dom.translateDialog.showModal === 'function') {
        try {
          dom.translateDialog.showModal();
        } catch (e) {
          dom.translateDialog.setAttribute('open', '');
        }
      } else {
        dom.translateDialog.setAttribute('open', '');
      }
    }
  };

  // Fermé obligatoirement par défaut
  closeTranslateModal();

  function redirectToLecteur(doc, lang, theme) {
    const safeDoc = getSafeDocUrl(doc);
    const langPrefix = window.location.pathname.startsWith('/en/') ? '/en/' : (window.location.pathname.startsWith('/es/') ? '/es/' : '/');
    const safeUrl = new URL(`${langPrefix}lecteur.html`, window.location.origin);
    safeUrl.searchParams.set('file', safeDoc);
    if (lang) safeUrl.searchParams.set('lang', lang);
    if (theme) safeUrl.searchParams.set('theme', theme);
    safeUrl.searchParams.set('tab', 'translation');
    const curParams = new URLSearchParams(window.location.search);
    if (curParams.get('preview') === '1') {
      safeUrl.searchParams.set('preview', '1');
    }
    window.location.href = safeUrl.pathname + safeUrl.search;
  }

  if (dom.btnTranslateDoc) {
    dom.btnTranslateDoc.addEventListener('click', () => {
      openTranslateModal();
    });
  }

  if (dom.btnTranslateClose) {
    dom.btnTranslateClose.addEventListener('click', closeTranslateModal);
  }

  const btnFooterTranslateClose = document.getElementById('btn-embedpdf-translate-footer-close');
  if (btnFooterTranslateClose) {
    btnFooterTranslateClose.addEventListener('click', closeTranslateModal);
  }

  if (dom.translateDialog) {
    dom.translateDialog.addEventListener('click', (e) => {
      const rect = dom.translateDialog.getBoundingClientRect();
      const isInDialog = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
      if (!isInDialog) {
        closeTranslateModal();
      }
    });
    dom.translateDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeTranslateModal();
    });
  }

  if (dom.btnTranslateCopy) {
    const origTranslateCopyText = (dom.btnTranslateCopy.textContent || '').trim() || VIEWER_L10N.copyTranslation;
    dom.btnTranslateCopy.addEventListener('click', () => {
      if (!dom.translateOutput || !dom.translateOutput.textContent) return;
      navigator.clipboard.writeText(dom.translateOutput.textContent).then(() => {
        (window.WGIcons ? window.WGIcons.setLabel(dom.btnTranslateCopy, VIEWER_L10N.copied) : dom.btnTranslateCopy.textContent = VIEWER_L10N.copied);
        setTimeout(() => { (window.WGIcons ? window.WGIcons.setLabel(dom.btnTranslateCopy, origTranslateCopyText) : dom.btnTranslateCopy.textContent = origTranslateCopyText); }, 2000);
      });
    });
  }

  if (dom.btnSwitchToPageTranslation) {
    dom.btnSwitchToPageTranslation.addEventListener('click', () => {
      const lang = dom.selectTranslateLang ? dom.selectTranslateLang.value : 'en';
      const theme = getCurrentTheme();
      redirectToLecteur(currentTargetFile, lang, theme);
    });
  }

  // Écoute des messages cross-fenêtres (même origine uniquement, ex: dossier-journalistes.html)
  window.addEventListener('message', (e) => {
    if (e.origin && e.origin !== window.location.origin) return;
    if (e.data && e.data.type === 'wg_theme_change') {
      applyViewerTheme(e.data.theme || 'light');
    } else if (e.data && e.data.type === 'wg_toggle_translation') {
      const lang = (e.data.lang && ['en', 'es'].includes(e.data.lang))
        ? e.data.lang
        : (dom.selectTranslateLang ? dom.selectTranslateLang.value : 'en');
      const theme = getCurrentTheme();
      redirectToLecteur(currentTargetFile, lang, theme);
    }
  });

  // Détection du mode intégré (iFrame)
  if (window.self !== window.top) {
    document.body.classList.add('is-embedded');
    const header = document.querySelector('.viewer-header');
    if (header) header.style.display = 'none';
    if (dom.container) dom.container.style.height = '100vh';
  }

  // Démarrage initial avec synchronisation du thème et assombrissement automatique
  const urlParams = new URLSearchParams(window.location.search);
  try {
    if (window.history && window.history.replaceState && window.location.search) {
      const TRACKING_KEYS = new Set(['fbclid', 'fbadid', 'gclid', 'gbraid', 'wbraid', '_ga', '_gl', 'igshid', 'twclid', 'ttclid', 'msclkid', 'mc_cid', 'mc_eid', 'yclid', 'dclid', 'ref_src']);
      let stripped = false;
      const cleanParams = new URLSearchParams(window.location.search);
      Array.from(cleanParams.keys()).forEach(k => {
        const lower = k.toLowerCase();
        if (lower.startsWith('utm_') || lower.startsWith('fb_') || TRACKING_KEYS.has(lower)) {
          cleanParams.delete(k);
          stripped = true;
        }
      });
      if (stripped) {
        const newSearch = cleanParams.toString();
        window.history.replaceState(null, '', window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash);
      }
    }
  } catch (_) {}
  const urlTheme = urlParams.get('theme');
  const storedTheme = (function() {
    try {
      return localStorage.getItem('wg_theme') || localStorage.getItem('william-guindon-theme');
    } catch (_) { return null; }
  })();
  const initialTheme = urlTheme || storedTheme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyViewerTheme(initialTheme);

  function showMissingDocOverlay(requestedLabel) {
    if (document.getElementById('wg-missing-doc-overlay')) return;
    const copy = VIEWER_UI_LANG === 'en' ? {
      badge: 'DOCUMENT UNAVAILABLE',
      title: 'This document does not exist or is no longer available.',
      desc: 'The requested exhibit path or identifier could not be found. No fallback document is displayed so you are not misled.',
      label: 'Requested reference',
      back: 'Open official registry'
    } : VIEWER_UI_LANG === 'es' ? {
      badge: 'DOCUMENTO NO DISPONIBLE',
      title: 'Este documento no existe o ya no está disponible.',
      desc: 'No se encontró la ruta o el identificador solicitado. No se muestra ningún documento alternativo para evitar confusiones.',
      label: 'Referencia solicitada',
      back: 'Ir al registro oficial'
    } : {
      badge: 'DOCUMENT INTROUVABLE',
      title: 'Ce document n’existe pas ou n’est plus disponible.',
      desc: 'Le chemin ou l’identifiant demandé est introuvable. Aucun autre document du dossier n’est affiché à sa place afin d’éviter toute confusion.',
      label: 'Référence demandée',
      back: 'Retourner au registre officiel'
    };

    const ov = document.createElement('div');
    ov.id = 'wg-missing-doc-overlay';
    ov.setAttribute('role', 'alertdialog');
    ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483635;background:rgba(15,23,42,0.96);color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;';

    const card = document.createElement('div');
    card.style.cssText = 'max-width:620px;width:100%;background:#111827;border:2px solid #f59e0b;border-radius:14px;padding:28px;box-shadow:0 24px 56px rgba(0,0,0,0.6);';

    const badgeEl = document.createElement('div');
    badgeEl.style.cssText = 'display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid #f59e0b;color:#fcd34d;font-weight:700;font-size:12px;margin-bottom:14px;';
    (window.WGIcons ? window.WGIcons.setLabel(badgeEl, '⚠️ ' + copy.badge) : badgeEl.textContent = '⚠️ ' + copy.badge);

    const hEl = document.createElement('h2');
    hEl.style.cssText = 'font-size:20px;font-weight:700;line-height:1.35;margin:0 0 10px;color:#ffffff;';
    hEl.textContent = copy.title;

    const pEl = document.createElement('p');
    pEl.style.cssText = 'font-size:14px;line-height:1.55;margin:0 0 16px;color:#cbd5e1;';
    pEl.textContent = copy.desc;

    const refLbl = document.createElement('div');
    refLbl.style.cssText = 'font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin-bottom:4px;';
    refLbl.textContent = copy.label;

    const refCode = document.createElement('code');
    refCode.style.cssText = 'display:block;word-break:break-all;background:#020617;border:1px solid #334155;border-radius:6px;padding:8px 10px;font-size:12px;color:#fde68a;margin-bottom:18px;';
    refCode.textContent = String(requestedLabel || '—');

    const backLink = document.createElement('a');
    backLink.href = window.location.pathname;
    backLink.style.cssText = 'display:inline-flex;align-items:center;padding:10px 16px;border-radius:8px;background:#059669;color:#fff;font-weight:700;text-decoration:none;font-size:14px;';
    backLink.textContent = copy.back;

    card.appendChild(badgeEl);
    card.appendChild(hEl);
    card.appendChild(pEl);
    card.appendChild(refLbl);
    card.appendChild(refCode);
    card.appendChild(backLink);
    ov.appendChild(card);
    document.body.appendChild(ov);
  }

  const rawFile = urlParams.get('file') || urlParams.get('doc');
  const targetDocKey = urlParams.get('id');

  const explicitInvalidFile = Boolean(
    rawFile &&
    getSafeDocUrl(rawFile) === 'assets/docs/89-pp_fr.pdf' &&
    !String(rawFile).includes('89-pp_fr')
  );
  const explicitInvalidId = Boolean(!rawFile && targetDocKey && !DOCS_CATALOG[targetDocKey]);

  if (explicitInvalidFile || explicitInvalidId) {
    showMissingDocOverlay(rawFile || targetDocKey);
  } else {
    let initialFile = rawFile;
    if (!initialFile && targetDocKey && DOCS_CATALOG[targetDocKey]) {
      initialFile = DOCS_CATALOG[targetDocKey].file;
    }
    if (!initialFile && dom.docSelect && dom.docSelect.value && DOCS_CATALOG[dom.docSelect.value]) {
      initialFile = DOCS_CATALOG[dom.docSelect.value].file;
    }
    if (!initialFile) {
      initialFile = 'assets/docs/observations-reponse-canada-sem26003.pdf';
    }

    initEmbedPDF(initialFile);
  }

  // =========================================================================
  // VAGUE 3 : CITATION SUR SÉLECTION, SPLIT-VIEW FR/EN, PINCH 60 FPS & CMD+K
  // =========================================================================
  function readShadowOrWindowSelection() {
    try {
      const sRoot = getEmbedPdfShadowRoot();
      if (sRoot && typeof sRoot.getSelection === 'function') {
        const sSel = sRoot.getSelection();
        if (sSel && sSel.toString().trim()) return sSel.toString().trim();
      }
      const wSel = window.getSelection ? window.getSelection() : null;
      if (wSel && wSel.toString().trim()) return wSel.toString().trim();
    } catch (_) {}
    return '';
  }

  function readCurrentEmbedPage() {
    try {
      const hashM = (window.location.hash || '').match(/page=(\d+)/i);
      if (hashM) return Math.max(1, parseInt(hashM[1], 10));
      const pParam = parseInt(urlParams.get('page') || '1', 10);
      if (pParam > 1) return pParam;
    } catch (_) {}
    return 1;
  }

  function launchSynchronizedSplitView() {
    const counterpart = (window.WGProbatoryTools && typeof window.WGProbatoryTools.detectCounterpartDoc === 'function')
      ? window.WGProbatoryTools.detectCounterpartDoc(currentTargetFile)
      : (BILINGUAL_PAIRS[currentTargetFile] || 'assets/docs/72-rsp_fr.pdf');
    const langPrefix = VIEWER_UI_LANG === 'en' ? '/en/' : (VIEWER_UI_LANG === 'es' ? '/es/' : '/');
    const u = new URL(`${langPrefix}lecteur.html`, window.location.origin);
    u.searchParams.set('file', currentTargetFile);
    u.searchParams.set('compare', counterpart);
    u.searchParams.set('split', '1');
    u.searchParams.set('sync', '1');
    u.searchParams.set('mode', 'custom');
    const curP = readCurrentEmbedPage();
    window.location.href = u.pathname + u.search + `#page=${curP}`;
  }

  const btnCiteDoc = document.getElementById('btn-cite-doc');
  if (btnCiteDoc) {
    btnCiteDoc.addEventListener('click', () => {
      if (!window.WGProbatoryTools) return;
      const meta = getDocMeta(currentTargetFile);
      window.WGProbatoryTools.openCitationModal({
        file: currentTargetFile,
        page: readCurrentEmbedPage(),
        excerpt: readShadowOrWindowSelection(),
        title: meta ? meta.title : document.title,
        sha256: (meta && /^[a-f0-9]{64}$/i.test(meta.sha256 || '')) ? meta.sha256 : ''
      });
    });
  }

  const btnSplitSyncLaunch = document.getElementById('btn-split-sync-launch');
  if (btnSplitSyncLaunch) {
    btnSplitSyncLaunch.addEventListener('click', launchSynchronizedSplitView);
  }

  if (window.WGProbatoryTools && typeof window.WGProbatoryTools.registerReaderContext === 'function') {
    window.WGProbatoryTools.registerReaderContext(() => {
      const meta = getDocMeta(currentTargetFile);
      return {
        currentFile: currentTargetFile,
        currentPage: readCurrentEmbedPage(),
        docTitle: meta ? meta.title : document.title,
        expectedSha256: (meta && /^[a-f0-9]{64}$/i.test(meta.sha256 || '')) ? meta.sha256 : null,
        toggleSplitSync: launchSynchronizedSplitView,
        getSelectedText: readShadowOrWindowSelection
      };
    });
  }

  // Pinch-to-zoom tactile 60 fps GPU sur le conteneur EmbedPDF mobile/tablette
  if (dom.container) {
    let epPinching = false;
    let epStartDist = 0;
    let epLiveRatio = 1;
    let epRaf = 0;
    let epOriginX = 0;
    let epOriginY = 0;

    dom.container.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 2) return;
      const d = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
      if (d < 14) return;
      epPinching = true;
      epStartDist = d;
      epLiveRatio = 1;
      const rect = dom.container.getBoundingClientRect();
      epOriginX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left;
      epOriginY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top;
      dom.container.style.willChange = 'transform';
      dom.container.style.transformOrigin = `${epOriginX.toFixed(1)}px ${epOriginY.toFixed(1)}px`;
    }, { passive: true });

    dom.container.addEventListener('touchmove', (e) => {
      if (!epPinching || !e.touches || e.touches.length !== 2) return;
      e.preventDefault();
      const d = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
      epLiveRatio = Math.min(2.6, Math.max(0.65, d / (epStartDist || 1)));
      if (!epRaf) {
        epRaf = window.requestAnimationFrame(() => {
          epRaf = 0;
          if (epPinching && dom.container) {
            dom.container.style.transform = `translate3d(0,0,0) scale(${epLiveRatio.toFixed(4)})`;
          }
        });
      }
    }, { passive: false });

    const endEpPinch = (e) => {
      if (!epPinching || (e.touches && e.touches.length >= 2)) return;
      if (epRaf) {
        window.cancelAnimationFrame(epRaf);
        epRaf = 0;
      }
      epPinching = false;
      dom.container.style.transform = '';
      dom.container.style.willChange = '';
      if (Math.abs(epLiveRatio - 1) > 0.12 && activeEmbedRegistry && typeof activeEmbedRegistry.getPlugin === 'function') {
        try {
          const zoomPlugin = activeEmbedRegistry.getPlugin('zoom');
          const zp = zoomPlugin && typeof zoomPlugin.provides === 'function' ? zoomPlugin.provides() : null;
          if (zp) {
            if (epLiveRatio > 1.12 && typeof zp.zoomIn === 'function') zp.zoomIn();
            else if (epLiveRatio < 0.88 && typeof zp.zoomOut === 'function') zp.zoomOut();
          }
        } catch (_) {}
      }
    };
    dom.container.addEventListener('touchend', endEpPinch, { passive: true });
    dom.container.addEventListener('touchcancel', endEpPinch, { passive: true });
  }

  // Si un deep-link avec extrait (?q=...) est ouvert dans viewer.html, afficher une bannière de surlignage rapide
  if (window.WGProbatoryTools) {
    const dlInfo = window.WGProbatoryTools.extractUrlDeepLinkQuery();
    if (dlInfo.quote && window.self === window.top) {
      const banner = document.createElement('div');
      banner.className = 'deep-link-citation-banner';
      const txt = document.createElement('span');
      (window.WGIcons ? window.WGIcons.setLabel(txt, `${window.WGProbatoryTools.I18N.citeBannerLabel.replace('{page}', String(dlInfo.page))} : « ${dlInfo.quote.slice(0, 90)}${dlInfo.quote.length > 90 ? '…' : ''} »`) : txt.textContent = `${window.WGProbatoryTools.I18N.citeBannerLabel.replace('{page}', String(dlInfo.page))} : « ${dlInfo.quote.slice(0, 90)}${dlInfo.quote.length > 90 ? '…' : ''} »`);
      const goBtn = document.createElement('a');
      const langPrefix = VIEWER_UI_LANG === 'en' ? '/en/' : (VIEWER_UI_LANG === 'es' ? '/es/' : '/');
      const precUrl = new URL(`${langPrefix}lecteur.html`, window.location.origin);
      precUrl.searchParams.set('file', currentTargetFile);
      precUrl.searchParams.set('page', String(dlInfo.page));
      precUrl.searchParams.set('q', dlInfo.quote);
      precUrl.searchParams.set('mode', 'custom');
      goBtn.href = precUrl.pathname + precUrl.search + `#page=${dlInfo.page}`;
      goBtn.style.cssText = 'color:#6ee7b7;font-weight:700;white-space:nowrap;text-decoration:underline;';
      (window.WGIcons ? window.WGIcons.setLabel(goBtn, window.WGProbatoryTools.I18N.citeBannerOpenPrecision) : goBtn.textContent = window.WGProbatoryTools.I18N.citeBannerOpenPrecision);
      banner.appendChild(txt);
      banner.appendChild(goBtn);
      if (dom.container && dom.container.parentElement) {
        dom.container.parentElement.insertBefore(banner, dom.container);
      }
    }
  }

  if (urlParams.get('openTranslate') === '1' || (urlParams.get('tab') === 'translation' && window.self === window.top && urlParams.get('preview') !== '1')) {
    setTimeout(openTranslateModal, 400);
  }

})();
