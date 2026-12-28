/**
 * Fraser Peak Advisory - 核心互動邏輯
 * 包含：EN / 繁體中文一鍵切換、BC Hydro 需量電費試算器、初篩表單驗證與免費端點串接
 */

(function () {
  "use strict";

  // ==========================================================================
  // 免費靜態表單設定（絕不將私密 API Key 寫死於前端；Web3Forms Access Key 屬公開收件識別碼）
  // ==========================================================================
  const FORM_CONFIG = {
    provider: "web3forms", // 可選："web3forms" 或 "formspree"
    web3formsEndpoint: "https://api.web3forms.com/submit",
    web3formsAccessKey: "8ec8df4d-e260-48b1-9411-dc8553e37dd7", // Web3Forms 公開收件識別碼
    formspreeEndpoint: "https://formspree.io/f/YOUR_FORM_ID" // 若改用 Formspree 請替換此網址
  };

  const STORAGE_KEY = "cga_preferred_lang";
  let currentLang = "en";

  // 產業需量削峰係數（用於保守估算可評估之年電費優化區間）
  const INDUSTRY_FACTORS = {
    cold_storage: { lowPct: 0.08, highPct: 0.14, kwShaveLow: 0.16, kwShaveHigh: 0.25 },
    manufacturing: { lowPct: 0.10, highPct: 0.17, kwShaveLow: 0.18, kwShaveHigh: 0.28 },
    supermarket: { lowPct: 0.07, highPct: 0.12, kwShaveLow: 0.14, kwShaveHigh: 0.22 }
  };

  // ==========================================================================
  // 工具函式：安全存取 localStorage 與字串模板替換
  // ==========================================================================
  function detectPreferredLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get("lang") || "").toLowerCase();
      if (urlLang.startsWith("zh")) return "zh-TW";
      if (urlLang === "en") return "en";

      const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || "en"];
      const primary = String(langs[0] || "en").toLowerCase();
      if (primary.startsWith("zh")) return "zh-TW";
    } catch (_err) {
      return "en";
    }
    return "en";
  }

  function saveLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (_err) {
      // 無痕模式或受限環境下忽略寫入錯誤
    }
  }

  function getNestedValue(obj, path) {
    return path.split(".").reduce(function (acc, key) {
      return acc && acc[key] !== undefined ? acc[key] : null;
    }, obj);
  }

  function formatTemplate(str) {
    if (typeof str !== "string") return "";
    const brandName = (window.SITE_BRAND && window.SITE_BRAND.name) || "Fraser Peak Advisory";
    const year = new Date().getFullYear();
    return str.replace(/\{brand\}/g, brandName).replace(/\{year\}/g, String(year));
  }

  function formatCAD(amount) {
    const rounded = Math.round(amount / 100) * 100;
    return "$" + rounded.toLocaleString("en-CA");
  }

  // ==========================================================================
  // 多語系切換引擎 (EN / 繁體中文)
  // ==========================================================================
  function applyBrandInfo() {
    const brand = window.SITE_BRAND || {};
    document.querySelectorAll('[data-brand="name"]').forEach(function (el) {
      if (brand.name) el.textContent = brand.name;
    });
    document.querySelectorAll('[data-brand="phoneLink"]').forEach(function (el) {
      if (brand.phone) {
        el.textContent = brand.phone;
        el.setAttribute("href", "tel:" + brand.phone.replace(/[^+\d]/g, ""));
      }
    });
    document.querySelectorAll('[data-brand="emailLink"]').forEach(function (el) {
      if (brand.email) {
        el.textContent = brand.email;
        el.setAttribute("href", "mailto:" + brand.email);
      }
    });
  }

  function applyLanguage(lang) {
    const dict = window.I18N_DICTIONARY && window.I18N_DICTIONARY[lang];
    if (!dict) return;

    currentLang = lang;
    document.documentElement.lang = lang === "zh-TW" ? "zh-Hant-CA" : "en-CA";

    if (dict.meta) {
      document.title = formatTemplate(dict.meta.title);
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute("content", formatTemplate(dict.meta.description));
      }
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      const raw = getNestedValue(dict, key);
      if (raw !== null) {
        el.textContent = formatTemplate(raw);
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      const raw = getNestedValue(dict, key);
      if (raw !== null) {
        el.setAttribute("placeholder", formatTemplate(raw));
      }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-aria");
      const raw = getNestedValue(dict, key);
      if (raw !== null) {
        el.setAttribute("aria-label", formatTemplate(raw));
      }
    });

    updateCalculator();
  }

  window.getSiteLanguage = function () {
    return currentLang;
  };

  window.setSiteLanguage = function (lang) {
    if (lang === "en" || lang === "zh-TW") {
      applyLanguage(lang);
    }
  };

  // ==========================================================================
  // BC Hydro 需量電費與停電風險試算器
  // ==========================================================================
  function updateCalculator() {
    const industryEl = document.getElementById("calcIndustry");
    const billEl = document.getElementById("calcMonthlyBill");
    const peakKwEl = document.getElementById("calcPeakKw");
    const optRangeEl = document.getElementById("calcOptRange");
    const outageNoteEl = document.getElementById("calcOutageNote");

    if (!industryEl || !billEl || !peakKwEl || !optRangeEl || !outageNoteEl) return;

    const industry = industryEl.value || "cold_storage";
    const monthlyBill = Math.max(500, Math.min(250000, Number(billEl.value) || 8500));
    const peakKw = Math.max(20, Math.min(5000, Number(peakKwEl.value) || 180));

    const factors = INDUSTRY_FACTORS[industry] || INDUSTRY_FACTORS.cold_storage;
    const annualBill = monthlyBill * 12;

    // 結合「帳單比例模型」與「BC Hydro MGS ($6.07/kW) / LGS ($13.83/kW) 需量費率削峰模型」取保守交集區間
    const demandRatePerKwMonth = peakKw < 150 ? 6.07 : 13.83;
    const kwBasedLow = peakKw * factors.kwShaveLow * demandRatePerKwMonth * 12;
    const kwBasedHigh = peakKw * factors.kwShaveHigh * demandRatePerKwMonth * 12;

    const billBasedLow = annualBill * factors.lowPct;
    const billBasedHigh = annualBill * factors.highPct;

    const estLow = Math.max(1200, (kwBasedLow + billBasedLow) / 2);
    const estHigh = Math.max(estLow + 1500, (kwBasedHigh + billBasedHigh) / 2);

    const suffix = currentLang === "zh-TW" ? " CAD / 年" : " CAD / yr";
    optRangeEl.textContent = formatCAD(estLow) + " – " + formatCAD(estHigh) + suffix;

    const breakdownEl = document.getElementById("calcBillBreakdown");
    if (breakdownEl) {
      const demandShareLow = Math.round((monthlyBill * 0.24) / 100) * 100;
      const demandShareHigh = Math.round((monthlyBill * 0.36) / 100) * 100;
      breakdownEl.textContent =
        currentLang === "zh-TW"
          ? "以您每月 " + formatCAD(monthlyBill) + " CAD 帳單估算，約有 " + formatCAD(demandShareLow) + " – " + formatCAD(demandShareHigh) + " CAD / 月可能屬於「尖峰需量電費」。"
          : "Out of your " + formatCAD(monthlyBill) + " CAD monthly bill, roughly " + formatCAD(demandShareLow) + " – " + formatCAD(demandShareHigh) + " CAD/mo may go toward Peak Demand Charges.";
    }

    const dict = window.I18N_DICTIONARY && window.I18N_DICTIONARY[currentLang];
    if (dict && dict.calc && dict.calc.outageNotes && dict.calc.outageNotes[industry]) {
      outageNoteEl.textContent = dict.calc.outageNotes[industry];
    }
  }

  function initCalculator() {
    const industryEl = document.getElementById("calcIndustry");
    const billEl = document.getElementById("calcMonthlyBill");
    const billRangeEl = document.getElementById("calcBillRange");
    const peakPresetEl = document.getElementById("calcPeakPreset");
    const peakKwEl = document.getElementById("calcPeakKw");
    const carryOverBtn = document.getElementById("calcCarryOverBtn");

    if (!industryEl || !billEl || !billRangeEl || !peakPresetEl || !peakKwEl) return;

    let userOverrodePeak = false;

    function syncEstimatedKwFromBill(billAmount) {
      if (userOverrodePeak) return;
      const estimatedKw = Math.max(25, Math.min(2500, Math.round(billAmount / 47)));
      peakKwEl.value = String(estimatedKw);
      peakPresetEl.value = "custom";
    }

    industryEl.addEventListener("change", updateCalculator);

    billEl.addEventListener("input", function () {
      const rawBill = Math.max(500, Math.min(250000, Number(billEl.value) || 1000));
      const sliderVal = Math.max(1000, Math.min(50000, rawBill));
      billRangeEl.value = String(sliderVal);
      syncEstimatedKwFromBill(rawBill);
      updateCalculator();
    });

    billRangeEl.addEventListener("input", function () {
      billEl.value = billRangeEl.value;
      syncEstimatedKwFromBill(Number(billRangeEl.value) || 8500);
      updateCalculator();
    });

    peakPresetEl.addEventListener("change", function () {
      if (peakPresetEl.value !== "custom") {
        userOverrodePeak = true;
        peakKwEl.value = peakPresetEl.value;
        updateCalculator();
      }
    });

    peakKwEl.addEventListener("input", function () {
      userOverrodePeak = true;
      peakPresetEl.value = "custom";
      updateCalculator();
    });

    if (carryOverBtn) {
      carryOverBtn.addEventListener("click", function () {
        const formIndustry = document.getElementById("formIndustry");
        const billRangeSelect = document.getElementById("billRangeSelect");
        const hiddenEstKw = document.getElementById("hiddenEstKw");

        if (formIndustry) formIndustry.value = industryEl.value;
        if (hiddenEstKw) hiddenEstKw.value = peakKwEl.value;

        if (billRangeSelect) {
          const bill = Number(billEl.value) || 0;
          if (bill < 3000) billRangeSelect.value = "under_3k";
          else if (bill <= 8000) billRangeSelect.value = "3k_8k";
          else if (bill <= 20000) billRangeSelect.value = "8k_20k";
          else billRangeSelect.value = "over_20k";
        }
      });
    }
  }

  // ==========================================================================
  // 電費與補貼資格初篩表單處理
  // ==========================================================================
  function showFormFeedback(type, title, message) {
    const feedbackEl = document.getElementById("formFeedback");
    if (!feedbackEl) return;

    feedbackEl.className = "form-feedback " + type;
    feedbackEl.innerHTML = "";

    const strongEl = document.createElement("strong");
    strongEl.textContent = title;
    const pEl = document.createElement("p");
    pEl.style.margin = "0.35rem 0 0";
    pEl.textContent = message;

    feedbackEl.appendChild(strongEl);
    feedbackEl.appendChild(pEl);
    feedbackEl.hidden = false;
  }

  function isPlaceholderEndpoint() {
    if (FORM_CONFIG.provider === "web3forms") {
      return !FORM_CONFIG.web3formsAccessKey || FORM_CONFIG.web3formsAccessKey === "YOUR_WEB3FORMS_ACCESS_KEY";
    }
    return !FORM_CONFIG.formspreeEndpoint || FORM_CONFIG.formspreeEndpoint.includes("YOUR_FORM_ID");
  }

  function initScreeningForm() {
    const form = document.getElementById("screeningForm");
    const submitBtn = document.getElementById("submitFormBtn");
    if (!form || !submitBtn) return;

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const dict = window.I18N_DICTIONARY[currentLang].form;
      const company = document.getElementById("companyName").value.trim();
      const industry = document.getElementById("formIndustry").value;
      const billRange = document.getElementById("billRangeSelect").value;
      const contact = document.getElementById("contactName").value.trim();
      const email = document.getElementById("contactEmail").value.trim();
      const notes = document.getElementById("facilityNotes").value.trim();
      const estKw = document.getElementById("hiddenEstKw").value;

      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!company || !industry || !billRange || !contact || !emailValid) {
        showFormFeedback("is-error", "", dict.errorRequired);
        return;
      }

      // 若尚未設定免費表單端點，啟用本地預覽模式（避免發出無效請求或 console 報錯）
      if (isPlaceholderEndpoint()) {
        showFormFeedback("is-demo", dict.demoTitle, dict.demoMsg);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = dict.submittingBtn;

      try {
        let response;
        if (FORM_CONFIG.provider === "web3forms") {
          response = await fetch(FORM_CONFIG.web3formsEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: FORM_CONFIG.web3formsAccessKey,
              subject: "BC Commercial ESS Pre-Screening: " + company,
              company_name: company,
              industry: industry,
              bill_range: billRange,
              contact_name: contact,
              email: email,
              estimated_peak_kw: estKw,
              notes: notes
            })
          });
        } else {
          response = await fetch(FORM_CONFIG.formspreeEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              company_name: company,
              industry: industry,
              bill_range: billRange,
              contact_name: contact,
              email: email,
              estimated_peak_kw: estKw,
              notes: notes
            })
          });
        }

        if (response.ok) {
          showFormFeedback("is-success", dict.successTitle, dict.successMsg);
          form.reset();
        } else {
          showFormFeedback("is-error", "", dict.errorRequired);
        }
      } catch (_err) {
        showFormFeedback("is-error", "", dict.errorRequired);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = dict.submitBtn;
      }
    });
  }

  // ==========================================================================
  // 導覽列與初始化
  // ==========================================================================
  function initNavigation() {
    const menuBtn = document.getElementById("mobileMenuBtn");
    const mainNav = document.getElementById("mainNav");

    if (menuBtn && mainNav) {
      menuBtn.addEventListener("click", function () {
        const isOpen = mainNav.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      });

      mainNav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          mainNav.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyBrandInfo();
    initNavigation();
    initCalculator();
    initScreeningForm();
    applyLanguage(detectPreferredLang());
  });
})();
