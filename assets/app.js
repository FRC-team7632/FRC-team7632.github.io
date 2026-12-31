/**
 * FRC Team 7632 官網前端核心引擎
 * 功能：6 大分頁路由、4 張實景輪播、標準賽季模板、12 筆 FRC/FTC 戰績篩選、20 筆創客推廣年份篩選、
 *      FlyingV 募資與贊助專區、FB/IG QR Code、繁中/EN 雙語切換、Google Sheets CSV 同步。
 */
(function () {
  "use strict";

  const DATA = window.TEAM7632_DATA;
  const appRoot = document.getElementById("app-root");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileMenuIcon = document.getElementById("mobile-menu-icon");
  const syncBar = document.getElementById("cms-sync-bar");

  let currentLang = "zh"; // "zh" | "en"
  let activeEventYear = "全部";
  let activeEventCat = "全部";
  let activeCompFilter = "ALL"; // "ALL" | "FRC" | "FTC"
  // 若最新年度仍在招募且尚未新增企業夥伴，預設顯示「歷年榮譽總覽」讓訪客第一眼看到完整品牌背書
  let activeSponsorYear = (() => {
    const first = DATA.sponsors.byYear && DATA.sponsors.byYear[0];
    if (!first) return "ALL";
    const confirmedCount = (first.tiers || []).reduce(
      (sum, tier) => sum + (tier.items || []).filter((it) => !it.isRecruitingSlot).length,
      0
    );
    return first.recruiting && confirmedCount <= 2 ? "ALL" : first.year;
  })();
  let activePartnerMode = "csr"; // "csr" | "sponsorship"
  let activeDeptId = DATA.about.departments[0]?.id || "mech";
  let heroSlideIdx = 0;
  let heroTimer = null;

  // =========================================================================
  // 輔助函式：跳脫與 RFC 4180 CSV 解析
  // =========================================================================
  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(zh, en) {
    return currentLang === "en" && en ? en : zh;
  }

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cell.trim());
          cell = "";
        } else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && next === "\n") i++;
          row.push(cell.trim());
          if (row.some((v) => v !== "")) rows.push(row);
          row = [];
          cell = "";
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      if (row.some((v) => v !== "")) rows.push(row);
    }

    if (rows.length < 2) return [];
    const headers = rows[0];
    return rows.slice(1).map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = r[idx] || "";
      });
      return obj;
    });
  }

  async function syncExternalSheets() {
    const cfg = DATA.site.googleSheets;
    if (!cfg || !cfg.enabled) return;

    const tasks = [];

    if (cfg.eventsCsvUrl) {
      tasks.push(
        fetch(cfg.eventsCsvUrl)
          .then((res) => (res.ok ? res.text() : Promise.reject(new Error("HTTP " + res.status))))
          .then((csvText) => {
            const parsed = parseCSV(csvText);
            if (parsed.length > 0) {
              DATA.events = parsed.map((r) => {
                const images = [];
                if (r.image1_url) images.push({ label: r.image1_label || "活動代表照 1", url: r.image1_url });
                if (r.image2_url) images.push({ label: r.image2_label || "活動代表照 2", url: r.image2_url });
                return {
                  date: r.date || "",
                  year: (r.date || "").slice(0, 4),
                  category: r.category || "特別活動",
                  highlight: r.highlight === "true" || r.highlight === "1",
                  title: r.title || "",
                  summary: r.summary || "",
                  images,
                  linkUrl: r.link_url || "",
                  linkLabel: r.link_label || "查看外部相簿 / 紀錄"
                };
              });
            }
          })
      );
    }

    if (cfg.sponsorsCsvUrl) {
      tasks.push(
        fetch(cfg.sponsorsCsvUrl)
          .then((res) => (res.ok ? res.text() : Promise.reject(new Error("HTTP " + res.status))))
          .then((csvText) => {
            const parsed = parseCSV(csvText);
            if (parsed.length > 0) {
              const yearMap = new Map();
              parsed.forEach((r) => {
                const yr = (r.year || "").trim();
                if (!yr) return;
                if (!yearMap.has(yr)) {
                  yearMap.set(yr, { year: yr, label: `${yr} 賽季`, statusNote: `${yr} 年度合作與贊助夥伴名單`, recruiting: false, tierMap: new Map() });
                }
                const yObj = yearMap.get(yr);
                const tKey = r.tier_name || "贊助夥伴";
                if (!yObj.tierMap.has(tKey)) {
                  yObj.tierMap.set(tKey, { tierName: tKey, tierNameEn: r.tier_name_en || "", items: [] });
                }
                yObj.tierMap.get(tKey).items.push({
                  name: r.name || "",
                  nameEn: r.name_en || "",
                  category: r.category || "",
                  url: r.url || "#",
                  logoUrl: r.logo_url || ""
                });
              });
              const sorted = Array.from(yearMap.values())
                .sort((a, b) => Number(b.year) - Number(a.year))
                .map((y, idx) => ({
                  year: y.year,
                  label: idx === 0 ? `${y.year} 賽季（最新）` : `${y.year} 賽季`,
                  statusNote: y.statusNote,
                  recruiting: idx === 0,
                  tiers: Array.from(y.tierMap.values())
                }));
              if (sorted.length > 0) {
                DATA.sponsors.byYear = sorted;
                activeSponsorYear = sorted[0].year;
              }
            }
          })
      );
    }

    if (tasks.length === 0) return;

    syncBar.classList.remove("hidden");
    syncBar.innerHTML = '<i class="fa-solid fa-rotate fa-spin mr-1.5"></i>正在從 Google Sheets 同步最新資料...';

    try {
      await Promise.all(tasks);
      syncBar.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400 mr-1.5"></i>已同步 Google Sheets 最新資料';
      renderRoute(false);
      setTimeout(() => syncBar.classList.add("hidden"), 2500);
    } catch (err) {
      console.warn("Google Sheets 同步失敗，使用內建資料：", err);
      syncBar.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1.5"></i>外部試算表無法連線，已自動顯示內建備援資料';
      setTimeout(() => syncBar.classList.add("hidden"), 3500);
    }
  }

  function socialIcon(id) {
    const map = {
      instagram: "fa-brands fa-instagram",
      youtube: "fa-brands fa-youtube",
      github: "fa-brands fa-github",
      facebook: "fa-brands fa-facebook",
      tba: "fa-solid fa-trophy"
    };
    return map[id] || "fa-solid fa-link";
  }

  function clearHeroTimer() {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function renderBannerBackdrop(pageKey, customSrc, customAlt) {
    const cfg = (DATA.site.pageBanners && DATA.site.pageBanners[pageKey]) || {
      src: "./assets/images/hero-team-3.jpg",
      alt: "FRC Team 7632",
      pos: "center 35%"
    };
    const imgSrc = customSrc || cfg.src;
    const imgAlt = customAlt || cfg.alt;
    const imgPos = cfg.pos || "center 35%";
    return `
      <img src="${esc(imgSrc)}" alt="${esc(imgAlt)}" class="page-banner-img" style="object-position: ${esc(imgPos)};" />
      <div class="page-banner-scrim"></div>
    `;
  }

  // 智慧解析首頁「最新亮點」卡片（支援自動連動最新賽季／募款進度／最新推廣活動／招募狀態，或手動自訂覆寫）
  function resolveHomeHighlightCard(card) {
    const src = card.autoSource || "manual";
    if (src === "latestSeason" && DATA.seasons && DATA.seasons.length) {
      const s = DATA.seasons[0];
      return {
        ...card,
        category: `最新賽季｜${s.year} ${s.gameName}`,
        badge: s.status || "最新賽季",
        title: s.tagline || `${s.year} ${s.gameName} 賽季成果`,
        summary: s.summary || card.summary,
        ctaText: `查看 ${s.year} 賽季專頁與完整戰績`,
        route: `#season/${s.year}`,
        image: card.preferCustomImage && card.image ? card.image : (s.galleryImage || s.heroImage || card.image || "./assets/images/hero-team-3.jpg")
      };
    }
    if (src === "fundraising" && DATA.sponsors && DATA.sponsors.fundraising2027) {
      const fr = DATA.sponsors.fundraising2027;
      return {
        ...card,
        category: `遠征募款計畫｜${fr.deadline || "2027 區域賽"}`,
        badge: fr.shortfall ? `尚待募集 ${fr.shortfall}` : "2027 募款啟動",
        title: fr.title || card.title,
        summary: `年度總預算 ${fr.totalBudget || ""}（目前尚待募集 ${fr.shortfall || ""}）。${fr.scholarshipHighlight || fr.subtitle || ""}`,
        ctaText: "查看 2027 預算與贊助方案",
        route: "#sponsors-2027",
        image: card.image || "./assets/images/robot-match-2026.jpg"
      };
    }
    if (src === "latestEvent" && DATA.events && DATA.events.length) {
      const ev = DATA.events[0];
      const total = DATA.events.length;
      const evImg = ev.images && ev.images[0] && ev.images[0].url ? ev.images[0].url : "";
      return {
        ...card,
        category: `最新推廣｜${ev.date || ""}（共 ${total} 項實績）`,
        badge: ev.category || "領航與推廣",
        title: ev.title || card.title,
        summary: ev.summary || card.summary,
        ctaText: `瀏覽全部 ${total} 筆領航與推廣紀錄`,
        route: "#outreach",
        image: card.preferCustomImage && card.image ? card.image : (evImg || card.image || "./assets/images/hero-team-2.jpg")
      };
    }
    if (src === "recruitment" && DATA.join) {
      const j = DATA.join;
      const open = Boolean(j.isRecruitingOpen && DATA.site?.contact?.joinFormUrl);
      return {
        ...card,
        category: "加入我們｜FRC Team 7632",
        badge: open ? "新生招募進行中" : "每年 8 月開放招募",
        title: open ? "安康高中 FRC 7632 新生招募正式開跑！" : (j.headline || card.title),
        summary: open ? (j.intro || "") : (j.closedNoticeDesc || j.intro || ""),
        ctaText: open ? "立即前往報名表單" : "查看招募時程與 FAQ",
        route: "#join",
        image: card.image || "./assets/images/hero-team-1.jpg"
      };
    }
    return card;
  }

  // =========================================================================
  // 頁面 1：首頁 (Home — 對標 Team 254 滿版實景 Hero + 精選夥伴條)
  // =========================================================================
  function renderHome() {
    const s = DATA.site;
    const slides = s.heroSlides || [];
    const activeSlide = slides[heroSlideIdx % slides.length] || slides[0];
    const accentStyles = {
      blue: "bg-blue-50 text-blue-700 border-blue-200",
      cyan: "bg-cyan-50 text-cyan-800 border-cyan-200",
      amber: "bg-amber-50 text-amber-800 border-amber-200"
    };

    // 精選合作夥伴（優先呈現已上傳 Logo 與科技／企業公益夥伴，自動去重取前 4 家）
    const partnerPool = [];
    const seenPartner = new Set();
    (DATA.sponsors.byYear || []).forEach((yObj) => {
      (yObj.tiers || []).forEach((tr) => {
        (tr.items || []).forEach((it) => {
          if (it.isRecruitingSlot || !it.name || seenPartner.has(it.name)) return;
          seenPartner.add(it.name);
          const isGovOrHost = /教育局|安康高級中學/.test(it.name);
          partnerPool.push({ ...it, _priority: (it.logoUrl ? 0 : 2) + (isGovOrHost ? 1 : 0) });
        });
      });
    });
    partnerPool.sort((a, b) => a._priority - b._priority);
    const featuredPartners = partnerPool.slice(0, 4);

    return `
      <!-- 1. 滿版實景 Hero 第一屏（Full-Bleed Championship Stage） -->
      <section class="hero-fullbleed text-white flex flex-col justify-between">
        <img id="hero-slide-img"
          src="${esc(activeSlide.src)}"
          onerror="this.onerror=null;this.src='${esc(activeSlide.fallback)}';"
          alt="${esc(activeSlide.alt)}"
          style="object-position: ${esc(activeSlide.pos || "center 30%")};"
          class="hero-fullbleed-img" />
        <div class="hero-fullbleed-scrim"></div>

        <div class="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-8 lg:pt-16 lg:pb-10 flex-1 flex flex-col justify-between gap-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <!-- Left Identity, CTAs & Credibility Metrics -->
            <div class="lg:col-span-7 space-y-5">
              <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur border border-amber-400/40 text-amber-200 text-xs font-mono-tech font-semibold">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>FRC TEAM 7632 · TAIWAN · EST. ${esc(s.foundedYear)}</span>
              </div>

              <div class="flex items-center gap-4">
                <img src="${esc(s.logo.src)}"
                  onerror="this.onerror=null;this.src='${esc(s.logo.svgFallback)}';"
                  alt="FRC 7632 臺灣藍鵲隊徽"
                  class="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-amber-400/70 bg-white shrink-0 shadow-2xl" />
                <div>
                  <p class="font-mono-tech text-amber-400 text-xs sm:text-sm font-bold tracking-widest uppercase">FIRST ROBOTICS COMPETITION</p>
                  <h1 class="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight leading-none text-white drop-shadow">
                    FRC <span class="text-amber-400">${esc(s.teamNumber)}</span> ${esc(t(s.teamShortName, s.teamShortNameEn))}
                  </h1>
                  <p class="text-amber-300 font-bold text-sm sm:text-base mt-1.5">${esc(t(s.mottoZh, s.mottoEn))}</p>
                </div>
              </div>

              <p class="text-lg sm:text-2xl text-white font-extrabold leading-snug max-w-2xl drop-shadow-sm">
                ${esc(t(s.taglineZh, s.taglineEn))}
              </p>
              <p class="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                ${esc(t(s.heroDescZh, s.heroDescEn))}
              </p>

              <!-- Primary & Secondary Action Hierarchy -->
              <div class="flex flex-wrap items-center gap-3 pt-1">
                <a href="#sponsors" class="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold shadow-xl transition">
                  <i class="fa-solid fa-handshake"></i>
                  <span>${esc(t("企業合作與贊助", "Partner & Sponsor"))}</span>
                </a>
                <a href="#about" class="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-black/50 hover:bg-black/70 text-white font-bold border border-white/30 backdrop-blur transition">
                  <i class="fa-solid fa-compass"></i>
                  <span>${esc(t("認識我們", "About Us"))}</span>
                </a>
                <a href="#season/2026" class="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition">
                  <span>${esc(t("查看 2026 冠軍機型 →", "2026 Robot →"))}</span>
                </a>
              </div>

              <!-- Key Credibility Metrics Bar (Team 254 Style Inline Numbers) -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                ${s.heroStats.map((st) => `
                  <div class="rounded-xl bg-black/55 backdrop-blur-md border border-amber-400/25 px-4 py-3">
                    <div class="font-mono-tech text-2xl sm:text-3xl font-extrabold text-amber-400 leading-none">${esc(st.value)}</div>
                    <div class="text-[11px] sm:text-xs text-slate-200 mt-1.5 font-medium">${esc(t(st.labelZh, st.labelEn))}</div>
                  </div>
                `).join("")}
              </div>
            </div>

            <!-- Right Bottom Slide Caption & Controls -->
            <div class="lg:col-span-5 flex flex-col items-start lg:items-end justify-end space-y-3">
              <div class="w-full max-w-md rounded-2xl bg-black/65 backdrop-blur-md border border-amber-400/30 p-4 space-y-2.5 shadow-2xl">
                <div class="flex items-center justify-between gap-2">
                  <span id="hero-slide-badge" class="inline-block font-mono-tech text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    ${esc(activeSlide.badge)}
                  </span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" id="hero-prev" aria-label="上一張照片"
                      class="w-7 h-7 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white flex items-center justify-center border border-white/20 transition">
                      <i class="fa-solid fa-chevron-left text-[10px]"></i>
                    </button>
                    <button type="button" id="hero-next" aria-label="下一張照片"
                      class="w-7 h-7 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white flex items-center justify-center border border-white/20 transition">
                      <i class="fa-solid fa-chevron-right text-[10px]"></i>
                    </button>
                  </div>
                </div>
                <p id="hero-slide-caption" class="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  ${esc(t(activeSlide.captionZh, activeSlide.captionEn))}
                </p>
                <div class="flex items-center justify-between pt-1">
                  <div class="flex items-center gap-1.5" id="hero-dots">
                    ${slides.map((_, i) => `
                      <button type="button" data-slide-dot="${i}" aria-label="切換至第 ${i + 1} 張照片"
                        class="h-1.5 rounded-full transition-all ${i === (heroSlideIdx % slides.length) ? "w-6 bg-amber-400" : "w-2 bg-slate-500 hover:bg-slate-300"}"></button>
                    `).join("")}
                  </div>
                  <span class="font-mono-tech text-[10px] text-slate-400">${(heroSlideIdx % slides.length) + 1} / ${slides.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. 精簡機型核心規格條 -->
      <section class="border-b border-slate-200 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            ${s.telemetrySpecs.map((sp) => `
              <div class="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                <div class="font-mono-tech text-[10px] font-bold text-blue-600 uppercase">${esc(t(sp.labelZh, sp.labelEn))}</div>
                <div class="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5 truncate">${esc(t(sp.valueZh, sp.valueEn))}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- 3. 最新亮點（固定 3 張卡片，附真實縮圖） -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">LATEST HIGHLIGHTS</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">${esc(t("最新亮點", "Latest Highlights"))}</h2>
            <p class="text-slate-600 mt-1 text-sm sm:text-base">${esc(t("聚焦最新賽季、當季機型架構與近期推廣動態，快速深入探索 Team 7632", "Explore our latest season achievements, MK5N robot architecture, and STEM outreach."))}</p>
          </div>
          <a href="#seasons" class="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900">
            <span>${esc(t("瀏覽全部歷年賽季與戰績", "View All Seasons & Records"))}</span>
            <i class="fa-solid fa-arrow-right text-xs"></i>
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          ${DATA.homeHighlights.map((rawCard) => {
            const card = resolveHomeHighlightCard(rawCard);
            return `
            <a href="${esc(card.route)}" class="tech-card overflow-hidden flex flex-col justify-between group hover:border-amber-400/60 transition cursor-pointer">
              <div>
                <div class="aspect-[16/9] bg-slate-900 overflow-hidden relative">
                  <img src="${esc(card.image)}" alt="${esc(card.title)}" loading="lazy"
                    class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <span class="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full border shadow-sm bg-white/95 ${accentStyles[card.accent] || accentStyles.blue}">
                    ${esc(card.badge)}
                  </span>
                </div>
                <div class="p-6 space-y-3">
                  <div class="font-mono-tech text-xs font-bold text-slate-500">${esc(card.category)}</div>
                  <h3 class="text-lg font-extrabold text-slate-900 leading-snug group-hover:text-amber-300 transition">${esc(card.title)}</h3>
                  <p class="text-sm text-slate-600 leading-relaxed">${esc(card.summary)}</p>
                </div>
              </div>
              <div class="px-6 py-4 bg-slate-50 border-t border-slate-100">
                <span class="inline-flex items-center gap-2 text-sm font-bold text-blue-700 group-hover:text-amber-300 transition">
                  <span>${esc(card.ctaText)}</span>
                  <i class="fa-solid fa-arrow-right text-xs transition-transform group-hover:translate-x-1"></i>
                </span>
              </div>
            </a>
          `;
          }).join("")}
        </div>
      </section>

      <!-- 3.5 官方實戰精華影片（YouTube 內嵌展示） -->
      ${s.featuredVideo && s.featuredVideo.embedUrl ? `
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div class="tech-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-5 space-y-4">
              <span class="inline-flex items-center gap-2 font-mono-tech text-xs font-bold px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40">
                <i class="fa-brands fa-youtube text-red-400"></i>
                <span>${esc(s.featuredVideo.badge)}</span>
              </span>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">${esc(s.featuredVideo.title)}</h2>
              <p class="text-sm sm:text-base text-slate-600 leading-relaxed">${esc(s.featuredVideo.subtitle)}</p>
              <div class="flex flex-wrap gap-3 pt-1">
                <a href="${esc(s.featuredVideo.watchUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition">
                  <i class="fa-brands fa-youtube"></i><span>前往 YouTube 觀看完整高畫質</span>
                </a>
                <a href="#season/2026"
                  class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition">
                  <span>查看 2026 技術規格 →</span>
                </a>
              </div>
            </div>
            <div class="lg:col-span-7">
              <div class="aspect-video rounded-2xl overflow-hidden border border-amber-400/30 shadow-2xl bg-black">
                <iframe src="${esc(s.featuredVideo.embedUrl)}"
                  title="${esc(s.featuredVideo.title)}"
                  class="w-full h-full"
                  loading="lazy"
                  frameborder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen></iframe>
              </div>
            </div>
          </div>
        </section>
      ` : ""}

      <!-- 4. 精選合作夥伴預覽條（對標 Team 254 Grateful to Our Sponsors，支援企業 Logo 與文字雙模式） -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">GRATEFUL TO OUR PARTNERS</p>
            <h2 class="text-2xl font-extrabold text-slate-900 mt-1">感謝陪伴 7632 逐夢的產官學夥伴</h2>
          </div>
          <a href="#sponsors" class="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline">
            <span>查看 2027 / 2026 完整夥伴與 CSR 合作</span>
            <i class="fa-solid fa-arrow-right text-xs"></i>
          </a>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          ${featuredPartners.map((p) => {
            const hasExt = p.url && /^https?:\/\//i.test(p.url);
            return `
              <a href="${esc(hasExt ? p.url : "#sponsors")}" ${hasExt ? 'target="_blank" rel="noopener noreferrer"' : ""}
                class="sponsor-tile !aspect-[16/10] !p-4 text-center">
                ${p.logoUrl ? `
                  <img src="${esc(p.logoUrl)}" alt="${esc(p.name)}" loading="lazy" />
                ` : `
                  <div class="text-[10px] font-semibold text-blue-600">${esc(p.category)}</div>
                  <div class="text-sm font-extrabold text-slate-900 mt-1 leading-snug">${esc(p.name)}</div>
                `}
              </a>
            `;
          }).join("")}
          <a href="#sponsors" class="sponsor-tile !aspect-[16/10] !p-4 !border-dashed !border-amber-400/60 hover:!border-amber-400 text-center">
            <div class="text-sm font-extrabold text-amber-300">全部夥伴與贊助</div>
            <div class="text-xs text-slate-400 mt-1">And more →</div>
          </a>
        </div>
      </section>

      <!-- 5. Bottom Quick Action Banner -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div class="championship-cta-banner rounded-2xl bg-gradient-to-r from-[#0b1f3a] via-[#133262] to-[#1d4ed8] text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
          <div class="space-y-2 max-w-2xl">
            <span class="font-mono-tech text-xs uppercase tracking-widest text-sky-300">SUPPORT & RECRUITMENT</span>
            <h2 class="text-2xl sm:text-3xl font-extrabold">${esc(t("支持安康高中 FRC 7632 站上世界舞台", "Empower Team 7632 on the World Stage"))}</h2>
            <p class="text-slate-200 text-sm sm:text-base">每一份支持都將直接投入機器人零件研發、國際賽事報名與貨運，以及新北市 AI × FRC 科技人才中心科普推廣。</p>
          </div>
          <div class="flex flex-wrap gap-3 shrink-0">
            <a href="#csr" class="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition">
              企業 CSR 與贊助合作
            </a>
            <a href="#join" class="px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-bold hover:bg-white/25 transition">
              加入 Team 7632
            </a>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 頁面 2：關於我們 (About)
  // =========================================================================
  function renderAbout() {
    const a = DATA.about;
    const activeDept = a.departments.find((d) => d.id === activeDeptId) || a.departments[0];

    return `
      <section class="page-banner-photo text-white py-16 lg:py-20">
        ${renderBannerBackdrop("about")}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-amber-400">ABOUT TEAM 7632 · 團隊介紹</p>
          <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2 drop-shadow">${esc(t("7632 團隊介紹 · An Kang Robotics Maker", "About Team 7632 · An Kang Robotics Maker"))}</h1>
          <p class="text-slate-200 mt-3 max-w-2xl text-base sm:text-lg leading-relaxed">
            ${esc(t(a.leadZh, a.leadEn))}
          </p>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <!-- 團隊故事 + 真實照片 -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-7 space-y-4">
            <div class="inline-flex items-center gap-2 text-xs font-mono-tech font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              <span>FRC EST. 2018</span>
              <span>·</span>
              <span>做到最好 Do The Best!</span>
            </div>
            ${a.paragraphsZh.map((p) => `<p class="text-slate-700 text-base leading-relaxed">${esc(p)}</p>`).join("")}
          </div>
          <div class="lg:col-span-5 space-y-4">
            <div class="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-white">
              <img src="./assets/images/hero-team-2.jpg" alt="FRC 7632 休士頓 NASA 太空中心合影" class="w-full h-56 object-cover" />
              <div class="px-4 py-2.5 text-xs text-slate-600 bg-slate-50 border-t border-slate-100">
                <i class="fa-solid fa-camera text-blue-600 mr-1.5"></i>於休士頓 NASA 太空中心展開臺灣藍鵲隊旗與國旗合影
              </div>
            </div>
            <div class="rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white">
              <img src="./assets/images/hero-team-1.jpg" alt="FRC 7632 全體隊員合照" class="w-full h-44 object-cover" />
              <div class="px-4 py-2 text-xs text-slate-600 bg-slate-50 border-t border-slate-100">
                <i class="fa-solid fa-users text-blue-600 mr-1.5"></i>新北市立安康高中 FRC 7632 跨年級協作團隊
              </div>
            </div>
          </div>
        </div>

        <!-- 30 秒看懂 FRC（對標 Team 254 What is FIRST?） -->
        ${a.whatIsFrc ? `
          <div id="what-is-frc" class="tech-card crowdfunding-card p-6 sm:p-8 space-y-6">
            <div class="space-y-2 max-w-4xl">
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">${esc(a.whatIsFrc.eyebrow)}</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">${esc(a.whatIsFrc.title)}</h2>
              <p class="text-sm sm:text-base text-slate-600 leading-relaxed">${esc(a.whatIsFrc.summary)}</p>
            </div>
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
              ${a.whatIsFrc.highlights.map((h) => `
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <div class="font-mono-tech text-2xl sm:text-3xl font-extrabold text-blue-700">${esc(h.value)}</div>
                  <div class="text-xs sm:text-sm text-slate-600 leading-snug">${esc(h.label)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <!-- 三大核心支柱 -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          ${a.pillars.map((pl) => `
            <div class="tech-card p-6 space-y-3">
              <div class="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center text-lg">
                <i class="fa-solid ${esc(pl.icon)}"></i>
              </div>
              <div>
                <h2 class="text-lg font-extrabold text-slate-900">${esc(pl.title)}</h2>
                <p class="font-mono-tech text-[11px] text-slate-400">${esc(pl.titleEn)}</p>
              </div>
              <p class="text-sm text-slate-600 leading-relaxed">${esc(pl.desc)}</p>
            </div>
          `).join("")}
        </div>

        <!-- 四大核心專業分組（互動分頁卡片，整合舊官網完整組別指標） -->
        <div>
          <div class="mb-6">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">CORE DIVISIONS · 團隊組織架構</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">四大核心專業分組</h2>
            <p class="text-slate-600 mt-1 text-sm sm:text-base">點擊切換各分組，深入了解機構組、程式組、操控組與公關組的研發任務及核心技術</p>
          </div>

          <div class="flex flex-wrap gap-2 mb-6">
            ${a.departments.map((d) => `
              <button type="button" data-dept-tab="${esc(d.id)}"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition ${
                  d.id === activeDept.id
                    ? "bg-blue-600 text-white border-blue-600 shadow-md"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-blue-700"
                }">
                <i class="fa-solid ${esc(d.icon)}"></i>
                <span>${esc(d.name)}</span>
              </button>
            `).join("")}
          </div>

          <div class="tech-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div class="lg:col-span-7 space-y-4">
              <div class="flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center text-xl shrink-0">
                  <i class="fa-solid ${esc(activeDept.icon)}"></i>
                </div>
                <div>
                  <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900">${esc(activeDept.name)} · ${esc(activeDept.nameEn)}</h3>
                  <p class="text-sm font-semibold text-blue-700">${esc(activeDept.subtitle)}</p>
                </div>
              </div>
              <p class="text-slate-700 leading-relaxed text-sm sm:text-base">${esc(activeDept.focus)}</p>
              <div class="flex flex-wrap gap-2 pt-1">
                ${activeDept.skills.map((sk) => `
                  <span class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">${esc(sk)}</span>
                `).join("")}
              </div>
            </div>
            <div class="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              ${activeDept.metrics.map((m) => `
                <div class="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <div class="text-xs font-bold text-slate-500">${esc(m.label)}</div>
                  <div class="text-sm font-extrabold text-slate-900 mt-0.5">${esc(m.value)}</div>
                </div>
              `).join("")}
            </div>
          </div>
          <!-- 賽季 7 大分工快覽（來自 2027 企劃書） -->
          ${a.subteams7 ? `
            <div class="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              ${a.subteams7.map((st) => `
                <div class="tech-card p-3.5 text-center space-y-1">
                  <div class="text-sm font-extrabold text-blue-700">${esc(st.name)}</div>
                  <div class="text-[11px] text-slate-600 leading-snug">${esc(st.desc)}</div>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>

        <!-- 指導教練專欄 -->
        ${a.advisor ? `
          <div class="tech-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-2 max-w-2xl">
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">LEAD MENTOR & ADVISOR</p>
              <h2 class="text-2xl font-extrabold text-slate-900">指導教練｜${esc(a.advisor.name)}</h2>
              <p class="text-sm font-semibold text-blue-700">${esc(a.advisor.role)} · ${esc(a.advisor.schoolRole)}</p>
            </div>
            <div class="space-y-2 lg:min-w-[340px]">
              ${a.advisor.honors.map((h) => `
                <div class="flex items-center gap-2.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                  <i class="fa-solid fa-medal text-amber-400 shrink-0"></i>
                  <span>${esc(h)}</span>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <!-- 歷年大事記 -->
        <div>
          <div class="mb-8">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">MILESTONES</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">歷年大事記（2013–2026）</h2>
          </div>
          <div class="relative border-l-2 border-blue-200 pl-6 sm:pl-8 space-y-5 ml-2">
            ${a.milestones.map((m, idx) => `
              <div class="relative">
                <span class="absolute -left-[33px] sm:-left-[41px] top-1.5 w-4 h-4 rounded-full ${idx === 0 ? "bg-blue-600 ring-4 ring-blue-100" : "bg-slate-400 ring-4 ring-slate-100"}"></span>
                <div class="tech-card p-5">
                  <div class="flex flex-wrap items-center gap-3 mb-1.5">
                    <span class="font-mono-tech text-sm font-extrabold px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">${esc(m.year)}</span>
                    <h3 class="text-base sm:text-lg font-bold text-slate-900">${esc(m.title)}</h3>
                  </div>
                  <p class="text-sm text-slate-600 leading-relaxed">${esc(m.desc)}</p>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 頁面 3A：賽季與戰績總覽（標準賽季卡片 + 完整 2024–2026 FRC & FTC 時間軸）
  // =========================================================================
  function renderSeasonsIndex() {
    const timeline = activeCompFilter === "ALL"
      ? DATA.competitionTimeline
      : DATA.competitionTimeline.filter((c) => c.type === activeCompFilter);

    return `
      <section class="page-banner-photo text-white py-16 lg:py-20">
        ${renderBannerBackdrop("seasons")}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-amber-400">SEASONS & COMPETITION RECORDS</p>
            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2 drop-shadow">賽季專頁與歷年戰績（FRC & FTC）</h1>
            <p class="text-slate-200 mt-3 max-w-2xl text-sm sm:text-base leading-relaxed">
              自 2019 年遠征澳洲首度踏上 FRC 國際舞台起，Team 7632 連年於臺灣、夏威夷與土耳其區域賽累積實力與佳績，更連續兩年站上美國休士頓世界冠軍賽——寫下 2025 分區聯盟季軍與臺灣首度擔任聯盟隊長紀錄，並於 2026 勇奪土耳其區賽冠軍、休士頓團隊永續獎與分區前 8 強。
            </p>
          </div>
          <a href="${esc(DATA.site.socials.find((x) => x.id === "tba")?.url || "#")}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/55 hover:bg-black/75 border border-amber-400/40 backdrop-blur text-sm font-bold text-white shrink-0 transition">
            <i class="fa-solid fa-arrow-up-right-from-square text-amber-400"></i>
            <span>The Blue Alliance 官方戰績</span>
          </a>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <!-- 0. 7632 關鍵戰績總覽數字條（3 秒看懂實力） -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="tech-card p-5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-tech text-3xl font-extrabold text-blue-700">2 次</span>
              <i class="fa-solid fa-earth-americas text-amber-400 text-lg"></i>
            </div>
            <div class="text-sm font-extrabold text-slate-900">休士頓世界冠軍賽</div>
            <p class="text-xs text-slate-500">2025 分區聯盟季軍・2026 分區前 8 強</p>
          </div>
          <div class="tech-card p-5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-tech text-3xl font-extrabold text-blue-700">6 座</span>
              <i class="fa-solid fa-trophy text-amber-400 text-lg"></i>
            </div>
            <div class="text-sm font-extrabold text-slate-900">FRC 聯盟冠軍</div>
            <p class="text-xs text-slate-500">涵蓋土耳其海外區賽與國內各大賽</p>
          </div>
          <div class="tech-card p-5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-tech text-3xl font-extrabold text-blue-700">3 座</span>
              <i class="fa-solid fa-medal text-amber-400 text-lg"></i>
            </div>
            <div class="text-sm font-extrabold text-slate-900">FRC 聯盟亞軍</div>
            <p class="text-xs text-slate-500">臺灣與土耳其區域賽連年站上決賽</p>
          </div>
          <div class="tech-card p-5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-tech text-3xl font-extrabold text-blue-700">10+ 座</span>
              <i class="fa-solid fa-award text-amber-400 text-lg"></i>
            </div>
            <div class="text-sm font-extrabold text-slate-900">官方評審技術與團隊獎</div>
            <p class="text-xs text-slate-500">Impact・永續・工程啟發・自控・品質</p>
          </div>
        </div>

        <!-- 1. 標準賽季年份索引卡片 -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">SEASON ARCHIVE · 2019–2026</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">單一賽季工程專頁（共 ${DATA.seasons.length} 季）</h2>
            <p class="text-slate-600 text-sm mt-1">點擊任意賽季卡片進入該年度的機器人規格、技術亮點與獲獎原因分析</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${DATA.seasons.map((season) => {
              const allAwards = season.results.flatMap((r) => r.awards);
              return `
                <a href="#season/${esc(season.year)}" class="tech-card overflow-hidden flex flex-col justify-between group hover:border-amber-400/60 transition cursor-pointer">
                  <div>
                    ${season.heroImage ? `
                      <div class="aspect-[16/9] bg-slate-900 relative overflow-hidden">
                        <img src="${esc(season.heroImage)}" alt="${esc(season.year)} ${esc(season.robotName)}" loading="lazy"
                          class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent"></div>
                        <div class="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white gap-2">
                          <div>
                            <span class="font-mono-tech text-2xl font-extrabold text-amber-300">${esc(season.year)}</span>
                            <h3 class="text-lg font-extrabold leading-tight">${esc(season.gameName)}</h3>
                          </div>
                          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/95 text-slate-950 shrink-0">${esc(season.status)}</span>
                        </div>
                      </div>
                    ` : `
                      <div class="aspect-[16/9] relative overflow-hidden p-5 flex flex-col justify-between text-white"
                        style="background-color:#0b0e14; background-image: linear-gradient(rgba(251,191,36,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.09) 1px, transparent 1px); background-size: 24px 24px;">
                        <div class="absolute -right-3 -top-3 font-mono-tech text-7xl font-extrabold text-amber-400/10 select-none pointer-events-none leading-none">7632</div>
                        <div class="relative z-10 flex items-center justify-between gap-2">
                          <span class="font-mono-tech text-[11px] font-bold tracking-widest uppercase text-amber-400/90">FRC SEASON ARCHIVE</span>
                          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 shrink-0">${esc(season.status)}</span>
                        </div>
                        <div class="relative z-10">
                          <span class="font-mono-tech text-2xl sm:text-3xl font-extrabold text-amber-300 leading-none">${esc(season.year)}</span>
                          <h3 class="text-lg sm:text-xl font-extrabold leading-tight mt-1 group-hover:text-amber-200 transition">${esc(season.gameName)}</h3>
                        </div>
                      </div>
                    `}

                    <div class="p-6 space-y-4">
                      <p class="text-sm text-slate-600 leading-relaxed">${esc(season.tagline)}</p>
                      <div class="flex flex-wrap gap-1.5">
                        ${allAwards.slice(0, 3).map((aw) => `
                          <span class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md ${
                            aw.isMilestone
                              ? "bg-slate-50 text-slate-700 border border-slate-200"
                              : "bg-amber-50 text-amber-900 border border-amber-200"
                          }">
                            <i class="fa-solid ${aw.isMilestone ? "fa-flag-checkered text-sky-400" : "fa-award text-amber-500"}"></i>
                            <span>${esc(aw.name)}</span>
                          </span>
                        `).join("")}
                      </div>
                    </div>
                  </div>

                  <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <span class="font-mono-tech text-xs font-bold text-slate-500">Robot: ${esc(season.robotName)}</span>
                    <span class="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 group-hover:text-amber-300 transition">
                      <span>進入賽季專頁</span>
                      <i class="fa-solid fa-arrow-right text-xs transition-transform group-hover:translate-x-1"></i>
                    </span>
                  </div>
                </a>
              `;
            }).join("")}
          </div>
        </div>

        <!-- 2. 完整 2019–2026（民國 108–115 年）FRC & FTC 戰績時間軸 -->
        <div>
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">TIMELINE · 2019–2026（民國 108–115 年）</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">歷年 FRC & FTC 賽事戰績時間軸（共 ${DATA.competitionTimeline.length} 筆）</h2>
            </div>
            <div class="flex flex-wrap gap-2">
              ${[
                { id: "ALL", label: `全部賽事 (${DATA.competitionTimeline.length})` },
                { id: "FRC", label: `FRC 世界機器人大賽 (${DATA.competitionTimeline.filter((c) => c.type === "FRC").length})` },
                { id: "FTC", label: `FTC 機器人 (${DATA.competitionTimeline.filter((c) => c.type === "FTC").length})` }
              ].map((f) => `
                <button type="button" data-comp-filter="${f.id}"
                  class="px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border transition ${
                    activeCompFilter === f.id
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-400"
                  }">
                  ${f.label}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${timeline.map((item) => `
              <div class="tech-card p-5 flex flex-col justify-between ${item.highlight ? "border-l-4 border-l-amber-500" : ""}">
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="font-mono-tech text-xs font-bold text-slate-500">${esc(item.date)}（民國 ${esc(item.rocDate)}）</span>
                    <span class="text-xs font-mono-tech font-extrabold px-2.5 py-0.5 rounded-full ${
                      item.type === "FRC"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-purple-50 text-purple-700 border border-purple-200"
                    }">${esc(item.type)}</span>
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900">${esc(t(item.title, item.titleEn))}</h3>
                  <p class="text-sm font-semibold text-amber-900 bg-amber-50/80 border border-amber-200/70 rounded-lg px-3 py-2">
                    ${esc(t(item.result, item.resultEn))}
                  </p>
                </div>
                ${item.seasonYear ? `
                  <div class="pt-3 mt-3 border-t border-slate-100 text-right">
                    <a href="#season/${esc(item.seasonYear)}" class="text-xs font-bold text-blue-700 hover:text-blue-900">
                      查看 ${esc(item.seasonYear)} 賽季技術詳情 <i class="fa-solid fa-arrow-right ml-1"></i>
                    </a>
                  </div>
                ` : ""}
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 3. 跨領域多元科技競賽榮譽（PowerTech / 生活科技 / MakeX / H2GP） -->
        ${DATA.otherCompetitions && DATA.otherCompetitions.length ? `
          <div>
            <div class="mb-7">
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">MULTI-DISCIPLINE HONORS</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">多元科技競賽榮譽總覽</h2>
              <p class="text-slate-600 text-sm mt-1">除 FRC / FTC 國際賽事外，團隊於全國 PowerTech、生活科技、氫能車與機器人競技亦連年奪牌</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              ${DATA.otherCompetitions.map((oc) => `
                <div class="tech-card p-6 space-y-3">
                  <span class="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">${esc(oc.badge)}</span>
                  <h3 class="text-lg font-extrabold text-slate-900">${esc(oc.name)}</h3>
                  <ul class="space-y-2 text-sm text-slate-600">
                    ${oc.highlights.map((hl) => `<li class="flex items-start gap-2"><i class="fa-solid fa-trophy text-amber-400 mt-1 text-xs shrink-0"></i><span class="leading-relaxed">${esc(hl)}</span></li>`).join("")}
                  </ul>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </section>
    `;
  }

  // =========================================================================
  // 頁面 3B：單一賽季子頁（標準模板引擎）
  // =========================================================================
  function renderSeasonDetail(year) {
    const idx = DATA.seasons.findIndex((s) => String(s.year) === String(year));
    if (idx === -1) {
      return `
        <section class="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
          <div class="text-5xl text-slate-300"><i class="fa-solid fa-robot"></i></div>
          <h1 class="text-2xl font-bold text-slate-800">找不到 ${esc(year)} 賽季紀錄</h1>
          <a href="#seasons" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
            <i class="fa-solid fa-arrow-left"></i> 返回賽季與戰績總覽
          </a>
        </section>
      `;
    }

    const s = DATA.seasons[idx];
    const newer = idx > 0 ? DATA.seasons[idx - 1] : null;
    const older = idx < DATA.seasons.length - 1 ? DATA.seasons[idx + 1] : null;

    return `
      <!-- 1. 賽季標題與主視覺 -->
      <section class="page-banner-photo text-white py-12 lg:py-16">
        ${renderBannerBackdrop("seasons", s.galleryImage || s.heroImage || "", `${s.year} ${s.gameName}`)}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <a href="#seasons" class="inline-flex items-center gap-2 text-xs sm:text-sm text-sky-300 hover:text-white mb-6 transition">
            <i class="fa-solid fa-arrow-left"></i>
            <span>返回所有賽季與戰績</span>
          </a>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-6 space-y-4">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-mono-tech font-semibold">
                <span>SEASON TEMPLATE</span>
                <span>·</span>
                <span>${esc(s.status)}</span>
              </div>
              <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
                ${esc(s.year)} Season – <span class="text-sky-400">${esc(s.gameName)}</span>
              </h1>
              <p class="font-mono-tech text-base sm:text-lg text-amber-300 font-semibold">
                <i class="fa-solid fa-robot mr-2"></i>機型代號：${esc(s.robotName)}
              </p>
              <p class="text-slate-200 leading-relaxed text-base">${esc(s.summary)}</p>

              <!-- 工程資源 4 捷徑（對標 Team 254 /frc/2026/） -->
              <div class="flex flex-wrap gap-2.5 pt-2">
                <a href="${esc(s.tbaSeasonUrl || `https://www.thebluealliance.com/team/7632/${s.year}`)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold transition">
                  <i class="fa-solid fa-trophy"></i><span>TBA ${esc(s.year)} 官方戰績</span>
                </a>
                <a href="${esc(s.media.githubUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold transition">
                  <i class="fa-brands fa-github"></i><span>GitHub 程式碼</span>
                </a>
                ${s.techBinderUrl ? `
                  <a href="${esc(s.techBinderUrl)}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold transition">
                    <i class="fa-solid fa-file-pdf text-amber-300"></i><span>Tech Binder 技術手冊</span>
                  </a>
                ` : ""}
                <a href="${esc(s.media.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold transition">
                  <i class="fa-brands fa-youtube text-red-400"></i><span>賽季精華影音</span>
                </a>
              </div>
            </div>

            <div class="lg:col-span-6">
              ${s.heroImage ? `
                <div class="rounded-2xl overflow-hidden border border-sky-400/30 shadow-2xl bg-slate-900">
                  <img src="${esc(s.heroImage)}"
                    ${s.heroImageFallback ? `onerror="this.onerror=null;this.src='${esc(s.heroImageFallback)}';"` : ""}
                    alt="${esc(s.year)} ${esc(s.robotName)} 實機照"
                    class="w-full h-72 sm:h-80 object-cover" />
                </div>
              ` : `
                <div class="rounded-2xl p-2 bg-white/5 border border-sky-400/25 shadow-2xl">
                  <img src="./assets/hero-robot.svg" alt="${esc(s.robotName)} 機型架構示意圖" class="w-full h-auto rounded-xl" />
                </div>
              `}
            </div>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <!-- 1.5 本季賽制簡介 (The Game) + 01–05 核心編號規格 -->
        ${s.gameOverview || (s.numberedSpecs && s.numberedSpecs.length) ? `
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            ${s.gameOverview ? `
              <div class="${s.numberedSpecs ? "lg:col-span-5" : "lg:col-span-12"} tech-card p-6 space-y-3">
                <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">THE GAME · 本季賽制簡介</p>
                <h2 class="text-xl font-extrabold text-slate-900">${esc(s.year)} ${esc(s.gameName)} 賽場任務</h2>
                <p class="text-sm text-slate-600 leading-relaxed">${esc(s.gameOverview)}</p>
              </div>
            ` : ""}
            ${s.numberedSpecs && s.numberedSpecs.length ? `
              <div class="lg:col-span-7 tech-card p-6 space-y-4">
                <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">SPECIFICATIONS · 子系統精要規格</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  ${s.numberedSpecs.map((ns) => `
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-3">
                      <span class="font-mono-tech text-sm font-extrabold text-blue-700 shrink-0">${esc(ns.no)}</span>
                      <div>
                        <div class="text-xs font-extrabold text-slate-900">${esc(ns.title)}</div>
                        <p class="text-xs text-slate-600 mt-0.5 leading-relaxed">${esc(ns.detail)}</p>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
            ` : ""}
          </div>
        ` : ""}

        <!-- 2. 機型規格與關鍵技術（標準 3 欄卡片） -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">TECHNICAL ARCHITECTURE</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">機型規格與關鍵技術</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="tech-card p-6 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center"><i class="fa-solid fa-gears"></i></div>
                <div>
                  <h3 class="font-bold text-lg text-slate-900">機構設計亮點</h3>
                  <p class="font-mono-tech text-xs text-slate-500">Mechanical & CAD</p>
                </div>
              </div>
              <ul class="space-y-2.5 text-sm text-slate-700">
                ${s.specs.mechanical.map((item) => `<li class="flex items-start gap-2.5"><i class="fa-solid fa-check text-blue-600 mt-1 text-xs shrink-0"></i><span>${esc(item)}</span></li>`).join("")}
              </ul>
            </div>

            <div class="tech-card p-6 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center"><i class="fa-solid fa-bolt"></i></div>
                <div>
                  <h3 class="font-bold text-lg text-slate-900">電控與感測系統</h3>
                  <p class="font-mono-tech text-xs text-slate-500">Electrical & Controls</p>
                </div>
              </div>
              <ul class="space-y-2.5 text-sm text-slate-700">
                ${s.specs.electrical.map((item) => `<li class="flex items-start gap-2.5"><i class="fa-solid fa-check text-amber-600 mt-1 text-xs shrink-0"></i><span>${esc(item)}</span></li>`).join("")}
              </ul>
            </div>

            <div class="tech-card p-6 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center"><i class="fa-solid fa-code"></i></div>
                <div>
                  <h3 class="font-bold text-lg text-slate-900">程式與自動化演算法</h3>
                  <p class="font-mono-tech text-xs text-slate-500">Software & Vision</p>
                </div>
              </div>
              <ul class="space-y-2.5 text-sm text-slate-700">
                ${s.specs.programming.map((item) => `<li class="flex items-start gap-2.5"><i class="fa-solid fa-check text-cyan-600 mt-1 text-xs shrink-0"></i><span>${esc(item)}</span></li>`).join("")}
              </ul>
            </div>
          </div>
        </div>

        <!-- 3. 比賽結果與獲獎紀錄 -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">RESULTS & IMPACT</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">比賽結果與獲獎紀錄</h2>
          </div>
          <div class="space-y-5">
            ${s.results.map((res) => `
              <div class="tech-card p-6">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <h3 class="text-lg sm:text-xl font-bold text-slate-900">
                    <i class="fa-solid fa-location-dot text-blue-600 mr-2"></i>${esc(res.event)}
                  </h3>
                  <span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 self-start">
                    <i class="fa-solid fa-ranking-star"></i><span>${esc(res.ranking)}</span>
                  </span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                  ${res.awards.map((aw) => aw.isMilestone ? `
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                      <div class="font-bold text-slate-900 flex items-center gap-2">
                        <i class="fa-solid fa-flag-checkered text-sky-400"></i><span>${esc(aw.name)}</span>
                      </div>
                      <p class="text-sm text-slate-600 leading-relaxed"><strong class="text-slate-900">賽事里程碑：</strong>${esc(aw.reason)}</p>
                    </div>
                  ` : `
                    <div class="rounded-xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-1.5">
                      <div class="font-bold text-amber-950 flex items-center gap-2">
                        <i class="fa-solid fa-trophy text-amber-500"></i><span>${esc(aw.name)}</span>
                      </div>
                      <p class="text-sm text-slate-700 leading-relaxed"><strong class="text-slate-900">獲獎關鍵原因：</strong>${esc(aw.reason)}</p>
                    </div>
                  `).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 4. 賽場實影與多媒體資源 -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-7 tech-card p-6 space-y-3">
            <h3 class="font-bold text-base text-slate-900 flex items-center gap-2">
              <i class="fa-solid fa-photo-film text-blue-600"></i>
              <span>${s.media.youtubeEmbedUrl ? "賽季精華影片" : (s.galleryImage ? "賽季代表實況影像" : "比賽精華與機器人展示影片")}</span>
            </h3>
            ${s.media.youtubeEmbedUrl ? `
              <div class="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-black">
                <iframe src="${esc(s.media.youtubeEmbedUrl)}"
                  title="${esc(s.year)} ${esc(s.gameName)} 賽季精華影片"
                  class="w-full h-full"
                  loading="lazy"
                  frameborder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen></iframe>
              </div>
            ` : (s.galleryImage ? `
              <div class="rounded-xl overflow-hidden border border-slate-200">
                <img src="${esc(s.galleryImage)}" alt="${esc(s.galleryCaption || s.year)}" class="w-full h-72 object-cover" />
                ${s.galleryCaption ? `<div class="px-4 py-2.5 text-xs text-slate-600 bg-slate-50">${esc(s.galleryCaption)}</div>` : ""}
              </div>
            ` : `
              <div class="aspect-video rounded-xl bg-slate-900 text-slate-200 flex flex-col items-center justify-center p-6 text-center space-y-3 border border-slate-700">
                <i class="fa-brands fa-youtube text-4xl text-red-500"></i>
                <p class="font-semibold">前往 Team 7632 官方 YouTube 頻道觀看 ${esc(s.year)} 賽季精華</p>
                <a href="${esc(s.media.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer"
                  class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition">
                  開啟官方 YouTube 頻道
                </a>
              </div>
            `)}
          </div>

          <div class="lg:col-span-5 flex flex-col justify-between gap-4">
            ${s.media.youtubeEmbedUrl && s.galleryImage ? `
              <div class="tech-card overflow-hidden">
                <img src="${esc(s.galleryImage)}" alt="${esc(s.galleryCaption || s.year)}" loading="lazy" class="w-full h-44 object-cover" />
                ${s.galleryCaption ? `<div class="px-4 py-2 text-xs text-slate-600 bg-slate-50">${esc(s.galleryCaption)}</div>` : ""}
              </div>
            ` : ""}
            <div class="tech-card p-6 space-y-3 flex-1">
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">ENGINEERING NOTEBOOK</p>
              <h3 class="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <i class="fa-solid fa-book-open text-amber-400"></i><span>本季工程筆記與研發摘要</span>
              </h3>
              <p class="text-sm text-slate-600 leading-relaxed">${esc(s.media.notebookSummary)}</p>
              <div class="pt-3 border-t border-slate-100 flex flex-wrap gap-2 text-xs text-slate-500">
                <span class="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 font-mono-tech">Robot: ${esc(s.robotName)}</span>
                <span class="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 font-mono-tech">Season: ${esc(s.year)}</span>
              </div>
            </div>
            <a href="#sponsors" class="tech-card p-5 flex items-center justify-between gap-3 hover:border-amber-400/60 transition group">
              <div>
                <div class="text-xs font-bold text-amber-400">SUPPORT TEAM 7632</div>
                <div class="text-sm font-extrabold text-slate-900 mt-0.5">想進一步了解本季技術或支持 2027 賽季？</div>
              </div>
              <i class="fa-solid fa-arrow-right text-amber-400 transition-transform group-hover:translate-x-1"></i>
            </a>
          </div>
        </div>

        <!-- Prev / Next Season Switcher -->
        <div class="flex items-center justify-between pt-6 border-t border-slate-200 gap-4">
          ${newer ? `<a href="#season/${esc(newer.year)}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-sm font-semibold text-slate-800 transition"><i class="fa-solid fa-arrow-left text-blue-600"></i><span>${esc(newer.year)} ${esc(newer.gameName)}</span></a>` : `<span></span>`}
          ${older ? `<a href="#season/${esc(older.year)}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-sm font-semibold text-slate-800 transition"><span>${esc(older.year)} ${esc(older.gameName)}</span><i class="fa-solid fa-arrow-right text-blue-600"></i></a>` : `<span></span>`}
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 頁面 4：領航與推廣（社會影響力實績專頁：數據看板 + 科技人才中心 + SDGs + 開源資源 + 25 筆實績）
  // =========================================================================
  function getEventCategoryGroup(cat) {
    const c = String(cat || "");
    if (/培訓|領航|技術發表/.test(c)) return "跨校領航與培訓";
    if (/科普|展覽|夏令營/.test(c)) return "科普展覽與營隊";
    if (/國際/.test(c)) return "國際交流";
    return "公益、授旗與媒體";
  }

  function isSpecificEventUrl(url) {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    const normalized = url.replace(/\/+$/, "").toLowerCase();
    const genericRoots = [
      "https://www.facebook.com/frcteam7632",
      "https://www.instagram.com/frc_team_7632",
      "https://www.youtube.com/@frcteam-7632"
    ];
    return !genericRoots.includes(normalized);
  }

  function renderOutreach() {
    const csr = DATA.csr;
    const fb = DATA.site.socials.find((s) => s.id === "facebook");
    const ig = DATA.site.socials.find((s) => s.id === "instagram");
    const yt = DATA.site.socials.find((s) => s.id === "youtube");

    const years = ["全部", ...Array.from(new Set(DATA.events.map((e) => e.year || (e.date || "").slice(0, 4)).filter(Boolean)))];
    const catGroups = ["全部", "跨校領航與培訓", "科普展覽與營隊", "國際交流", "公益、授旗與媒體"];

    const filtered = DATA.events.filter((e) => {
      const yr = e.year || (e.date || "").slice(0, 4);
      const passYear = activeEventYear === "全部" || yr === activeEventYear;
      const passCat = activeEventCat === "全部" || getEventCategoryGroup(e.category) === activeEventCat;
      return passYear && passCat;
    });

    const mentoredSchools = [
      "新北市 FRC 扎根計畫 7 校總籌",
      "石碇高中",
      "錦和高中",
      "樹林高中",
      "三民高中",
      "泰山高中",
      "中和高中"
    ];

    return `
      <!-- 1. Hero：領航定位與科技人才中心 -->
      <section class="page-banner-photo text-white py-16 lg:py-20">
        ${renderBannerBackdrop("outreach")}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-amber-400">LEADERSHIP, SDGS & STEM IMPACT · EST. 2015</p>
            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2 drop-shadow">領航與推廣｜社會影響力與創客實績</h1>
            <p class="text-slate-200 mt-3 max-w-2xl text-sm sm:text-base leading-relaxed">
              自 2020 年以來，我們作為新北市 FRC 的領航團隊，持續攜手新隊伍共同成長、培育下一代創客人才，並在 2026 年 11 月迎來新里程碑，成立「新北市 AI × FRC 科技人才中心」。
            </p>
          </div>
          <a href="#csr"
            class="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shrink-0 shadow-lg transition">
            <i class="fa-solid fa-handshake"></i>
            <span>了解企業 CSR 合作方案</span>
          </a>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <!-- 2. 影響力數據看板 (Impact in Numbers — 置頂 3 秒看懂量化成果) -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">IMPACT IN NUMBERS</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">歷年推廣影響力數據看板</h2>
            <p class="text-slate-600 text-sm mt-1">以量化成果呈現校園紮根、跨校輔導與社會推廣之實際效益</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            ${csr.impactMetrics.map((m) => `
              <div class="tech-card p-6 space-y-3">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                  <i class="fa-solid ${esc(m.icon)}"></i>
                </div>
                <div class="font-mono-tech text-2xl sm:text-3xl font-extrabold text-blue-700">${esc(m.value)}</div>
                <p class="text-sm text-slate-600 leading-relaxed">${esc(m.label)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 2.5 新北市 AI × FRC 科技人才中心與跨校領航基地 -->
        <div class="tech-card p-6 sm:p-8 space-y-5 border-l-4 border-l-amber-400">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div class="space-y-1.5">
              <span class="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                <i class="fa-solid fa-microchip"></i>
                <span>2026.11 NEW MILESTONE · 新北市 AI × FRC 科技人才中心</span>
              </span>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900">從單校奪冠到跨校共好：打造新北市 AI 與機器人實作基地</h2>
              <p class="text-sm text-slate-600 max-w-3xl leading-relaxed">
                依託安康高中十餘年創客教學能量與 FRC 7632 國際賽實戰經驗，中心整合跨校新手培訓、Jetson Orin Nano 邊緣 AI 實作、偏鄉與親子科普營隊，讓更多新北學子共享世界級工程教育資源。
              </p>
            </div>
            <a href="#csr" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shrink-0 transition self-start lg:self-center">
              <i class="fa-solid fa-handshake"></i><span>洽詢中心共建與合辦營隊</span>
            </a>
          </div>
          <div class="pt-4 border-t border-slate-100">
            <div class="text-xs font-bold text-slate-500 mb-2.5">歷年跨校聯訓與領航輔導友校：</div>
            <div class="flex flex-wrap gap-2">
              ${mentoredSchools.map((sc) => `
                <span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full bg-slate-50 text-slate-700 border border-slate-200">
                  <i class="fa-solid fa-school text-amber-400 text-xs"></i>
                  <span>${esc(sc)}</span>
                </span>
              `).join("")}
            </div>
          </div>
        </div>

        <!-- 3. 對應聯合國永續發展目標 (SDGs) -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">UN SUSTAINABLE DEVELOPMENT GOALS</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">對應的永續發展目標（SDGs）</h2>
            <p class="text-slate-600 text-sm mt-1">將 FRC 工程教育轉化為可衡量的社會永續影響力，直接對應企業 ESG 指標</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${csr.sdgs.map((sdg) => `
              <div class="tech-card p-6 space-y-4">
                <div class="flex items-center justify-between gap-3">
                  <span class="inline-flex items-center gap-2 font-mono-tech text-xs font-extrabold px-3 py-1.5 rounded-lg text-white shadow-sm"
                    style="background-color: ${esc(sdg.color)}">
                    <i class="fa-solid ${esc(sdg.icon)}"></i>
                    <span>${esc(sdg.code)}</span>
                  </span>
                  <span class="font-mono-tech text-[11px] text-slate-400 uppercase">${esc(sdg.titleEn)}</span>
                </div>
                <h3 class="text-xl font-extrabold text-slate-900">${esc(sdg.code)}｜${esc(sdg.title)}</h3>
                <p class="text-sm text-slate-600 leading-relaxed">${esc(sdg.desc)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 3.5 開源技術與培訓教材（對標 Team 254 /resources/ 精神） -->
        <div>
          <div class="mb-7">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">OPEN RESOURCES · 開源共享與教學教材</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">開源程式碼、AI 專題與跨校培訓資源</h2>
            <p class="text-slate-600 text-sm mt-1">秉持 FIRST 開放共享精神，將隊內研發與培訓經驗轉化為新創隊伍可複用的公開教材</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${(DATA.openResources || []).map((res) => {
              const isExt = res.url && res.url.startsWith("http");
              return `
                <article class="tech-card p-6 flex flex-col justify-between space-y-4">
                  <div class="space-y-3">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono-tech text-[11px] font-bold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">${esc(res.tag)}</span>
                      <i class="${esc(res.icon)} text-xl text-blue-600"></i>
                    </div>
                    <h3 class="text-lg font-extrabold text-slate-900">${esc(res.title)}</h3>
                    <p class="text-sm text-slate-600 leading-relaxed">${esc(res.desc)}</p>
                  </div>
                  <div class="pt-4 border-t border-slate-100">
                    <a href="${esc(res.url)}" ${isExt ? 'target="_blank" rel="noopener noreferrer"' : ""}
                      class="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline">
                      <span>${esc(res.ctaText)}</span>
                      <i class="fa-solid ${isExt ? "fa-arrow-up-right-from-square" : "fa-arrow-right"} text-xs"></i>
                    </a>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </div>

        <!-- 3.8 7632 與國際接軌交流名單 -->
        ${DATA.internationalExchanges && DATA.internationalExchanges.length ? `
          <div class="tech-card p-6 sm:p-7 space-y-4">
            <div>
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">GLOBAL EXCHANGE · 7632 與國際接軌</p>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">跨國隊伍與海外教育代表團交流紀錄</h2>
            </div>
            <div class="flex flex-wrap gap-2">
              ${DATA.internationalExchanges.map((ex) => `
                <span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full bg-slate-50 text-slate-700 border border-slate-200">
                  <i class="fa-solid fa-globe text-blue-600 text-xs"></i>
                  <span>${esc(ex)}</span>
                </span>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <!-- 4. 2020–2026 創客推廣與領航實績列表（支援年份＋類別雙重篩選，桌機雙欄精煉呈現） -->
        <div class="space-y-6">
          <div class="space-y-4">
            <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">MAKER JOURNEY · 2020–2026</p>
                <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">歷年推廣與跨校領航實績（共 ${DATA.events.length} 筆）</h2>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                ${years.map((yr) => {
                  const cnt = yr === "全部"
                    ? DATA.events.length
                    : DATA.events.filter((e) => (e.year || (e.date || "").slice(0, 4)) === yr).length;
                  return `
                    <button type="button" data-event-year="${esc(yr)}"
                      class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition border ${
                        activeEventYear === yr
                          ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-700"
                      }">
                      ${yr === "全部" ? `全部年份 (${cnt})` : `${esc(yr)} (${cnt})`}
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            <!-- 類別快速篩選 -->
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <span class="text-xs font-bold text-slate-500 mr-1"><i class="fa-solid fa-filter mr-1"></i>主題分類：</span>
              ${catGroups.map((cat) => {
                const cnt = cat === "全部"
                  ? DATA.events.length
                  : DATA.events.filter((e) => getEventCategoryGroup(e.category) === cat).length;
                return `
                  <button type="button" data-event-cat="${esc(cat)}"
                    class="px-3 py-1 rounded-lg text-xs font-bold transition border ${
                      activeEventCat === cat
                        ? "bg-amber-400 text-slate-950 border-amber-400"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-400"
                    }">
                    ${esc(cat)} (${cnt})
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          ${filtered.length ? `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${filtered.map((ev) => {
                const hasPhotos = Array.isArray(ev.images) && ev.images.some((im) => im.url);
                const showLink = isSpecificEventUrl(ev.linkUrl);
                return `
                  <article class="tech-card p-5 flex flex-col justify-between ${hasPhotos ? "md:col-span-2" : ""} ${ev.highlight ? "border-l-4 border-l-amber-400" : ""}">
                    <div class="grid grid-cols-1 ${hasPhotos ? "lg:grid-cols-12" : ""} gap-5 items-center">
                      <div class="${hasPhotos ? "lg:col-span-7" : ""} space-y-2">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="font-mono-tech text-xs font-bold px-2.5 py-0.5 rounded bg-slate-900 text-amber-300">${esc(ev.date)}</span>
                          <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">${esc(ev.category)}</span>
                          ${ev.highlight ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"><i class="fa-solid fa-star text-amber-500 mr-1"></i>重點里程碑</span>` : ""}
                        </div>
                        <h3 class="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">${esc(ev.title)}</h3>
                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${esc(ev.summary)}</p>
                        ${showLink ? `
                          <div class="pt-1">
                            <a href="${esc(ev.linkUrl)}" target="_blank" rel="noopener noreferrer"
                              class="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline">
                              <i class="fa-solid fa-arrow-up-right-from-square"></i>
                              <span>${esc(ev.linkLabel || "查看專屬紀錄")}</span>
                            </a>
                          </div>
                        ` : ""}
                      </div>

                      ${hasPhotos ? `
                        <div class="lg:col-span-5 grid grid-cols-2 gap-3">
                          ${ev.images.slice(0, 2).map((img) => `
                            <div class="photo-slot">
                              <img src="${esc(img.url)}" alt="${esc(img.label)}" loading="lazy" />
                            </div>
                          `).join("")}
                        </div>
                      ` : ""}
                    </div>
                  </article>
                `;
              }).join("")}
            </div>
          ` : `
            <div class="tech-card p-8 text-center text-sm text-slate-500">
              此年份與主題分類組合尚無紀錄，請切換為「全部年份」或「全部」檢視完整 25 筆歷程。
            </div>
          `}

          <!-- 統一社群相簿與影音入口（避免每張卡重複連向同一個首頁） -->
          <div class="rounded-2xl bg-slate-50 border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-3 text-sm text-slate-600">
              <i class="fa-solid fa-photo-film text-amber-400 text-lg shrink-0"></i>
              <span>想瀏覽更多活動現場實拍照片、營隊花絮與最新推廣預告？歡迎追蹤 FRC Team 7632 官方社群！</span>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              ${fb ? `<a href="${esc(fb.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-800 transition"><i class="fa-brands fa-facebook text-blue-600"></i><span>Facebook 相簿</span></a>` : ""}
              ${ig ? `<a href="${esc(ig.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-800 transition"><i class="fa-brands fa-instagram text-pink-500"></i><span>Instagram 動態</span></a>` : ""}
              ${yt ? `<a href="${esc(yt.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-800 transition"><i class="fa-brands fa-youtube text-red-500"></i><span>YouTube 影音</span></a>` : ""}
            </div>
          </div>
        </div>

        <!-- 5. 導流至「企業合作與贊助」 -->
        <div class="championship-cta-banner rounded-2xl bg-slate-900 text-white p-7 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div class="space-y-1.5">
            <div class="font-mono-tech text-xs text-sky-400">CO-CREATE IMPACT · 攜手推廣科技教育</div>
            <h3 class="text-xl font-extrabold">對我們的人才培育計畫感興趣嗎？</h3>
            <p class="text-sm text-slate-300">歡迎了解「企業 CSR / ESG 永續合作方案」與「2027 年度賽季贊助」，與新北市 AI × FRC 科技人才中心共創下一個影響力。</p>
          </div>
          <a href="#csr" class="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shrink-0 transition">
            前往企業合作與贊助 →
          </a>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 頁面 5：企業合作與贊助（單一企業共創入口：年度感謝牆 + 雙軌方案切換 + 整合洽詢窗口）
  // =========================================================================
  function buildSponsorYearHistoryMap(byYear) {
    const map = new Map();
    (byYear || []).forEach((yg) => {
      (yg.tiers || []).forEach((tier) => {
        (tier.items || []).forEach((item) => {
          if (item.isRecruitingSlot || !item.name) return;
          if (!map.has(item.name)) {
            map.set(item.name, { item, years: new Set() });
          }
          map.get(item.name).years.add(yg.year);
        });
      });
    });
    return map;
  }

  function renderSponsorCard(item, historyMap) {
    if (item.isRecruitingSlot) {
      return `
        <button type="button" data-scroll-contact="true"
          class="sponsor-tile group !border-dashed !border-amber-400/60 hover:!border-amber-400 text-center cursor-pointer">
          <div class="w-10 h-10 rounded-full bg-amber-400/15 text-amber-300 flex items-center justify-center mb-2">
            <i class="fa-solid fa-plus text-base"></i>
          </div>
          <div class="text-sm sm:text-base font-extrabold text-amber-300 leading-snug">${esc(item.name)}</div>
          <div class="text-[11px] text-slate-400 mt-1">${esc(item.category)}</div>
          <span class="mt-2 text-[11px] font-bold text-amber-400">點此洽詢 2027 合作方案 <i class="fa-solid fa-arrow-down ml-1"></i></span>
        </button>
      `;
    }

    const hist = historyMap.get(item.name);
    const yearsArr = hist ? Array.from(hist.years).sort() : [];
    const multiYearBadge = yearsArr.length >= 2
      ? `<span class="inline-flex items-center gap-1 text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40 mb-1.5"><i class="fa-solid fa-medal text-amber-400"></i>連續支持 (${yearsArr.join("·")})</span>`
      : "";

    const hasExternal = item.url && /^https?:\/\//i.test(item.url);
    const tag = hasExternal ? "a" : "div";
    const attrs = hasExternal ? `href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"` : "";

    return `
      <${tag} ${attrs} class="sponsor-tile group">
        ${multiYearBadge}
        ${item.logoUrl ? `
          <img src="${esc(item.logoUrl)}" alt="${esc(item.name)}" loading="lazy" />
        ` : `
          <div class="text-center space-y-1">
            <div class="text-[11px] font-semibold text-blue-600">${esc(item.category)}</div>
            <div class="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-blue-700 transition leading-snug">${esc(item.name)}</div>
            <div class="text-[11px] font-mono-tech text-slate-400 leading-tight">${esc(item.nameEn)}</div>
          </div>
        `}
        ${hasExternal ? `<span class="mt-2 text-[11px] text-blue-600 opacity-0 group-hover:opacity-100 transition">前往官網 <i class="fa-solid fa-arrow-up-right-from-square"></i></span>` : ""}
      </${tag}>
    `;
  }

  function renderCrowdfundingSection(cf) {
    if (!cf || cf.status === "hidden") return "";
    const isActive = cf.status === "active";
    return `
      <div class="tech-card crowdfunding-card p-6 sm:p-8 bg-gradient-to-br from-white to-blue-50/40">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 font-mono-tech text-xs font-bold px-3 py-1 rounded-full ${
              isActive
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                : "bg-emerald-500/15 text-emerald-300 border border-emerald-400/40"
            }">
              <i class="fa-solid ${isActive ? "fa-fire" : "fa-circle-check"}"></i>
              <span>FLYINGV #${esc(cf.projectId)} · ${esc(cf.badgeText || (isActive ? "募資進行中" : "已圓滿達標結案"))}</span>
            </div>
            <h3 class="text-2xl font-extrabold text-slate-900">${esc(cf.title)}</h3>
            ${cf.summaryNote ? `<p class="text-sm text-slate-600 max-w-3xl leading-relaxed">${esc(cf.summaryNote)}</p>` : ""}
          </div>
          <div class="text-left lg:text-right shrink-0">
            <div class="font-mono-tech text-3xl font-extrabold text-blue-700">${esc(cf.raisedText)}</div>
            <div class="text-xs font-semibold text-slate-500">${esc(cf.goalText)}</div>
            <a href="${esc(cf.url)}" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-blue-700 hover:underline">
              <span>${isActive ? "前往 FlyingV 立即支持" : "查看 2026 募資結案紀錄"}</span>
              <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </a>
          </div>
        </div>

        <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden my-5">
          <div class="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 rounded-full" style="width: ${cf.progressPercent}%"></div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          ${cf.breakdown.map((b) => `
            <div class="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
              <div class="font-mono-tech text-lg font-extrabold text-blue-700">${esc(b.pct)} <span class="text-sm font-bold text-slate-900">· ${esc(b.title)}</span></div>
              <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${esc(b.desc)}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderSponsors() {
    const sp = DATA.sponsors;
    const csr = DATA.csr;
    const cf = sp.crowdfunding;
    const byYear = sp.byYear || [];
    const contact = DATA.site.contact;
    const fb = DATA.site.socials.find((s) => s.id === "facebook");
    const ig = DATA.site.socials.find((s) => s.id === "instagram");
    const historyMap = buildSponsorYearHistoryMap(byYear);

    const isAllView = activeSponsorYear === "ALL";
    const selectedYearObj = byYear.find((y) => y.year === activeSponsorYear) || byYear[0];
    const allUniqueSponsors = Array.from(historyMap.values());
    const isCSRMode = activePartnerMode === "csr";

    return `
      <!-- 1. Hero：單一企業合作、CSR 與贊助總入口 -->
      <section class="page-banner-photo text-white py-16 lg:py-20">
        ${renderBannerBackdrop("sponsors")}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div class="max-w-2xl space-y-3">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-amber-400">PARTNERSHIPS · CSR / ESG & ANNUAL SPONSORS</p>
            <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-tight drop-shadow">攜手實踐 CSR × 科技教育永續</h1>
            <p class="text-slate-200 text-sm sm:text-base leading-relaxed">
              無論您希望透過 <strong>CSR / ESG 公益營隊與志工共創</strong>產出可量化的社會影響力（S），或是提供 <strong>2027 賽季研發經費、加工設備與技術贊助</strong>，皆可在此找到最適合的合作方案。
            </p>
            <div class="pt-1">
              <a href="#about" class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4">
                <i class="fa-solid fa-circle-info"></i>
                <span>初次接觸 FRC？30 秒看懂全球最高殿堂高中機器人賽價值 →</span>
              </a>
            </div>
          </div>
          <div class="flex flex-wrap gap-3 shrink-0">
            <button type="button" data-scroll-contact="true"
              class="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold shadow-lg transition">
              <i class="fa-solid fa-calendar-check"></i>
              <span>預約企業合作諮詢</span>
            </button>
            <a href="${esc(contact.csrProposalPdfUrl)}" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-black/55 hover:bg-black/75 border border-white/30 backdrop-blur text-white font-bold transition">
              <i class="fa-solid fa-book-open text-amber-300"></i>
              <span>線上閱覽 2027 合作企劃書</span>
            </a>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <!-- 2. 年度贊助夥伴感謝牆（2027 / 2026 / 歷年榮譽總覽） -->
        <div class="space-y-8">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">ANNUAL SPONSORS ARCHIVE</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">歷年與當季夥伴感謝牆</h2>
              <p class="text-slate-600 text-sm mt-1">當年度合作夥伴享有優先曝光，歷年夥伴完整歸檔致謝；連續支持自動標註榮譽勳章</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              ${byYear.map((y) => `
                <button type="button" data-sponsor-year="${esc(y.year)}"
                  class="px-4 py-2 rounded-full text-sm font-bold border transition ${
                    activeSponsorYear === y.year
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-400"
                  }">
                  ${esc(y.label)}
                </button>
              `).join("")}
              <button type="button" data-sponsor-year="ALL"
                class="px-4 py-2 rounded-full text-sm font-bold border transition ${
                  isAllView
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-400"
                }">
                歷年榮譽總覽 (${allUniqueSponsors.length})
              </button>
            </div>
          </div>

          ${isAllView ? `
            <div class="space-y-4">
              <div class="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3.5 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <i class="fa-solid fa-crown text-amber-400"></i>
                  <span>彙整歷年所有支持 FRC Team 7632 的產官學與公益夥伴（自動去重並標示連續支持紀錄）。<strong>2027 新賽季企業合作與贊助現正開放洽詢！</strong></span>
                </div>
                <button type="button" data-scroll-contact="true"
                  class="text-xs font-extrabold text-amber-300 hover:underline shrink-0 self-start sm:self-auto">
                  成為 2027 贊助夥伴 <i class="fa-solid fa-arrow-down ml-1"></i>
                </button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                ${allUniqueSponsors.map(({ item }) => renderSponsorCard(item, historyMap)).join("")}
              </div>
            </div>
          ` : `
            <div class="space-y-8">
              <div class="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3.5 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <i class="fa-solid ${selectedYearObj.recruiting ? "fa-bullhorn" : "fa-award"} text-amber-400"></i>
                  <span><strong>${esc(selectedYearObj.label)}：</strong>${esc(selectedYearObj.statusNote)}</span>
                </div>
                ${selectedYearObj.recruiting && byYear.length > 1 ? `
                  <button type="button" data-sponsor-year="${esc(byYear[1].year)}"
                    class="text-xs font-extrabold text-amber-300 hover:underline shrink-0 self-start sm:self-auto">
                    查看 ${esc(byYear[1].year)} 賽季完整感謝牆 <i class="fa-solid fa-arrow-right ml-1"></i>
                  </button>
                ` : ""}
              </div>

              ${selectedYearObj.tiers.map((tier) => `
                <div class="space-y-4">
                  <div class="flex items-baseline gap-3 border-b border-slate-200 pb-2">
                    <h3 class="text-lg font-bold text-slate-900">${esc(tier.tierName)}</h3>
                    <span class="font-mono-tech text-xs text-slate-500 uppercase">${esc(tier.tierNameEn)}</span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    ${tier.items.map((item) => renderSponsorCard(item, historyMap)).join("")}
                  </div>
                </div>
              `).join("")}
            </div>
          `}
        </div>

        <!-- 3. 雙軌合作模式切換（零重疊：CSR / ESG 專案共創 vs 2027 賽季贊助與募資） -->
        <div id="partner-tracks" class="space-y-10">
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-4 border-b border-slate-200">
            <div>
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">TWO COLLABORATION TRACKS</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">選擇最適合您的合作方法</h2>
              <p class="text-slate-600 text-sm mt-1">依企業目標切換檢視「CSR / ESG 永續專案共創」或「2027 賽季經費與設備贊助」</p>
            </div>

            <!-- Dual Track Switcher -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
              <button type="button" data-partner-mode="csr"
                class="px-5 py-3 rounded-xl text-left border transition flex items-start gap-3 ${
                  isCSRMode
                    ? "bg-blue-600 text-white border-blue-600 shadow-lg"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                }">
                <i class="fa-solid fa-earth-asia mt-1 text-base shrink-0"></i>
                <div>
                  <div class="text-sm font-extrabold">方式一｜企業 CSR / ESG 共創</div>
                  <div class="text-[11px] font-medium opacity-80 mt-0.5">STEM 營隊・企業志工日・ESG 結案報告</div>
                </div>
              </button>
              <button type="button" data-partner-mode="sponsorship"
                class="px-5 py-3 rounded-xl text-left border transition flex items-start gap-3 ${
                  !isCSRMode
                    ? "bg-blue-600 text-white border-blue-600 shadow-lg"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                }">
                <i class="fa-solid fa-trophy mt-1 text-base shrink-0"></i>
                <div>
                  <div class="text-sm font-extrabold">方式二｜2027 賽季贊助與募資</div>
                  <div class="text-[11px] font-medium opacity-80 mt-0.5">臺荷雙賽 390 萬預算・清寒圓夢・三階回饋</div>
                </div>
              </button>
            </div>
          </div>

          ${isCSRMode ? `
            <!-- 方式一：企業 CSR / ESG 專案共創 -->
            <div class="space-y-12">
              <!-- A/B/C 三大共創方案 -->
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                ${csr.packages.map((pkg) => `
                  <article class="tech-card p-6 sm:p-7 flex flex-col justify-between ${pkg.featured ? "ring-2 ring-amber-400" : ""}">
                    <div class="space-y-4">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-mono-tech text-xs font-extrabold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">${esc(pkg.code)}</span>
                        <i class="fa-solid ${esc(pkg.icon)} text-xl text-blue-600"></i>
                      </div>
                      <div>
                        <h3 class="text-xl font-extrabold text-slate-900">${esc(pkg.name)}</h3>
                        <p class="font-mono-tech text-[11px] text-slate-400 mt-0.5">${esc(pkg.nameEn)}</p>
                      </div>
                      <div class="space-y-3 pt-2 border-t border-slate-100 text-sm">
                        <div>
                          <div class="text-xs font-bold text-blue-700 mb-1">核心內容</div>
                          <p class="text-slate-700 leading-relaxed">${esc(pkg.core)}</p>
                        </div>
                        <div class="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5">
                          <div class="text-xs font-bold text-amber-900 mb-1"><i class="fa-solid fa-bullseye mr-1"></i>企業可認列 KPI</div>
                          <p class="text-xs sm:text-sm text-amber-950 leading-relaxed">${esc(pkg.kpi)}</p>
                        </div>
                        <div>
                          <div class="text-xs font-bold text-slate-500 mb-1">適合對象</div>
                          <p class="text-slate-600 leading-relaxed">${esc(pkg.audience)}</p>
                        </div>
                      </div>
                    </div>
                    <div class="pt-6 mt-6 border-t border-slate-100">
                      <button type="button" data-select-topic="${esc(pkg.code)}｜${esc(pkg.name)}"
                        class="block w-full text-center py-3 rounded-xl font-extrabold text-sm transition ${pkg.featured ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"}">
                        預約洽詢此方案
                      </button>
                    </div>
                  </article>
                `).join("")}
              </div>

              <!-- 結案交付項目（4 項） -->
              <div>
                <div class="mb-6">
                  <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">DELIVERABLES FOR ESG REPORTING</p>
                  <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">結案交付項目（方便納入企業年度永續報告書）</h3>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                  ${csr.deliverables.map((d) => `
                    <div class="tech-card p-5 flex items-start gap-4">
                      <div class="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center text-base shrink-0">
                        <i class="fa-solid ${esc(d.icon)}"></i>
                      </div>
                      <div class="space-y-1">
                        <div class="flex items-center gap-2">
                          <span class="font-mono-tech text-xs font-bold text-slate-400">${esc(d.no)}</span>
                          <h4 class="text-base font-extrabold text-slate-900">${esc(d.title)}</h4>
                        </div>
                        <p class="text-sm text-slate-600 leading-relaxed">${esc(d.desc)}</p>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 合作流程（4 步驟） -->
              <div>
                <div class="mb-6">
                  <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">COLLABORATION WORKFLOW</p>
                  <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">企業共創流程（4 步驟）</h3>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  ${csr.process.map((p) => `
                    <div class="tech-card p-5 space-y-2.5">
                      <span class="font-mono-tech text-2xl font-extrabold text-blue-700">${esc(p.step)}</span>
                      <h4 class="text-base font-extrabold text-slate-900">${esc(p.title)}</h4>
                      <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${esc(p.desc)}</p>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>
          ` : `
            <!-- 方式二：2027 賽季經費贊助、雙區域賽預算與募資 -->
            <div class="space-y-10">
              <!-- 2027 臺灣暨荷蘭區域賽預算概覽與清寒圓夢計畫 -->
              ${sp.fundraising2027 ? `
                <div class="tech-card crowdfunding-card p-6 sm:p-8 space-y-6">
                  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                    <div class="space-y-1.5">
                      <span class="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/50">
                        <i class="fa-solid fa-plane-departure"></i>
                        <span>2027 TAIWAN & NETHERLANDS REGIONALS · ${esc(sp.fundraising2027.deadline)}</span>
                      </span>
                      <h3 class="text-2xl font-extrabold text-slate-900">${esc(sp.fundraising2027.title)}</h3>
                      <p class="text-sm text-slate-600">${esc(sp.fundraising2027.subtitle)}</p>
                    </div>
                    <div class="flex flex-wrap gap-4 shrink-0">
                      <div class="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-right">
                        <div class="text-[11px] font-bold text-slate-500">年度總預算</div>
                        <div class="font-mono-tech text-xl font-extrabold text-slate-900">${esc(sp.fundraising2027.totalBudget)}</div>
                      </div>
                      <div class="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-right">
                        <div class="text-[11px] font-bold text-amber-900">目前尚待募集</div>
                        <div class="font-mono-tech text-xl font-extrabold text-blue-700">${esc(sp.fundraising2027.shortfall)}</div>
                        ${sp.fundraising2027.shortfallNote ? `<div class="text-[10px] text-slate-500 mt-0.5">${esc(sp.fundraising2027.shortfallNote)}</div>` : ""}
                      </div>
                    </div>
                  </div>

                  <div class="rounded-xl bg-amber-50/70 border border-amber-200 p-4 flex items-start gap-3">
                    <i class="fa-solid fa-heart text-amber-400 mt-0.5 text-base shrink-0"></i>
                    <div class="text-sm text-amber-950 leading-relaxed">
                      <strong>清寒學子出國圓夢計畫：</strong>${esc(sp.fundraising2027.scholarshipHighlight)}
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    ${sp.fundraising2027.items.map((bi) => `
                      <div class="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-mono-tech text-xs font-extrabold text-blue-700">${esc(bi.pct)}</span>
                          <span class="font-mono-tech text-xs font-bold text-slate-900">${esc(bi.amount)}</span>
                        </div>
                        <div class="text-sm font-extrabold text-slate-900">${esc(bi.label)}</div>
                        <p class="text-xs text-slate-600 leading-relaxed">${esc(bi.desc)}</p>
                      </div>
                    `).join("")}
                  </div>
                </div>
              ` : ""}

              <!-- 2027 正式三階贊助回饋級距（一萬～五萬 / 五萬～十萬 / 十萬以上） -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                ${sp.packages.map((pkg) => `
                  <div class="tech-card p-6 flex flex-col justify-between ${pkg.featured ? "ring-2 ring-amber-400 bg-amber-50/20" : ""}">
                    <div class="space-y-4">
                      <div>
                        <span class="font-mono-tech text-[11px] font-bold uppercase ${pkg.featured ? "text-amber-700" : "text-blue-600"}">${esc(pkg.nameEn)}</span>
                        <h3 class="text-xl font-extrabold text-slate-900 mt-0.5">${esc(pkg.name)}</h3>
                        <div class="font-mono-tech text-2xl font-extrabold text-slate-900 mt-2">${esc(pkg.amount)}</div>
                      </div>
                      <ul class="space-y-2.5 text-sm text-slate-700 pt-2 border-t border-slate-100">
                        ${pkg.benefits.map((b) => `<li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-blue-600 mt-0.5 shrink-0"></i><span>${esc(b)}</span></li>`).join("")}
                      </ul>
                    </div>
                    <div class="pt-6 mt-6 border-t border-slate-100">
                      <button type="button" data-select-topic="2027 ${esc(pkg.name)} (${esc(pkg.amount)})"
                        class="block w-full text-center py-2.5 rounded-xl font-bold text-sm transition ${pkg.featured ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"}">
                        洽詢此贊助級距
                      </button>
                    </div>
                  </div>
                `).join("")}
              </div>

              <!-- 2026 FlyingV 圓滿達標透明佐證（依 status 切換） -->
              ${renderCrowdfundingSection(cf)}
            </div>
          `}
        </div>

        <!-- 3.5 捐款收據核銷說明 × 人才培育成果（對標 Team 254 /sponsorus/ 企業決策信任卡） -->
        ${sp.trustHighlights ? `
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="tech-card p-6 sm:p-7 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                  <i class="fa-solid fa-file-invoice-dollar"></i>
                </div>
                <div>
                  <p class="font-mono-tech text-[10px] font-bold uppercase text-blue-600">RECEIPT & TRANSPARENCY</p>
                  <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">${esc(sp.trustHighlights.receiptTitle)}</h3>
                </div>
              </div>
              <ul class="space-y-2.5 text-sm text-slate-600">
                ${sp.trustHighlights.receiptPoints.map((pt) => `
                  <li class="flex items-start gap-2.5">
                    <i class="fa-solid fa-circle-check text-blue-600 mt-1 text-xs shrink-0"></i>
                    <span class="leading-relaxed">${esc(pt)}</span>
                  </li>
                `).join("")}
              </ul>
              ${sp.bankAccount ? `
                <div class="rounded-xl bg-amber-50/70 border border-amber-200 p-4 space-y-2 text-xs sm:text-sm">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="font-extrabold text-amber-950 flex items-center gap-2">
                      <i class="fa-solid fa-building-columns text-amber-400"></i>
                      <span>學校保管金專戶正式匯款資訊</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <button type="button" id="copy-bank-acct-btn"
                        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] transition">
                        <i class="fa-regular fa-copy"></i><span>複製帳號</span>
                      </button>
                      <button type="button" id="copy-bank-all-btn"
                        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-amber-400/40 text-amber-200 font-bold text-[11px] transition">
                        <i class="fa-regular fa-clipboard"></i><span>複製完整資訊</span>
                      </button>
                    </div>
                  </div>
                  <div class="text-slate-700">戶名：<strong>${esc(sp.bankAccount.accountName)}</strong></div>
                  <div class="text-slate-700">銀行：${esc(sp.bankAccount.bankName)}（銀行代號 <code class="font-mono-tech">${esc(sp.bankAccount.bankCode)}</code>｜分行代號 <code class="font-mono-tech">${esc(sp.bankAccount.branchCode)}</code>｜學校代號 <code class="font-mono-tech">${esc(sp.bankAccount.schoolCode)}</code>）</div>
                  <div class="text-slate-700">帳號：<strong class="font-mono-tech text-blue-700 text-base tracking-wide">${esc(sp.bankAccount.accountNumber)}</strong></div>
                  <div class="text-xs text-slate-500 pt-1">匯款備註請填「<strong>${esc(sp.bankAccount.memo)}</strong>」，完成後請來信 <a href="mailto:${esc(contact.email)}" class="underline text-blue-700">${esc(contact.email)}</a> 或填寫下方表單通知開立正式收據。</div>
                </div>
              ` : ""}
            </div>

            <div class="tech-card p-6 sm:p-7 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                  <i class="fa-solid fa-user-graduate"></i>
                </div>
                <div>
                  <p class="font-mono-tech text-[10px] font-bold uppercase text-blue-600">STUDENT OUTCOMES</p>
                  <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">${esc(sp.trustHighlights.outcomesTitle)}</h3>
                </div>
              </div>
              <p class="text-sm text-slate-600 leading-relaxed">${esc(sp.trustHighlights.outcomesDesc)}</p>
              <ul class="space-y-2.5 text-sm text-slate-600">
                ${sp.trustHighlights.outcomesPoints.map((pt) => `
                  <li class="flex items-start gap-2.5">
                    <i class="fa-solid fa-star text-amber-400 mt-1 text-xs shrink-0"></i>
                    <span class="leading-relaxed">${esc(pt)}</span>
                  </li>
                `).join("")}
              </ul>
            </div>
          </div>
        ` : ""}

        <!-- 4. 單一整合企業聯絡、企劃書下載、QR Code 與預約諮詢表單 -->
        <div id="sponsor-contact-box" class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-6 space-y-6">
            <div class="championship-cta-banner rounded-2xl bg-slate-900 text-white p-7 space-y-4">
              <span class="font-mono-tech text-xs uppercase tracking-widest text-amber-300">LET'S CO-CREATE IMPACT</span>
              <h3 class="text-2xl font-extrabold leading-snug">${esc(csr.footerCta.title)}</h3>
              <p class="text-sm text-slate-200 leading-relaxed">${esc(csr.footerCta.desc)}</p>
              <div class="flex flex-wrap gap-2.5 pt-1">
                ${contact.csrProposalPdfUrl === contact.sponsorPacketUrl ? `
                  <a href="${esc(contact.sponsorPacketUrl)}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition">
                    <i class="fa-solid fa-book-open"></i>
                    <span>線上閱覽 2027 合作與募款企劃書</span>
                  </a>
                ` : `
                  <a href="${esc(contact.csrProposalPdfUrl)}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition">
                    <i class="fa-solid fa-book-open"></i>
                    <span>CSR / ESG 合作企劃書</span>
                  </a>
                  <a href="${esc(contact.sponsorPacketUrl)}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition">
                    <i class="fa-solid fa-download text-amber-300"></i>
                    <span>2027 賽季贊助企劃書</span>
                  </a>
                `}
              </div>
              <div class="pt-3 border-t border-white/15 space-y-1.5 text-xs sm:text-sm text-slate-300">
                <div><i class="fa-solid fa-location-dot text-amber-300 mr-2"></i>執行基地：${esc(contact.addressZh)}（新北市 AI × FRC 科技人才中心）</div>
                <div><i class="fa-regular fa-envelope text-amber-300 mr-2"></i>官方信箱：<a href="mailto:${esc(contact.email)}" class="text-amber-300 font-mono-tech underline">${esc(contact.email)}</a></div>
              </div>
            </div>

            <!-- FB & IG QR Showcase -->
            <div class="tech-card p-6 space-y-4">
              <div>
                <h3 class="font-extrabold text-slate-900">掃描追蹤 FRC 7632 官方社群</h3>
                <p class="text-xs text-slate-500 mt-0.5">掌握團隊最新賽況、研發日常與創客推廣活動</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                ${[fb, ig].filter(Boolean).map((soc) => `
                  <a href="${esc(soc.url)}" target="_blank" rel="noopener noreferrer"
                    class="rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center hover:border-blue-400 transition bg-slate-50/60">
                    <img src="${esc(soc.qrUrl)}" alt="${esc(soc.name)} QR Code" loading="lazy"
                      class="w-32 h-32 rounded-lg bg-white p-1.5 border border-slate-200 shadow-sm" />
                    <div class="font-bold text-sm text-slate-900 mt-2.5">${esc(soc.name)}</div>
                    <div class="font-mono-tech text-[11px] text-slate-500">${esc(soc.handle)}</div>
                  </a>
                `).join("")}
              </div>
            </div>
          </div>

          <!-- Single Unified Consultation & Sponsorship Form -->
          <form id="sponsor-inquiry-form" class="lg:col-span-6 tech-card p-6 sm:p-7 space-y-4">
            <div>
              <h3 class="text-xl font-extrabold text-slate-900">企業合作、CSR 諮詢與贊助留言</h3>
              <p class="text-xs text-slate-500 mt-1">可預約 15 分鐘線上說明會或索取企劃書，送出後自動帶入寄至 <code>${esc(contact.email)}</code></p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">企業 / 單位名稱</label>
                <input name="orgName" required placeholder="請輸入公司、基金會或個人名稱" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">聯絡人姓名與職稱</label>
                <input name="contactPerson" placeholder="例：王小明（ESG / 公關窗口）" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">電子信箱</label>
              <input name="senderEmail" type="email" required placeholder="name@company.com" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">合作或贊助項目</label>
              <select id="inquiry-topic-select" name="topic" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <optgroup label="企業 CSR / ESG 永續專案共創">
                  <option value="方案 A｜聯合主辦 STEM 營隊">方案 A｜聯合主辦 STEM 營隊</option>
                  <option value="方案 B｜企業志工共創日">方案 B｜企業志工共創日</option>
                  <option value="方案 C｜人才中心設備與長期贊助">方案 C｜人才中心設備與長期贊助</option>
                </optgroup>
                <optgroup label="2027 賽季經費與設備贊助">
                  <option value="2027 十萬以上｜冠名與主視覺夥伴 (NT$ 100,000+)">2027 十萬以上｜冠名與主視覺夥伴 (NT$ 100,000+)</option>
                  <option value="2027 五萬～十萬｜機身曝光與技術夥伴 (NT$ 50,000 – 100,000)">2027 五萬～十萬｜機身曝光與技術夥伴 (NT$ 50,000 – 100,000)</option>
                  <option value="2027 一萬～五萬｜夢想支持夥伴 (NT$ 10,000 – 50,000)">2027 一萬～五萬｜夢想支持夥伴 (NT$ 10,000 – 50,000)</option>
                </optgroup>
                <option value="預約 15 分鐘線上說明會 / 其他客製合作">預約 15 分鐘線上說明會 / 其他客製合作</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">需求說明或預期達成之 KPI</label>
              <textarea name="message" rows="4" required placeholder="請簡述合作構想、贊助項目、志工人數或方便聯繫時段..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>
            <div class="flex flex-col sm:flex-row gap-2.5">
              <button type="submit" class="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-md transition">
                <i class="fa-solid fa-paper-plane mr-1.5"></i>開啟郵件送出諮詢
              </button>
              <button type="button" id="copy-inquiry-btn" class="px-4 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition shrink-0">
                <i class="fa-regular fa-copy mr-1.5"></i>複製訊息（網頁信箱適用）
              </button>
            </div>
            <div id="inquiry-feedback" class="hidden text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2"></div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 頁面 6：加入我們 (Join Us — 支援招募開放／非招募期防 404 開關)
  // =========================================================================
  function renderJoin() {
    const j = DATA.join;
    const contact = DATA.site.contact;
    const ig = DATA.site.socials.find((s) => s.id === "instagram");
    const igUrl = ig?.url || "#";
    const isOpen = Boolean(j.isRecruitingOpen && contact.joinFormUrl);
    const deptHints = j.deptFitHints || {};

    return `
      <section class="page-banner-photo text-white py-16 lg:py-20">
        ${renderBannerBackdrop("join")}
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="max-w-3xl space-y-4">
            <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur border border-emerald-400/45 text-emerald-200 text-xs sm:text-sm font-semibold">
              <i class="fa-solid fa-bullhorn"></i>
              <span>${esc(j.statusBadge)}</span>
            </span>
            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight drop-shadow">${esc(j.headline)}</h1>
            <p class="text-slate-200 text-base sm:text-lg leading-relaxed">${esc(j.intro)}</p>
            ${isOpen ? `
              <div class="pt-3">
                <a href="${esc(contact.joinFormUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base shadow-xl transition">
                  <i class="fa-solid fa-rocket"></i>
                  <span>立即填寫新生報名表單</span>
                  <i class="fa-solid fa-arrow-up-right-from-square text-xs"></i>
                </a>
              </div>
            ` : `
              <div class="pt-2 space-y-3">
                <p class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
                  <i class="fa-regular fa-clock"></i>
                  <span>${esc(j.closedNoticeTitle || "目前為非招募期，預計每年 8 月開放新生報名")}</span>
                </p>
                <div class="flex flex-wrap gap-3">
                  <a href="${esc(igUrl)}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition">
                    <i class="fa-brands fa-instagram"></i>
                    <span>追蹤官方 IG 鎖定 8 月招生通知</span>
                  </a>
                  <a href="mailto:${esc(contact.email)}?subject=${encodeURIComponent("[新生加入詢問] 安康高中 FRC 7632")}"
                    class="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-black/55 hover:bg-black/75 border border-white/30 backdrop-blur text-white font-bold text-sm transition">
                    <i class="fa-regular fa-envelope text-amber-300"></i>
                    <span>來信詢問加入事宜</span>
                  </a>
                </div>
              </div>
            `}
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <!-- 0. 雙賽制培育進階路徑（FTC -> FRC -> 科技人才中心） -->
        ${j.pathway && j.pathway.length ? `
          <div>
            <div class="mb-8">
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">GROWTH PATHWAY · FTC → FRC → TALENT CENTER</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">完整的三階段隊員進階培育階梯</h2>
              <p class="text-slate-600 text-sm mt-1">零基礎新生也能循序漸進，從 FTC 實戰起步，一路邁向 FRC 世界舞台與科技人才中心講師</p>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              ${j.pathway.map((st, idx) => `
                <div class="tech-card p-6 space-y-3 ${idx === 1 ? "ring-2 ring-amber-400" : ""}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono-tech text-xs font-bold text-blue-700">${esc(st.stage)}</span>
                    <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">${esc(st.badge)}</span>
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900">${esc(st.title)}</h3>
                  <p class="text-sm text-slate-600 leading-relaxed">${esc(st.desc)}</p>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <!-- 1. 招募時程 -->
        <div>
          <div class="mb-8">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">RECRUITMENT TIMELINE</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">年度招募與培訓時程</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            ${j.timeline.map((step, i) => `
              <div class="tech-card p-6 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="font-mono-tech text-xs font-bold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">${esc(step.period)}</span>
                  <span class="font-mono-tech text-2xl font-extrabold text-slate-200">0${i + 1}</span>
                </div>
                <h3 class="text-lg font-bold text-slate-900">${esc(step.title)}</h3>
                <p class="text-sm text-slate-600 leading-relaxed">${esc(step.desc)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 2. 一分鐘找到適合你的組別（四大組別興趣對照＋實戰技能） -->
        <div>
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">FIND YOUR SUBTEAM</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">一分鐘找到適合你的組別與實戰技能</h2>
            </div>
            <a href="#about" class="text-xs sm:text-sm font-bold text-blue-700 hover:underline shrink-0">
              前往「關於我們」看各組深度介紹 →
            </a>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            ${DATA.about.departments.map((dept) => `
              <div class="tech-card p-6 space-y-3.5">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <i class="fa-solid ${esc(dept.icon)}"></i>
                  </div>
                  <div>
                    <h3 class="font-bold text-lg text-slate-900">${esc(dept.name)}</h3>
                    <p class="font-mono-tech text-xs text-slate-500">${esc(dept.nameEn)}</p>
                  </div>
                </div>
                ${deptHints[dept.id] ? `
                  <p class="text-xs sm:text-sm text-amber-900 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3.5 py-2.5 leading-relaxed">
                    <i class="fa-solid fa-sparkles text-amber-500 mr-1.5"></i>${esc(deptHints[dept.id])}
                  </p>
                ` : ""}
                <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  ${dept.skills.map((sk) => `
                    <li class="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                      <i class="fa-solid fa-check text-emerald-600 text-xs shrink-0"></i>
                      <span>${esc(sk)}</span>
                    </li>
                  `).join("")}
                </ul>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 3. 新生與家長 FAQ -->
        <div class="max-w-4xl mx-auto">
          <div class="text-center mb-8">
            <p class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">FAQ</p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">新生與家長常見問題</h2>
          </div>
          <div class="space-y-3">
            ${j.faqs.map((item, idx) => `
              <div class="faq-item tech-card overflow-hidden">
                <details ${idx === 0 ? "open" : ""}>
                  <summary class="flex items-center justify-between gap-4 p-5 font-bold text-slate-900 hover:bg-slate-50 transition">
                    <span>${esc(item.q)}</span>
                    <i class="fa-solid fa-chevron-down faq-chevron text-slate-400 transition-transform duration-200 shrink-0"></i>
                  </summary>
                  <div class="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">${esc(item.a)}</div>
                </details>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- 4. 畢業校友 & 業界工程師（Mentor）招募 -->
        ${j.mentorCallout ? `
          <div class="tech-card p-6 sm:p-8 border-l-4 border-l-amber-400 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-2 max-w-3xl">
              <span class="font-mono-tech text-xs font-bold tracking-widest uppercase text-blue-600">${esc(j.mentorCallout.badge)}</span>
              <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900">${esc(j.mentorCallout.title)}</h3>
              <p class="text-sm text-slate-600 leading-relaxed">${esc(j.mentorCallout.desc)}</p>
            </div>
            <div class="flex flex-wrap gap-2.5 shrink-0">
              <a href="mailto:${esc(contact.email)}?subject=${encodeURIComponent("[校友／業師 Mentor 報名] FRC Team 7632")}"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition">
                <i class="fa-solid fa-chalkboard-user"></i>
                <span>聯絡擔任技術業師</span>
              </a>
              <a href="#csr"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition">
                <span>企業志工共創方案 →</span>
              </a>
            </div>
          </div>
        ` : ""}

        <!-- 5. 頁尾整合行動區（IG QR Code + 一鍵複製信箱，避免重複 Banner 黑框） -->
        <div class="championship-cta-banner rounded-2xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div class="space-y-3 text-center md:text-left">
            <span class="font-mono-tech text-xs font-bold tracking-widest uppercase text-amber-300">${isOpen ? "APPLICATIONS OPEN" : "STAY CONNECTED · 鎖定招生通知"}</span>
            <h3 class="text-xl sm:text-2xl font-extrabold">${isOpen ? "準備好加入安康高中 FRC Team 7632 了嗎？" : esc(j.closedNoticeTitle)}</h3>
            <p class="text-sm text-slate-300 max-w-2xl leading-relaxed">${esc(j.closedNoticeDesc)}</p>
            <div class="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
              ${isOpen ? `
                <a href="${esc(contact.joinFormUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition">
                  <i class="fa-solid fa-rocket"></i><span>立即填寫新生報名表單</span>
                </a>
              ` : `
                <a href="${esc(igUrl)}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition">
                  <i class="fa-brands fa-instagram"></i><span>追蹤 @frc_team_7632</span>
                </a>
              `}
              <button type="button" id="copy-join-email-btn"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition">
                <i class="fa-regular fa-copy text-amber-300"></i>
                <span>複製官方信箱（${esc(contact.email)}）</span>
              </button>
            </div>
          </div>
          ${ig?.qrUrl ? `
            <a href="${esc(ig.url)}" target="_blank" rel="noopener noreferrer"
              class="shrink-0 rounded-2xl bg-white/10 border border-white/20 p-3.5 flex flex-col items-center text-center hover:border-amber-400 transition">
              <img src="${esc(ig.qrUrl)}" alt="Instagram QR Code" loading="lazy"
                class="w-28 h-28 rounded-xl bg-white p-1.5 shadow" />
              <span class="font-mono-tech text-[11px] text-amber-300 font-bold mt-2">掃描追蹤官方 IG</span>
            </a>
          ` : ""}
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 路由器、輪播控制與互動事件繫結
  // =========================================================================
  function parseRoute() {
    const raw = (window.location.hash || "#home").replace(/^#\/?/, "").trim();
    if (!raw || raw === "home") return { page: "home" };
    if (raw === "about") return { page: "about" };
    if (raw === "seasons" || raw === "competitions") return { page: "seasons" };
    if (raw.startsWith("season/")) return { page: "season", year: raw.split("/")[1] };
    if (raw === "outreach" || raw === "events" || raw === "maker-journey") return { page: "outreach" };
    if (raw === "csr" || raw === "esg") return { page: "sponsors", partnerMode: "csr" };
    if (raw === "sponsors-2027" || raw === "fundraising") return { page: "sponsors", partnerMode: "sponsorship" };
    if (raw === "sponsors" || raw === "crowdfunding" || raw === "contact") return { page: "sponsors" };
    if (raw === "join") return { page: "join" };
    return { page: "home" };
  }

  function updateNavHighlight(activePage) {
    const navKey = activePage === "season" ? "seasons" : activePage;
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-nav") === navKey);
    });
  }

  function updateLangLabels() {
    const label = currentLang === "zh" ? "EN" : "繁中";
    document.getElementById("lang-toggle-desktop").textContent = label;
    document.getElementById("lang-toggle-mobile").textContent = label;
    document.querySelectorAll("[data-i18n-zh]").forEach((el) => {
      el.textContent = currentLang === "en" ? el.getAttribute("data-i18n-en") : el.getAttribute("data-i18n-zh");
    });
  }

  function updateHeroSlideUI() {
    const slides = DATA.site.heroSlides || [];
    if (!slides.length) return;
    const idx = ((heroSlideIdx % slides.length) + slides.length) % slides.length;
    heroSlideIdx = idx;
    const sl = slides[idx];
    const imgEl = document.getElementById("hero-slide-img");
    const badgeEl = document.getElementById("hero-slide-badge");
    const capEl = document.getElementById("hero-slide-caption");
    if (!imgEl) return;

    imgEl.src = sl.src;
    imgEl.alt = sl.alt;
    imgEl.style.objectPosition = sl.pos || "center 30%";
    badgeEl.textContent = sl.badge;
    capEl.textContent = t(sl.captionZh, sl.captionEn);
    document.querySelectorAll("[data-slide-dot]").forEach((dot) => {
      const active = Number(dot.getAttribute("data-slide-dot")) === idx;
      dot.className = `h-1.5 rounded-full transition-all ${active ? "w-6 bg-amber-400" : "w-2 bg-slate-500 hover:bg-slate-300"}`;
    });
    const counter = document.querySelector("#hero-dots")?.nextElementSibling;
    if (counter) counter.textContent = `${idx + 1} / ${slides.length}`;
  }

  // 智慧偵測贊助商 Logo 是否為「透明底＋白色／淺色字體（反白版）」，若是則自動移除白底墊直接浮現於黑金卡片上
  function detectLightInkLogo(imgEl) {
    try {
      if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
      const w = 64;
      const h = Math.max(16, Math.round((imgEl.naturalHeight / imgEl.naturalWidth) * w));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(imgEl, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      const totalPixels = w * h;
      let transparentCount = 0;
      let opaqueCount = 0;
      let whiteInkCount = 0;
      let lumSum = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 32) {
          transparentCount++;
          continue;
        }
        opaqueCount++;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        lumSum += lum;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        if (lum > 208 && sat < 0.26) whiteInkCount++;
      }

      // 必須具備透明底（避免誤判白底 JPG），且不透明區域偏淺或白字佔比 > 28%
      const transparentRatio = transparentCount / totalPixels;
      if (opaqueCount === 0 || transparentRatio < 0.12) {
        imgEl.classList.remove("sponsor-logo-light-ink");
        return;
      }
      const avgLum = lumSum / opaqueCount;
      const whiteInkRatio = whiteInkCount / opaqueCount;
      if (avgLum > 180 || whiteInkRatio > 0.28) {
        imgEl.classList.add("sponsor-logo-light-ink");
      } else {
        imgEl.classList.remove("sponsor-logo-light-ink");
      }
    } catch (_) {
      // Cross-origin fallback: keep default pill
    }
  }

  function applySmartSponsorLogoContrast() {
    document.querySelectorAll(".sponsor-tile img").forEach((imgEl) => {
      if (imgEl.complete && imgEl.naturalWidth > 0) {
        detectLightInkLogo(imgEl);
      } else {
        imgEl.addEventListener("load", () => detectLightInkLogo(imgEl), { once: true });
      }
    });
  }

  function bindDynamicEvents(page) {
    clearHeroTimer();
    applySmartSponsorLogoContrast();

    if (page === "home") {
      const prev = document.getElementById("hero-prev");
      const next = document.getElementById("hero-next");
      if (prev) prev.addEventListener("click", () => { heroSlideIdx--; updateHeroSlideUI(); });
      if (next) next.addEventListener("click", () => { heroSlideIdx++; updateHeroSlideUI(); });
      document.querySelectorAll("[data-slide-dot]").forEach((dot) => {
        dot.addEventListener("click", () => {
          heroSlideIdx = Number(dot.getAttribute("data-slide-dot"));
          updateHeroSlideUI();
        });
      });
      heroTimer = setInterval(() => {
        heroSlideIdx++;
        updateHeroSlideUI();
      }, 5500);
    }

    document.querySelectorAll("[data-dept-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDeptId = btn.getAttribute("data-dept-tab");
        renderRoute(false);
      });
    });

    document.querySelectorAll("[data-comp-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCompFilter = btn.getAttribute("data-comp-filter") || "ALL";
        renderRoute(false);
      });
    });

    document.querySelectorAll("[data-event-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeEventYear = btn.getAttribute("data-event-year") || "全部";
        renderRoute(false);
      });
    });

    document.querySelectorAll("[data-event-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeEventCat = btn.getAttribute("data-event-cat") || "全部";
        renderRoute(false);
      });
    });

    document.querySelectorAll("[data-sponsor-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSponsorYear = btn.getAttribute("data-sponsor-year") || "2027";
        renderRoute(false);
      });
    });

    document.querySelectorAll("[data-partner-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePartnerMode = btn.getAttribute("data-partner-mode") || "csr";
        if (["#csr", "#esg", "#sponsors-2027", "#fundraising"].includes(window.location.hash)) {
          history.replaceState(null, "", "#sponsors");
        }
        renderRoute(false, false);
      });
    });

    const copyAcctBtn = document.getElementById("copy-bank-acct-btn");
    if (copyAcctBtn && DATA.sponsors.bankAccount) {
      copyAcctBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(DATA.sponsors.bankAccount.accountNumber);
        copyAcctBtn.innerHTML = '<i class="fa-solid fa-check"></i><span>已複製帳號</span>';
        setTimeout(() => { copyAcctBtn.innerHTML = '<i class="fa-regular fa-copy"></i><span>複製帳號</span>'; }, 1800);
      });
    }

    const copyAllBankBtn = document.getElementById("copy-bank-all-btn");
    if (copyAllBankBtn && DATA.sponsors.bankAccount) {
      copyAllBankBtn.addEventListener("click", () => {
        const b = DATA.sponsors.bankAccount;
        const fullText = `戶名：${b.accountName}\n銀行：${b.bankName}（銀行代號 ${b.bankCode}／分行代號 ${b.branchCode}／學校代號 ${b.schoolCode}）\n帳號：${b.accountNumber}\n匯款備註：${b.memo}\n聯繫信箱：${DATA.site.contact.email}`;
        navigator.clipboard.writeText(fullText);
        copyAllBankBtn.innerHTML = '<i class="fa-solid fa-check"></i><span>已複製</span>';
        setTimeout(() => { copyAllBankBtn.innerHTML = '<i class="fa-regular fa-clipboard"></i><span>複製完整資訊</span>'; }, 1800);
      });
    }

    document.querySelectorAll("[data-scroll-contact]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("sponsor-contact-box")?.scrollIntoView({ behavior: "smooth" });
      });
    });

    document.querySelectorAll("[data-select-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const topicVal = btn.getAttribute("data-select-topic");
        const sel = document.getElementById("inquiry-topic-select");
        if (sel) {
          Array.from(sel.options).forEach((o) => {
            if (o.value === topicVal || o.value.includes(topicVal)) sel.value = o.value;
          });
        }
        document.getElementById("sponsor-contact-box")?.scrollIntoView({ behavior: "smooth" });
      });
    });

    const copyJoinEmailBtn = document.getElementById("copy-join-email-btn");
    if (copyJoinEmailBtn) {
      copyJoinEmailBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(DATA.site.contact.email);
        copyJoinEmailBtn.innerHTML = '<i class="fa-solid fa-check text-amber-300"></i><span>已複製信箱！</span>';
        setTimeout(() => {
          copyJoinEmailBtn.innerHTML = `<i class="fa-regular fa-copy text-amber-300"></i><span>複製官方信箱（${esc(DATA.site.contact.email)}）</span>`;
        }, 2000);
      });
    }

    const inquiryForm = document.getElementById("sponsor-inquiry-form");
    if (inquiryForm) {
      const buildInquiryPayload = () => {
        const fd = new FormData(inquiryForm);
        const org = (fd.get("orgName") || "").toString().trim();
        const person = (fd.get("contactPerson") || "").toString().trim();
        const email = (fd.get("senderEmail") || "").toString().trim();
        const topic = (fd.get("topic") || "企業合作洽詢").toString().trim();
        const msg = (fd.get("message") || "").toString().trim();
        const subjectText = `[FRC 7632 企業合作洽詢] ${topic}${org ? " - " + org : ""}`;
        const bodyText = `收件信箱：${DATA.site.contact.email}\n信件主旨：${subjectText}\n\n企業／單位：${org || "（未填）"}\n聯絡人：${person || "（未填）"}\n回覆信箱：${email || "（未填）"}\n合作項目：${topic}\n\n需求說明：\n${msg || "（未填）"}`;
        const mailto = `mailto:${DATA.site.contact.email}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(`企業／單位：${org}\n聯絡人：${person}\n回覆信箱：${email}\n合作項目：${topic}\n\n需求說明：\n${msg}`)}`;
        return { bodyText, mailto };
      };

      const copyInquiryBtn = document.getElementById("copy-inquiry-btn");
      if (copyInquiryBtn) {
        copyInquiryBtn.addEventListener("click", () => {
          const { bodyText } = buildInquiryPayload();
          navigator.clipboard.writeText(bodyText);
          const fbEl = document.getElementById("inquiry-feedback");
          if (fbEl) {
            fbEl.classList.remove("hidden");
            fbEl.innerHTML = `<i class="fa-solid fa-check-circle mr-1.5"></i>已複製完整詢問內容（含收件信箱 <strong>${esc(DATA.site.contact.email)}</strong> 與主旨），可直接貼到 Gmail、Outlook 網頁版或 LINE 傳送給我們！`;
          }
          copyInquiryBtn.innerHTML = '<i class="fa-solid fa-check mr-1.5"></i>已複製訊息';
          setTimeout(() => { copyInquiryBtn.innerHTML = '<i class="fa-regular fa-copy mr-1.5"></i>複製訊息（網頁信箱適用）'; }, 2200);
        });
      }

      inquiryForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const { bodyText, mailto } = buildInquiryPayload();
        const fbEl = document.getElementById("inquiry-feedback");
        fbEl.classList.remove("hidden");
        fbEl.innerHTML = `
          <div><i class="fa-solid fa-circle-check mr-1.5"></i>已為您開啟郵件草稿寄往 <strong>${esc(DATA.site.contact.email)}</strong>；若使用網頁版信箱未自動開啟，請點右側「複製訊息」或 <a href="${mailto}" class="underline">再試一次開啟郵件</a>。</div>
          <button type="button" id="feedback-copy-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] transition">
            <i class="fa-regular fa-copy"></i><span>一鍵複製完整詢問內容</span>
          </button>
        `;
        document.getElementById("feedback-copy-btn")?.addEventListener("click", (ev) => {
          navigator.clipboard.writeText(bodyText);
          ev.currentTarget.innerHTML = '<i class="fa-solid fa-check"></i><span>已複製！可直接貼至 Gmail / Outlook 寄出</span>';
        });
        window.location.href = mailto;
      });
    }
  }

  function closeMobileMenu() {
    mobileMenu.classList.add("hidden");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    mobileMenuIcon.className = "fa-solid fa-bars text-xl";
  }

  function renderRoute(scrollToTop = true, applyRouteDefaults = scrollToTop) {
    const route = parseRoute();
    if (applyRouteDefaults && route.partnerMode) {
      activePartnerMode = route.partnerMode;
    }
    updateNavHighlight(route.page);

    let html = "";
    switch (route.page) {
      case "about":
        html = renderAbout();
        document.title = "關於我們｜FRC Team 7632 TAIWAN";
        break;
      case "seasons":
        html = renderSeasonsIndex();
        document.title = "賽季與戰績｜FRC Team 7632 TAIWAN";
        break;
      case "season":
        html = renderSeasonDetail(route.year);
        document.title = `${route.year} 賽季｜FRC Team 7632 TAIWAN`;
        break;
      case "outreach":
        html = renderOutreach();
        document.title = "領航與推廣｜FRC Team 7632 TAIWAN";
        break;
      case "sponsors":
        html = renderSponsors();
        document.title = "企業合作與贊助｜FRC Team 7632 TAIWAN";
        break;
      case "join":
        html = renderJoin();
        document.title = "加入我們｜FRC Team 7632 TAIWAN";
        break;
      default:
        html = renderHome();
        document.title = "新北市立安康高中 FRC 7632｜An Kang Robotics Maker";
        break;
    }

    appRoot.innerHTML = `<div class="view-enter">${html}</div>`;
    bindDynamicEvents(route.page);
    closeMobileMenu();
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function hydrateFooter() {
    document.getElementById("footer-year").textContent = new Date().getFullYear();
    document.getElementById("footer-address").innerHTML =
      `<i class="fa-solid fa-location-dot mr-2 text-sky-400"></i>${esc(DATA.site.contact.addressZh)}`;
    const emailEl = document.getElementById("footer-email");
    emailEl.href = `mailto:${DATA.site.contact.email}`;
    emailEl.textContent = DATA.site.contact.email;

    const socialsEl = document.getElementById("footer-socials");
    socialsEl.innerHTML = DATA.site.socials.map((soc) => `
      <a href="${esc(soc.url)}" target="_blank" rel="noopener noreferrer" title="${esc(soc.name)} (${esc(soc.handle)})"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-blue-600 text-slate-200 hover:text-white text-xs font-medium border border-slate-700 transition">
        <i class="${socialIcon(soc.id)}"></i>
        <span>${esc(soc.name)}</span>
      </a>
    `).join("");
  }

  function toggleLang() {
    currentLang = currentLang === "zh" ? "en" : "zh";
    updateLangLabels();
    renderRoute(false);
  }

  const langDesktopBtn = document.getElementById("lang-toggle-desktop");
  const langMobileBtn = document.getElementById("lang-toggle-mobile");
  if (DATA.site.enableLangToggle) {
    langDesktopBtn?.classList.remove("hidden");
    langMobileBtn?.classList.remove("hidden");
    langDesktopBtn?.addEventListener("click", toggleLang);
    langMobileBtn?.addEventListener("click", toggleLang);
  }

  mobileMenuBtn.addEventListener("click", () => {
    const isHidden = mobileMenu.classList.contains("hidden");
    mobileMenu.classList.toggle("hidden", !isHidden);
    mobileMenuBtn.setAttribute("aria-expanded", String(isHidden));
    mobileMenuIcon.className = isHidden ? "fa-solid fa-xmark text-xl" : "fa-solid fa-bars text-xl";
  });

  // 依 data/site-data.js 的 defaultTheme 固定套用正式風格模板
  const OFFICIAL_THEME = DATA.site.defaultTheme || "championship-gold";
  document.documentElement.setAttribute("data-theme", OFFICIAL_THEME);

  hydrateFooter();
  updateLangLabels();
  window.addEventListener("hashchange", () => renderRoute(true, true));
  renderRoute(false, true);
  syncExternalSheets();
})();
