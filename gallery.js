(() => {
  const disc = document.querySelector('.disc-control');
  const list = document.getElementById('tracklist');
  const viewer = document.querySelector('.viewer');
  if (disc && list) {
    disc.hidden = false;
    disc.addEventListener('click', () => {
      list.hidden = !list.hidden;
      disc.setAttribute('aria-expanded', String(!list.hidden));
      disc.firstElementChild.textContent = list.hidden ? 'Open project index' : 'Close project index';
    });
  }
  if (viewer && typeof viewer.showModal === 'function') {
    const records = [...document.querySelectorAll('.record')];
    const reading = viewer.querySelector('.reading');
    const close = viewer.querySelector('.dismiss');
    let active = 0;
    function show(index) {
      active = (index + records.length) % records.length;
      const fragment = records[active].querySelector('template').content.cloneNode(true);
      const title = fragment.querySelector('h2');
      title.id = 'current-title';
      title.tabIndex = -1;
      reading.replaceChildren(fragment);
      viewer.querySelector('.position').textContent = 'Case study ' + (active+1) + ' / ' + records.length;
      if (!viewer.open) viewer.showModal();
      title.focus({preventScroll:true});
      viewer.scrollTop = 0;
    }
    document.querySelectorAll('.open-case').forEach(link => {
      link.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
        const index = records.findIndex(item => item.id === 'case-' + link.dataset.case);
        if (index < 0) return;
        e.preventDefault();
        show(index);
      });
    });
    close.addEventListener('click', () => viewer.close());
    viewer.querySelector('.next').addEventListener('click', () => show(active + 1));
    viewer.querySelector('.previous').addEventListener('click', () => show(active - 1));
    viewer.addEventListener('keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowLeft') show(active - 1);
      if (e.key === 'ArrowRight') show(active + 1);
    });
    viewer.addEventListener('click', e => {
      if(e.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) viewer.close();
    });
  }

  // The glow stays outside the drawing pad and never intercepts input.
  const enabled = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)');
  const glow = document.createElement('div');
  glow.className = 'pointer-light';
  glow.setAttribute('aria-hidden','true');
  document.body.append(glow);
  let frame = 0, x = 0, y = 0;
  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    glow.style.opacity = '0';
  }
  function move(event) {
    if (!enabled.matches || event.pointerType !== 'mouse' || viewer?.open || event.target.closest('.pad-frame')) {
      hide();
      return;
    }
    x = event.clientX; y = event.clientY;
    if (!frame) frame = requestAnimationFrame(() => {
      glow.style.transform = 'translate3d(' + (x-180) + 'px,' + (y-180) + 'px,0)';
      glow.style.opacity = '1';
      frame = 0;
    });
  }
  document.addEventListener('pointermove',move,{passive:true});
  document.documentElement.addEventListener('pointerleave',hide);
  window.addEventListener('blur',hide);
  enabled.addEventListener('change',hide);
})();

// Use the same PDF for the preview, full-size view and download.
(() => {
  const modal = document.getElementById('cv-preview');
  if (!modal || typeof modal.showModal !== 'function') return;
  const sheet = document.getElementById('cv-sheet');
  const embedded = document.getElementById('cv-data');
  if (embedded) {
    const bytes = Uint8Array.from(atob(embedded.textContent.trim()), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
    document.querySelectorAll('.cv-trigger,.cv-links a').forEach(a => a.href = url);
  }
  for (const link of document.querySelectorAll('.cv-trigger')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      sheet.src = link.href + '#view=FitH';
      modal.showModal();
    });
  }
  modal.addEventListener('close', () => sheet.removeAttribute('src'));
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
  });
})();
