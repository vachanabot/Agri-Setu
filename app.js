import { LANGUAGES, getLangMeta, t } from './i18n.js';
import { AGRIMART_ITEMS, CROP_EMOJIS, DEFAULT_STATE, FORECAST_DATASETS, STORAGE_KEY } from './data.js';
import { drawForecastChart, renderBidSparklineSvg } from './charts.js';
import { createAiAssistant } from './ai-assistant.js';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...parsed };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
let activeTab = 'exchange';
let simTimer = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4200);
}

function addNotification(text) {
  state.notifications.unshift({
    id: `N-${Date.now()}`,
    text,
    time: 'Just now',
    unread: true
  });
  state.notifications = state.notifications.slice(0, 15);
  saveState();
  renderNotifications();
}

function awardPoints(amount, label) {
  state.points += amount;
  state.ledger.unshift({
    id: `L-${Date.now()}`,
    label,
    delta: amount,
    date: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  });
  saveState();
  renderCredits();
  renderRewardsTab();
}

function formatInr(num) {
  return `₹${Number(num).toLocaleString('en-IN')}`;
}

function formatMins(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ---------- Language & i18n ----------
function initLanguageSelector() {
  const sel = document.getElementById('languageSelect');
  sel.innerHTML = '';
  LANGUAGES.forEach((lang) => {
    const opt = document.createElement('option');
    opt.value = lang.code;
    opt.textContent = lang.code === 'en' ? 'English (Default)' : `${lang.native} (${lang.name})`;
    sel.appendChild(opt);
  });
  sel.value = state.language;
  sel.addEventListener('change', (e) => {
    state.language = e.target.value;
    saveState();
    applyTranslations();
    aiAssistant.announceLanguageChange(state.language);
    showToast(`Interface & Voice switched to ${getLangMeta(state.language).native}`);
  });
}

function applyTranslations() {
  const code = state.language;
  const meta = getLangMeta(code);
  document.documentElement.lang = code;
  document.documentElement.dir = meta.rtl ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(code, key);
  });

  const roleSub = document.getElementById('roleInstructionText');
  roleSub.textContent = state.role === 'farmer'
    ? t(code, 'exchange_sub_farmer')
    : t(code, 'exchange_sub_buyer');
}

// ---------- Ticker ----------
function renderTicker() {
  const track = document.getElementById('tickerTrack');
  const items = state.lots.map((lot) => {
    const topBid = lot.bids[0]?.price || lot.expectedPrice;
    const pct = (((topBid - lot.expectedPrice) / lot.expectedPrice) * 100).toFixed(1);
    const sign = Number(pct) >= 0 ? '+' : '';
    const cls = Number(pct) >= 0 ? 'up' : 'down';
    return `
      <span class="ticker-item">
        <span class="ticker-crop">${lot.emoji} ${lot.crop}</span>
        <span class="ticker-price">${formatInr(topBid)}/qtl</span>
        <span class="ticker-delta ${cls}">${sign}${pct}%</span>
      </span>
    `;
  }).join('');
  track.innerHTML = items + items; // duplicate for seamless marquee
}

// ---------- Credits & Header ----------
function renderCredits() {
  document.getElementById('headerPointsVal').textContent = state.points.toLocaleString('en-IN');
  document.getElementById('statUserCredits').textContent = state.points.toLocaleString('en-IN');
  const tierEl = document.getElementById('statFarmerTier');
  tierEl.textContent = state.points >= 2000 ? 'Heera Tier (Top 5%)' : state.points >= 1000 ? 'Swarna Tier' : 'Rajat Tier';
}

function renderNotifications() {
  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const badge = document.getElementById('notifCount');
  badge.textContent = unreadCount;
  badge.classList.toggle('hidden', unreadCount === 0);

  const list = document.getElementById('notifList');
  if (state.notifications.length === 0) {
    list.innerHTML = '<div class="notif-item">No alerts yet.</div>';
    return;
  }
  list.innerHTML = state.notifications.map((n) => `
    <div class="notif-item ${n.unread ? 'unread' : ''}">
      <div>${n.text}</div>
      <span class="notif-time">${n.time}</span>
    </div>
  `).join('');
}

