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

// Only the stars near the cursor form a moving constellation.
(() => {
  const canvas = document.querySelector('.data-backdrop');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = {x:0,y:0,active:false};
  let stars=[],width,height,frame=0,light=0,previous=0;
  const queue = () => {
    if (!frame && !document.hidden) frame=requestAnimationFrame(draw);
  };
  function resize() {
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio || 1,2);
    canvas.width=Math.round(width*scale);
    canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    // Stable positions across redraws and changes to motion preferences.
    let seed=71;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    stars=[];
    const step=Math.max(52,Math.sqrt(width*height/620));
    for(let y=0;y<height;y+=step) for(let x=0;x<width;x+=step) {
      const px=x+random()*step,py=y+random()*step;
      if(px>width || py>height) continue;
      stars.push({x:px,y:py,r:.5+random()**3*1.45,alpha:.2+random()*.44});
    }
    queue();
  }
  function draw(time) {
    frame=0;
    const dt=Math.min(70,time-previous || 16);
    previous=time;
    const on=mouse.active && !reduce.matches;
    light=reduce.matches?0:light+((on?1:0)-light)*(1-Math.exp(-dt/105));
    if(Math.abs(light-(on?1:0))<.008) light=on?1:0;
    ctx.clearRect(0,0,width,height);
    const near=[];
    for(const s of stars) {
      const d=light?Math.hypot(mouse.x-s.x,mouse.y-s.y):Infinity;
      const strength=light*Math.max(0,1-d/200);
      if(strength>0) near.push({...s,strength,d});
      ctx.globalAlpha=Math.min(.96,s.alpha+strength*.58);
      ctx.fillStyle=s.r>1.45?'#d9eeff':'#65acff';
      ctx.beginPath();ctx.arc(s.x,s.y,s.r+strength*1.55,0,Math.PI*2);ctx.fill();
      if(s.r>1.8 || strength>.6) {
        ctx.globalAlpha*=.17;
        ctx.beginPath();ctx.arc(s.x,s.y,s.r*2.6,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.strokeStyle='#83c4ff';
    ctx.lineWidth=.9;
    function line(a,b,alpha){
      ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    for(let i=0;i<near.length;i++) {
      const a=near[i];
      if(a.d<82) line(mouse,a,.54*a.strength);
      for(let j=i+1;j<near.length;j++) {
        const b=near[j],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(d<106) line(a,b,.87*Math.min(a.strength,b.strength)*(1-d/125));
      }
    }
    ctx.globalAlpha=1;
    if(light>0 && light<1) queue();
  }
  function leave(){mouse.active=false;queue()}
  addEventListener('pointermove',e=>{
    if(reduce.matches || e.pointerType!=='mouse' || e.target.closest?.('.reader,dialog')) return leave();
    mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;queue();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',leave);
  addEventListener('blur',leave);
  reduce.addEventListener('change',leave);
  document.addEventListener('visibilitychange',leave);
  new ResizeObserver(resize).observe(canvas);
  resize();
})();
