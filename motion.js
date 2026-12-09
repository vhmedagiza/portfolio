// The article stays in the document flow. Its two inner layers handle scroll and tilt independently.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const meter = document.querySelector('.scroll-meter');
  const sideBar = document.querySelector('.side-track i');
  const projectLinks = [...document.querySelectorAll('.work-index a')];
  const projects = [...document.querySelectorAll('.showcase')];
  const nodes = [...document.querySelectorAll('.showcase,.certificate,.labtile,.about figure,.intro,.reader')];
  const visible = new Set();
  const projectInfo = new Map(projects.map((article, index) => [article, {
    direction: index % 2 ? 1 : -1,
    layer: article.querySelector('.project-reveal')
  }]));
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  let frame = 0, activeId = '', sceneDirty = true, pointer = null;

  function queueScene() {
    sceneDirty = true;
    queue();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint() {
    frame = 0;
    const updateScenes = sceneDirty;
    sceneDirty = false;
    const height = innerHeight, width = innerWidth, scrollY = window.scrollY;
    // Collect geometry before changing styles to avoid interleaving writes and layout reads.
    const boxes = updateScenes ? [...visible].map(node => [node, node.getBoundingClientRect()]) : [];
    const range = updateScenes ? root.scrollHeight - height : 0;
    const current = pointer;
    const hit = current && !reduced.matches ? current.area.getBoundingClientRect() : null;
    if (updateScenes) {
      const fraction = clamp(scrollY / Math.max(range,1), 0, 1);
      meter.style.transform = 'scaleX(' + fraction + ')';
      sideBar.style.transform = 'scaleY(' + (.18 + fraction * .82) + ')';
      let nearest = '', distance = Infinity;
      for (const [node, box] of boxes) {
        const center = (box.top + box.bottom) / 2;
        const info = projectInfo.get(node);
        if (info) {
          const d = Math.abs(center - height * .5);
          if (d < distance) { nearest = node.id; distance = d; }
          if (!reduced.matches) {
            const path = Math.max(1, Math.min(height * .57, box.height * .82));
            const progress = clamp((height - box.top) / path, 0, 1);
            const eased = progress * progress * (3 - 2 * progress);
            const offset = (1 - eased) * info.direction * Math.min(480, width * .64);
            info.layer.style.transform = 'translate3d(' + offset.toFixed(2) + 'px,0,0)';
            info.layer.style.opacity = (.15 + .85 * eased).toFixed(3);
          }
        } else if (!reduced.matches) {
          const phase = clamp((center - height / 2) / ((height + box.height) / 2), -1, 1);
          const entering = clamp((box.top - height * .78) / (height * .23), 0, 1);
          const exiting = clamp((height * .13 - box.bottom) / (height * .18), 0, 1);
          node.style.setProperty('--travel', (phase * 32).toFixed(2) + 'px');
          node.style.setProperty('--shift', ((entering - exiting) * 42).toFixed(2) + 'px');
        }
      }
      if (nearest !== activeId) {
        activeId = nearest;
        projectLinks.forEach(link => {
          if (link.hash === '#' + activeId) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }
    }
    if (hit && current) {
      const x = clamp((current.x - hit.left) / Math.max(1, hit.width), 0, 1);
      const y = clamp((current.y - hit.top) / Math.max(1, hit.height), 0, 1);
      if (current.card) {
        current.card.style.transform = 'perspective(1150px) rotateX(' + ((.5-y)*10).toFixed(2) +
          'deg) rotateY(' + ((x-.5)*15).toFixed(2) + 'deg)';
      } else {
        const style = current.area.style;
        style.setProperty('--mx', ((x-.5)*18).toFixed(2)+'px');
        style.setProperty('--my', ((y-.5)*14).toFixed(2)+'px');
        style.setProperty('--spot-x', (x*100).toFixed(1)+'%');
        style.setProperty('--spot-y', (y*100).toFixed(1)+'%');
      }
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) visible.add(target); else visible.delete(target);
      if (projectInfo.has(target)) target.classList.toggle('in-range',isIntersecting);
    }
    queueScene();
  }, {rootMargin:'180px 0px'});
  nodes.forEach(node => observer.observe(node));
  window.addEventListener('scroll', queueScene, {passive:true});
  window.addEventListener('resize', queueScene);
  function release() {
    if (!pointer) return;
    if (pointer.card) pointer.card.style.removeProperty('transform');
    else {
      pointer.area.style.setProperty('--mx','0px');
      pointer.area.style.setProperty('--my','0px');
    }
    pointer = null;
  }
  reduced.addEventListener('change', () => { release(); queueScene(); });
  for (const area of document.querySelectorAll('.project-reveal,.labtile,.cert-preview,.about figure,.reader')) {
    const card = area.querySelector('.project-card');
    let touch = null, suppressUntil = 0;
    function track(event) {
      if (reduced.matches || !event.isPrimary || (event.pointerType !== 'mouse' && !card)) return;
      if (pointer && pointer.area !== area) release();
      pointer = {area, card, x:event.clientX, y:event.clientY};
      queue();
    }
    function end(event) {
      if (!event.isPrimary) return;
      if (touch && touch.moved) suppressUntil = performance.now() + 450;
      touch = null;
      if (pointer?.area === area) release();
    }
    area.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      suppressUntil = 0;
      if (card && event.pointerType !== 'mouse') touch = {x:event.clientX, y:event.clientY, moved:false};
      track(event);
    }, {passive:true});
    area.addEventListener('pointermove', event => {
      if (touch && Math.abs(event.clientX-touch.x) > 10) touch.moved = true;
      track(event);
    }, {passive:true});
    area.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') end(event); }, {passive:true});
    area.addEventListener('pointercancel', end, {passive:true});
    area.addEventListener('pointerleave', end, {passive:true});
    if (card) area.addEventListener('click', event => {
      if (event.detail && performance.now() < suppressUntil) event.preventDefault();
    }, true);
  }
  window.addEventListener('blur',release);
  queueScene();
})();
