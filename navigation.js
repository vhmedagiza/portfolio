(() => {
  const header = document.querySelector('.site-head');
  if (!header) return;
  const menu = header.querySelector('.nav-toggle');
  const nav = header.querySelector('nav');
  const compact = matchMedia('(max-width: 960px)');
  const links = [...nav.querySelectorAll('a'), header.querySelector('.nav-contact')];

  const line = header.querySelector('.chapter-line');
  const shell = header.querySelector('.nav-shell');
  let selected;
  function positionLine() {
    if (!selected) return;
    if (compact.matches || !nav.contains(selected)) {
      line.classList.remove('located');
      return;
    }
    const link = selected.getBoundingClientRect();
    const base = shell.getBoundingClientRect();
    const x = link.left - base.left + link.width / 2 - 6;
    const y = link.bottom - base.top - 3;
    line.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    line.classList.add('located');
  }

  function setOpen(open) {
    if ((menu.getAttribute('aria-expanded') === 'true') === open) return;
    menu.setAttribute('aria-expanded', String(open));
    menu.firstElementChild.textContent = open ? 'Close' : 'Menu';
    positionLine();
  }
  menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setOpen(false);
  }, {passive: true});
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
  compact.addEventListener('change', () => {setOpen(false);positionLine();});
  header.classList.add('menu-ready');

  function highlight(hash) {
    selected = links.find(link => link.hash === hash);
    for (const link of links) {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    positionLine();
  }
  const measurements = new ResizeObserver(positionLine);
  [shell, nav, ...links].forEach(element => measurements.observe(element));
  if (document.body.matches('.home')) {
    const targets = links.map(link => document.querySelector(link.hash));
    let active = '', pending = false;
    function update() {
      pending = false;
      const threshold = Math.min(innerHeight * .32, 220);
      let index = 0;
      targets.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= threshold) index = i;
      });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = links.length - 1;
      const hash = links[index].hash;
      if (hash !== active) {
        highlight(hash);
        active = hash;
      }
    }
    function requestUpdate() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(update);
    }
    addEventListener('scroll', requestUpdate, {passive: true});
    addEventListener('resize', requestUpdate);
    addEventListener('pageshow', requestUpdate);
    update();
  } else {
    highlight(document.querySelector('.bench') ? '#lab' : '#work');
  }

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const titles = document.querySelectorAll('.home .section h2, .home footer h2');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('title-arrives');
        observer.unobserve(entry.target);
      }
    }, {threshold: .25});
    titles.forEach(title => observer.observe(title));
  }
})();

(() => {
  const button=document.getElementById('copy-address');
  if (!button || !navigator.clipboard?.writeText) return;
  const address=document.querySelector('#contact .email');
  const result=document.getElementById('copy-result');
  let timer;
  button.hidden=false;
  button.addEventListener('click',async()=>{
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      result.textContent='Email address copied';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(address);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      result.textContent='Email selected. Use Copy to save it.';
    }
    timer=setTimeout(()=>{result.textContent='';},3000);
  });
})();
