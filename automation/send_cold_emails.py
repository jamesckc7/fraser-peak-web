#!/usr/bin/env python3
"""
BC Commercial ESS - CASL 合規 Cold Email 自動化發送腳本
特色：
1. 強制預設為 --dry-run 安全模式（必須明確加上 --send 才會實際發送）。
2. 內建 CASL（加拿大反垃圾郵件法）基本檢核：強制檢查實體郵寄地址與退訂機制。
3. 支援 Resend API 與 SMTP，所有金鑰與寄件人資訊皆由環境變數讀取（嚴禁寫死）。
4. 支援讀取 sent_log.csv 防止重複寄送，並於每封信之間加入隨機延遲。
"""

import argparse
import csv
import json
import os
import random
import re
import smtplib
import ssl
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
DEFAULT_CSV_PATH = PROJECT_ROOT / "docs" / "research" / "target-prospects-bc.csv"
DEFAULT_LOG_PATH = BASE_DIR / "sent_log.csv"
DEFAULT_ENV_PATH = BASE_DIR / ".env"

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def load_dotenv_file(env_path: Path) -> None:
    """輕量級 .env 載入器（零第三方套件依賴，不覆蓋既有系統環境變數）。"""
    if not env_path.exists():
        return
    with env_path.open("r", encoding="utf-8") as f:
        for raw_line in f:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


def pick_field(row: dict, candidates: list[str], default: str = "") -> str:
    """從 CSV row 中依候選欄位名稱（不分大小寫）取得值。"""
    lower_map = {k.strip().lower(): (v or "").strip() for k, v in row.items() if k}
    for name in candidates:
        val = lower_map.get(name.lower(), "")
        if val:
            return val
    return default


def load_sent_emails(log_path: Path) -> set[str]:
    """讀取 sent_log.csv，回傳已成功發送（SENT）的 Email 集合。"""
    sent = set()
    if not log_path.exists():
        return sent
    with log_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            status = (row.get("status") or "").strip().upper()
            email = (row.get("email") or "").strip().lower()
            if status == "SENT" and email:
                sent.add(email)
    return sent


def append_sent_log(
    log_path: Path,
    email: str,
    company: str,
    provider: str,
    status: str,
    detail: str,
) -> None:
    """將發送結果追加寫入 sent_log.csv。"""
    file_exists = log_path.exists()
    with log_path.open("a", encoding="utf-8", newline="") as f:
        fieldnames = ["timestamp_utc", "email", "company", "provider", "status", "detail"]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        if not file_exists:
            writer.writeheader()
        writer.writerow(
            {
                "timestamp_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "email": email,
                "company": company,
                "provider": provider,
                "status": status,
                "detail": detail,
            }
        )


def build_email_content(prospect: dict, sender_cfg: dict) -> tuple[str, str]:
    """組裝符合加拿大商業溝通語氣與 CASL 規範的全英文開發信。"""
    company = prospect["company"] or "your facility"
    contact = prospect["contact_name"]
    city = prospect["city"] or "BC"
    industry = prospect["industry"] or "commercial operations"

    greeting = f"Hi {contact}," if contact else f"Hello {company} team,"
    subject = f"BC Hydro demand charges & battery storage screening for {company}"

    body = (
        f"{greeting}\n\n"
        f"I work with {industry} facilities in {city} and across British Columbia on practical "
        f"ways to manage BC Hydro commercial demand charges and brief power disruptions.\n\n"
        f"For operations with heavy refrigeration or machinery startups, monthly peak kW spikes "
        f"often drive a sizable share of the utility bill. Depending on your load profile and "
        f"site eligibility, commercial battery storage may also be evaluated alongside the federal "
        f"up to 30% Clean Technology Investment Tax Credit (for qualifying taxable Canadian "
        f"corporations meeting labour requirements, subject to your CPA's confirmation).\n\n"
        f"We handle the initial utility bill screening and work directly with licensed BC "
        f"electrical contractors for site inspections, TSBC permits, and BC Hydro interconnection.\n\n"
        f"Would you be open to a brief, no-obligation review of your recent BC Hydro demand profile? "
        f"If helpful, you can simply reply with your approximate monthly bill range or visit our "
        f"assessment page: {sender_cfg['website_url']}\n\n"
        f"Best regards,\n"
        f"{sender_cfg['sender_name']}\n"
        f"{sender_cfg['sender_company']}\n"
        f"{sender_cfg['sender_email']}\n\n"
        f"---\n"
        f"Business Mailing Address: {sender_cfg['physical_address']}\n"
        f"Unsubscribe: If you prefer not to receive future emails from us, please reply with "
        f"\"Unsubscribe\" or email {sender_cfg['unsubscribe_email']} and we will remove your "
        f"address promptly."
    )
    return subject, body


