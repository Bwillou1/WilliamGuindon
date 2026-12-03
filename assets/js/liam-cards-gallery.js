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
  }
  gallery.addEventListener('click',event=>{
    const button=event.target.closest('button[data-liam-action]');
    if (!button) return;
    const id=button.getAttribute('data-liam-value');
    if (button.getAttribute('data-liam-action')==='card' && cards.ids.includes(id)) {
      gallery.innerHTML=cards.render(id,language.value,0);
    } else {
      status.textContent=cards.tr(language.value,'Action disponible dans le clavardage Liam.','Action available in Liam chat.','Acción disponible en el chat de Liam.');
    }
  });
  language.addEventListener('change',render);
  mode.addEventListener('change',render);
  render();
})();
