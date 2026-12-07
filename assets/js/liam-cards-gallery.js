/* Galerie non indexée, sans service IA ni copie du catalogue. */
(function () {
  'use strict';
  const cards=window.WGLiamCards;
  const gallery=document.getElementById('liam-gallery');
  const language=document.getElementById('gallery-language');
  const mode=document.getElementById('gallery-mode');
  const status=document.getElementById('gallery-status');
  if (!cards || !gallery) return;
  function render() {
    gallery.innerHTML=mode.value==='contact'
      ? Array.from({length:10},(_,variant)=>cards.render('contact',language.value,variant)).join('')
      : cards.ids.map(id=>cards.render(id,language.value,0)).join('');
    // Widgets embarqués (météo, e-7834) : mêmes relevés et replis que le clavardage.
    if (typeof cards.hydrate==='function') cards.hydrate(gallery,language.value);
  }
  function say(text) { if (status) (window.WGIcons ? window.WGIcons.setLabel(status, text) : status.textContent = text); }
  function copyValue(value,doneLabel) {
    const finish=()=>say(doneLabel);
    try {
      if (typeof navigator==='undefined'||!navigator.clipboard||typeof navigator.clipboard.writeText!=='function') {
        say(cards.tr(language.value,'Copie indisponible dans ce navigateur.','Copy unavailable in this browser.','Copia no disponible en este navegador.'));
        return;
      }
      Promise.resolve(navigator.clipboard.writeText(value)).then(finish).catch(()=>{
        say(cards.tr(language.value,'Copie indisponible dans ce navigateur.','Copy unavailable in this browser.','Copia no disponible en este navegador.'));
      });
    } catch (_) {
      say(cards.tr(language.value,'Copie indisponible dans ce navigateur.','Copy unavailable in this browser.','Copia no disponible en este navegador.'));
    }
  }
  gallery.addEventListener('click',event=>{
    const button=event.target.closest('button[data-liam-action]');
    if (!button) return;
    const action=button.getAttribute('data-liam-action');
    const value=button.getAttribute('data-liam-value');
    if (action==='card' && cards.ids.includes(value)) {
      gallery.innerHTML=cards.render(value,language.value,0);
      if (typeof cards.hydrate==='function') cards.hydrate(gallery,language.value);
      say(cards.tr(language.value,'Carte affichée ici.','Card shown here.','Carta mostrada aquí.'));
      return;
    }
    if (action==='copy') {
      const target=value==='session'?cards.contact.session:'https://williamguindon.me/';
      const label=value==='session'
        ? cards.tr(language.value,'Session copiée.','Session copied.','Sesión copiada.')
        : cards.tr(language.value,'Adresse du site copiée.','Site address copied.','Dirección del sitio copiada.');
      copyValue(target,label);
      return;
    }
    if (action==='share') {
      const url='https://williamguindon.me/';
      const title=cards.tr(language.value,'Dossier SEM-26-003','SEM-26-003 file','Expediente SEM-26-003');
      try {
        if (typeof navigator!=='undefined'&&navigator.share) {
          Promise.resolve(navigator.share({title,url})).catch(()=>copyValue(url,cards.tr(language.value,'Adresse du site copiée.','Site address copied.','Dirección del sitio copiada.')));
          return;
        }
      } catch (_) { /* Repli sur la copie. */ }
      copyValue(url,cards.tr(language.value,'Adresse du site copiée.','Site address copied.','Dirección del sitio copiada.'));
      return;
    }
    say(cards.tr(language.value,'Action disponible dans le clavardage Liam.','Action available in Liam chat.','Acción disponible en el chat de Liam.'));
  });
  language.addEventListener('change',render);
  mode.addEventListener('change',render);
  render();
})();
