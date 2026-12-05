/* Catalogue public centralisé de Liam. Aucune exécution de HTML venant du modèle. */
(function(){
  'use strict';
  function aiIcon(name) {
    const paths = {
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
      chat: '<path d="M21 11a8 8 0 0 1-8 8H7l-4 3V7a4 4 0 0 1 4-4h6a8 8 0 0 1 8 8Z"/><path d="M7 9h10M7 13h7"/>',
      link: '<path d="m10 13 4-4M8 15l-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m2 1 1-1a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0"/>',
      external: '<path d="M15 3h6v6M10 14 21 3M21 14v7H3V3h7"/>',
      file: '<path d="M14 2H5v20h14V7l-5-5Z"/><path d="M14 2v6h5M8 12h8M8 16h8"/>',
      tree: '<path d="m12 2 6 8h-3l5 7H4l5-7H6l6-8ZM12 17v5"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m8 12 3 3 5-6"/>',
      trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
      expand: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4M4 12h16"/>',
      light: '<path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3Z"/>',
      reasoning: '<path d="M12 4a3 3 0 0 0-5-1 4 4 0 0 0-3 6 4 4 0 0 0 0 7 4 4 0 0 0 8 3V4Zm0 0a3 3 0 0 1 5-1 4 4 0 0 1 3 6 4 4 0 0 1 0 7 4 4 0 0 1-8 3M7 8l2 2m8-2-2 2M7 16l2-2m8 2-2-2"/>'
    };
    return `<svg class="ai-ui-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name] || paths.shield}</svg>`;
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
    const source = (label,href) => row(label,tr('Ouvrir la source','Open source','Abrir fuente'),href);
    const doc = (label,id) => row(label,tr('Lire le texte préparé','Read prepared text','Leer texto preparado'),'/data/ai-documents/'+id+'.txt');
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
        rows:[row(tr('Demande d’entrevue','Interview request','Solicitud de entrevista'),LIAM_PUBLIC_CONTACT.email,mail(tr('Demande d’entrevue — SEM-26-003','Interview request — SEM-26-003','Entrevista — SEM-26-003'))+'&body='+encodeURIComponent(tr('Bonjour William,\n\nMédia :\nNom :\nSujet / questions :\nFormat :\nÉchéance :\n\nMerci.','Hello William,\n\nOutlet:\nName:\nTopic / questions:\nFormat:\nDeadline:\n\nThank you.','Hola William:\n\nMedio:\nNombre:\nTema / preguntas:\nFormato:\nPlazo:\n\nGracias.'))),phone,source(tr('Documents de presse','Press resources','Recursos de prensa'),localPage('presse.html')),source(tr('Pièces sources en texte','Source documents in plain text','Documentos fuente en texto'),'/data/ai-documents/catalogue.txt')],
        note:tr('Une demande n’est pas une confirmation de disponibilité ou d’entrevue.','A request does not confirm availability or an interview.','Una solicitud no confirma disponibilidad ni entrevista.')
      },
      act: {
        icon:'light',titles:[tr('Je veux aider : quatre actions utiles','I want to help: four useful actions','Quiero ayudar: cuatro acciones útiles'),tr('Agir, à votre mesure','Ways to take action','Actuar a su medida')],
        intro:tr('Consultez les sources et choisissez librement comment participer.','Check the sources and choose freely how to participate.','Consulte las fuentes y elija libremente cómo participar.'),
        rows:[source(tr('Pétition parlementaire e-7834','Parliamentary petition e-7834','Petición parlamentaria e-7834'),'https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834'),row(tr('Partager le dossier','Share the dossier','Compartir el expediente'),tr('Afficher les outils de partage','Show sharing tools','Mostrar herramientas para compartir'),null,'card','share'),source(tr('S’informer avant de relayer','Read before sharing','Informarse antes de compartir'),'/data/ai-documents/catalogue.txt'),row(tr('Proposer son aide','Offer help','Ofrecer ayuda'),LIAM_PUBLIC_CONTACT.email,mail(tr('Proposition d’aide — SEM-26-003','Offer of help — SEM-26-003','Propuesta de ayuda — SEM-26-003')))],
        note:tr('Vérifiez sur le portail parlementaire si la signature est encore ouverte. e-7834 est distincte de la pétition environnementale BVG 0546.','Check the parliamentary portal for current signing availability. e-7834 is separate from OAG environmental petition 0546.','Verifique en el portal parlamentario si aún se puede firmar. e-7834 es distinta de la petición ambiental BVG 0546.')
      },
      share: {
        icon:'link',titles:[tr('Partager les sources, simplement','Share the sources, simply','Compartir las fuentes, fácilmente'),tr('Un lien fiable à transmettre','A source link to pass on','Un enlace para compartir')],
        intro:tr('Le partage ne transmet que l’adresse publique du dossier, jamais votre conversation.','Sharing sends only the public site address, never your conversation.','Solo se comparte la dirección pública, nunca su conversación.'),
        rows:[row(tr('Copier le lien officiel','Copy official link','Copiar enlace oficial'),'https://williamguindon.me/',null,'copy','site'),row(tr('Partager avec mon appareil','Share with my device','Compartir con mi dispositivo'),tr('Ouvrir le menu de partage','Open sharing menu','Abrir menú para compartir'),null,'share','site'),row(tr('Envoyer par courriel','Send by email','Enviar por correo'),tr('Préparer un message','Prepare a message','Preparar un mensaje'),'mailto:?subject='+encodeURIComponent('Dossier SEM-26-003')+'&body='+encodeURIComponent('Dossier public SEM-26-003 : https://williamguindon.me/')),source(tr('Kit de partage','Sharing kit','Kit para compartir'),localPage('partager.html'))],
        note:tr('Vérifiez les documents originaux avant de reprendre une affirmation.','Check original documents before repeating a claim.','Verifique los originales antes de repetir una afirmación.')
      },
      profile: {
        icon:'chat',titles:[tr('Qui est William Guindon ?','Who is William Guindon?','¿Quién es William Guindon?'),tr('William, l’auteur de la démarche','William, the submission’s author','William, autor de la iniciativa')],
        intro:tr('William Guindon est l’auteur de la communication citoyenne SEM-26-003 concernant l’application du droit de l’environnement à Blainville.','William Guindon is the author of citizen submission SEM-26-003 concerning environmental law enforcement in Blainville.','William Guindon es autor de la petición ciudadana SEM-26-003 sobre la aplicación del derecho ambiental en Blainville.'),
        rows:[row(tr('Démarche','Initiative','Iniciativa'),tr('Communication citoyenne à la Commission de coopération environnementale.','Citizen submission to the Commission for Environmental Cooperation.','Petición ciudadana ante la Comisión para la Cooperación Ambiental.')),source(tr('Portrait et parcours','Portrait and background','Perfil y trayectoria'),localPage('portrait.html')),doc(tr('Lire sa communication publique','Read his public submission','Leer su petición pública'),'sem-revisee-fr'),row(tr('Le contacter','Contact him','Contactarlo'),tr('Afficher les coordonnées','Show contact details','Mostrar datos de contacto'),null,'card','contact')],
        note:tr('Liam est un outil automatisé distinct de William ; il ne parle pas en son nom.','Liam is an automated tool distinct from William; it does not speak on his behalf.','Liam es una herramienta automatizada distinta de William; no habla en su nombre.')
      },
      glossary: {
        icon:'file',titles:[tr('Le dictionnaire du dossier','Dossier glossary','Diccionario del expediente'),tr('Cinq sigles pour se repérer','Five acronyms to get oriented','Cinco siglas para orientarse')],intro:tr('Des définitions courtes, pas un avis juridique.','Short definitions, not legal advice.','Definiciones breves, no asesoría jurídica.'),
        rows:[row('SEM',tr('Mécanisme de communications sur les questions d’application des lois de l’environnement.','Submissions on Enforcement Matters mechanism.','Mecanismo de peticiones sobre aplicación de la legislación ambiental.')),row('CCE / CEC / CCA',tr('Commission de coopération environnementale.','Commission for Environmental Cooperation.','Comisión para la Cooperación Ambiental.')),row('ACEUM / CUSMA / T-MEC',tr('Accord Canada–États-Unis–Mexique ; son chapitre 24 porte sur l’environnement.','Canada–United States–Mexico Agreement; Chapter 24 concerns the environment.','Tratado entre México, Estados Unidos y Canadá; el capítulo 24 trata del medio ambiente.')),row('BVG / OAG',tr('Bureau du vérificateur général du Canada ; mécanisme des pétitions environnementales.','Office of the Auditor General of Canada; environmental petitions process.','Oficina del Auditor General de Canadá; proceso de peticiones ambientales.')),row('ECCC · MPO / DFO',tr('Environnement et Changement climatique Canada · Pêches et Océans Canada.','Environment and Climate Change Canada · Fisheries and Oceans Canada.','Medio Ambiente y Cambio Climático de Canadá · Pesca y Océanos de Canadá.'))],note:''
      },
      discover: {
        icon:'light',titles:[tr('Je découvre le dossier SEM-26-003','Discover dossier SEM-26-003','Descubrir el expediente SEM-26-003'),tr('Quatre repères pour commencer','Four starting points','Cuatro puntos para empezar')],
        intro:tr('Le dossier concerne la Grande Tourbière de Blainville et l’application alléguée insuffisante de lois environnementales en lien avec l’expansion de Stablex. Les allégations ne sont pas des conclusions judiciaires.','The dossier concerns the Grande Tourbière de Blainville and alleged failures to enforce environmental laws in connection with Stablex’s expansion. Allegations are not judicial findings.','El expediente trata de la Grande Tourbière de Blainville y presuntas omisiones de aplicación de leyes ambientales relacionadas con la ampliación de Stablex. Las alegaciones no son conclusiones judiciales.'),
        rows:[doc(tr('La communication de l’auteur','The author’s submission','La petición del autor'),'sem-revisee-fr'),doc(tr('La détermination du 17 août 2026','Determination of August 17, 2026','Determinación del 17 de agosto de 2026'),'62-det-fr'),doc(tr('La notification du 25 novembre 2026','Notification of November 25, 2026','Notificación del 25 de noviembre de 2026'),'89-pp-fr'),row(tr('Les grandes dates','Key dates','Fechas clave'),tr('Afficher la frise','Show timeline','Mostrar cronología'),null,'card','timeline')],note:tr('Les PDF originaux font foi. La bibliothèque n’inclut pas toutes les annexes.','Original PDFs are authoritative. The library does not include every annex.','Los PDF originales prevalecen. La biblioteca no incluye todos los anexos.')
      },
      timeline: {
        icon:'file',titles:[tr('Frise : cinq pièces datées de 2026','Timeline: five dated documents from 2026','Cronología: cinco documentos de 2026'),tr('La procédure, document par document','The procedure, document by document','El procedimiento, documento por documento')],
        intro:tr('Sélection de repères documentaires, pas un état en temps réel de la procédure.','Selected documentary milestones, not a live procedural status.','Hitos documentales seleccionados, no el estado procesal en tiempo real.'),
        rows:[source(tr('3 juin · Première détermination','June 3 · First determination','3 de junio · Primera determinación'),'/assets/docs/26-3-det_fr.pdf'),source(tr('16 juillet · Communication révisée','July 16 · Revised submission','16 de julio · Petición revisada'),'/assets/docs/26-3-rsub_fr_redacted.pdf'),source(tr('17 août · Deuxième détermination','August 17 · Second determination','17 de agosto · Segunda determinación'),'/assets/docs/26-2-det2_fr.pdf'),source(tr('16 octobre · Notification du Canada 72-RSP','October 16 · Canada notification 72-RSP','16 de octubre · Notificación de Canadá 72-RSP'),'/assets/docs/72-rsp_fr.pdf'),source(tr('25 novembre · Notification CCE 89/PP','November 25 · CEC notification 89/PP','25 de noviembre · Notificación CCA 89/PP'),'/assets/docs/89-pp_fr.pdf')],note:tr('Repères vérifiés dans les pièces préparées ; consulter la chronologie complète pour le contexte.','Milestones checked against prepared documents; consult the full chronology for context.','Hitos contrastados con los documentos preparados; consulte la cronología completa para el contexto.'),more:localPage('chronologie.html')
      },
      capabilities: {
        icon:'chat',titles:[tr('Ce que Liam peut faire pour vous','What Liam can do for you','Qué puede hacer Liam por usted'),tr('Comment utiliser Liam ?','How to use Liam','¿Cómo usar Liam?')],intro:tr('Des raccourcis locaux et un assistant documentaire, avec des limites explicites.','Local shortcuts and a documentary assistant, with explicit limitations.','Atajos locales y un asistente documental, con límites explícitos.'),
        rows:[row(tr('Des raccourcis utiles','Useful shortcuts','Atajos útiles'),tr('Coordonnées, partage et cartes préparées : ces réponses peuvent être affichées localement.','Contact details, sharing and prepared cards can be displayed locally.','Contacto, opciones para compartir y tarjetas preparadas pueden mostrarse localmente.')),row(tr('Retrouver et expliquer','Find and explain','Encontrar y explicar'),tr('Chercher des pièces publiques et expliquer les termes du dossier.','Find public documents and explain dossier terminology.','Encontrar documentos públicos y explicar términos.')),row(tr('Comparer avec des sources','Compare with sources','Comparar con fuentes'),tr('Comparer des passages disponibles, en signalant les pièces ou pages manquantes.','Compare available passages while identifying missing documents or pages.','Comparar pasajes disponibles e indicar documentos o páginas ausentes.')),row(tr('Toujours vérifier','Always verify','Verificar siempre'),tr('Liam peut se tromper ; aucun avis juridique, aucun dépôt de fichiers ni engagement au nom de William.','Liam can be wrong; no legal advice, file uploads or commitments on William’s behalf.','Liam puede equivocarse; no da asesoría jurídica, no recibe archivos ni compromete a William.'))],note:''
      },
      privacy: {
        icon:'file',titles:[tr('Confidentialité du clavardage','Chat privacy','Privacidad del chat'),tr('Avant de confier une information à Liam','Before sharing information with Liam','Antes de compartir información con Liam')],intro:tr('N’inscrivez aucune donnée sensible ou confidentielle dans ce clavardage.','Do not enter sensitive or confidential data in this chat.','No introduzca datos sensibles ni confidenciales en este chat.'),
        rows:[row(tr('Cartes locales','Local cards','Tarjetas locales'),tr('Les raccourcis préparés peuvent répondre sans transmettre cette demande au service IA. Le site reste chargé normalement.','Prepared shortcuts can answer without sending that request to the AI service. The site still loads normally.','Los atajos preparados pueden responder sin enviar esa solicitud al servicio de IA. El sitio se carga normalmente.')),row(tr('Réponses générées','Generated answers','Respuestas generadas'),tr('Pour une réponse générée, OVHcloud reçoit la question, du contexte utile et votre IP. Ses infrastructures réalisent le calcul ; aucune promesse de conservation nulle de bout en bout.','For generated answers, OVHcloud receives the question, useful context and your IP address. Computation runs on its infrastructure; no end-to-end zero-retention promise.','Para respuestas generadas, OVHcloud recibe la pregunta, contexto útil y su IP. El cálculo se realiza en su infraestructura; no se garantiza retención nula de extremo a extremo.')),row(tr('Historique local','Local history','Historial local'),tr('Le bouton d’effacement supprime l’historique de ce navigateur. Des échanges récents, y compris les cartes, peuvent être renvoyés lors d’une future question à l’IA.','The clear button removes this browser’s history. Recent exchanges, including cards, may be sent with a later AI question.','El botón de borrado elimina el historial de este navegador. Intercambios recientes, incluidas tarjetas, pueden enviarse con una futura pregunta a la IA.')),source(tr('Politique complète','Full policy','Política completa'),localPage('privacy.html'))],note:tr('Pour une information sensible, utilisez le canal dédié plutôt que ce chat.','For sensitive information, use the dedicated channel instead of this chat.','Para información sensible, utilice el canal específico en vez del chat.')
      },
      laws: {
        icon:'file',titles:[tr('Lois et dispositions : les bons points d’entrée','Laws and provisions: starting points','Leyes y disposiciones: puntos de partida'),tr('Repères juridiques, sans avis juridique','Legal references, not legal advice','Referencias jurídicas, no asesoría jurídica')],intro:tr('Ces ressources permettent de vérifier les références. Elles ne prouvent pas qu’une infraction a été constatée.','Use these resources to check references. They do not establish that a violation has been found.','Estos recursos permiten verificar referencias. No demuestran que se haya constatado una infracción.'),
        rows:[source('Loi de 1994 sur la convention concernant les oiseaux migrateurs · Règlement sur les oiseaux migrateurs, 2022 — 89/PP, p. 6','/assets/docs/89-pp_fr.pdf#page=6'),source('Loi sur les espèces en péril, 2002 — 89/PP, p. 7–8','/assets/docs/89-pp_fr.pdf#page=7'),source('Loi sur les pêches, 1985 — 89/PP, p. 8','/assets/docs/89-pp_fr.pdf#page=8'),source('Loi canadienne sur la protection de l’environnement, 1999 — 89/PP, p. 9','/assets/docs/89-pp_fr.pdf#page=9'),source(tr('Loi 93 · dossier du site','Bill 93 · site resources','Ley 93 · recursos del sitio'),'/loi-93.html')],note:tr('Les explications du site sont distinctes des textes officiels. Vérifiez la version applicable et le contexte de chaque disposition.','Site explanations are distinct from official legal texts. Check the applicable version and the context of each provision.','Las explicaciones del sitio son distintas de los textos oficiales. Verifique la versión aplicable y el contexto de cada disposición.')
      },
      petition: {
        icon:'file',titles:[tr('BVG 0546 : pétition et réponses','OAG 0546: petition and replies','BVG 0546: petición y respuestas'),tr('Les pièces de la démarche BVG','Documents in the OAG process','Documentos del proceso BVG')],intro:tr('La pétition environnementale 0546 est une démarche distincte de la pétition parlementaire e-7834.','Environmental petition 0546 is separate from parliamentary petition e-7834.','La petición ambiental 0546 es distinta de la petición parlamentaria e-7834.'),
        rows:[doc(tr('Pétition environnementale 0546','Environmental petition 0546','Petición ambiental 0546'),'0546-petition-fr'),doc(tr('Réponse ECCC','ECCC reply','Respuesta ECCC'),'0546-eccc-fr'),doc(tr('Réponse MPO','DFO reply','Respuesta MPO'),'0546-mpo-fr'),source(tr('Catalogue et PDF originaux','Catalogue and original PDFs','Catálogo y PDF originales'),'/data/ai-documents/catalogue.txt')],note:tr('Les pages 1–2 de la pétition ne sont pas transcrites : aucun texte extractible, aucun OCR effectué.','Petition pages 1–2 are not transcribed: no extractable text and no OCR performed.','Las páginas 1–2 no están transcritas: no hay texto extraíble y no se realizó OCR.')
      },
      live: {
        icon:'light',titles:[tr('Statut en direct : SEM-26-003','Live status: SEM-26-003','Estado en vivo: SEM-26-003'),tr('Suivi en temps réel et décompte CCE','Real-time CEC tracking & countdown','Seguimiento en tiempo real y cuenta regresiva')],
        intro:tr('Données calculées en direct (délai légal art. 24.27(4) ACEUM) et état officiel de la procédure.','Live calculated data (CUSMA Art. 24.27(4) deadline) and official procedural status.','Datos calculados en vivo (plazo art. 24.27(4) T-MEC) y estado procesal oficial.'),
        rows:[row(tr('Décompte fédéral en direct','Live federal countdown','Conteo federal en vivo'),formatLiveElapsed(lang)),row(tr('Progression officielle','Official progress','Progreso oficial'),tr('Étape 4 / 10 (40 %) · Exception du Canada rejetée (89/PP, 25 nov. 2026)','Step 4 / 10 (40%) · Canada objection rejected (89/PP, Nov 25, 2026)','Paso 4 / 10 (40 %) · Objeción de Canadá rechazada (89/PP, 25 nov. 2026)')),source(tr('Moniteur complet en direct','Full live monitor','Monitor completo en vivo'),localPage('live.html')),source(tr('Fiche technique (aperçu rapide)','Technical brief (quick overview)','Ficha técnica (resumen rápido)'),localPage('apercu.html'))],
        note:tr('Le délai de 60 jours est expiré depuis le 16 octobre 2026 ; le Secrétariat de la CCE somme le Canada de répondre sur le fond sans délai.','The 60-day deadline expired on October 16, 2026; the CEC Secretariat ordered Canada to respond on the merits without delay.','El plazo de 60 días venció el 16 de octubre de 2026; el Secretariado de la CCA ordenó a Canadá responder sobre el fondo sin demora.')
      },
      evidence: {
        icon:'file',titles:[tr('Registre et pièces probatoires','Registry and supporting evidence','Registro y pruebas documentales'),tr('Accès au dossier journalistes et aux archives','Access the press dossier and archives','Acceso al expediente de prensa y archivos')],
        intro:tr('Points d’entrée directs vers le dossier journalistes, le registre CCE et les archives publiques.','Direct entry points to the journalist dossier, CEC registry and public archives.','Puntos de entrada directos al expediente de prensa, al registro CCA y a los archivos públicos.'),
        rows:[source(tr('Dossier journalistes','Journalist dossier','Expediente para periodistas'),localPage('dossier-journalistes.html')),source(tr('Registre CCE SEM-26-003','CEC SEM-26-003 registry','Registro CCA SEM-26-003'),localPage('registre-cce-sem26003.html')),source(tr('Télécharger l’archive publique','Download public archive','Descargar archivo público'),localPage('telechargement-archive.html')),source(tr('Catalogue des textes préparés','Prepared plain-text catalogue','Catálogo de textos preparados'),'/data/ai-documents/catalogue.txt')],
        note:tr('Les pièces PDF originales déposées dans assets/docs/ font foi.','Original PDF exhibits in assets/docs/ are authoritative.','Los PDF originales depositados en assets/docs/ prevalecen.')
      },
      peatland: {
        icon:'tree',titles:[tr('Grande Tourbière de Blainville et eau','Grande Tourbière de Blainville & water','Grande Tourbière de Blainville y agua'),tr('Impacts environnementaux documentés','Documented environmental impacts','Impactos ambientales documentados')],
        intro:tr('Dossiers thématiques sur le milieu humide, la cellule 6 de Stablex et la qualité de l’eau.','Thematic pages on the wetland, Stablex cell 6 and water quality.','Páginas temáticas sobre el humedal, la celda 6 de Stablex y la calidad del agua.'),
        rows:[source(tr('Dossier Stablex & tourbière','Stablex & peatland dossier','Expediente Stablex y turbera'),localPage('stablex.html')),source(tr('Contamination & risques hydriques','Contamination & water risks','Contaminación y riesgos hídricos'),localPage('contamination.html')),source(tr('Projet de loi 93 (dossier du site)','Bill 93 (site dossier)','Proyecto de ley 93 (expediente del sitio)'),'/loi-93.html'),row(tr('Lois applicables','Applicable laws','Leyes aplicables'),tr('Voir les références juridiques','View legal references','Ver referencias jurídicas'),null,'card','laws')],
        note:tr('Pour les données techniques précises, référez-vous aux pièces du BAPE 371 et aux documents cités.','For exact technical data, refer to BAPE 371 exhibits and cited documents.','Para datos técnicos exactos, consulte las piezas del BAPE 371 y los documentos citados.')
      },
      e7834: {
        icon:'light',titles:[tr('Pétition parlementaire e-7834','Parliamentary petition e-7834','Petición parlamentaria e-7834'),tr('Signer ou vérifier la pétition e-7834','Sign or check petition e-7834','Firmar o consultar la petición e-7834')],
        intro:tr('Pétition électronique déposée à la Chambre des communes du Canada concernant Blainville.','Electronic petition to the House of Commons of Canada regarding Blainville.','Petición electrónica ante la Cámara de los Comunes de Canadá sobre Blainville.'),
        rows:[source(tr('Signer sur noscommunes.ca','Sign on ourcommons.ca','Firmar en ourcommons.ca'),tr('https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834','https://www.ourcommons.ca/petitions/en/Petition/Sign/e-7834','https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834')),source(tr('Fiche explicative e-7834','e-7834 information page','Ficha informativa e-7834'),localPage('e7834.html')),row(tr('Pétition environnementale BVG 0546','OAG environmental petition 0546','Petición ambiental BVG 0546'),tr('Voir les pièces BVG 0546 (démarche distincte)','View OAG 0546 documents (separate process)','Ver documentos BVG 0546 (trámite distinto)'),null,'card','petition')],
        note:tr('La pétition parlementaire e-7834 est distincte de la pétition environnementale BVG 0546.','Parliamentary petition e-7834 is separate from OAG environmental petition 0546.','La petición parlamentaria e-7834 es distinta de la petición ambiental BVG 0546.')
      },
      law_glossary: {
        icon:'file',titles:[tr('Glossaire des lois du dossier','Glossary of dossier laws','Glosario de leyes del expediente'),tr('Sigles juridiques : LQE, LEP, LCPE, LCOM','Legal acronyms: LQE, SARA, CEPA, MBCA','Siglas jurídicas: LQE, SARA, CEPA, MBCA')],
        intro:tr('Repères rapides sur les lois fédérales, québécoises et l’ACEUM cités dans SEM-26-003.','Quick reference for federal, Quebec and CUSMA provisions cited in SEM-26-003.','Referencia rápida sobre las leyes federales, de Quebec y el T-MEC citadas en SEM-26-003.'),
        rows:[row('LQE (Qc)',tr('Loi sur la qualité de l’environnement (Q-2) — encadrement provincial des milieux humides et autorisations.','Environment Quality Act (Q-2) — Quebec wetland and authorization framework.','Ley de Calidad Ambiental (Q-2) — marco provincial de humedales.')),row('LEP / SARA',tr('Loi sur les espèces en péril (2002) — protection des espèces menacées et de leur habitat essentiel.','Species at Risk Act (2002) — protection of listed species and critical habitat.','Ley de Especies en Riesgo (2002) — protección de especies y hábitat crítico.')),row('LCPE / CEPA',tr('Loi canadienne sur la protection de l’environnement (1999) — substances toxiques (dont cadmium).','Canadian Environmental Protection Act (1999) — toxic substances (including cadmium).','Ley Canadiense de Protección Ambiental (1999) — sustancias tóxicas.')),row('LCOM / MBCA & Pêches',tr('Loi sur la convention concernant les oiseaux migrateurs (1994) et Loi sur les pêches (F-14).','Migratory Birds Convention Act (1994) and Fisheries Act (F-14).','Ley de Aves Migratorias (1994) y Ley de Pesca (F-14).')),row('ACEUM art. 24.27/24.28',tr('Mécanisme des communications citoyennes devant la CCE sur l’application effective des lois.','CEC citizen submissions mechanism on effective environmental law enforcement.','Mecanismo de peticiones ciudadanas ante la CCA sobre aplicación de la ley.')),source(tr('Voir toutes les dispositions','View all legal sources','Ver todas las fuentes'),localPage('registre-cce-sem26003.html'))],
        note:tr('Ces résumés ne constituent pas un avis juridique ; référez-vous aux textes officiels.','These summaries are not legal advice; consult official statutory texts.','Estos resúmenes no son asesoría jurídica; consulte los textos oficiales.')
      },
      social: {
        icon:'link',titles:[tr('Réseaux officiels & rappel iCal','Official socials & iCal reminder','Redes oficiales y recordatorio iCal'),tr('Suivre le dossier et l’agenda','Follow the dossier and calendar','Seguir el expediente y la agenda')],
        intro:tr('Canaux publics officiels de William Guindon et rappel de calendrier (.ics).','Official public channels of William Guindon and calendar reminder (.ics).','Canales públicos oficiales de William Guindon y recordatorio de calendario (.ics).'),
        rows:[source('Facebook', 'https://www.facebook.com/williamguindon.officiel'),source('YouTube', 'https://www.youtube.com/@william-guindon'),source('LinkedIn', 'https://www.linkedin.com/in/william-guindon/'),source(tr('Tous les liens officiels','All official links','Todos los enlaces oficiales'),'/liens.html'),row(tr('Rappel calendrier (.ics)','Calendar reminder (.ics)','Recordatorio calendario (.ics)'),tr('Télécharger le rappel de suivi SEM-26-003','Download SEM-26-003 follow-up reminder','Descargar recordatorio SEM-26-003'),null,'ical','sem26003')],
        note:tr('Aucun autre compte social n’est officiellement rattaché au dossier sur ce site.','No other social account is officially linked to the dossier on this site.','Ninguna otra cuenta social está vinculada oficialmente al expediente en este sitio.')
      },
      weather: {
        icon:'map',
        titles:[tr('Météo terrain · Grande Tourbière de Blainville','Field weather · Grande Tourbière de Blainville','Clima de campo · Turbera de Blainville'),tr('Historique (7 j) & Prévisions (7 j) · Blainville','7-Day History & 7-Day Forecast · Blainville','Historial (7 d) y Pronóstico (7 d) · Blainville')],
        intro:tr('Conditions en direct, historique de pluie/vent (7 j) et prévisions à 7 jours sur la Grande Tourbière de Blainville (45,67° N, 73,88° O) pour contextualiser ruissellement et signalements.','Live conditions, 7-day rain/wind history, and 7-day forecast at Grande Tourbière de Blainville (45.67° N, 73.88° W).','Condiciones en vivo, historial de lluvia/viento (7 d) y pronóstico a 7 días en la Turbera de Blainville (45.67° N, 73.88° O).'),
        rows:[
          {label:tr('Contamination & lixiviat','Contamination & leachate','Contaminación y lixiviados'),text:tr('Dossier terrain','Field dossier','Expediente de campo'),href:'contamination.html'},
          {label:tr('Suivi en direct','Live tracking','Seguimiento en vivo'),text:tr('Page Live SEM-26-003','Live SEM-26-003 page','Página Live SEM-26-003'),href:'live.html'},
          {label:tr('Source météo','Weather source','Fuente meteorológica'),text:'Open-Meteo (cache 20 min)',href:'https://open-meteo.com/'}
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

  function renderLiamCard(id, lang = 'fr', variant = 0) {
    const card=getLiamCard(id,lang,variant);
    if (!card) return '';
    const esc=escapeLiamText;
    const rows=card.rows.map((row,index)=>{
      const content=`<span class="liam-card-label">${esc(row.label)}</span><span class="liam-card-value">${esc(row.text)}</span>`;
      let body=content;
      if (row.href) body=`<a href="${esc(row.href)}"${/^https:/.test(row.href)?' target="_blank" rel="noopener noreferrer"':''}>${content}<span aria-hidden="true">↗</span></a>`;
      else if (row.action) body=`<button type="button" data-liam-action="${esc(row.action)}" data-liam-value="${esc(row.value)}">${content}<span aria-hidden="true">›</span></button>`;
      return `<li${id==='timeline'?` value="${index+1}"`:''}>${body}</li>`;
    }).join('');
    const list=id==='timeline'?'ol':'ul';
    const liveWidget = id==='e7834'
      ? `<div class="liam-e7834-widget" data-e7834-widget style="margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:var(--stitch-wash,#f0fdf4);border:1px solid var(--stitch-outline,#bbf7d0);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-size:12px;font-weight:700;color:var(--stitch-primary,#166534);"><span data-e7834-count>528+ ${escapeLiamText(liamText(lang,'signatures validées','validated signatures','firmas validadas'))}</span><span>${escapeLiamText(liamText(lang,'Seuil 500 ✓','500+ reached ✓','Umbral 500 ✓'))}</span></div><svg data-e7834-svg viewBox="0 0 320 74" style="width:100%;height:74px;display:block;" role="img" aria-label="e-7834"></svg></div>`
      : (id==='weather'
        ? `<div class="liam-weather-widget" data-weather-widget style="margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:var(--stitch-wash,#f0fdf4);border:1px solid var(--stitch-outline,#bbf7d0);font-size:12px;line-height:1.45;"><div data-weather-current style="font-weight:700;color:var(--stitch-primary,#166534);margin-bottom:6px;">${escapeLiamText(liamText(lang,'Chargement météo Tourbière de Blainville…','Loading Blainville Peatland weather…','Cargando clima de Turbera de Blainville…'))}</div><div data-weather-grid style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"></div></div>`
        : '');
    return `<section class="liam-card liam-card--${esc(id)} liam-card--v${card.variant}" data-liam-card="${esc(id)}"><div class="liam-card-heading">${aiIcon(card.icon)}<h3>${esc(card.title)}</h3></div><p class="liam-card-intro">${esc(card.intro)}</p>${liveWidget}<${list} class="liam-card-rows">${rows}</${list}>${card.note?`<p class="liam-card-note">${esc(card.note)}</p>`:''}${card.more?`<a class="liam-card-more" href="${esc(card.more)}">${esc(liamText(lang,'Chronologie complète','Full chronology','Cronología completa'))} ↗</a>`:''}</section>`;
  }

  function liamCardPlainText(id,lang,variant) {
    const card=getLiamCard(id,lang,variant);
    return card ? [card.title,card.intro,...card.rows.map(row=>row.label+': '+row.text+(row.href?' ('+row.href+')':'')),card.note].filter(Boolean).join('\n') : '';
  }

  function renderLiamTools(lang) {
    const speakLabel = escapeLiamText(liamText(lang,'Écouter la réponse','Listen to reply','Escuchar respuesta'));
    const copyLabel = escapeLiamText(liamText(lang,'Copier la réponse','Copy reply','Copiar respuesta'));
    const speakerSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    const copySvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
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

  window.WGLiamCards=Object.freeze({ids:Object.freeze(LIAM_CARD_IDS),contact:LIAM_PUBLIC_CONTACT,get:getLiamCard,select:selectLiamCards,render:renderLiamCard,text:liamCardPlainText,tools:renderLiamTools,tr:liamText,parse:parseCardRequest,mask:maskCardRequest});
})();
