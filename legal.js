(function(){
  'use strict';
  const data=window.RendoLegalContent;if(!data)return;
  const dialog=document.createElement('dialog');dialog.id='legal-dialog';dialog.className='gym-dialog legal-dialog';dialog.setAttribute('aria-labelledby','legal-title');
  dialog.innerHTML='<header class="dialog-header"><h2 id="legal-title"></h2><button type="button" class="btn-icon-close" aria-label="Cerrar información legal">×</button></header><div class="dialog-body legal-document" tabindex="0"></div>';
  document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();
  const body=dialog.querySelector('.dialog-body');let request=0;
  function text(tag,value,parent=body){const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;}
  function open(kind){
    if(!['privacy','licenses'].includes(kind))kind='privacy';
    request++;body.replaceChildren();document.getElementById('legal-title').textContent=kind==='licenses'?'Licencias y tecnología':data[kind].title;
    text('p',data.warning).className='legal-draft';
    text('p','Versión '+data.version+' · Público: mayores de 18 años · '+data.territory);
    if(kind==='licenses'){
      text('p','Asistente personal de Rendo Fit. Modelo local: Gemma 4 E2B, desarrollado por Google DeepMind / Gemma Team. Motor: LiteRT-LM. Usar estos componentes no implica un aval de Google.');
      for(const [label,file] of [['Créditos del modelo','gemma4-notice.txt'],['Apache License 2.0 y licencia del motor','litert-lm-LICENSE.txt'],['Avisos de dependencias','litert-lm-NOTICE.txt'],['Créditos de la detección de postura','pose-notice.txt'],['Licencia de MediaPipe y BlazePose','mediapipe-LICENSE.txt'],['Avisos de MediaPipe','mediapipe-NOTICE.txt']]){
        const button=text('button',label);button.type='button';button.className='ui-text-button';button.onclick=async()=>{
          const current=++request;const pre=body.querySelector('pre')||text('pre','');pre.textContent='Cargando licencia…';
          try{const response=await fetch('assets/licenses/'+file);if(!response.ok)throw Error();const value=await response.text();if(request===current)pre.textContent=value;}catch(_){if(request===current)pre.textContent='No se pudo abrir el aviso. Cierra esta ventana y vuelve a intentarlo.';}
        };
      }
    }else for(const [title,paragraph] of data[kind].sections){text('h3',title);text('p',paragraph);}
    if(!dialog.open)dialog.showModal();body.scrollTop=0;
  }
  function links(parent){
    const nav=document.createElement('nav');nav.className='legal-links';nav.setAttribute('aria-label','Información legal');
    for(const [kind,label] of [['privacy','Privacidad'],['licenses','Licencias']]){const b=document.createElement('button');b.type='button';b.className='ui-text-button';b.textContent=label;b.onclick=()=>open(kind);nav.append(b);}
    parent.append(nav);
  }
  const card=document.createElement('section');card.className='legal-card';text('h2','Información legal',card);text('p','Documentos en preparación para adultos de varios países, incluido Perú.',card);text('p',data.warning,card).className='legal-draft';links(card);
  document.getElementById('ui-optional-tools').before(card);
  const intro=document.querySelector('.profile-dialog-body .dialog-lead');const note=document.createElement('div');note.className='legal-registration';text('p','Rendo Fit se dirige a mayores de 18 años. Los documentos legales están en borrador; esta compilación es de prueba.',note);links(note);intro.after(note);
  links(document.querySelector('.app-footer'));
  window.RendoLegal={open};
})();
