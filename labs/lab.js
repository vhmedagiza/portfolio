for (const panel of document.querySelectorAll('[data-lab]')) {
  const result = panel.querySelector('.result');
  const format = value => value.toFixed(2);
  function updateSearch() {
    const boost=Number(panel.querySelector('#boost').value);
    const hits=search(panel.querySelector('#query').value,boost).slice(0,3);
    const list=document.createElement('ol');
    for (const hit of hits) {
      const item=document.createElement('li');
      const title=document.createElement('strong');
      title.textContent=hit.title+' · '+format(hit.score);
      item.append(title,document.createTextNode(hit.body)); list.append(item);
    }
    result.replaceChildren();
    const metric=document.createElement('p');
    metric.className='metric';
    metric.textContent='Benchmark nDCG@3 · '+evaluateRanking(boost).toFixed(3);
    result.append(metric,hits.length?list:document.createTextNode('No matching notes. Try “forecast demand” or “ranking metrics”.'));
  }
  function updateForecast() {
    const data=backtest(Number(panel.querySelector('#fold').value));
    const series=[data.actual,data.model,data.baseline];
    const low=Math.min(...series.flat())-7, high=Math.max(...series.flat())+7;
    const paths=series.map(values => values.map((v,i) => (i?'L':'M')+(12+i*576/13).toFixed(1)+' '+(151-138*(v-low)/(high-low)).toFixed(1)).join(' '));
    result.innerHTML='<p class="metric">Mean absolute error · units per day</p><p class="stats"><b>Model '+format(data.modelError)+'</b><span>Baseline '+format(data.baselineError)+'</span></p>'+
      '<svg class="chart" viewBox="0 0 600 165" role="img" aria-label="Fourteen days of actual demand and forecasts"><path d="M12 52H589 M12 102H589 M12 151H589" fill="none" stroke="#c5cec4"/>'+
      paths.map((path,i) => '<path d="'+path+'" fill="none" stroke="'+['#18251c','#23835a','#93518a'][i]+'" stroke-width="3" stroke-dasharray="'+['none','7 3','2 5'][i]+'"/>').join('')+'</svg>'+
      '<p class="legend">Actual · solid &nbsp; Model · dashed &nbsp; Baseline · dotted</p><details><summary>Daily values</summary><div class="tablebox"><table><thead><tr><th>Day</th><th>Observed</th><th>Model</th><th>Baseline</th></tr></thead><tbody>'+
      data.actual.map((v,i) => '<tr><td>'+(data.start+i+1)+'</td><td>'+v+'</td><td>'+format(data.model[i])+'</td><td>'+data.baseline[i]+'</td></tr>').join('')+'</tbody></table></div></details>';
  }
  function updateExperiment() {
    const share=Number(panel.querySelector('#share').value);
    panel.querySelector('#share-label').textContent=share+'%';
    const s=estimate(share/100);
    const pp=value => (value>0?'+':'')+(value*100).toFixed(2);
    result.innerHTML='<p class="metric">Adjusted difference · B minus A</p><p class="bigstat">'+pp(s.delta)+' pp</p>'+
      '<p>Approximate 95% interval: '+pp(s.low)+' to '+pp(s.high)+' percentage points.</p>'+
      '<p>At this device mix, estimated conversion is '+format(s.a*100)+'% for A and '+format(s.b*100)+'% for B.</p>';
  }
  const refresh={retrieval:updateSearch,forecast:updateForecast,experiment:updateExperiment}[panel.dataset.lab];
  panel.addEventListener('input',refresh);
  refresh();
}
