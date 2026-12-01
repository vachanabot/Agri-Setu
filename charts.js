// Lightweight SVG & Canvas chart helpers (zero external dependencies)

export function renderBidSparklineSvg(values, expectedPrice) {
  const width = 380;
  const height = 84;
  const padX = 12;
  const padY = 12;
  const all = [...values, expectedPrice];
  const min = Math.min(...all) * 0.985;
  const max = Math.max(...all) * 1.015;
  const span = Math.max(1, max - min);

  const pts = values.map((v, i) => {
    const x = padX + (i / Math.max(1, values.length - 1)) * (width - padX * 2);
    const y = height - padY - ((v - min) / span) * (height - padY * 2);
    return { x, y, v };
  });

  const expectedY = height - padY - ((expectedPrice - min) / span) * (height - padY * 2);
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${height - padY} L ${pts[0].x.toFixed(1)} ${height - padY} Z`;
  const last = pts[pts.length - 1];

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Intraday Bid Price Trajectory">
      <defs>
        <linearGradient id="bidGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#16a34a" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#16a34a" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${expectedY.toFixed(1)}" x2="${width - padX}" y2="${expectedY.toFixed(1)}"
        stroke="#d97706" stroke-dasharray="4 4" stroke-width="1.2" />
      <text x="${padX + 2}" y="${Math.max(11, expectedY - 4).toFixed(1)}" fill="#b45309" font-size="9.5" font-weight="600">
        Reserve ₹${expectedPrice.toLocaleString('en-IN')}
      </text>
      <path d="${areaD}" fill="url(#bidGrad)" />
      <path d="${pathD}" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4.2" fill="#15803d" stroke="#ffffff" stroke-width="1.8" />
    </svg>
  `;
}

export function drawForecastChart(canvas, dataset) {
  if (!canvas || !dataset) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = { top: 26, right: 26, bottom: 38, left: 62 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const prices = dataset.prices;
  const minVal = Math.min(...prices, dataset.currentSpot) * 0.96;
  const maxVal = Math.max(...prices) * 1.03;
  const range = Math.max(1, maxVal - minVal);

  const getX = (idx) => pad.left + (idx / (prices.length - 1)) * plotW;
  const getY = (val) => pad.top + plotH - ((val - minVal) / range) * plotH;

  // Grid lines
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748b';
  for (let i = 0; i <= 4; i++) {
    const val = minVal + (range * i) / 4;
    const y = getY(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`₹${Math.round(val).toLocaleString('en-IN')}`, pad.left - 8, y + 4);
  }

  // Traditional Mandi baseline
  const spotY = getY(dataset.currentSpot);
  ctx.save();
  ctx.strokeStyle = '#d97706';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad.left, spotY);
  ctx.lineTo(w - pad.right, spotY);
  ctx.stroke();
  ctx.restore();
  const spotText = `Local Mandi Spot: ₹${dataset.currentSpot.toLocaleString('en-IN')}`;
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const labelW = ctx.measureText(spotText).width + 12;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  ctx.fillRect(pad.left + 6, spotY + 4, labelW, 18);
  ctx.fillStyle = '#b45309';
  ctx.textAlign = 'left';
  ctx.fillText(spotText, pad.left + 12, spotY + 17);

  // Split marker (Today)
  const splitX = getX(dataset.splitIndex);
  ctx.save();
  ctx.fillStyle = 'rgba(22, 163, 74, 0.06)';
  ctx.fillRect(splitX, pad.top, w - pad.right - splitX, plotH);
  ctx.strokeStyle = '#94a3b8';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(splitX, pad.top);
  ctx.lineTo(splitX, pad.top + plotH);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#0f3d2e';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AI 14-Day Forecast Zone', splitX + (w - pad.right - splitX) / 2, pad.top + 14);

  // Historical line
  ctx.strokeStyle = '#0f3d2e';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i <= dataset.splitIndex; i++) {
    const x = getX(i);
    const y = getY(prices[i]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Projected line (dashed emerald)
  ctx.save();
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  for (let i = dataset.splitIndex; i < prices.length; i++) {
    const x = getX(i);
    const y = getY(prices[i]);
    if (i === dataset.splitIndex) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Points & X labels
  prices.forEach((p, i) => {
    const x = getX(i);
    const y = getY(p);
    ctx.beginPath();
    ctx.arc(x, y, i === dataset.splitIndex ? 5.5 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle = i <= dataset.splitIndex ? '#0f3d2e' : '#16a34a';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dataset.historyDays[i], x, h - 14);
  });
}
