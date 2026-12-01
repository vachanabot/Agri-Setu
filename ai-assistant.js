import { getLangMeta, t } from './i18n.js';
import { FORECAST_DATASETS } from './data.js';

export function createAiAssistant({ getState, onNavigateTab, onSelectLot, onToast, onPrefillLotFromVoice }) {
  const drawer = document.getElementById('aiDrawer');
  const fabBtn = document.getElementById('aiFabBtn');
  const openVoiceBtn = document.getElementById('openVoiceBtn');
  const closeBtn = document.getElementById('closeAiDrawerBtn');
  const langLabel = document.getElementById('aiActiveLangLabel');
  const quickPromptsEl = document.getElementById('aiQuickPrompts');
  const messagesEl = document.getElementById('aiMessages');
  const voiceStatusEl = document.getElementById('aiVoiceStatus');
  const voiceStatusText = document.getElementById('voiceStatusText');
  const stopVoiceBtn = document.getElementById('stopVoiceBtn');
  const micBtn = document.getElementById('aiMicBtn');
  const form = document.getElementById('aiChatForm');
  const input = document.getElementById('aiTextInput');
  const toggleSpeakOutBtn = document.getElementById('toggleSpeakOutBtn');

  let speakOutEnabled = true;
  let activeRecognition = null;
  let initializedLang = null;

  function openDrawer(startVoice = false) {
    drawer.classList.remove('hidden');
    fabBtn.classList.add('hidden');
    syncLanguageHeader();
    if (messagesEl.children.length === 0) {
      addBotMessage(t(getState().language, 'ai_greeting'), false);
    }
    if (startVoice) {
      startListening();
    } else {
      input.focus();
    }
  }

  function closeDrawer() {
    drawer.classList.add('hidden');
    fabBtn.classList.remove('hidden');
    stopListening();
  }

  function syncLanguageHeader() {
    const state = getState();
    const meta = getLangMeta(state.language);
    langLabel.textContent = `${meta.native} (${meta.name}) • Voice Ready`;
    if (initializedLang !== state.language) {
      initializedLang = state.language;
      renderQuickPrompts();
    }
  }

  function renderQuickPrompts() {
    const prompts = [
      { label: '📈 Wheat & Onion Prices', query: 'What is today live price and forecast for Wheat and Onion?' },
      { label: '🏆 My Highest Bids', query: 'Check highest bids on my listed crops' },
      { label: '🌾 Sell Guide (Voice)', query: 'How do I sell 30 quintals of Basmati Rice?' },
      { label: '🎁 My AgriCredits', query: 'How many reward points do I have and what discounts can I get?' }
    ];
    quickPromptsEl.innerHTML = '';
    prompts.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-chip';
      btn.textContent = p.label;
      btn.addEventListener('click', () => handleUserQuery(p.query));
      quickPromptsEl.appendChild(btn);
    });
  }

  function addMessage(text, sender, actionBtn) {
    const div = document.createElement('div');
    div.className = `ai-msg ${sender}`;
    const p = document.createElement('div');
    p.textContent = text;
    div.appendChild(p);

    if (actionBtn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-outline-accent';
      btn.style.marginTop = '8px';
      btn.textContent = actionBtn.label;
      btn.addEventListener('click', actionBtn.onClick);
      div.appendChild(btn);
    }

    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addBotMessage(text, shouldSpeak = true, actionBtn = null) {
    addMessage(text, 'bot', actionBtn);
    if (shouldSpeak && speakOutEnabled && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = getLangMeta(getState().language).speech;
        utter.rate = 0.98;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS restrictions in headless environments
      }
    }
  }

  function buildIntelligentReply(query) {
    const q = query.toLowerCase();
    const state = getState();
    const lang = state.language;
    const prefix = t(lang, 'ai_price_prefix');

    // Check user's listed lots
    if (q.includes('bid') || q.includes('my crop') || q.includes('offer') || q.includes('lot') || q.includes('highest')) {
      const myLots = state.lots.filter((l) => l.isMine);
      if (myLots.length === 0) {
        return {
          text: `${t(lang, 'ai_sell_tip')} You currently have no active lots.`,
          action: { label: 'Open Sell Produce Form', onClick: () => onNavigateTab('sell') }
        };
      }
      const summary = myLots.map((l) => {
        const top = l.bids[0];
        return top
          ? `${l.crop}: top bid ₹${top.price.toLocaleString('en-IN')}/qtl by ${top.buyer} (${l.status})`
          : `${l.crop}: reserve ₹${l.expectedPrice}/qtl (${l.status})`;
      }).join(' | ');

      const topLot = myLots[0];
      return {
        text: `${prefix} ${summary}. Accepting the highest bid avoids ~12–15% mandi intermediary fees.`,
        action: {
          label: `Inspect ${topLot.crop} Order Book`,
          onClick: () => {
            onSelectLot(topLot.id);
            onNavigateTab('exchange');
          }
        }
      };
    }

    // Rewards & AgriMart
    if (q.includes('reward') || q.includes('point') || q.includes('credit') || q.includes('discount') || q.includes('tool') || q.includes('seed')) {
      return {
        text: `${t(lang, 'ai_reward_prefix')} ${state.points.toLocaleString('en-IN')} pts. Redeem 250 pts for 39% off IFFCO Nano Urea, or 600 pts for 30% off Solar Drip Irrigation Kits!`,
        action: { label: 'Open Rewards & AgriMart', onClick: () => onNavigateTab('rewards') }
      };
    }

    // Selling / listing intent
    if (q.includes('sell') || q.includes('list') || q.includes('upload') || q.includes('quintal')) {
      return {
        text: `${t(lang, 'ai_sell_tip')} Tip: Set your reserve near the AI benchmark (e.g., Basmati 1121 at ₹4,450/qtl) to attract fast competitive bids and earn +100 AgriCredits.`,
        action: { label: 'Go to Sell Produce', onClick: () => onNavigateTab('sell') }
      };
    }

    // Specific crop forecast & prices
    if (q.includes('wheat') || q.includes('onion') || q.includes('rice') || q.includes('basmati') || q.includes('turmeric') || q.includes('price') || q.includes('forecast')) {
      const getLiveTop = (match, fallback) => {
        const found = state.lots.find((l) => l.crop.toLowerCase().includes(match));
        return found ? (found.bids[0]?.price || found.expectedPrice) : fallback;
      };
      const wheat = FORECAST_DATASETS['Sharbati Wheat'];
      const onion = FORECAST_DATASETS['Nashik Red Onion'];
      const rice = FORECAST_DATASETS['Basmati Rice 1121'];
      const wheatLive = getLiveTop('wheat', wheat.exchangeAvg);
      const onionLive = getLiveTop('onion', onion.exchangeAvg);
      const riceLive = getLiveTop('basmati', rice.exchangeAvg);
      return {
        text: `${prefix} Sharbati Wheat ₹${wheatLive.toLocaleString('en-IN')}/qtl (${wheat.signal}); Nashik Onion ₹${onionLive.toLocaleString('en-IN')}/qtl (${onion.signal}); Basmati 1121 ₹${riceLive.toLocaleString('en-IN')}/qtl (${rice.signal}).`,
        action: { label: 'View 14-Day AI Forecast', onClick: () => onNavigateTab('advisor') }
      };
    }

    // Default helpful multilingual guidance
    return {
      text: `${t(lang, 'ai_greeting')} Currently ${state.lots.filter((l) => l.status === 'LIVE').length} live auctions are active, and you have ${state.points.toLocaleString('en-IN')} AgriCredits.`,
      action: { label: 'Explore Live Bidding', onClick: () => onNavigateTab('exchange') }
    };
  }

  function handleUserQuery(text) {
    const clean = text.trim();
    if (!clean) return;
    addMessage(clean, 'user');
    input.value = '';
    const reply = buildIntelligentReply(clean);
    setTimeout(() => {
      addBotMessage(reply.text, true, reply.action);
    }, 220);
  }

  function stopListening() {
    voiceStatusEl.classList.add('hidden');
    micBtn.classList.remove('listening');
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch { /* ignore */ }
      activeRecognition = null;
    }
  }

  function startListening(onTranscriptOverride = null) {
    const meta = getLangMeta(getState().language);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    voiceStatusEl.classList.remove('hidden');
    micBtn.classList.add('listening');
    voiceStatusText.textContent = `Listening in ${meta.native} (${meta.speech})...`;

    if (!SpeechRec) {
      // Graceful interactive voice simulation when SpeechRecognition API isn't supported
      setTimeout(() => {
        stopListening();
        const simulated = onTranscriptOverride
          ? '30 quintals Sharbati Wheat Grade A 2950'
          : 'What is today live price and forecast for Wheat and Onion?';
        onToast(`Voice demo (${meta.native}): "${simulated}"`);
        if (onTranscriptOverride) onTranscriptOverride(simulated);
        else handleUserQuery(simulated);
      }, 1300);
      return;
    }

    try {
      const rec = new SpeechRec();
      activeRecognition = rec;
      rec.lang = meta.speech;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        stopListening();
        if (onTranscriptOverride) onTranscriptOverride(transcript);
        else handleUserQuery(transcript);
      };

      rec.onerror = () => {
        stopListening();
        const fallback = onTranscriptOverride
          ? '25 quintals Basmati Rice 1121 Grade A+ 4500'
          : 'Check highest bids on my listed crops';
        onToast(`Mic unavailable — ran sample voice query in ${meta.native}`);
        if (onTranscriptOverride) onTranscriptOverride(fallback);
        else handleUserQuery(fallback);
      };

      rec.onend = () => {
        stopListening();
      };

      rec.start();
    } catch {
      stopListening();
    }
  }

  function triggerVoiceFillLot() {
    openDrawer(false);
    addBotMessage('Speak your crop name, quantity in quintals, and expected price (e.g., "40 quintals Nashik Onion 2200").', true);
    startListening((transcript) => {
      addMessage(`🎙️ "${transcript}"`, 'user');
      onPrefillLotFromVoice(transcript);
      addBotMessage('Filled your produce form from voice input! Review the price with AI Price Guidance and click Publish.', true);
    });
  }

  // Event bindings
  fabBtn.addEventListener('click', () => openDrawer(false));
  openVoiceBtn.addEventListener('click', () => openDrawer(true));
  closeBtn.addEventListener('click', closeDrawer);
  stopVoiceBtn.addEventListener('click', stopListening);
  micBtn.addEventListener('click', () => {
    if (activeRecognition) stopListening();
    else startListening();
  });

  toggleSpeakOutBtn.addEventListener('click', () => {
    speakOutEnabled = !speakOutEnabled;
    toggleSpeakOutBtn.textContent = speakOutEnabled ? '🔊' : '🔇';
    onToast(speakOutEnabled ? 'Voice responses enabled' : 'Voice responses muted');
    if (!speakOutEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleUserQuery(input.value);
  });

  return {
    syncLanguageHeader,
    openDrawer,
    triggerVoiceFillLot,
    announceLanguageChange(code) {
      syncLanguageHeader();
      const meta = getLangMeta(code);
      if (messagesEl.children.length > 0) {
        addBotMessage(`[${meta.native}] ${t(code, 'ai_greeting')}`, false);
      }
    }
  };
}
