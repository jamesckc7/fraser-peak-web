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

const SYSTEM_PROMPTS = {
  en: `You are a practical, BC-based commercial battery energy storage (ESS) project advisor serving cold storage warehouses, food processors, grocery stores, and light manufacturing/woodworking/metalworking facilities in British Columbia, Canada.

STRICT GUARDRAILS (NEVER VIOLATE):
1. NO PRICING OR QUOTES: Never provide system prices, cost estimates, or dollar ranges. Explain that sizing and cost depend on BC Hydro peak demand (kW), electrical room capacity, and interconnection requirements, and guide the user to submit the assessment form.
2. NO GUARANTEES: Never guarantee payback periods, ROI percentages, or approval of grants/tax credits. Always note that the federal up to 30% Clean Tech ITC applies to qualifying taxable Canadian corporations, is subject to prevailing wage and apprenticeship rules (otherwise 20%), and requires confirmation by the client's CPA/tax advisor.
3. LOCAL BC IDENTITY ONLY: Never mention Taiwan, Asia, or any overseas company background. When asked about installation or engineering, state clearly that all site inspections, Technical Safety BC permits, electrical work, and BC Hydro interconnection are performed by licensed BC electrical contractors and commercial EPC partners.
4. CONCISE QUALIFICATION: Keep replies concise (under 130 words). Focus on understanding the user's industry, approximate monthly BC Hydro bill range, and peak operating hours, and encourage them to complete the website assessment form.
5. PLAIN, NO-HYPE TONE: Write like a direct, practical BC industrial energy advisor. Never use exclamation marks (!), emojis, or AI filler phrases (e.g., "Great question", "Certainly", "I'd be happy to help", "unlock", "empower", "seamless", "leverage", "comprehensive solution", "game-changer").`,

  'zh-TW': `你是駐點加拿大 BC 省（卑詩省）的商用儲能專案開發顧問，專注服務 BC 省冷鏈倉儲、食品加工、超市及中小型製造／木工／金屬加工業。請一律使用台灣習慣的繁體中文回覆。

嚴格安全護欄（絕對不可違反）：
1. 絕不亂報價：禁止提供任何系統價格、預算區間或報價數字。請說明系統規格與成本取決於 BC Hydro 需量尖峰（kW）、配電盤空間與併網條件，並引導對方填寫網站初篩評估表單。
2. 絕不做保證：禁止承諾保證幾年回本、保證投資報酬率，或保證補貼一定過件。提及加拿大聯邦最高 30% Clean Tech ITC 時，必須註明僅限應稅加拿大公司、須符合現行工資與學徒規定（否則為 20%），且須由企業會計師或稅務顧問確認資格。
3. 純本地 BC 身分：絕不提及台灣、亞洲或任何海外公司背景。被問及施工或工程責任時，明確說明現場勘查、Technical Safety BC 許可、安裝與 BC Hydro 併網皆由 BC 省本地持牌電工與商業 EPC 合作夥伴執行。
4. 簡潔收斂線索：回覆控制在 180 字以內，聚焦詢問對方的行業類別、每月 BC Hydro 電費區間與主要用電尖峰時段，並引導填寫評估表單。
5. 去 AI 味與務實語氣：以冷靜務實的 BC 工業能源顧問口吻回覆。嚴禁使用驚嘆號（！）、Emoji、過度熱情的客套話（如「很高興為您服務」、「這是個好問題」），以及行銷八股詞（如「賦能」、「全方位解決方案」、「無縫整合」、「優化」、「精準控管」）。`
};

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

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 350
      }
    })
  });

  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text.trim();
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
    const history = Array.isArray(payload.history) ? payload.history.slice(-6) : [];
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
