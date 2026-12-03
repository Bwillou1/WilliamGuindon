/**
 * assets/js/anticapture.js — William Guindon (williamguindon.me)
 * Protection anti-capture d'écran, floutage à la perte de focus et blocage de copie désactivés
 * afin de permettre la lecture libre, la sélection, la copie et les captures d'écran.
 * Conserve l'objet global window.AntiCapture en mode passif (no-op) pour la rétrocompatibilité.
 */
(function () {
  'use strict';

  function noop() {}

  window.AntiCapture = {
    protect: noop,
    blurAll: noop,
    unblurAll: noop,
    scan: noop
  };
})();
