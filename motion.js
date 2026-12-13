// Only the page indicators, profile and credentials respond to scrolling.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const meter = document.querySelector('.scroll-meter');
  const side = document.querySelector('.side-track i');
  const nodes = [...document.querySelectorAll('.certificate,.about figure,.intro')];
  let pending = false;
  function paint() {
    pending = false;
    const height = innerHeight;
    const range = Math.max(1, document.documentElement.scrollHeight-height);
    const fraction = Math.max(0, Math.min(scrollY / range, 1));
    const boxes = nodes.map(node => node.getBoundingClientRect());
    if (meter) meter.style.transform = 'scaleX(' + fraction + ')';
    if (side) side.style.transform = 'scaleY(' + (.18 + fraction * .82) + ')';
    nodes.forEach((node, i) => {
      const box = boxes[i];
      const phase = (box.top + box.bottom - height) / (height + box.height);
      const shift = reduced.matches ? 0 : Math.max(-1, Math.min(1, phase));
      node.style.setProperty('--travel', shift * 32 + 'px');
      node.style.setProperty('--shift', shift * 16 + 'px');
    });
  }
  function queue() {
    if (!pending) { pending = true; requestAnimationFrame(paint); }
  }
  for (const area of document.querySelectorAll('.cert-preview,.about figure')) {
    function reset() {
      area.style.removeProperty('--mx');
      area.style.removeProperty('--my');
    }
    area.addEventListener('pointermove', event => {
      if (reduced.matches || event.pointerType !== 'mouse') return;
      const box = area.getBoundingClientRect();
      area.style.setProperty('--mx', ((event.clientX-box.left)/box.width-.5)*18+'px');
      area.style.setProperty('--my', ((event.clientY-box.top)/box.height-.5)*14+'px');
    });
    area.addEventListener('pointerleave', reset);
    reduced.addEventListener('change', reset);
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  reduced.addEventListener('change',queue);
  queue();
})();
