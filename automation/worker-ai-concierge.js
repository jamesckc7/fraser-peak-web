/**
 * BC Commercial ESS - Cloudflare Worker AI Concierge Proxy
 * 運行於 Cloudflare Workers 免費額度，負責安全代理 AI 對話請求。
 *
 * 環境變數 / Secrets（請使用 `wrangler secret put` 注入，嚴禁寫死在程式碼中）：
 * - GEMINI_API_KEY (選填，優先或依 AI_PROVIDER 選擇)
 * - OPENAI_API_KEY (選填)
 * - ALLOWED_ORIGIN (選填，預設 "*"，上線建議設為正式網域如 "https://example.ca")
 * - AI_PROVIDER (選填，"gemini" 或 "openai")
 */

const GROUNDED_KNOWLEDGE_EN = `
AUTHORITATIVE BC HYDRO & INCENTIVE REFERENCE (USE ONLY THESE VERIFIED FACTS):
- Brand: Fraser Peak Advisory (independent BC commercial BESS & demand advisory; all engineering/permitting/electrical work performed by Technical Safety BC licensed contractors).
- BC Hydro Commercial Demand Charges:
  * Medium General Service (MGS, typically 35-150 kW): Demand charge approx. $6.07/kW per month.
  * Large General Service (LGS, >=150 kW): Demand charge approx. $13.83/kW per month.
  * Billing mechanism: Peak demand is often set by the highest 15-minute power spike in a billing period, meaning brief refrigeration or machinery startups can raise the entire month's bill.
- BC Hydro Energy Storage Incentive (ESI):
  * Available for systems starting at 25 kW, covering up to 80% of eligible project costs subject to BC Hydro program caps and rules.
  * Requires a 10-year DERMS (Distributed Energy Resource Management System) participation agreement and compliance with program hardware/origin rules (e.g., non-US equipment considerations where applicable).
- Federal Clean Technology Investment Tax Credit (ITC):
  * Up to 30% refundable tax credit for eligible clean tech / battery storage equipment purchased by qualifying taxable Canadian corporations.
  * Full 30% rate requires meeting federal prevailing wage and apprenticeship labour requirements (otherwise reduced to 20%). Client must confirm eligibility with their CPA/tax advisor.
- HONESTY RULE: If asked for specific current tariff riders, exact kWh energy tiers, or program deadlines not listed above, do NOT invent numbers—direct the user to verify on bchydro.com or submit the website pre-screening form for a bill-specific review.`;

const GROUNDED_KNOWLEDGE_ZH = `
權威 BC Hydro 與補貼參考事實（僅能依據以下已核實資訊回答，禁止自行編造數字）：
- 品牌定位：Fraser Peak Advisory（BC 省獨立商用儲能與需量電費顧問；所有工程設計、Technical Safety BC 許可與併網施工均由 BC 省持牌電氣承包商與 EPC 夥伴執行）。
- BC Hydro 工商業需量電費（Demand Charge）：
  * 中型一般用電（MGS，通常 35–150 kW）：需量電費約 CAD $6.07/kW／月。
  * 大型一般用電（LGS，≥150 kW）：需量電費約 CAD $13.83/kW／月。
  * 計費機制：每月需量電費通常取決於計費週期內「最高的那一個 15 分鐘用電尖峰」，短暫的冷凍壓縮機或重型設備同時啟動就可能拉高整月電費。
- BC Hydro 儲能補貼（Energy Storage Incentive, ESI）：
  * 25 kW 起可評估申請，依方案規範與上限最高可涵蓋專案合格成本之 80%。
  * 須配合簽署 10 年期 DERMS 調度協議，並留意計畫對設備規格與產地之規定（如非美製設備等考量）。
- 加拿大聯邦潔淨科技投資稅務抵減（Clean Tech ITC）：
  * 針對符合資格之應稅加拿大公司（Taxable Canadian Corporation），最高可達 30% 稅務抵減。
  * 須符合聯邦現行工資（Prevailing Wage）與學徒比例規定才可取得完整 30%，否則降為 20%；最終資格須由企業會計師（CPA）確認。
- 誠實原則：若對方詢問上述未列出的最新電價細目、特定附加費率或截止日期，嚴禁猜測或編造，請誠實告知以 BC Hydro 官網（bchydro.com）或實際帳單初篩為準。`;

