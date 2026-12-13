// The preview and full experiment share the regression, data and test window.
(() => {
  const get = id => document.getElementById(id);
  const figure = document.querySelector('.forecast-peek');
  const fold = get('fold');
  if (!figure || !fold || typeof backtest !== 'function') return;
  const picker = get('peek-day');
  let data, y;
  const x = i => 10 + 420 * i / 13;
  const line = values => values.map((n,i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(n).toFixed(2)).join(' ');
  function selectDay() {
    const i = Number(picker.value);
    const actual = data.actual[i], predicted = data.model[i];
    const day = 'Day ' + (data.start + i + 1);
    get('peek-guide').setAttribute('transform','translate(' + x(i) + ' 0)');
    get('peek-actual').setAttribute('cy',y(actual));
    get('peek-prediction').setAttribute('cy',y(predicted));
    get('peek-date').textContent = day;
    get('actual-units').textContent = actual;
    get('model-units').textContent = predicted.toFixed(1);
    picker.setAttribute('aria-valuetext',day + ', actual ' + actual + ', forecast ' + predicted.toFixed(1) + ' units');
  }
  function plot() {
    data = backtest(Number(fold.value));
    const points = [...data.actual,...data.model];
    const low = Math.min(...points), high = Math.max(...points);
    y = value => 89 - (value-low) * 78 / Math.max(1,high-low);
    const observed = line(data.actual);
    get('forecast-area').setAttribute('d',observed + 'L430 100H10Z');
    get('observed-line').setAttribute('d',observed);
    get('predicted-line').setAttribute('d',line(data.model));
    selectDay();
  }
  const mask = get('forecast-mask');
  const head = get('trace-head');
  const guide = get('peek-guide');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function finishTrace() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    mask.setAttribute('width',440);
    head.setAttribute('visibility','hidden');
    guide.setAttribute('visibility','visible');
  }
  function playTrace() {
    finishTrace();
    if (reduce.matches) return;
    let start;
    guide.setAttribute('visibility','hidden');
    head.setAttribute('visibility','visible');
    mask.setAttribute('width',0);
    head.setAttribute('transform','translate(10 '+y(data.actual[0])+')');
    function draw(time) {
      if (start === undefined) start = time;
      const t = Math.min(1,(time-start)/1350);
      if (t >= 1 || reduce.matches) return finishTrace();
      // Interpolate along the same segments as the observed SVG path.
      const day = 13 * (1-Math.pow(1-t,1.55));
      const i = Math.min(12,Math.floor(day));
      const value = data.actual[i] + (day-i)*(data.actual[i+1]-data.actual[i]);
      mask.setAttribute('width',x(day));
      head.setAttribute('transform','translate('+x(day)+' '+y(value)+')');
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  picker.addEventListener('pointerdown',finishTrace);
  picker.addEventListener('input',()=>{finishTrace();selectDay();});
  picker.addEventListener('pointermove',e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    if (frame) finishTrace();
    const box = picker.getBoundingClientRect();
    picker.value = Math.round((e.clientX-box.left) * 13 / box.width);
    selectDay();
  });
  fold.addEventListener('input',()=>{finishTrace();plot();});
  get('play-example').addEventListener('click',playTrace);
  get('peek-open').addEventListener('click',e=>{
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const panel = get('demo-forecast');
    if (panel.hidden) get('open-forecast').click();
    fold.focus({preventScroll:true});
    panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  plot();
  document.addEventListener('DOMContentLoaded',()=>{
    figure.hidden = false;
    playTrace();
  },{once:true});
})();