// ---------- Exchange Floor & Live Bidding ----------
function getFilteredLots() {
  const q = document.getElementById('searchLotsInput').value.trim().toLowerCase();
  const cat = document.getElementById('categoryFilter').value;
  const sort = document.getElementById('sortLotsSelect').value;

  const list = state.lots.filter((lot) => {
    const matchesCat = cat === 'all' || lot.category === cat;
    const matchesQ = !q ||
      lot.crop.toLowerCase().includes(q) ||
      lot.farmer.toLowerCase().includes(q) ||
      lot.farmerLocation.toLowerCase().includes(q) ||
      lot.grade.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  list.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'LIVE' ? -1 : 1;
    const aTop = a.bids[0]?.price || a.expectedPrice;
    const bTop = b.bids[0]?.price || b.expectedPrice;
    if (sort === 'premium') {
      return ((bTop - b.expectedPrice) / b.expectedPrice) - ((aTop - a.expectedPrice) / a.expectedPrice);
    }
    if (sort === 'ending') return a.endsInMinutes - b.endsInMinutes;
    if (sort === 'price_desc') return bTop - aTop;
    return b.bids.length - a.bids.length;
  });

  return list;
}

function renderExchangeFloor() {
  const lots = getFilteredLots();
  const grid = document.getElementById('lotsGrid');
  document.getElementById('statActiveLots').textContent = state.lots.filter((l) => l.status === 'LIVE').length;

  if (!lots.some((l) => l.id === state.selectedLotId) && lots.length > 0) {
    state.selectedLotId = lots[0].id;
  }

  if (lots.length === 0) {
    grid.innerHTML = '<div class="card"><p>No matching produce lots found. Try clearing your filters.</p></div>';
    document.getElementById('orderbookPanel').innerHTML = '<p class="section-sub">Select a produce lot to view live bids.</p>';
    return;
  }

  grid.innerHTML = lots.map((lot) => {
    const topBid = lot.bids[0]?.price || lot.expectedPrice;
    const gainPct = (((topBid - lot.expectedPrice) / lot.expectedPrice) * 100).toFixed(1);
    const isSelected = lot.id === state.selectedLotId;
    const statusBadge = lot.status === 'LIVE'
      ? `<span class="badge badge-live">● LIVE • ${formatMins(lot.endsInMinutes)}</span>`
      : `<span class="badge badge-sold">✓ SOLD</span>`;

    return `
      <article class="lot-card ${isSelected ? 'selected' : ''} ${lot.status !== 'LIVE' ? 'sold' : ''}" data-lot-id="${lot.id}" tabindex="0">
        <div class="lot-card-top">
          <div class="lot-title-wrap">
            <div class="crop-emoji">${lot.emoji}</div>
            <div>
              <h3 class="lot-crop-name">${lot.crop}</h3>
              <div class="lot-meta">${lot.farmer}${lot.isMine ? ' (You)' : ''} • ${lot.farmerLocation}</div>
            </div>
          </div>
          ${statusBadge}
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <span class="badge badge-grade">${lot.grade}</span>
          <span class="badge badge-ai">Qty: ${lot.quantityQ} Qtl</span>
        </div>

        <div class="lot-price-row">
          <div>
            <span class="price-label">${lot.bids.length > 0 ? 'Highest Live Bid' : 'Reserve Price'}</span>
            <span class="price-main mono">${formatInr(topBid)}<small style="font-size:0.72rem;font-weight:500;">/qtl</small></span>
          </div>
          <div style="text-align:right;">
            <span class="price-label">vs Reserve ${formatInr(lot.expectedPrice)}</span>
            <span class="price-diff ${Number(gainPct) > 0 ? 'up' : 'flat'} mono">${Number(gainPct) >= 0 ? '+' : ''}${gainPct}%</span>
          </div>
        </div>

        <div class="lot-footer">
          <span>${lot.bids.length} competing bids</span>
          <span>Total Value: <strong class="mono">${formatInr(topBid * lot.quantityQ)}</strong></span>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.lot-card').forEach((card) => {
    const select = () => {
      state.selectedLotId = card.dataset.lotId;
      saveState();
      renderExchangeFloor();
    };
    card.addEventListener('click', select);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select();
      }
    });
  });

  renderOrderBookPanel();
}

function renderOrderBookPanel() {
  const panel = document.getElementById('orderbookPanel');
  const lot = state.lots.find((l) => l.id === state.selectedLotId) || state.lots[0];
  if (!lot) return;

  const topBid = lot.bids[0]?.price || lot.expectedPrice;
  const maxBid = Math.max(...lot.bids.map((b) => b.price), topBid, 1);
  const totalLotValue = topBid * lot.quantityQ;
  const minNextBid = lot.bids.length > 0 ? topBid + 25 : lot.expectedPrice;

  const ladderHtml = lot.bids.length === 0
    ? '<div class="bid-row">No bids placed yet — reserve price open for first offer.</div>'
    : lot.bids.map((b, idx) => {
        const widthPct = Math.max(20, Math.min(100, Math.round((b.price / maxBid) * 100)));
        const acceptBtn = (state.role === 'farmer' && lot.status === 'LIVE')
          ? `<button type="button" class="btn btn-sm btn-emerald accept-bid-btn" data-bid-id="${b.id}">Accept</button>`
          : '';
        return `
          <div class="bid-row ${idx === 0 ? 'top-bid' : ''}">
            <div class="bid-depth-bar" style="width:${widthPct}%"></div>
            <div class="bid-row-left">
              <strong>${b.buyer}</strong> <span style="color:var(--amber);font-weight:700;">${b.rating}</span>
              <div style="font-size:0.73rem;color:var(--ink-muted);">${b.terms} • ${b.time}</div>
            </div>
            <div class="bid-row-right">
              <strong class="mono" style="color:var(--forest);">${formatInr(b.price)}</strong>
              ${acceptBtn}
            </div>
          </div>
        `;
      }).join('');

  const actionHtml = lot.status !== 'LIVE'
    ? `
      <div class="bid-action-box">
        <div class="ai-guidance-note">
          <strong>Deal Settled Directly!</strong> Accepted ${formatInr(lot.acceptedPrice || topBid)}/qtl from <strong>${lot.acceptedBuyer || lot.bids[0]?.buyer}</strong>. Zero middleman commission saved ~${formatInr(Math.round(totalLotValue * 0.13))}.
        </div>
      </div>
    `
    : state.role === 'buyer'
      ? `
        <div class="bid-action-box">
          <div class="quick-bid-row">
            <button type="button" class="btn btn-sm btn-secondary quick-step-btn" data-step="25">+₹25 (${formatInr(topBid + 25)})</button>
            <button type="button" class="btn btn-sm btn-secondary quick-step-btn" data-step="50">+₹50 (${formatInr(topBid + 50)})</button>
            <button type="button" class="btn btn-sm btn-secondary quick-step-btn" data-step="100">+₹100 (${formatInr(topBid + 100)})</button>
          </div>
          <form id="placeBidForm" style="display:flex;gap:8px;">
            <input type="number" id="customBidInput" min="${minNextBid}" value="${minNextBid}" style="flex:1;" aria-label="Bid price per quintal" />
            <button type="submit" class="btn btn-emerald">Place Live Bid</button>
          </form>
        </div>
      `
      : `
        <div class="bid-action-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div style="font-size:0.8rem;color:var(--ink-muted);">
              ${lot.bids.length > 0 ? `Top offer: <strong>${formatInr(topBid)}/qtl</strong> • Total <strong>${formatInr(totalLotValue)}</strong>` : 'Waiting for buyer bids'}
            </div>
            ${lot.bids.length > 0 ? `<button type="button" class="btn btn-emerald" id="acceptTopBidBtn">Accept Best Bid (+250 pts)</button>` : ''}
          </div>
        </div>
      `;

  panel.innerHTML = `
    <div class="ob-header">
      <div>
        <span class="badge ${lot.status === 'LIVE' ? 'badge-live' : 'badge-sold'}">${lot.id} • ${lot.status}</span>
        <h3 class="ob-title">${lot.emoji} ${lot.crop}</h3>
        <div class="lot-meta">${lot.moisture}</div>
      </div>
      <div style="text-align:right;">
        <span class="price-label">Lot Volume</span>
        <strong class="mono">${lot.quantityQ} Qtl</strong>
      </div>
    </div>

    <div class="ob-stats-strip">
      <div class="ob-stat-box">
        <span>Top Bid</span>
        <strong class="mono" style="color:var(--emerald);">${formatInr(topBid)}</strong>
      </div>
      <div class="ob-stat-box">
        <span>AI Fair Value</span>
        <strong class="mono">${formatInr(lot.aiFairRange[0])}–${formatInr(lot.aiFairRange[1])}</strong>
      </div>
      <div class="ob-stat-box">
        <span>Total Lot Value</span>
        <strong class="mono">${formatInr(totalLotValue)}</strong>
      </div>
    </div>

    <div class="ob-chart-box">
      ${renderBidSparklineSvg(lot.history, lot.expectedPrice)}
    </div>

    <div class="ob-ai-box">
      <strong>🤖 AgriMitra AI Signal:</strong> ${lot.aiNote}
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <strong style="font-size:0.84rem;">Competing Buyer Order Book (${lot.bids.length})</strong>
      <span style="font-size:0.74rem;color:var(--ink-muted);">Direct Buyer Escrow</span>
    </div>

    <div class="bid-ladder">
      ${ladderHtml}
    </div>

    ${actionHtml}
  `;

  // Bind Buyer Bid Actions
  panel.querySelectorAll('.quick-step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.step);
      submitBuyerBid(lot.id, topBid + step, 'Verified Buyer Desk (You)');
    });
  });

  const placeBidForm = panel.querySelector('#placeBidForm');
  if (placeBidForm) {
    placeBidForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = Number(panel.querySelector('#customBidInput').value);
      if (val < minNextBid) {
        showToast(`Bid must be at least ${formatInr(minNextBid)}/qtl`);
        return;
      }
      submitBuyerBid(lot.id, val, 'Verified Buyer Desk (You)');
    });
  }

  // Bind Farmer Accept Bid Actions
  const acceptTop = panel.querySelector('#acceptTopBidBtn');
  if (acceptTop && lot.bids[0]) {
    acceptTop.addEventListener('click', () => acceptBid(lot.id, lot.bids[0].id));
  }
  panel.querySelectorAll('.accept-bid-btn').forEach((btn) => {
    btn.addEventListener('click', () => acceptBid(lot.id, btn.dataset.bidId));
  });
}

function submitBuyerBid(lotId, price, buyerName) {
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot || lot.status !== 'LIVE') return;

  lot.bids.unshift({
    id: `B-${Date.now()}`,
    buyer: buyerName,
    rating: '4.9★',
    terms: 'Instant UPI/Escrow • 24h Pickup',
    price,
    time: 'Just now'
  });
  lot.bids.sort((a, b) => b.price - a.price);
  lot.history.push(price);
  if (lot.history.length > 14) lot.history.shift();

  saveState();
  renderTicker();
  renderExchangeFloor();
  addNotification(`New bid ${formatInr(price)}/qtl placed on ${lot.crop} by ${buyerName}.`);
  showToast(`Bid placed: ${formatInr(price)}/qtl on ${lot.crop}`);
}

function acceptBid(lotId, bidId) {
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot || lot.status !== 'LIVE') return;
  const bid = lot.bids.find((b) => b.id === bidId) || lot.bids[0];
  if (!bid) return;

  lot.status = 'SOLD';
  lot.acceptedPrice = bid.price;
  lot.acceptedBuyer = bid.buyer;
  saveState();

  awardPoints(250, `Direct Trade Settled: ${lot.crop} (${formatInr(bid.price)}/qtl)`);
  addNotification(`Sold ${lot.crop} to ${bid.buyer} at ${formatInr(bid.price)}/qtl! +250 AgriCredits earned.`);
  showToast(`Deal closed at ${formatInr(bid.price)}/qtl! +250 AgriCredits credited.`);
  renderTicker();
  renderExchangeFloor();
  renderMyListings();
}

// ---------- Sell Produce & Farmer Profile ----------
function initSellTab() {
  const p = state.profile;
  document.getElementById('farmerNameInput').value = p.name;
  document.getElementById('farmerPhoneInput').value = p.phone;
  document.getElementById('farmerDistrictInput').value = p.district;
  document.getElementById('farmerAcreageInput').value = p.acreage;

  document.getElementById('farmerProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.profile = {
      name: document.getElementById('farmerNameInput').value.trim(),
      phone: document.getElementById('farmerPhoneInput').value.trim(),
      district: document.getElementById('farmerDistrictInput').value.trim(),
      acreage: document.getElementById('farmerAcreageInput').value.trim(),
      verified: true
    };
    awardPoints(150, 'Farmer Profile Updated & Kisan KYC Verified');
    showToast('Farmer profile verified! +150 AgriCredits earned.');
  });

  document.getElementById('aiSuggestPriceBtn').addEventListener('click', () => {
    const crop = document.getElementById('lotCropInput').value.trim() || 'Sharbati Wheat';
    const cat = document.getElementById('lotCategoryInput').value;
    const baseByCat = { Grains: 2950, Vegetables: 2300, Fruits: 8600, Spices: 14200, Oilseeds: 4800 };
    const base = baseByCat[cat] || 3000;
    const low = Math.round(base * 0.96);
    const high = Math.round(base * 1.09);

    document.getElementById('lotExpectedPriceInput').value = base;
    const noteEl = document.getElementById('aiPriceGuidanceBanner');
    noteEl.classList.remove('hidden');
    noteEl.innerHTML = `<strong>🤖 AI Price Guidance for ${crop}:</strong> Recommended reserve <strong>${formatInr(base)}/qtl</strong> (Expected live bidding range: ${formatInr(low)}–${formatInr(high)}/qtl based on current buyer demand).`;
    awardPoints(50, `AI Price Check for ${crop}`);
    showToast('AI price recommendation applied (+50 pts)');
  });

  document.getElementById('lotPhotoInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    const preview = document.getElementById('lotPhotoPreview');
    if (!file) {
      preview.classList.add('hidden');
      preview.innerHTML = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      preview.classList.remove('hidden');
      preview.innerHTML = `<img src="${reader.result}" alt="Produce upload preview" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('newLotForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const crop = document.getElementById('lotCropInput').value.trim();
    const category = document.getElementById('lotCategoryInput').value;
    const quantityQ = Number(document.getElementById('lotQtyInput').value);
    const grade = document.getElementById('lotGradeInput').value;
    const moisture = document.getElementById('lotMoistureInput').value.trim();
    const durationHrs = Number(document.getElementById('lotDurationInput').value);
    const expectedPrice = Number(document.getElementById('lotExpectedPriceInput').value);

    const newLot = {
      id: `LOT-${Math.floor(200 + Math.random() * 799)}`,
      crop,
      category,
      emoji: CROP_EMOJIS[category] || '🌱',
      farmer: state.profile.name,
      farmerLocation: state.profile.district,
      isMine: true,
      quantityQ,
      grade,
      moisture: moisture || 'Fresh farm harvest',
      expectedPrice,
      aiFairRange: [Math.round(expectedPrice * 1.04), Math.round(expectedPrice * 1.14)],
      aiNote: 'Fresh listing attracting early wholesale & FPO procurement interest.',
      status: 'LIVE',
      endsInMinutes: durationHrs * 60,
      history: [expectedPrice],
      bids: [
        {
          id: `B-${Date.now()}`,
          buyer: 'AgriSetu Instant Liquidity Desk',
          rating: '4.9★',
          terms: 'Instant UPI • Guaranteed Floor',
          price: Math.round(expectedPrice * 1.02),
          time: 'Just now'
        }
      ]
    };

    state.lots.unshift(newLot);
    state.selectedLotId = newLot.id;
    saveState();

    awardPoints(100, `Listed ${crop} (${quantityQ} Qtl) on Exchange`);
    addNotification(`Your listing "${crop}" is LIVE with opening bid ${formatInr(newLot.bids[0].price)}/qtl.`);
    showToast(`${crop} published to Live Bidding! +100 AgriCredits earned.`);

    document.getElementById('newLotForm').reset();
    document.getElementById('lotPhotoPreview').classList.add('hidden');
    renderTicker();
    renderExchangeFloor();
    renderMyListings();
    switchTab('exchange');
  });

  document.getElementById('voiceFillLotBtn').addEventListener('click', () => {
    aiAssistant.triggerVoiceFillLot();
  });

  renderMyListings();
}

function renderMyListings() {
  const container = document.getElementById('myListingsContainer');
  const mine = state.lots.filter((l) => l.isMine);
  if (mine.length === 0) {
    container.innerHTML = '<div class="my-lot-row">You have not listed any produce yet.</div>';
    return;
  }
  container.innerHTML = mine.map((lot) => {
    const top = lot.acceptedPrice || lot.bids[0]?.price || lot.expectedPrice;
    return `
      <div class="my-lot-row">
        <div>
          <strong>${lot.emoji} ${lot.crop}</strong> (${lot.quantityQ} Qtl)
          <div style="font-size:0.75rem;color:var(--ink-muted);">${lot.status} • Top: ${formatInr(top)}/qtl</div>
        </div>
        <button type="button" class="btn btn-sm btn-secondary view-my-lot-btn" data-lot-id="${lot.id}">View Bids</button>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.view-my-lot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedLotId = btn.dataset.lotId;
      saveState();
      renderExchangeFloor();
      switchTab('exchange');
    });
  });
}

// ---------- AI Advisor & Demand Forecasting ----------
function initAdvisorTab() {
  const sel = document.getElementById('forecastCropSelect');
  sel.innerHTML = Object.keys(FORECAST_DATASETS).map((key) => `<option value="${key}">${key}</option>`).join('');
  sel.value = state.selectedForecastCrop;

  sel.addEventListener('change', (e) => {
    state.selectedForecastCrop = e.target.value;
    saveState();
    renderAdvisorTab();
  });

  document.getElementById('calcQtyInput').addEventListener('input', renderAdvisorTab);
  renderAdvisorTab();
}

function renderAdvisorTab() {
  const ds = FORECAST_DATASETS[state.selectedForecastCrop] || FORECAST_DATASETS['Sharbati Wheat'];
  document.getElementById('forecastChartTitle').textContent = `${ds.crop} — 14-Day AI Demand & Price Forecast`;
  document.getElementById('forecastSignalPill').textContent = ds.signal;

  drawForecastChart(document.getElementById('forecastCanvas'), ds);

  document.getElementById('forecastMetrics').innerHTML = `
    <div class="metric-box">
      <span>AgriSetu Live Avg</span>
      <strong class="mono">${formatInr(ds.exchangeAvg)}/qtl</strong>
    </div>
    <div class="metric-box">
      <span>14-Day AI Peak Target</span>
      <strong class="mono" style="color:var(--emerald);">${formatInr(ds.projectedPeak)}/qtl</strong>
    </div>
    <div class="metric-box">
      <span>Model Confidence &amp; Demand</span>
      <strong>${ds.confidence} • ${ds.demandTrend}</strong>
    </div>
  `;

  const qty = Math.max(1, Number(document.getElementById('calcQtyInput').value) || 50);
  // Traditional mandi typically loses ~14% to middlemen, weighing cuts, and arhatiya commissions
  const mandiNet = Math.round(ds.currentSpot * qty * 0.94);
  const directGross = ds.exchangeAvg * qty;
  const extraGain = directGross - mandiNet;

  document.getElementById('profitComparisonBox').innerHTML = `
    <div class="profit-col">
      <span>Traditional Mandi (After Middlemen)</span>
      <strong class="mono">${formatInr(mandiNet)}</strong>
      <span style="color:var(--crimson);">~6–14% agent &amp; handling loss</span>
    </div>
    <div class="profit-col direct">
      <span>AgriSetu Direct Exchange</span>
      <strong class="mono" style="color:var(--emerald);">${formatInr(directGross)}</strong>
      <span style="color:var(--forest);font-weight:700;">+${formatInr(extraGain)} extra net income</span>
    </div>
  `;

  document.getElementById('regionalDemandList').innerHTML = ds.hotspots.map((h) => `
    <div class="demand-row">
      <div>
        <strong>${h.region}</strong>
        <div style="font-size:0.74rem;color:var(--ink-muted);">Buyer Demand: ${h.demand}</div>
      </div>
      <strong class="mono" style="color:var(--forest);">${formatInr(h.price)}/qtl</strong>
    </div>
  `).join('');
}

// ---------- Rewards & Sponsored AgriMart ----------
function initRewardsTab() {
  document.getElementById('martCategoryFilter').addEventListener('change', renderRewardsTab);
  renderRewardsTab();
}

function renderRewardsTab() {
  document.getElementById('walletPointsDisplay').textContent = state.points.toLocaleString('en-IN');

  document.getElementById('pointsLedgerList').innerHTML = state.ledger.map((item) => `
    <div class="ledger-row">
      <div>
        <strong>${item.label}</strong>
        <div style="font-size:0.73rem;color:var(--ink-muted);">${item.date}</div>
      </div>
      <strong class="mono" style="color:${item.delta >= 0 ? 'var(--emerald)' : 'var(--amber)'};">
        ${item.delta >= 0 ? '+' : ''}${item.delta} pts
      </strong>
    </div>
  `).join('');

  const vouchersEl = document.getElementById('vouchersList');
  if (state.vouchers.length === 0) {
    vouchersEl.innerHTML = '<div class="ledger-row">No vouchers redeemed yet. Use your AgriCredits below!</div>';
  } else {
    vouchersEl.innerHTML = state.vouchers.map((v) => `
      <div class="voucher-row">
        <div>
          <strong>${v.title}</strong>
          <div style="font-size:0.74rem;color:var(--ink-muted);">${v.sponsor} • Valid 30 days</div>
        </div>
        <strong class="mono" style="color:var(--forest);">${v.code}</strong>
      </div>
    `).join('');
  }

  const cat = document.getElementById('martCategoryFilter').value;
  const items = AGRIMART_ITEMS.filter((i) => cat === 'all' || i.category === cat);
  const grid = document.getElementById('agrimartGrid');

  grid.innerHTML = items.map((item) => {
    const canAfford = state.points >= item.pointsCost;
    return `
      <article class="mart-card">
        <div>
          <span class="mart-sponsor">${item.sponsor}</span>
          <h3 class="mart-title">${item.title}</h3>
          <p class="section-sub">${item.desc}</p>
        </div>
        <div>
          <div class="mart-pricing">
            <span class="mart-deal mono">${formatInr(item.dealPrice)}</span>
            <span class="mart-mrp mono">${formatInr(item.mrp)}</span>
            <span class="badge badge-live">${item.discountPct}% OFF</span>
          </div>
          <button type="button" class="btn ${canAfford ? 'btn-primary' : 'btn-secondary'} btn-lg redeem-item-btn"
            data-item-id="${item.id}" ${canAfford ? '' : 'disabled'}>
            Redeem for ${item.pointsCost} AgriCredits
          </button>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.redeem-item-btn').forEach((btn) => {
    btn.addEventListener('click', () => redeemMartItem(btn.dataset.itemId));
  });
}

function redeemMartItem(itemId) {
  const item = AGRIMART_ITEMS.find((i) => i.id === itemId);
  if (!item) return;
  if (state.points < item.pointsCost) {
    showToast('Not enough AgriCredits yet!');
    return;
  }

  const code = `AGRI-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  state.vouchers.unshift({
    code,
    title: `${item.title} (${item.discountPct}% OFF)`,
    sponsor: item.sponsor
  });
  awardPoints(-item.pointsCost, `Redeemed: ${item.title}`);
  addNotification(`Voucher ${code} unlocked for ${item.title}!`);
  showToast(`Redeemed! Voucher code: ${code}`);
}

// ---------- Navigation & Live Market Simulation ----------
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
  if (tabName === 'advisor') renderAdvisorTab();
}

function startLiveSimulation() {
  if (simTimer) clearInterval(simTimer);
  simTimer = setInterval(() => {
    if (!state.liveSim) return;
    const liveLots = state.lots.filter((l) => l.status === 'LIVE');
    if (liveLots.length === 0) return;

    const lot = liveLots[Math.floor(Math.random() * liveLots.length)];
    const currentTop = lot.bids[0]?.price || lot.expectedPrice;
    const bump = Math.max(15, Math.round(lot.expectedPrice * 0.008));
    const buyers = ['Reliance Fresh Direct', 'ITC Agri Sourcing', 'BigBasket Farm Gate', 'Cargill India Procurement', 'Metro Wholesale Desk'];
    const buyer = buyers[Math.floor(Math.random() * buyers.length)];

    lot.bids.unshift({
      id: `B-${Date.now()}`,
      buyer,
      rating: '4.8★',
      terms: 'Instant Escrow • Direct Pickup',
      price: currentTop + bump,
      time: 'Just now'
    });
    lot.bids = lot.bids.slice(0, 8);
    lot.history.push(currentTop + bump);
    if (lot.history.length > 14) lot.history.shift();
    lot.endsInMinutes = Math.max(10, lot.endsInMinutes - 1);

    saveState();
    renderTicker();
    if (activeTab === 'exchange') renderExchangeFloor();
    if (lot.isMine) {
      addNotification(`Live Bid: ${buyer} offered ${formatInr(currentTop + bump)}/qtl for your ${lot.crop}!`);
    }
  }, 14000);
}

// ---------- Initialize ----------
const aiAssistant = createAiAssistant({
  getState: () => state,
  onNavigateTab: switchTab,
  onSelectLot: (lotId) => {
    state.selectedLotId = lotId;
    saveState();
    renderExchangeFloor();
  },
  onToast: showToast,
  onPrefillLotFromVoice: (transcript) => {
    switchTab('sell');
    const qtyMatch = transcript.match(/(\d+)\s*(quintal|qtl|kg)?/i);
    const priceMatch = transcript.match(/(\d{3,5})(?!\s*quintal)/i);
    if (qtyMatch) document.getElementById('lotQtyInput').value = qtyMatch[1];
    if (priceMatch) document.getElementById('lotExpectedPriceInput').value = priceMatch[1];
    if (/onion/i.test(transcript)) {
      document.getElementById('lotCropInput').value = 'Nashik Red Onion';
      document.getElementById('lotCategoryInput').value = 'Vegetables';
    } else if (/rice|basmati/i.test(transcript)) {
      document.getElementById('lotCropInput').value = 'Basmati Rice 1121';
      document.getElementById('lotCategoryInput').value = 'Grains';
    } else {
      document.getElementById('lotCropInput').value = 'Sharbati Wheat';
      document.getElementById('lotCategoryInput').value = 'Grains';
    }
  }
});

function initApp() {
  initLanguageSelector();
  applyTranslations();
  renderTicker();
  renderCredits();
  renderNotifications();

  // Tab navigation
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('headerCreditsBtn').addEventListener('click', () => switchTab('rewards'));

  // Role switcher
  const setRole = (role) => {
    state.role = role;
    saveState();
    document.getElementById('roleFarmerBtn').classList.toggle('active', role === 'farmer');
    document.getElementById('roleBuyerBtn').classList.toggle('active', role === 'buyer');
    applyTranslations();
    renderExchangeFloor();
    showToast(`Switched to ${role === 'farmer' ? 'Farmer' : 'Buyer'} Mode`);
  };
  document.getElementById('roleFarmerBtn').addEventListener('click', () => setRole('farmer'));
  document.getElementById('roleBuyerBtn').addEventListener('click', () => setRole('buyer'));
  setRole(state.role);

  // Notifications dropdown
  const notifBtn = document.getElementById('notifBellBtn');
  const notifDropdown = document.getElementById('notifDropdown');
  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = notifDropdown.classList.toggle('hidden');
    notifBtn.setAttribute('aria-expanded', String(!isHidden));
  });
  document.addEventListener('click', (e) => {
    if (!notifDropdown.contains(e.target) && e.target !== notifBtn) {
      notifDropdown.classList.add('hidden');
      notifBtn.setAttribute('aria-expanded', 'false');
    }
  });
  document.getElementById('markAllReadBtn').addEventListener('click', () => {
    state.notifications.forEach((n) => { n.unread = false; });
    saveState();
    renderNotifications();
  });

  // Live simulation toggle
  const simBtn = document.getElementById('liveSimToggle');
  const syncSimLabel = () => {
    document.getElementById('liveSimLabel').textContent = state.liveSim ? 'Live Feed: ON' : 'Live Feed: PAUSED';
  };
  syncSimLabel();
  simBtn.addEventListener('click', () => {
    state.liveSim = !state.liveSim;
    saveState();
    syncSimLabel();
    showToast(state.liveSim ? 'Live bidding stream resumed' : 'Live bidding stream paused');
  });

  // Filters
  ['searchLotsInput', 'categoryFilter', 'sortLotsSelect'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderExchangeFloor);
    document.getElementById(id).addEventListener('change', renderExchangeFloor);
  });

  initSellTab();
  initAdvisorTab();
  initRewardsTab();
  renderExchangeFloor();
  startLiveSimulation();
}

initApp();
