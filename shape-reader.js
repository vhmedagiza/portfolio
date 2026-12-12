(() => {
  const canvas = document.getElementById('ink-pad');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reader = document.getElementById('reader');
  const answer = document.getElementById('shape-answer');
  const hint = document.getElementById('shape-hint');
  const status = document.getElementById('input-kind');
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const samples = [
    Array.from({length: 65}, (_, i) => {
      const angle = i * Math.PI / 32;
      return {x: .5 + .29 * Math.sin(angle), y: .5 - .29 * Math.cos(angle)};
    }),
    [{x:.5,y:.17},{x:.17,y:.76},{x:.83,y:.76},{x:.5,y:.17}],
    [{x:.16,y:.27},{x:.84,y:.27},{x:.84,y:.73},{x:.16,y:.73},{x:.16,y:.27}]
  ];

  function hull(points) {
    const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
    function side(list) {
      const edge = [];
      for (const point of list) {
        while (edge.length > 1 && cross(edge.at(-2), edge.at(-1), point) <= 0) edge.pop();
        edge.push(point);
      }
      return edge.slice(0, -1);
    }
    return [...side(sorted), ...side(sorted.reverse())];
  }

  function classify(points) {
    const retry = 'Try one closed circle, triangle or rectangle.';
    if (points.length < 3) return ['—', retry];
    const border = hull(points);
    if (border.length < 3) return ['—', retry];
    const width = Math.max(...border.map(p => p.x)) - Math.min(...border.map(p => p.x));
    const height = Math.max(...border.map(p => p.y)) - Math.min(...border.map(p => p.y));
    const span = Math.max(width, height);
    if (span < .14 || Math.min(width, height) < span * .22) return ['—', 'Make the shape a little larger.'];
    if (distance(points[0], points.at(-1)) > span * .23) return ['—', 'Join the end of your stroke to the start.'];

    const area = Math.abs(border.reduce((sum, p, i) => sum + cross({x:0,y:0}, p, border[(i + 1) % border.length]), 0)) / 2;
    const outline = Math.abs(points.reduce((sum, p, i) => sum + cross({x:0,y:0}, p, points[(i + 1) % points.length]), 0)) / 2;
    if (outline < area * .68) return ['—', retry];

    const corners = border.slice();
    while (corners.length > 3) {
      const bends = corners.map((p, i) => {
        const a = corners[(i + corners.length - 1) % corners.length];
        const b = corners[(i + 1) % corners.length];
        return Math.abs(cross(a, b, p)) / distance(a, b);
      });
      const least = Math.min(...bends);
      if (least > span * .065) break;
      corners.splice(bends.indexOf(least), 1);
    }
    if (corners.length === 3) return ['Triangle', 'Three corners'];
    if (corners.length === 4) {
      const maxAngleError = Math.max(...corners.map((b, i) => {
        const a = corners[(i + 3) % 4], c = corners[(i + 1) % 4];
        return Math.abs((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y)) / (distance(a,b)*distance(b,c));
      }));
      if (maxAngleError < .43) return ['Rectangle', 'Four near-right angles'];
    }
    const perimeter = border.reduce((sum, p, i) => sum + distance(p, border[(i + 1) % border.length]), 0);
    if (corners.length >= 5 && 4 * Math.PI * area / (perimeter * perimeter) > .80
      && Math.min(width, height) / span > .68) return ['Circle', 'Rounded outline'];
    return ['—', retry];
  }

  let points = [], active = null, sample = 0, frame = 0;
  function render() {
    frame = 0;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    if (!points.length) return;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * .021;
    ctx.strokeStyle = '#ff6570';
    ctx.beginPath();
    ctx.moveTo(points[0].x * size, points[0].y * size);
    for (const p of points) ctx.lineTo(p.x * size, p.y * size);
    ctx.stroke();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function result(label, detail) {
    answer.value = label;
    hint.textContent = detail;
  }
  function addPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const clamp = value => Math.max(0, Math.min(1, value));
    const p = {x:clamp((event.clientX - rect.left) / rect.width), y:clamp((event.clientY - rect.top) / rect.height)};
    if (!points.length || distance(p, points.at(-1)) >= .004) points.push(p);
  }
  function clear() {
    if (active !== null && canvas.hasPointerCapture(active)) canvas.releasePointerCapture(active);
    active = null;
    points = [];
    reader.classList.remove('has-ink');
    status.textContent = 'Ready to draw';
    result('—', 'One shape per stroke');
    schedule();
  }
  function showSample() {
    clear();
    points = samples[sample];
    sample = (sample + 1) % samples.length;
    reader.classList.add('has-ink');
    status.textContent = 'Sample shape';
    result(...classify(points));
  }
  canvas.addEventListener('pointerdown', event => {
    if (active !== null || event.button !== 0 || !event.isPrimary) return;
    clear();
    active = event.pointerId;
    canvas.setPointerCapture(active);
    reader.classList.add('has-ink');
    status.textContent = 'Your drawing';
    result('—', 'Lift to see the result');
    addPoint(event);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== active) return;
    const events = event.getCoalescedEvents?.();
    for (const point of events?.length ? events : [event]) addPoint(point);
    schedule();
  });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== active) return;
    addPoint(event);
    active = null;
    result(...classify(points));
    schedule();
  });
  for (const name of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => { if (event.pointerId === active) clear(); });
  }
  document.getElementById('clear-pad').addEventListener('click', clear);
  document.getElementById('next-sample').addEventListener('click', showSample);
  document.getElementById('try-shape').addEventListener('click', () => {
    clear();
    canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('keydown', event => { if (event.key === 'Escape') clear(); });
  showSample();
})();
