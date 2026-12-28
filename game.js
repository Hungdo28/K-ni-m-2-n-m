(() => {
  "use strict";

  const CFG = window.GAME_CONFIG;
  if (!CFG) {
    console.error("Không tìm thấy GAME_CONFIG trong config.js");
    return;
  }

  const STAGES_CFG = CFG.stages || {};
  const STAGE_ORDER = ["office", "hanoi", "finale"];

  // ==================== DOM ELEMENTS ====================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const titleScreen = document.getElementById("titleScreen");
  const startBtn = document.getElementById("startBtn");
  const introScreen = document.getElementById("introScreen");
  const introNextBtn = document.getElementById("introNextBtn");

  const hud = document.getElementById("hud");
  const stageIcon = document.getElementById("stageIcon");
  const stageTitleText = document.getElementById("stageTitleText");
  const daysCountText = document.getElementById("daysCountText");
  const titleDaysBadge = document.getElementById("titleDaysBadge");
  const hudProgress = document.getElementById("hudProgress");
  const giftProgressText = document.getElementById("giftProgressText");
  const progressDots = document.getElementById("progressDots");
  const heartCountText = document.getElementById("heartCountText");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const mapToggleBtn = document.getElementById("mapToggleBtn");

  const toastEl = document.getElementById("toast");
  const stageBanner = document.getElementById("stageBanner");
  const stageBannerTitle = document.getElementById("stageBannerTitle");
  const stageBannerSub = document.getElementById("stageBannerSub");
  const finaleLetterFab = document.getElementById("finaleLetterFab");

  const touchControls = document.getElementById("touchControls");
  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const btnAction = document.getElementById("btnAction");
  const btnActionText = document.getElementById("btnActionText");

  const mapModal = document.getElementById("mapModal");
  const stageSwitcher = document.getElementById("stageSwitcher");
  const mapList = document.getElementById("mapList");

  const memoryModal = document.getElementById("memoryModal");
  const memoryPhoto = document.getElementById("memoryPhoto");
  const memoryArt = document.getElementById("memoryArt");
  const memoryDate = document.getElementById("memoryDate");
  const memoryLocation = document.getElementById("memoryLocation");
  const memoryTag = document.getElementById("memoryTag");
  const memoryTitle = document.getElementById("memoryTitle");
  const memoryMessage = document.getElementById("memoryMessage");
  const prevMemoryBtn = document.getElementById("prevMemoryBtn");
  const closeMemoryBtn = document.getElementById("closeMemoryBtn");

  const cinemaModal = document.getElementById("cinemaModal");
  const cinemaTitle = document.getElementById("cinemaTitle");
  const cinemaVideo = document.getElementById("cinemaVideo");
  const cinemaIframe = document.getElementById("cinemaIframe");
  const cinemaPlaceholder = document.getElementById("cinemaPlaceholder");
  const cinemaMessage = document.getElementById("cinemaMessage");
  const closeCinemaBtn = document.getElementById("closeCinemaBtn");
  const leaveCinemaBtn = document.getElementById("leaveCinemaBtn");

  const letterModal = document.getElementById("letterModal");
  const envelopeView = document.getElementById("envelopeView");
  const openEnvelopeBtn = document.getElementById("openEnvelopeBtn");
  const letterPaper = document.getElementById("letterPaper");
  const closeLetterBtn = document.getElementById("closeLetterBtn");
  const admireBtn = document.getElementById("admireBtn");
  const replayBtn = document.getElementById("replayBtn");

  // ==================== AUDIO ENGINE ====================
  let soundEnabled = CFG.audio?.enabledByDefault !== false;
  let audioCtx = null;
  let bgAudio = null;

  function ensureAudioCtx() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playNote(freq, duration = 0.25, delay = 0, volume = 0.075, type = "sine") {
    const ac = ensureAudioCtx();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function sfxHeart() {
    const notes = [659.25, 783.99, 880, 1046.5];
    const base = notes[Math.floor(Math.random() * notes.length)];
    playNote(base, 0.22, 0, 0.06, "triangle");
    playNote(base * 1.25, 0.25, 0.05, 0.04, "sine");
  }

  function sfxOpenGift() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      playNote(n, 0.42, i * 0.075, 0.075, "triangle");
    });
  }

  function sfxStageUp() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      playNote(n, 0.48, i * 0.08, 0.07, "sine");
    });
  }

  function sfxFirework() {
    const base = 340 + Math.random() * 240;
    playNote(base, 0.16, 0, 0.035, "triangle");
    playNote(base * 1.5, 0.28, 0.05, 0.025, "sine");
  }

  function startBgMusic() {
    if (!CFG.audio?.backgroundMusic || bgAudio) return;
    bgAudio = new Audio(CFG.audio.backgroundMusic);
    bgAudio.loop = true;
    bgAudio.volume = 0.35;
    if (soundEnabled) bgAudio.play().catch(() => {});
  }

  function updateSoundUI() {
    soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
    if (bgAudio) {
      if (soundEnabled) bgAudio.play().catch(() => {});
      else bgAudio.pause();
    }
  }

  // ==================== STAGE PROGRESS DATA ====================
  const stageOpened = {
    office: new Set(),
    hanoi: new Set()
  };

  // ==================== STATE ====================
  let width = window.innerWidth;
  let height = window.innerHeight;
  let groundY = height * 0.72;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let mode = "title"; // "title" | "intro" | "playing"
  let currentStage = "office"; // "office" | "hanoi" | "finale"
  let time = 0;
  let cameraX = 0;
  let heartsCollected = 0;
  let currentMemoryIndex = -1;
  let fireworkTimer = 0;
  let toastTimer = null;
  let bannerTimer = null;
  let finaleLetterAutoOpened = false;

  // Dynamic world entities per stage
  const START_X = 160;
  let stageGifts = [];
  let stageCollectibles = [];
  let stageArchX = 1500;
  let stageEndX = 1800;

  const player = {
    x: START_X,
    vx: 0,
    facing: 1,
    walkCycle: 0,
    wheelAngle: 0,
    targetX: null,
    stepHeartTimer: 0,
    exhaustTimer: 0
  };

  // Funny boarding mini-scene at start of Stage 2 (Hà Nội)
  const hanoiReady = {
    helmetOn: false,
    kickstandUp: false
  };
  const funnyBubble = {
    text: "",
    timer: 0,
    who: "her"
  };
  let bikeShakeTimer = 0;

  function isHanoiBoarding() {
    return currentStage === "hanoi" && (!hanoiReady.helmetOn || !hanoiReady.kickstandUp);
  }

  function setBubble(text, duration = 2.6, who = "her") {
    funnyBubble.text = text;
    funnyBubble.timer = duration;
    funnyBubble.who = who;
  }

  function sfxBoop() {
    playNote(240, 0.14, 0, 0.06, "triangle");
    playNote(190, 0.16, 0.06, 0.05, "triangle");
  }

  const keys = { left: false, right: false };
  const particles = [];

  // Shared ambient elements
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.58,
    size: 1 + Math.random() * 2.2,
    phase: Math.random() * Math.PI * 2
  }));

  const clouds = Array.from({ length: 12 }, (_, i) => ({
    x: i * 320 + Math.random() * 140,
    y: 45 + Math.random() * 120,
    scale: 0.65 + Math.random() * 0.85,
    speed: 6 + Math.random() * 9
  }));

  const petals = Array.from({ length: 28 }, () => ({
    x: Math.random() * 1400,
    y: Math.random() * 700,
    size: 3.5 + Math.random() * 4.5,
    vx: -16 - Math.random() * 20,
    vy: 16 + Math.random() * 24,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 2.2,
    color: Math.random() > 0.35 ? "rgba(255, 190, 210, 0.82)" : "rgba(255, 224, 232, 0.86)"
  }));

  // ==================== BUILD STAGE WORLD ====================
  function buildStageWorld(stageId) {
    const cfg = STAGES_CFG[stageId] || {};
    const list = Array.isArray(cfg.milestones) ? cfg.milestones : [];

    stageGifts = [];
    stageCollectibles = [];
    particles.length = 0;

    if (stageId === "finale") {
      stageArchX = 0;
      stageEndX = Math.max(width, 1200);
      player.x = width * 0.5;
      player.targetX = null;
      player.vx = 0;
      cameraX = 0;
      return;
    }

    const gap = stageId === "hanoi" ? 500 : 440;
    const firstX = stageId === "hanoi" ? 500 : 460;
    const finaleOffset = stageId === "hanoi" ? 480 : 440;

    stageGifts = list.map((m, idx) => ({
      index: idx,
      data: m,
      x: firstX + idx * gap,
      opened: stageOpened[stageId]?.has(idx) || false,
      openAnim: stageOpened[stageId]?.has(idx) ? 1 : 0,
      bounceOffset: idx * 0.9
    }));

    stageArchX = firstX + Math.max(0, list.length - 1) * gap + finaleOffset;
    stageEndX = stageArchX + 260;

    // Populate floating hearts between spots
    const segments = [[START_X + 120, firstX - 90]];
    for (let i = 0; i < stageGifts.length - 1; i++) {
      segments.push([stageGifts[i].x + 110, stageGifts[i + 1].x - 110]);
    }
    if (stageGifts.length > 0) {
      segments.push([stageGifts[stageGifts.length - 1].x + 110, stageArchX - 110]);
    }
    let id = 0;
    segments.forEach(([from, to]) => {
      const count = Math.max(1, Math.floor((to - from) / 120));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        stageCollectibles.push({
          id: id++,
          x: from + (to - from) * t,
          yOffset: stageId === "hanoi" ? 90 + Math.sin(id * 1.7) * 18 : 68 + Math.sin(id * 1.7) * 18,
          collected: false,
          phase: Math.random() * Math.PI * 2
        });
      }
    });

    player.x = START_X;
    player.vx = 0;
    player.facing = 1;
    player.targetX = null;
    cameraX = 0;
  }

  function showStageBanner(title, sub) {
    stageBannerTitle.textContent = title;
    stageBannerSub.textContent = sub || "";
    stageBanner.classList.remove("hidden");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      stageBanner.classList.add("hidden");
    }, 2600);
  }

  function showToast(msg, duration = 2900) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, duration);
  }

  function enterStage(stageId, options = {}) {
    currentStage = stageId;
    mode = "playing";
    titleScreen.classList.add("hidden");
    introScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    mapModal.classList.add("hidden");
    memoryModal.classList.add("hidden");
    letterModal.classList.add("hidden");
    btnAction.classList.add("hidden");

    buildStageWorld(stageId);

    const cfg = STAGES_CFG[stageId] || {};
    stageIcon.textContent = stageId === "office" ? "🏢" : stageId === "hanoi" ? "🛵" : "🎆";
    stageTitleText.textContent = cfg.shortTitle || stageId;

    if (stageId === "finale") {
      touchControls.classList.add("hidden");
      hudProgress.classList.add("hidden");
      finaleLetterFab.classList.remove("hidden");
      finaleLetterAutoOpened = false;
      fireworkTimer = 0.25;
      showStageBanner(cfg.title || "Chặng cuối: Pháo hoa", cfg.subtitle || "");
      sfxStageUp();
      setTimeout(() => {
        if (currentStage === "finale" && !finaleLetterAutoOpened && !isAnyModalOpen()) {
          finaleLetterAutoOpened = true;
          openFinaleLetter();
        }
      }, 2800);
    } else {
      touchControls.classList.remove("hidden");
      hudProgress.classList.remove("hidden");
      finaleLetterFab.classList.add("hidden");
      renderProgress();
      showStageBanner(cfg.title || "", cfg.subtitle || "");
      if (!options.silent) sfxStageUp();
      if (stageId === "hanoi") {
        hanoiReady.helmetOn = false;
        hanoiReady.kickstandUp = false;
        funnyBubble.timer = 0;
        bikeShakeTimer = 0;
        setBubble("Ơ kìa, anh không đội mũ cho em à? 😤", 3.2, "her");
        showToast("Mẹo: Đội mũ + gạt chân chống cho em trước rồi mới lên xe được nha!", 3800);
      } else {
        showToast("Đi sang phải để mở từng mốc kỷ niệm ở công ty nhé ♥", 3200);
      }
    }
  }

  // ==================== INIT CONFIG TEXT ====================
  function computeLoveDays() {
    const raw = CFG.couple?.startDate;
    if (!raw) return null;
    const start = new Date(raw + "T00:00:00");
    if (isNaN(start.getTime())) return null;
    const now = new Date();
    const diff = Math.floor((now - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff + 1);
  }

  function applyConfigText() {
    document.title = CFG.couple?.gameTitle || "Hành Trình Yêu";
    document.getElementById("gameTitleText").textContent = CFG.couple?.gameTitle || "Hành Trình Yêu";
    document.getElementById("gameSubtitleText").textContent = CFG.couple?.subtitle || "";
    document.getElementById("startBtnText").textContent = CFG.couple?.startButtonText || "Bắt đầu hành trình";

    const intro = CFG.intro || {};
    document.getElementById("introBadge").textContent = intro.badge || "Mở đầu";
    document.getElementById("introTitle").textContent = intro.title || "Hai ngày sinh, một định mệnh";
    document.getElementById("hisBirthDate").textContent = CFG.couple?.hisBirthday || "02/08/2003";
    document.getElementById("herBirthDate").textContent = CFG.couple?.herBirthday || "12/11/2003";
    document.getElementById("hisBirthLabel").textContent = `${intro.hisLabel || "Nam"} (${CFG.couple?.yourName || "Anh"})`;
    document.getElementById("herBirthLabel").textContent = `${intro.herLabel || "Nữ"} (${CFG.couple?.partnerName || "Em"})`;
    document.getElementById("introNote").textContent = intro.note || "";
    document.getElementById("introNextBtnText").textContent = intro.buttonText || "Vào Ải 1";

    const days = computeLoveDays();
    if (days !== null) {
      daysCountText.textContent = `${days.toLocaleString("vi-VN")} ngày`;
      titleDaysBadge.textContent = `♥ Bên nhau ${days.toLocaleString("vi-VN")} ngày`;
    } else {
      daysCountText.textContent = "Yêu thương";
      titleDaysBadge.textContent = "♥ Hành trình của tụi mình";
    }

    const letter = CFG.finalLetter || {};
    document.getElementById("envelopeLabel").textContent = letter.badge || "Thư cảm ơn";
    document.getElementById("letterBadge").textContent = letter.badge || "Thư cảm ơn";
    document.getElementById("letterTitle").textContent = letter.title || "";
    document.getElementById("letterGreeting").textContent = letter.greeting || "";
    document.getElementById("letterClosing").textContent = letter.closing || "";
    document.getElementById("letterSignature").textContent = letter.signature || "";
    replayBtn.textContent = (letter.replayText || "Chơi lại từ đầu") + " ♥";

    const bodyEl = document.getElementById("letterBody");
    bodyEl.innerHTML = "";
    (letter.paragraphs || []).forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      bodyEl.appendChild(p);
    });

    updateSoundUI();
  }

  function renderProgress() {
    const opened = stageGifts.filter((g) => g.opened).length;
    giftProgressText.textContent = `${opened}/${stageGifts.length}`;
    heartCountText.textContent = String(heartsCollected);

    progressDots.innerHTML = "";
    stageGifts.forEach((g) => {
      const dot = document.createElement("span");
      dot.className = "progress-dot" + (g.opened ? " done" : "");
      progressDots.appendChild(dot);
    });
  }

  // ==================== FALLBACK POLAROID SVG ====================
  function buildMemorySVG(theme, color = "#ff8fab") {
    const palette = {
      office: { bg1: "#e0f2fe", bg2: "#ffe4ec", accent: "#3b82f6", icon: "🏢" },
      meet: { bg1: "#ffe8d6", bg2: "#ffd6e0", accent: "#ff7aa8", icon: "☕" },
      love: { bg1: "#ffd6e7", bg2: "#fff0f5", accent: "#ec4899", icon: "💘" },
      street: { bg1: "#fef3c7", bg2: "#fde2e4", accent: "#f59e0b", icon: "🛵" },
      mall: { bg1: "#f5d0fe", bg2: "#ffe4e6", accent: "#c026d3", icon: "🛍️" },
      lotte: { bg1: "#dbeafe", bg2: "#e0e7ff", accent: "#2563eb", icon: "✨" },
      sunset: { bg1: "#fed7aa", bg2: "#fecdd3", accent: "#ea580c", icon: "🌅" },
      lake: { bg1: "#1e1b4b", bg2: "#4c1d95", accent: "#fcd34d", icon: "🏮" }
    }[theme] || { bg1: "#ffe6ee", bg2: "#fff5eb", accent: color, icon: "💖" };

    const isDark = theme === "lake";
    return `
      <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-${theme}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${palette.bg1}"/>
            <stop offset="100%" stop-color="${palette.bg2}"/>
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#g-${theme})"/>
        <circle cx="80" cy="70" r="38" fill="${palette.accent}" opacity="0.18"/>
        <circle cx="330" cy="220" r="56" fill="${palette.accent}" opacity="0.18"/>
        <circle cx="200" cy="140" r="68" fill="#ffffff" opacity="${isDark ? "0.14" : "0.65"}"/>
        <text x="200" y="158" text-anchor="middle" font-size="64">${palette.icon}</text>
        <g fill="${isDark ? "#ffd166" : palette.accent}" opacity="0.8">
          <text x="108" y="96" font-size="18">♥</text>
          <text x="292" y="108" font-size="14">♥</text>
          <text x="122" y="218" font-size="13">✦</text>
          <text x="278" y="210" font-size="16">✦</text>
        </g>
        <text x="200" y="264" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="13" font-weight="600" fill="${isDark ? "#ffe9f2" : "#6d4656"}" opacity="0.8">
          Có thể thêm ảnh thật vào config.js ✨
        </text>
      </svg>`;
  }

  // ==================== CUSTOM EDITOR STORAGE ====================
  const STORAGE_KEY = "love_journey_custom_v1";
  const DEFAULT_CFG_SNAPSHOT = JSON.parse(JSON.stringify(CFG));
  let editorDraftMedia = [];

  function loadSavedCustomizations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.finalLetter && typeof saved.finalLetter === "object") {
        Object.assign(CFG.finalLetter, saved.finalLetter);
      }
      if (saved.media && typeof saved.media === "object") {
        ["office", "hanoi"].forEach((sId) => {
          const list = STAGES_CFG[sId]?.milestones;
          const savedList = saved.media[sId];
          if (Array.isArray(list) && Array.isArray(savedList)) {
            savedList.forEach((entry, idx) => {
              if (!list[idx] || !entry) return;
              ["date", "location", "title", "message", "photo", "video"].forEach((k) => {
                if (typeof entry[k] === "string") {
                  if ((k === "video" || k === "photo") && entry[k].trim() === "" && list[idx][k]) return;
                  list[idx][k] = entry[k];
                }
              });
            });
          }
        });
      }
    } catch (err) {
      console.warn("Không đọc được dữ liệu tùy chỉnh:", err);
    }
  }

  function persistCustomizations() {
    const media = {};
    ["office", "hanoi"].forEach((sId) => {
      const list = STAGES_CFG[sId]?.milestones || [];
      media[sId] = list.map((m) => ({
        date: m.date || "",
        location: m.location || "",
        title: m.title || "",
        message: m.message || "",
        photo: m.photo || "",
        video: m.video || ""
      }));
    });
    const payload = {
      finalLetter: CFG.finalLetter,
      media
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      showToast("Ảnh hơi nặng nên trình duyệt không lưu hết được, thử ảnh nhỏ hơn hoặc Xuất config.js nhé!", 4200);
      return false;
    }
  }

  function resizeImageToDataURL(file, maxWidth = 900, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / Math.max(1, img.width));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/jpeg", quality));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function switchEditorTab(tab) {
    const isLetter = tab === "letter";
    tabLetterBtn.classList.toggle("active", isLetter);
    tabLetterBtn.setAttribute("aria-selected", String(isLetter));
    tabMediaBtn.classList.toggle("active", !isLetter);
    tabMediaBtn.setAttribute("aria-selected", String(!isLetter));
    editorTabLetter.classList.toggle("hidden", !isLetter);
    editorTabMedia.classList.toggle("hidden", isLetter);
  }

  function renderEditorMediaList() {
    editorMediaList.innerHTML = "";
    editorDraftMedia.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "media-item";

      const thumb = document.createElement("div");
      thumb.className = "media-thumb";
      if (item.photo) {
        const img = document.createElement("img");
        img.src = item.photo;
        img.alt = item.location || item.title;
        thumb.appendChild(img);
      } else {
        thumb.textContent = item.icon || "🖼️";
      }

      const body = document.createElement("div");
      body.className = "media-item-body";

      const title = document.createElement("div");
      title.className = "media-item-title";
      title.textContent = `${item.stageLabel} • ${item.location || item.title}`;

      const sub = document.createElement("div");
      sub.className = "media-item-sub";
      sub.textContent = item.title;

      const inputs = document.createElement("div");
      inputs.className = "media-item-inputs";

      const makeField = (val, placeholder, onChange, isArea = false) => {
        const el = document.createElement(isArea ? "textarea" : "input");
        if (!isArea) el.type = "text";
        else el.rows = 3;
        el.value = val || "";
        el.placeholder = placeholder;
        el.style.width = "100%";
        el.style.padding = "8px 10px";
        el.style.borderRadius = "10px";
        el.style.border = "1.5px solid rgba(123, 88, 101, 0.22)";
        el.style.fontFamily = "inherit";
        el.style.fontSize = "12.5px";
        el.style.userSelect = "text";
        el.addEventListener("input", () => onChange(el.value));
        return el;
      };

      inputs.appendChild(makeField(item.date, "Thời gian / ngày (vd: 14/02/2024)", (v) => {
        editorDraftMedia[idx].date = v;
      }));
      inputs.appendChild(makeField(item.location, "Địa điểm (vd: Hồ Tây, Hà Nội)", (v) => {
        editorDraftMedia[idx].location = v;
        title.textContent = `${item.stageLabel} • ${v || editorDraftMedia[idx].title}`;
      }));
      inputs.appendChild(makeField(item.title, "Tiêu đề kỷ niệm", (v) => {
        editorDraftMedia[idx].title = v;
        sub.textContent = v;
      }));
      inputs.appendChild(makeField(item.message, "Kể câu chuyện / lời nhắn của hai đứa tại đây...", (v) => {
        editorDraftMedia[idx].message = v;
      }, true));

      const photoInput = document.createElement("input");
      photoInput.type = "text";
      photoInput.placeholder = "Dán link ảnh hoặc photos/ten-anh.jpg";
      photoInput.value = item.photo.startsWith("data:") ? "" : item.photo;
      if (item.photo.startsWith("data:")) {
        photoInput.placeholder = "Đã chọn ảnh từ máy (nhấn Xóa nếu muốn đổi)";
      }
      photoInput.addEventListener("input", () => {
        editorDraftMedia[idx].photo = photoInput.value.trim();
        thumb.innerHTML = "";
        if (editorDraftMedia[idx].photo) {
          const img = document.createElement("img");
          img.src = editorDraftMedia[idx].photo;
          thumb.appendChild(img);
        } else {
          thumb.textContent = item.icon || "🖼️";
        }
      });
      inputs.appendChild(photoInput);

      if (item.isCinema) {
        const videoInput = document.createElement("input");
        videoInput.type = "text";
        videoInput.placeholder = "Link YouTube hoặc photos/video.mp4 (Beta Cinemas)";
        videoInput.value = item.video || "";
        videoInput.addEventListener("input", () => {
          editorDraftMedia[idx].video = videoInput.value.trim();
        });
        inputs.appendChild(videoInput);
      }

      const actions = document.createElement("div");
      actions.className = "media-item-actions";

      const fileLabel = document.createElement("label");
      fileLabel.className = "file-btn";
      fileLabel.innerHTML = `📁 Chọn ảnh từ máy`;
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await resizeImageToDataURL(file);
          editorDraftMedia[idx].photo = dataUrl;
          renderEditorMediaList();
        } catch {
          showToast("Không đọc được file ảnh này, thử ảnh khác nhé!", 2800);
        }
      });
      fileLabel.appendChild(fileInput);
      actions.appendChild(fileLabel);

      if (item.photo) {
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "mini-clear-btn";
        clearBtn.textContent = "Xóa ảnh";
        clearBtn.addEventListener("click", () => {
          editorDraftMedia[idx].photo = "";
          renderEditorMediaList();
        });
        actions.appendChild(clearBtn);
      }

      body.appendChild(title);
      body.appendChild(sub);
      body.appendChild(inputs);
      body.appendChild(actions);

      row.appendChild(thumb);
      row.appendChild(body);
      editorMediaList.appendChild(row);
    });
  }

  function openEditorModal() {
    const letter = CFG.finalLetter || {};
    edLetterBadge.value = letter.badge || "";
    edLetterTitle.value = letter.title || "";
    edLetterGreeting.value = letter.greeting || "";
    edLetterParagraphs.value = (letter.paragraphs || []).join("\n\n");
    edLetterClosing.value = letter.closing || "";
    edLetterSignature.value = letter.signature || "";

    editorDraftMedia = [];
    ["office", "hanoi"].forEach((sId) => {
      const sCfg = STAGES_CFG[sId] || {};
      const stageLabel = sId === "office" ? "Ải 1" : "Ải 2";
      (sCfg.milestones || []).forEach((m, mIdx) => {
        editorDraftMedia.push({
          stageId: sId,
          stageLabel,
          milestoneIndex: mIdx,
          icon: m.icon || "🎁",
          date: m.date || "",
          location: m.location || "",
          title: m.title || "",
          message: m.message || "",
          photo: m.photo || "",
          video: m.video || "",
          isCinema: m.type === "cinema"
        });
      });
    });

    renderEditorMediaList();
    switchEditorTab("letter");
    editorModal.classList.remove("hidden");
  }

  function saveEditorChanges() {
    if (!CFG.finalLetter) CFG.finalLetter = {};
    CFG.finalLetter.badge = edLetterBadge.value.trim();
    CFG.finalLetter.title = edLetterTitle.value.trim();
    CFG.finalLetter.greeting = edLetterGreeting.value.trim();
    CFG.finalLetter.paragraphs = edLetterParagraphs.value
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    CFG.finalLetter.closing = edLetterClosing.value.trim();
    CFG.finalLetter.signature = edLetterSignature.value.trim();

    editorDraftMedia.forEach((item) => {
      const target = STAGES_CFG[item.stageId]?.milestones?.[item.milestoneIndex];
      if (!target) return;
      target.date = item.date;
      target.location = item.location;
      target.title = item.title;
      target.message = item.message;
      target.photo = item.photo || "";
      if (item.isCinema) target.video = item.video || "";
    });

    // Keep live stage gifts synced
    stageGifts.forEach((g) => {
      const updated = STAGES_CFG[currentStage]?.milestones?.[g.index];
      if (updated) g.data = updated;
    });

    applyConfigText();
    const ok = persistCustomizations();
    editorModal.classList.add("hidden");
    if (ok) showToast("Đã lưu nội dung thư & hình ảnh thành công! ✨", 3000);
  }

  function exportConfigFile() {
    // Make sure current draft values are applied before export
    const exportCfg = JSON.parse(JSON.stringify(CFG));
    exportCfg.finalLetter = {
      ...(exportCfg.finalLetter || {}),
      badge: edLetterBadge.value.trim(),
      title: edLetterTitle.value.trim(),
      greeting: edLetterGreeting.value.trim(),
      paragraphs: edLetterParagraphs.value
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      closing: edLetterClosing.value.trim(),
      signature: edLetterSignature.value.trim()
    };
    editorDraftMedia.forEach((item) => {
      const target = exportCfg.stages?.[item.stageId]?.milestones?.[item.milestoneIndex];
      if (!target) return;
      target.date = item.date;
      target.location = item.location;
      target.title = item.title;
      target.message = item.message;
      target.photo = item.photo || "";
      if (item.isCinema) target.video = item.video || "";
    });

    const js = `window.GAME_CONFIG = ${JSON.stringify(exportCfg, null, 2)};\n`;
    const blob = new Blob([js], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "config.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Đã tải xuống config.js! Bạn chép đè vào thư mục game rồi push lên GitHub nhé.", 3800);
  }

  function resetEditorToDefault() {
    localStorage.removeItem(STORAGE_KEY);
    Object.assign(CFG.finalLetter, JSON.parse(JSON.stringify(DEFAULT_CFG_SNAPSHOT.finalLetter || {})));
    ["office", "hanoi"].forEach((sId) => {
      const origList = DEFAULT_CFG_SNAPSHOT.stages?.[sId]?.milestones || [];
      const curList = STAGES_CFG[sId]?.milestones || [];
      origList.forEach((orig, idx) => {
        if (!curList[idx]) return;
        ["date", "location", "title", "message", "photo", "video"].forEach((k) => {
          if (typeof orig[k] === "string") curList[idx][k] = orig[k];
        });
      });
    });
    stageGifts.forEach((g) => {
      const updated = STAGES_CFG[currentStage]?.milestones?.[g.index];
      if (updated) g.data = updated;
    });
    applyConfigText();
    openEditorModal();
    showToast("Đã khôi phục nội dung & ảnh mặc định!", 2600);
  }

  // ==================== MODALS ====================
  function isAnyModalOpen() {
    return (
      !memoryModal.classList.contains("hidden") ||
      !cinemaModal.classList.contains("hidden") ||
      !letterModal.classList.contains("hidden") ||
      !mapModal.classList.contains("hidden")
    );
  }

  function toYouTubeEmbedUrl(url) {
    if (!url) return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/
    ];
    for (const re of patterns) {
      const m = url.match(re);
      if (m && m[1]) {
        return `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0`;
      }
    }
    return null;
  }

  function openCinema(g) {
    const d = g.data;
    const isNew = !g.opened;
    g.opened = true;
    stageOpened[currentStage]?.add(g.index);
    renderProgress();

    cinemaTitle.textContent = d.title || "Rạp chiếu phim của tụi mình";
    cinemaMessage.textContent = d.message || "";

    const rawVideo = (d.video || "").trim();
    const ytEmbed = toYouTubeEmbedUrl(rawVideo);

    cinemaVideo.pause();
    cinemaVideo.removeAttribute("src");
    cinemaVideo.classList.add("hidden");
    cinemaIframe.src = "";
    cinemaIframe.classList.add("hidden");
    cinemaPlaceholder.classList.add("hidden");

    if (ytEmbed) {
      cinemaIframe.src = ytEmbed;
      cinemaIframe.classList.remove("hidden");
    } else if (rawVideo) {
      cinemaVideo.src = rawVideo;
      cinemaVideo.classList.remove("hidden");
      cinemaVideo.play().catch(() => {});
    } else {
      cinemaPlaceholder.classList.remove("hidden");
    }

    if (bgAudio && !bgAudio.paused) bgAudio.pause();
    cinemaModal.classList.remove("hidden");
    spawnBurst(g.x, groundY - 40, 18, "#fde68a");
    sfxOpenGift();

    if (isNew && stageGifts.every((item) => item.opened)) {
      setTimeout(() => showToast("Đã đi qua hết các địa điểm Hà Nội! Tiến về cổng cuối để đọc thư & ngắm pháo hoa nhé 🎆", 3800), 400);
    }
  }

  function closeCinema() {
    cinemaVideo.pause();
    cinemaVideo.removeAttribute("src");
    cinemaIframe.src = "";
    cinemaModal.classList.add("hidden");
    if (bgAudio && soundEnabled) bgAudio.play().catch(() => {});
  }

  function openMemory(idx) {
    const g = stageGifts[idx];
    if (!g) return;
    if (g.data.type === "cinema") {
      openCinema(g);
      return;
    }
    currentMemoryIndex = idx;
    const isNew = !g.opened;
    g.opened = true;
    stageOpened[currentStage]?.add(idx);
    renderProgress();

    const d = g.data;
    memoryDate.textContent = d.date || "";
    memoryLocation.textContent = d.location || "";
    memoryTag.textContent = d.tag || "";
    memoryTitle.textContent = d.title || "";
    memoryMessage.textContent = d.message || "";

    if (d.photo) {
      memoryPhoto.src = d.photo;
      memoryPhoto.classList.remove("hidden");
      memoryArt.classList.add("hidden");
    } else {
      memoryPhoto.classList.add("hidden");
      memoryArt.classList.remove("hidden");
      memoryArt.innerHTML = buildMemorySVG(d.theme, d.color);
    }

    prevMemoryBtn.disabled = idx === 0;
    prevMemoryBtn.style.opacity = idx === 0 ? "0.45" : "1";

    memoryModal.classList.remove("hidden");
    spawnBurst(g.x, groundY - 40, 18, d.color || "#ff7aa8");
    sfxOpenGift();

    if (isNew && stageGifts.every((item) => item.opened)) {
      const nextMsg = currentStage === "office"
        ? "Đã mở hết kỷ niệm ở công ty! Hãy đi tiếp tới cổng để lên xe máy qua Ải 2 nhé 🛵"
        : "Đã đi qua hết các địa điểm Hà Nội! Tiến về phía cổng cuối để đọc thư & ngắm pháo hoa nhé 🎆";
      setTimeout(() => showToast(nextMsg, 3800), 400);
    }
  }

  function closeMemory() {
    memoryModal.classList.add("hidden");
  }

  function openFinaleLetter() {
    envelopeView.classList.remove("hidden");
    letterPaper.classList.add("hidden");
    letterModal.classList.remove("hidden");
    sfxOpenGift();
  }

  function renderMapModal() {
    stageSwitcher.innerHTML = "";
    STAGE_ORDER.forEach((sId) => {
      const sCfg = STAGES_CFG[sId] || {};
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "stage-chip" + (currentStage === sId ? " active" : "");
      chip.textContent = sCfg.shortTitle || sId;
      chip.addEventListener("click", () => enterStage(sId));
      stageSwitcher.appendChild(chip);
    });

    mapList.innerHTML = "";
    if (currentStage === "finale") {
      const p = document.createElement("p");
      p.style.textAlign = "center";
      p.style.padding = "14px";
      p.style.color = "#7b5865";
      p.textContent = "Đang ở chặng cuối! Chạm vào bầu trời để bắn thêm pháo hoa hoặc bấm chọn lại Ải 1 / Ải 2 ở phía trên.";
      mapList.appendChild(p);
      return;
    }

    stageGifts.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-item" + (g.opened ? " done" : "");
      btn.innerHTML = `
        <span class="map-icon">${g.data.icon || "🎁"}</span>
        <span class="map-info">
          <strong>${g.data.location || g.data.title}</strong>
          <small>${g.data.title}</small>
        </span>
        <span class="map-status">${g.opened ? "✓" : "→"}</span>
      `;
      btn.addEventListener("click", () => {
        mapModal.classList.add("hidden");
        player.targetX = g.x;
      });
      mapList.appendChild(btn);
    });
  }

  function getNearbyTarget() {
    if (currentStage === "finale") return null;
    if (isHanoiBoarding()) {
      return { type: "boarding", step: !hanoiReady.helmetOn ? "helmet" : "kickstand" };
    }
    for (const g of stageGifts) {
      if (Math.abs(player.x - g.x) < 76) {
        return { type: "gift", gift: g };
      }
    }
    if (Math.abs(player.x - stageArchX) < 105) {
      return { type: "gate" };
    }
    return null;
  }

  function triggerInteract() {
    const target = getNearbyTarget();
    if (!target) return;
    if (target.type === "boarding") {
      if (!hanoiReady.helmetOn) {
        hanoiReady.helmetOn = true;
        spawnBurst(player.x - 46, groundY - 58, 12, "#ff9ebb");
        sfxHeart();
        setBubble("Đội mũ xong! Ủa… không gạt chân chống cho em à? 😤", 3.4, "her");
      } else if (!hanoiReady.kickstandUp) {
        hanoiReady.kickstandUp = true;
        spawnBurst(player.x + 8, groundY + 4, 14, "#fde047");
        sfxOpenGift();
        setBubble("Gạt rồi ạ công chúa ơi, lên xe thôi! 🛵💕", 2.8, "him");
        showToast("Sẵn sàng rồi! Phóng xe dạo phố Hà Nội thôi nào 🛵", 3200);
      }
      return;
    }
    if (target.type === "gift") {
      openMemory(target.gift.index);
    } else if (target.type === "gate") {
      if (currentStage === "office") enterStage("hanoi");
      else if (currentStage === "hanoi") enterStage("finale");
    }
  }

  function resetGame() {
    stageOpened.office.clear();
    stageOpened.hanoi.clear();
    heartsCollected = 0;
    heartCountText.textContent = "0";
    particles.length = 0;
    letterModal.classList.add("hidden");
    memoryModal.classList.add("hidden");
    mapModal.classList.add("hidden");
    finaleLetterFab.classList.add("hidden");
    enterStage("office", { silent: false });
  }

  // ==================== PARTICLES & FIREWORKS ====================
  function spawnBurst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 5 + Math.random() * 4,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5,
        color,
        shape: Math.random() > 0.35 ? "heart" : "dot"
      });
    }
  }

  function spawnFirework(x, y) {
    const colors = ["#ff7aa8", "#ffd166", "#7dd3fc", "#c4b5fd", "#fda4af", "#86efac", "#fff"];
    const c1 = colors[Math.floor(Math.random() * colors.length)];
    const c2 = colors[Math.floor(Math.random() * colors.length)];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const spd = 75 + Math.random() * 165;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.5 + Math.random() * 3.5,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65,
        color: i % 2 === 0 ? c1 : c2,
        shape: i % 5 === 0 ? "heart" : "dot"
      });
    }
    sfxFirework();
  }

  // ==================== COLOR UTILS ====================
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function samplePalette(stops, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (stops.length - 1);
    const i = Math.floor(scaled);
    const f = scaled - i;
    const c1 = stops[i];
    const c2 = stops[Math.min(stops.length - 1, i + 1)];
    const r = Math.round(lerp(c1[0], c2[0], f));
    const g = Math.round(lerp(c1[1], c2[1], f));
    const b = Math.round(lerp(c1[2], c2[2], f));
    return `rgb(${r},${g},${b})`;
  }

  function drawHeart(x, y, size, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.4);
    ctx.bezierCurveTo(-size, -size * 0.4, -size * 0.9, -size * 1.2, 0, -size * 0.5);
    ctx.bezierCurveTo(size * 0.9, -size * 1.2, size, -size * 0.4, 0, size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // ==================== CHARACTERS & MOTORBIKE ====================
  function drawCharacter(sx, sy, opts = {}) {
    const {
      facing = 1,
      walkCycle = 0,
      hair = "#5c3d2e",
      outfit = "#ff7fa5",
      skin = "#ffe0cc",
      scale = 1,
      isGuy = false,
      helmetColor = null
    } = opts;

    const bob = Math.abs(Math.sin(walkCycle)) * 4;
    const legSwing = Math.sin(walkCycle) * 7;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(facing * scale, scale);

    // Shadow
    ctx.fillStyle = "rgba(60, 30, 46, 0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = "#4d3c47";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -20 - bob);
    ctx.lineTo(-5 + legSwing, -2);
    ctx.moveTo(4, -20 - bob);
    ctx.lineTo(5 - legSwing, -2);
    ctx.stroke();

    // Outfit body
    ctx.fillStyle = outfit;
    if (isGuy) {
      roundRect(ctx, -12, -46 - bob, 24, 28, 7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-9, -44 - bob);
      ctx.lineTo(9, -44 - bob);
      ctx.lineTo(14, -18 - bob);
      ctx.lineTo(-14, -18 - bob);
      ctx.closePath();
      ctx.fill();
    }

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, -58 - bob, 14, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -61 - bob, 14.5, Math.PI, 0);
    ctx.lineTo(14, -58 - bob);
    ctx.lineTo(-14, -58 - bob);
    ctx.closePath();
    ctx.fill();
    if (!isGuy) {
      ctx.fillRect(-14, -60 - bob, 6, 18);
    }
    if (helmetColor) {
      ctx.fillStyle = helmetColor;
      ctx.beginPath();
      ctx.arc(0, -61 - bob, 15.6, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillRect(-14, -62 - bob, 28, 3);
    }

    // Eye & blush
    ctx.fillStyle = "#3b232a";
    ctx.beginPath();
    ctx.arc(5, -57 - bob, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 130, 160, 0.55)";
    ctx.beginPath();
    ctx.ellipse(6, -52 - bob, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMotorbikeWithCouple(sx, sy, facing, wheelAngle, isMoving, progress, parkedOnly = false) {
    const bounce = isMoving ? Math.sin(time * 18) * 1.4 : 0;
    const bikeColor = CFG.couple?.bikeColor || "#ff7aa8";
    const guyHair = CFG.couple?.yourHair || "#3b2f2f";
    const guyOutfit = CFG.couple?.yourOutfit || "#6fa8dc";
    const girlHair = CFG.couple?.partnerHair || "#5c3d2e";
    const girlOutfit = CFG.couple?.partnerOutfit || "#ff7fa5";
    const skin = CFG.couple?.characterSkin || "#ffe0cc";

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(facing, 1);

    // Ground shadow
    ctx.fillStyle = "rgba(20, 10, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 52, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Headlight beam (stronger in evening/night)
    if (!parkedOnly) {
      const beamAlpha = 0.14 + Math.max(0, progress - 0.2) * 0.42;
      const beam = ctx.createLinearGradient(44, -30 + bounce, 190, -10 + bounce);
      beam.addColorStop(0, `rgba(255, 244, 175, ${beamAlpha})`);
      beam.addColorStop(1, "rgba(255, 244, 175, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(42, -36 + bounce);
      ctx.lineTo(195, -62 + bounce);
      ctx.lineTo(195, 8);
      ctx.lineTo(42, -24 + bounce);
      ctx.closePath();
      ctx.fill();
    }

    // Characters riding together (when not parked)
    if (!parkedOnly) {
      // Girl sitting behind
      ctx.save();
      ctx.translate(-22, -16 + bounce);
      ctx.fillStyle = girlOutfit;
      roundRect(ctx, -10, -40, 20, 26, 7);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -52, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = girlHair;
      ctx.beginPath();
      ctx.arc(0, -55, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-12, -55, 6, 20);
      ctx.fillStyle = "#3b232a";
      ctx.beginPath();
      ctx.arc(4, -52, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Cute helmet rim
      ctx.fillStyle = "#ffe0ec";
      ctx.beginPath();
      ctx.arc(0, -57, 13.8, Math.PI, 0);
      ctx.fill();
      ctx.restore();

      // Guy driving in front
      ctx.save();
      ctx.translate(6, -18 + bounce);
      ctx.fillStyle = guyOutfit;
      roundRect(ctx, -10, -40, 21, 26, 7);
      ctx.fill();
      // Arms holding handlebars
      ctx.strokeStyle = guyOutfit;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(6, -32);
      ctx.lineTo(24, -22);
      ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -52, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = guyHair;
      ctx.beginPath();
      ctx.arc(0, -55, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#3b232a";
      ctx.beginPath();
      ctx.arc(5, -52, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Helmet
      ctx.fillStyle = "#93c5fd";
      ctx.beginPath();
      ctx.arc(0, -57, 13.8, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }

    // Wheels
    [-30, 32].forEach((wx) => {
      ctx.save();
      ctx.translate(wx, -10);
      ctx.fillStyle = "#2b2430";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d1d5db";
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(wheelAngle);
      ctx.strokeStyle = "#4b5563";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.restore();
    });

    // Scooter / motorbike body
    ctx.fillStyle = bikeColor;
    ctx.beginPath();
    ctx.moveTo(-36, -14 + bounce);
    ctx.quadraticCurveTo(-40, -34 + bounce, -10, -32 + bounce);
    ctx.lineTo(8, -28 + bounce);
    ctx.lineTo(24, -14 + bounce);
    ctx.lineTo(36, -14 + bounce);
    ctx.lineTo(28, -42 + bounce);
    ctx.quadraticCurveTo(38, -44 + bounce, 42, -26 + bounce);
    ctx.lineTo(38, -10 + bounce);
    ctx.lineTo(-34, -10 + bounce);
    ctx.closePath();
    ctx.fill();

    // Seat
    ctx.fillStyle = "#4a2e39";
    roundRect(ctx, -34, -36 + bounce, 38, 8, 4);
    ctx.fill();

    // Handlebar & mirror
    ctx.strokeStyle = "#374151";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(28, -40 + bounce);
    ctx.lineTo(22, -52 + bounce);
    ctx.stroke();
    ctx.fillStyle = "#fff8dc";
    ctx.beginPath();
    ctx.arc(41, -30 + bounce, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Kickstand (shown clearly when parked and still down during Stage 2 boarding)
    if (parkedOnly && isHanoiBoarding() && !hanoiReady.kickstandUp) {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -10 + bounce);
      ctx.lineTo(-14, 12);
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(-14, 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny heart decal on side
    drawHeart(-12, -20 + bounce, 5.5, "#fff", 0.9);

    ctx.restore();
  }

  function drawSpeechBubble(sx, sy, text) {
    if (!text) return;
    ctx.save();
    ctx.font = "700 13px Quicksand, sans-serif";
    const padX = 14;
    const textW = ctx.measureText(text).width;
    const w = Math.min(Math.max(120, textW + padX * 2), 340);
    const h = 36;
    const bx = Math.max(12, Math.min(width - w - 12, sx - w / 2));
    const by = sy - h;

    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.strokeStyle = "#ff7aa8";
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, w, h, 14);
    ctx.fill();
    ctx.stroke();

    // Little tail pointing down
    const tailX = Math.max(bx + 18, Math.min(bx + w - 18, sx));
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.moveTo(tailX - 7, by + h - 1);
    ctx.lineTo(tailX + 7, by + h - 1);
    ctx.lineTo(tailX, by + h + 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#4a2e39";
    ctx.textAlign = "center";
    ctx.fillText(text, bx + w / 2, by + 22);
    ctx.restore();
  }

  // ==================== SHARED SKY & STARS ====================
  function drawStarrySky(topColor, midColor, botColor, starAlpha) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, topColor);
    sky.addColorStop(0.55, midColor);
    sky.addColorStop(1, botColor);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    if (starAlpha > 0.02) {
      stars.forEach((s) => {
        const tw = 0.55 + Math.sin(time * 2.4 + s.phase) * 0.45;
        ctx.fillStyle = `rgba(255, 250, 224, ${starAlpha * tw})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function drawClouds(alpha = 0.72) {
    clouds.forEach((c) => {
      const sx = ((c.x - cameraX * 0.18 + time * c.speed) % (width + 420)) - 180;
      ctx.save();
      ctx.translate(sx, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(26, -8, 32, 0, Math.PI * 2);
      ctx.arc(58, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // ==================== STAGE 1: OFFICE ====================
  function drawOfficeScene() {
    drawStarrySky("#ffe7df", "#fff2e6", "#ffdbe8", 0);
    drawClouds(0.65);

    // Tall office wall backdrop
    const wallTop = Math.max(85, groundY - 295);
    ctx.fillStyle = "#fff8f4";
    ctx.fillRect(0, wallTop, width, groundY - wallTop + 6);

    // Decorative header strip
    ctx.fillStyle = "#f9dce6";
    ctx.fillRect(0, wallTop, width, 12);

    // Repeating tall windows showing soft daylight sky
    const winStep = 260;
    const firstWin = Math.floor(cameraX / winStep) * winStep;
    for (let wx = firstWin - winStep; wx < cameraX + width + winStep; wx += winStep) {
      const sx = wx - cameraX;
      const wg = ctx.createLinearGradient(0, wallTop + 34, 0, wallTop + 190);
      wg.addColorStop(0, "#cfe9ff");
      wg.addColorStop(1, "#ffeef4");
      ctx.fillStyle = wg;
      roundRect(ctx, sx + 40, wallTop + 36, 130, 140, 14);
      ctx.fill();
      ctx.strokeStyle = "#f3d5e0";
      ctx.lineWidth = 4;
      ctx.stroke();

      // Window cross bars
      ctx.beginPath();
      ctx.moveTo(sx + 105, wallTop + 36);
      ctx.lineTo(sx + 105, wallTop + 176);
      ctx.moveTo(sx + 40, wallTop + 106);
      ctx.lineTo(sx + 170, wallTop + 106);
      ctx.stroke();

      // Cozy hanging lamp between windows
      ctx.strokeStyle = "#c9a8b4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + 215, wallTop + 12);
      ctx.lineTo(sx + 215, wallTop + 58);
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(sx + 215, wallTop + 64, 12, Math.PI, 0);
      ctx.fill();

      // Office desk & monitor
      const deskY = groundY - 46;
      ctx.fillStyle = "#d9b8a2";
      roundRect(ctx, sx + 10, deskY, 120, 10, 4);
      ctx.fill();
      ctx.fillStyle = "#bfa08c";
      ctx.fillRect(sx + 22, deskY + 10, 8, 42);
      ctx.fillRect(sx + 110, deskY + 10, 8, 42);
      // Monitor
      ctx.fillStyle = "#4b5563";
      roundRect(ctx, sx + 42, deskY - 34, 48, 28, 4);
      ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(sx + 46, deskY - 30, 40, 20);
      ctx.fillStyle = "#6b7280";
      ctx.fillRect(sx + 62, deskY - 6, 8, 6);

      // Potted plant
      const px = sx + 195;
      ctx.fillStyle = "#e07a5f";
      ctx.beginPath();
      ctx.moveTo(px - 12, groundY - 22);
      ctx.lineTo(px + 12, groundY - 22);
      ctx.lineTo(px + 9, groundY + 4);
      ctx.lineTo(px - 9, groundY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#6fa58e";
      ctx.beginPath();
      ctx.ellipse(px - 7, groundY - 34, 10, 16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(px + 8, groundY - 32, 10, 15, 0.35, 0, Math.PI * 2);
      ctx.ellipse(px, groundY - 44, 9, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm office wood floor
    const floor = ctx.createLinearGradient(0, groundY, 0, height);
    floor.addColorStop(0, "#ebd3bf");
    floor.addColorStop(1, "#cfa98e");
    ctx.fillStyle = floor;
    ctx.fillRect(0, groundY, width, height - groundY);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(0, groundY, width, 4);

    // Subtle floor tiles
    const tileStep = 90;
    const firstTile = Math.floor(cameraX / tileStep) * tileStep;
    ctx.strokeStyle = "rgba(130, 90, 68, 0.14)";
    ctx.lineWidth = 1.5;
    for (let tx = firstTile; tx < cameraX + width + tileStep; tx += tileStep) {
      const sx = tx - cameraX;
      ctx.beginPath();
      ctx.moveTo(sx, groundY + 4);
      ctx.lineTo(sx - 28, height);
      ctx.stroke();
    }
  }

  // ==================== STAGE 2: HANOI STREETS ====================
  function drawHanoiLandmark(sx, landmark) {
    ctx.save();
    ctx.translate(sx, groundY);
    if (landmark === "aeon") {
      // Wide bright shopping mall facade
      ctx.fillStyle = "#fdf2f8";
      roundRect(ctx, -135, -155, 270, 155, 14);
      ctx.fill();
      ctx.fillStyle = "#db2777";
      roundRect(ctx, -120, -142, 240, 32, 8);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 16px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("AEON MALL", 0, -120);
      // Warm glass entrance
      ctx.fillStyle = "rgba(255, 232, 175, 0.8)";
      for (let i = -95; i <= 65; i += 48) {
        roundRect(ctx, i, -85, 36, 82, 6);
        ctx.fill();
      }
    } else if (landmark === "lotte") {
      // Sleek modern glass towers
      const grad = ctx.createLinearGradient(0, -240, 0, 0);
      grad.addColorStop(0, "#1e3a8a");
      grad.addColorStop(1, "#60a5fa");
      ctx.fillStyle = grad;
      roundRect(ctx, -95, -230, 88, 230, 10);
      ctx.fill();
      roundRect(ctx, 10, -195, 92, 195, 10);
      ctx.fill();
      // Sparkling windows
      ctx.fillStyle = "rgba(255, 244, 200, 0.65)";
      for (let wy = -210; wy < -20; wy += 24) {
        for (let wx = -82; wx < -16; wx += 18) ctx.fillRect(wx, wy, 9, 12);
      }
      for (let wy = -175; wy < -20; wy += 24) {
        for (let wx = 24; wx < 88; wx += 18) ctx.fillRect(wx, wy, 9, 12);
      }
      ctx.fillStyle = "#fff";
      ctx.font = "700 13px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("LOTTE", -50, -238);
    } else if (landmark === "westlake") {
      // Shimmering sunset water reflection
      const lakeGrad = ctx.createLinearGradient(0, -76, 0, 0);
      lakeGrad.addColorStop(0, "#fb923c");
      lakeGrad.addColorStop(1, "#fda4af");
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(-190, -72, 380, 72);
      ctx.fillStyle = "rgba(255, 244, 190, 0.5)";
      ctx.beginPath();
      ctx.arc(0, -72, 42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(-55 + r * 14, -52 + r * 12, 110 - r * 28, 4);
      }
    } else if (landmark === "hoankiem") {
      // Hoàn Kiếm lake + Tháp Rùa silhouette
      const lakeGrad = ctx.createLinearGradient(0, -82, 0, 0);
      lakeGrad.addColorStop(0, "#312e81");
      lakeGrad.addColorStop(1, "#6d28d9");
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(-200, -82, 400, 82);
      // Turtle island
      ctx.fillStyle = "#3f6212";
      ctx.beginPath();
      ctx.ellipse(0, -40, 58, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tháp Rùa tower
      ctx.fillStyle = "#fde68a";
      roundRect(ctx, -22, -98, 44, 54, 4);
      ctx.fill();
      roundRect(ctx, -16, -124, 32, 26, 3);
      ctx.fill();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(-26, -98);
      ctx.lineTo(0, -110);
      ctx.lineTo(26, -98);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-20, -124);
      ctx.lineTo(0, -142);
      ctx.lineTo(20, -124);
      ctx.closePath();
      ctx.fill();
      // Golden glow on water
      ctx.fillStyle = "rgba(253, 230, 138, 0.25)";
      ctx.fillRect(-24, -36, 48, 28);
    } else if (landmark === "cinema") {
      // Cozy classic movie theater / cinema marquee
      ctx.fillStyle = "#4a192c";
      roundRect(ctx, -118, -168, 236, 168, 12);
      ctx.fill();
      // Decorative side columns
      ctx.fillStyle = "#7c2d4a";
      ctx.fillRect(-108, -158, 16, 158);
      ctx.fillRect(92, -158, 16, 158);
      // Glowing marquee signboard (Beta Cinemas)
      ctx.fillStyle = "#0b2545";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      roundRect(ctx, -96, -152, 192, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "700 17px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★ BETA CINEMAS ★", 0, -125);
      // Twinkling marquee bulbs
      for (let i = -84; i <= 84; i += 21) {
        const blink = Math.sin(time * 6 + i * 0.1) > 0 ? "#fff7d6" : "#38bdf8";
        ctx.fillStyle = blink;
        ctx.beginPath();
        ctx.arc(i, -152, 3, 0, Math.PI * 2);
        ctx.arc(i, -110, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Red carpet & lit entrance doors
      ctx.fillStyle = "#fde68a";
      roundRect(ctx, -38, -76, 76, 76, 6);
      ctx.fill();
      ctx.fillStyle = "#9f1239";
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(26, 0);
      ctx.lineTo(42, 12);
      ctx.lineTo(-42, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#7c2d4a";
      ctx.fillRect(-2, -76, 4, 76);
    } else {
      // Cozy Hà Nội street houses & café awning
      ctx.fillStyle = "#fef3c7";
      roundRect(ctx, -82, -138, 72, 138, 6);
      ctx.fill();
      ctx.fillStyle = "#ffe4e6";
      roundRect(ctx, 4, -116, 76, 116, 6);
      ctx.fill();
      // Awning
      ctx.fillStyle = "#ef4444";
      roundRect(ctx, -86, -54, 80, 14, 4);
      ctx.fill();
      // Warm windows
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(-62, -112, 18, 24);
      ctx.fillRect(-34, -112, 18, 24);
      ctx.fillRect(22, -92, 18, 22);
      ctx.fillRect(50, -92, 18, 22);
    }
    ctx.restore();
  }

  function drawHanoiScene(progress) {
    const top = samplePalette([[126, 198, 248], [248, 178, 146], [98, 68, 132], [22, 24, 58]], progress);
    const mid = samplePalette([[198, 230, 252], [255, 206, 178], [164, 96, 142], [44, 34, 82]], progress);
    const bot = samplePalette([[255, 242, 224], [255, 222, 196], [234, 152, 158], [88, 56, 108]], progress);
    drawStarrySky(top, mid, bot, Math.max(0, (progress - 0.45) / 0.55));
    drawClouds(Math.max(0.18, 0.72 - progress * 0.5));

    // Distant city skyline parallax
    ctx.fillStyle = samplePalette([[180, 206, 228], [190, 140, 152], [92, 66, 108], [32, 30, 62]], progress);
    const bStep = 140;
    const firstB = Math.floor((cameraX * 0.35) / bStep) * bStep;
    for (let bx = firstB - bStep; bx < cameraX * 0.35 + width + bStep; bx += bStep) {
      const sx = bx - cameraX * 0.35;
      const h = 70 + Math.abs(Math.sin(bx * 0.03)) * 90;
      ctx.fillRect(sx, groundY - h, 96, h);
    }

    // Landmark per milestone
    stageGifts.forEach((g) => {
      const sx = g.x - cameraX;
      if (sx < -280 || sx > width + 280) return;
      drawHanoiLandmark(sx, g.data.landmark);
    });

    // Sidewalk trees
    const tStep = 240;
    const firstT = Math.floor(cameraX / tStep) * tStep;
    for (let tx = firstT - tStep; tx < cameraX + width + tStep; tx += tStep) {
      const sx = tx - cameraX;
      ctx.fillStyle = "#6b4f44";
      ctx.fillRect(sx - 5, groundY - 72, 10, 72);
      ctx.fillStyle = samplePalette([[92, 170, 114], [102, 150, 96], [62, 102, 82], [38, 66, 64]], progress);
      ctx.beginPath();
      ctx.arc(sx, groundY - 94, 34, 0, Math.PI * 2);
      ctx.arc(sx - 24, groundY - 78, 22, 0, Math.PI * 2);
      ctx.arc(sx + 24, groundY - 78, 22, 0, Math.PI * 2);
      ctx.fill();

      // Street lamp
      const lx = sx + 120;
      ctx.fillStyle = "#3f3842";
      ctx.fillRect(lx - 3, groundY - 122, 6, 122);
      ctx.fillStyle = "#fff1c9";
      ctx.beginPath();
      ctx.arc(lx, groundY - 128, 9, 0, Math.PI * 2);
      ctx.fill();
      if (progress > 0.25) {
        const halo = ctx.createRadialGradient(lx, groundY - 128, 3, lx, groundY - 128, 56);
        halo.addColorStop(0, `rgba(255, 224, 140, ${0.5 * Math.min(1, progress)})`);
        halo.addColorStop(1, "rgba(255, 224, 140, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, groundY - 128, 56, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Asphalt road
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(0, groundY - 6, width, 12);
    const roadGrad = ctx.createLinearGradient(0, groundY + 6, 0, height);
    roadGrad.addColorStop(0, "#4b5563");
    roadGrad.addColorStop(1, "#374151");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY + 6, width, height - groundY);

    // Dashed lane line
    const dashStep = 100;
    const firstDash = Math.floor(cameraX / dashStep) * dashStep;
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    for (let dx = firstDash; dx < cameraX + width + dashStep; dx += dashStep) {
      ctx.fillRect(dx - cameraX, groundY + 42, 48, 5);
    }
  }

  // ==================== STAGE 3: FINALE (FIREWORKS + LETTER) ====================
  function drawFinaleScene() {
    drawStarrySky("#0b1026", "#1f1d47", "#4c2658", 0.95);

    // Crescent moon
    ctx.save();
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.16, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16183b";
    ctx.beginPath();
    ctx.arc(width * 0.82 - 10, height * 0.16 - 5, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lake water reflecting night sky & fireworks
    const waterGrad = ctx.createLinearGradient(0, groundY - 24, 0, height);
    waterGrad.addColorStop(0, "#242152");
    waterGrad.addColorStop(1, "#12102a");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, groundY - 24, width, height - groundY + 24);

    // Soft shimmering water streaks
    ctx.fillStyle = "rgba(255, 224, 238, 0.12)";
    for (let i = 0; i < 6; i++) {
      const rx = ((i * 210 + Math.sin(time + i) * 35) % (width + 120)) - 60;
      ctx.fillRect(rx, groundY + 8 + i * 20, 90, 3);
    }

    // Distant Tháp Rùa glow on horizon
    ctx.save();
    ctx.translate(width * 0.22, groundY - 24);
    ctx.fillStyle = "#312e81";
    ctx.fillRect(-30, -34, 60, 34);
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(-16, -54, 32, 22);
    ctx.restore();

    // Ground pier/promenade
    ctx.fillStyle = "#2d2240";
    ctx.fillRect(0, groundY, width, 44);
    ctx.fillStyle = "rgba(255, 214, 230, 0.35)";
    ctx.fillRect(0, groundY, width, 3);

    // Parked motorbike nearby
    drawMotorbikeWithCouple(width * 0.5 + 115, groundY + 14, -1, 0, false, 1, true);

    // Couple standing side by side watching fireworks
    drawCharacter(width * 0.5 - 24, groundY + 14, {
      facing: 1,
      walkCycle: 0,
      hair: CFG.couple?.yourHair || "#3b2f2f",
      outfit: CFG.couple?.yourOutfit || "#6fa8dc",
      skin: CFG.couple?.characterSkin || "#ffe0cc",
      isGuy: true
    });
    drawCharacter(width * 0.5 + 18, groundY + 14, {
      facing: -1,
      walkCycle: 0,
      hair: CFG.couple?.partnerHair || "#5c3d2e",
      outfit: CFG.couple?.partnerOutfit || "#ff7fa5",
      skin: CFG.couple?.characterSkin || "#ffe0cc",
      isGuy: false
    });

    // Floating heart above the couple
    drawHeart(width * 0.5 - 3, groundY - 76 + Math.sin(time * 2.5) * 6, 12, "#ff7aa8", 0.95);
  }

  // ==================== GIFTS, GATE & COLLECTIBLES ====================
  function drawCollectibles() {
    stageCollectibles.forEach((c) => {
      if (c.collected) return;
      const sx = c.x - cameraX;
      if (sx < -30 || sx > width + 30) return;
      const bob = Math.sin(time * 3.6 + c.phase) * 6;
      drawHeart(sx, groundY - c.yOffset + bob, 9, "#ff6b9a", 0.92);
      drawHeart(sx - 2, groundY - c.yOffset + bob + 1, 3.5, "#ffd6e6", 0.85);
    });
  }

  function drawGifts() {
    stageGifts.forEach((g) => {
      const sx = g.x - cameraX;
      if (sx < -120 || sx > width + 120) return;

      const isNear = Math.abs(player.x - g.x) < 76 && mode === "playing";
      const bob = g.opened ? 0 : Math.sin(time * 3 + g.bounceOffset) * 5;
      const color = g.data.color || "#ff8fab";

      if (g.opened && g.openAnim < 1) g.openAnim = Math.min(1, g.openAnim + 0.05);

      ctx.save();
      ctx.translate(sx, groundY + 12);

      // Office guy waiting at confession milestone!
      if (currentStage === "office" && g.index === stageGifts.length - 1) {
        drawCharacter(46, 0, {
          facing: -1,
          walkCycle: 0,
          hair: CFG.couple?.yourHair || "#3b2f2f",
          outfit: CFG.couple?.yourOutfit || "#6fa8dc",
          skin: CFG.couple?.characterSkin || "#ffe0cc",
          isGuy: true
        });
      }

      // Highlight glow
      if (!g.opened || isNear) {
        const glow = ctx.createRadialGradient(0, -28 + bob, 6, 0, -28 + bob, isNear ? 60 : 42);
        glow.addColorStop(0, isNear ? "rgba(255, 224, 150, 0.78)" : "rgba(255, 190, 215, 0.5)");
        glow.addColorStop(1, "rgba(255, 200, 220, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -28 + bob, isNear ? 60 : 42, 0, Math.PI * 2);
        ctx.fill();
      }

      // Location sign for Hanoi stage (auto-resize & wrap long labels)
      let nearPillY = -158;
      if (currentStage === "hanoi") {
        const signText = (g.data.location || g.data.title || "").trim();
        ctx.font = "700 12px Quicksand, sans-serif";
        ctx.textAlign = "center";

        const maxLineW = 190;
        const lines = [];
        if (ctx.measureText(signText).width <= maxLineW) {
          lines.push(signText);
        } else {
          const words = signText.split(/\s+/);
          let cur = "";
          for (const w of words) {
            const next = cur ? cur + " " + w : w;
            if (cur && ctx.measureText(next).width > maxLineW) {
              lines.push(cur);
              cur = w;
            } else {
              cur = next;
            }
          }
          if (cur) lines.push(cur);
        }

        const widest = lines.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 0);
        const signW = Math.min(240, Math.max(128, widest + 24));
        const lineH = 15;
        const signH = Math.max(30, lines.length * lineH + 14);
        const signTop = -98 - signH;
        nearPillY = signTop - 30;

        ctx.fillStyle = "#374151";
        ctx.fillRect(-2, -110, 4, 110);
        ctx.fillStyle = g.opened ? "#fff" : "#fef3c7";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        roundRect(ctx, -signW / 2, signTop, signW, signH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#3b232a";
        ctx.textBaseline = "middle";
        const startY = signTop + signH / 2 - ((lines.length - 1) * lineH) / 2;
        lines.forEach((ln, li) => {
          ctx.fillText(ln, 0, startY + li * lineH, signW - 16);
        });
        ctx.textBaseline = "alphabetic";
      }

      // Gift box
      ctx.fillStyle = color;
      roundRect(ctx, -20, -34 + bob, 40, 32, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.fillRect(-4, -34 + bob, 8, 32);

      // Lid
      ctx.save();
      ctx.translate(0, -36 + bob);
      ctx.rotate(-g.openAnim * 0.65);
      ctx.fillStyle = color;
      roundRect(ctx, -23, -10, 46, 12, 4);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(-4, -10, 8, 12);
      ctx.restore();

      // Label above gift
      if (currentStage === "office") {
        ctx.fillStyle = "rgba(74, 46, 57, 0.85)";
        ctx.font = "700 12px Quicksand, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(g.data.icon + " " + g.data.title, 0, -64 + bob);
      }

      if (isNear) {
        const isCinema = g.data.type === "cinema";
        ctx.fillStyle = "rgba(74, 46, 57, 0.9)";
        roundRect(ctx, -56, nearPillY, 112, 24, 12);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "700 11.5px Quicksand, sans-serif";
        ctx.textAlign = "center";
        const label = isCinema ? "Vào rạp (E)" : (g.opened ? "Xem lại (E)" : "Mở (E)");
        ctx.fillText(label, 0, nearPillY + 16);
      }

      ctx.restore();
    });
  }

  function drawStageGate() {
    if (currentStage === "finale") return;
    const sx = stageArchX - cameraX;
    if (sx < -200 || sx > width + 200) return;

    const cfg = STAGES_CFG[currentStage] || {};
    ctx.save();
    ctx.translate(sx, groundY + 12);

    // Archway pillars
    ctx.fillStyle = "#fff8f2";
    roundRect(ctx, -64, -165, 16, 165, 8);
    ctx.fill();
    roundRect(ctx, 48, -165, 16, 165, 8);
    ctx.fill();

    // Arch top
    ctx.strokeStyle = "#ff7aa8";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, -152, 56, Math.PI, 0);
    ctx.stroke();

    // Mini motorbike preview at Office gate
    if (currentStage === "office") {
      drawMotorbikeWithCouple(0, -2, 1, 0, false, 0, true);
    } else {
      drawHeart(0, -108 + Math.sin(time * 2.5) * 5, 14, "#ffd166", 0.95);
    }

    // Gate banner text
    ctx.fillStyle = "rgba(74, 46, 57, 0.9)";
    roundRect(ctx, -102, -234, 204, 30, 15);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "700 12.5px Quicksand, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(cfg.gateLabel || "Qua ải tiếp →", 0, -214);

    ctx.restore();
  }

  function drawPetals() {
    if (currentStage === "finale") return;
    petals.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawParticles() {
    particles.forEach((p) => {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      const sx = currentStage === "finale" ? p.x : p.x - cameraX;
      if (p.shape === "heart") {
        drawHeart(sx, p.y, p.size, p.color, alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // ==================== UPDATE & RENDER LOOP ====================
  let lastTime = performance.now();

  function update(dt) {
    time += dt;

    // Update petals
    petals.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.y > height + 20) {
        p.y = -15;
        p.x = Math.random() * (width + 180);
      }
      if (p.x < -30) p.x = width + 20;
    });

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (currentStage === "finale" ? 115 : 155) * dt;
      if (p.life >= p.maxLife) particles.splice(i, 1);
    }

    // Fireworks at finale
    if (mode === "playing" && currentStage === "finale") {
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        fireworkTimer = 0.72 + Math.random() * 0.55;
        spawnFirework(
          width * 0.15 + Math.random() * width * 0.7,
          height * 0.14 + Math.random() * height * 0.28
        );
      }
      return;
    }

    if (funnyBubble.timer > 0) funnyBubble.timer = Math.max(0, funnyBubble.timer - dt);
    if (bikeShakeTimer > 0) bikeShakeTimer = Math.max(0, bikeShakeTimer - dt);

    // Movement in playable stages
    const speed = currentStage === "hanoi" ? 360 : 270;
    let moveDir = 0;

    if (mode === "playing" && !isAnyModalOpen()) {
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;
      if (moveDir !== 0) {
        player.targetX = null;
      } else if (player.targetX !== null) {
        const diff = player.targetX - player.x;
        if (Math.abs(diff) > 12) moveDir = Math.sign(diff);
        else player.targetX = null;
      }

      // Funny gate: cannot ride off until helmet is on AND kickstand is up!
      if (isHanoiBoarding() && moveDir !== 0) {
        if (bikeShakeTimer <= 0) {
          bikeShakeTimer = 0.3;
          sfxBoop();
          if (!hanoiReady.helmetOn) {
            setBubble("Ơ kìa, anh không đội mũ cho em à? 😤", 2.8, "her");
          } else {
            setBubble("Không gạt chân chống cho em à? Không lên xe đâu! 😤", 3.0, "her");
          }
        }
        player.targetX = null;
        moveDir = 0;
      }
    }

    player.vx = moveDir * speed;
    player.x = Math.max(70, Math.min(stageArchX - 18, player.x + player.vx * dt));

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.walkCycle += dt * 11;
      player.wheelAngle += dt * 11 * moveDir;
      if (currentStage === "hanoi") {
        player.exhaustTimer -= dt;
        if (player.exhaustTimer <= 0) {
          player.exhaustTimer = 0.12;
          particles.push({
            x: player.x - moveDir * 44,
            y: groundY - 4,
            vx: -moveDir * 35,
            vy: -24 - Math.random() * 14,
            size: 5 + Math.random() * 3,
            life: 0,
            maxLife: 0.45,
            color: Math.random() > 0.6 ? "#ffd6e6" : "rgba(255,255,255,0.65)",
            shape: Math.random() > 0.7 ? "heart" : "dot"
          });
        }
      } else {
        player.stepHeartTimer -= dt;
        if (player.stepHeartTimer <= 0) {
          player.stepHeartTimer = 0.32;
          particles.push({
            x: player.x - moveDir * 10,
            y: groundY - 8,
            vx: -moveDir * 15,
            vy: -36,
            size: 4.5,
            life: 0,
            maxLife: 0.7,
            color: "#ff9ebb",
            shape: "heart"
          });
        }
      }
    } else {
      player.walkCycle = 0;
    }

    if (mode === "playing") {
      stageCollectibles.forEach((c) => {
        if (!c.collected && Math.abs(player.x - c.x) < 42) {
          c.collected = true;
          heartsCollected += 1;
          heartCountText.textContent = String(heartsCollected);
          spawnBurst(c.x, groundY - c.yOffset, 6, "#ff7aa8");
          sfxHeart();
        }
      });

      const target = getNearbyTarget();
      if (target && !isAnyModalOpen()) {
        btnAction.classList.remove("hidden");
        if (target.type === "boarding") {
          btnActionText.textContent = target.step === "helmet"
            ? "🪖 Đội mũ cho em"
            : "🦶 Gạt chân chống";
        } else if (target.type === "gift") {
          if (target.gift.data.type === "cinema") {
            btnActionText.textContent = "Vào rạp xem phim";
          } else {
            btnActionText.textContent = target.gift.opened ? "Xem lại" : "Mở kỷ niệm";
          }
        } else {
          btnActionText.textContent = currentStage === "office" ? "Qua Ải 2 →" : "Chặng cuối →";
        }
      } else {
        btnAction.classList.add("hidden");
      }
    }

    const desiredCam = mode === "playing" ? player.x - width * 0.4 + player.facing * 26 : 0;
    const maxCam = Math.max(0, stageEndX - width);
    const clampedCam = Math.max(0, Math.min(maxCam, desiredCam));
    cameraX += (clampedCam - cameraX) * Math.min(1, dt * 6.5);
  }

  function render() {
    if (mode === "intro") {
      drawStarrySky("#120d26", "#231942", "#47255c", 0.92);
      return;
    }
    if (currentStage === "finale") {
      drawFinaleScene();
      drawParticles();
      return;
    }

    const progress = Math.max(0, Math.min(1, (player.x - START_X) / Math.max(1, stageArchX - START_X)));
    if (currentStage === "office") drawOfficeScene();
    else drawHanoiScene(progress);

    drawCollectibles();
    drawGifts();
    drawStageGate();

    if (currentStage === "hanoi") {
      const shake = bikeShakeTimer > 0 ? Math.sin(bikeShakeTimer * 50) * 5 : 0;
      const bikeX = player.x - cameraX + shake;
      if (isHanoiBoarding()) {
        // Parked bike waiting for helmet + kickstand check
        drawMotorbikeWithCouple(bikeX + 26, groundY + 26, 1, 0, false, progress, true);
        // Guy wearing blue helmet waiting beside the bike
        drawCharacter(bikeX - 6, groundY + 18, {
          facing: -1,
          walkCycle: 0,
          hair: CFG.couple?.yourHair || "#3b2f2f",
          outfit: CFG.couple?.yourOutfit || "#6fa8dc",
          skin: CFG.couple?.characterSkin || "#ffe0cc",
          isGuy: true,
          helmetColor: "#93c5fd"
        });
        // Girl waiting (bare head until he puts on her helmet!)
        drawCharacter(bikeX - 48, groundY + 18, {
          facing: 1,
          walkCycle: 0,
          hair: CFG.couple?.partnerHair || "#5c3d2e",
          outfit: CFG.couple?.partnerOutfit || "#ff7fa5",
          skin: CFG.couple?.characterSkin || "#ffe0cc",
          isGuy: false,
          helmetColor: hanoiReady.helmetOn ? "#ffe0ec" : null
        });

        const bubbleText = funnyBubble.timer > 0
          ? funnyBubble.text
          : (!hanoiReady.helmetOn
              ? "Đội mũ cho em đi anh! 🪖"
              : "Gạt chân chống cho em nữa! 🦶");
        const bubbleAnchor = funnyBubble.who === "him" ? bikeX - 6 : bikeX - 48;
        drawSpeechBubble(bubbleAnchor, groundY - 76, bubbleText);
      } else {
        drawMotorbikeWithCouple(bikeX, groundY + 26, player.facing, player.wheelAngle, Math.abs(player.vx) > 5, progress, false);
        if (funnyBubble.timer > 0) {
          drawSpeechBubble(bikeX, groundY - 78, funnyBubble.text);
        }
      }
    } else {
      drawCharacter(player.x - cameraX, groundY + 12, {
        facing: player.facing,
        walkCycle: player.walkCycle,
        hair: CFG.couple?.partnerHair || "#5c3d2e",
        outfit: CFG.couple?.partnerOutfit || "#ff7fa5",
        skin: CFG.couple?.characterSkin || "#ffe0cc",
        isGuy: false
      });
    }

    drawPetals();
    drawParticles();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ==================== RESIZE ====================
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    groundY = Math.min(height - 135, Math.max(260, height * 0.72));
  }

  window.addEventListener("resize", resize);

  // ==================== CONTROLS ====================
  startBtn.addEventListener("click", () => {
    mode = "intro";
    titleScreen.classList.add("hidden");
    introScreen.classList.remove("hidden");
    ensureAudioCtx();
    startBgMusic();
    sfxHeart();
  });

  introNextBtn.addEventListener("click", () => {
    enterStage("office");
  });

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    updateSoundUI();
    if (soundEnabled) sfxHeart();
  });

  mapToggleBtn.addEventListener("click", () => {
    renderMapModal();
    mapModal.classList.remove("hidden");
  });

  finaleLetterFab.addEventListener("click", () => {
    openFinaleLetter();
  });

  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-close");
      if (id === "memoryModal") closeMemory();
      else if (id === "cinemaModal") closeCinema();
      else document.getElementById(id)?.classList.add("hidden");
    });
  });

  closeCinemaBtn.addEventListener("click", closeCinema);
  leaveCinemaBtn.addEventListener("click", closeCinema);

  prevMemoryBtn.addEventListener("click", () => {
    if (currentMemoryIndex > 0) openMemory(currentMemoryIndex - 1);
  });

  closeMemoryBtn.addEventListener("click", closeMemory);

  openEnvelopeBtn.addEventListener("click", () => {
    envelopeView.classList.add("hidden");
    letterPaper.classList.remove("hidden");
    sfxOpenGift();
    spawnFirework(width * 0.3, height * 0.22);
    spawnFirework(width * 0.7, height * 0.24);
  });

  openEnvelopeBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelopeBtn.click();
    }
  });

  closeLetterBtn.addEventListener("click", () => {
    letterModal.classList.add("hidden");
  });

  admireBtn.addEventListener("click", () => {
    letterModal.classList.add("hidden");
    showToast("Chạm bất cứ đâu trên bầu trời để bắn thêm pháo hoa nhé 🎆", 3400);
  });

  replayBtn.addEventListener("click", resetGame);

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea") return;
    if (mode === "title" && (e.key === "Enter" || e.key === " ")) {
      if (!isAnyModalOpen()) startBtn.click();
      return;
    }
    if (mode === "intro" && (e.key === "Enter" || e.key === " ")) {
      if (!isAnyModalOpen()) introNextBtn.click();
      return;
    }
    if (mode !== "playing") return;

    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
    else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
    else if (e.key === " " || e.key.toLowerCase() === "e" || e.key === "Enter") {
      if (!isAnyModalOpen() && currentStage !== "finale") {
        e.preventDefault();
        triggerInteract();
      }
    } else if (e.key === "Escape") {
      if (!memoryModal.classList.contains("hidden")) closeMemory();
      if (!cinemaModal.classList.contains("hidden")) closeCinema();
      mapModal.classList.add("hidden");
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
  });

  function bindHoldButton(btn, dirKey) {
    const down = (e) => {
      e.preventDefault();
      keys[dirKey] = true;
      btn.classList.add("active");
    };
    const up = (e) => {
      e.preventDefault();
      keys[dirKey] = false;
      btn.classList.remove("active");
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointerleave", up);
    btn.addEventListener("pointercancel", up);
  }

  bindHoldButton(btnLeft, "left");
  bindHoldButton(btnRight, "right");
  btnAction.addEventListener("click", triggerInteract);

  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "playing" || isAnyModalOpen()) return;
    ensureAudioCtx();
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (currentStage === "finale") {
      spawnFirework(clickX, Math.min(clickY, groundY - 60));
      return;
    }

    const worldX = clickX + cameraX;
    for (const g of stageGifts) {
      if (Math.abs(worldX - g.x) < 55 && Math.abs(player.x - g.x) < 110) {
        openMemory(g.index);
        return;
      }
    }
    if (Math.abs(worldX - stageArchX) < 100 && Math.abs(player.x - stageArchX) < 130) {
      triggerInteract();
      return;
    }
    player.targetX = Math.max(70, Math.min(stageArchX - 18, worldX));
  });

  // ==================== BOOT ====================
  loadSavedCustomizations();
  buildStageWorld("office");
  applyConfigText();
  resize();
  requestAnimationFrame(loop);
})();
