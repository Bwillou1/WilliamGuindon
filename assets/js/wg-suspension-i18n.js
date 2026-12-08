/* Textes trilingues du calque de suspension technique.
   Chargés par assets/js/wg-suspension.js — aucun script inline (CSP-safe).
   Modifiez uniquement ce fichier pour ajuster le message affiché. */
(function () {
  'use strict';
  window.WG_SUSPENSION_TEXT = {
    fr: {
      lang: 'fr',
      label: 'Pause technique · Hébergement OVH',
      title: 'Site temporairement suspendu',
      lead: 'Le site est momentanément hors ligne : l’hébergement OVH impose une limite de ressources que je ne veux ni dépasser ni payer. Je préfère mettre le site en pause plutôt que de vous imposer des frais.',
      apology: 'Je suis vraiment navré — et particulièrement désolé que Liam, l’assistant du site, ne puisse pas fonctionner pour le moment. Rien n’est perdu : tout le travail reste à votre disposition, gratuitement.',
      keepTitle: 'Ce que je laisse à votre disposition, gratuitement',
      promptTitle: 'Le prompt officiel du dossier (à copier dans votre IA)',
      promptDesc: 'Copiez ce texte dans les instructions de votre assistant (Claude, ChatGPT, Gemini, Mistral, Ollama) : il cadre ses réponses sur les faits vérifiés du dossier et évite les inventions.',
      promptDownload: 'Télécharger le prompt (.txt)',
      promptCopy: 'Copier le prompt',
      promptCopied: '✓ Copié',
      mcpTitle: 'Le serveur MCP public',
      mcpDesc: 'Le serveur MCP en lecture seule donne accès au statut et au corpus du dossier. Il dépend de la même infrastructure : il peut donc être indisponible pendant la pause, mais sa configuration reste publiée et réutilisable.',
      mcpConfig: 'Configuration JSON',
      mcpCopy: 'Copier la configuration',
      assetsTitle: 'Le code et les documents',
      assetsDesc: 'Tout le contenu, le code et les pièces (PDF, JSON, transcriptions, archives) restent dans le dépôt public GitHub. Rien n’a été supprimé : seul l’affichage du site est masqué.',
      githubLink: 'Dépôt GitHub officiel',
      cecLink: 'Registre CCE · SEM-26-003',
      contactTitle: 'Une question, une pièce à transmettre ?',
      contactDesc: 'Le courriel reste ouvert malgré la pause technique.',
      footNote: 'Aucune donnée n’est collectée sur cette page. Message de suspension technique, réversible.',
      backLabel: 'Retour au site',
      backHint: 'Le site complet reste accessible ici pendant la pause.'
    },
    en: {
      lang: 'en',
      label: 'Technical pause · OVH hosting',
      title: 'Site temporarily suspended',
      lead: 'The site is momentarily offline: the OVH hosting plan enforces a resource limit I am neither able nor willing to pay for. I would rather pause the site than pass that cost on to you.',
      apology: 'I am truly sorry — and especially sorry that Liam, the site assistant, cannot work at the moment. Nothing is lost: all of the work remains available to you, for free.',
      keepTitle: 'What I am leaving available to you, for free',
      promptTitle: 'The official dossier prompt (paste it into your AI)',
      promptDesc: 'Paste this text into your assistant’s custom instructions (Claude, ChatGPT, Gemini, Mistral, Ollama): it keeps answers grounded in the verified facts of the case and avoids fabrication.',
      promptDownload: 'Download the prompt (.txt)',
      promptCopy: 'Copy the prompt',
      promptCopied: '✓ Copied',
      mcpTitle: 'The public MCP server',
      mcpDesc: 'The read-only MCP server exposes the case status and corpus. It relies on the same infrastructure, so it may be unavailable during the pause, but its configuration stays published and reusable.',
      mcpConfig: 'JSON configuration',
      mcpCopy: 'Copy the configuration',
      assetsTitle: 'The code and the documents',
      assetsDesc: 'All content, code and records (PDF, JSON, transcripts, archives) remain in the public GitHub repository. Nothing was deleted: only the site display is masked.',
      githubLink: 'Official GitHub repository',
      cecLink: 'CEC registry · SEM-26-003',
      contactTitle: 'A question, a document to send?',
      contactDesc: 'Email stays open despite the technical pause.',
      footNote: 'No data is collected on this page. Technical suspension notice, reversible.',
      backLabel: 'Back to the site',
      backHint: 'The full site remains reachable here during the pause.'
    },
    es: {
      lang: 'es',
      label: 'Pausa técnica · Alojamiento OVH',
      title: 'Sitio temporalmente suspendido',
      lead: 'El sitio está momentáneamente fuera de línea: el alojamiento OVH impone un límite de recursos que no quiero ni puedo pagar. Prefiero poner el sitio en pausa antes que trasladarle ese costo.',
      apology: 'Lo siento mucho — y sobre todo siento que Liam, el asistente del sitio, no pueda funcionar por ahora. Nada se ha perdido: todo el trabajo sigue a su disposición, gratis.',
      keepTitle: 'Lo que dejo a su disposición, gratis',
      promptTitle: 'El prompt oficial del expediente (para pegar en su IA)',
      promptDesc: 'Pegue este texto en las instrucciones de su asistente (Claude, ChatGPT, Gemini, Mistral, Ollama): mantiene las respuestas ancladas en los hechos verificados del expediente y evita invenciones.',
      promptDownload: 'Descargar el prompt (.txt)',
      promptCopy: 'Copiar el prompt',
      promptCopied: '✓ Copiado',
      mcpTitle: 'El servidor MCP público',
      mcpDesc: 'El servidor MCP de solo lectura da acceso al estado y al corpus del expediente. Depende de la misma infraestructura, por lo que puede estar no disponible durante la pausa, pero su configuración sigue publicada y reutilizable.',
      mcpConfig: 'Configuración JSON',
      mcpCopy: 'Copiar la configuración',
      assetsTitle: 'El código y los documentos',
      assetsDesc: 'Todo el contenido, el código y las piezas (PDF, JSON, transcripciones, archivos) permanecen en el repositorio público de GitHub. Nada se ha eliminado: solo se oculta la visualización del sitio.',
      githubLink: 'Repositorio GitHub oficial',
      cecLink: 'Registro CCE · SEM-26-003',
      contactTitle: '¿Una pregunta, un documento que enviar?',
      contactDesc: 'El correo sigue abierto a pesar de la pausa técnica.',
      footNote: 'No se recopilan datos en esta página. Aviso de suspensión técnica, reversible.',
      backLabel: 'Volver al sitio',
      backHint: 'El sitio completo sigue accesible aquí durante la pausa.'
    }
  };

  /* Le prompt officiel est chargé depuis le fichier .txt public
     (assets/data/prompt-systeme-sem-26-003.txt) pour éviter toute
     duplication de contenu dans le code. */
  window.WG_SUSPENSION_PATHS = {
    prompt: '/assets/data/prompt-systeme-sem-26-003.txt',
    github: 'https://github.com/Bwillou1/WilliamGuindon',
    cec: 'https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/',
    email: 'contact@williamguindon.me',
    mcp: 'https://williamguindon.me/mcp'
  };
})();
