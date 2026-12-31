/**
 * FRC Team 7632 幹部線上維護工作室引擎 (Online GitHub Direct Publisher + Localhost Compatible)
 * - 零後端、零金鑰硬編碼：金鑰僅暫存於操作者瀏覽器，由 GitHub API 伺服器端驗證寫入權限
 * - 每次發布皆先從 GitHub 取得最新 data/site-data.js → 精準區塊替換 → 瀏覽器端語法與結構預檢 → 單一原子化 Commit 推送
 */
(function () {
  "use strict";

  const GH_OWNER = "FRC-team7632";
  const GH_REPO = "FRC-team7632.github.io";
  const GH_BRANCH = "main";
  const LIVE_URL = "https://frc-team7632.github.io/";
  const TOKEN_SESSION_KEY = "frc7632_studio_gh_token_sess";
  const TOKEN_LOCAL_KEY = "frc7632_studio_gh_token_loc";

  let SITE_DATA = window.TEAM7632_DATA ? JSON.parse(JSON.stringify(window.TEAM7632_DATA)) : null;
  let localApiReady = false;
  let ghToken = "";
  let ghConnected = false;

  // Pending binary uploads keyed by repo-relative path (e.g. "assets/images/sponsors/2027-tsmc.png")
  const pendingBinaryUploads = new Map();

  // =========================================================================
  // 基礎工具：跳脫、編碼、YouTube 解析、圖片壓縮
  // =========================================================================
  function escAttr(v) {
    return String(v || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function escapeJsString(str) {
    return String(str || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }

  function dataUrlToBase64(dataUrl) {
    const idx = String(dataUrl || "").indexOf(",");
    return idx === -1 ? "" : dataUrl.slice(idx + 1);
  }

  function slugify(str) {
    const ascii = String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32);
    return ascii || ("item-" + Date.now().toString(36));
  }

  function parseYoutubeUrls(inputUrl) {
    const raw = String(inputUrl || "").trim();
    if (!raw) return { embedUrl: "", watchUrl: "" };
    const m = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,15})/);
    if (!m) return { embedUrl: raw, watchUrl: raw };
    const id = m[1];
    return {
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0`,
      watchUrl: `https://youtu.be/${id}`
    };
  }

  function compressPhotoToJpeg(file, maxW = 1400, maxKB = 260) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("讀取圖片失敗"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("不支援的圖片格式"));
        img.onload = () => {
          let w = img.naturalWidth;
          let h = img.naturalHeight;
          if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW; }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);

          let quality = 0.84;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (Math.round((dataUrl.length * 3) / 4 / 1024) > maxKB && quality > 0.45) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          const sizeKB = Math.round(((dataUrl.length * 3) / 4 / 1024) * 10) / 10;
          resolve({ dataUrl, sizeKB, width: w, height: h });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // 動態載入 PDF.js（僅在處理 .ai / .pdf 向量 Logo 時載入，不拖慢平常開啟速度）
  let pdfJsPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.onload = () => {
        if (!window.pdfjsLib) { reject(new Error("PDF 引擎載入失敗")); return; }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      s.onerror = () => reject(new Error("無法載入向量轉檔元件（請檢查網路連線）"));
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  // 自動裁切透明邊緣或滿版純白畫布邊緣（解決 .ai / .pdf 把小 Logo 放在大 A4 畫布中央的問題）
  function trimAndScaleLogoCanvas(srcCanvas, preferJpeg = false) {
    const sw = srcCanvas.width;
    const sh = srcCanvas.height;
    const sctx = srcCanvas.getContext("2d", { willReadFrequently: true });
    const imgData = sctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;

    // 偵測四角是否為不透明純白底（若是則連同純白外框一併裁切；若為透明底則只裁透明區）
    const cornerPts = [[0, 0], [sw - 1, 0], [0, sh - 1], [sw - 1, sh - 1]];
    const hasWhiteBg = cornerPts.every(([cx, cy]) => {
      const idx = (cy * sw + cx) * 4;
      return data[idx + 3] > 240 && data[idx] > 246 && data[idx + 1] > 246 && data[idx + 2] > 246;
    });

    let minX = sw, minY = sh, maxX = -1, maxY = -1;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = (y * sw + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
        const isEmpty = a < 14 || (hasWhiteBg && r > 248 && g > 248 && b > 248);
        if (!isEmpty) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    let cropX = 0, cropY = 0, cropW = sw, cropH = sh;
    if (maxX >= minX && maxY >= minY) {
      const pad = 8;
      cropX = Math.max(0, minX - pad);
      cropY = Math.max(0, minY - pad);
      cropW = Math.min(sw - cropX, (maxX - minX + 1) + pad * 2);
      cropH = Math.min(sh - cropY, (maxY - minY + 1) + pad * 2);
    }

    const maxW = 600;
    const maxH = 300;
    let outW = cropW;
    let outH = cropH;
    if (outW > maxW) { outH = Math.round((outH * maxW) / outW); outW = maxW; }
    if (outH > maxH) { outW = Math.round((outW * maxH) / outH); outH = maxH; }
    outW = Math.max(1, outW);
    outH = Math.max(1, outH);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const octx = outCanvas.getContext("2d");
    octx.clearRect(0, 0, outW, outH);
    octx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

    const dataUrl = preferJpeg ? outCanvas.toDataURL("image/jpeg", 0.88) : outCanvas.toDataURL("image/png");
    const sizeKB = Math.round(((dataUrl.length * 3) / 4 / 1024) * 10) / 10;
    const ext = preferJpeg ? "jpg" : "png";
    return { dataUrl, sizeKB, width: outW, height: outH, ext };
  }

  async function renderAiOrPdfLogoToPng(file) {
    const pdfjsLib = await loadPdfJs();
    const arrayBuf = await file.arrayBuffer();
    let pdf;
    try {
      pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
    } catch (_) {
      throw new Error("此 .ai 檔案儲存時未勾選「建立 PDF 相容檔案」，無法於瀏覽器直接解析。請在 Illustrator 另存為 PNG / SVG（或重新存 .ai 並勾選 PDF 相容）後再上傳！");
    }
    const page = await pdf.getPage(1);
    const baseVp = page.getViewport({ scale: 1 });
    const maxBase = Math.max(baseVp.width, baseVp.height) || 600;
    const scale = Math.min(4, Math.max(1.5, 1600 / maxBase));
    const vp = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport: vp,
      background: "rgba(0,0,0,0)"
    }).promise;

    return trimAndScaleLogoCanvas(canvas, false);
  }

  function resizeLogoPreserveTransparency(file) {
    const fileName = String(file?.name || "").toLowerCase();
    const isAiOrPdf = fileName.endsWith(".ai") || fileName.endsWith(".pdf") || file.type === "application/pdf" || file.type === "application/postscript";
    if (isAiOrPdf) {
      return renderAiOrPdfLogoToPng(file);
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("讀取 Logo 失敗"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("不支援的圖片格式（支援 AI / PDF / SVG / PNG / JPG / WebP）"));
        img.onload = () => {
          const isSvg = fileName.endsWith(".svg") || file.type === "image/svg+xml";
          const rawW = img.naturalWidth || 600;
          const rawH = img.naturalHeight || 300;
          const renderScale = isSvg ? Math.max(1, 1000 / Math.max(rawW, rawH)) : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(rawW * renderScale);
          canvas.height = Math.round(rawH * renderScale);
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const isJpeg = file.type === "image/jpeg";
          resolve(trimAndScaleLogoCanvas(canvas, isJpeg));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // 精準 JS 區塊定位與語法預檢引擎（與本機 dev-server.js 同規格）
  // =========================================================================
  function findBalancedSpan(content, keyPattern, openCh, closeCh) {
    const match = content.match(keyPattern);
    if (!match || match.index === undefined) return null;
    const openIdx = content.indexOf(openCh, match.index);
    if (openIdx === -1) return null;

    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    let inTemplate = false;
    let inLineComment = false;
    let inBlockComment = false;

    for (let i = openIdx; i < content.length; i++) {
      const ch = content[i];
      const next = content[i + 1];
      if (inLineComment) { if (ch === "\n") inLineComment = false; continue; }
      if (inBlockComment) { if (ch === "*" && next === "/") { inBlockComment = false; i++; } continue; }
      if (inSingle) { if (ch === "\\") { i++; continue; } if (ch === "'") inSingle = false; continue; }
      if (inDouble) { if (ch === "\\") { i++; continue; } if (ch === '"') inDouble = false; continue; }
      if (inTemplate) { if (ch === "\\") { i++; continue; } if (ch === "`") inTemplate = false; continue; }

      if (ch === "/" && next === "/") { inLineComment = true; i++; continue; }
      if (ch === "/" && next === "*") { inBlockComment = true; i++; continue; }
      if (ch === "'") { inSingle = true; continue; }
      if (ch === '"') { inDouble = true; continue; }
      if (ch === "`") { inTemplate = true; continue; }

      if (ch === openCh) depth++;
      else if (ch === closeCh) {
        depth--;
        if (depth === 0) return { start: openIdx, end: i + 1 };
      }
    }
    return null;
  }

  function replaceBlock(content, keyPattern, openCh, closeCh, valueObj, indentPrefix) {
    const span = findBalancedSpan(content, keyPattern, openCh, closeCh);
    if (!span) throw new Error(`找不到目標區塊：${keyPattern}`);
    const formatted = JSON.stringify(valueObj, null, 2)
      .split("\n")
      .map((line, i) => (i === 0 ? line : indentPrefix + line))
      .join("\n");
    return content.slice(0, span.start) + formatted + content.slice(span.end);
  }

  function validateSiteDataCode(code) {
    const sandboxWin = {};
    try {
      const fn = new Function("window", code + "\n;return window.TEAM7632_DATA;");
      const parsed = fn(sandboxWin);
      if (!parsed || !parsed.site || !parsed.about || !parsed.seasons || !parsed.events || !parsed.sponsors || !parsed.join) {
        throw new Error("資料核心結構不完整");
      }
      return parsed;
    } catch (err) {
      throw new Error("語法預檢未通過，已中止寫入以保護官網：" + err.message);
    }
  }

  function applyBannerPatchToCode(code, targetKey, opts) {
    const curData = validateSiteDataCode(code);
    const posValue = `center ${Math.max(0, Math.min(100, Number(opts.posPercent) || 35))}%`;

    if (targetKey.startsWith("home-slide-")) {
      const idx = Number(targetKey.replace("home-slide-", ""));
      const nextSlides = JSON.parse(JSON.stringify(curData.site.heroSlides || []));
      if (!nextSlides[idx]) throw new Error("指定的首頁輪播索引超出範圍");
      if (opts.newRelPath) nextSlides[idx].src = opts.newRelPath;
      nextSlides[idx].pos = posValue;
      if (typeof opts.altText === "string" && opts.altText.trim()) nextSlides[idx].alt = opts.altText.trim();
      if (typeof opts.badge === "string") nextSlides[idx].badge = opts.badge.trim();
      if (typeof opts.captionZh === "string") nextSlides[idx].captionZh = opts.captionZh.trim();
      return replaceBlock(code, /\r?\n    heroSlides:\s*\[/, "[", "]", nextSlides, "    ");
    }

    const nextBanners = JSON.parse(JSON.stringify(curData.site.pageBanners || {}));
    const prev = nextBanners[targetKey] || { src: "./assets/images/hero-team-1.jpg", alt: "FRC 7632", pos: "center 35%" };
    nextBanners[targetKey] = {
      src: opts.newRelPath || prev.src,
      alt: (opts.altText && opts.altText.trim()) ? opts.altText.trim() : prev.alt,
      pos: posValue
    };
    return replaceBlock(code, /\r?\n    pageBanners:\s*\{/, "{", "}", nextBanners, "    ");
  }

  // =========================================================================
  // GitHub REST API 客戶端（單一原子化 Commit 推送）
  // =========================================================================
  async function ghRequest(endpoint, method = "GET", body = null) {
    if (!ghToken) throw new Error("請先在頁面上方輸入幹部授權金鑰並驗證連線");
    const url = `https://api.github.com${endpoint}${method === "GET" ? (endpoint.includes("?") ? "&" : "?") + "_t=" + Date.now() : ""}`;
    const resp = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
    const text = await resp.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch (_) {}
    if (!resp.ok) {
      const msg = (json && json.message) ? json.message : `HTTP ${resp.status}`;
      if (resp.status === 401) throw new Error("金鑰無效或已過期，請向老師重新索取幹部金鑰");
      if (resp.status === 403) throw new Error("金鑰權限不足（請確認已開啟 Contents: Read and write 權限）");
      throw new Error(`GitHub API 錯誤：${msg}`);
    }
    return json;
  }

  async function fetchFreshSiteDataCodeFromGitHub() {
    const fileRes = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/contents/data/site-data.js?ref=${GH_BRANCH}`, "GET");
    return base64ToUtf8(fileRes.content);
  }

  /**
   * 單一原子化 Commit 推送：可同時包含新圖片 + 更新後的 data/site-data.js
   * @param {string} commitMsg
   * @param {Array<{path: string, base64: string}>} files
   */
  async function publishAtomicCommitToGitHub(commitMsg, files) {
    const refData = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/ref/heads/${GH_BRANCH}`, "GET");
    const parentSha = refData.object.sha;
    const commitData = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/commits/${parentSha}`, "GET");
    const baseTreeSha = commitData.tree.sha;

    const treeEntries = [];
    for (const f of files) {
      const blob = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/blobs`, "POST", {
        content: f.base64,
        encoding: "base64"
      });
      treeEntries.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
    }

    const newTree = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/trees`, "POST", {
      base_tree: baseTreeSha,
      tree: treeEntries
    });

    const newCommit = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/commits`, "POST", {
      message: commitMsg,
      tree: newTree.sha,
      parents: [parentSha]
    });

    await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/git/refs/heads/${GH_BRANCH}`, "PATCH", {
      sha: newCommit.sha,
      force: false
    });

    return {
      sha: newCommit.sha.slice(0, 7),
      filesCount: files.length
    };
  }

  async function publishSiteDataUpdate(commitMsg, transformCodeFn, extraBinaryFiles = []) {
    if (!ghConnected) {
      throw new Error("尚未連線 GitHub，請先在頁面上方輸入「幹部授權金鑰」並按「驗證金鑰並連線」");
    }
    const freshCode = await fetchFreshSiteDataCodeFromGitHub();
    const nextCode = transformCodeFn(freshCode);
    const validatedData = validateSiteDataCode(nextCode);

    const files = [
      ...extraBinaryFiles,
      { path: "data/site-data.js", base64: utf8ToBase64(nextCode) }
    ];
    const result = await publishAtomicCommitToGitHub(commitMsg, files);
    SITE_DATA = JSON.parse(JSON.stringify(validatedData));
    return result;
  }

  function renderPublishSuccessHtml(res, hashRoute, detailText) {
    return `<i class="fa-solid fa-circle-check mr-1.5"></i><strong>發布成功！</strong>（Commit <code>${res.sha}</code>，共更新 ${res.filesCount} 個檔案）${detailText ? " " + detailText : ""} GitHub Pages 約 <strong>1 分鐘</strong>自動建置完成，屆時開啟 <a href="${LIVE_URL}${hashRoute}" target="_blank" class="underline font-extrabold">正式官網 →</a> 並按 <code>Ctrl + F5</code> 檢視！`;
  }

  // =========================================================================
  // 頂部連線與金鑰驗證 UI
  // =========================================================================
  const modeBadge = document.getElementById("publish-mode-badge");
  const tokenInput = document.getElementById("gh-token-input");
  const rememberChk = document.getElementById("gh-remember-checkbox");
  const connectBtn = document.getElementById("gh-connect-btn");
  const logoutBtn = document.getElementById("gh-logout-btn");
  const syncLatestBtn = document.getElementById("gh-sync-latest-btn");
  const authFeedback = document.getElementById("gh-auth-feedback");

  function setAuthStatus(type, msg) {
    authFeedback.classList.remove("hidden");
    const cls = {
      ok: "bg-emerald-50 text-emerald-800 border border-emerald-200",
      err: "bg-rose-50 text-rose-700 border border-rose-200",
      info: "bg-blue-50 text-blue-800 border border-blue-200"
    }[type] || "bg-slate-100 text-slate-700";
    authFeedback.className = `text-xs font-semibold rounded-xl px-3.5 py-2.5 ${cls}`;
    authFeedback.innerHTML = msg;
  }

  function updateModeBadge() {
    if (ghConnected) {
      modeBadge.className = "inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300";
      modeBadge.innerHTML = '<i class="fa-solid fa-cloud-check"></i><span>線上 GitHub 直連發布已就緒</span>';
      logoutBtn.classList.remove("hidden");
      syncLatestBtn.classList.remove("hidden");
    } else if (localApiReady) {
      modeBadge.className = "inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-300";
      modeBadge.innerHTML = '<i class="fa-solid fa-laptop-code"></i><span>本機直存模式（亦可輸入金鑰直發 GitHub）</span>';
      logoutBtn.classList.add("hidden");
      syncLatestBtn.classList.add("hidden");
    } else {
      modeBadge.className = "inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300";
      modeBadge.innerHTML = '<i class="fa-solid fa-lock"></i><span>尚未驗證金鑰（僅供預覽）</span>';
      logoutBtn.classList.add("hidden");
      syncLatestBtn.classList.add("hidden");
    }
  }

  async function verifyAndConnectGitHub(tokenStr, silent = false) {
    ghToken = String(tokenStr || "").trim();
    if (!ghToken) {
      if (!silent) setAuthStatus("err", "請先貼上老師發的幹部授權金鑰（github_pat_...）");
      return false;
    }
    connectBtn.disabled = true;
    connectBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>驗證中...';
    try {
      const repoInfo = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}`, "GET");
      if (!repoInfo.permissions || !repoInfo.permissions.push) {
        throw new Error("此金鑰僅具唯讀權限，沒有寫入權限（請確認已設定 Contents: Read and write）");
      }
      ghConnected = true;
      sessionStorage.setItem(TOKEN_SESSION_KEY, ghToken);
      if (rememberChk.checked) localStorage.setItem(TOKEN_LOCAL_KEY, ghToken);
      else localStorage.removeItem(TOKEN_LOCAL_KEY);

      // Pull latest data from GitHub so all editors reflect live state
      const freshCode = await fetchFreshSiteDataCodeFromGitHub();
      SITE_DATA = JSON.parse(JSON.stringify(validateSiteDataCode(freshCode)));
      refreshAllEditorsFromSiteData();

      updateModeBadge();
      setAuthStatus("ok", '<i class="fa-solid fa-shield-check mr-1.5"></i>授權驗證成功！已載入 GitHub 最新版官網資料，現在可直接於下方各分頁「一鍵發布到正式官網」。');
      return true;
    } catch (err) {
      ghConnected = false;
      updateModeBadge();
      setAuthStatus("err", '<i class="fa-solid fa-triangle-exclamation mr-1.5"></i>' + escAttr(err.message));
      return false;
    } finally {
      connectBtn.disabled = false;
      connectBtn.innerHTML = '<i class="fa-solid fa-plug-circle-check mr-1.5"></i>驗證金鑰並連線';
    }
  }

  connectBtn.addEventListener("click", () => verifyAndConnectGitHub(tokenInput.value, false));
  logoutBtn.addEventListener("click", () => {
    ghToken = "";
    ghConnected = false;
    tokenInput.value = "";
    sessionStorage.removeItem(TOKEN_SESSION_KEY);
    localStorage.removeItem(TOKEN_LOCAL_KEY);
    updateModeBadge();
    setAuthStatus("info", "已清除本瀏覽器內之授權金鑰並安全登出。");
  });
  syncLatestBtn.addEventListener("click", async () => {
    if (!ghConnected) return;
    try {
      const freshCode = await fetchFreshSiteDataCodeFromGitHub();
      SITE_DATA = JSON.parse(JSON.stringify(validateSiteDataCode(freshCode)));
      pendingBinaryUploads.clear();
      refreshAllEditorsFromSiteData();
      setAuthStatus("ok", "已從 GitHub 重新同步最新版官網資料！");
    } catch (err) {
      setAuthStatus("err", "同步失敗：" + escAttr(err.message));
    }
  });

  // Guide toggle
  const guideBox = document.getElementById("quick-guide-box");
  document.getElementById("toggle-guide-btn").addEventListener("click", () => guideBox.classList.toggle("hidden"));
  document.getElementById("close-guide-btn").addEventListener("click", () => guideBox.classList.add("hidden"));

  // =========================================================================
  // Tab 切換
  // =========================================================================
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      tabBtns.forEach((b) => {
        const active = b.getAttribute("data-tab") === target;
        b.className = active
          ? "tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-blue-600 text-white"
          : "tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-white text-slate-700 border border-slate-200 hover:border-blue-400";
      });
      panels.forEach((p) => p.classList.toggle("hidden", p.id !== `panel-${target}`));
    });
  });

  // =========================================================================
  // PANEL 1: BANNER 更換
  // =========================================================================
  const BANNER_META = {
    about: { eyebrow: "ABOUT TEAM 7632 · 團隊介紹", title: "7632 團隊介紹 · An Kang Robotics Maker", route: "../index.html#about", hash: "#about" },
    seasons: { eyebrow: "SEASONS & COMPETITION RECORDS", title: "賽季專頁與歷年戰績（FRC & FTC）", route: "../index.html#seasons", hash: "#seasons" },
    outreach: { eyebrow: "LEADERSHIP, SDGS & STEM IMPACT", title: "領航與推廣｜社會影響力與創客實績", route: "../index.html#outreach", hash: "#outreach" },
    sponsors: { eyebrow: "PARTNERSHIPS · CSR / ESG", title: "攜手實踐 CSR × 科技教育永續", route: "../index.html#sponsors", hash: "#sponsors" },
    join: { eyebrow: "JOIN TEAM 7632", title: "加入我們｜打造你的世界級機器人", route: "../index.html#join", hash: "#join" },
    "home-slide-0": { eyebrow: "HOME HERO · SLIDE 1", title: "FRC 7632 TAIWAN｜首頁輪播第 1 張", route: "../index.html#home", hash: "#home" },
    "home-slide-1": { eyebrow: "HOME HERO · SLIDE 2", title: "FRC 7632 TAIWAN｜首頁輪播第 2 張", route: "../index.html#home", hash: "#home" },
    "home-slide-2": { eyebrow: "HOME HERO · SLIDE 3", title: "FRC 7632 TAIWAN｜首頁輪播第 3 張", route: "../index.html#home", hash: "#home" },
    "home-slide-3": { eyebrow: "HOME HERO · SLIDE 4", title: "FRC 7632 TAIWAN｜首頁輪播第 4 張", route: "../index.html#home", hash: "#home" },
    "og-share": { eyebrow: "LINE / FACEBOOK SHARE CARD · 1200×630", title: "新北市立安康高中 FRC 7632 TAIWAN", route: "../index.html", hash: "" }
  };

  const targetSelect = document.getElementById("banner-target-select");
  const bannerFileInput = document.getElementById("banner-file-input");
  const bannerDropzone = document.getElementById("banner-dropzone");
  const posSlider = document.getElementById("banner-pos-slider");
  const posValueEl = document.getElementById("banner-pos-value");
  const slideTextFields = document.getElementById("banner-slide-text-fields");
  const slideBadgeInput = document.getElementById("banner-slide-badge-input");
  const slideCaptionInput = document.getElementById("banner-slide-caption-input");
  const ogHintBox = document.getElementById("banner-og-hint-box");
  const altInput = document.getElementById("banner-alt-input");
  const previewImg = document.getElementById("banner-preview-img");
  const previewEyebrow = document.getElementById("banner-preview-eyebrow");
  const previewTitle = document.getElementById("banner-preview-title");
  const previewDesc = document.getElementById("banner-preview-desc");
  const gotoLink = document.getElementById("banner-goto-page-link");
  const codePreview = document.getElementById("banner-code-preview");
  const compressInfo = document.getElementById("banner-compress-info");
  const applyBtn = document.getElementById("banner-apply-btn");
  const downloadBtn = document.getElementById("banner-download-btn");
  const copyCodeBtn = document.getElementById("banner-copy-code-btn");
  const bannerSaveStatus = document.getElementById("banner-save-status");

  let compressedDataUrl = "";
  let compressedSizeKB = 0;
  let rawBannerSourceFile = null;
  let currentOgImageSrc = "./assets/images/hero-team-3.jpg";

  function cropToOgShare1200x630(file, posPercent = 40) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("讀取圖片失敗"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("不支援的圖片格式"));
        img.onload = () => {
          const targetW = 1200;
          const targetH = 630;
          const targetRatio = targetW / targetH;
          const imgW = img.naturalWidth;
          const imgH = img.naturalHeight;
          const imgRatio = imgW / imgH;

          let sx = 0, sy = 0, sw = imgW, sh = imgH;
          if (imgRatio > targetRatio) {
            sw = Math.round(imgH * targetRatio);
            sx = Math.round((imgW - sw) / 2);
          } else {
            sh = Math.round(imgW / targetRatio);
            const pct = Math.max(0, Math.min(100, Number(posPercent) || 40)) / 100;
            sy = Math.round((imgH - sh) * pct);
          }

          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

          let quality = 0.86;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (Math.round((dataUrl.length * 3) / 4 / 1024) > 240 && quality > 0.5) {
            quality -= 0.06;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          const sizeKB = Math.round(((dataUrl.length * 3) / 4 / 1024) * 10) / 10;
          resolve({ dataUrl, sizeKB, width: targetW, height: targetH });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function detectCurrentOgImage() {
    try {
      const resp = await fetch("../index.html?_t=" + Date.now());
      if (!resp.ok) return;
      const html = await resp.text();
      const m = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
      if (m && m[1]) {
        currentOgImageSrc = m[1].replace(/^https?:\/\/[^/]+\//i, "./").split("?")[0];
      }
    } catch (_) {}
  }
  detectCurrentOgImage();

  function resolvePreviewPath(relSrc) {
    if (!relSrc) return "../assets/images/hero-team-1.jpg";
    if (relSrc.startsWith("./")) return "../" + relSrc.slice(2);
    return relSrc;
  }

  function getCurrentBannerConfig(key) {
    if (key === "og-share") {
      return { src: currentOgImageSrc || "./assets/images/hero-team-3.jpg", alt: "LINE / FB 社群分享縮圖", pos: "center 40%", badge: "", captionZh: "" };
    }
    if (!SITE_DATA) return { src: "./assets/images/hero-team-1.jpg", alt: "FRC 7632", pos: "center 35%", badge: "", captionZh: "" };
    if (key === "og-share") {
      codePreview.textContent = `<meta property="og:image" content="${LIVE_URL}assets/images/og-share.jpg?v=..." />`;
      previewEyebrow.textContent = BANNER_META["og-share"].eyebrow;
      previewDesc.textContent = "以臺灣藍鵲互助精神打造世界級機器人！2026 土耳其區域賽冠軍、休士頓世錦賽團隊永續獎…";
    } else if (key.startsWith("home-slide-")) {
      const idx = Number(key.replace("home-slide-", ""));
      const sl = (SITE_DATA.site.heroSlides || [])[idx] || {};
      return {
        src: sl.src || "./assets/images/hero-team-3.jpg",
        alt: sl.alt || "FRC 7632",
        pos: sl.pos || "center 30%",
        badge: sl.badge || "",
        captionZh: sl.captionZh || ""
      };
    }
    return (SITE_DATA.site.pageBanners && SITE_DATA.site.pageBanners[key]) || { src: "./assets/images/hero-team-1.jpg", alt: "FRC 7632", pos: "center 35%" };
  }

  function updateBannerCodePreview() {
    const key = targetSelect.value;
    const pos = posSlider.value;
    const alt = (altInput.value || "FRC Team 7632 Banner").replace(/"/g, '\\"');
    const cur = getCurrentBannerConfig(key);
    const relPath = compressedDataUrl ? `./assets/images/banner-${key}.jpg` : (cur.src || `./assets/images/banner-${key}.jpg`);
    if (key === "og-share") {
      codePreview.textContent = `<meta property="og:image" content="${LIVE_URL}assets/images/og-share.jpg?v=..." />`;
      previewEyebrow.textContent = BANNER_META["og-share"].eyebrow;
      previewDesc.textContent = "以臺灣藍鵲互助精神打造世界級機器人！2026 土耳其區域賽冠軍、休士頓世錦賽團隊永續獎…";
    } else if (key.startsWith("home-slide-")) {
      const b = (slideBadgeInput.value || "").replace(/"/g, '\\"');
      const cap = (slideCaptionInput.value || "").replace(/"/g, '\\"');
      codePreview.textContent = `heroSlides[${key.replace("home-slide-", "")}] = { src: "${relPath}", pos: "center ${pos}%", badge: "${b}", captionZh: "${cap}" }`;
      previewEyebrow.textContent = slideBadgeInput.value || (BANNER_META[key]?.eyebrow || "HOME HERO");
      previewDesc.textContent = slideCaptionInput.value || "預覽首頁輪播右下角照片說明文字。";
    } else {
      codePreview.textContent = `${key}: { src: "${relPath}", alt: "${alt}", pos: "center ${pos}%" }`;
      previewEyebrow.textContent = (BANNER_META[key] || BANNER_META.about).eyebrow;
      previewDesc.textContent = "預覽文字壓在暗金漸層上的清晰度與右側照片構圖是否平衡。";
    }
  }

  function syncBannerTargetUI() {
    const key = targetSelect.value;
    const meta = BANNER_META[key] || BANNER_META.about;
    const cur = getCurrentBannerConfig(key);
    const isHomeSlide = key.startsWith("home-slide-");
    const isOgShare = key === "og-share";

    previewTitle.textContent = meta.title;
    gotoLink.href = meta.route;
    slideTextFields.classList.toggle("hidden", !isHomeSlide);
    if (ogHintBox) ogHintBox.classList.toggle("hidden", !isOgShare);

    const m = String(cur.pos || (isHomeSlide ? "center 30%" : "center 35%")).match(/(\d+)%/);
    const pct = m ? Number(m[1]) : (isHomeSlide ? 30 : 35);
    if (!compressedDataUrl) {
      previewImg.src = resolvePreviewPath(cur.src) + "?t=" + Date.now();
      posSlider.value = pct;
      posValueEl.textContent = pct + "%";
      previewImg.style.objectPosition = `center ${pct}%`;
      altInput.value = cur.alt || "";
      if (isHomeSlide) {
        slideBadgeInput.value = cur.badge || "";
        slideCaptionInput.value = cur.captionZh || "";
      }
    }
    applyBtn.disabled = false;
    copyCodeBtn.disabled = false;
    updateBannerCodePreview();
  }

  async function handleNewBannerFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    rawBannerSourceFile = file;
    const origKB = Math.round((file.size / 1024) * 10) / 10;
    compressInfo.classList.remove("hidden");
    compressInfo.className = "mt-2 text-xs font-semibold rounded-lg px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200";
    compressInfo.textContent = "正在自動縮放與壓縮圖片...";
    bannerSaveStatus.classList.add("hidden");
    try {
      const res = await compressPhotoToJpeg(file, 1400, 260);
      compressedDataUrl = res.dataUrl;
      compressedSizeKB = res.sizeKB;
      previewImg.src = compressedDataUrl;
      const isOg = targetSelect.value === "og-share";
      compressInfo.innerHTML = isOg
        ? `<i class="fa-solid fa-circle-check mr-1"></i>已載入照片（原始 ${origKB} KB）；請拉動下方焦點滑桿決定構圖，按發布將自動裁切為標準 <strong>1200×630</strong> LINE 縮圖！`
        : `<i class="fa-solid fa-circle-check mr-1"></i>壓縮完成：${origKB} KB → <strong>${res.sizeKB} KB</strong>（${res.width}×${res.height}px）`;
      applyBtn.disabled = false;
      downloadBtn.disabled = false;
      copyCodeBtn.disabled = false;
      updateBannerCodePreview();
    } catch (err) {
      compressInfo.className = "mt-2 text-xs font-semibold rounded-lg px-3 py-2 bg-rose-50 text-rose-700 border border-rose-200";
      compressInfo.textContent = "圖片處理失敗：" + err.message;
    }
  }

  bannerFileInput.addEventListener("change", () => { if (bannerFileInput.files?.[0]) handleNewBannerFile(bannerFileInput.files[0]); });
  ["dragover", "dragenter"].forEach((ev) => bannerDropzone.addEventListener(ev, (e) => { e.preventDefault(); bannerDropzone.classList.add("border-blue-500", "bg-blue-50/50"); }));
  ["dragleave", "drop"].forEach((ev) => bannerDropzone.addEventListener(ev, (e) => { e.preventDefault(); bannerDropzone.classList.remove("border-blue-500", "bg-blue-50/50"); }));
  bannerDropzone.addEventListener("drop", (e) => { if (e.dataTransfer?.files?.[0]) handleNewBannerFile(e.dataTransfer.files[0]); });

  targetSelect.addEventListener("change", () => {
    compressedDataUrl = "";
    rawBannerSourceFile = null;
    bannerFileInput.value = "";
    compressInfo.classList.add("hidden");
    bannerSaveStatus.classList.add("hidden");
    downloadBtn.disabled = true;
    syncBannerTargetUI();
  });
  posSlider.addEventListener("input", () => { posValueEl.textContent = posSlider.value + "%"; previewImg.style.objectPosition = `center ${posSlider.value}%`; updateBannerCodePreview(); });
  altInput.addEventListener("input", updateBannerCodePreview);
  slideBadgeInput.addEventListener("input", updateBannerCodePreview);
  slideCaptionInput.addEventListener("input", updateBannerCodePreview);

  applyBtn.addEventListener("click", async () => {
    const key = targetSelect.value;
    const meta = BANNER_META[key] || BANNER_META.about;
    const isHomeSlide = key.startsWith("home-slide-");
    const isOgShare = key === "og-share";
    const hasNewImage = Boolean(compressedDataUrl);
    const repoImgPath = isOgShare ? "assets/images/og-share.jpg" : `assets/images/banner-${key}.jpg`;
    const newRelPath = hasNewImage ? `./${repoImgPath}` : "";

    applyBtn.disabled = true;
    applyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在驗證並發布...';
    try {
      if (isOgShare) {
        if (!ghConnected) {
          throw new Error("更新 LINE / FB 分享縮圖請先在頁面上方輸入「幹部授權金鑰」並按「驗證金鑰並連線」");
        }
        if (!rawBannerSourceFile) {
          throw new Error("請先在步驟 2 選擇要設為 LINE / FB 分享縮圖的新照片！");
        }
        const cropped = await cropToOgShare1200x630(rawBannerSourceFile, Number(posSlider.value));
        const idxFileRes = await ghRequest(`/repos/${GH_OWNER}/${GH_REPO}/contents/index.html?ref=${GH_BRANCH}`, "GET");
        let indexHtml = base64ToUtf8(idxFileRes.content);
        const ver = Date.now().toString(36);
        const ogRepoPath = `assets/images/og-share-${ver}.jpg`;
        const ogUrl = `${LIVE_URL}${ogRepoPath}`;
        const freshShareUrl = `${LIVE_URL}?v=${ver}`;

        indexHtml = indexHtml.replace(
          /(<meta\s+property=["']og:image["']\s+content=["'])([^"']+)(["'][^>]*>)/i,
          `$1${ogUrl}$3`
        );
        indexHtml = indexHtml.replace(
          /(<meta\s+name=["']twitter:image["']\s+content=["'])([^"']+)(["'][^>]*>)/i,
          `$1${ogUrl}$3`
        );
        if (!indexHtml.includes(ogUrl)) {
          throw new Error("在 index.html 中找不到 og:image 標籤，已中止寫入");
        }

        const res = await publishAtomicCommitToGitHub(`Update LINE/FB og:image share thumbnail (${ver})`, [
          { path: ogRepoPath, base64: dataUrlToBase64(cropped.dataUrl) },
          { path: "index.html", base64: utf8ToBase64(indexHtml) }
        ]);
        currentOgImageSrc = `./${ogRepoPath}`;
        compressedDataUrl = "";
        rawBannerSourceFile = null;
        bannerFileInput.value = "";
        downloadBtn.disabled = true;
        compressInfo.classList.add("hidden");
        bannerSaveStatus.className = "text-xs font-semibold rounded-xl p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 space-y-2";
        bannerSaveStatus.classList.remove("hidden");
        bannerSaveStatus.innerHTML = `
          <div><i class="fa-solid fa-circle-check mr-1.5"></i><strong>LINE / FB 分享縮圖已發布成功！</strong>（Commit <code>${res.sha}</code>，已裁切為 1200×630・${cropped.sizeKB} KB）</div>
          <div>等約 <strong>1 分鐘</strong>讓 GitHub Pages 更新後，複製下方「防快取分享網址」貼到 LINE 就會立刻顯示新縮圖：</div>
          <div class="flex flex-wrap items-center gap-2">
            <code class="px-2 py-1 rounded bg-white border border-emerald-300 text-emerald-900 select-all">${freshShareUrl}</code>
            <button type="button" id="copy-og-share-url-btn" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition">
              <i class="fa-regular fa-copy mr-1"></i>複製分享網址
            </button>
          </div>
        `;
        document.getElementById("copy-og-share-url-btn")?.addEventListener("click", (ev) => {
          navigator.clipboard.writeText(freshShareUrl);
          ev.currentTarget.innerHTML = '<i class="fa-solid fa-check mr-1"></i>已複製！可直接貼到 LINE';
        });
      } else if (ghConnected) {
        const extraFiles = hasNewImage ? [{ path: repoImgPath, base64: dataUrlToBase64(compressedDataUrl) }] : [];
        const commitMsg = hasNewImage
          ? `Update banner image & settings: ${key}`
          : `Update banner position/text: ${key}`;
        const res = await publishSiteDataUpdate(
          commitMsg,
          (code) => applyBannerPatchToCode(code, key, {
            newRelPath,
            altText: altInput.value || meta.title,
            posPercent: Number(posSlider.value),
            badge: isHomeSlide ? slideBadgeInput.value : undefined,
            captionZh: isHomeSlide ? slideCaptionInput.value : undefined
          }),
          extraFiles
        );
        compressedDataUrl = "";
        bannerFileInput.value = "";
        downloadBtn.disabled = true;
        compressInfo.classList.add("hidden");
        bannerSaveStatus.className = "text-xs font-semibold rounded-xl p-3 bg-emerald-50 text-emerald-800 border border-emerald-200";
        bannerSaveStatus.classList.remove("hidden");
        const detail = hasNewImage
          ? `已上傳 ${newRelPath}（${compressedSizeKB} KB）並套用位置與文字。`
          : `已更新位置（center ${posSlider.value}%）與文字設定（沿用現有照片，免重傳）。`;
        bannerSaveStatus.innerHTML = renderPublishSuccessHtml(res, meta.hash, detail);
      } else if (localApiReady) {
        if (!hasNewImage) {
          throw new Error("本機模式調整文字／位置請改用上方「幹部金鑰」線上直連發布（或重新選擇圖片本機覆寫）。");
        }
        const resp = await fetch("/api/update-banner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetKey: key, dataUrl: compressedDataUrl, altText: altInput.value || meta.title, posPercent: Number(posSlider.value) })
        });
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || "本機儲存失敗");
        bannerSaveStatus.className = "text-xs font-semibold rounded-xl p-3 bg-emerald-50 text-emerald-800 border border-emerald-200";
        bannerSaveStatus.classList.remove("hidden");
        bannerSaveStatus.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i>已本機儲存 <code>${data.savedPath}</code>（${data.sizeKB} KB）！<a href="${meta.route}" target="_blank" class="underline font-extrabold ml-1">本機檢視 →</a>`;
      } else {
        throw new Error("請先在頁面上方輸入「幹部授權金鑰」並按「驗證金鑰並連線」");
      }
    } catch (err) {
      bannerSaveStatus.className = "text-xs font-semibold rounded-xl p-3 bg-rose-50 text-rose-700 border border-rose-200";
      bannerSaveStatus.classList.remove("hidden");
      bannerSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      applyBtn.disabled = false;
      applyBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網（圖片／位置／文字）';
    }
  });

  downloadBtn.addEventListener("click", () => {
    if (!compressedDataUrl) return;
    const a = document.createElement("a");
    a.href = compressedDataUrl;
    a.download = `banner-${targetSelect.value}.jpg`;
    a.click();
  });
  copyCodeBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(codePreview.textContent);
    copyCodeBtn.innerHTML = '<i class="fa-solid fa-check mr-1"></i>已複製';
    setTimeout(() => { copyCodeBtn.innerHTML = '<i class="fa-regular fa-copy mr-1"></i>複製設定碼'; }, 1800);
  });

  // =========================================================================
  // PANEL 1.5: HOME HIGHLIGHTS 首頁最新亮點（自動連動 × 手動自訂＋換圖）
  // =========================================================================
  let highlightsState = [];
  let hlPhotoTargetIdx = null;
  const hlCardsContainer = document.getElementById("hl-cards-container");
  const hlPhotoInput = document.getElementById("hl-photo-input");
  const hlSaveBtn = document.getElementById("hl-save-btn");
  const hlSaveStatus = document.getElementById("hl-save-status");

  const HL_SOURCE_OPTIONS = [
    { value: "manual", label: "手動自訂文案與連結" },
    { value: "latestSeason", label: "🔄 自動連動：最新賽季" },
    { value: "fundraising", label: "🔄 自動連動：2027 募款進度" },
    { value: "latestEvent", label: "🔄 自動連動：最新推廣活動＋總筆數" },
    { value: "recruitment", label: "🔄 自動連動：新生招募開關狀態" }
  ];

  const HL_ROUTE_PRESETS = [
    { value: "#season/2026", label: "2026 賽季專頁 (#season/2026)" },
    { value: "#seasons", label: "賽季與戰績總覽 (#seasons)" },
    { value: "#sponsors-2027", label: "2027 贊助與募款方案 (#sponsors-2027)" },
    { value: "#csr", label: "企業 CSR / ESG 合作 (#csr)" },
    { value: "#outreach", label: "領航與推廣實績 (#outreach)" },
    { value: "#about", label: "關於我們 (#about)" },
    { value: "#join", label: "加入我們／新生招募 (#join)" }
  ];

  function computeHighlightPreview(card) {
    const src = card.autoSource || "manual";
    if (!SITE_DATA || src === "manual") return card;
    if (src === "latestSeason" && SITE_DATA.seasons?.length) {
      const s = SITE_DATA.seasons[0];
      return {
        ...card,
        category: `最新賽季｜${s.year} ${s.gameName}`,
        badge: s.status || "最新賽季",
        title: s.tagline || `${s.year} ${s.gameName}`,
        summary: s.summary || "",
        ctaText: `查看 ${s.year} 賽季專頁與完整戰績`,
        route: `#season/${s.year}`,
        image: card.preferCustomImage && card.image ? card.image : (s.galleryImage || s.heroImage || card.image || "./assets/images/hero-team-3.jpg")
      };
    }
    if (src === "fundraising" && SITE_DATA.sponsors?.fundraising2027) {
      const fr = SITE_DATA.sponsors.fundraising2027;
      return {
        ...card,
        category: `遠征募款計畫｜${fr.deadline || "2027 區域賽"}`,
        badge: fr.shortfall ? `尚待募集 ${fr.shortfall}` : "2027 募款啟動",
        title: fr.title || "",
        summary: `年度總預算 ${fr.totalBudget || ""}（目前尚待募集 ${fr.shortfall || ""}）。${fr.scholarshipHighlight || fr.subtitle || ""}`,
        ctaText: "查看 2027 預算與贊助方案",
        route: "#sponsors-2027",
        image: card.image || "./assets/images/robot-match-2026.jpg"
      };
    }
    if (src === "latestEvent" && SITE_DATA.events?.length) {
      const ev = SITE_DATA.events[0];
      const total = SITE_DATA.events.length;
      const evImg = ev.images?.[0]?.url || "";
      return {
        ...card,
        category: `最新推廣｜${ev.date || ""}（共 ${total} 項實績）`,
        badge: ev.category || "領航與推廣",
        title: ev.title || "",
        summary: ev.summary || "",
        ctaText: `瀏覽全部 ${total} 筆領航與推廣紀錄`,
        route: "#outreach",
        image: card.preferCustomImage && card.image ? card.image : (evImg || card.image || "./assets/images/hero-team-2.jpg")
      };
    }
    if (src === "recruitment" && SITE_DATA.join) {
      const j = SITE_DATA.join;
      const open = Boolean(j.isRecruitingOpen && SITE_DATA.site?.contact?.joinFormUrl);
      return {
        ...card,
        category: "加入我們｜FRC Team 7632",
        badge: open ? "新生招募進行中" : "每年 8 月開放招募",
        title: open ? "安康高中 FRC 7632 新生招募正式開跑！" : (j.headline || ""),
        summary: open ? (j.intro || "") : (j.closedNoticeDesc || j.intro || ""),
        ctaText: open ? "立即前往報名表單" : "查看招募時程與 FAQ",
        route: "#join",
        image: card.image || "./assets/images/hero-team-1.jpg"
      };
    }
    return card;
  }

  hlPhotoInput.addEventListener("change", async () => {
    const f = hlPhotoInput.files?.[0];
    if (!f || hlPhotoTargetIdx === null) return;
    try {
      const res = await compressPhotoToJpeg(f, 1200, 220);
      const repoPath = `assets/images/highlight-card-${hlPhotoTargetIdx + 1}.jpg`;
      pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(res.dataUrl), previewDataUrl: res.dataUrl });
      highlightsState[hlPhotoTargetIdx].image = `./${repoPath}`;
      highlightsState[hlPhotoTargetIdx].preferCustomImage = true;
      renderHighlightsEditor();
      hlSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
      hlSaveStatus.classList.remove("hidden");
      hlSaveStatus.innerHTML = `<i class="fa-solid fa-image mr-1.5"></i>已為「<strong>亮點卡片 #${hlPhotoTargetIdx + 1}</strong>」壓縮並暫存新封面圖（${res.sizeKB} KB）！請點上方「<strong>一鍵發布到正式官網</strong>」。`;
    } catch (err) {
      alert("圖片處理失敗：" + err.message);
    } finally {
      hlPhotoInput.value = "";
    }
  });

  function renderHighlightsEditor() {
    if (!hlCardsContainer) return;
    hlCardsContainer.innerHTML = highlightsState.map((card, idx) => {
      const srcMode = card.autoSource || "manual";
      const isAuto = srcMode !== "manual";
      const preview = computeHighlightPreview(card);
      const imgKey = preview.image && preview.image.startsWith("./") ? preview.image.slice(2) : "";
      const staged = imgKey ? pendingBinaryUploads.get(imgKey) : null;
      const previewImgSrc = staged ? staged.previewDataUrl : resolvePreviewPath(preview.image);

      return `
        <div class="tech-card overflow-hidden flex flex-col justify-between">
          <div class="p-5 space-y-4">
            <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span class="font-mono-tech text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300">亮點卡片 #${idx + 1}</span>
              <span class="text-[11px] font-bold ${isAuto ? "text-emerald-700" : "text-blue-700"}">${isAuto ? "🔄 自動連動模式" : "✏️ 手動自訂模式"}</span>
            </div>

            <!-- 即時縮圖預覽＋換圖 -->
            <div class="space-y-2">
              <div class="aspect-[16/9] rounded-xl overflow-hidden bg-slate-900 relative border border-slate-200">
                <img src="${escAttr(previewImgSrc)}" alt="亮點 #${idx + 1}" class="w-full h-full object-cover" />
                <span class="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-slate-900 shadow">${escAttr(preview.badge)}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <button type="button" data-hl-upload="${idx}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition">
                  <i class="fa-solid fa-image mr-1 text-blue-600"></i>上傳自訂縮圖
                </button>
                ${isAuto ? `
                  <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" data-hl-custom-img="${idx}" ${card.preferCustomImage ? "checked" : ""} class="w-3.5 h-3.5 rounded text-blue-600" />
                    <span>優先用自訂圖</span>
                  </label>
                ` : ""}
              </div>
            </div>

            <!-- 連動來源選擇 -->
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">資料來源模式</label>
              <select data-hl-source="${idx}" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900">
                ${HL_SOURCE_OPTIONS.map((opt) => `<option value="${opt.value}" ${opt.value === srcMode ? "selected" : ""}>${opt.label}</option>`).join("")}
              </select>
            </div>

            ${isAuto ? `
              <div class="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1.5 text-xs">
                <div class="font-bold text-emerald-800"><i class="fa-solid fa-link mr-1"></i>目前自動連動預覽（將隨網站內容即時更新）</div>
                <div class="font-mono-tech text-[11px] text-slate-500">${escAttr(preview.category)}</div>
                <div class="font-extrabold text-slate-900 text-sm leading-snug">${escAttr(preview.title)}</div>
                <p class="text-slate-600 leading-relaxed line-clamp-3">${escAttr(preview.summary)}</p>
                <div class="pt-1 flex items-center justify-between">
                  <span class="text-blue-700 font-bold">${escAttr(preview.ctaText)} →</span>
                  <button type="button" data-hl-copy-to-manual="${idx}" class="text-[11px] font-bold text-amber-800 hover:underline">帶入並轉手動微調</button>
                </div>
              </div>
            ` : `
              <div class="space-y-2.5 pt-1">
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">分類小標</label>
                    <input data-hl-field="category" data-hl-idx="${idx}" value="${escAttr(card.category)}" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">左上角徽章</label>
                    <input data-hl-field="badge" data-hl-idx="${idx}" value="${escAttr(card.badge)}" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-600 mb-1">卡片主標題</label>
                  <input data-hl-field="title" data-hl-idx="${idx}" value="${escAttr(card.title)}" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-600 mb-1">摘要說明</label>
                  <textarea data-hl-field="summary" data-hl-idx="${idx}" rows="3" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">${escAttr(card.summary)}</textarea>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">底部連結文字</label>
                    <input data-hl-field="ctaText" data-hl-idx="${idx}" value="${escAttr(card.ctaText)}" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">點擊跳轉分頁</label>
                    <input data-hl-field="route" data-hl-idx="${idx}" list="hl-route-list" value="${escAttr(card.route)}" placeholder="#season/2026" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono-tech" />
                  </div>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    }).join("") + `<datalist id="hl-route-list">${HL_ROUTE_PRESETS.map((r) => `<option value="${r.value}">${r.label}</option>`).join("")}</datalist>`;

    hlCardsContainer.querySelectorAll("[data-hl-source]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const i = Number(sel.dataset.hlSource);
        highlightsState[i].autoSource = sel.value;
        renderHighlightsEditor();
      });
    });
    hlCardsContainer.querySelectorAll("[data-hl-custom-img]").forEach((chk) => {
      chk.addEventListener("change", () => {
        highlightsState[Number(chk.dataset.hlCustomImg)].preferCustomImage = chk.checked;
        renderHighlightsEditor();
      });
    });
    hlCardsContainer.querySelectorAll("[data-hl-copy-to-manual]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.hlCopyToManual);
        const snap = computeHighlightPreview(highlightsState[i]);
        highlightsState[i] = { ...snap, autoSource: "manual" };
        renderHighlightsEditor();
      });
    });
    hlCardsContainer.querySelectorAll("[data-hl-upload]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hlPhotoTargetIdx = Number(btn.dataset.hlUpload);
        hlPhotoInput.click();
      });
    });
    hlCardsContainer.querySelectorAll("[data-hl-field]").forEach((el) => {
      el.addEventListener("input", () => {
        highlightsState[Number(el.dataset.hlIdx)][el.dataset.hlField] = el.value;
      });
    });
  }

  document.getElementById("hl-copy-btn")?.addEventListener("click", () => {
    navigator.clipboard.writeText("homeHighlights: " + JSON.stringify(highlightsState, null, 2) + ",");
  });

  hlSaveBtn?.addEventListener("click", async () => {
    hlSaveBtn.disabled = true;
    hlSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在驗證並發布...';
    try {
      const extraFiles = [];
      for (const [p, v] of pendingBinaryUploads.entries()) {
        if (p.startsWith("assets/images/highlight-card-")) extraFiles.push({ path: p, base64: v.base64 });
      }
      const res = await publishSiteDataUpdate(
        "Update Home latest highlights (auto-sync & custom cards) via Pit Crew Studio",
        (code) => replaceBlock(code, /\r?\n  homeHighlights:\s*\[/, "[", "]", highlightsState, "  "),
        extraFiles
      );
      extraFiles.forEach((f) => pendingBinaryUploads.delete(f.path));
      renderHighlightsEditor();
      hlSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
      hlSaveStatus.classList.remove("hidden");
      hlSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#home", "首頁 3 張最新亮點設定已同步更新！");
    } catch (err) {
      hlSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      hlSaveStatus.classList.remove("hidden");
      hlSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      hlSaveBtn.disabled = false;
      hlSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網';
    }
  });

  // =========================================================================
  // PANEL 2: ABOUT 關於我們與大事記
  // =========================================================================
  let aboutState = {};
  const leadInput = document.getElementById("about-lead-input");
  const parasListEl = document.getElementById("about-paragraphs-list");
  const milestonesListEl = document.getElementById("about-milestones-list");
  const advisorNameEl = document.getElementById("about-advisor-name");
  const advisorRoleEl = document.getElementById("about-advisor-role");
  const advisorSchoolEl = document.getElementById("about-advisor-school");
  const advisorHonorsEl = document.getElementById("about-advisor-honors");
  const deptsListEl = document.getElementById("about-depts-list");
  const subteamsListEl = document.getElementById("about-subteams-list");
  const aboutSaveBtn = document.getElementById("about-save-btn");
  const aboutCopyBtn = document.getElementById("about-copy-btn");
  const aboutSaveStatus = document.getElementById("about-save-status");

  function renderMilestonesEditor() {
    const list = aboutState.milestones || [];
    milestonesListEl.innerHTML = list.length ? list.map((m, idx) => `
      <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-1 min-w-[220px]">
            <input data-ms-field="year" data-ms-idx="${idx}" value="${escAttr(m.year)}" placeholder="年份" class="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono-tech font-bold text-blue-700" />
            <input data-ms-field="title" data-ms-idx="${idx}" value="${escAttr(m.title)}" placeholder="里程碑標題" class="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900" />
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-ms-move="up" data-ms-idx="${idx}" ${idx === 0 ? "disabled" : ""} class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-up"></i></button>
            <button type="button" data-ms-move="down" data-ms-idx="${idx}" ${idx === list.length - 1 ? "disabled" : ""} class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-down"></i></button>
            <button type="button" data-ms-del="${idx}" class="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
        <textarea data-ms-field="desc" data-ms-idx="${idx}" rows="2" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm">${escAttr(m.desc)}</textarea>
      </div>
    `).join("") : '<div class="text-sm text-slate-400 text-center py-6">尚無大事記</div>';

    milestonesListEl.querySelectorAll("[data-ms-field]").forEach((el) => {
      el.addEventListener("input", () => { aboutState.milestones[Number(el.dataset.msIdx)][el.dataset.msField] = el.value; });
    });
    milestonesListEl.querySelectorAll("[data-ms-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.msIdx);
        const swap = btn.dataset.msMove === "up" ? i - 1 : i + 1;
        if (swap < 0 || swap >= aboutState.milestones.length) return;
        [aboutState.milestones[i], aboutState.milestones[swap]] = [aboutState.milestones[swap], aboutState.milestones[i]];
        renderMilestonesEditor();
      });
    });
    milestonesListEl.querySelectorAll("[data-ms-del]").forEach((btn) => {
      btn.addEventListener("click", () => { aboutState.milestones.splice(Number(btn.dataset.msDel), 1); renderMilestonesEditor(); });
    });
  }

  function renderParagraphsEditor() {
    parasListEl.innerHTML = (aboutState.paragraphsZh || []).map((p, idx) => `
      <div class="flex items-start gap-2">
        <textarea data-para-idx="${idx}" rows="3" class="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm">${escAttr(p)}</textarea>
        <button type="button" data-para-del="${idx}" class="px-2.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700"><i class="fa-solid fa-trash"></i></button>
      </div>
    `).join("");
    parasListEl.querySelectorAll("[data-para-idx]").forEach((el) => {
      el.addEventListener("input", () => { aboutState.paragraphsZh[Number(el.dataset.paraIdx)] = el.value; });
    });
    parasListEl.querySelectorAll("[data-para-del]").forEach((btn) => {
      btn.addEventListener("click", () => { aboutState.paragraphsZh.splice(Number(btn.dataset.paraDel), 1); renderParagraphsEditor(); });
    });
  }

  function renderDeptsEditor() {
    deptsListEl.innerHTML = (aboutState.departments || []).map((d, idx) => `
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
        <div class="grid grid-cols-2 gap-2">
          <input data-dept-field="name" data-dept-idx="${idx}" value="${escAttr(d.name)}" class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold" />
          <input data-dept-field="subtitle" data-dept-idx="${idx}" value="${escAttr(d.subtitle)}" class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
        </div>
        <textarea data-dept-field="focus" data-dept-idx="${idx}" rows="2" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">${escAttr(d.focus)}</textarea>
        <input data-dept-skills="${idx}" value="${escAttr((d.skills || []).join(", "))}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
      </div>
    `).join("");
    deptsListEl.querySelectorAll("[data-dept-field]").forEach((el) => {
      el.addEventListener("input", () => { aboutState.departments[Number(el.dataset.deptIdx)][el.dataset.deptField] = el.value; });
    });
    deptsListEl.querySelectorAll("[data-dept-skills]").forEach((el) => {
      el.addEventListener("input", () => { aboutState.departments[Number(el.dataset.deptSkills)].skills = el.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean); });
    });

    subteamsListEl.innerHTML = (aboutState.subteams7 || []).map((st, idx) => `
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
        <input data-st-field="name" data-st-idx="${idx}" value="${escAttr(st.name)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold" />
        <input data-st-field="desc" data-st-idx="${idx}" value="${escAttr(st.desc)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs" />
      </div>
    `).join("");
    subteamsListEl.querySelectorAll("[data-st-field]").forEach((el) => {
      el.addEventListener("input", () => { aboutState.subteams7[Number(el.dataset.stIdx)][el.dataset.stField] = el.value; });
    });
  }

  function loadAboutEditor() {
    aboutState = SITE_DATA && SITE_DATA.about ? JSON.parse(JSON.stringify(SITE_DATA.about)) : { leadZh: "", paragraphsZh: [], advisor: { name: "", role: "", schoolRole: "", honors: [] }, milestones: [], departments: [], subteams7: [] };
    leadInput.value = aboutState.leadZh || "";
    const adv = aboutState.advisor || { name: "", role: "", schoolRole: "", honors: [] };
    advisorNameEl.value = adv.name || "";
    advisorRoleEl.value = adv.role || "";
    advisorSchoolEl.value = adv.schoolRole || "";
    advisorHonorsEl.value = (adv.honors || []).join("\n");
    renderMilestonesEditor();
    renderParagraphsEditor();
    renderDeptsEditor();
  }

  leadInput.addEventListener("input", () => { aboutState.leadZh = leadInput.value; });
  advisorNameEl.addEventListener("input", () => { aboutState.advisor.name = advisorNameEl.value; });
  advisorRoleEl.addEventListener("input", () => { aboutState.advisor.role = advisorRoleEl.value; });
  advisorSchoolEl.addEventListener("input", () => { aboutState.advisor.schoolRole = advisorSchoolEl.value; });
  advisorHonorsEl.addEventListener("input", () => { aboutState.advisor.honors = advisorHonorsEl.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean); });
  document.getElementById("add-milestone-btn").addEventListener("click", () => {
    aboutState.milestones.unshift({ year: String(new Date().getFullYear()), title: "", desc: "" });
    renderMilestonesEditor();
  });
  document.getElementById("add-para-btn").addEventListener("click", () => { aboutState.paragraphsZh.push(""); renderParagraphsEditor(); });
  aboutCopyBtn.addEventListener("click", () => { navigator.clipboard.writeText("about: " + JSON.stringify(aboutState, null, 2) + ","); });

  aboutSaveBtn.addEventListener("click", async () => {
    aboutSaveBtn.disabled = true;
    aboutSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在驗證並發布...';
    try {
      if (ghConnected) {
        const res = await publishSiteDataUpdate(
          "Update About page & milestones via Pit Crew Studio",
          (code) => replaceBlock(code, /\r?\n  about:\s*\{/, "{", "}", aboutState, "  ")
        );
        aboutSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
        aboutSaveStatus.classList.remove("hidden");
        aboutSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#about", `共 ${aboutState.milestones.length} 筆大事記。`);
      } else if (localApiReady) {
        const resp = await fetch("/api/update-about", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(aboutState) });
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || "本機儲存失敗");
        aboutSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
        aboutSaveStatus.classList.remove("hidden");
        aboutSaveStatus.innerHTML = `<i class="fa-solid fa-circle-check mr-1.5"></i>已本機更新關於我們（共 ${data.milestoneCount} 筆大事記）！`;
      } else {
        throw new Error("請先在頁面上方輸入「幹部授權金鑰」並按「驗證金鑰並連線」");
      }
    } catch (err) {
      aboutSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      aboutSaveStatus.classList.remove("hidden");
      aboutSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      aboutSaveBtn.disabled = false;
      aboutSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網';
    }
  });

  // =========================================================================
  // PANEL 3: SPONSORS 贊助夥伴與 Logo
  // =========================================================================
  let sponsorsByYearState = [];
  let selectedSpYearIdx = 0;
  let pendingNewLogo = null; // { dataUrl, sizeKB, ext }
  let quickLogoTarget = null;

  const spYearSelect = document.getElementById("sp-year-select");
  const spYearCount = document.getElementById("sp-year-count");
  const spNewYearInput = document.getElementById("sp-new-year-input");
  const spTierSelect = document.getElementById("sp-tier-select");
  const spAddForm = document.getElementById("sp-add-form");
  const spLogoFile = document.getElementById("sp-logo-file");
  const spLogoDropzone = document.getElementById("sp-logo-dropzone");
  const spLogoPreviewWrap = document.getElementById("sp-logo-preview-wrap");
  const spLogoPreviewImg = document.getElementById("sp-logo-preview-img");
  const spLogoPlaceholder = document.getElementById("sp-logo-placeholder");
  const spLogoInfo = document.getElementById("sp-logo-info");
  const spClearLogoBtn = document.getElementById("sp-clear-logo-btn");
  const spListHeading = document.getElementById("sp-list-heading");
  const spTiersContainer = document.getElementById("sp-tiers-container");
  const spQuickLogoInput = document.getElementById("sp-quick-logo-input");
  const sponsorsSaveBtn = document.getElementById("sponsors-save-btn");
  const sponsorsSaveStatus = document.getElementById("sponsors-save-status");

  async function stageSponsorLogo(year, nameSlug, logoObj) {
    const repoPath = `assets/images/sponsors/${year}-${slugify(nameSlug)}.${logoObj.ext}`;
    if (localApiReady && !ghConnected) {
      const resp = await fetch("/api/upload-sponsor-logo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, slug: nameSlug, dataUrl: logoObj.dataUrl })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) throw new Error(data.error || "本機 Logo 儲存失敗");
      return data.savedPath;
    }
    pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(logoObj.dataUrl), previewDataUrl: logoObj.dataUrl });
    return `./${repoPath}`;
  }

  function clearNewSponsorLogo() {
    pendingNewLogo = null;
    spLogoFile.value = "";
    spLogoPreviewWrap.classList.add("hidden");
    spLogoPlaceholder.classList.remove("hidden");
    spClearLogoBtn.classList.add("hidden");
  }

  function applyStudioLogoPreviewContrast(imgEl) {
    try {
      if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
      const w = 64;
      const h = Math.max(16, Math.round((imgEl.naturalHeight / imgEl.naturalWidth) * w));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(imgEl, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      let transparentCount = 0, opaqueCount = 0, whiteInkCount = 0, lumSum = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 32) { transparentCount++; continue; }
        opaqueCount++;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        lumSum += lum;
        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        if (lum > 208 && (maxC === 0 ? 0 : (maxC - minC) / maxC) < 0.26) whiteInkCount++;
      }
      const isLightInk = opaqueCount > 0 && (transparentCount / (w * h)) >= 0.12 && ((lumSum / opaqueCount) > 180 || (whiteInkCount / opaqueCount) > 0.28);
      if (isLightInk) {
        imgEl.classList.remove("bg-white/95");
        imgEl.classList.add("bg-transparent");
      } else {
        imgEl.classList.remove("bg-transparent");
        imgEl.classList.add("bg-white/95");
      }
    } catch (_) {}
  }

  async function handleNewSponsorLogoFile(file) {
    if (!file) return;
    const fname = String(file.name || "").toLowerCase();
    const okType = file.type.startsWith("image/") || fname.endsWith(".ai") || fname.endsWith(".pdf") || fname.endsWith(".svg") || file.type === "application/pdf" || file.type === "application/postscript";
    if (!okType) {
      alert("請上傳 AI / PDF / SVG / PNG / JPG / WebP 格式的 Logo 檔案。");
      return;
    }
    spLogoPlaceholder.classList.add("hidden");
    spLogoPreviewWrap.classList.remove("hidden");
    spLogoInfo.textContent = fname.endsWith(".ai") || fname.endsWith(".pdf")
      ? "正在解析向量 .ai / .pdf 檔並自動去白邊轉透明 PNG..."
      : "正在最佳化 Logo 並自動裁切留白...";
    try {
      const res = await resizeLogoPreserveTransparency(file);
      pendingNewLogo = res;
      spLogoPreviewImg.onload = () => applyStudioLogoPreviewContrast(spLogoPreviewImg);
      spLogoPreviewImg.src = res.dataUrl;
      const convertedTag = (fname.endsWith(".ai") || fname.endsWith(".pdf") || fname.endsWith(".svg")) ? "（向量自動轉 PNG＋去留白）" : "";
      spLogoInfo.textContent = `已準備 Logo：${res.width}×${res.height}px（${res.sizeKB} KB）${convertedTag}`;
      spLogoPreviewWrap.classList.remove("hidden");
      spLogoPlaceholder.classList.add("hidden");
      spClearLogoBtn.classList.remove("hidden");
    } catch (err) {
      clearNewSponsorLogo();
      alert("Logo 處理失敗：" + err.message);
    }
  }

  spLogoFile.addEventListener("change", () => { if (spLogoFile.files?.[0]) handleNewSponsorLogoFile(spLogoFile.files[0]); });
  ["dragover", "dragenter"].forEach((ev) => spLogoDropzone.addEventListener(ev, (e) => { e.preventDefault(); spLogoDropzone.classList.add("border-blue-500", "bg-blue-50/50"); }));
  ["dragleave", "drop"].forEach((ev) => spLogoDropzone.addEventListener(ev, (e) => { e.preventDefault(); spLogoDropzone.classList.remove("border-blue-500", "bg-blue-50/50"); }));
  spLogoDropzone.addEventListener("drop", (e) => { if (e.dataTransfer?.files?.[0]) handleNewSponsorLogoFile(e.dataTransfer.files[0]); });
  spClearLogoBtn.addEventListener("click", clearNewSponsorLogo);

  function renderSponsorsManager() {
    if (!sponsorsByYearState.length) return;
    if (selectedSpYearIdx >= sponsorsByYearState.length) selectedSpYearIdx = 0;

    spYearSelect.innerHTML = sponsorsByYearState.map((y, i) => `<option value="${i}" ${i === selectedSpYearIdx ? "selected" : ""}>${escAttr(y.label || y.year + " 賽季")}</option>`).join("");
    const curYearObj = sponsorsByYearState[selectedSpYearIdx];
    const totalItems = (curYearObj.tiers || []).reduce((acc, t) => acc + (t.items || []).filter((it) => !it.isRecruitingSlot).length, 0);
    spYearCount.textContent = `本年度共 ${totalItems} 家正式夥伴`;
    spListHeading.textContent = `${curYearObj.label || curYearObj.year + " 賽季"} 現有夥伴名單`;

    const tierNames = (curYearObj.tiers || []).map((t) => t.tierName);
    const allTierOptions = Array.from(new Set([...tierNames, "教育指導與主辦單位", `${curYearObj.year} 企業與技術贊助夥伴`, "企業公益、基金會與地方社團支持"]));
    spTierSelect.innerHTML = allTierOptions.map((tn) => `<option value="${escAttr(tn)}">${escAttr(tn)}</option>`).join("");
    const corpOpt = allTierOptions.find((tn) => tn.includes("企業") || tn.includes("科技"));
    if (corpOpt) spTierSelect.value = corpOpt;

    spTiersContainer.innerHTML = (curYearObj.tiers || []).map((tier, tIdx) => `
      <div class="space-y-2.5">
        <div class="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <h4 class="text-sm font-extrabold text-slate-900">${escAttr(tier.tierName)}</h4>
          <span class="text-[11px] font-mono-tech text-slate-400">${(tier.items || []).length} 項</span>
        </div>
        <div class="space-y-2">
          ${(tier.items || []).map((item, iIdx) => {
            const repoKey = item.logoUrl && item.logoUrl.startsWith("./") ? item.logoUrl.slice(2) : "";
            const staged = repoKey ? pendingBinaryUploads.get(repoKey) : null;
            const logoSrc = staged ? staged.previewDataUrl : (item.logoUrl ? resolvePreviewPath(item.logoUrl) : "");
            return `
              <div class="rounded-xl border ${item.isRecruitingSlot ? "border-dashed border-amber-300 bg-amber-50/40" : "border-slate-200 bg-slate-50/70"} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-16 h-11 rounded-lg bg-[#16161d] border border-slate-300 flex items-center justify-center shrink-0 overflow-hidden p-1">
                    ${logoSrc ? `<img src="${escAttr(logoSrc)}" alt="${escAttr(item.name)}" class="max-w-full max-h-full object-contain bg-white/95 rounded px-1 py-0.5" />` : `<span class="text-[10px] text-amber-300 font-bold text-center">${item.isRecruitingSlot ? "招商卡" : "無Logo"}</span>`}
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold text-slate-900 truncate">${escAttr(item.name)}</div>
                    <div class="text-[11px] text-slate-500 truncate">${escAttr(item.category || "")}${staged ? ' <span class="text-emerald-600 font-bold">（新 Logo 待發布）</span>' : ""}</div>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${!item.isRecruitingSlot ? `<button type="button" data-sp-upload-logo="${tIdx}:${iIdx}" class="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-blue-700 font-bold text-xs"><i class="fa-solid fa-image mr-1"></i>${item.logoUrl ? "更換 Logo" : "上傳 Logo"}</button>` : ""}
                  <button type="button" data-sp-del="${tIdx}:${iIdx}" class="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs"><i class="fa-solid fa-trash"></i></button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `).join("");

    spTiersContainer.querySelectorAll("img").forEach((imgEl) => {
      if (imgEl.complete && imgEl.naturalWidth > 0) applyStudioLogoPreviewContrast(imgEl);
      else imgEl.addEventListener("load", () => applyStudioLogoPreviewContrast(imgEl), { once: true });
    });

    spTiersContainer.querySelectorAll("[data-sp-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [tIdx, iIdx] = btn.dataset.spDel.split(":").map(Number);
        sponsorsByYearState[selectedSpYearIdx].tiers[tIdx].items.splice(iIdx, 1);
        renderSponsorsManager();
      });
    });
    spTiersContainer.querySelectorAll("[data-sp-upload-logo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [tIdx, iIdx] = btn.dataset.spUploadLogo.split(":").map(Number);
        quickLogoTarget = { tIdx, iIdx };
        spQuickLogoInput.value = "";
        spQuickLogoInput.click();
      });
    });
  }

  spQuickLogoInput.addEventListener("change", async () => {
    const file = spQuickLogoInput.files?.[0];
    if (!file || !quickLogoTarget) return;
    const { tIdx, iIdx } = quickLogoTarget;
    const curYearObj = sponsorsByYearState[selectedSpYearIdx];
    const targetItem = curYearObj.tiers[tIdx].items[iIdx];
    sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
    sponsorsSaveStatus.classList.remove("hidden");
    sponsorsSaveStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在為「<strong>${escAttr(targetItem.name)}</strong>」轉檔並裁切留白...`;
    try {
      const res = await resizeLogoPreserveTransparency(file);
      targetItem.logoUrl = await stageSponsorLogo(curYearObj.year, targetItem.nameEn || targetItem.name, res);
      renderSponsorsManager();
      sponsorsSaveStatus.innerHTML = `<i class="fa-solid fa-image mr-1.5"></i>已為「<strong>${escAttr(targetItem.name)}</strong>」轉好網頁透明 PNG Logo（${res.width}×${res.height}px・${res.sizeKB} KB）！請點上方「<strong>一鍵發布到正式官網</strong>」一次寫入。`;
    } catch (err) {
      sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      sponsorsSaveStatus.textContent = "Logo 轉檔失敗：" + err.message;
    }
  });

  spYearSelect.addEventListener("change", () => { selectedSpYearIdx = Number(spYearSelect.value) || 0; renderSponsorsManager(); });
  document.getElementById("sp-add-year-btn").addEventListener("click", () => {
    const yr = String(spNewYearInput.value || "").replace(/[^0-9]/g, "");
    if (!yr || yr.length !== 4) { alert("請輸入 4 位數西元年份（例如 2028）"); return; }
    const existing = sponsorsByYearState.findIndex((y) => y.year === yr);
    if (existing !== -1) { selectedSpYearIdx = existing; renderSponsorsManager(); return; }
    sponsorsByYearState.forEach((y) => { y.label = `${y.year} 賽季`; y.recruiting = false; });
    sponsorsByYearState.unshift({
      year: yr,
      label: `${yr} 賽季（最新）`,
      statusNote: `${yr} 新賽季現正開放企業技術合作、設備加工與經費贊助洽詢`,
      recruiting: true,
      tiers: [
        {
          tierName: "教育指導與主辦單位",
          tierNameEn: "Educational Guidance & Host",
          items: [
            { name: "新北市政府教育局", nameEn: "New Taipei City Education Dept.", category: "教育指導單位", url: "https://www.ntpc.edu.tw/", logoUrl: "" },
            { name: "新北市立安康高級中學", nameEn: "An Kang High School", category: "主辦學校與人才中心基地", url: "https://www.akhs.ntpc.edu.tw/", logoUrl: "" }
          ]
        },
        {
          tierName: `${yr} 企業與技術贊助夥伴`,
          tierNameEn: `${yr} Corporate & Technology Partners`,
          items: [{ name: `誠摯邀請成為 ${yr} 賽季贊助夥伴`, nameEn: `Become Our ${yr} Season Sponsor`, category: "冠名夥伴・機身曝光・夢想支持熱烈招募中", url: "#sponsor-contact-box", logoUrl: "", isRecruitingSlot: true }]
        }
      ]
    });
    spNewYearInput.value = "";
    selectedSpYearIdx = 0;
    renderSponsorsManager();
  });

  spAddForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(spAddForm);
    const curYearObj = sponsorsByYearState[selectedSpYearIdx];
    const tierName = String(fd.get("tierName") || "企業與技術贊助夥伴").trim();
    const name = String(fd.get("name") || "").trim();
    const nameEn = String(fd.get("nameEn") || "").trim();
    const category = String(fd.get("category") || "企業贊助夥伴").trim();
    const url = String(fd.get("url") || "#").trim() || "#";
    if (!name) return;

    let logoUrl = "";
    if (pendingNewLogo) {
      try { logoUrl = await stageSponsorLogo(curYearObj.year, nameEn || name, pendingNewLogo); }
      catch (err) { alert("Logo 準備失敗：" + err.message); return; }
    }

    let tierObj = curYearObj.tiers.find((t) => t.tierName === tierName);
    if (!tierObj) { tierObj = { tierName, tierNameEn: "", items: [] }; curYearObj.tiers.push(tierObj); }
    const slotIdx = tierObj.items.findIndex((it) => it.isRecruitingSlot);
    const newItem = { name, nameEn, category, url, logoUrl };
    if (slotIdx !== -1) tierObj.items.splice(slotIdx, 0, newItem); else tierObj.items.push(newItem);

    spAddForm.reset();
    clearNewSponsorLogo();
    renderSponsorsManager();
    sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
    sponsorsSaveStatus.classList.remove("hidden");
    sponsorsSaveStatus.innerHTML = `<i class="fa-solid fa-circle-info mr-1.5"></i>已將「<strong>${escAttr(name)}</strong>」加入 ${escAttr(curYearObj.year)} 年度名單！請點擊上方「<strong>一鍵發布到正式官網</strong>」。`;
  });

  document.getElementById("sponsors-copy-btn").addEventListener("click", () => {
    navigator.clipboard.writeText("byYear: " + JSON.stringify(sponsorsByYearState, null, 2) + ",");
  });

  sponsorsSaveBtn.addEventListener("click", async () => {
    sponsorsSaveBtn.disabled = true;
    sponsorsSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在上傳 Logo 並發布...';
    try {
      if (ghConnected) {
        const extraFiles = [];
        for (const [p, v] of pendingBinaryUploads.entries()) {
          if (p.startsWith("assets/images/sponsors/")) extraFiles.push({ path: p, base64: v.base64 });
        }
        const res = await publishSiteDataUpdate(
          "Update annual sponsors & logos via Pit Crew Studio",
          (code) => replaceBlock(code, /\r?\n    byYear:\s*\[/, "[", "]", sponsorsByYearState, "    "),
          extraFiles
        );
        extraFiles.forEach((f) => pendingBinaryUploads.delete(f.path));
        renderSponsorsManager();
        sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
        sponsorsSaveStatus.classList.remove("hidden");
        sponsorsSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#sponsors", `已更新 ${sponsorsByYearState.length} 個年度名單${extraFiles.length ? `（含 ${extraFiles.length} 張新 Logo）` : ""}。`);
      } else if (localApiReady) {
        const resp = await fetch("/api/update-sponsors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ byYear: sponsorsByYearState }) });
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || "本機儲存失敗");
        sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
        sponsorsSaveStatus.classList.remove("hidden");
        sponsorsSaveStatus.innerHTML = `<i class="fa-solid fa-circle-check mr-1.5"></i>已本機更新 ${data.yearCount} 個年度贊助名單！`;
      } else {
        throw new Error("請先在頁面上方輸入「幹部授權金鑰」並按「驗證金鑰並連線」");
      }
    } catch (err) {
      sponsorsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      sponsorsSaveStatus.classList.remove("hidden");
      sponsorsSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      sponsorsSaveBtn.disabled = false;
      sponsorsSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網';
    }
  });

  // =========================================================================
  // PANEL 4: OUTREACH 推廣活動管理（完整支援新增 + 現有項目全欄位與照片編輯）
  // =========================================================================
  let eventsState = [];
  let pendingEventPhotos = []; // [{ dataUrl, sizeKB, label }]
  let editingEventIdx = null;
  let editPhotoTargetIdx = null;
  const EV_CATEGORIES = ["科普推廣", "創客展覽", "夏令營", "隊伍培訓", "聯合培訓", "領航總籌", "國際交流", "技術發表", "公益志工", "公益互動", "榮耀授旗", "廣播專訪", "媒體合作", "社團授證", "文化跨界展覽"];

  const evAddForm = document.getElementById("ev-add-form");
  const evPhotosInput = document.getElementById("ev-photos-input");
  const evPhotosPreview = document.getElementById("ev-photos-preview");
  const evListHeading = document.getElementById("ev-list-heading");
  const evListContainer = document.getElementById("ev-list-container");
  const evEditPhotoInput = document.getElementById("ev-edit-photo-input");
  const eventsSaveBtn = document.getElementById("events-save-btn");
  const eventsSaveStatus = document.getElementById("events-save-status");

  evPhotosInput.addEventListener("change", async () => {
    pendingEventPhotos = [];
    evPhotosPreview.innerHTML = "";
    const files = Array.from(evPhotosInput.files || []).slice(0, 2);
    for (const f of files) {
      try {
        const res = await compressPhotoToJpeg(f, 1200, 220);
        pendingEventPhotos.push({ ...res, label: f.name.replace(/\.[^.]+$/, "") });
      } catch (err) { alert("照片壓縮失敗：" + err.message); }
    }
    evPhotosPreview.innerHTML = pendingEventPhotos.map((p, i) => `
      <div class="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
        <img src="${p.dataUrl}" class="w-full h-24 object-cover" />
        <div class="text-[10px] px-2 py-1 text-emerald-700 font-bold">圖 ${i + 1}：${p.sizeKB} KB</div>
      </div>
    `).join("");
  });

  evEditPhotoInput.addEventListener("change", async () => {
    const file = evEditPhotoInput.files?.[0];
    if (!file || editPhotoTargetIdx === null) return;
    const ev = eventsState[editPhotoTargetIdx];
    if (!ev) return;
    try {
      const res = await compressPhotoToJpeg(file, 1200, 220);
      const repoPath = `assets/images/events/ev-${String(ev.date || "event").replace(/[^0-9-]/g, "")}-${Date.now().toString(36)}.jpg`;
      pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(res.dataUrl), previewDataUrl: res.dataUrl });
      if (!Array.isArray(ev.images)) ev.images = [];
      if (ev.images.length >= 2) ev.images.shift();
      ev.images.push({ label: ev.title || "活動現場照", url: `./${repoPath}` });
      renderEventsManager();
      eventsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
      eventsSaveStatus.classList.remove("hidden");
      eventsSaveStatus.innerHTML = `<i class="fa-solid fa-image mr-1.5"></i>已為「<strong>${escAttr(ev.title)}</strong>」加上壓縮實拍照片（${res.sizeKB} KB）！請記得按上方「<strong>一鍵發布到正式官網</strong>」。`;
    } catch (err) {
      alert("照片處理失敗：" + err.message);
    } finally {
      evEditPhotoInput.value = "";
    }
  });

  function renderEventsManager() {
    evListHeading.textContent = `現有推廣實績清單（共 ${eventsState.length} 筆）`;
    evListContainer.innerHTML = eventsState.map((ev, idx) => {
      const isEditing = editingEventIdx === idx;
      const imgs = Array.isArray(ev.images) ? ev.images.filter((im) => im && im.url) : [];
      const catOpts = Array.from(new Set([...EV_CATEGORIES, ev.category || "科普推廣"]));

      if (isEditing) {
        return `
          <div class="rounded-xl border-2 border-blue-500 bg-blue-50/30 p-4 space-y-3 shadow-sm">
            <div class="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/70">
              <span class="text-xs font-extrabold text-blue-700"><i class="fa-solid fa-pen-to-square mr-1"></i>正在編輯第 ${idx + 1} 筆活動</span>
              <button type="button" data-ev-done="${idx}" class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition">
                <i class="fa-solid fa-check mr-1"></i>完成此筆編輯（收合）
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">日期（YYYY-MM）</label>
                <input data-ev-field="date" data-ev-idx="${idx}" value="${escAttr(ev.date)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech font-bold" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">活動分類</label>
                <select data-ev-field="category" data-ev-idx="${idx}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold">
                  ${catOpts.map((c) => `<option value="${escAttr(c)}" ${c === ev.category ? "selected" : ""}>${escAttr(c)}</option>`).join("")}
                </select>
              </div>
              <div class="flex items-end pb-1.5">
                <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" data-ev-highlight="${idx}" ${ev.highlight ? "checked" : ""} class="w-4 h-4 rounded text-blue-600" />
                  <span>重點里程碑 ★</span>
                </label>
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">活動標題</label>
              <input data-ev-field="title" data-ev-idx="${idx}" value="${escAttr(ev.title)}" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">活動簡介</label>
              <textarea data-ev-field="summary" data-ev-idx="${idx}" rows="3" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-700">${escAttr(ev.summary)}</textarea>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">專屬貼文／新聞連結（選填）</label>
                <input data-ev-field="linkUrl" data-ev-idx="${idx}" value="${escAttr(ev.linkUrl || "")}" placeholder="https://..." class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">連結按鈕文字（選填）</label>
                <input data-ev-field="linkLabel" data-ev-idx="${idx}" value="${escAttr(ev.linkLabel || "")}" placeholder="例：查看新聞報導" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <!-- 活動照片管理 -->
            <div class="pt-2 border-t border-blue-200/60 space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-700">活動現場照片（${imgs.length} / 2 張）</span>
                <button type="button" data-ev-add-photo="${idx}" class="px-2.5 py-1 rounded-lg bg-white border border-blue-300 hover:bg-blue-50 text-blue-700 font-bold text-xs transition">
                  <i class="fa-solid fa-image mr-1"></i>＋ 上傳實拍照片（自動壓縮）
                </button>
              </div>
              ${imgs.length ? `
                <div class="grid grid-cols-2 gap-2">
                  ${imgs.map((im, imgIdx) => {
                    const key = im.url.startsWith("./") ? im.url.slice(2) : "";
                    const staged = key ? pendingBinaryUploads.get(key) : null;
                    const src = staged ? staged.previewDataUrl : resolvePreviewPath(im.url);
                    return `
                      <div class="relative rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <img src="${escAttr(src)}" class="w-full h-24 object-cover" />
                        <button type="button" data-ev-del-photo="${idx}:${imgIdx}" title="移除此照片"
                          class="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10px] flex items-center justify-center shadow">
                          <i class="fa-solid fa-xmark"></i>
                        </button>
                      </div>
                    `;
                  }).join("")}
                </div>
              ` : '<p class="text-[11px] text-slate-400">目前無附圖（純文字呈現，可點擊右側按鈕補上傳現場照片）。</p>'}
            </div>
          </div>
        `;
      }

      return `
        <div class="rounded-xl border ${ev.highlight ? "border-l-4 border-l-amber-400 border-slate-200" : "border-slate-200"} bg-slate-50/70 p-3.5 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-mono-tech text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-300">${escAttr(ev.date)}</span>
              <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">${escAttr(ev.category)}</span>
              ${ev.highlight ? '<span class="text-[10px] font-bold text-amber-700">★ 重點</span>' : ""}
              ${imgs.length ? `<span class="text-[10px] font-bold text-emerald-700"><i class="fa-solid fa-image mr-0.5"></i>${imgs.length} 張圖</span>` : ""}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-ev-edit="${idx}" class="px-2.5 py-1 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 font-bold text-xs transition">
                <i class="fa-solid fa-pen-to-square mr-1"></i>編輯
              </button>
              <button type="button" data-ev-move="up" data-ev-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="上移" class="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" data-ev-move="down" data-ev-idx="${idx}" ${idx === eventsState.length - 1 ? "disabled" : ""} title="下移" class="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" data-ev-del="${idx}" title="刪除" class="px-2 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 text-xs"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
          <div class="text-sm font-extrabold text-slate-900 leading-snug">${escAttr(ev.title)}</div>
          <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${escAttr(ev.summary)}</p>
        </div>
      `;
    }).join("");

    evListContainer.querySelectorAll("[data-ev-edit]").forEach((btn) => {
      btn.addEventListener("click", () => { editingEventIdx = Number(btn.dataset.evEdit); renderEventsManager(); });
    });
    evListContainer.querySelectorAll("[data-ev-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingEventIdx = null;
        renderEventsManager();
        eventsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
        eventsSaveStatus.classList.remove("hidden");
        eventsSaveStatus.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5"></i>已暫存該筆活動修改！全部編輯完請點上方「<strong>一鍵發布到正式官網</strong>」同步上線。';
      });
    });
    evListContainer.querySelectorAll("[data-ev-field]").forEach((el) => {
      const handler = () => {
        const i = Number(el.dataset.evIdx);
        const f = el.dataset.evField;
        eventsState[i][f] = el.value;
        if (f === "date") {
          const yr = String(el.value || "").trim().slice(0, 4);
          if (/^\d{4}$/.test(yr)) eventsState[i].year = yr;
        }
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });
    evListContainer.querySelectorAll("[data-ev-highlight]").forEach((chk) => {
      chk.addEventListener("change", () => { eventsState[Number(chk.dataset.evHighlight)].highlight = chk.checked; });
    });
    evListContainer.querySelectorAll("[data-ev-add-photo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editPhotoTargetIdx = Number(btn.dataset.evAddPhoto);
        evEditPhotoInput.click();
      });
    });
    evListContainer.querySelectorAll("[data-ev-del-photo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [evIdx, imgIdx] = btn.dataset.evDelPhoto.split(":").map(Number);
        if (Array.isArray(eventsState[evIdx]?.images)) {
          eventsState[evIdx].images.splice(imgIdx, 1);
          renderEventsManager();
        }
      });
    });
    evListContainer.querySelectorAll("[data-ev-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.evIdx);
        const swap = btn.dataset.evMove === "up" ? i - 1 : i + 1;
        if (swap < 0 || swap >= eventsState.length) return;
        [eventsState[i], eventsState[swap]] = [eventsState[swap], eventsState[i]];
        if (editingEventIdx === i) editingEventIdx = swap;
        else if (editingEventIdx === swap) editingEventIdx = i;
        renderEventsManager();
      });
    });
    evListContainer.querySelectorAll("[data-ev-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.evDel);
        eventsState.splice(i, 1);
        if (editingEventIdx === i) editingEventIdx = null;
        else if (editingEventIdx !== null && editingEventIdx > i) editingEventIdx--;
        renderEventsManager();
      });
    });
  }

  evAddForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(evAddForm);
    const date = String(fd.get("date") || "").trim();
    const year = date.slice(0, 4) || String(new Date().getFullYear());
    const title = String(fd.get("title") || "").trim();
    const summary = String(fd.get("summary") || "").trim();
    const category = String(fd.get("category") || "科普推廣").trim();
    const linkUrl = String(fd.get("linkUrl") || "").trim();
    const highlight = Boolean(fd.get("highlight"));
    if (!title) return;

    const images = pendingEventPhotos.map((p, i) => {
      const repoPath = `assets/images/events/ev-${date.replace(/[^0-9-]/g, "")}-${Date.now().toString(36)}-${i + 1}.jpg`;
      pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(p.dataUrl), previewDataUrl: p.dataUrl });
      return { label: title, url: `./${repoPath}` };
    });

    eventsState.unshift({
      date, year, category, highlight, title, summary, images,
      linkUrl: linkUrl || "",
      linkLabel: linkUrl ? "查看活動紀錄" : ""
    });

    evAddForm.reset();
    pendingEventPhotos = [];
    evPhotosPreview.innerHTML = "";
    renderEventsManager();
    eventsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
    eventsSaveStatus.classList.remove("hidden");
    eventsSaveStatus.innerHTML = `<i class="fa-solid fa-circle-info mr-1.5"></i>已新增「<strong>${escAttr(title)}</strong>」到清單頂部！請點上方「<strong>一鍵發布到正式官網</strong>」。`;
  });

  document.getElementById("events-copy-btn").addEventListener("click", () => {
    navigator.clipboard.writeText("events: " + JSON.stringify(eventsState, null, 2) + ",");
  });

  eventsSaveBtn.addEventListener("click", async () => {
    eventsSaveBtn.disabled = true;
    eventsSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在驗證並發布...';
    try {
      const extraFiles = [];
      for (const [p, v] of pendingBinaryUploads.entries()) {
        if (p.startsWith("assets/images/events/")) extraFiles.push({ path: p, base64: v.base64 });
      }
      const res = await publishSiteDataUpdate(
        `Update outreach events (${eventsState.length} items) via Pit Crew Studio`,
        (code) => replaceBlock(code, /\r?\n  events:\s*\[/, "[", "]", eventsState, "  "),
        extraFiles
      );
      extraFiles.forEach((f) => pendingBinaryUploads.delete(f.path));
      eventsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
      eventsSaveStatus.classList.remove("hidden");
      eventsSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#outreach", `共 ${eventsState.length} 筆推廣實績。`);
    } catch (err) {
      eventsSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      eventsSaveStatus.classList.remove("hidden");
      eventsSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      eventsSaveBtn.disabled = false;
      eventsSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網';
    }
  });

  // =========================================================================
  // PANEL 5: QUICK SETTINGS 常用設定快改（NEW！）
  // =========================================================================
  const qsVideoUrl = document.getElementById("qs-video-url");
  const qsVideoTitle = document.getElementById("qs-video-title");
  const qsSponsorPacket = document.getElementById("qs-sponsor-packet");
  const qsCsrPacket = document.getElementById("qs-csr-packet");
  const qsTotalBudget = document.getElementById("qs-total-budget");
  const qsShortfall = document.getElementById("qs-shortfall");
  const qsShortfallNote = document.getElementById("qs-shortfall-note");
  const qsDeadline = document.getElementById("qs-deadline");
  const qsJoinOpen = document.getElementById("qs-join-open");
  const qsJoinFormUrl = document.getElementById("qs-join-form-url");
  const qsJoinClosedTitle = document.getElementById("qs-join-closed-title");
  const quickSaveBtn = document.getElementById("quick-save-btn");
  const quickSaveStatus = document.getElementById("quick-save-status");

  function loadQuickSettings() {
    if (!SITE_DATA) return;
    const fv = SITE_DATA.site.featuredVideo || {};
    const ct = SITE_DATA.site.contact || {};
    const fr = (SITE_DATA.sponsors && SITE_DATA.sponsors.fundraising2027) || {};
    const jn = SITE_DATA.join || {};

    qsVideoUrl.value = fv.watchUrl || fv.embedUrl || "";
    qsVideoTitle.value = fv.title || "";
    qsSponsorPacket.value = ct.sponsorPacketUrl || "";
    qsCsrPacket.value = ct.csrProposalPdfUrl || "";
    qsTotalBudget.value = fr.totalBudget || "";
    qsShortfall.value = fr.shortfall || "";
    qsShortfallNote.value = fr.shortfallNote || "";
    qsDeadline.value = fr.deadline || "";
    qsJoinOpen.checked = Boolean(jn.isRecruitingOpen);
    qsJoinFormUrl.value = ct.joinFormUrl || "";
    qsJoinClosedTitle.value = jn.closedNoticeTitle || "";
  }

  quickSaveBtn.addEventListener("click", async () => {
    quickSaveBtn.disabled = true;
    quickSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在發布設定...';
    try {
      const yt = parseYoutubeUrls(qsVideoUrl.value);
      const res = await publishSiteDataUpdate("Update quick settings (video/fundraising/recruitment) via Pit Crew Studio", (code) => {
        const cur = validateSiteDataCode(code);
        const nextVideo = Object.assign({}, cur.site.featuredVideo || {}, {
          title: qsVideoTitle.value.trim() || (cur.site.featuredVideo?.title || ""),
          embedUrl: yt.embedUrl,
          watchUrl: yt.watchUrl
        });
        const nextContact = Object.assign({}, cur.site.contact || {}, {
          sponsorPacketUrl: qsSponsorPacket.value.trim(),
          csrProposalPdfUrl: qsCsrPacket.value.trim(),
          joinFormUrl: qsJoinFormUrl.value.trim()
        });
        const nextFund = Object.assign({}, cur.sponsors.fundraising2027 || {}, {
          totalBudget: qsTotalBudget.value.trim(),
          shortfall: qsShortfall.value.trim(),
          shortfallNote: qsShortfallNote.value.trim(),
          deadline: qsDeadline.value.trim()
        });

        let updated = replaceBlock(code, /\r?\n    featuredVideo:\s*\{/, "{", "}", nextVideo, "    ");
        updated = replaceBlock(updated, /\r?\n    contact:\s*\{/, "{", "}", nextContact, "    ");
        updated = replaceBlock(updated, /\r?\n    fundraising2027:\s*\{/, "{", "}", nextFund, "    ");
        updated = updated.replace(/isRecruitingOpen:\s*(true|false)/, `isRecruitingOpen: ${qsJoinOpen.checked ? "true" : "false"}`);
        updated = updated.replace(/closedNoticeTitle:\s*"[^"]*"/, `closedNoticeTitle: "${escapeJsString(qsJoinClosedTitle.value.trim())}"`);
        // Also sync first season's YouTube embed URL if set
        if (yt.embedUrl) {
          updated = updated.replace(/youtubeEmbedUrl:\s*"[^"]*"/, `youtubeEmbedUrl: "${escapeJsString(yt.embedUrl)}"`);
        }
        return updated;
      });
      quickSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
      quickSaveStatus.classList.remove("hidden");
      quickSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#home", "常用設定已全部更新！");
    } catch (err) {
      quickSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      quickSaveStatus.classList.remove("hidden");
      quickSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      quickSaveBtn.disabled = false;
      quickSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布常用設定';
    }
  });

  // =========================================================================
  // PANEL 6: SEASONS MANAGER 歷年賽季專頁管理（支援新增 + 舊賽季完整編輯與補照片）
  // =========================================================================
  let seasonsState = [];
  let editingSeasonIdx = null;
  let seasonPhotoTarget = null; // { idx, field: "heroImage" | "galleryImage" }
  let pendingNewSeasonHero = null;

  const seasonForm = document.getElementById("season-form");
  const seasonHeroFile = document.getElementById("season-hero-file");
  const seasonHeroInfo = document.getElementById("season-hero-info");
  const seasonsListHeading = document.getElementById("seasons-list-heading");
  const seasonsListContainer = document.getElementById("seasons-list-container");
  const seasonEditPhotoInput = document.getElementById("season-edit-photo-input");
  const seasonsSaveBtn = document.getElementById("seasons-save-btn");
  const seasonSaveStatus = document.getElementById("season-save-status");

  function splitLines(v) {
    return String(v || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }

  seasonHeroFile.addEventListener("change", async () => {
    const f = seasonHeroFile.files?.[0];
    if (!f) return;
    try {
      pendingNewSeasonHero = await compressPhotoToJpeg(f, 1400, 250);
      seasonHeroInfo.classList.remove("hidden");
      seasonHeroInfo.textContent = `已壓縮賽季代表照：${pendingNewSeasonHero.width}×${pendingNewSeasonHero.height}px（${pendingNewSeasonHero.sizeKB} KB）`;
    } catch (err) { alert("照片壓縮失敗：" + err.message); }
  });

  seasonEditPhotoInput.addEventListener("change", async () => {
    const f = seasonEditPhotoInput.files?.[0];
    if (!f || !seasonPhotoTarget) return;
    const { idx, field } = seasonPhotoTarget;
    const s = seasonsState[idx];
    if (!s) return;
    try {
      const res = await compressPhotoToJpeg(f, 1400, 250);
      const yrSlug = slugify(s.year || "season");
      const suffix = field === "galleryImage" ? "-gallery" : "";
      const repoPath = `assets/images/season-${yrSlug}${suffix}.jpg`;
      pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(res.dataUrl), previewDataUrl: res.dataUrl });
      s[field] = `./${repoPath}`;
      renderSeasonsManager();
      seasonSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
      seasonSaveStatus.classList.remove("hidden");
      seasonSaveStatus.innerHTML = `<i class="fa-solid fa-image mr-1.5"></i>已為「<strong>${escAttr(s.year)} ${escAttr(s.gameName)}</strong>」準備好${field === "galleryImage" ? "實況代表照" : "機器人主照"}（${res.sizeKB} KB）！請點上方「<strong>一鍵發布到正式官網</strong>」。`;
    } catch (err) {
      alert("照片處理失敗：" + err.message);
    } finally {
      seasonEditPhotoInput.value = "";
    }
  });

  function resolveSeasonPreviewImg(relPath) {
    if (!relPath) return "";
    const key = relPath.startsWith("./") ? relPath.slice(2) : "";
    const staged = key ? pendingBinaryUploads.get(key) : null;
    return staged ? staged.previewDataUrl : resolvePreviewPath(relPath);
  }

  function renderSeasonsManager() {
    if (!seasonsListContainer) return;
    seasonsListHeading.textContent = `現有歷年賽季專頁清單（共 ${seasonsState.length} 季）`;

    seasonsListContainer.innerHTML = seasonsState.map((s, idx) => {
      const isEditing = editingSeasonIdx === idx;
      const heroSrc = resolveSeasonPreviewImg(s.heroImage);
      const galSrc = resolveSeasonPreviewImg(s.galleryImage);
      const hasVideo = Boolean(s.media && s.media.youtubeEmbedUrl);
      const specs = s.specs || { mechanical: [], electrical: [], programming: [] };
      const media = s.media || { youtubeEmbedUrl: "", youtubeChannelUrl: "https://www.youtube.com/@FRCTeam-7632", githubUrl: "https://github.com/team7632", cadUrl: "", notebookSummary: "" };
      const results = Array.isArray(s.results) ? s.results : [];

      if (isEditing) {
        return `
          <div class="rounded-xl border-2 border-blue-500 bg-blue-50/30 p-4 space-y-4 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-200/70">
              <span class="text-xs font-extrabold text-blue-700"><i class="fa-solid fa-pen-to-square mr-1"></i>正在編輯 ${escAttr(s.year)} 賽季（${escAttr(s.gameName)}）</span>
              <button type="button" data-se-done="${idx}" class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition">
                <i class="fa-solid fa-check mr-1"></i>完成此季編輯（收合）
              </button>
            </div>

            <!-- 基本資訊 -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">年份</label><input data-se-field="year" data-se-idx="${idx}" value="${escAttr(s.year)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech font-bold" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">賽季主題</label><input data-se-field="gameName" data-se-idx="${idx}" value="${escAttr(s.gameName)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">機型代號</label><input data-se-field="robotName" data-se-idx="${idx}" value="${escAttr(s.robotName)}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">狀態標籤</label><input data-se-field="status" data-se-idx="${idx}" value="${escAttr(s.status)}" placeholder="最新賽季／歷屆賽季" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" /></div>
            </div>

            <div><label class="block text-[11px] font-bold text-slate-600 mb-1">卡片一句話亮點（Tagline）</label><input data-se-field="tagline" data-se-idx="${idx}" value="${escAttr(s.tagline)}" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold" /></div>
            <div><label class="block text-[11px] font-bold text-slate-600 mb-1">賽季完整摘要（Summary）</label><textarea data-se-field="summary" data-se-idx="${idx}" rows="3" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">${escAttr(s.summary)}</textarea></div>
            <div><label class="block text-[11px] font-bold text-slate-600 mb-1">本季賽制簡介（The Game）</label><textarea data-se-field="gameOverview" data-se-idx="${idx}" rows="2" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">${escAttr(s.gameOverview || "")}</textarea></div>

            <!-- 機器人主照 & 賽季實況照 -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-blue-200/60">
              <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-extrabold text-slate-700">機器人代表主照（卡片封面）</span>
                  <div class="flex gap-1">
                    <button type="button" data-se-upload="${idx}:heroImage" class="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px]"><i class="fa-solid fa-image mr-1"></i>${heroSrc ? "更換" : "上傳"}</button>
                    ${heroSrc ? `<button type="button" data-se-clearimg="${idx}:heroImage" class="px-2 py-1 rounded bg-rose-50 text-rose-700 text-[11px]">移除</button>` : ""}
                  </div>
                </div>
                ${heroSrc ? `<img src="${escAttr(heroSrc)}" class="w-full h-28 object-cover rounded-lg border border-slate-200" />` : '<div class="h-20 rounded-lg bg-slate-900 text-amber-300/70 text-[11px] flex items-center justify-center font-mono-tech">尚無照片（顯示黑金工程格紋底）</div>'}
              </div>
              <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-extrabold text-slate-700">賽季實況照（專頁底圖／圖庫）</span>
                  <div class="flex gap-1">
                    <button type="button" data-se-upload="${idx}:galleryImage" class="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px]"><i class="fa-solid fa-image mr-1"></i>${galSrc ? "更換" : "上傳"}</button>
                    ${galSrc ? `<button type="button" data-se-clearimg="${idx}:galleryImage" class="px-2 py-1 rounded bg-rose-50 text-rose-700 text-[11px]">移除</button>` : ""}
                  </div>
                </div>
                ${galSrc ? `<img src="${escAttr(galSrc)}" class="w-full h-28 object-cover rounded-lg border border-slate-200" />` : '<div class="h-20 rounded-lg bg-slate-100 text-slate-400 text-[11px] flex items-center justify-center">選填：上傳頒獎／團隊實況照</div>'}
                <input data-se-field="galleryCaption" data-se-idx="${idx}" value="${escAttr(s.galleryCaption || "")}" placeholder="實況照圖說（選填）" class="w-full rounded border border-slate-200 px-2 py-1 text-[11px]" />
              </div>
            </div>

            <!-- 影音與連結 -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-blue-200/60">
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">YouTube 精華影片（貼一般連結自動轉嵌入）</label><input data-se-media="youtubeEmbedUrl" data-se-idx="${idx}" value="${escAttr(media.youtubeEmbedUrl || "")}" placeholder="https://youtu.be/..." class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">GitHub 程式碼庫網址</label><input data-se-media="githubUrl" data-se-idx="${idx}" value="${escAttr(media.githubUrl || "")}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">TBA 官方戰績網址</label><input data-se-field="tbaSeasonUrl" data-se-idx="${idx}" value="${escAttr(s.tbaSeasonUrl || "")}" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" /></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">Tech Binder 技術手冊 PDF 連結（選填）</label><input data-se-field="techBinderUrl" data-se-idx="${idx}" value="${escAttr(s.techBinderUrl || "")}" placeholder="https://..." class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-tech" /></div>
            </div>
            <div><label class="block text-[11px] font-bold text-slate-600 mb-1">工程筆記與研發摘要</label><textarea data-se-media="notebookSummary" data-se-idx="${idx}" rows="2" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">${escAttr(media.notebookSummary || "")}</textarea></div>

            <!-- 機構 / 電控 / 程式三欄規格 -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-blue-200/60">
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">機構亮點（每行一點）</label><textarea data-se-spec="mechanical" data-se-idx="${idx}" rows="4" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">${escAttr((specs.mechanical || []).join("\n"))}</textarea></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">電控亮點（每行一點）</label><textarea data-se-spec="electrical" data-se-idx="${idx}" rows="4" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">${escAttr((specs.electrical || []).join("\n"))}</textarea></div>
              <div><label class="block text-[11px] font-bold text-slate-600 mb-1">程式亮點（每行一點）</label><textarea data-se-spec="programming" data-se-idx="${idx}" rows="4" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">${escAttr((specs.programming || []).join("\n"))}</textarea></div>
            </div>

            <!-- 比賽結果與獲獎紀錄 -->
            <div class="space-y-2.5 pt-2 border-t border-blue-200/60">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold text-slate-800"><i class="fa-solid fa-trophy text-amber-500 mr-1"></i>本季比賽結果與獲獎紀錄（${results.length} 場）</span>
                <button type="button" data-se-add-res="${idx}" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"><i class="fa-solid fa-plus mr-1"></i>新增一場賽事</button>
              </div>
              <div class="space-y-2.5">
                ${results.map((res, rIdx) => `
                  <div class="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
                    <div class="flex items-center gap-2">
                      <input data-se-res="event" data-se-idx="${idx}" data-r-idx="${rIdx}" value="${escAttr(res.event)}" placeholder="賽事名稱" class="flex-1 rounded border border-slate-300 px-2 py-1 text-xs font-bold" />
                      <input data-se-res="ranking" data-se-idx="${idx}" data-r-idx="${rIdx}" value="${escAttr(res.ranking)}" placeholder="排名／聯盟紀錄" class="w-44 rounded border border-slate-300 px-2 py-1 text-xs" />
                      <button type="button" data-se-del-res="${idx}:${rIdx}" class="px-2 py-1 rounded bg-rose-50 text-rose-700 text-xs" title="刪除此場賽事"><i class="fa-solid fa-trash"></i></button>
                    </div>
                    ${(res.awards || []).map((aw, aIdx) => `
                      <div class="pl-3 border-l-2 border-amber-300 space-y-1.5">
                        <div class="flex items-center gap-2">
                          <input data-se-aw="name" data-se-idx="${idx}" data-r-idx="${rIdx}" data-a-idx="${aIdx}" value="${escAttr(aw.name)}" placeholder="獎項名稱（或參賽里程碑）" class="flex-1 rounded border border-slate-200 px-2 py-1 text-xs font-semibold" />
                          <label class="inline-flex items-center gap-1 text-[11px] text-slate-600 shrink-0 cursor-pointer">
                            <input type="checkbox" data-se-aw-ms="${idx}:${rIdx}:${aIdx}" ${aw.isMilestone ? "checked" : ""} class="w-3.5 h-3.5 rounded text-blue-600" />
                            <span>非獎項里程碑</span>
                          </label>
                        </div>
                        <textarea data-se-aw="reason" data-se-idx="${idx}" data-r-idx="${rIdx}" data-a-idx="${aIdx}" rows="2" placeholder="獲獎關鍵原因或里程碑說明..." class="w-full rounded border border-slate-200 px-2 py-1 text-xs text-slate-600">${escAttr(aw.reason)}</textarea>
                      </div>
                    `).join("")}
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-20 h-14 rounded-lg bg-slate-900 border border-slate-300 overflow-hidden shrink-0 flex items-center justify-center">
              ${heroSrc ? `<img src="${escAttr(heroSrc)}" class="w-full h-full object-cover" />` : `<span class="font-mono-tech text-xs font-extrabold text-amber-300">${escAttr(s.year)}</span>`}
            </div>
            <div class="min-w-0 space-y-0.5">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono-tech text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-amber-300">${escAttr(s.year)}</span>
                <span class="text-sm font-extrabold text-slate-900 truncate">${escAttr(s.gameName)}</span>
                <span class="font-mono-tech text-[11px] text-slate-500">${escAttr(s.robotName)}</span>
                ${hasVideo ? '<span class="text-[10px] font-bold text-red-600"><i class="fa-brands fa-youtube mr-0.5"></i>影片</span>' : ""}
                ${!heroSrc ? '<span class="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">待補照片</span>' : ""}
              </div>
              <p class="text-xs text-slate-600 truncate">${escAttr(s.tagline || s.summary)}</p>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-se-edit="${idx}" class="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 font-bold text-xs transition">
              <i class="fa-solid fa-pen-to-square mr-1"></i>編輯
            </button>
            <button type="button" data-se-move="up" data-se-idx="${idx}" ${idx === 0 ? "disabled" : ""} class="px-2 py-1.5 rounded border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-up"></i></button>
            <button type="button" data-se-move="down" data-se-idx="${idx}" ${idx === seasonsState.length - 1 ? "disabled" : ""} class="px-2 py-1.5 rounded border border-slate-200 bg-white disabled:opacity-35 text-xs"><i class="fa-solid fa-arrow-down"></i></button>
            <button type="button" data-se-del="${idx}" class="px-2 py-1.5 rounded border border-rose-200 bg-rose-50 text-rose-700 text-xs"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
      `;
    }).join("");

    seasonsListContainer.querySelectorAll("[data-se-edit]").forEach((btn) => {
      btn.addEventListener("click", () => { editingSeasonIdx = Number(btn.dataset.seEdit); renderSeasonsManager(); });
    });
    seasonsListContainer.querySelectorAll("[data-se-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingSeasonIdx = null;
        renderSeasonsManager();
        seasonSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
        seasonSaveStatus.classList.remove("hidden");
        seasonSaveStatus.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5"></i>已暫存該賽季修改！請點上方「<strong>一鍵發布到正式官網</strong>」同步上線。';
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-field]").forEach((el) => {
      el.addEventListener("input", () => { seasonsState[Number(el.dataset.seIdx)][el.dataset.seField] = el.value; });
    });
    seasonsListContainer.querySelectorAll("[data-se-media]").forEach((el) => {
      el.addEventListener("input", () => {
        const s = seasonsState[Number(el.dataset.seIdx)];
        if (!s.media) s.media = { youtubeEmbedUrl: "", youtubeChannelUrl: "https://www.youtube.com/@FRCTeam-7632", githubUrl: "https://github.com/team7632", cadUrl: "", notebookSummary: "" };
        const key = el.dataset.seMedia;
        s.media[key] = key === "youtubeEmbedUrl" ? parseYoutubeUrls(el.value).embedUrl : el.value;
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-spec]").forEach((el) => {
      el.addEventListener("input", () => {
        const s = seasonsState[Number(el.dataset.seIdx)];
        if (!s.specs) s.specs = { mechanical: [], electrical: [], programming: [] };
        s.specs[el.dataset.seSpec] = splitLines(el.value);
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-res]").forEach((el) => {
      el.addEventListener("input", () => {
        seasonsState[Number(el.dataset.seIdx)].results[Number(el.dataset.rIdx)][el.dataset.seRes] = el.value;
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-aw]").forEach((el) => {
      el.addEventListener("input", () => {
        seasonsState[Number(el.dataset.seIdx)].results[Number(el.dataset.rIdx)].awards[Number(el.dataset.aIdx)][el.dataset.seAw] = el.value;
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-aw-ms]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const [sIdx, rIdx, aIdx] = chk.dataset.seAwMs.split(":").map(Number);
        const aw = seasonsState[sIdx].results[rIdx].awards[aIdx];
        if (chk.checked) aw.isMilestone = true;
        else delete aw.isMilestone;
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-add-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = seasonsState[Number(btn.dataset.seAddRes)];
        if (!Array.isArray(s.results)) s.results = [];
        s.results.unshift({ event: `${s.year} 賽事名稱`, ranking: "參賽紀錄", awards: [{ name: "獎項或亮點", reason: "" }] });
        renderSeasonsManager();
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-del-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [sIdx, rIdx] = btn.dataset.seDelRes.split(":").map(Number);
        seasonsState[sIdx].results.splice(rIdx, 1);
        renderSeasonsManager();
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-upload]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [idxStr, field] = btn.dataset.seUpload.split(":");
        seasonPhotoTarget = { idx: Number(idxStr), field };
        seasonEditPhotoInput.click();
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-clearimg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [idxStr, field] = btn.dataset.seClearimg.split(":");
        seasonsState[Number(idxStr)][field] = "";
        renderSeasonsManager();
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.seIdx);
        const swap = btn.dataset.seMove === "up" ? i - 1 : i + 1;
        if (swap < 0 || swap >= seasonsState.length) return;
        [seasonsState[i], seasonsState[swap]] = [seasonsState[swap], seasonsState[i]];
        if (editingSeasonIdx === i) editingSeasonIdx = swap;
        else if (editingSeasonIdx === swap) editingSeasonIdx = i;
        renderSeasonsManager();
      });
    });
    seasonsListContainer.querySelectorAll("[data-se-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.seDel);
        if (!confirm(`確定刪除 ${seasonsState[i].year} 賽季專頁嗎？`)) return;
        seasonsState.splice(i, 1);
        if (editingSeasonIdx === i) editingSeasonIdx = null;
        else if (editingSeasonIdx !== null && editingSeasonIdx > i) editingSeasonIdx--;
        renderSeasonsManager();
      });
    });
  }

  seasonForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(seasonForm);
    const yr = String(fd.get("year") || "2027").trim();
    const evParts = String(fd.get("eventName") || "").split("｜");
    const yt = parseYoutubeUrls(fd.get("youtubeUrl"));
    let heroRelPath = "";
    if (pendingNewSeasonHero) {
      const repoPath = `assets/images/season-${slugify(yr)}.jpg`;
      pendingBinaryUploads.set(repoPath, { base64: dataUrlToBase64(pendingNewSeasonHero.dataUrl), previewDataUrl: pendingNewSeasonHero.dataUrl });
      heroRelPath = `./${repoPath}`;
    }
    const newSeason = {
      year: yr,
      gameName: String(fd.get("gameName") || "NEW SEASON").trim(),
      robotName: String(fd.get("robotName") || `7632-${yr}`).trim(),
      tagline: String(fd.get("summary") || "").trim().slice(0, 56),
      status: "最新賽季",
      heroImage: heroRelPath,
      tbaSeasonUrl: `https://www.thebluealliance.com/team/7632/${yr}`,
      techBinderUrl: "",
      summary: String(fd.get("summary") || "").trim(),
      specs: {
        mechanical: splitLines(fd.get("mech")),
        electrical: splitLines(fd.get("elec")),
        programming: splitLines(fd.get("prog"))
      },
      results: [
        {
          event: (evParts[0] || `${yr} 區域賽`).trim(),
          ranking: (evParts[1] || "參賽完賽").trim(),
          awards: [{ name: String(fd.get("awardName") || "賽事亮點").trim(), reason: String(fd.get("awardReason") || "").trim() }]
        }
      ],
      media: {
        youtubeEmbedUrl: yt.embedUrl,
        youtubeChannelUrl: "https://www.youtube.com/@FRCTeam-7632",
        githubUrl: "https://github.com/team7632",
        cadUrl: "",
        notebookSummary: "收錄本賽季機器人設計、測試除錯與國際賽實戰紀錄。"
      }
    };
    seasonsState.forEach((s) => { if (s.status === "最新賽季") s.status = "歷屆賽季"; });
    const existIdx = seasonsState.findIndex((s) => String(s.year) === String(yr));
    if (existIdx !== -1) seasonsState[existIdx] = newSeason;
    else seasonsState.unshift(newSeason);

    seasonForm.reset();
    pendingNewSeasonHero = null;
    seasonHeroInfo.classList.add("hidden");
    renderSeasonsManager();
    seasonSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-blue-50 text-blue-900 border border-blue-200";
    seasonSaveStatus.classList.remove("hidden");
    seasonSaveStatus.innerHTML = `<i class="fa-solid fa-circle-info mr-1.5"></i>已將 <strong>${escAttr(yr)} 賽季</strong> 加入清單頂部！請點上方「<strong>一鍵發布到正式官網</strong>」。`;
  });

  document.getElementById("seasons-copy-btn")?.addEventListener("click", () => {
    navigator.clipboard.writeText("seasons: " + JSON.stringify(seasonsState, null, 2) + ",");
  });

  seasonsSaveBtn?.addEventListener("click", async () => {
    seasonsSaveBtn.disabled = true;
    seasonsSaveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>正在上傳照片並發布...';
    try {
      const extraFiles = [];
      for (const [p, v] of pendingBinaryUploads.entries()) {
        if (p.startsWith("assets/images/season-")) extraFiles.push({ path: p, base64: v.base64 });
      }
      const res = await publishSiteDataUpdate(
        `Update seasons archive (${seasonsState.length} seasons) via Pit Crew Studio`,
        (code) => replaceBlock(code, /\r?\n  seasons:\s*\[/, "[", "]", seasonsState, "  "),
        extraFiles
      );
      extraFiles.forEach((f) => pendingBinaryUploads.delete(f.path));
      renderSeasonsManager();
      seasonSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-emerald-50 text-emerald-800 border border-emerald-200";
      seasonSaveStatus.classList.remove("hidden");
      seasonSaveStatus.innerHTML = renderPublishSuccessHtml(res, "#seasons", `已更新全部 ${seasonsState.length} 個賽季專頁${extraFiles.length ? `（含 ${extraFiles.length} 張照片）` : ""}！`);
    } catch (err) {
      seasonSaveStatus.className = "text-sm font-semibold rounded-xl p-4 bg-rose-50 text-rose-700 border border-rose-200";
      seasonSaveStatus.classList.remove("hidden");
      seasonSaveStatus.textContent = "發布失敗：" + err.message;
    } finally {
      seasonsSaveBtn.disabled = false;
      seasonsSaveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1.5"></i>一鍵發布到正式官網';
    }
  });

  // =========================================================================
  // PANEL 7 & 8: 圖片檢查器 + 15 項檢核清單
  // =========================================================================
  const imgFileInput = document.getElementById("image-file-input");
  const imgResultsEl = document.getElementById("image-check-results");
  imgFileInput.addEventListener("change", () => {
    const files = Array.from(imgFileInput.files || []);
    imgResultsEl.innerHTML = files.map((f) => {
      const kb = Math.round(f.size / 1024);
      const ok = kb <= 300;
      return `<div class="flex items-center justify-between gap-3 p-3.5 rounded-xl border ${ok ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"}"><div class="truncate"><div class="font-bold text-sm truncate">${escAttr(f.name)}</div><div class="text-xs ${ok ? "text-emerald-700" : "text-rose-700"}">${ok ? "符合規範 (< 300KB)" : "超過 300KB，建議由 Banner/活動工具自動壓縮"}</div></div><span class="font-mono-tech text-sm font-extrabold px-3 py-1 rounded-full ${ok ? "bg-emerald-600" : "bg-rose-600"} text-white">${kb} KB</span></div>`;
    }).join("");
  });

  const STORAGE_KEY = "team7632_redesign_checklist_v1";
  const GROUPS = [
    { title: "首頁與導覽", items: ["確認對外主網址為公開根路徑（https://frc-team7632.github.io/）", "首頁第一屏包含隊徽、一句話定位、主視覺與行動按鈕", "主導覽列精簡至 6 項，手機版選單操作順暢", "首頁亮點卡片已更新至最新賽季與活動"] },
    { title: "戰績與工程內容", items: ["歷年獎項補齊獲獎關鍵原因而非僅列獎名", "每賽季附上機器人照片、影片或 GitHub 連結", "統一中英文隊名與機型代號（7632-YYYY）"] },
    { title: "贊助商與 CSR", items: ["贊助商 Logo 透明背景、比例一致並可外連官網", "合作企劃書連結可公開開啟（無權限阻擋）", "公庫帳號與官方信箱皆為最新且正確"] },
    { title: "招募與社群", items: ["8 月招募期記得於「常用設定快改」開啟報名表單開關", "檢視新生與家長 FAQ 時間與費用說明", "確認 FB / IG / YouTube / GitHub 連結正常"] },
    { title: "效能與資安", items: ["所有新上傳照片皆已壓縮至 < 300KB", "換屆交接時記得在 GitHub 撤銷舊幹部金鑰並發新金鑰"] }
  ];
  let savedChecks = {};
  try { savedChecks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch (_) {}
  const clContainer = document.getElementById("checklist-container");
  const clText = document.getElementById("checklist-progress-text");
  const clBar = document.getElementById("checklist-progress-bar");

  function renderChecklist() {
    let total = 0; let done = 0;
    clContainer.innerHTML = GROUPS.map((g, gi) => `
      <div class="tech-card p-5 space-y-2">
        <h3 class="font-extrabold text-base text-slate-900 pb-2 border-b border-slate-100">${g.title}</h3>
        <div class="space-y-1">${g.items.map((txt, ii) => {
          const id = `c_${gi}_${ii}`; total++;
          const checked = Boolean(savedChecks[id]); if (checked) done++;
          return `<label class="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" data-cid="${id}" ${checked ? "checked" : ""} class="mt-1 w-4 h-4 rounded text-blue-600" /><span class="text-sm ${checked ? "line-through text-slate-400" : "text-slate-700"}">${txt}</span></label>`;
        }).join("")}</div>
      </div>
    `).join("");
    const pct = Math.round((done / total) * 100);
    clText.textContent = `${done} / ${total} (${pct}%)`;
    clBar.style.width = `${pct}%`;
    clContainer.querySelectorAll("input[data-cid]").forEach((cb) => {
      cb.addEventListener("change", () => { savedChecks[cb.dataset.cid] = cb.checked; localStorage.setItem(STORAGE_KEY, JSON.stringify(savedChecks)); renderChecklist(); });
    });
  }
  document.getElementById("reset-checklist-btn").addEventListener("click", () => { savedChecks = {}; localStorage.removeItem(STORAGE_KEY); renderChecklist(); });

  // =========================================================================
  // 初始化所有編輯器 & 偵測本機／已記憶金鑰
  // =========================================================================
  function refreshAllEditorsFromSiteData() {
    syncBannerTargetUI();
    highlightsState = SITE_DATA?.homeHighlights ? JSON.parse(JSON.stringify(SITE_DATA.homeHighlights)) : [];
    renderHighlightsEditor();
    loadAboutEditor();
    sponsorsByYearState = SITE_DATA?.sponsors?.byYear ? JSON.parse(JSON.stringify(SITE_DATA.sponsors.byYear)) : [];
    renderSponsorsManager();
    eventsState = SITE_DATA?.events ? JSON.parse(JSON.stringify(SITE_DATA.events)) : [];
    renderEventsManager();
    seasonsState = SITE_DATA?.seasons ? JSON.parse(JSON.stringify(SITE_DATA.seasons)) : [];
    renderSeasonsManager();
    loadQuickSettings();
  }

  refreshAllEditorsFromSiteData();
  renderChecklist();

  // Check localhost API availability
  fetch("/api/health").then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (d && d.ok) localApiReady = true;
    updateModeBadge();
  }).catch(() => updateModeBadge());

  // Restore saved token if present
  const storedLoc = localStorage.getItem(TOKEN_LOCAL_KEY);
  const storedSess = sessionStorage.getItem(TOKEN_SESSION_KEY);
  const initialTok = storedSess || storedLoc || "";
  if (initialTok) {
    tokenInput.value = initialTok;
    if (storedLoc) rememberChk.checked = true;
    verifyAndConnectGitHub(initialTok, true);
  }
})();
