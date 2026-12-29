/**
 * BC Commercial ESS - AI Concierge Widget (雙語離線/雲端雙模式 AI 客服小工具)
 * 特色：
 * 1. Shadow DOM 完全隔離樣式，不干擾主站 CSS。
 * 2. 支援 EN / 繁體中文 一鍵切換與自動偵測。
 * 3. 雙模式：設定 workerUrl 時呼叫 Cloudflare Worker；未設定或離線時自動啟用本地規則＋FAQ 知識庫。
 * 4. 嚴格安全護欄：絕不亂報價、絕不保證回本年數或補貼過件、絕不提海外背景。
 */
(function () {
  'use strict';

  if (window.__BC_ESS_WIDGET_LOADED__) return;
  window.__BC_ESS_WIDGET_LOADED__ = true;

  // 從全域設定或 script 標籤屬性讀取配置（嚴禁任何 API Key）
  const currentScript = document.currentScript;
  const globalCfg = window.BC_ESS_CONFIG || {};
  const CONFIG = {
    workerUrl: (globalCfg.workerUrl || (currentScript && currentScript.getAttribute('data-worker-url')) || '').replace(/\/+$/, ''),
    formSelector: globalCfg.formSelector || (currentScript && currentScript.getAttribute('data-form-selector')) || '#assessment-form, #lead-form, form',
    defaultLang: globalCfg.defaultLang || (currentScript && currentScript.getAttribute('data-lang')) || ''
  };

  function detectInitialLang() {
    if (CONFIG.defaultLang === 'zh-TW' || CONFIG.defaultLang === 'en') {
      return CONFIG.defaultLang;
    }
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase();
      if (urlLang.startsWith('zh')) return 'zh-TW';
      if (urlLang === 'en') return 'en';
    } catch (_) {}

    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    if (htmlLang.startsWith('zh')) return 'zh-TW';

    try {
      const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || 'en'];
      if (String(langs[0] || '').toLowerCase().startsWith('zh')) return 'zh-TW';
    } catch (_) {}
    return 'en';
  }

  const I18N = {
    en: {
      title: 'Jennifer • BC Commercial ESS Advisor',
      subtitleLive: 'AI Pre-Screening • BC Hydro & ITC',
      subtitleLocal: 'Quick Assessment • BC Commercial Storage',
      typingLabel: 'Typing...',
      welcome:
        'This is Jennifer, how can I help you today?\n\nI can help pre-screen your BC facility for commercial battery storage, BC Hydro demand charge reduction, and federal Clean Tech ITC eligibility.\n\nNote: This is preliminary guidance only—exact sizing and pricing require reviewing your utility bills with a licensed BC electrical partner.',
      placeholder: 'Ask about demand charges, ITC, or installation...',
      send: 'Send',
      jumpToForm: 'Go to Assessment Form →',
      disclaimer: 'Guidance only. No guaranteed payback or grant approval.',
      chips: [
        { label: 'BC Hydro Demand Charges', query: 'How do BC Hydro demand charges work with battery storage?' },
        { label: 'Clean Tech ITC Eligibility', query: 'Am I eligible for the up to 30% Clean Tech ITC?' },
        { label: 'Who Handles Installation?', query: 'Who handles electrical engineering and installation in BC?' },
        { label: 'Request Cost Estimate', query: 'How much does a commercial battery system cost?' }
      ],
      leadPromptHint: 'Tip: Share your monthly BC Hydro bill range (e.g., $3,000–$10,000/mo) and peak operating hours, or use the assessment form below.'
    },
    'zh-TW': {
      title: 'Jennifer • BC 商用儲能初篩顧問',
      subtitleLive: 'AI 線上初篩 • BC Hydro 與聯邦補貼',
      subtitleLocal: '快速資格評估 • BC 本地商用儲能',
      typingLabel: '打字中...',
      welcome:
        '您好，我是 Jennifer，請問今天有什麼可以幫您的嗎？\n\n我可以協助初步評估 BC 省商業設施導入儲能的可行性，包含 BC Hydro 需量電費（Demand Charge）削峰、聯邦 Clean Tech ITC 資格方向與施工流程。\n\n提醒：本工具僅提供初步方向參考，實際規格與報價須審閱貴廠電費帳單並由 BC 本地持牌電工評估後才能確認。',
      placeholder: '詢問需量電費、Clean Tech ITC 補貼或施工方式...',
      send: '發送',
      jumpToForm: '前往填寫初篩表單 →',
      disclaimer: '僅供初步評估參考，不構成報價、回本保證或補貼核准承諾。',
      chips: [
        { label: 'BC Hydro 需量電費', query: 'BC Hydro 的需量電費（Demand Charge）如何透過儲能降低？' },
        { label: 'Clean Tech ITC 補貼', query: '我的工廠或冷鏈倉庫符合最高 30% Clean Tech ITC 嗎？' },
        { label: '誰負責施工與併網？', query: '儲能系統的工程設計與現場施工是誰負責？' },
        { label: '詢問價格與回本年數', query: '裝一套商用儲能大概多少錢？幾年可以回本？' }
      ],
      leadPromptHint: '建議：您可以直接告訴我「每月電費區間（如 CAD $3,000–$10,000）」與主要用電時段，或點擊下方前往填寫評估表單。'
    }
  };

  // 安全護欄與本地規則 FAQ 知識庫（離線預覽或未設定 Worker URL 時啟用）
  function getLocalReply(userText, lang) {
    const q = (userText || '').toLowerCase();
    const isZh = lang === 'zh-TW';

    // 1. 護欄優先：價格、報價、預算、ROI、回本年數
    if (/(price|cost|quote|how much|budget|roi|payback|return|多少錢|報價|價格|預算|回本|幾年|划算)/i.test(q)) {
      return {
        text: isZh
          ? '在還沒看過貴廠實際用電資料前，我們沒辦法直接報價，也不會承諾固定的回本年數。\n\n商用儲能的投資規模取決於您的 **BC Hydro 需量尖峰（kW）**、配電盤空間與併網條件。請點擊下方按鈕前往初篩表單，提供您大約的**每月電費區間**與**主要用電尖峰時段**，我們將為您安排電費結構初步檢視。'
          : 'Before reviewing your actual load profile, we cannot provide ballpark pricing or guarantee specific payback periods.\n\nSystem sizing depends on your **BC Hydro peak demand (kW)**, electrical room capacity, and interconnection requirements. Please click below to complete the short assessment form with your **monthly utility bill range** and **peak operating hours** for a preliminary review.',
        suggestForm: true
      };
    }

    // 2. 補貼 / Clean Tech ITC / BC Hydro rebates
    if (/(itc|tax credit|rebate|grant|incentive|subsidy|eligible|qualify|補貼|稅收抵免|補助|資格|退稅)/i.test(q)) {
      return {
        text: isZh
          ? '加拿大聯邦 **Clean Technology Investment Tax Credit (Clean Tech ITC)** 針對符合資格的**應稅加拿大公司**商用儲能設備，提供**最高 30%** 的可退還稅收抵免（須符合聯邦現行工資與學徒比例規定，未符合時降至 20%；實際資格與稅務適用須由您的企業會計師／稅務顧問最終確認，我們無法保證核准）。\n\n此外，若您的場址位於 BC Hydro 供電區且具備明顯尖峰負載（如冷鏈壓縮機、加工機械啟動），也有機會評估相關需量管理方案。\n\n請問您目前的**行業類別**與**每月電費大約落在哪個區間**？'
          : 'Eligible **taxable Canadian corporations** may qualify for the federal **Clean Technology Investment Tax Credit (Clean Tech ITC)** of **up to 30%** on qualifying commercial battery storage equipment, subject to federal prevailing wage and apprenticeship requirements (otherwise reduced to 20%). Final eligibility must be confirmed by your CPA/tax advisor, and we cannot guarantee approval.\n\nFacilities on BC Hydro commercial rate schedules with sharp peak loads (such as cold storage compressors or manufacturing machinery) are typically the strongest candidates.\n\nWhat industry is your facility in, and roughly what is your monthly BC Hydro bill range?',
        suggestForm: true
      };
    }

    // 3. BC Hydro 需量電費 / Demand Charge / Peak Shaving / 停電備援
    if (/(demand|peak|bc hydro|bill|kw|kwh|outage|backup|需量|電費|尖峰|削峰|停電|冷鏈)/i.test(q)) {
      return {
        text: isZh
          ? '在 BC Hydro 的商業電價（如 Medium / Large General Service）中，除了用電度數（kWh）外，帳單很大一部分來自**需量電費（Demand Charge，依每個月最高 15 分鐘尖峰 kW 計費）**。\n\n商用儲能系統會在您用電尖峰（例如冷庫壓縮機同時啟動或產線開機）時自動放電「削峰（Peak Shaving）」，藉此降低當月計費需量；同時也能為關鍵設備（如冷凍機組）提供短時停電備援。\n\n若您手邊有最近期的電費帳單，歡迎在初篩表單留下您的電費區間與聯絡方式，我們可協助解讀您的需量佔比。'
          : 'On BC Hydro commercial rate schedules (such as Medium or Large General Service), a significant portion of your monthly bill often comes from **Demand Charges**, billed based on your highest 15-minute kW spike.\n\nA commercial battery system discharges automatically during those spikes—such as when refrigeration compressors or heavy machinery start up—to shave peak demand, and can also support critical loads during brief outages.\n\nIf you share your approximate monthly bill range and operating hours via the assessment form, we can review whether peak shaving makes sense for your load profile.',
        suggestForm: true
      };
    }

    // 4. 施工 / 電工 / EPC / 併網 / 誰負責
    if (/(install|epc|electrician|contractor|permit|tsbc|interconnection|who|施工|電工|安裝|併網|執照|誰負責|合作)/i.test(q)) {
      return {
        text: isZh
          ? '我們的角色是 **BC 本地商用儲能專案開發與前期顧問**，專注於幫業主做電費結構分析、補貼方向初篩與系統規劃。\n\n所有現場勘查、電機工程簽證、**Technical Safety BC (TSBC)** 許可申請、設備安裝與 **BC Hydro 併網程序**，一律交由我們合作且具備 **BC 省持牌資格的電工與商業 EPC 團隊**執行，確保完全符合加拿大與 BC 省電氣法規。'
          : 'We act as your **BC-based commercial storage project advisor**, handling initial utility bill analysis, incentive pre-screening, and project scoping.\n\nAll site inspections, electrical engineering, **Technical Safety BC (TSBC)** permits, installation, and **BC Hydro interconnection** are executed by our **licensed BC electrical contractors and commercial EPC partners** in full compliance with provincial codes.',
        suggestForm: false
      };
    }

    // 5. 使用者主動提供電費數字或 Email 等聯絡資訊
    if (/(@|\$\s*\d|000|email|phone|電話|聯絡|每個月|每月)/i.test(q)) {
      return {
        text: isZh
          ? '收到您的資訊。為了讓顧問完整記錄場址需求並進行電費結構初篩，請點擊下方按鈕，將聯絡方式與電費區間填入**初篩評估表單**，我們會盡快與您聯繫。'
          : 'Thanks for sharing those details. To log your facility profile for a preliminary utility bill review, please submit your details in the **Assessment Form** below.',
        suggestForm: true
      };
    }

    // 預設引導回覆
    return {
      text: isZh
        ? '您好，我們專注協助 BC 省冷鏈倉儲、食品加工、超市及中小型製造業評估商用儲能方案。\n\n您可以點擊下方的常見問題，或直接提供您目前的**每月電費區間**與**主要用電尖峰時段**，我們可為您做初步資格篩選（不含報價或回本保證）。'
        : 'Hello. We help BC cold storage, food processing, grocery, and light manufacturing facilities evaluate commercial battery storage.\n\nYou can select one of the quick topics below, or share your approximate **monthly BC Hydro bill range** and **peak operating hours** for a preliminary pre-screening (no binding quotes or guaranteed payback claims).',
      suggestForm: true
    };
  }

  // 建立宿主容器與 Shadow DOM
  const host = document.createElement('div');
  host.id = 'bc-ess-ai-concierge-root';
  const shadow = host.attachShadow({ mode: 'open' });

  const state = {
    lang: detectInitialLang(),
    isOpen: false,
    isSending: false,
    isSpeaking: false,
    messages: [],
    history: []
  };

  function initMessages() {
    state.messages = [
      { role: 'bot', text: I18N[state.lang].welcome, suggestForm: false }
    ];
    state.history = [];
  }
  initMessages();

  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans TC", sans-serif;
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 99999;
      color: #0f172a;
    }
    * { box-sizing: border-box; }
    .launcher {
      display: flex;
      align-items: center;
      gap: 12px;
      background: linear-gradient(135deg, #0f2942 0%, #0d6e6e 100%);
      color: #ffffff;
      border: none;
      border-radius: 999px;
      padding: 6px 20px 6px 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 12px 28px rgba(15, 41, 66, 0.32);
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .launcher:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 34px rgba(15, 41, 66, 0.40);
    }
    .avatar-wrap {
      position: relative;
      display: inline-flex;
      flex-shrink: 0;
      border-radius: 50%;
    }
    .typing-bubble {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 12px 15px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      border-bottom-left-radius: 4px;
    }
    .typing-dots {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .typing-dots span {
      display: block;
      flex-shrink: 0;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #64748b;
      animation: ios-typing 1.1s ease-in-out infinite;
    }
    .typing-dots span:nth-child(2) { animation-delay: 0.18s; }
    .typing-dots span:nth-child(3) { animation-delay: 0.36s; }
    @keyframes ios-typing {
      0%, 60%, 100% { opacity: 0.35; transform: translateY(0); }
      30% { opacity: 1; transform: translateY(-4px); }
    }
    .launcher-avatar {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      object-fit: cover;
      object-position: center 20%;
      border: 2.5px solid rgba(255, 255, 255, 0.95);
      display: block;
    }
    .header-avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      object-position: center 20%;
      border: 2px solid rgba(255, 255, 255, 0.9);
      display: block;
    }
    .launcher-dot {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #34d399;
      border: 2.5px solid #0f2942;
    }
    .panel {
      display: none;
      flex-direction: column;
      width: 370px;
      max-width: calc(100vw - 24px);
      height: 540px;
      max-height: calc(100vh - 90px);
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
      overflow: hidden;
      margin-bottom: 12px;
    }
    .panel.open { display: flex; }
    .header {
      background: linear-gradient(135deg, #0f2942 0%, #0d6e6e 100%);
      color: #ffffff;
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .header-profile {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .header-title {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.25;
    }
    .header-sub {
      font-size: 11px;
      color: #cbd5e1;
      margin-top: 2px;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .lang-btn, .close-btn {
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .lang-btn:hover, .close-btn:hover { background: rgba(255, 255, 255, 0.28); }
    .messages {
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .msg {
      max-width: 86%;
      padding: 10px 12px;
      border-radius: 12px;
      font-size: 13px;
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .msg.bot {
      align-self: flex-start;
      background: #ffffff;
      color: #1e293b;
      border: 1px solid #e2e8f0;
      border-bottom-left-radius: 4px;
    }
    .msg.user {
      align-self: flex-end;
      background: #0f2942;
      color: #ffffff;
      border-bottom-right-radius: 4px;
    }
    .form-cta {
      margin-top: 8px;
      display: inline-block;
      background: #0d6e6e;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .form-cta:hover { background: #0a5858; }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px 12px;
      background: #ffffff;
      border-top: 1px solid #f1f5f9;
    }
    .chip {
      background: #f1f5f9;
      color: #0f2942;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 5px 10px;
      font-size: 11.5px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .chip:hover { background: #e2e8f0; }
    .input-area {
      display: flex;
      gap: 8px;
      padding: 10px 12px;
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
    }
    .input-area input {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 13px;
      outline: none;
    }
    .input-area input:focus { border-color: #0d6e6e; }
    .send-btn {
      background: #0f2942;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .footer-note {
      background: #f8fafc;
      color: #64748b;
      font-size: 10.5px;
      text-align: center;
      padding: 5px 10px;
      border-top: 1px solid #f1f5f9;
    }
    @media (max-width: 480px) {
      :host { right: 12px; bottom: 12px; }
      .panel { width: calc(100vw - 24px); height: 75vh; }
    }
  `;

  const container = document.createElement('div');
  shadow.appendChild(style);
  shadow.appendChild(container);

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatRichText(str) {
    // 僅允許簡單的 **粗體** 渲染，先做 HTML 跳脫確保無 XSS 風險
    return escapeHtml(str).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function scrollToAssessmentForm() {
    const target = document.querySelector(CONFIG.formSelector);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstInput = target.querySelector('input, select, textarea');
      if (firstInput) setTimeout(() => firstInput.focus(), 450);
    }
  }

  function render() {
    const t = I18N[state.lang];
    const isLive = Boolean(CONFIG.workerUrl);

    container.innerHTML = `
      <div class="panel ${state.isOpen ? 'open' : ''}" role="dialog" aria-label="${escapeHtml(t.title)}">
        <div class="header">
          <div class="header-profile">
            <span class="avatar-wrap" id="bc-header-avatar-wrap">
              <img src="./assets/ai-advisor-avatar.jpg" alt="Jennifer - Fraser Peak Advisor" class="header-avatar" />
              <span class="launcher-dot"></span>
            </span>
            <div>
              <div class="header-title">${escapeHtml(t.title)}</div>
              <div class="header-sub" id="bc-header-sub">${escapeHtml(isLive ? t.subtitleLive : t.subtitleLocal)}</div>
            </div>
          </div>
          <div class="header-actions">
            <button type="button" class="close-btn" id="bc-close-btn" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="messages" id="bc-messages"></div>
        <div class="chips" id="bc-chips"></div>
        <form class="input-area" id="bc-chat-form">
          <input type="text" id="bc-chat-input" placeholder="${escapeHtml(t.placeholder)}" ${state.isSending ? 'disabled' : ''} autocomplete="off" />
          <button type="submit" class="send-btn" ${state.isSending ? 'disabled' : ''}>${escapeHtml(t.send)}</button>
        </form>
        <div class="footer-note">${escapeHtml(t.disclaimer)}</div>
      </div>
      <button type="button" class="launcher" id="bc-launcher" style="display:${state.isOpen ? 'none' : 'flex'}">
        <span class="avatar-wrap">
          <img src="./assets/ai-advisor-avatar.jpg" alt="Jennifer - Fraser Peak Advisor" class="launcher-avatar" />
          <span class="launcher-dot"></span>
        </span>
        <span>${escapeHtml(t.title)}</span>
      </button>
    `;

    const msgBox = shadow.getElementById('bc-messages');
    state.messages.forEach((m) => {
      const div = document.createElement('div');
      div.className = `msg ${m.role}`;
      div.innerHTML = formatRichText(m.text);
      if (m.role === 'bot' && m.suggestForm) {
        const btnWrap = document.createElement('div');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'form-cta';
        btn.textContent = t.jumpToForm;
        btn.addEventListener('click', scrollToAssessmentForm);
        btnWrap.appendChild(btn);
        div.appendChild(btnWrap);
      }
      msgBox.appendChild(div);
    });
    if (state.isSending) {
      const typingDiv = document.createElement('div');
      typingDiv.className = 'typing-bubble';
      typingDiv.setAttribute('aria-label', t.typingLabel);
      typingDiv.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';
      msgBox.appendChild(typingDiv);
    }
    msgBox.scrollTop = msgBox.scrollHeight;

    const chipsBox = shadow.getElementById('bc-chips');
    t.chips.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = c.label;
      btn.addEventListener('click', () => handleSend(c.query));
      chipsBox.appendChild(btn);
    });

    shadow.getElementById('bc-launcher').addEventListener('click', () => {
      state.isOpen = true;
      render();
      const input = shadow.getElementById('bc-chat-input');
      if (input) input.focus();
    });

    shadow.getElementById('bc-close-btn').addEventListener('click', () => {
      state.isOpen = false;
      render();
    });

    shadow.getElementById('bc-chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = shadow.getElementById('bc-chat-input');
      const val = (input.value || '').trim();
      if (!val || state.isSending) return;
      input.value = '';
      handleSend(val);
    });
  }

  async function handleSend(text) {
    state.messages.push({ role: 'user', text });
    state.isSending = true;
    render();

    const startedAt = Date.now();
    let replyText = '';
    let suggestForm = false;

    if (CONFIG.workerUrl) {
      try {
        const res = await fetch(`${CONFIG.workerUrl}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            lang: state.lang,
            history: state.history.slice(-6)
          })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        replyText = data.reply || '';
        suggestForm = Boolean(data.suggestForm);
      } catch (_) {
        // 網路異常或免費額度超限時自動降級到本地安全規則知識庫
        const local = getLocalReply(text, state.lang);
        replyText = local.text;
        suggestForm = local.suggestForm;
      }
    } else {
      const local = getLocalReply(text, state.lang);
      replyText = local.text;
      suggestForm = local.suggestForm;
    }

    const elapsed = Date.now() - startedAt;
    if (elapsed < 450) {
      await new Promise((r) => setTimeout(r, 450 - elapsed));
    }

    state.history.push({ role: 'user', content: text });
    state.history.push({ role: 'assistant', content: replyText });

    const botMsg = { role: 'bot', text: '', suggestForm: false };
    state.messages.push(botMsg);
    state.isSending = false;
    state.isSpeaking = true;
    render();

    const msgBox = shadow.getElementById('bc-messages');
    const msgNodes = msgBox ? msgBox.querySelectorAll('.msg.bot') : [];
    const targetNode = msgNodes.length ? msgNodes[msgNodes.length - 1] : null;

    if (!targetNode || !replyText) {
      botMsg.text = replyText;
      botMsg.suggestForm = suggestForm;
      state.isSpeaking = false;
      render();
      return;
    }

    let cursor = 0;
    const step = replyText.length > 180 ? 4 : 2;
    const timer = setInterval(() => {
      cursor = Math.min(replyText.length, cursor + step);
      botMsg.text = replyText.slice(0, cursor);
      targetNode.innerHTML = formatRichText(botMsg.text);
      if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

      if (cursor >= replyText.length) {
        clearInterval(timer);
        botMsg.suggestForm = suggestForm;
        state.isSpeaking = false;
        const subEl = shadow.getElementById('bc-header-sub');
        if (subEl) {
          const tNow = I18N[state.lang];
          subEl.textContent = Boolean(CONFIG.workerUrl) ? tNow.subtitleLive : tNow.subtitleLocal;
        }
        if (suggestForm) {
          const btnWrap = document.createElement('div');
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'form-cta';
          btn.textContent = I18N[state.lang].jumpToForm;
          btn.addEventListener('click', scrollToAssessmentForm);
          btnWrap.appendChild(btn);
          targetNode.appendChild(btnWrap);
          if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
        }
        const input = shadow.getElementById('bc-chat-input');
        if (input && state.isOpen) input.focus();
      }
    }, 18);
  }

  // 監聽主站若切換語言（透過自訂事件或 html[lang] 屬性變動），自動同步 Widget 語系
  const observer = new MutationObserver(() => {
    const docLang = (document.documentElement.lang || '').toLowerCase();
    const nextLang = docLang.startsWith('zh') ? 'zh-TW' : 'en';
    if (nextLang !== state.lang) {
      state.lang = nextLang;
      initMessages();
      render();
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (document.body) {
    document.body.appendChild(host);
    render();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.appendChild(host);
      render();
    });
  }
})();
