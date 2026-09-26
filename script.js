/* Particle network: each particle eases to a section-specific target while retaining soft drift. */
(() => {
  const canvas = document.querySelector('#neural-canvas');
  const context = canvas.getContext('2d');
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const palette = ['#3B82F6', '#22C55E', '#FFFFFF'];
  let particles = [], stars = [], activeFormation = 'hero', width = 0, height = 0, dpr = 1;
  let shootingStar = null, nextShootingStar = 0;
  let mouse = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0 };
  const random = (min, max) => Math.random() * (max - min) + min;

  class Particle {
    constructor() { this.x = random(0, width); this.y = random(0, height); this.tx = this.x; this.ty = this.y; this.vx = random(-.16,.16); this.vy = random(-.16,.16); this.r = random(1.4,2.7); this.color = palette[Math.floor(Math.random()*palette.length)]; this.triangle = Math.random() < .13; }
    target(index, total, shape) {
      const a = (index / total) * Math.PI * 2 + index * .17;
      const cx = width * (shape === 'hero' ? .66 : .53), cy = height * .50;
      if (shape === 'hero') { const rad = Math.sqrt(Math.random()) * Math.min(width,height) * .29; this.tx = cx + Math.cos(a) * rad * 1.25; this.ty = cy + Math.sin(a) * rad * .76; }
      else if (shape === 'skills') { this.tx = width*.12 + (index%16)/15*width*.76 + random(-30,30); this.ty = height*.2 + Math.floor(index/16)/10*height*.6 + random(-20,20); }
      else if (shape === 'projects') { this.tx = width*.65 + Math.cos(a)*random(35,width*.25); this.ty = cy + Math.sin(a)*random(25,height*.35); }
      else if (shape === 'experience') { this.tx = width*.18 + (index/total)*width*.66; this.ty = cy + Math.sin(index*.34)*height*.12 + random(-18,18); }
      else if (shape === 'contact') { const rad = Math.sqrt(Math.random()) * Math.min(width,height)*.19; this.tx = width*.69 + Math.cos(a)*rad; this.ty = height*.57 + Math.sin(a)*rad; }
      else { this.tx = width*.16 + (index%14)/13*width*.7 + random(-42,42); this.ty = height*.16 + Math.floor(index/14)/12*height*.68 + random(-30,30); }
    }
    update() { const dx=this.tx-this.x, dy=this.ty-this.y; this.x += dx*.012 + this.vx; this.y += dy*.012 + this.vy; if (!isTouch) { const mdx=this.x-mouse.x, mdy=this.y-mouse.y, dist=Math.hypot(mdx,mdy); if(dist<150 && dist>0){ const force=(150-dist)/150*.38; this.x += mdx/dist*force; this.y += mdy/dist*force; } } }
    draw() { context.globalAlpha=.83; context.strokeStyle=this.color; context.fillStyle=this.color; if(this.triangle){ context.beginPath();context.moveTo(this.x,this.y-this.r*1.7);context.lineTo(this.x+this.r*1.45,this.y+this.r);context.lineTo(this.x-this.r*1.45,this.y+this.r);context.closePath();context.stroke(); } else { context.beginPath();context.arc(this.x,this.y,this.r,0,Math.PI*2);context.fill(); } }
  }
  function resize() { width=innerWidth; height=innerHeight; dpr=Math.min(devicePixelRatio,2); canvas.width=width*dpr; canvas.height=height*dpr; canvas.style.width=width+'px';canvas.style.height=height+'px';context.setTransform(dpr,0,0,dpr,0,0); const count=isTouch?60:150; particles=Array.from({length:count},()=>new Particle()); stars=Array.from({length:isTouch?130:240},()=>({x:random(0,width),y:random(0,height),r:random(.5,1.5),phase:random(0,Math.PI*2),speed:random(.0012,.0038),color:Math.random()>.25?'#FFFFFF':'#BDBDBD'})); nextShootingStar=performance.now()+random(8000,15000); setFormation(activeFormation); }
  function setFormation(shape) { activeFormation=shape; particles.forEach((particle,index)=>particle.target(index,particles.length,shape)); }
  function drawStars(time) { stars.forEach(star=>{context.globalAlpha=.16+(Math.sin(time*star.speed+star.phase)+1)*.22;context.fillStyle=star.color;context.beginPath();context.arc(star.x,star.y,star.r,0,Math.PI*2);context.fill();}); if(time>nextShootingStar&&!shootingStar){shootingStar={x:random(width*.15,width*.8),y:random(0,height*.35),life:0};nextShootingStar=time+random(8000,15000);} if(shootingStar){shootingStar.life+=.032;context.globalAlpha=(1-shootingStar.life)*.75;context.strokeStyle='#FFFFFF';context.lineWidth=1;context.beginPath();context.moveTo(shootingStar.x+shootingStar.life*width*.18,shootingStar.y+shootingStar.life*height*.12);context.lineTo(shootingStar.x+shootingStar.life*width*.18-58,shootingStar.y+shootingStar.life*height*.12-38);context.stroke();if(shootingStar.life>=1)shootingStar=null;} }
  function drawLines() { for(let i=0;i<particles.length;i++){ for(let j=i+1;j<particles.length;j++){ const a=particles[i],b=particles[j],dx=a.x-b.x,dy=a.y-b.y,dist2=dx*dx+dy*dy; if(dist2<11600){ const opacity=(1-dist2/11600)*.21;context.globalAlpha=opacity;context.strokeStyle=a.color;context.lineWidth=.6;context.beginPath();context.moveTo(a.x,a.y);context.lineTo(b.x,b.y);context.stroke(); } } } }
  function animate(time=0){ context.clearRect(0,0,width,height); mouse.px+=(mouse.tx-mouse.px)*.045;mouse.py+=(mouse.ty-mouse.py)*.045; canvas.style.transform=`translate(${mouse.px}px, ${mouse.py}px)`; const icons=document.querySelector('.space-icons');if(icons)icons.style.transform=`translate(${mouse.px*.62}px, ${mouse.py*.62}px)`;drawStars(time);particles.forEach(p=>p.update());drawLines();particles.forEach(p=>p.draw());requestAnimationFrame(animate); }
  addEventListener('resize',resize); if(!isTouch) addEventListener('pointermove',e=>{ mouse.x=e.clientX;mouse.y=e.clientY;mouse.tx=(e.clientX/width-.5)*-28;mouse.ty=(e.clientY/height-.5)*-28; });
  const observed = document.querySelectorAll('main section, footer');
  const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    setFormation(entry.target.dataset.formation || entry.target.id);
    document.querySelectorAll('.active-section').forEach(el => el.classList.remove('active-section'));
    entry.target.classList.add('active-section');
  }), { threshold: .35 });
  observed.forEach(section => sectionObserver.observe(section));
  resize();animate();

  // GSAP reveals degrade gracefully if the CDN is unavailable.
  if (window.gsap && window.ScrollTrigger) { gsap.registerPlugin(ScrollTrigger); gsap.utils.toArray('.reveal-group').forEach(group => { const children = [...group.children]; gsap.from(children, { opacity:0, y:50, scale:.98, duration:.8, ease:'power2.out', stagger:.12, scrollTrigger:{ trigger:group, start:'top 80%', once:true }}); ScrollTrigger.create({ trigger:group, start:'top 20%', end:'bottom 30%', onLeave:()=>gsap.to(group,{opacity:.55,duration:.35}), onEnterBack:()=>gsap.to(group,{opacity:1,duration:.35}) }); }); }
  const projects=[...document.querySelectorAll('.project')]; let projectIndex=0; const updateProject=direction=>{ projects[projectIndex].hidden=true;projects[projectIndex].classList.remove('active');projectIndex=(projectIndex+direction+projects.length)%projects.length;projects[projectIndex].hidden=false;projects[projectIndex].classList.add('active');document.querySelector('#project-count').textContent=`0${projectIndex+1} / 02`; if(window.gsap) gsap.from(projects[projectIndex],{opacity:0,x:direction*20,duration:.4,ease:'power2.out'}); };document.querySelector('#previous-project').addEventListener('click',()=>updateProject(-1));document.querySelector('#next-project').addEventListener('click',()=>updateProject(1));
})();
