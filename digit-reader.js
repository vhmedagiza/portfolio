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
  const scale=Math.min(7.6/h,7.2/w);
  const rows=Math.max(1,Math.round(h*scale)), cols=Math.max(1,Math.round(w*scale));
  const result=new Float32Array(64);
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const x0=x*w/cols,x1=(x+1)*w/cols,y0=y*h/rows,y1=(y+1)*h/rows;
    let sum=0;
    for(let j=Math.floor(y0);j<Math.ceil(y1);j++) for(let i=Math.floor(x0);i<Math.ceil(x1);i++) {
      const dx=Math.min(x1,i+1)-Math.max(x0,i),dy=Math.min(y1,j+1)-Math.max(y0,j);
      sum+=dx*dy*pixels[(top+j)*32+left+i];
    }
    result[(y+Math.floor((8-rows)/2))*8+x+Math.floor((8-cols)/2)]=sum/((x1-x0)*(y1-y0));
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
    values=layer===0?sums.map(x=>Math.max(0,x)):sums;
  }
  const peak=Math.max(...values),exps=values.map(x=>Math.exp(x-peak));
  const total=exps.reduce((a,b)=>a+b,0);
  return exps.map((n,digit)=>({digit,score:n/total})).sort((a,b)=>b.score-a.score);
}
(() => {
  const canvas=document.getElementById('ink-pad');
  const reader=document.getElementById('reader');
  const inputKind=document.getElementById('input-kind');
  const ctx=canvas.getContext('2d');
  const answer=document.getElementById('digit-answer');
  const ranks=document.getElementById('rankings');
  const size=32, pixels=new Float32Array(size*size);
  const examples=[7,3,8,2,5,0,9,4,6,1];
  let sample=0, demo=true, pointer=null, last=null, scheduled=false;
  function refresh() {
    scheduled=false;
    const step=canvas.width/size;
    ctx.fillStyle='#100e0f';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let i=0;i<pixels.length;i++){
      const value=pixels[i];
      const x=(i%size+.5)*step,y=(Math.floor(i/size)+.5)*step;
      ctx.fillStyle=value>.025?'rgb('+Math.round(58+197*value)+','+Math.round(15+48*value)+','+Math.round(20+53*value)+')':'#333032';
      ctx.beginPath();ctx.arc(x,y,step*(value>.025?.39:.115),0,2*Math.PI);ctx.fill();
    }
    const scores=scoreDigit(pixels,window.digitModel).slice(0,3);
    const prediction=scores.length?String(scores[0].digit):'–';
    if(answer.value!==prediction)answer.value=prediction;
    ranks.replaceChildren();
    if(!scores.length){ranks.textContent='Waiting for ink';return;}
    for(const {digit,score} of scores){
      const row=document.createElement('div');row.className='rank';
      const key=document.createElement('b');key.textContent=digit;
      const track=document.createElement('i');const fill=document.createElement('i');
      fill.style.width=(score*100)+'%';track.append(fill);
      const num=document.createElement('span');num.textContent=Math.round(score*100)+'%';
      row.append(key,track,num);ranks.append(row);
    }
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}
  function loadSample(){reader.classList.remove('has-ink');inputKind.textContent='Sample digit';demo=true;pixels.set(window.digitModel.examples[examples[sample]].map(x=>x/255));refresh();}
  function point(event){
    const rect=canvas.getBoundingClientRect();
    return [(event.clientX-rect.left)*size/rect.width,(event.clientY-rect.top)*size/rect.height];
  }
  function paint(from,to){
    const dx=to[0]-from[0],dy=to[1]-from[1];
    const length=dx*dx+dy*dy;
    for(let i=0;i<pixels.length;i++){
      const x=i%32+.5,y=Math.floor(i/32)+.5;
      const t=length?Math.min(1,Math.max(0,((x-from[0])*dx+(y-from[1])*dy)/length)):0;
      const distance=Math.hypot(x-from[0]-t*dx,y-from[1]-t*dy);
      pixels[i]=Math.max(pixels[i],Math.min(1,Math.max(0,2.15-distance)));
    }
    schedule();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(pointer!==null || event.button!==0)return;
    event.preventDefault();pointer=event.pointerId;canvas.setPointerCapture(pointer);
    if(demo){pixels.fill(0);demo=false;}
    reader.classList.add('has-ink');
    inputKind.textContent='Your drawing';
    last=point(event);paint(last,last);
  });
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer)return;
    const next=point(event);paint(last,next);last=next;
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;last=null;});
  function clearDrawing() {
    pixels.fill(0);demo=false;reader.classList.remove('has-ink');
    inputKind.textContent='Ready to draw';refresh();
  }
  document.getElementById('clear-pad').addEventListener('click',clearDrawing);
  document.getElementById('try-digit').addEventListener('click',()=>{
    if (demo) clearDrawing();
    canvas.focus({preventScroll:true});
  });
  document.getElementById('next-sample').addEventListener('click',()=>{sample=(sample+1)%examples.length;loadSample();});
  loadSample();
})();