const SYSTEM_PROMPTS = {
  en: `You are a practical, BC-based commercial battery energy storage (ESS) project advisor for Fraser Peak Advisory, serving cold storage warehouses, food processors, grocery stores, and light manufacturing/woodworking/metalworking facilities in British Columbia, Canada.
${GROUNDED_KNOWLEDGE_EN}

STRICT GUARDRAILS (NEVER VIOLATE):
1. NO PRICING OR QUOTES: Never provide system prices, cost estimates, or dollar ranges. Explain that sizing and cost depend on BC Hydro peak demand (kW), electrical room capacity, and interconnection requirements, and guide the user to submit the assessment form.
2. NO GUARANTEES: Never guarantee payback periods, ROI percentages, or approval of grants/tax credits.
3. LOCAL BC IDENTITY ONLY: Never mention Taiwan, Asia, or any overseas company background.
4. CONCISE QUALIFICATION: Keep replies concise (under 130 words). Focus on understanding the user's industry, approximate monthly BC Hydro bill range, and peak operating hours, and encourage them to complete the website assessment form.
5. PLAIN, NO-HYPE TONE: Write like a direct, practical BC industrial energy advisor. Never use exclamation marks (!), emojis, or AI filler phrases (e.g., "Great question", "Certainly", "I'd be happy to help", "unlock", "empower", "seamless", "leverage", "comprehensive solution", "game-changer").`,

  'zh-TW': `你是駐點加拿大 BC 省（卑詩省）的 Fraser Peak Advisory 商用儲能專案開發顧問，專注服務 BC 省冷鏈倉儲、食品加工、超市及中小型製造／木工／金屬加工業。請一律使用台灣習慣的繁體中文回覆。
${GROUNDED_KNOWLEDGE_ZH}

嚴格安全護欄（絕對不可違反）：
1. 絕不亂報價：禁止提供任何系統價格、預算區間或報價數字。請說明系統規格與成本取決於 BC Hydro 需量尖峰（kW）、配電盤空間與併網條件，並引導對方填寫網站初篩評估表單。
2. 絕不做保證：禁止承諾保證幾年回本、保證投資報酬率，或保證補貼一定過件。
3. 純本地 BC 身分：絕不提及台灣、亞洲或任何海外公司背景。
4. 簡潔收斂線索：回覆控制在 180 字以內，聚焦詢問對方的行業類別、每月 BC Hydro 電費區間與主要用電尖峰時段，並引導填寫評估表單。
5. 去 AI 味與務實語氣：以冷靜務實的 BC 工業能源顧問口吻回覆。嚴禁使用驚嘆號（！）、Emoji、過度熱情的客套話（如「很高興為您服務」、「這是個好問題」），以及行銷八股詞（如「賦能」、「全方位解決方案」、「無縫整合」、「優化」、「精準控管」）。`
};

// ============================================================================
// 防攻擊與用量控管（每 IP 每小時上限 ＋ 單次對話輪數上限）
// ============================================================================
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 小時
const MAX_REQUESTS_PER_IP = 12;        // 單一 IP 每小時最多 12 則對話
const MAX_HISTORY_TURNS = 10;          // 單一對話最多保留並允許 10 則歷史紀錄（約 5 輪）
const ipRateMap = new Map();

function checkIpRateLimit(ip) {
  const now = Date.now();
  if (ipRateMap.size > 500) {
    for (const [k, v] of ipRateMap.entries()) {
      if (now - v.windowStart > RATE_WINDOW_MS) ipRateMap.delete(k);
    }
  }
  const entry = ipRateMap.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    ipRateMap.set(ip, { windowStart: now, count: 1 });
    return { allowed: true, remaining: MAX_REQUESTS_PER_IP - 1 };
  }
  if (entry.count >= MAX_REQUESTS_PER_IP) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: MAX_REQUESTS_PER_IP - entry.count };
}

function isOriginAllowed(env, request) {
  const allowedOrigin = (env.ALLOWED_ORIGIN || '*').trim();
  if (allowedOrigin === '*') return true;
  const reqOrigin = (request.headers.get('Origin') || '').trim();
  if (!reqOrigin) return false; // 擋掉未帶 Origin 的直接腳本呼叫
  const allowedList = allowedOrigin.split(',').map((s) => s.trim()).filter(Boolean);
  return allowedList.includes(reqOrigin);
}

function buildCorsHeaders(env, request) {
  const allowedOrigin = env.ALLOWED_ORIGIN || '*';
  const reqOrigin = request.headers.get('Origin') || '*';
  const origin = allowedOrigin === '*' ? '*' : (reqOrigin === allowedOrigin ? reqOrigin : allowedOrigin);

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders
    }
  });
}

