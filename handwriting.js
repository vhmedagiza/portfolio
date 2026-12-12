// Area-average the occupied part of a 32 × 32 drawing into the training feature space.
function digitFeatures(pixels) {
  let left=32, top=32, right=-1, bottom=-1;
  for (let i=0; i<pixels.length; i++) {
    if (pixels[i] <= .09) continue;
    const x=i%32, y=Math.floor(i/32);
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,y); bottom=Math.max(bottom,y);
  }
  if (right<left) return null;
  const w=right-left+1, h=bottom-top+1;
  const scale=Math.min(13/h,12/w);
  const rows=Math.max(1,Math.round(h*scale)), cols=Math.max(1,Math.round(w*scale));
  const result=new Float32Array(196);
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const x0=x*w/cols,x1=(x+1)*w/cols,y0=y*h/rows,y1=(y+1)*h/rows;
    let sum=0;
    for(let j=Math.floor(y0);j<Math.ceil(y1);j++) for(let i=Math.floor(x0);i<Math.ceil(x1);i++) {
      const dx=Math.min(x1,i+1)-Math.max(x0,i),dy=Math.min(y1,j+1)-Math.max(y0,j);
      sum+=dx*dy*pixels[(top+j)*32+left+i];
    }
    result[(y+Math.floor((14-rows)/2))*14+x+Math.floor((14-cols)/2)]=sum/((x1-x0)*(y1-y0));
  }
  return result;
}
function scoreDigit(pixels,model) {
  let values=digitFeatures(pixels);
  if(!values) return [];
  for(let layer=0;layer<model.weights.length;layer++) {
    const sums=model.bias[layer].slice();
    values.forEach((value,i)=>{
      model.weights[layer][i].forEach((weight,j)=>{sums[j]+=value*weight;});
    });
    values=layer<model.weights.length-1?sums.map(x=>Math.max(0,x)):sums;
  }
  const peak=Math.max(...values),exps=values.map(x=>Math.exp(x-peak));
  const total=exps.reduce((a,b)=>a+b,0);
  return exps.map((n,digit)=>({digit,score:n/total})).sort((a,b)=>b.score-a.score);
}
(() => {
  const canvas = document.getElementById('ink-pad');
  const ctx = canvas.getContext('2d');
  const reader = document.getElementById('reader');
  const answer = document.getElementById('digit-answer');
  const status = document.getElementById('digit-status');
  const read = document.getElementById('read-digit');
  const pixels = new Float32Array(32 * 32);
  let pointer = null;
  let last;
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * 32 / rect.width, (event.clientY - rect.top) * 32 / rect.height];
  }
  function stroke(next) {
    const dx = next[0] - last[0], dy = next[1] - last[1];
    const squared = dx * dx + dy * dy;
    for (let i = 0; i < pixels.length; i++) {
      const x = i % 32 + .5 - last[0], y = Math.floor(i / 32) + .5 - last[1];
      const t = squared ? Math.max(0, Math.min(1, (x * dx + y * dy) / squared)) : 0;
      pixels[i] = Math.max(pixels[i], Math.min(1, 1.95 - Math.hypot(x - dx * t, y - dy * t)));
    }
    ctx.fillStyle = ctx.strokeStyle = '#ff6874';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(last[0]*15,last[1]*15);
    ctx.lineTo(next[0]*15,next[1]*15);
    ctx.stroke();
    if (!squared) {
      ctx.beginPath();ctx.arc(next[0]*15,next[1]*15,22,0,Math.PI*2);ctx.fill();
    }
    last = next;
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    last = point(event);
    reader.classList.add('has-ink');
    answer.value = '–';
    status.textContent = 'Finish writing, then press Read digit.';
    read.disabled = true;
    stroke(last);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    const events = event.getCoalescedEvents?.();
    for (const sample of events?.length ? events : [event]) stroke(point(sample));
  });
  function finish(event) {
    if (event.pointerId !== pointer) return;
    if (event.type === 'pointerup') stroke(point(event));
    pointer = null;
    read.disabled = false;
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,finish);
  read.addEventListener('click', () => {
    const scores = scoreDigit(pixels,window.digitModel);
    let minY = 32, maxY = -1, minX = 32, maxX = -1;
    pixels.forEach((v,i) => {
      if (v <= .09) return;
      const x=i%32, y=Math.floor(i/32);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    });
    if (Math.max(maxY-minY,maxX-minX)<6 || !scores.length || scores[0].score < .80 || scores[0].score-scores[1].score < .40) {
      answer.value='?';
      status.textContent='Unclear. Clear the pad and draw one larger digit.';
      return;
    }
    answer.value=String(scores[0].digit);
    status.textContent='Model prediction';
  });
  document.getElementById('clear-pad').addEventListener('click', () => {
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    pointer=null;
    pixels.fill(0);
    ctx.clearRect(0,0,480,480);
    reader.classList.remove('has-ink');
    answer.value='–';
    status.textContent='Waiting for ink';
    read.disabled=true;
  });
})();
