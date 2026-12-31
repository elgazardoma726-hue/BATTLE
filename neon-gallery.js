(() => {
  const images=[
    ['assets/neon/neon-city.jpg','Neon Metropolis'],
    ['assets/neon/cyberpunk-night.jpg','Cyberpunk Night'],
    ['assets/neon/orbital-world.jpeg','Orbital Frontier']
  ];
  const dialog=document.querySelector('.neon-lightbox');
  const image=document.querySelector('#neon-lightbox-image');
  const title=document.querySelector('#neon-lightbox-title');
  let index=0;
  function show(i){
    index=(i+images.length)%images.length;
    image.src=images[index][0];image.alt=images[index][1];
    title.textContent=images[index][1]+' / 4K';
  }
  document.querySelectorAll('[data-neon-image]').forEach(button=>{
    button.addEventListener('click',()=>{show(Number(button.dataset.neonImage));dialog.showModal();});
  });
  document.querySelector('.neon-close').addEventListener('click',()=>dialog.close());
  document.querySelector('#neon-prev').addEventListener('click',()=>show(index-1));
  document.querySelector('#neon-next').addEventListener('click',()=>show(index+1));
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')show(index-1);
    if(e.key==='ArrowRight')show(index+1);
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
})();
