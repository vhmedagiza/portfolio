// A selected experiment opens beneath the artwork, keeping the visitor on the page.
const demoCards = [...document.querySelectorAll('.demo-cover')];
for (const button of demoCards) {
  button.addEventListener('click', () => {
    const opening = button.getAttribute('aria-expanded') !== 'true';
    for (const card of demoCards) {
      const selected = opening && card === button;
      const panel = document.getElementById(card.getAttribute('aria-controls'));
      card.setAttribute('aria-expanded', String(selected));
      card.querySelector('.demo-action span').textContent = selected ? 'Close demo' : 'Run demo';
      panel.hidden = !selected;
    }
    if (opening) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.scrollIntoView({block:'nearest', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  });
}

// The two contour ribbons bend around the pointer and follow scroll depth.
(() => {
  const canvas = document.querySelector('.data-backdrop');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, frame = 0, phase = 0;
  let x = .82, y = .42, targetX = x, targetY = y, energy = 0;
  const clamp = (n, low, high) => Math.max(low, Math.min(high,n));
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1,1.35);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    schedule();
  }
  function draw() {
    frame = 0;
    const moving = !motion.matches;
    const targetPhase = moving ? Math.min(12,scrollY/Math.max(1,height)*1.3) : 0;
    if (moving) {
      x += (targetX-x)*.18; y += (targetY-y)*.18;
      phase += (targetPhase-phase)*.17;
      energy *= .935;
    } else { x=.82; y=.42; phase=0; energy=0; }
    ctx.clearRect(0,0,width,height);
    const count = width<550 ? 16 : 25;
    const steps = width<550 ? 38 : 64;
    for (let bank=0;bank<2;bank++) {
      for(let i=0;i<count;i++) {
        const v=i/(count-1), hot=i%7===1;
        ctx.beginPath();
        for(let j=0;j<=steps;j++) {
          const t=j/steps;
          const bend = Math.sin(t*5.4+phase*.55+v*.85+bank*.6);
          const crest = Math.cos(t*2.6-phase*.37+v*1.9);
          let px = bank ? 1.08-.19*v+.11*bend-.14*crest : -.14+.23*v+.13*bend+.11*crest;
          const py=t*1.24-.12, dx=px-x, dy=py-y;
          const lens=Math.exp(-9*(dx*dx+dy*dy));
          px += moving ? lens*.075*Math.sin(dy*9+dx*5)+.02*(x-.5)*bend : 0;
          const sy=(py+(moving ? lens*.037*Math.cos(dx*9)*energy : 0))*height;
          if(j===0) ctx.moveTo(px*width,sy); else ctx.lineTo(px*width,sy);
        }
        ctx.strokeStyle=hot ? 'rgba(244,67,81,.30)' : 'rgba(188,181,187,.105)';
        ctx.lineWidth=hot ? 1.1 : .8;
        ctx.stroke();
      }
    }
    if(moving && energy>.035) {
      const radius=Math.min(150,width*.23);
      const halo=ctx.createRadialGradient(x*width,y*height,0,x*width,y*height,radius);
      halo.addColorStop(0,'rgba(219,43,58,'+(energy*.12)+')');
      halo.addColorStop(1,'rgba(219,43,58,0)');
      ctx.fillStyle=halo; ctx.fillRect(x*width-radius,y*height-radius,radius*2,radius*2);
    }
    if(moving && (Math.abs(x-targetX)+Math.abs(y-targetY)>.001 || Math.abs(targetPhase-phase)>.003 || energy>.035)) schedule();
  }
  function point(event) {
    if(motion.matches || !event.isPrimary) return;
    targetX=clamp(event.clientX/Math.max(width,1),0,1);
    targetY=clamp(event.clientY/Math.max(height,1),0,1);
    energy=1; schedule();
  }
  addEventListener('pointermove',point,{passive:true});
  addEventListener('pointerdown',point,{passive:true});
  addEventListener('scroll',()=>{if(!motion.matches)schedule();},{passive:true});
  new ResizeObserver(resize).observe(canvas);
  motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
  resize();
})();
