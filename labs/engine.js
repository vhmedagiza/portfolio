// The example collection is authored for this lab. Each row is one indexed document.
const documents = [
  ["Cold start", "New users have no click history. Start recommendations with popular items and explicit preferences."],
  ["Implicit feedback", "Clicks and purchases reveal preferences indirectly. Missing interactions can mean a user never saw an item."],
  ["Ranking metrics", "Discounted cumulative gain rewards relevant items near the top of search results."],
  ["Lexical search", "BM25 ranks documents using exact query terms, word frequency and document length."],
  ["Vector search", "Latent semantic vectors use terms that occur together to retrieve related documents."],
  ["Retrieval evaluation", "A labelled query set makes it possible to compare search relevance and ranking metrics offline."],
  ["Forecast baselines", "A weekly seasonal naive forecast repeats last week's demand for the same weekday."],
  ["Temporal validation", "Backtest forecasts on future dates using only observations available before each prediction."],
  ["Promotion effects", "Discounts can change demand. A promotion indicator lets a forecast model account for planned campaigns."],
  ["Drift monitoring", "Changes in demand or feature distributions can reveal that a trained model needs inspection."],
  ["Randomisation", "Assign variants randomly to compare treatment effects while balancing user characteristics in expectation."],
  ["Traffic mix", "Different device shares can change aggregate conversion rates even when both segments improve."],
  ["Uncertainty", "A confidence interval expresses sampling uncertainty around an estimated difference in conversion rates."],
  ["Calibration", "A calibrated probability matches observed event frequency. Compare predicted risk with realised outcomes."],
  ["Decision thresholds", "Changing a classification threshold trades false alarms against missed positive cases."],
  ["Data leakage", "Features created after the outcome can leak the future into model training and inflate validation scores."]
];
const stop = new Set("a an the is in it to can for on using of and or that have with by as".split(" "));
function tokens(text) {
  return text.toLowerCase().match(/[a-z0-9]+/g)?.filter(word => !stop.has(word)) || [];
}
const index = documents.map(([title, body]) => tokens(title + " " + body));
const averageLength = index.reduce((total, row) => total + row.length, 0) / index.length;
function search(query, boost) {
  const terms = [...new Set(tokens(query))];
  return documents.map(([title, body], id) => {
    const row = index[id];
    const titleTerms = tokens(title);
    let score = 0;
    for (const term of terms) {
      const frequency = row.filter(word => word === term).length;
      if (!frequency) continue;
      const df = index.filter(words => words.includes(term)).length;
      const idf = Math.log(1 + (index.length - df + 0.5) / (df + 0.5));
      const adjustment = 1.2 * (0.25 + 0.75 * row.length / averageLength);
      score += idf * frequency * 2.2 / (frequency + adjustment);
      if (titleTerms.includes(term)) score += boost * idf;
    }
    return {id, title, body, score};
  }).filter(row => row.score > 0).sort((a,b) => b.score - a.score || a.id - b.id);
}
const judgements = [
  ["forecast promotion demand", [8,6]], ["ranking search relevance", [5,2,3]],
  ["conversion rates device", [11,12]], ["future validation prediction", [7,15]],
  ["user click preferences", [0,1]], ["calibrated risk probability", [13]]
];
function evaluateRanking(boost) {
  const discount = position => 1 / Math.log2(position + 2);
  let total = 0;
  for (const [query, relevant] of judgements) {
    const hits = search(query, boost).slice(0,3);
    const gain = hits.reduce((sum, hit, i) => sum + (relevant.includes(hit.id) ? discount(i) : 0), 0);
    const ideal = relevant.slice(0,3).reduce((sum, _, i) => sum + discount(i), 0);
    total += gain / ideal;
  }
  return total / judgements.length;
}

// Demand is deterministic so every visitor can reproduce the same backtests.
function demandSeries() {
  let seed = 5477;
  const weekday = [-11,-8,-3,2,7,18,12];
  return Array.from({length:210}, (_, day) => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const promo = day % 19 < 3 ? 1 : 0;
    const demand = Math.round(83 + .18 * day + weekday[day % 7] + promo * 24 + (seed / 4294967296 - .5) * 18);
    return {day, promo, demand};
  });
}
function features(row) {
  return [1, row.day / 210, row.promo, ...Array.from({length:6}, (_, i) => Number(row.day % 7 === i+1))];
}
// Least squares via Gaussian elimination with partial pivoting on the normal equations.
function fit(rows) {
  const size = features(rows[0]).length;
  const matrix = Array.from({length:size}, () => Array(size+1).fill(0));
  for (const row of rows) {
    const x = features(row);
    for (let i=0; i<size; i++) {
      for (let j=0; j<size; j++) matrix[i][j] += x[i]*x[j];
      matrix[i][size] += x[i]*row.demand;
    }
  }
  for (let i=0; i<size; i++) {
    let pivot=i;
    for (let j=i+1; j<size; j++) if (Math.abs(matrix[j][i]) > Math.abs(matrix[pivot][i])) pivot=j;
    [matrix[i],matrix[pivot]] = [matrix[pivot],matrix[i]];
    const divisor=matrix[i][i];
    if (Math.abs(divisor)<1e-10) throw new Error("Singular feature matrix");
    for (let k=i; k<=size; k++) matrix[i][k] /= divisor;
    for (let j=0; j<size; j++) {
      if (i===j) continue;
      const factor=matrix[j][i];
      for (let k=i; k<=size; k++) matrix[j][k] -= factor*matrix[i][k];
    }
  }
  return matrix.map(row => row[size]);
}
function backtest(fold) {
  const rows=demandSeries();
  const start=168+14*fold;
  const weights=fit(rows.slice(0,start));
  const actual=rows.slice(start,start+14).map(row => row.demand);
  const model=rows.slice(start,start+14).map(row => features(row).reduce((s,x,i) => s+x*weights[i],0));
  const baseline=actual.map((_,i) => rows[start-7+i%7].demand);
  const mae=predictions => predictions.reduce((s,v,i) => s+Math.abs(v-actual[i]),0)/actual.length;
  return {start, actual, model, baseline, modelError:mae(model), baselineError:mae(baseline)};
}

// Constructed example: treatment has a higher conversion rate within each device.
const devices = [
  {name:"Desktop", a:[400,2000], b:[220,1000]},
  {name:"Mobile", a:[50,1000], b:[210,3500]}
];
function estimate(mobileShare) {
  const weights=[1-mobileShare,mobileShare];
  let a=0, b=0, variance=0;
  devices.forEach((row,i) => {
    const p=row.a[0]/row.a[1], q=row.b[0]/row.b[1], w=weights[i];
    a+=w*p; b+=w*q;
    variance+=w*w*(p*(1-p)/row.a[1]+q*(1-q)/row.b[1]);
  });
  const delta=b-a, margin=1.96*Math.sqrt(variance);
  return {a,b,delta,low:delta-margin,high:delta+margin};
}
