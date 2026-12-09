(() => {
  const header = document.querySelector('.site-head');
  if (!header) return;
  const menu = header.querySelector('.nav-toggle');
  const nav = header.querySelector('nav');
  const compact = matchMedia('(max-width: 800px)');
  const links = [...nav.querySelectorAll('a'), header.querySelector('.nav-contact')];

  const line = header.querySelector('.chapter-line');
  const shell = header.querySelector('.nav-shell');
  let selected;
  function positionLine() {
    if (!selected) return;
    const folded = compact.matches && menu.getAttribute('aria-expanded') === 'false';
    const target = folded && nav.contains(selected) ? menu : selected;
    const link = target.getBoundingClientRect();
    const base = shell.getBoundingClientRect();
    const inMenu = compact.matches && nav.contains(target);
    const length = Math.min(34, link.width * .48);
    const x = link.left - base.left + (inMenu ? 16 : (link.width - length) / 2);
    const y = link.bottom - base.top - (inMenu ? 6 : 4);
    line.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scaleX(' + length + ')';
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
  compact.addEventListener('change', () => setOpen(false));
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
