/** Reaproveita a caixa da arte aprovada; os canvases não deslocam texto nem grade. */
export function mountWordgameStage(doc, artwork) {
  const coach=doc.querySelector('.dpi-wordgame-coach');
  if(!coach||coach.querySelector('.dpi-wordgame-duo')||!artwork)return false;
  const image=coach.querySelector('img');if(!image)return false;
  const wordSearch=Boolean(doc.querySelector('.dpi-ws-grid'));
  const crossword=Boolean(doc.querySelector('.dpi-crossword-board'));
  const view=doc.defaultView;
  const stage=doc.createElement('span');stage.className='dpi-wordgame-duo';
  stage.setAttribute('role','group');stage.setAttribute('aria-label','Tom e Fernanda, assistentes animados da missão');
  stage.style.cssText='position:absolute;display:grid;grid-template-columns:1fr 1fr;pointer-events:none;z-index:1';
  for (const persona of ['male', 'female']) {
    const slot = doc.createElement('button');
    slot.style.cssText = 'display:block;position:relative;min-width:0;width:100%;height:100%';
    slot.innerHTML = artwork.create('', persona);
    const name = persona === 'male' ? 'Tom' : 'Fernanda';
    slot.type = 'button';
    slot.style.cssText += ';pointer-events:auto;background:none;border:0;padding:0;cursor:pointer';
    slot.setAttribute('aria-label', 'Ouvir ' + name);
    slot.addEventListener('click', () => {
      if (persona === 'male') view.dpiApprovedTom?.();
      else view.dpiApprovedFernanda?.();
    });
    stage.appendChild(slot);
  }
  // A imagem original mantém todas as dimensões e regras responsivas da interface.
  // A arte estática permanece visível até os dois canvases renderizarem.
  let assetObserver;
  if(!view.matchMedia('(hover:hover) and (pointer:fine)').matches){
    image.style.visibility='hidden';image.style.animation='none';image.setAttribute('aria-hidden','true');
    coach.appendChild(stage);
  }else{
  const originalVisibility=image.style.visibility, originalAnimation=image.style.animation;
  const originalAria=image.getAttribute('aria-hidden');
  stage.style.visibility='hidden';stage.setAttribute('aria-hidden','true');
  const syncVisibility=()=>{
    const canvases=[...stage.querySelectorAll('canvas.dpi-acting-canvas')];
    const ready=canvases.length===2&&canvases.every(canvas=>canvas.dataset.assets==='ready'&&canvas.dataset.rendered==='true');
    stage.style.visibility=ready?'visible':'hidden';
    if(ready)stage.removeAttribute('aria-hidden');else stage.setAttribute('aria-hidden','true');
    image.style.visibility=ready?'hidden':originalVisibility;
    image.style.animation=ready?'none':originalAnimation;
    if(ready)image.setAttribute('aria-hidden','true');
    else if(originalAria===null)image.removeAttribute('aria-hidden');
    else image.setAttribute('aria-hidden',originalAria);
  };
  assetObserver=new MutationObserver(syncVisibility);
  assetObserver.observe(stage,{subtree:true,attributes:true,attributeFilter:['data-assets','data-rendered']});
  coach.appendChild(stage);syncVisibility();
  }
  const align = () => {
    if (!stage.isConnected) { observer.disconnect(); assetObserver?.disconnect(); return; }
    const enlarged = wordSearch && coach.clientWidth >= 200;
    const width = enlarged ? Math.min(coach.clientWidth - 12, image.offsetWidth * 1.28) : image.offsetWidth;
    const height = enlarged ? image.offsetHeight * 1.28 : image.offsetHeight;
    stage.style.left = image.offsetLeft + (image.offsetWidth - width) / 2 + 'px';
    stage.style.top = image.offsetTop + image.offsetHeight - height + 'px';
    stage.style.width = width + 'px';
    stage.style.height = height + 'px';
  };
  const observer=new ResizeObserver(align);observer.observe(image);observer.observe(coach);align();
  const label=coach.querySelector('.dpi-wordgame-speech b');if(label)label.textContent='Tom e Fernanda';
  if (crossword) {
    const page = coach.closest('.dpi-wordgame-page');
    page?.querySelector('.dpi-crossword-clues')?.addEventListener('click', event => {
      const clue = event.target.closest('.dpi-cw-clue');
      if (!clue) return;
      view.speak?.('Pista ' + clue.textContent.trim().replace(/\s+/g, ' '));
    });
  }
  if (wordSearch || crossword || doc.querySelector('.dpi-hg-game')) view.dpiReadQuestion?.();
  return true;
}
