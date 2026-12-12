(() => {
  const threshold = document.getElementById('alarm-threshold');
  const value = document.getElementById('alarm-value');
  const caught = document.getElementById('faults-caught');
  const falseAlerts = document.getElementById('false-alerts');
  const missed = document.getElementById('faults-missed');
  const chart = document.getElementById('alarm-chart');
  const ctx = chart.getContext('2d');
  const readings = [
    [16, false], [26, false], [49, true], [38, false],
    [46, false], [66, true], [70, false], [52, false],
    [84, true], [62, false], [93, true], [58, true]
  ];

  function plot(cutoff) {
    if (!ctx) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width || !height) return;
    chart.width = Math.round(width * scale);
    chart.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    const y = score => 11 + (100 - score) / 100 * (height - 22);
    const x = index => 12 + index * (width - 24) / (readings.length - 1);

    ctx.strokeStyle = '#3c3138';
    for (const score of [0, 25, 50, 75, 100]) {
      ctx.beginPath();
      ctx.moveTo(8, y(score));
      ctx.lineTo(width - 8, y(score));
      ctx.stroke();
    }
    ctx.strokeStyle = '#f4d8a1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(8, y(cutoff));
    ctx.lineTo(width - 8, y(cutoff));
    ctx.stroke();
    ctx.setLineDash([]);

    readings.forEach(([score, fault], index) => {
      ctx.beginPath();
      ctx.arc(x(index), y(score), 4, 0, 2 * Math.PI);
      if (fault) {
        ctx.fillStyle = '#ff818a';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#e1d6dd';
        ctx.stroke();
      }
    });
  }

  function update() {
    const cutoff = Number(threshold.value);
    const triggered = readings.filter(([score]) => score >= cutoff);
    const hits = triggered.filter(([, fault]) => fault).length;
    const total = readings.filter(([, fault]) => fault).length;
    value.value = cutoff;
    caught.textContent = hits + ' / ' + total;
    falseAlerts.textContent = triggered.length - hits;
    missed.textContent = total - hits;
    plot(cutoff);
  }
  threshold.addEventListener('input', update);
  if ('ResizeObserver' in window) new ResizeObserver(() => plot(Number(threshold.value))).observe(chart);
  else window.addEventListener('resize', () => plot(Number(threshold.value)));
  update();
})();