def validate_casl_compliance(body: str, sender_cfg: dict) -> list[str]:
    """CASL 基本合規檢核：確認寄件人資訊、實體地址、有效網址與退訂機制皆存在。"""
    errors = []
    placeholder_tokens = ("[", "]", "YOUR_", "PLACEHOLDER", "REPLACE")
    if not sender_cfg["sender_name"]:
        errors.append("缺少環境變數 SENDER_NAME")
    if not sender_cfg["sender_email"] or not EMAIL_REGEX.match(sender_cfg["sender_email"]):
        errors.append("缺少有效的環境變數 SENDER_EMAIL")
    addr_upper = sender_cfg["physical_address"].upper()
    if not sender_cfg["physical_address"] or any(tok in addr_upper for tok in placeholder_tokens):
        errors.append("缺少真實的加拿大實體郵寄地址 SENDER_PHYSICAL_ADDRESS（不可含占位符，CASL 強制要求）")
    elif sender_cfg["physical_address"] not in body:
        errors.append("信件內文未包含實體郵寄地址（CASL 強制要求）")
    url_lower = sender_cfg["website_url"].lower()
    if (
        not sender_cfg["website_url"]
        or "your-domain.ca" in url_lower
        or any(tok.lower() in url_lower for tok in placeholder_tokens)
    ):
        errors.append("缺少有效的官網網址 WEBSITE_URL（不可使用預設佔位網址 your-domain.ca）")
    if "unsubscribe" not in body.lower():
        errors.append("信件內文未包含明確退訂（Unsubscribe）機制（CASL 強制要求）")
    return errors


def send_via_resend(to_email: str, subject: str, body: str, sender_cfg: dict) -> str:
    """透過 Resend API 發送郵件（金鑰由環境變數 RESEND_API_KEY 讀取）。"""
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("環境變數 RESEND_API_KEY 未設定，無法透過 Resend 發送。")

    from_header = f"{sender_cfg['sender_name']} <{sender_cfg['sender_email']}>"
    payload = {
        "from": from_header,
        "to": [to_email],
        "subject": subject,
        "text": body,
        "reply_to": sender_cfg["sender_email"],
    }
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "bc-ess-cold-mailer/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            resp_data = json.loads(resp.read().decode("utf-8"))
            return resp_data.get("id", "resend-ok")
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Resend HTTP {e.code}: {err_body}") from e


def send_via_smtp(to_email: str, subject: str, body: str, sender_cfg: dict) -> str:
    """透過 SMTP SSL/STARTTLS 發送郵件（帳密由環境變數讀取）。"""
    host = os.environ.get("SMTP_HOST", "").strip()
    port = int(os.environ.get("SMTP_PORT", "587").strip() or "587")
    user = os.environ.get("SMTP_USER", "").strip()
    password = os.environ.get("SMTP_PASSWORD", "").strip()

    if not all([host, user, password]):
        raise RuntimeError("SMTP_HOST / SMTP_USER / SMTP_PASSWORD 環境變數未完整設定。")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{sender_cfg['sender_name']} <{sender_cfg['sender_email']}>"
    msg["To"] = to_email
    msg["Reply-To"] = sender_cfg["sender_email"]
    msg.set_content(body)

    context = ssl.create_default_context()
    if port == 465:
        with smtplib.SMTP_SSL(host, port, context=context, timeout=20) as server:
            server.login(user, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=20) as server:
            server.starttls(context=context)
            server.login(user, password)
            server.send_message(msg)
    return "smtp-ok"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="CASL 合規 BC 商用儲能 Cold Email 自動化發送腳本（預設為安全的 --dry-run 模式）"
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=DEFAULT_CSV_PATH,
        help=f"目標名單 CSV 路徑（預設: {DEFAULT_CSV_PATH}）",
    )
    parser.add_argument(
        "--log",
        type=Path,
        default=DEFAULT_LOG_PATH,
        help=f"發送紀錄檔路徑（預設: {DEFAULT_LOG_PATH}）",
    )
    parser.add_argument(
        "--provider",
        choices=["resend", "smtp"],
        default=os.environ.get("EMAIL_PROVIDER", "resend").lower(),
        help="發信通道：resend 或 smtp（預設讀取 EMAIL_PROVIDER 或 resend）",
    )
    parser.add_argument(
        "--send",
        action="store_true",
        help="明確啟用真實發送模式！未加此旗標一律為 --dry-run 預覽模式。",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=10,
        help="單次執行最多處理筆數（預設 10，保護新網域發信信譽）",
    )
    parser.add_argument(
        "--min-delay",
        type=int,
        default=25,
        help="每封信之間最小隨機延遲秒數（預設 25）",
    )
    parser.add_argument(
        "--max-delay",
        type=int,
        default=60,
        help="每封信之間最大隨機延遲秒數（預設 60）",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="忽略 sent_log.csv 防重複紀錄（不建議於正式發送使用）",
    )
    return parser.parse_args()


