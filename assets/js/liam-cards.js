/* Catalogue public centralisé de Liam. Aucune exécution de HTML venant du modèle. */
(function(){
  'use strict';
  function aiIcon(name) {
    const iconNames = {"mail":"mail","chat":"message-square","link":"link-chain","external":"external-link","file":"file-text","tree":"tree-pine","shield":"shield-check","trash":"trash","expand":"maximize","light":"lightbulb","reasoning":"brain"};
    const paths = {
  "mail": "<rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\"/><path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\"/>",
  "chat": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/>",
  "link": "<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>",
  "external": "<path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/><polyline points=\"15 3 21 3 21 9\"/><line x1=\"10\" x2=\"21\" y1=\"14\" y2=\"3\"/>",
  "file": "<path d=\"M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z\"/><polyline points=\"14 2 14 8 20 8\"/><line x1=\"16\" x2=\"8\" y1=\"13\" y2=\"13\"/><line x1=\"16\" x2=\"8\" y1=\"17\" y2=\"17\"/><line x1=\"10\" x2=\"8\" y1=\"9\" y2=\"9\"/>",
  "tree": "<path d=\"m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z\"/><path d=\"M12 22v-3\"/>",
  "shield": "<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10\"/><path d=\"m9 12 2 2 4-4\"/>",
  "trash": "<path d=\"M3 6h18\"/><path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\"/><path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\"/>",
  "expand": "<polyline points=\"15 3 21 3 21 9\"/><polyline points=\"9 21 3 21 3 15\"/><line x1=\"21\" x2=\"14\" y1=\"3\" y2=\"10\"/><line x1=\"3\" x2=\"10\" y1=\"21\" y2=\"14\"/>",
  "light": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>",
  "reasoning": "<path d=\"M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z\"/><path d=\"M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z\"/><path d=\"M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4\"/>"
};
    return `<svg class="ai-ui-icon wg-icon" data-wg-icon="${iconNames[name] || iconNames.shield}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name] || paths.shield}</svg>`;
  }

  function normalizeForSearch(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\bstablec?k+s?\b/g, 'stablex')
      .replace(/\bblainvile+\b/g, 'blainville')
      .replace(/\bbgv\b/g, 'bvg')
      .replace(/\bsem\s*26\s*003\b/g, 'sem-26-003')
      .replace(/\btourbier+e?\b/g, 'tourbiere')
      .replace(/[^a-z0-9/.-]+/g, ' ')
      .trim();
  }

  // Cartes éditoriales : aucune URL, coordonnée ou balise n'est fournie par le
  // modèle. Les variantes ne changent que la présentation, jamais les faits.
  const LIAM_CARD_IDS = ['contact','press','act','share','profile','glossary','discover','timeline','capabilities','privacy','laws','petition','live','evidence','peatland','e7834','weather','law_glossary','social'];
  const LIAM_PUBLIC_CONTACT = Object.freeze({
    email: 'contact@williamguindon.me', parents: 'parents@williamguindon.me',
    phone: '+15145651108', phoneLabel: '+1 514-565-1108',
    session: '05dc60b62a6ed477b1f0dc5ce1b6a9db7603bf39f1a0efe13c68d63a6cb8a7c072',
    // Aucun lien Messenger direct confirmé dans les sources publiques locales.
    messenger: null
  });

  function escapeLiamText(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  }

  function liamText(lang, fr, en, es) { return lang === 'en' ? en : lang === 'es' ? es : fr; }

  function formatLiveElapsed(lang) {
    const deadlineMs = Date.parse('2026-10-16T23:59:59-04:00');
    const diff = Math.max(0, Date.now() - deadlineMs);
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const pad = n => String(n).padStart(2, '0');
    if (lang === 'en') return `+${days}d ${pad(hours)}h ${pad(mins)}m overdue (since Oct 16, 2026)`;
    if (lang === 'es') return `+${days}d ${pad(hours)}h ${pad(mins)}m de retraso (desde 16 oct. 2026)`;
    return `+${days} j ${pad(hours)} h ${pad(mins)} min hors délai (depuis le 16 oct. 2026)`;
  }

  function getLiamCard(id, lang = 'fr', variant = 0) {
    if (!LIAM_CARD_IDS.includes(id)) return null;
    const tr = (fr,en,es) => liamText(lang,fr,en,es);
    const localPage = file => '/' + (['en','es'].includes(lang) && !['loi-93.html'].includes(file) ? lang+'/' : '') + file;
    const mail = (subject = '') => 'mailto:'+LIAM_PUBLIC_CONTACT.email+'?cc='+LIAM_PUBLIC_CONTACT.parents+(subject ? '&subject='+encodeURIComponent(subject) : '');
    const row = (label,text,href,action,value) => ({label,text,href,action,value});
    const contact = row('Courriel / Email',LIAM_PUBLIC_CONTACT.email,mail());
    const phone = row(tr('Téléphone direct','Direct telephone','Teléfono directo'),LIAM_PUBLIC_CONTACT.phoneLabel,'tel:'+LIAM_PUBLIC_CONTACT.phone);
    const parents = row(tr('Parents en copie','Parents copied','Padres en copia'),LIAM_PUBLIC_CONTACT.parents,'mailto:'+LIAM_PUBLIC_CONTACT.parents);
    const messenger = row('Messenger',tr('Lien direct à confirmer ; utilisez le courriel ou le téléphone.','Direct link not yet confirmed; use email or telephone.','Enlace directo pendiente de confirmar; use correo o teléfono.'));
    const source = (label,href,fact,mark) => { const item=row(label,fact||tr('Ouvrir la source','Open source','Abrir fuente'),href); if(mark!==false) item.src=true; return item; };
    const doc = (label,id,fact) => { const item=row(label,fact||tr('Lire le texte préparé','Read prepared text','Leer texto preparado'),'/data/ai-documents/'+id+'.txt'); item.src=true; return item; };
    const footer = tr('Coordonnées publiques ; la copie aux parents est préremplie dans le courriel.','Public contact details; the email draft includes parents in CC.','Datos públicos; el borrador incluye a los padres en copia.');
    const cards = {
      contact: {
        icon:'mail', titles:[tr('Comment contacter William ?','How to contact William','¿Cómo contactar a William?'),tr('Les coordonnées directes de William','William’s direct contact details','Contacto directo de William')],
        intro:tr('Choisissez votre moyen de communication, sans passer par une autre page.','Choose a direct contact method, without visiting another page.','Elija un medio de contacto directo sin pasar por otra página.'),
        rows:[contact,parents,phone,messenger,row('Session',tr('Copier l’identifiant public','Copy public ID','Copiar identificador público'),null,'copy','session')], note:footer
      },
      press: {
        icon:'file',titles:[tr('Journalistes : préparer une entrevue','Journalists: arrange an interview','Periodistas: solicitar una entrevista'),tr('Votre point de départ presse','Your press desk','Su punto de partida para prensa')],
        intro:tr('Courriel prérempli avec copie aux parents. Précisez le média, le sujet, le format et votre échéance.','Email draft with parents in CC. Include your outlet, topic, format and deadline.','Correo preparado con padres en copia. Indique medio, tema, formato y plazo.'),
        rows:[row(tr('Demande d’entrevue','Interview request','Solicitud de entrevista'),LIAM_PUBLIC_CONTACT.email,mail(tr('Demande d’entrevue — SEM-26-003','Interview request — SEM-26-003','Entrevista — SEM-26-003'))+'&body='+encodeURIComponent(tr('Bonjour William,\n\nMédia :\nNom :\nSujet / questions :\nFormat :\nÉchéance :\n\nMerci.','Hello William,\n\nOutlet:\nName:\nTopic / questions:\nFormat:\nDeadline:\n\nThank you.','Hola William:\n\nMedio:\nNombre:\nTema / preguntas:\nFormato:\nPlazo:\n\nGracias.'))),phone,source(tr('Documents de presse','Press resources','Recursos de prensa'),localPage('presse.html'),tr('Faits vérifiés, communiqués officiels, chronologie CCE et sources primaires.','Verified facts, official press releases, CEC chronology and primary sources.','Hechos verificados, comunicados oficiales, cronología CCA y fuentes primarias.')),source(tr('Pièces sources en texte','Source documents in plain text','Documentos fuente en texto'),'/data/ai-documents/catalogue.txt',tr('Texte intégral des pièces préparées, prêt à citer sans ouvrir de PDF.','Full text of the prepared exhibits, ready to cite without opening PDFs.','Texto íntegro de las piezas preparadas, listo para citar sin abrir PDF.'))],
        note:tr('Une demande n’est pas une confirmation de disponibilité ou d’entrevue.','A request does not confirm availability or an interview.','Una solicitud no confirma disponibilidad ni entrevista.')
      },
      act: {
        icon:'light',titles:[tr('Je veux aider : cinq actions utiles','I want to help: five useful actions','Quiero ayudar: cinco acciones útiles'),tr('Agir, à votre mesure','Ways to take action','Actuar a su medida')],
        intro:tr('Consultez les sources et choisissez librement comment participer.','Check the sources and choose freely how to participate.','Consulte las fuentes y elija libremente cómo participar.'),
        rows:[source(tr('Pétition parlementaire e-7834','Parliamentary petition e-7834','Petición parlamentaria e-7834'),'https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834',tr('Capacité civique des 14-17 ans, lutte contre l’âgisme, commissaire fédéral à la jeunesse.','Civic capacity of 14-17 year-olds, anti-ageism, federal Youth Commissioner.','Capacidad cívica de 14-17 años, lucha contra el edadismo, comisionado federal de la juventud.')),row(tr('Partager le dossier','Share the dossier','Compartir el expediente'),tr('Afficher les outils de partage','Show sharing tools','Mostrar herramientas para compartir'),null,'card','share'),source(tr('S’informer avant de relayer','Read before sharing','Informarse antes de compartir'),'/data/ai-documents/catalogue.txt',tr('Résumé du dossier et textes des pièces à vérifier avant de relayer.','Case summary and exhibit texts to check before sharing.','Resumen del expediente y textos de las piezas para verificar antes de retransmitir.')),row(tr('Proposer son aide','Offer help','Ofrecer ayuda'),LIAM_PUBLIC_CONTACT.email,mail(tr('Proposition d’aide — SEM-26-003','Offer of help — SEM-26-003','Propuesta de ayuda — SEM-26-003'))),row(tr('Pétition citoyenne Change.org','Change.org citizen petition','Petición ciudadana Change.org'),tr('487 / 1 500 signatures (5 déc. 2026).','487 / 1,500 signatures (Dec 5, 2026).','487 / 1 500 firmas (5 dic. 2026).'),'https://www.change.org/p/environnement-canada-levez-le-blocage-contre-un-jeune-de-15-ans')],
        note:tr('Vérifiez sur le portail parlementaire si la signature est encore ouverte. e-7834 est distincte de la pétition environnementale BVG 0546.','Check the parliamentary portal for current signing availability. e-7834 is separate from OAG environmental petition 0546.','Verifique en el portal parlamentario si aún se puede firmar. e-7834 es distinta de la petición ambiental BVG 0546.')
      },
      share: {
        icon:'link',titles:[tr('Partager les sources, simplement','Share the sources, simply','Compartir las fuentes, fácilmente'),tr('Un lien fiable à transmettre','A source link to pass on','Un enlace para compartir')],
        intro:tr('Le partage ne transmet que l’adresse publique du dossier, jamais votre conversation.','Sharing sends only the public site address, never your conversation.','Solo se comparte la dirección pública, nunca su conversación.'),
        rows:[row(tr('Copier le lien officiel','Copy official link','Copiar enlace oficial'),'https://williamguindon.me/',null,'copy','site'),row(tr('Partager avec mon appareil','Share with my device','Compartir con mi dispositivo'),tr('Ouvrir le menu de partage','Open sharing menu','Abrir menú para compartir'),null,'share','site'),row(tr('Envoyer par courriel','Send by email','Enviar por correo'),tr('Préparer un message','Prepare a message','Preparar un mensaje'),'mailto:?subject='+encodeURIComponent('Dossier SEM-26-003')+'&body='+encodeURIComponent('Dossier public SEM-26-003 : https://williamguindon.me/')),source(tr('Kit de partage','Sharing kit','Kit para compartir'),localPage('partager.html'),tr('Visuels officiels et textes pré-rédigés en français, anglais et espagnol.','Official visuals and pre-written texts in French, English and Spanish.','Imágenes oficiales y textos prediseñados en francés, inglés y español.'))],
        note:tr('Vérifiez les documents originaux avant de reprendre une affirmation.','Check original documents before repeating a claim.','Verifique los originales antes de repetir una afirmación.')
      },
      profile: {
        icon:'chat',titles:[tr('Qui est William Guindon ?','Who is William Guindon?','¿Quién es William Guindon?'),tr('William, l’auteur de la démarche','William, the submission’s author','William, autor de la iniciativa')],
        intro:tr('William Guindon est l’auteur de la communication citoyenne SEM-26-003 concernant l’application du droit de l’environnement à Blainville.','William Guindon is the author of citizen submission SEM-26-003 concerning environmental law enforcement in Blainville.','William Guindon es autor de la petición ciudadana SEM-26-003 sobre la aplicación del derecho ambiental en Blainville.'),
        rows:[row(tr('Démarche','Initiative','Iniciativa'),tr('Communication citoyenne à la Commission de coopération environnementale.','Citizen submission to the Commission for Environmental Cooperation.','Petición ciudadana ante la Comisión para la Cooperación Ambiental.')),source(tr('Portrait et parcours','Portrait and background','Perfil y trayectoria'),localPage('portrait.html'),tr('Grand format : William Guindon, 15 ans, auteur de la communication SEM-26-003.','Feature: William Guindon, 15, author of submission SEM-26-003.','Reportaje: William Guindon, 15 años, autor de la petición SEM-26-003.')),doc(tr('Lire sa communication publique','Read his public submission','Leer su petición pública'),'sem-revisee-fr',tr('Dépôt du 16 juillet 2026 : 15 pages et 102 pages d’annexes, 34 dispositions, 132 espèces.','Filed July 16, 2026: 15 pages and 102 pages of annexes, 34 provisions, 132 species.','Presentada el 16 de julio de 2026: 15 páginas y 102 de anexos, 34 disposiciones, 132 especies.')),row(tr('Le contacter','Contact him','Contactarlo'),tr('Afficher les coordonnées','Show contact details','Mostrar datos de contacto'),null,'card','contact')],
        note:tr('Liam est un outil automatisé distinct de William ; il ne parle pas en son nom.','Liam is an automated tool distinct from William; it does not speak on his behalf.','Liam es una herramienta automatizada distinta de William; no habla en su nombre.')
      },
      glossary: {
        icon:'file',titles:[tr('Le dictionnaire du dossier','Dossier glossary','Diccionario del expediente'),tr('Cinq sigles pour se repérer','Five acronyms to get oriented','Cinco siglas para orientarse')],intro:tr('Des définitions courtes, pas un avis juridique.','Short definitions, not legal advice.','Definiciones breves, no asesoría jurídica.'),
        rows:[row('SEM',tr('Mécanisme de communications sur les questions d’application des lois de l’environnement.','Submissions on Enforcement Matters mechanism.','Mecanismo de peticiones sobre aplicación de la legislación ambiental.')),row('CCE / CEC / CCA',tr('Commission de coopération environnementale.','Commission for Environmental Cooperation.','Comisión para la Cooperación Ambiental.')),row('ACEUM / CUSMA / T-MEC',tr('Accord Canada–États-Unis–Mexique ; son chapitre 24 porte sur l’environnement.','Canada–United States–Mexico Agreement; Chapter 24 concerns the environment.','Tratado entre México, Estados Unidos y Canadá; el capítulo 24 trata del medio ambiente.')),row('BVG / OAG',tr('Bureau du vérificateur général du Canada ; mécanisme des pétitions environnementales.','Office of the Auditor General of Canada; environmental petitions process.','Oficina del Auditor General de Canadá; proceso de peticiones ambientales.')),row('ECCC · MPO / DFO',tr('Environnement et Changement climatique Canada · Pêches et Océans Canada.','Environment and Climate Change Canada · Fisheries and Oceans Canada.','Medio Ambiente y Cambio Climático de Canadá · Pesca y Océanos de Canadá.'))],note:''
      },
      discover: {
        icon:'light',titles:[tr('Je découvre le dossier SEM-26-003','Discover dossier SEM-26-003','Descubrir el expediente SEM-26-003'),tr('Quatre repères pour commencer','Four starting points','Cuatro puntos para empezar')],
        intro:tr('Le dossier concerne la Grande Tourbière de Blainville et l’application alléguée insuffisante de lois environnementales en lien avec l’expansion de Stablex. Les allégations ne sont pas des conclusions judiciaires.','The dossier concerns the Grande Tourbière de Blainville and alleged failures to enforce environmental laws in connection with Stablex’s expansion. Allegations are not judicial findings.','El expediente trata de la Grande Tourbière de Blainville y presuntas omisiones de aplicación de leyes ambientales relacionadas con la ampliación de Stablex. Las alegaciones no son conclusiones judiciales.'),
        rows:[doc(tr('La communication de l’auteur','The author’s submission','La petición del autor'),'sem-revisee-fr',tr('Communication révisée : 34 dispositions fédérales et 132 espèces recensées.','Revised submission: 34 federal provisions and 132 species recorded.','Petición revisada: 34 disposiciones federales y 132 especies registradas.')),doc(tr('La détermination du 17 août 2026','Determination of August 17, 2026','Determinación del 17 de agosto de 2026'),'62-det-fr',tr('Recevabilité : 17 articles de lois retenus dans 5 corpus, réponse exigée.','Admissibility: 17 statutory provisions retained in 5 corpora, response required.','Admisibilidad: 17 artículos retenidos en 5 corpus, respuesta exigida.')),doc(tr('La notification du 25 novembre 2026','Notification of November 25, 2026','Notificación del 25 de noviembre de 2026'),'89-pp-fr',tr('Exception du Canada rejetée : réponse sur le fond exigée sans délai.','Canada’s objection rejected: merits response required without delay.','Objeción de Canadá rechazada: respuesta sobre el fondo exigida sin demora.')),row(tr('Les grandes dates','Key dates','Fechas clave'),tr('Afficher la frise','Show timeline','Mostrar cronología'),null,'card','timeline')],note:tr('Les PDF originaux font foi. La bibliothèque n’inclut pas toutes les annexes.','Original PDFs are authoritative. The library does not include every annex.','Los PDF originales prevalecen. La biblioteca no incluye todos los anexos.')
      },
      timeline: {
        icon:'file',titles:[tr('Frise : cinq pièces datées de 2026','Timeline: five dated documents from 2026','Cronología: cinco documentos de 2026'),tr('La procédure, document par document','The procedure, document by document','El procedimiento, documento por documento')],
        intro:tr('Cinq repères datés de 2026, sélection documentaire : pas un état en temps réel de la procédure.','Five dated 2026 milestones, documentary selection: not a live procedural status.','Cinco hitos fechados de 2026, selección documental: no es un estado procesal en tiempo real.'),
        rows:[source(tr('3 juin · Première détermination','June 3 · First determination','3 de junio · Primera determinación'),'/assets/docs/26-3-det_fr.pdf',tr('Le Secrétariat impose une révision : 60 jours pour corriger.','The Secretariat orders a revision: 60 days to correct it.','El Secretariado impone una revisión: 60 días para corregir.')),source(tr('16 juillet · Communication révisée','July 16 · Revised submission','16 de julio · Petición revisada'),'/assets/docs/26-3-rsub_fr_redacted.pdf',tr('Dépôt : 15 pages, 102 pages d’annexes, 34 dispositions, 132 espèces.','Filed: 15 pages, 102 pages of annexes, 34 provisions, 132 species.','Presentada: 15 páginas, 102 de anexos, 34 disposiciones, 132 especies.')),source(tr('17 août · Deuxième détermination','August 17 · Second determination','17 de agosto · Segunda determinación'),'/assets/docs/26-2-det2_fr.pdf',tr('Recevabilité : 17 articles retenus, réponse du Canada exigée sous 60 jours.','Admissibility: 17 provisions retained, Canada’s response required within 60 days.','Admisibilidad: 17 artículos retenidos, respuesta de Canadá exigida en 60 días.')),source(tr('16 octobre · Notification du Canada 72-RSP','October 16 · Canada notification 72-RSP','16 de octubre · Notificación de Canadá 72-RSP'),'/assets/docs/72-rsp_fr.pdf',tr('Le Canada invoque la pétition 0546 pour demander la fermeture du dossier.','Canada invokes petition 0546 to request closure of the case.','Canadá invoca la petición 0546 para pedir el cierre del expediente.')),source(tr('25 novembre · Notification CCE 89/PP','November 25 · CEC notification 89/PP','25 de noviembre · Notificación CCA 89/PP'),'/assets/docs/89-pp_fr.pdf',tr('Exception du Canada rejetée : réponse sur le fond exigée dans les meilleurs délais.','Canada’s objection rejected: merits response requested as soon as possible.','Objeción de Canadá rechazada: respuesta sobre el fondo solicitada a la mayor brevedad.'))],note:tr('Repères vérifiés dans les pièces préparées ; consulter la chronologie complète pour le contexte.','Milestones checked against prepared documents; consult the full chronology for context.','Hitos contrastados con los documentos preparados; consulte la cronología completa para el contexto.'),more:localPage('chronologie.html')
      },
      capabilities: {
        icon:'chat',titles:[tr('Ce que Liam peut faire pour vous','What Liam can do for you','Qué puede hacer Liam por usted'),tr('Comment utiliser Liam ?','How to use Liam','¿Cómo usar Liam?')],intro:tr('Des raccourcis locaux et un assistant documentaire, avec des limites explicites.','Local shortcuts and a documentary assistant, with explicit limitations.','Atajos locales y un asistente documental, con límites explícitos.'),
        rows:[row(tr('Des raccourcis utiles','Useful shortcuts','Atajos útiles'),tr('Coordonnées, partage et cartes préparées : ces réponses peuvent être affichées localement.','Contact details, sharing and prepared cards can be displayed locally.','Contacto, opciones para compartir y tarjetas preparadas pueden mostrarse localmente.')),row(tr('Retrouver et expliquer','Find and explain','Encontrar y explicar'),tr('Chercher des pièces publiques et expliquer les termes du dossier.','Find public documents and explain dossier terminology.','Encontrar documentos públicos y explicar términos.')),row(tr('Comparer avec des sources','Compare with sources','Comparar con fuentes'),tr('Comparer des passages disponibles, en signalant les pièces ou pages manquantes.','Compare available passages while identifying missing documents or pages.','Comparar pasajes disponibles e indicar documentos o páginas ausentes.')),row(tr('Toujours vérifier','Always verify','Verificar siempre'),tr('Liam peut se tromper ; aucun avis juridique, aucun dépôt de fichiers ni engagement au nom de William.','Liam can be wrong; no legal advice, file uploads or commitments on William’s behalf.','Liam puede equivocarse; no da asesoría jurídica, no recibe archivos ni compromete a William.'))],note:''
      },
      privacy: {
        icon:'file',titles:[tr('Confidentialité du clavardage','Chat privacy','Privacidad del chat'),tr('Avant de confier une information à Liam','Before sharing information with Liam','Antes de compartir información con Liam')],intro:tr('N’inscrivez aucune donnée sensible ou confidentielle dans ce clavardage.','Do not enter sensitive or confidential data in this chat.','No introduzca datos sensibles ni confidenciales en este chat.'),
        rows:[row(tr('Cartes locales','Local cards','Tarjetas locales'),tr('Les raccourcis préparés peuvent répondre sans transmettre cette demande au service IA. Le site reste chargé normalement.','Prepared shortcuts can answer without sending that request to the AI service. The site still loads normally.','Los atajos preparados pueden responder sin enviar esa solicitud al servicio de IA. El sitio se carga normalmente.')),row(tr('Réponses générées','Generated answers','Respuestas generadas'),tr('Pour une réponse générée, OVHcloud reçoit la question, du contexte utile et votre IP. Ses infrastructures réalisent le calcul ; aucune promesse de conservation nulle de bout en bout.','For generated answers, OVHcloud receives the question, useful context and your IP address. Computation runs on its infrastructure; no end-to-end zero-retention promise.','Para respuestas generadas, OVHcloud recibe la pregunta, contexto útil y su IP. El cálculo se realiza en su infraestructura; no se garantiza retención nula de extremo a extremo.')),row(tr('Historique local','Local history','Historial local'),tr('Le bouton d’effacement supprime l’historique de ce navigateur. Des échanges récents, y compris les cartes, peuvent être renvoyés lors d’une future question à l’IA.','The clear button removes this browser’s history. Recent exchanges, including cards, may be sent with a later AI question.','El botón de borrado elimina el historial de este navegador. Intercambios recientes, incluidas tarjetas, pueden enviarse con una futura pregunta a la IA.')),source(tr('Politique complète','Full policy','Política completa'),localPage('privacy.html'),tr('Loi 25, LPRPDE et RGPD : architecture zéro traceur, sans cookies publicitaires.','Law 25, PIPEDA and GDPR: zero-tracker architecture, no advertising cookies.','Ley 25, LPRPD y RGPD: arquitectura sin rastreadores, sin cookies publicitarias.'))],note:tr('Pour une information sensible, utilisez le canal dédié plutôt que ce chat.','For sensitive information, use the dedicated channel instead of this chat.','Para información sensible, utilice el canal específico en vez del chat.')
      },
      laws: {
        icon:'file',titles:[tr('Lois et dispositions : les bons points d’entrée','Laws and provisions: starting points','Leyes y disposiciones: puntos de partida'),tr('Repères juridiques, sans avis juridique','Legal references, not legal advice','Referencias jurídicas, no asesoría jurídica')],intro:tr('11 dispositions fédérales citées dans la communication ; vérifiez les références, sans conclusion d’infraction.','11 federal provisions cited in the submission; check the references, no violation established.','11 disposiciones federales citadas en la petición; verifique las referencias, sin infracción constatada.'),
        rows:[source('Loi de 1994 sur la convention concernant les oiseaux migrateurs · Règlement sur les oiseaux migrateurs, 2022 — 89/PP, p. 6','/assets/docs/89-pp_fr.pdf#page=6',tr('Art. 5 et 5.1(1) ; DORS/2022-105 art. 5(1)a), b) et c).','Ss. 5 and 5.1(1); SOR/2022-105 s. 5(1)(a), (b) and (c).','Arts. 5 y 5.1(1); DORS/2022-105 art. 5(1)(a), (b) y (c).')),source('Loi sur les espèces en péril, 2002 — 89/PP, p. 7–8','/assets/docs/89-pp_fr.pdf#page=7',tr('Préambule (par. 13) ; art. 10.1, 18.1, 32, 33, 34, 39(1)c), 58, 73, 79 et 83.','Preamble (para. 13); ss. 10.1, 18.1, 32, 33, 34, 39(1)(c), 58, 73, 79 and 83.','Preámbulo (par. 13); arts. 10.1, 18.1, 32, 33, 34, 39(1)(c), 58, 73, 79 y 83.')),source('Loi sur les pêches, 1985 — 89/PP, p. 8','/assets/docs/89-pp_fr.pdf#page=8',tr('Art. 34.4, 35, 36(3), 36(4), 37 et 38.','Ss. 34.4, 35, 36(3), 36(4), 37 and 38.','Arts. 34.4, 35, 36(3), 36(4), 37 y 38.')),source('Loi canadienne sur la protection de l’environnement, 1999 — 89/PP, p. 9','/assets/docs/89-pp_fr.pdf#page=9',tr('Art. 2(1)(a.2), 2(1)(a.3), 5.1(1), 64, 68, 71, 90, 91 et 93.','Ss. 2(1)(a.2), 2(1)(a.3), 5.1(1), 64, 68, 71, 90, 91 and 93.','Arts. 2(1)(a.2), 2(1)(a.3), 5.1(1), 64, 68, 71, 90, 91 y 93.')),source(tr('Loi 93 · dossier du site','Bill 93 · site resources','Ley 93 · recursos del sitio'),'/loi-93.html',tr('Expropriation du lot municipal 6 695 053 sous bâillon (28 mars 2025, L.Q. 2025, c. 7).','Expropriation of municipal lot 6 695 053 under closure (March 28, 2025, S.Q. 2025, c. 7).','Expropiación del lote municipal 6 695 053 por paquete (28 de marzo de 2025, S.Q. 2025, c. 7).'))],note:tr('Les explications du site sont distinctes des textes officiels. Vérifiez la version applicable et le contexte de chaque disposition.','Site explanations are distinct from official legal texts. Check the applicable version and the context of each provision.','Las explicaciones del sitio son distintas de los textos oficiales. Verifique la versión aplicable y el contexto de cada disposición.')
      },
      petition: {
        icon:'file',titles:[tr('BVG 0546 : pétition et réponses','OAG 0546: petition and replies','BVG 0546: petición y respuestas'),tr('Les pièces de la démarche BVG','Documents in the OAG process','Documentos del proceso BVG')],intro:tr('24 questions, réponses ministérielles du 10 novembre 2026 ; démarche distincte de la pétition parlementaire e-7834.','24 questions, ministerial replies of November 10, 2026; separate from parliamentary petition e-7834.','24 preguntas, respuestas ministeriales del 10 de noviembre de 2026; trámite distinto de la petición parlamentaria e-7834.'),
        rows:[doc(tr('Pétition environnementale 0546','Environmental petition 0546','Petición ambiental 0546'),'0546-petition-fr',tr('Déposée le 29 juin 2026 : 24 questions d’enquête adressées aux ministres fédéraux.','Filed June 29, 2026: 24 inquiry questions addressed to federal ministers.','Presentada el 29 de junio de 2026: 24 preguntas de investigación dirigidas a ministros federales.')),doc(tr('Réponse ECCC','ECCC reply','Respuesta ECCC'),'0546-eccc-fr',tr('Réponse du 10 novembre 2026 : 6 pages, 24 questions traitées.','Reply of November 10, 2026: 6 pages, 24 questions answered.','Respuesta del 10 de noviembre de 2026: 6 páginas, 24 preguntas respondidas.')),doc(tr('Réponse MPO','DFO reply','Respuesta MPO'),'0546-mpo-fr',tr('Réponse du 10 novembre 2026 : 10 pages, 24 questions traitées.','Reply of November 10, 2026: 10 pages, 24 questions answered.','Respuesta del 10 de noviembre de 2026: 10 páginas, 24 preguntas respondidas.')),source(tr('Catalogue et PDF originaux','Catalogue and original PDFs','Catálogo y PDF originales'),'/data/ai-documents/catalogue.txt',tr('Texte intégral des pièces et liens vers les PDF d’origine.','Full exhibit text and links to the original PDFs.','Texto íntegro de las piezas y enlaces a los PDF originales.'))],note:tr('Les pages 1–2 de la pétition ne sont pas transcrites : aucun texte extractible, aucun OCR effectué.','Petition pages 1–2 are not transcribed: no extractable text and no OCR performed.','Las páginas 1–2 no están transcritas: no hay texto extraíble y no se realizó OCR.')
      },
      live: {
        icon:'light',titles:[tr('Statut en direct : SEM-26-003','Live status: SEM-26-003','Estado en vivo: SEM-26-003'),tr('Suivi en temps réel et décompte CCE','Real-time CEC tracking & countdown','Seguimiento en tiempo real y cuenta regresiva')],
        intro:tr('Données calculées en direct (délai légal art. 24.27(4) ACEUM) et état officiel de la procédure.','Live calculated data (CUSMA Art. 24.27(4) deadline) and official procedural status.','Datos calculados en vivo (plazo art. 24.27(4) T-MEC) y estado procesal oficial.'),
        rows:[row(tr('Décompte fédéral en direct','Live federal countdown','Conteo federal en vivo'),formatLiveElapsed(lang)),row(tr('Progression officielle','Official progress','Progreso oficial'),tr('Étape 4 / 10 (40 %) · Exception du Canada rejetée (89/PP, 25 nov. 2026)','Step 4 / 10 (40%) · Canada objection rejected (89/PP, Nov 25, 2026)','Paso 4 / 10 (40 %) · Objeción de Canadá rechazada (89/PP, 25 nov. 2026)')),source(tr('Moniteur complet en direct','Full live monitor','Monitor completo en vivo'),localPage('live.html'),tr('Tous les jalons, documents et décompte du dossier SEM-26-003.','All milestones, documents and countdown of the SEM-26-003 case.','Todos los hitos, documentos y cuenta regresiva del expediente SEM-26-003.')),source(tr('Fiche technique (aperçu rapide)','Technical brief (quick overview)','Ficha técnica (resumen rápido)'),localPage('apercu.html'),tr('Explication accessible de la communication et de la décision du Secrétariat.','Plain-language explanation of the submission and the Secretariat’s decision.','Explicación accesible de la petición y de la decisión del Secretariado.'))],
        note:tr('Le délai de 60 jours est expiré depuis le 16 octobre 2026 ; le Secrétariat de la CCE somme le Canada de répondre sur le fond sans délai.','The 60-day deadline expired on October 16, 2026; the CEC Secretariat ordered Canada to respond on the merits without delay.','El plazo de 60 días venció el 16 de octubre de 2026; el Secretariado de la CCA ordenó a Canadá responder sobre el fondo sin demora.')
      },
      evidence: {
        icon:'file',titles:[tr('Registre et pièces probatoires','Registry and supporting evidence','Registro y pruebas documentales'),tr('Accès au dossier journalistes et aux archives','Access the press dossier and archives','Acceso al expediente de prensa y archivos')],
        intro:tr('39 pièces officielles déposées : dossier journalistes, registre CCE et archives publiques.','39 official exhibits filed: journalist dossier, CEC registry and public archives.','39 piezas oficiales presentadas: expediente de prensa, registro CCA y archivos públicos.'),
        rows:[source(tr('Dossier journalistes','Journalist dossier','Expediente para periodistas'),localPage('dossier-journalistes.html'),tr('Explorateur : pièces probatoires, analyses scientifiques et démarches juridiques.','Explorer: evidentiary exhibits, scientific analyses and legal steps.','Explorador: piezas probatorias, análisis científicos y pasos jurídicos.')),source(tr('Registre CCE SEM-26-003','CEC SEM-26-003 registry','Registro CCA SEM-26-003'),localPage('registre-cce-sem26003.html'),tr('39 pièces officielles déposées, jalons datés, source publique.','39 official exhibits filed, dated milestones, public source.','39 piezas oficiales presentadas, hitos fechados, fuente pública.')),source(tr('Télécharger l’archive publique','Download public archive','Descargar archivo público'),localPage('telechargement-archive.html'),tr('Archive complète : PDF, textes préparés et manifeste SHA-256.','Complete archive: PDFs, prepared texts and SHA-256 manifest.','Archivo completo: PDF, textos preparados y manifiesto SHA-256.')),source(tr('Catalogue des textes préparés','Prepared plain-text catalogue','Catálogo de textos preparados'),'/data/ai-documents/catalogue.txt',tr('Chaque pièce en texte intégral, consultable sans ouvrir de PDF.','Every exhibit in full text, readable without opening a PDF.','Cada pieza en texto íntegro, consultable sin abrir PDF.'))],
        note:tr('Les pièces PDF originales déposées dans assets/docs/ font foi.','Original PDF exhibits in assets/docs/ are authoritative.','Los PDF originales depositados en assets/docs/ prevalecen.')
      },
      peatland: {
        icon:'tree',titles:[tr('Grande Tourbière de Blainville et eau','Grande Tourbière de Blainville & water','Grande Tourbière de Blainville y agua'),tr('Impacts environnementaux documentés','Documented environmental impacts','Impactos ambientales documentados')],
        intro:tr('278 000 m² de milieux humides menacés : dossiers sur la cellule 6 de Stablex et la qualité de l’eau.','278,000 m² of wetlands at risk: dossiers on Stablex cell 6 and water quality.','278 000 m² de humedales en riesgo: expedientes sobre la celda 6 de Stablex y la calidad del agua.'),
        rows:[source(tr('Dossier Stablex & tourbière','Stablex & peatland dossier','Expediente Stablex y turbera'),localPage('stablex.html'),tr('Cellule 6 : 278 000 m² de milieux humides, BAPE 371, cadmium, Loi 93.','Cell 6: 278,000 m² of wetlands, BAPE 371, cadmium, Bill 93.','Celda 6: 278 000 m² de humedales, BAPE 371, cadmio, Ley 93.')),source(tr('Contamination & risques hydriques','Contamination & water risks','Contaminación y riesgos hídricos'),localPage('contamination.html'),tr('Cadmium à 320× le critère (déc. 2023), étude Ensemble analyse citoyenne, lacs Fauvel.','Cadmium at 320× the criterion (Dec. 2023), Ensemble analyse citoyenne report, Fauvel lakes.','Cadmio a 320× el criterio (dic. 2023), informe Ensemble analyse citoyenne, lagos Fauvel.')),source(tr('Projet de loi 93 (dossier du site)','Bill 93 (site dossier)','Proyecto de ley 93 (expediente del sitio)'),'/loi-93.html',tr('Adoptée sous bâillon le 28 mars 2025 : expropriation et verrouillage des recours.','Adopted under closure March 28, 2025: expropriation and locked appeals.','Adoptada por paquete el 28 de marzo de 2025: expropiación y bloqueo de recursos.')),row(tr('Lois applicables','Applicable laws','Leyes aplicables'),tr('Voir les références juridiques','View legal references','Ver referencias jurídicas'),null,'card','laws')],
        note:tr('Pour les données techniques précises, référez-vous aux pièces du BAPE 371 et aux documents cités.','For exact technical data, refer to BAPE 371 exhibits and cited documents.','Para datos técnicos exactos, consulte las piezas del BAPE 371 y los documentos citados.')
      },
      e7834: {
        icon:'light',titles:[tr('Pétition parlementaire e-7834','Parliamentary petition e-7834','Petición parlamentaria e-7834'),tr('Signer ou vérifier la pétition e-7834','Sign or check petition e-7834','Firmar o consultar la petición e-7834')],
        intro:tr('Pétition électronique déposée à la Chambre des communes du Canada concernant Blainville.','Electronic petition to the House of Commons of Canada regarding Blainville.','Petición electrónica ante la Cámara de los Comunes de Canadá sobre Blainville.'),
        rows:[source(tr('Signer sur noscommunes.ca','Sign on ourcommons.ca','Firmar en ourcommons.ca'),tr('https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834','https://www.ourcommons.ca/petitions/en/Petition/Sign/e-7834','https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834'),tr('Portail officiel de la Chambre des communes ; vérifiez l’état d’ouverture avant de signer.','Official House of Commons portal; check signing status before signing.','Portal oficial de la Cámara de los Comunes; verifique el estado antes de firmar.'),false),source(tr('Fiche explicative e-7834','e-7834 information page','Ficha informativa e-7834'),localPage('e7834.html'),tr('5 attendus et 3 demandes ; autorisation de publication de Madeleine Chenette.','5 requirements and 3 requests; publication authorization by Madeleine Chenette.','5 exigencias y 3 demandas; autorización de publicación de Madeleine Chenette.')),row(tr('Pétition environnementale BVG 0546','OAG environmental petition 0546','Petición ambiental BVG 0546'),tr('Voir les pièces BVG 0546 (démarche distincte)','View OAG 0546 documents (separate process)','Ver documentos BVG 0546 (trámite distinto)'),null,'card','petition')],
        note:tr('La pétition parlementaire e-7834 est distincte de la pétition environnementale BVG 0546.','Parliamentary petition e-7834 is separate from OAG environmental petition 0546.','La petición parlamentaria e-7834 es distinta de la petición ambiental BVG 0546.')
      },
      law_glossary: {
        icon:'file',titles:[tr('Glossaire des lois du dossier','Glossary of dossier laws','Glosario de leyes del expediente'),tr('Sigles juridiques : LQE, LEP, LCPE, LCOM','Legal acronyms: LQE, SARA, CEPA, MBCA','Siglas jurídicas: LQE, SARA, CEPA, MBCA')],
        intro:tr('Repères rapides sur les lois fédérales, québécoises et l’ACEUM cités dans SEM-26-003.','Quick reference for federal, Quebec and CUSMA provisions cited in SEM-26-003.','Referencia rápida sobre las leyes federales, de Quebec y el T-MEC citadas en SEM-26-003.'),
        rows:[row('LQE (Qc)',tr('Loi sur la qualité de l’environnement (Q-2) — encadrement provincial des milieux humides et autorisations.','Environment Quality Act (Q-2) — Quebec wetland and authorization framework.','Ley de Calidad Ambiental (Q-2) — marco provincial de humedales.')),row('LEP / SARA',tr('Loi sur les espèces en péril (2002) — protection des espèces menacées et de leur habitat essentiel.','Species at Risk Act (2002) — protection of listed species and critical habitat.','Ley de Especies en Riesgo (2002) — protección de especies y hábitat crítico.')),row('LCPE / CEPA',tr('Loi canadienne sur la protection de l’environnement (1999) — substances toxiques (dont cadmium).','Canadian Environmental Protection Act (1999) — toxic substances (including cadmium).','Ley Canadiense de Protección Ambiental (1999) — sustancias tóxicas.')),row('LCOM / MBCA & Pêches',tr('Loi sur la convention concernant les oiseaux migrateurs (1994) et Loi sur les pêches (F-14).','Migratory Birds Convention Act (1994) and Fisheries Act (F-14).','Ley de Aves Migratorias (1994) y Ley de Pesca (F-14).')),row('ACEUM art. 24.27/24.28',tr('Mécanisme des communications citoyennes devant la CCE sur l’application effective des lois.','CEC citizen submissions mechanism on effective environmental law enforcement.','Mecanismo de peticiones ciudadanas ante la CCA sobre aplicación de la ley.')),source(tr('Voir toutes les dispositions','View all legal sources','Ver todas las fuentes'),localPage('registre-cce-sem26003.html'),tr('Registre public : 39 pièces officielles et leurs jalons datés.','Public registry: 39 official exhibits and their dated milestones.','Registro público: 39 piezas oficiales y sus hitos fechados.'))],
        note:tr('Ces résumés ne constituent pas un avis juridique ; référez-vous aux textes officiels.','These summaries are not legal advice; consult official statutory texts.','Estos resúmenes no son asesoría jurídica; consulte los textos oficiales.')
      },
      social: {
        icon:'link',titles:[tr('Réseaux officiels & rappel iCal','Official socials & iCal reminder','Redes oficiales y recordatorio iCal'),tr('Suivre le dossier et l’agenda','Follow the dossier and calendar','Seguir el expediente y la agenda')],
        intro:tr('Canaux publics officiels de William Guindon et rappel de calendrier (.ics).','Official public channels of William Guindon and calendar reminder (.ics).','Canales públicos oficiales de William Guindon y recordatorio de calendario (.ics).'),
        rows:[source('Facebook', 'https://www.facebook.com/williamguindon.officiel',tr('Publications et mises à jour du dossier.','Posts and case updates.','Publicaciones y actualizaciones del expediente.'),false),source('YouTube', 'https://www.youtube.com/@william-guindon',tr('Vidéos, captations et interventions publiques.','Videos, recordings and public appearances.','Videos, grabaciones y comparecencias públicas.'),false),source('LinkedIn', 'https://www.linkedin.com/in/william-guindon/',tr('Parcours professionnel et prises de parole.','Professional background and public statements.','Trayectoria profesional y declaraciones públicas.'),false),source(tr('Tous les liens officiels','All official links','Todos los enlaces oficiales'),'/liens.html',tr('Liste complète des canaux officiels vérifiés.','Complete list of verified official channels.','Lista completa de canales oficiales verificados.'),false),row(tr('Rappel calendrier (.ics)','Calendar reminder (.ics)','Recordatorio calendario (.ics)'),tr('Télécharger le rappel de suivi SEM-26-003','Download SEM-26-003 follow-up reminder','Descargar recordatorio SEM-26-003'),null,'ical','sem26003')],
        note:tr('Aucun autre compte social n’est officiellement rattaché au dossier sur ce site.','No other social account is officially linked to the dossier on this site.','Ninguna otra cuenta social está vinculada oficialmente al expediente en este sitio.')
      },
      weather: {
        icon:'map',
        titles:[tr('Météo terrain · Grande Tourbière de Blainville','Field weather · Grande Tourbière de Blainville','Clima de campo · Turbera de Blainville'),tr('Historique (7 j) & Prévisions (7 j) · Blainville','7-Day History & 7-Day Forecast · Blainville','Historial (7 d) y Pronóstico (7 d) · Blainville')],
        intro:tr('Conditions en direct, historique de pluie/vent (7 j) et prévisions à 7 jours sur la Grande Tourbière de Blainville (45,67° N, 73,88° O) pour contextualiser ruissellement et signalements.','Live conditions, 7-day rain/wind history, and 7-day forecast at Grande Tourbière de Blainville (45.67° N, 73.88° W).','Condiciones en vivo, historial de lluvia/viento (7 d) y pronóstico a 7 días en la Turbera de Blainville (45.67° N, 73.88° O).'),
        rows:[
          {label:tr('Contamination & lixiviat','Contamination & leachate','Contaminación y lixiviados'),text:tr('Cadmium 320× le critère (déc. 2023), étude Ensemble analyse citoyenne.','Cadmium 320× the criterion (Dec. 2023), Ensemble analyse citoyenne report.','Cadmio 320× el criterio (dic. 2023), informe Ensemble analyse citoyenne.'),href:localPage('contamination.html'),src:true},
          {label:tr('Suivi en direct','Live tracking','Seguimiento en vivo'),text:tr('Statut procédural, jalons datés et décompte CCE.','Procedural status, dated milestones and CEC countdown.','Estado procesal, hitos fechados y cuenta regresiva CCA.'),href:localPage('live.html'),src:true},
          {label:tr('Source météo','Weather source','Fuente meteorológica'),text:'Open-Meteo (cache 20 min)',href:'https://open-meteo.com/',src:true}
        ],
        note:tr('Données météorologiques publiques Open-Meteo mises en cache 20 min via williamguindon.me/mcp/weather.','Public Open-Meteo data cached 20 min via williamguindon.me/mcp/weather.','Datos públicos Open-Meteo en caché 20 min vía williamguindon.me/mcp/weather.')
      }
    };
    if (id==='contact') {
      cards.contact.titles=[
        tr('Comment contacter William ?','How to contact William','¿Cómo contactar a William?'),
        tr('Échanger directement avec William','Reach William directly','Hablar directamente con William'),
        tr('Un courriel à William','Email William','Escribir a William'),
        tr('Par téléphone ou par écrit','By phone or in writing','Por teléfono o por escrito'),
        tr('Les bons canaux de contact','The right contact channels','Los canales de contacto'),
        tr('Écrire, appeler, échanger','Write, call, connect','Escribir, llamar, conversar'),
        tr('Vous souhaitez joindre William ?','Want to reach William?','¿Quiere contactar a William?'),
        tr('Vos moyens de communication','Your contact options','Sus opciones de contacto'),
        tr('Parlons de votre demande','Let’s discuss your request','Hablemos de su solicitud'),
        tr('Prendre contact simplement','Get in touch easily','Contactar fácilmente')
      ];
    }
    const card = cards[id];
    const count=id==='contact'?10:2;
    const safeVariant=Number.isInteger(variant) && variant>=0 ? variant%count : 0;
    let rows=card.rows;
    if (safeVariant%2===1 && ['contact','press','act','share'].includes(id)) {
      const first=id==='contact'?2:1;
      rows=[rows[first],...rows.filter((_row,index)=>index!==first)];
    }
    if (id==='contact') {
      const leads=[
        tr('Choisissez un canal direct pour votre demande.','Choose a direct channel for your request.','Elija un canal directo para su solicitud.'),
        tr('Le téléphone et le courriel sont accessibles ici, sans page intermédiaire.','Phone and email are available here, without an intermediate page.','Teléfono y correo están disponibles aquí, sin página intermedia.'),
        tr('Le bouton courriel prépare aussi la copie aux parents.','The email button also prepares a copy to parents.','El botón de correo incluye también copia a los padres.'),
        tr('Vous préférez appeler ? Le numéro est directement actionnable.','Prefer to call? The phone number is directly actionable.','¿Prefiere llamar? El número permite iniciar la llamada.'),
        tr('Retrouvez les coordonnées publiques, réunies au même endroit.','Find public contact details together in one place.','Encuentre los datos públicos reunidos en un solo lugar.'),
        tr('Une question, une proposition ou une demande : choisissez votre canal.','A question, proposal or request: choose your channel.','Una pregunta, propuesta o solicitud: elija su canal.'),
        tr('Pour une demande écrite, le courriel inclut les parents en copie.','For a written request, the email includes parents in CC.','Para solicitudes escritas, el correo incluye a los padres en copia.'),
        tr('Appel, message écrit ou identifiant Session : à vous de choisir.','Call, written message or Session ID: the choice is yours.','Llamada, mensaje escrito o identificador Session: usted elige.'),
        tr('Présentez votre sujet dans le courriel pour faciliter l’échange.','Include your topic in the email to help the conversation.','Indique el tema en el correo para facilitar el intercambio.'),
        tr('Ces raccourcis ouvrent directement votre application de communication.','These shortcuts open your communication application directly.','Estos accesos abren directamente su aplicación de comunicación.')
      ];
      card.intro=leads[safeVariant];
      const order=[[0,1,2,3,4],[2,0,1,4,3],[0,1,4,2,3],[2,0,1,3,4],[0,2,1,3,4],[2,0,4,1,3],[0,1,2,4,3],[4,0,1,2,3],[0,2,4,1,3],[2,0,1,4,3]][safeVariant];
      rows=order.map(index=>card.rows[index]);
    }
    return {...card,id,rows,variant:safeVariant,title:card.titles[safeVariant%card.titles.length]};
  }

  function selectLiamCards(query) {
    const q = normalizeForSearch(String(query || '')).replace(/[’']/g,' ').replace(/^[¿¡]+/g,'').replace(/\s+/g,' ').trim();
    if (!q || q.length > 500) return {ids:[],local:false};
    const rules = [
      ['privacy',/confidentialit|vie privee|privacy|privacidad|donnees personnelles|personal data|datos personales|historique.*(?:effac|supprim)|clear.*history/],
      ['press',/\b(journaliste|journalist|periodista|entrevue|interview|entrevista|contact presse)\b/],
      ['capabilities',/c est quoi liam|a quoi (?:tu sers|sert liam)|(?:que|quoi|comment).*(?:peux[ -]tu faire|peut faire liam|liam peut|utiliser liam)|what can (?:you|liam) do|que puede.*(?:hacer|liam)|tes capacites|aide liam/],
      ['contact',/\b(contact|contacter|joindre|coordonnees|courriel|email|e mail|telephone|tel|messenger|contactar|correo|telefono)\b/],
      ['share',/\b(partager|partage|share|sharing|compartir)\b/],
      ['act',/\b(aider|agir|soutenir|aide|help|support|ayudar|actuar|apoyar|signer|sign|firmar)\b/],
      ['profile',/qui (?:est|es) william|who is william|quien es william|portrait de william/],
      ['glossary',/dictionnaire|lexique|sigles|glossary|acronyms|diccionario|siglas|que (?:signifie|veut dire) (?:sem|cce|aceum|bvg|eccc|mpo)\b|what does.*stand for/],
      ['discover',/decouvr|decouvrir|debut|commencer|c est quoi (?:le |ce )?dossier|presente.*dossier|resume.*dossier|discover|getting started|what is (?:this |the )?(?:dossier|case)|descubr|que es (?:el )?expediente/],
      ['timeline',/chronolog|frise|grandes dates|timeline|key dates|cronolog/],
      ['law_glossary',/\b(glossaire lois|lqe|lep|lcpe|lcom|sara|cepa|mbca|lois du dossier)\b/],
      ['social',/\b(reseaux|social|facebook|youtube|linkedin|ical|ics|calendrier)\b/],
      ['laws',/\b(lois|loi|laws|law|leyes|ley|dispositions)\b/],
      ['e7834',/\b(e-?7834|noscommunes|ourcommons)\b/],
      ['weather',/\b(meteo|weather|clima|pluie|rain|lluvia|vent|wind|viento|precipitations?|temperature)\b/],
      ['live',/\b(direct|live|statut|status|decompte|compte a rebours|countdown|ou en est)\b/],
      ['evidence',/\b(pieces|registre|registry|dossier journalistes|archives?)\b/],
      ['peatland',/\b(tourbiere|peatland|turbera|contamination|lixiviat|leachate|cellule 6|stablex)\b/],
      ['petition',/\b(bvg|bgv|oag|0546|petition|peticion)\b/]
    ];
    let ids = rules.filter(([,pattern])=>pattern.test(q)).map(([id])=>id);
    // « Aider à contacter » est une demande de contact, pas de mobilisation.
    if (ids.includes('contact') || ids.includes('press') || ids.includes('capabilities')) ids=ids.filter(id=>id!=='act');
    if (ids.includes('press')) ids=ids.filter(id=>id!=='contact');
    if (/e-7834|signer|\bsign\b|firmar/.test(q)) ids=ids.filter(id=>id!=='petition');
    if (!ids.length) return {ids:[],local:false};
    // Le routage local est réservé aux demandes de navigation courtes et
    // affirmatives. Une analyse, une citation ou un message sensible reste IA.
    const complex = /pourquoi|why|porque|por que|compar(?!t)|analys|comprendre|understand|expliqu|explain|explica|jurid|legal|article|paragrap|cite|citation|exact|violation|viole|violat|infraction|preuve|evidence|secret|confidentiel|confidential information|confidencial|que dit|au sujet|89 ?\/?pp|62 ?\/?det|72[- ]?rsp|notification|determination|bape|loi ?93|resum|qu est-ce|what does|say about|\b(?:ne|pas|non|not|don t|no)\b/.test(q);
    const direct = /^(?:(?:bonjour|salut|hello|hola)[ ,!.]*)?(?:(?:comment|ou|quel|quels|quelle|quelles|je|j |qui|c est|peux|peut|puis|montre|affiche|donne|voir|lire|les|la|le|un|une|mes|tes|ton|ta|son|sa|ses|confidentialite|privacy|privacidad|dictionnaire|lexique|chronologie|frise|ce|discover|descubrir|soy|chat|how|where|what|who|i |show|can|contact|email|phone|share|help|como|donde|que|quien|quiero|mostrar|ver)\b)/.test(q);
    const topicOnly = /^(?:contact|coordonnees|telephone|messenger|journaliste|presse|partager|agir|aider|dictionnaire|lexique|chronologie|frise chronologique|confidentialite|privacy|lois|les lois|bvg|bgv|petition bvg|direct|statut|pieces|registre|tourbiere|contamination|e-?7834|meteo|weather|clima|pluie|vent|meteo tourbiere|meteo blainville|glossaire lois|reseaux)[ ?!.]*$/.test(q);
    return {ids:ids.slice(0,2),local:q.length<=200 && !complex && (direct || topicOnly)};
  }

  let liamPanelSeq = 0;

  // Barre de progression pour les ratios déjà écrits dans le fait
  // (« 487 / 1 500 », « Étape 4 / 10 »). Le texte reste exact ; seule la
  // barre est ajoutée, et seulement si le ratio est calculable sans ambiguïté.
  function ratioBar(text) {
    const m = String(text || '').match(/(\d+)\s*\/\s*(\d[\d.,\u00A0\u202F ]*)/);
    if (!m) return '';
    const a = Number(m[1]);
    const b = Number(String(m[2]).replace(/[^\d]/g, ''));
    if (!Number.isFinite(a) || !Number.isFinite(b) || b < 10 || a > b) return '';
    const pct = Math.round(a / b * 1000) / 10;
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return '';
    return `<span class="liam-ratio" aria-hidden="true" style="--p:${pct}%"><span class="liam-ratio-fill"></span></span>`;
  }

  function renderLiamCard(id, lang = 'fr', variant = 0) {
    const card=getLiamCard(id,lang,variant);
    if (!card) return '';
    const esc=escapeLiamText;
    const rows=card.rows.map((row,index)=>{
      const content=`<span class="liam-card-label">${esc(row.label)}</span><span class="liam-card-value">${esc(row.text)}${ratioBar(row.text)}</span>`;
      const checkLabel=row.src?esc(liamText(lang,'vérifier','verify','verificar'))+' ':'';
      let body;
      if (row.href && !/^(?:mailto:|tel:)/.test(row.href)) {
        // Ligne de page : elle se déplie sur place (destination, ouverture
        // explicite, copie) au lieu d'emporter hors de la carte. Courriel et
        // téléphone restent des actions directes, sans panneau.
        const panelId=`liam-panel-${++liamPanelSeq}`;
        const openAttrs=/^https:/.test(row.href)?' target="_blank" rel="noopener noreferrer"':'';
        const copyLabel=esc(liamText(lang,'Copier le lien','Copy link','Copiar enlace'));
        body=`<button type="button" class="liam-row-toggle" data-liam-expand aria-expanded="false" aria-controls="${panelId}">${content}<span class="liam-card-src" aria-hidden="true">${checkLabel}<i class="liam-chev">›</i></span></button>`
          +`<div class="liam-row-panel" id="${panelId}" hidden><div class="liam-row-panel-in">`
          +`<code class="liam-row-dest">${esc(row.href)}</code><span class="liam-row-actions">`
          +`<a class="liam-row-open" href="${esc(row.href)}"${openAttrs}>${esc(liamText(lang,'Ouvrir ↗','Open ↗','Abrir ↗'))}</a>`
          +`<button type="button" class="liam-row-copy" data-liam-copy="${esc(row.href)}" data-label="${copyLabel}" data-label-done="${esc(liamText(lang,'✓ Copié','✓ Copied','✓ Copiado'))}" data-label-fail="${esc(liamText(lang,'Copie indisponible','Copy unavailable','Copia no disponible'))}">${copyLabel}</button>`
          +`</span></div></div>`;
      } else if (row.href) {
        body=`<a href="${esc(row.href)}">${content}<span class="liam-card-src" aria-hidden="true">${checkLabel}<svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span></a>`;
      } else if (row.action) {
        body=`<button type="button" data-liam-action="${esc(row.action)}" data-liam-value="${esc(row.value)}">${content}<span aria-hidden="true">›</span></button>`;
      } else {
        body=content;
      }
      return `<li${id==='timeline'?` value="${index+1}"`:''} style="--i:${index}">${body}</li>`;
    }).join('');
    const list=id==='timeline'?'ol':'ul';
    const liveWidget = id==='e7834'
      ? `<div class="liam-e7834-widget" data-e7834-widget style="margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:var(--stitch-wash,#f0fdf4);border:1px solid var(--stitch-outline,#bbf7d0);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-size:12px;font-weight:700;color:var(--stitch-primary,#166534);"><span data-e7834-count>955+ ${escapeLiamText(liamText(lang,'signatures validées','validated signatures','firmas validadas'))}</span><span>${escapeLiamText(liamText(lang,'Seuil 500','500+ reached','Umbral 500'))} <svg class="wg-icon" data-wg-icon="check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"/></svg></span></div><svg data-e7834-svg viewBox="0 0 320 74" style="width:100%;height:74px;display:block;" role="img" aria-label="e-7834" data-wg-preserve="visualisation:signatures-petition"></svg></div>`
      : (id==='weather'
        ? `<div class="liam-weather-widget" data-weather-widget style="margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:var(--stitch-wash,#f0fdf4);border:1px solid var(--stitch-outline,#bbf7d0);font-size:12px;line-height:1.45;"><div data-weather-current style="font-weight:700;color:var(--stitch-primary,#166534);margin-bottom:6px;">${escapeLiamText(liamText(lang,'Chargement météo Tourbière de Blainville…','Loading Blainville Peatland weather…','Cargando clima de Turbera de Blainville…'))}</div><div data-weather-grid style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"></div></div>`
        : '');
    return `<section class="liam-card liam-card--${esc(id)} liam-card--v${card.variant}" data-liam-card="${esc(id)}"><div class="liam-card-heading">${aiIcon(card.icon)}<h3>${esc(card.title)}</h3></div><p class="liam-card-intro">${esc(card.intro)}</p>${liveWidget}<${list} class="liam-card-rows">${rows}</${list}>${card.note?`<p class="liam-card-note">${esc(card.note)}</p>`:''}${card.more?`<a class="liam-card-more" href="${esc(card.more)}">${esc(liamText(lang,'Chronologie complète','Full chronology','Cronología completa'))} <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>`:''}</section>`;
  }

  let liamWeatherCache=null, liamWeatherCacheAt=0;
  let liamE7834Cache=null, liamE7834CacheAt=0;

  // Hydratation des widgets embarqués (météo + e-7834) pour la galerie, qui ne
  // charge pas chat-ai.js : mêmes relevés et mêmes replis que le clavardage.
  function hydrateLiamWidgets(root, lang) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    const useLang = /^(?:fr|en|es)$/.test(String(lang || '')) ? lang : 'fr';
    const esc = escapeLiamText;
    const weatherWidgets = root.querySelectorAll('[data-weather-widget]');
    if (weatherWidgets.length) {
      const paint = (data) => {
        weatherWidgets.forEach(w => {
          const curEl = w.querySelector('[data-weather-current]');
          const gridEl = w.querySelector('[data-weather-grid]');
          if (!data) {
            if (curEl) curEl.textContent = liamText(useLang, 'Données météo temporairement indisponibles.', 'Weather data temporarily unavailable.', 'Datos meteorológicos temporalmente no disponibles.');
            return;
          }
          if (curEl && data.current) {
            const t = data.current.temperature_2m != null ? `${data.current.temperature_2m} °C` : '—';
            const rain = data.current.precipitation != null ? `${data.current.precipitation} mm` : '0 mm';
            const wind = data.current.wind_speed_10m != null ? `${data.current.wind_speed_10m} km/h` : '—';
            curEl.textContent = `${liamText(useLang, 'Actuel (Tourbière) :', 'Current (Peatland):', 'Actual (Turbera):')} ${t} · ${liamText(useLang, 'Pluie', 'Rain', 'Lluvia')} ${rain} · ${liamText(useLang, 'Vent', 'Wind', 'Viento')} ${wind}`;
          }
          if (gridEl) {
            const fmtRows = (arr) => (arr || []).slice(-7).map(d =>
              `<div><strong>${esc((d.date || '').slice(5))}</strong> : ${d.temp_min_c ?? '—'}°/${d.temp_max_c ?? '—'}° · ${d.precipitation_mm ?? 0} mm</div>`
            ).join('');
            gridEl.innerHTML = `<div><div style="font-weight:700;margin-bottom:3px;">${esc(liamText(useLang, 'Historique (7 j)', 'History (7d)', 'Historial (7 d)'))}</div>${fmtRows(data.history_days)}</div><div><div style="font-weight:700;margin-bottom:3px;">${esc(liamText(useLang, 'Prochains jours', 'Next 7 days', 'Próximos días'))}</div>${fmtRows((data.forecast_days || []).slice(0, 7))}</div>`;
          }
        });
      };
      if (liamWeatherCache && Date.now() - liamWeatherCacheAt < 120000) {
        paint(liamWeatherCache);
      } else {
        let settled = false;
        const done = (data) => { if (settled) return; settled = true; paint(data); };
        try {
          const ep = (window.location.hostname === 'williamguindon.me' || window.location.hostname === 'www.williamguindon.me') ? '/mcp/weather' : 'https://williamguindon.me/mcp/weather';
          fetch(ep, { cache: 'default' }).then(r => r.ok ? r.json() : null).then(j => {
            if (j && (j.current || j.history_days || j.forecast_days)) { liamWeatherCache = j; liamWeatherCacheAt = Date.now(); done(j); } else done(null);
          }).catch(() => done(null));
        } catch (_) { done(null); }
        setTimeout(() => done(null), 4000);
      }
    }
    const eWidgets = root.querySelectorAll('[data-e7834-widget]');
    if (eWidgets.length) {
      const paint = (data) => {
        eWidgets.forEach(w => {
          const cEl = w.querySelector('[data-e7834-count]');
          if (cEl && typeof data.count === 'number') {
            cEl.textContent = `${data.count} ${liamText(useLang, 'signatures validées', 'validated signatures', 'firmas validadas')}`;
          }
          const svg = w.querySelector('[data-e7834-svg]');
          if (svg && Array.isArray(data.history) && data.history.length) {
            const pts = data.history;
            const W = 320, H = 74, PL = 6, PR = 6, PT = 8, PB = 8;
            const minT = pts[0].ts, maxT = Math.max(pts[pts.length - 1].ts, minT + 600000);
            const maxY = Math.max(550, ...pts.map(p => p.count)) * 1.1;
            const x = t => PL + ((t - minT) / (maxT - minT)) * (W - PL - PR);
            const y = v => H - PB - (v / maxY) * (H - PT - PB);
            const coords = pts.map(p => ({ x: x(p.ts), y: y(p.count) }));
            let path = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
            for (let i = 1; i < coords.length; i++) {
              const p0 = coords[i - 1], p1 = coords[i], cx = ((p0.x + p1.x) / 2).toFixed(1);
              path += ` C ${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
            }
            const area = `${path} L ${coords[coords.length - 1].x.toFixed(1)},${H - PB} L ${coords[0].x.toFixed(1)},${H - PB} Z`;
            const y500 = y(500), last = coords[coords.length - 1];
            svg.innerHTML = `<line x1="${PL}" y1="${y500.toFixed(1)}" x2="${W - PR}" y2="${y500.toFixed(1)}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4 3"/><path d="${area}" fill="rgba(16,185,129,0.22)"/><path d="${path}" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round"/><circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.5" fill="#166534" stroke="#ffffff" stroke-width="1.5"/>`;
          }
        });
      };
      if (liamE7834Cache && Date.now() - liamE7834CacheAt < 120000) {
        paint(liamE7834Cache);
      } else {
        const fallback = { count: 955, history: [{ ts: Date.parse('2026-12-01T18:52:00Z'), count: 0 }, { ts: Date.now(), count: 955 }] };
        let settled = false;
        const done = (data) => { if (settled) return; settled = true; paint(data || fallback); };
        try {
          fetch('/api/e7834-stats', { cache: 'default' }).then(r => r.ok ? r.json() : null).then(j => {
            if (j && j.ok) { liamE7834Cache = j; liamE7834CacheAt = Date.now(); done(j); } else done(null);
          }).catch(() => done(null));
        } catch (_) { done(null); }
        setTimeout(() => done(null), 4000);
      }
    }
  }

  function liamCardPlainText(id,lang,variant) {
    const card=getLiamCard(id,lang,variant);
    return card ? [card.title,card.intro,...card.rows.map(row=>row.label+': '+row.text+(row.href?' ('+row.href+')':'')),card.note].filter(Boolean).join('\n') : '';
  }

  function renderLiamTools(lang) {
    const speakLabel = escapeLiamText(liamText(lang,'Écouter la réponse','Listen to reply','Escuchar respuesta'));
    const copyLabel = escapeLiamText(liamText(lang,'Copier la réponse','Copy reply','Copiar respuesta'));
    const speakerSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="volume" focusable="false"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    const copySvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="copy" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
    return `<div role="group" class="liam-tools" aria-label="${escapeLiamText(liamText(lang,'Outils Liam','Liam tools','Herramientas Liam'))}"><button type="button" class="liam-tool-icon" data-liam-action="speak" title="${speakLabel}" aria-label="${speakLabel}">${speakerSvg}</button><button type="button" class="liam-tool-icon" data-liam-action="copy-reply" title="${copyLabel}" aria-label="${copyLabel}">${copySvg}</button><button type="button" data-liam-action="card" data-liam-value="capabilities">${escapeLiamText(liamText(lang,'Ce que Liam peut faire','What Liam can do','Qué puede hacer Liam'))}</button><button type="button" data-liam-action="card" data-liam-value="privacy">${escapeLiamText(liamText(lang,'Confidentialité du chat','Chat privacy','Privacidad del chat'))}</button><span class="liam-action-status" role="status"></span></div>`;
  }


  function parseCardRequest(text) {
    const raw=String(text || '').trim();
    const bare=raw.match(/^\*([a-z0-9-]+)\*$/i);
    if (bare) {
      const id = bare[1].toLowerCase();
      return LIAM_CARD_IDS.includes(id) ? id : null;
    }
    const bracket=raw.match(/\[CARD:([A-Z0-9_-]+)\]/i);
    if (bracket) {
      const id = bracket[1].toLowerCase();
      if (LIAM_CARD_IDS.includes(id)) return id;
    }
    try {
      const value=JSON.parse(raw);
      if (value && !Array.isArray(value) && Object.keys(value).length===1 && LIAM_CARD_IDS.includes(value.card)) return value.card;
    } catch (_) { /* Une réponse normale n'est pas une commande. */ }
    return null;
  }

  function maskCardRequest(text) {
    const raw=String(text || '').trim();
    if (raw==='*' || (raw.startsWith('*') && LIAM_CARD_IDS.some(id=>('*'+id+'*').startsWith(raw)))) return '';
    if (/^\{\s*(?:"(?:c(?:a(?:r(?:d)?)?)?)?"?\s*(?::[\s\S]*)?)?$/.test(raw)) return '';
    const cleaned = String(text || '').replace(/\s*\[CARD:[A-Z0-9_-]+\]/gi, '');
    return parseCardRequest(raw) && !cleaned.trim() ? '' : cleaned;
  }

  /* --- Couche interactive partagée (clavardage + galerie) : dépliage sur
     place, copie confirmée, inclinaison au pointeur. Tout est détecté : un
     environnement sans API (DOM de test) n'exécute aucun effet. --- */
  function onCardFxClick(event) {
    try {
      const target = event && event.target;
      if (!target || typeof target.closest !== 'function') return;
      const toggle = target.closest('button[data-liam-expand]');
      if (toggle) {
        const card = toggle.closest('.liam-card');
        if (card && typeof card.querySelectorAll === 'function') {
          card.querySelectorAll('button[data-liam-expand][aria-expanded="true"]').forEach(other => {
            if (other === toggle) return;
            other.setAttribute('aria-expanded', 'false');
            const otherPanel = other.nextElementSibling;
            if (otherPanel && otherPanel.classList && otherPanel.classList.contains('liam-row-panel')) otherPanel.hidden = true;
          });
        }
        const open = toggle.getAttribute('aria-expanded') === 'true';
        const panel = toggle.nextElementSibling;
        toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (panel && panel.classList && panel.classList.contains('liam-row-panel')) panel.hidden = open;
        return;
      }
      const copy = target.closest('button[data-liam-copy]');
      if (copy) {
        event.preventDefault();
        const value = copy.getAttribute('data-liam-copy') || '';
        const original = copy.getAttribute('data-label') || copy.textContent || '';
        const restore = () => { copy.textContent = original; copy.classList.remove('is-copied', 'is-failed'); };
        const flash = (label, cls) => { copy.textContent = label; copy.classList.add(cls); setTimeout(restore, 1600); };
        const fail = () => flash(copy.getAttribute('data-label-fail') || '✗', 'is-failed');
        try {
          if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') { fail(); return; }
          Promise.resolve(navigator.clipboard.writeText(value)).then(() => flash(copy.getAttribute('data-label-done') || '✓', 'is-copied')).catch(fail);
        } catch (_) { fail(); }
      }
    } catch (_) { /* Aucun effet secondaire à risque. */ }
  }

  function initLiamCardTilt() {
    try {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
      let current = null, queued = false, px = 0, py = 0;
      const apply = () => {
        queued = false;
        if (!current) return;
        if (typeof current.isConnected === 'boolean' && !current.isConnected) { current.classList.remove('is-tilting'); current = null; return; }
        const rect = current.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = (px - rect.left) / rect.width - 0.5;
        const dy = (py - rect.top) / rect.height - 0.5;
        current.style.setProperty('--rx', (-dy * 5).toFixed(2) + 'deg');
        current.style.setProperty('--ry', (dx * 6).toFixed(2) + 'deg');
        current.style.setProperty('--mx', ((dx + 0.5) * 100).toFixed(1) + '%');
        current.style.setProperty('--my', ((dy + 0.5) * 100).toFixed(1) + '%');
        current.classList.add('is-tilting');
      };
      const schedule = () => {
        if (queued) return;
        queued = true;
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(apply);
        else apply();
      };
      document.addEventListener('pointermove', (event) => {
        const target = event && event.target;
        const card = target && typeof target.closest === 'function' ? target.closest('.liam-card') : null;
        px = event.clientX; py = event.clientY;
        if (card !== current) { if (current) current.classList.remove('is-tilting'); current = card; }
        if (current) schedule();
      }, { passive: true });
      document.addEventListener('pointerout', (event) => {
        if (!event.relatedTarget && current) { current.classList.remove('is-tilting'); current = null; }
      }, { passive: true });
    } catch (_) { /* Effets visuels optionnels. */ }
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('click', onCardFxClick);
    initLiamCardTilt();
  }

  window.WGLiamCards=Object.freeze({ids:Object.freeze(LIAM_CARD_IDS),contact:LIAM_PUBLIC_CONTACT,get:getLiamCard,select:selectLiamCards,render:renderLiamCard,text:liamCardPlainText,tools:renderLiamTools,tr:liamText,parse:parseCardRequest,mask:maskCardRequest,hydrate:hydrateLiamWidgets});
})();
