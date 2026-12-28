/**
 * Fraser Peak Advisory - 雙語語系與品牌設定檔 (EN / 繁體中文)
 * 集中管理品牌名稱與全站文案，方便一鍵替換品牌與維護翻譯。
 */

window.SITE_BRAND = {
  name: "Fraser Peak Advisory",
  shortName: "Fraser Peak",
  region: "British Columbia, Canada",
  phone: "(604) 555-0190",
  email: ""
};

window.I18N_DICTIONARY = {
  en: {
    meta: {
      title: "{brand} | BC Commercial Energy Storage & Demand Advisory",
      description: "Independent commercial battery energy storage advisory for BC cold storage, food processing, and light manufacturing. BC Hydro demand charge analysis and Federal Clean Tech ITC pre-screening."
    },
    utility: {
      region: "Serving Metro Vancouver, Fraser Valley & BC",
      phoneLabel: "Call:"
    },
    nav: {
      overview: "Sectors",
      calculator: "Estimator",
      process: "Workflow",
      contact: "Pre-Screening",
      langToggle: "繁體中文",
      menuLabel: "Toggle navigation menu"
    },
    hero: {
      eyebrow: "BRITISH COLUMBIA COMMERCIAL & INDUSTRIAL ENERGY ADVISORY",
      title: "Understand Your BC Hydro Bill—You May Be Overpaying Every Month.",
      subtitle: "For most BC cold storage and manufacturing plants, a major share of the monthly bill isn't total power used—it's a single 15-minute peak demand spike. We audit your tariff structure and evaluate battery storage with federal incentives.",
      ctaPrimary: "Run Demand & ITC Estimator",
      ctaSecondary: "Request Bill Pre-Screening",
      stat1Label: "Tariff Focus",
      stat1Value: "BC Hydro MGS / LGS",
      stat2Label: "Federal Reference",
      stat2Value: "Up to 30% Clean Tech ITC",
      stat3Label: "Field Execution",
      stat3Value: "Licensed BC EPC Partners"
    },
    trust: {
      item1Title: "BC Hydro MGS / LGS",
      item1Sub: "Tariff Audits",
      item2Title: "BC Hydro ESI",
      item2Sub: "Pre-Approval Support",
      item3Title: "Up to 30%",
      item3Sub: "Federal Clean Tech ITC Reference",
      item4Title: "Technical Safety BC",
      item4Sub: "Licensed EPC Partners"
    },
    sectors: {
      eyebrow: "CORE FACILITY PROFILES",
      title: "Built for High-Load, Continuity-Critical Operations",
      subtitle: "Commercial facilities in BC face steep demand spikes and costly outage disruptions. We model storage sizing around your actual load profile.",
      card1Tag: "01 / COLD CHAIN",
      card1Title: "Cold Storage & Food Processing",
      card1Desc: "Compressor startup surges drive monthly peak kW charges, while even brief grid outages threaten inventory integrity and food safety compliance.",
      card1Point: "Peak shaving + refrigeration backup readiness",
      card2Tag: "02 / INDUSTRIAL",
      card2Title: "Small Manufacturing & Woodwork",
      card2Desc: "CNC routers, dust collectors, and heavy motors create sharp 15-minute demand intervals that inflate BC Hydro bills year-round.",
      card2Point: "Load leveling + machinery downtime protection",
      card3Tag: "03 / COMMERCIAL RETAIL",
      card3Title: "Supermarkets & Specialty Retail",
      card3Desc: "Continuous HVAC, display refrigeration, and lighting loads leave thin operating margins exposed to utility rate escalations.",
      card3Point: "Demand cap management + POS/cooler continuity"
    },
    calc: {
      eyebrow: "INTERACTIVE FEASIBILITY MODEL",
      title: "BC Hydro Demand & Outage Risk Estimator",
      subtitle: "Select your facility type and enter baseline billing figures to preview potential annual optimization ranges and federal tax credit reference.",
      industryLabel: "Facility Sector",
      industryOptions: {
        cold_storage: "Cold Storage & Food Processing",
        manufacturing: "Small Manufacturing & Woodwork",
        supermarket: "Supermarket & Retail"
      },
      billLabel: "Average Monthly Electricity Bill (CAD)",
      billHint: "Typical range: $2,500 – $50,000+ CAD / month",
      demandLabel: "Estimated Peak Power Demand (kW)",
      demandHint: "Check your BC Hydro bill for 'Demand (kW)' or select a rough estimate",
      demandPresets: {
        custom: "Custom",
        small: "~75 kW (Small Facility)",
        medium: "~180 kW (Mid-Size Plant)",
        large: "~400 kW (Large Cold Storage)"
      },
      outputHeader: "Preliminary Advisory Estimate",
      optRangeLabel: "Estimated Annual Demand Charge Reduction Range",
      howToTitle: "How to use this estimate:",
      howToStep1: "Check your latest BC Hydro bill for the line labeled \"Billed Demand (kW)\".",
      howToStep2: "Click below to carry your monthly bill range directly into our pre-screening form.",
      howToStep3: "We review your 12-month tariff pattern and Clean Tech ITC fit before any site walk.",
      itcLabel: "Federal Clean Tech ITC Reference",
      itcValue: "Up to 30%",
      itcSub: "Refundable tax credit for taxable Canadian corporations; requires CRA prevailing wage & apprenticeship compliance (otherwise 20%).",
      outageLabel: "Operational Continuity Value",
      outageNotes: {
        cold_storage: "High Spoilage Risk: Dedicated battery backup bridges short-to-medium outages for compressors and controls, helping prevent six-figure perishable inventory loss.",
        manufacturing: "Downtime Protection: Stabilizes power quality and prevents abrupt mid-cycle CNC or motor stops that cause scrap material and restart delays.",
        supermarket: "Margin & Asset Protection: Keeps critical refrigerated cases, point-of-sale systems, and security lighting online during local feeder disturbances."
      },
      disclaimerTitle: "Preliminary Model Disclaimer:",
      disclaimerText: "Figures shown are directional estimates for initial screening only—not a guaranteed savings quote or financial advice. Actual demand reduction, system sizing, and federal/provincial incentive eligibility must be verified using 12 consecutive months of BC Hydro billing/interval data and an on-site assessment by a BC-licensed electrical contractor or P.Eng.",
      ctaFromCalc: "Submit Bill Range for Detailed Review"
    },
    process: {
      eyebrow: "EXECUTION WORKFLOW",
      title: "Transparent Analysis. Licensed Local Execution.",
      subtitle: "We focus strictly on objective tariff modeling and project development—never inflated projections. All engineering, permitting, and installation are performed by licensed BC partners.",
      step1Num: "01",
      step1Title: "12-Month Tariff & Interval Audit",
      step1Desc: "We review your historical BC Hydro bills (MGS / LGS) to separate fixed energy usage from avoidable peak demand spikes.",
      step2Num: "02",
      step2Title: "Storage Sizing & ITC Pre-Screening",
      step2Desc: "Model right-sized commercial battery capacity and map preliminary eligibility for Canada's Clean Technology ITC (up to 30%) and BC programs.",
      step3Num: "03",
      step3Title: "Licensed BC EPC Site Walk",
      step3Desc: "Coordinate directly with Technical Safety BC licensed electrical contractors for switchgear inspection, interconnection review, and firm turnkey pricing.",
      step4Num: "04",
      step4Title: "Commissioning & Demand Control",
      step4Desc: "System commissioning with automated peak-shaving dispatch tuned to your facility's operating shifts and utility billing cycle."
    },
    form: {
      eyebrow: "PROJECT INTAKE",
      title: "Electricity Bill & Incentive Pre-Screening",
      subtitle: "Share your baseline facility profile. We will follow up with a structured checklist to review your BC Hydro tariff and Clean Tech ITC fit.",
      companyLabel: "Company / Facility Name",
      companyPlaceholder: "e.g., Fraser Valley Cold Storage Ltd.",
      industryLabel: "Industry Sector",
      industryPlaceholder: "Select industry...",
      billRangeLabel: "Monthly Electricity Bill Range (CAD)",
      billRanges: {
        under_3k: "Under $3,000 / month",
        "3k_8k": "$3,000 – $8,000 / month",
        "8k_20k": "$8,000 – $20,000 / month",
        over_20k: "Over $20,000 / month"
      },
      contactLabel: "Contact Name",
      contactPlaceholder: "Full name & role",
      emailLabel: "Business Email",
      emailPlaceholder: "name@company.ca",
      notesLabel: "Peak Operating Hours / Notes (Optional)",
      notesPlaceholder: "e.g., Refrigeration compressors peak 6 AM – 4 PM, interested in outage backup.",
      consentText: "By submitting, you agree to receive a direct project follow-up from {brand}. We respect Canadian Anti-Spam Legislation (CASL) and never sell or share your contact details.",
      submitBtn: "Request Pre-Screening Assessment",
      submittingBtn: "Submitting...",
      errorRequired: "Please complete all required fields with a valid business email address.",
      successTitle: "Pre-Screening Request Received",
      successMsg: "Thank you. Your facility profile has been recorded for tariff and incentive pre-screening. An advisor will follow up via email.",
      demoTitle: "Local Preview Mode (Form Endpoint Not Configured)",
      demoMsg: "Validation passed! Currently using placeholder endpoint. Configure your free Web3Forms or Formspree ID in app.js (see README.md) to receive live submissions."
    },
    footer: {
      tagline: "Independent Commercial Energy Storage & Tariff Advisory for British Columbia.",
      regionLabel: "Service Region:",
      regionValue: "Lower Mainland, Fraser Valley & Vancouver Island, BC",
      contactLabel: "Advisory Desk:",
      contactAction: "Request Pre-Screening Form →",
      copyright: "© {year} {brand}. All rights reserved.",
      legalNote: "All engineering, permitting, and electrical installations are performed by independent, Technical Safety BC licensed electrical contractors."
    }
  },
  "zh-TW": {
    meta: {
      title: "{brand} | 加拿大 BC 省商用儲能與需量電費顧問",
      description: "專為 BC 省冷鏈倉儲、食品加工與中小型製造業提供獨立商用電池儲能可行性評估、BC Hydro 需量電費分析與聯邦 Clean Tech ITC 補貼初篩。"
    },
    utility: {
      region: "服務大溫哥華、菲沙河谷與 BC 省工業區",
      phoneLabel: "專線："
    },
    nav: {
      overview: "目標產業",
      calculator: "電費試算",
      process: "合作流程",
      contact: "資格初篩",
      langToggle: "EN",
      menuLabel: "切換導覽選單"
    },
    hero: {
      eyebrow: "加拿大 BC 省工商業能源與需量電費顧問",
      title: "看懂你的 BC Hydro 帳單：你每個月可能正多付一筆可避免的電費。",
      subtitle: "多數工廠與冷鏈倉儲的帳單裡，有很大一塊不是「用了多少度電」，而是短短 15 分鐘尖峰跳出來的「需量電費」。我們協助 BC 省企業拆解帳單結構，評估商用儲能與聯邦補貼的可行性。",
      ctaPrimary: "立即試算電費與補貼",
      ctaSecondary: "申請電費資格初篩",
      stat1Label: "電價分析重點",
      stat1Value: "BC Hydro MGS / LGS 需量費率",
      stat2Label: "聯邦稅務抵免參考",
      stat2Value: "Clean Tech ITC 最高 30%",
      stat3Label: "現場施工執行",
      stat3Value: "BC 本地持牌 EPC 合作"
    },
    trust: {
      item1Title: "BC Hydro MGS / LGS",
      item1Sub: "電價結構盤點",
      item2Title: "BC Hydro ESI",
      item2Sub: "事前核准流程協助",
      item3Title: "最高 30%",
      item3Sub: "聯邦 Clean Tech ITC 參考",
      item4Title: "Technical Safety BC",
      item4Sub: "持牌電工與 EPC 合作"
    },
    sectors: {
      eyebrow: "核心服務產業",
      title: "專為高負載、無法承受斷電風險的設施設計",
      subtitle: "BC 省工商業用戶常面臨突發性尖峰需量電費與饋線停電衝擊。我們依據您的實際負載曲線進行儲能容量評估。",
      card1Tag: "01 / 冷鏈物流",
      card1Title: "冷鏈倉儲與食品加工",
      card1Desc: "壓縮機啟動電流推高每月尖峰 kW 需量費；一旦發生短暫停電，即可能威脅生鮮庫存品質與食品安全合規。",
      card1Point: "尖峰削峰 ＋ 冷凍機組備援防護",
      card2Tag: "02 / 工業製造",
      card2Title: "小型製造、金屬與木工加工",
      card2Desc: "CNC 機台、集塵設備與重型馬達造成的 15 分鐘尖峰負載，往往讓整年度 BC Hydro 電費居高不下。",
      card2Point: "負載平抑 ＋ 產線停機損耗防護",
      card3Tag: "03 / 商業零售",
      card3Title: "生鮮超市與大型零售門市",
      card3Desc: "全天候空調、冷藏展示櫃與照明使營運利潤極易受電價調漲與區域供電不穩影響。",
      card3Point: "需量上限控管 ＋ 收銀與冷藏不斷電"
    },
    calc: {
      eyebrow: "互動式可行性模型",
      title: "BC Hydro 需量電費與停電風險試算器",
      subtitle: "選擇您的產業類別並輸入基本電費與尖峰需量，即時預覽可評估的年度需量電費降幅區間與聯邦稅務抵免參考比例。",
      industryLabel: "產業類別",
      industryOptions: {
        cold_storage: "冷鏈倉儲與食品加工",
        manufacturing: "小型製造、金屬與木工加工",
        supermarket: "生鮮超市與商業零售"
      },
      billLabel: "目前平均月電費（CAD 加幣）",
      billHint: "常見區間：CAD $2,500 – $50,000+ / 月",
      demandLabel: "尖峰電力需求估計（kW）",
      demandHint: "可參考 BC Hydro 帳單上的 Demand (kW) 或選擇估計規模",
      demandPresets: {
        custom: "自訂數值",
        small: "約 75 kW（小型廠房）",
        medium: "約 180 kW（中型廠房）",
        large: "約 400 kW（大型冷鏈）"
      },
      outputHeader: "初步模型評估結果",
      optRangeLabel: "預估年需量電費降幅區間（CAD）",
      howToTitle: "拉完試算後，接下來怎麼用？",
      howToStep1: "打開手邊最新一張 BC Hydro 帳單，核對「Billed Demand (kW)」這一行數字。",
      howToStep2: "點下方按鈕，系統會自動把你剛才拉的月電費區間帶入初篩表單。",
      howToStep3: "我們先為您核對 12 個月費率結構與 Clean Tech ITC 條件，再決定是否安排現場勘查。",
      itcLabel: "聯邦 Clean Tech ITC 抵免參考比例",
      itcValue: "最高 30%",
      itcSub: "僅限應稅加拿大公司，且須符合 CRA 現行工資與學徒規定（未符合時為 20%）。",
      outageLabel: "停電備援營運價值提示",
      outageNotes: {
        cold_storage: "高貨損風險提示：專用儲能備援可在市電中斷時接手壓縮機與溫控系統，協助避免動輒數十萬加幣的生鮮報廢損失。",
        manufacturing: "產線連續性保護：穩定供電品質並避免 CNC 或大型馬達在加工中途突然斷電，大幅降低廢料與重啟工時成本。",
        supermarket: "毛利與資產防護：在區域饋線異常時維持冷藏櫃、POS 收銀與緊急照明運作，守住每日營收與生鮮商品。"
      },
      disclaimerTitle: "初步模型免責聲明：",
      disclaimerText: "以上數據僅為初步篩選用之模型估算參考，不構成保證節省金額或財務承諾。實際可節省電費、系統配置與聯邦／省級補貼資格，須以過去連續 12 個月 BC Hydro 完整帳單與用電時段數據，並經 BC 本地持牌電工或專業工程師（P.Eng.）現場評估為準。",
      ctaFromCalc: "帶著試算條件申請詳細評估"
    },
    process: {
      eyebrow: "專案執行流程",
      title: "客觀電價分析 × BC 本地持牌施工",
      subtitle: "我們專注於獨立、務實的電價結構分析與專案開發，絕不誇大回本承諾。所有工程設計、送審與現場施工均由 BC 持牌合作夥伴執行。",
      step1Num: "01",
      step1Title: "12 個月電費與負載盤點",
      step1Desc: "檢視您的 BC Hydro 歷史帳單（MGS / LGS 等級），區分固定用電量與可透過削峰減少的尖峰需量電費。",
      step2Num: "02",
      step2Title: "儲能規格試算與補貼初篩",
      step2Desc: "建立符合廠區負載的電池容量模型，並初步核對加拿大 Clean Tech ITC（最高 30%）與 BC 省相關能源計畫適用性。",
      step3Num: "03",
      step3Title: "BC 持牌 EPC 現場勘查",
      step3Desc: "對接具備 Technical Safety BC 資質的持牌電工與 EPC 團隊，進行配電盤檢視、併網評估與正式工程報價。",
      step4Num: "04",
      step4Title: "併網調試與自動需量控制",
      step4Desc: "完成系統驗收並依據貴司排班時段設定自動削峰排程，持續控管每月計費尖峰。"
    },
    form: {
      eyebrow: "專案初篩申請",
      title: "電費與補貼資格初篩表單",
      subtitle: "填寫貴司基本用電輪廓，我們將寄送結構化檢核清單，協助您確認 BC Hydro 電費降幅空間與 Clean Tech ITC 適用條件。",
      companyLabel: "公司／廠區名稱",
      companyPlaceholder: "例：Fraser Valley Cold Storage Ltd.",
      industryLabel: "產業類別",
      industryPlaceholder: "請選擇產業類別...",
      billRangeLabel: "目前月電費區間（CAD）",
      billRanges: {
        under_3k: "CAD $3,000 以下 / 月",
        "3k_8k": "CAD $3,000 – $8,000 / 月",
        "8k_20k": "CAD $8,000 – $20,000 / 月",
        over_20k: "CAD $20,000 以上 / 月"
      },
      contactLabel: "聯絡人姓名",
      contactPlaceholder: "姓名與職稱",
      emailLabel: "企業電子郵件",
      emailPlaceholder: "name@company.ca",
      notesLabel: "主要用電尖峰時段或備註（選填）",
      notesPlaceholder: "例：冷凍壓縮機尖峰為 06:00–16:00，同時關注停電備援需求。",
      consentText: "送出表單即表示您同意 {brand} 就此專案評估與您聯繫。我們嚴格遵守加拿大反垃圾郵件法（CASL），絕不轉售或外洩您的聯絡資訊。",
      submitBtn: "送出初篩評估申請",
      submittingBtn: "傳送中...",
      errorRequired: "請完整填寫所有必填欄位，並確認電子郵件格式正確。",
      successTitle: "已收到您的初篩申請",
      successMsg: "感謝您的填寫，我們已記錄貴司的用電輪廓，顧問將透過電子郵件與您聯繫安排後續帳單檢視。",
      demoTitle: "本地預覽模式（尚未設定表單接收端點）",
      demoMsg: "欄位驗證已通過！目前使用佔位端點，未對外發送請求。請依 README.md 步驟於 app.js 填入免費 Web3Forms 或 Formspree 端點即可正式收件。"
    },
    footer: {
      tagline: "專注加拿大 BC 省工商業儲能專案開發與需量電費顧問。",
      regionLabel: "服務區域：",
      regionValue: "大溫哥華地區、菲沙河谷與溫哥華島（BC, Canada）",
      contactLabel: "初篩聯絡：",
      contactAction: "填寫線上初篩評估表單 →",
      copyright: "© {year} {brand}. 版權所有。",
      legalNote: "所有工程設計、併網送審與電力施工，均由具備 Technical Safety BC 執照之獨立持牌電氣承包商執行。"
    }
  }
};
