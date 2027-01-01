(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [...document.querySelectorAll('.scene')];
  document.documentElement.classList.add('motion-ready');
  const splash = document.querySelector('.intro-splash');
  let introDelay=0;
  if (splash) {
    try {
      if (sessionStorage.getItem('battle-intro-seen')) splash.remove();
      else {
        introDelay=2600;
        sessionStorage.setItem('battle-intro-seen','1');
        setTimeout(() => splash.remove(), 2800);
      }
    } catch { setTimeout(() => splash.remove(), 2800); }
  }
  function prepare(el) {
    if (el.dataset.typePrepared) return;
    el.dataset.typePrepared='1';
    el.classList.add('is-typed');
    const label=el.textContent;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    let index=0;
    nodes.forEach(node => {
      const frag=document.createDocumentFragment();
      for(const char of Array.from(node.textContent)) {
        const span=document.createElement('span');
        if(/\s/.test(char)) { span.className='type-space'; span.textContent=char; }
        else {
          span.className='type-char';span.textContent=char;
          span.setAttribute('aria-hidden','true');
          span.style.setProperty('--char-delay', Math.min(index++ * 27,900)+'ms');
        }
        frag.appendChild(span);
      }
      node.replaceWith(frag);
    });
    el.setAttribute('aria-label',label);
  }
  scenes.forEach(scene => {
    scene.querySelectorAll('h1,h2,.eyebrow,.hero-description,.scene-description').forEach(prepare);
  });
  function reveal(scene) {
    if(scene.classList.contains('scene-entered')) return;
    scene.classList.add('scene-entered');
    scene.querySelectorAll('.is-typed').forEach((el,i) => {
      const delay=scene===scenes[0] ? introDelay : 0;
      setTimeout(() => el.classList.add('type-visible'), reduce.matches ? 0 : delay+i*110);
    });
  }
  if(!('IntersectionObserver' in window)) {scenes.forEach(reveal);return;}
  const observer=new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(entry.isIntersecting) { reveal(entry.target);observer.unobserve(entry.target); }
    });
  },{rootMargin:'0px 0px -12% 0px',threshold:0});
  scenes.forEach(scene => observer.observe(scene));
  document.addEventListener('click', event => {
    const link=event.target.closest('[data-scene-link],[data-scene-button],a[href^="#"]');
    if(!link || reduce.matches || event.button!==0) return;
    const target=link.dataset.sceneLink ?? link.dataset.sceneButton ??
      scenes.findIndex(scene => '#'+scene.id===link.getAttribute('href'));
    if(Number(target)<0) return;
    document.querySelector('.navigation-depth')?.remove();
    const layer=document.createElement('div');
    layer.className='navigation-depth';
    layer.setAttribute('aria-hidden','true');
    const current=scenes.findIndex(scene => scene.classList.contains('is-current'));
    layer.style.setProperty('--turn', Number(target)>=current ? '5deg' : '-5deg');
    document.body.appendChild(layer);
    layer.addEventListener('animationend',()=>layer.remove(),{once:true});
    setTimeout(()=>layer.remove(),800);
  });
})();
