(() => {
  const list = document.querySelector('.credential-list');
  if (!list) return;
  const items = [...list.querySelectorAll('.credential')];
  if (!items.length) return;
  const choices = items.map(item => item.querySelector('.credential-choice'));
  const proofs = items.map(item => item.querySelector('.proof'));
  const modal = document.getElementById('proof-viewer');
  const image = modal.querySelector('img');
  const [previous,next] = modal.querySelectorAll('.proof-controls button');
  const mobile = matchMedia('(max-width: 800px)');
  let active=0;
  function select(i) {
    active = (i+items.length)%items.length;
    choices.forEach((choice,n) => {
      choice.setAttribute('aria-expanded',String(n===active));
      proofs[n].hidden = n!==active;
    });
    if (modal.open) updateViewer();
  }
  function updateViewer() {
    const original = proofs[active].querySelector('img');
    image.src = original.src;
    image.alt = original.alt;
    modal.querySelector('h3').textContent = choices[active].querySelector('strong').textContent;
    modal.querySelector('a').href = choices[active].href;
  }
  function navigate(e) {
    if(e.metaKey || e.altKey || e.ctrlKey) return;
    if(e.key==='ArrowLeft') select(active-1);
    if(e.key==='ArrowRight') select(active+1);
  }
  choices.forEach((choice,i) => {
    choice.setAttribute('role','button');
    choice.addEventListener('keydown',e=>{
      if(e.key===' '){e.preventDefault();choice.click();}
    });
    choice.addEventListener('click',e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(i);
      if(mobile.matches) choice.scrollIntoView({block:'start'});
    });
    const preview = proofs[i].querySelector('.proof-image');
    if(typeof modal.showModal==='function') preview.addEventListener('click',e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      updateViewer();
      modal.showModal();
    });
  });
  previous.addEventListener('click',()=>select(active-1));
  next.addEventListener('click',()=>select(active+1));
  modal.addEventListener('keydown',navigate);
  modal.addEventListener('close',()=>choices[active].focus({preventScroll:true}));
  modal.addEventListener('click',e=>{
    if(e.target!==modal) return;
    const rect=modal.getBoundingClientRect();
    if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) modal.close();
  });
  list.style.setProperty('--total',items.length);
  list.classList.add('ready');
  select(0);
})();