def main() -> int:
    load_dotenv_file(DEFAULT_ENV_PATH)
    args = parse_args()

    is_dry_run = not args.send
    mode_label = "DRY-RUN 安全預覽模式（不會寄出任何信件）" if is_dry_run else "LIVE 正式發送模式"
    print(f"=== BC Commercial ESS Cold Mailer | {mode_label} ===")

    if not args.csv.exists():
        print(f"[錯誤] 找不到名單檔案: {args.csv}", file=sys.stderr)
        return 1

    sender_cfg = {
        "sender_name": os.environ.get("SENDER_NAME", "").strip(),
        "sender_company": os.environ.get("SENDER_COMPANY", "Fraser Peak Advisory").strip(),
        "sender_email": os.environ.get("SENDER_EMAIL", "").strip(),
        "physical_address": os.environ.get("SENDER_PHYSICAL_ADDRESS", "").strip(),
        "unsubscribe_email": os.environ.get(
            "UNSUBSCRIBE_EMAIL", os.environ.get("SENDER_EMAIL", "")
        ).strip(),
        "website_url": os.environ.get("WEBSITE_URL", "https://your-domain.ca").strip(),
    }

    already_sent = set() if args.force else load_sent_emails(args.log)

    prospects = []
    with args.csv.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = pick_field(row, ["email", "contact_email", "e-mail", "public_contact_page_or_email"])
            if not email or not EMAIL_REGEX.match(email):
                continue
            if email.lower() in already_sent:
                print(f"[跳過] 已存在於 sent_log.csv: {email}")
                continue
            prospects.append(
                {
                    "email": email,
                    "company": pick_field(row, ["company", "company_name", "business_name"]),
                    "contact_name": pick_field(row, ["contact_name", "contact", "name"]),
                    "city": pick_field(row, ["city", "location"]),
                    "industry": pick_field(row, ["industry", "sector", "category"]),
                }
            )

    if not prospects:
        print("沒有符合條件的待發送名單（可能皆已發送或無有效 Email）。")
        return 0

    targets = prospects[: max(1, args.limit)]
    print(f"待處理名單數量: {len(targets)}（名單總有效筆數: {len(prospects)}，上限: {args.limit}）\n")

    for idx, p in enumerate(targets, start=1):
        subject, body = build_email_content(p, sender_cfg)
        casl_errors = validate_casl_compliance(body, sender_cfg)

        print(f"--- [{idx}/{len(targets)}] {p['company']} <{p['email']}> ---")
        print(f"Subject: {subject}")

        if casl_errors:
            print(f"[CASL 檢核未通過] 阻擋發送: {'; '.join(casl_errors)}")
            if not is_dry_run:
                append_sent_log(
                    args.log, p["email"], p["company"], args.provider, "BLOCKED_CASL", "; ".join(casl_errors)
                )
            continue

        print("[CASL 檢核通過] 已包含實體地址與退訂指示。")

        if is_dry_run:
            print("[DRY-RUN] 預覽內容前 3 行：")
            for line in body.splitlines()[:3]:
                print(f"  > {line}")
            print()
            continue

        # 正式發送
        try:
            if args.provider == "smtp":
                msg_id = send_via_smtp(p["email"], subject, body, sender_cfg)
            else:
                msg_id = send_via_resend(p["email"], subject, body, sender_cfg)
            print(f"[SENT] 成功寄出 (ID: {msg_id})")
            append_sent_log(args.log, p["email"], p["company"], args.provider, "SENT", msg_id)
        except Exception as exc:
            print(f"[ERROR] 發送失敗: {exc}", file=sys.stderr)
            append_sent_log(args.log, p["email"], p["company"], args.provider, "FAILED", str(exc))

        # 若非最後一封，加入隨機延遲
        if idx < len(targets):
            low = min(args.min_delay, args.max_delay)
            high = max(args.min_delay, args.max_delay)
            delay = random.randint(low, high)
            print(f"等待 {delay} 秒後繼續下一封...\n")
            time.sleep(delay)

    print("=== 執行結束 ===")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