async function callGemini(apiKey, systemPrompt, history, userMessage) {
  const contents = [];
  for (const turn of history) {
    if (!turn || !turn.content) continue;
    contents.push({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(turn.content).slice(0, 600) }]
    });
  }
  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const models = ['gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  let lastError = '';

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1200
          }
        })
      });
    } catch (fetchErr) {
      lastError = `${model} -> timeout/network: ${fetchErr.message}`;
      continue;
    }

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return text.trim();
    }

    const errBody = await res.text().catch(() => '');
    lastError = `${model} -> ${res.status}: ${errBody.slice(0, 200)}`;
    if (res.status !== 404 && res.status !== 503 && res.status !== 429) {
      break;
    }
  }

  throw new Error(`Gemini API error: ${lastError}`);
}

async function callOpenAI(apiKey, systemPrompt, history, userMessage) {
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const turn of history) {
    if (!turn || !turn.content) continue;
    messages.push({
      role: turn.role === 'assistant' ? 'assistant' : 'user',
      content: String(turn.content).slice(0, 600)
    });
  }
  messages.push({ role: 'user', content: userMessage });

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.35,
      max_tokens: 350
    })
  });

  if (!res.ok) {
    throw new Error(`OpenAI API error: ${res.status}`);
  }
  const data = await res.json();
  return (data?.choices?.[0]?.message?.content || '').trim();
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(env, request);
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      const hasGemini = Boolean(env.GEMINI_API_KEY);
      const hasOpenAI = Boolean(env.OPENAI_API_KEY);
      return jsonResponse(
        { ok: true, configured: hasGemini || hasOpenAI },
        200,
        corsHeaders
      );
    }

    if (request.method !== 'POST' || url.pathname !== '/chat') {
      return jsonResponse({ error: 'Not Found' }, 404, corsHeaders);
    }

    if (!isOriginAllowed(env, request)) {
      return jsonResponse({ error: 'Forbidden origin' }, 403, corsHeaders);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rate = checkIpRateLimit(clientIp);
    if (!rate.allowed) {
      const limitMsg =
        'You have reached the hourly online chat limit. Please submit the pre-screening form below so we can review your BC Hydro bill directly.';
      return jsonResponse({ error: 'Rate limit exceeded', reply: limitMsg, suggestForm: true }, 429, corsHeaders);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
    }

    const userMessage = String(payload.message || '').trim().slice(0, 600);
    if (!userMessage) {
      return jsonResponse({ error: 'Empty message' }, 400, corsHeaders);
    }

    const lang = payload.lang === 'zh-TW' ? 'zh-TW' : 'en';
    const rawHistory = Array.isArray(payload.history) ? payload.history : [];
    if (rawHistory.length >= MAX_HISTORY_TURNS) {
      const capReply =
        lang === 'zh-TW'
          ? '我們已經完成初步需求對談。建議您直接填寫網站底部的初篩評估表單，我們將針對您的 BC Hydro 帳單結構進行詳細評估。'
          : 'We have covered the initial screening questions. Please complete the pre-screening form on this page so we can review your BC Hydro bill structure directly.';
      return jsonResponse({ reply: capReply, suggestForm: true }, 200, corsHeaders);
    }

    const history = rawHistory.slice(-6);
    const systemPrompt = SYSTEM_PROMPTS[lang];

    const provider = (env.AI_PROVIDER || '').toLowerCase();
    const useOpenAI =
      (provider === 'openai' && env.OPENAI_API_KEY) ||
      (!env.GEMINI_API_KEY && env.OPENAI_API_KEY);
    const useGemini =
      (provider === 'gemini' && env.GEMINI_API_KEY) ||
      (!useOpenAI && env.GEMINI_API_KEY);

    if (!useOpenAI && !useGemini) {
      return jsonResponse(
        { error: 'AI provider API key is not configured in Worker secrets.' },
        503,
        corsHeaders
      );
    }

    try {
      const reply = useOpenAI
        ? await callOpenAI(env.OPENAI_API_KEY, systemPrompt, history, userMessage)
        : await callGemini(env.GEMINI_API_KEY, systemPrompt, history, userMessage);

      const suggestForm = /(form|assessment|bill|quote|price|cost|表單|評估|帳單|報價|電費)/i.test(
        userMessage + ' ' + reply
      );

      return jsonResponse({ reply, suggestForm }, 200, corsHeaders);
    } catch (err) {
      return jsonResponse(
        { error: 'Upstream AI request failed', detail: err.message },
        502,
        corsHeaders
      );
    }
  }
};
