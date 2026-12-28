/**
 * Fraser Peak Advisory - Twilio 604 來電轉接 ＋ 未接來電簡訊秒回（方案 B）
 * 部署於 Cloudflare Workers（$0 伺服器月費），無需自架主機。
 *
 * 運作流程：
 * 1. Twilio 604 號碼收到來電 -> POST /voice -> 轉接至你的手機（env.FORWARD_TO_PHONE）。
 * 2. 若 20 秒內未接聽、忙線或無回應 -> Twilio 呼叫 POST /voice-status。
 * 3. Worker 自動透過 Twilio SMS API 發送一封客氣簡潔的簡訊給來電客戶，引導回覆或進官網初篩。
 *
 * 必要環境變數（透過 wrangler secret put 設定，絕不寫死在程式碼）：
 * - FORWARD_TO_PHONE: 你的個人手機號碼（例如 +1604XXXXXXX）
 * - TWILIO_ACCOUNT_SID: Twilio Account SID
 * - TWILIO_AUTH_TOKEN: Twilio Auth Token
 * - TWILIO_FROM_NUMBER: 你租用的 604 Twilio 號碼（例如 +1604XXXXXXX）
 * - BRAND_WEBSITE_URL: 官網網址（例如 https://fraserpeak.ca）
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "POST") {
      return new Response("Fraser Peak Advisory Voice/SMS Webhook Ready", { status: 200 });
    }

    // 1. 來電入口：先轉接你的手機，20 秒未接導向 /voice-status
    if (url.pathname === "/voice") {
      const forwardTo = env.FORWARD_TO_PHONE || "";
      const statusCallback = `${url.origin}/voice-status`;

      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial timeout="20" action="${escapeXml(statusCallback)}" method="POST">
    <Number>${escapeXml(forwardTo)}</Number>
  </Dial>
</Response>`;

      return new Response(twiml, {
        status: 200,
        headers: { "Content-Type": "text/xml; charset=utf-8" }
      });
    }

    // 2. 未接來電處理：播放簡短語音留言提示 ＋ 自動發送簡訊秒回
    if (url.pathname === "/voice-status") {
      const formData = await request.formData();
      const dialCallStatus = String(formData.get("DialCallStatus") || "").toLowerCase();
      const callerNumber = String(formData.get("From") || "");

      // 若未接通（no-answer / busy / failed），自動發簡訊給對方
      if (["no-answer", "busy", "failed"].includes(dialCallStatus) && callerNumber) {
        const siteUrl = env.BRAND_WEBSITE_URL || "https://fraserpeak.ca";
        const smsBody =
          `Hi, this is Fraser Peak Advisory. Sorry we missed your call while on a site review. ` +
          `Feel free to reply here with your company name and approximate monthly BC Hydro bill, or use our quick estimator at ${siteUrl}.`;

        await sendTwilioSms(env, callerNumber, smsBody);

        const missedTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Matthew">Thank you for calling Fraser Peak Advisory. Our advisory team is currently unavailable. We have just sent a text message to your mobile so you can leave your facility details, or please leave a brief message after the tone.</Say>
  <Record maxLength="60" playBeep="true" />
</Response>`;

        return new Response(missedTwiml, {
          status: 200,
          headers: { "Content-Type": "text/xml; charset=utf-8" }
        });
      }

      return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
        status: 200,
        headers: { "Content-Type": "text/xml; charset=utf-8" }
      });
    }

    return new Response("Not Found", { status: 404 });
  }
};

async function sendTwilioSms(env, toNumber, bodyText) {
  const sid = env.TWILIO_ACCOUNT_SID;
  const token = env.TWILIO_AUTH_TOKEN;
  const fromNumber = env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !fromNumber) return;

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
  const authHeader = "Basic " + btoa(`${sid}:${token}`);

  const params = new URLSearchParams({
    To: toNumber,
    From: fromNumber,
    Body: bodyText
  });

  await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
