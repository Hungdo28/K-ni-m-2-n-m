(() => {
  "use strict";

  const CFG = window.GAME_CONFIG;
  if (!CFG) {
    console.error("Không tìm thấy GAME_CONFIG trong config.js");
    return;
  }

  const milestones = Array.isArray(CFG.milestones) ? CFG.milestones : [];

  // ==================== DOM ELEMENTS ====================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const titleScreen = document.getElementById("titleScreen");
  const startBtn = document.getElementById("startBtn");
  const hud = document.getElementById("hud");
  const daysCountText = document.getElementById("daysCountText");
  const titleDaysBadge = document.getElementById("titleDaysBadge");
  const giftProgressText = document.getElementById("giftProgressText");
  const progressDots = document.getElementById("progressDots");
  const heartCountText = document.getElementById("heartCountText");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const mapToggleBtn = document.getElementById("mapToggleBtn");
  const toastEl = document.getElementById("toast");

  const touchControls = document.getElementById("touchControls");
  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const btnAction = document.getElementById("btnAction");
  const btnActionText = document.getElementById("btnActionText");

  const mapModal = document.getElementById("mapModal");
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

  const letterModal = document.getElementById("letterModal");
  const envelopeView = document.getElementById("envelopeView");
  const openEnvelopeBtn = document.getElementById("openEnvelopeBtn");
  const letterPaper = document.getElementById("letterPaper");
  const closeLetterBtn = document.getElementById("closeLetterBtn");
  const admireBtn = document.getElementById("admireBtn");
  const replayBtn = document.getElementById("replayBtn");

  // ==================== AUDIO ENGINE (WEB AUDIO + OPTIONAL MP3) ====================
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

  function playNote(freq, duration = 0.25, delay = 0, volume = 0.08, type = "sine") {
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

  function sfxFinale() {
    [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5].forEach((n, i) => {
      playNote(n, 0.6, i * 0.1, 0.07, "sine");
    });
  }

  function startBgMusic() {
    if (!CFG.audio?.backgroundMusic || bgAudio) return;
    bgAudio = new Audio(CFG.audio.backgroundMusic);
    bgAudio.loop = true;
    bgAudio.volume = 0.35;
    if (soundEnabled) {
      bgAudio.play().catch(() => {});
    }
  }

  function updateSoundUI() {
    soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
    if (bgAudio) {
      if (soundEnabled) bgAudio.play().catch(() => {});
      else bgAudio.pause();
    }
  }

  // ==================== WORLD LAYOUT ====================
  const START_X = 160;
  const GAP_BETWEEN_GIFTS = 420;
  const FIRST_GIFT_X = 480;
  const FINALE_OFFSET = 460;
  const WORLD_END_X = FIRST_GIFT_X + Math.max(0, milestones.length - 1) * GAP_BETWEEN_GIFTS + FINALE_OFFSET + 220;
  const ARCH_X = WORLD_END_X - 240;

  const gifts = milestones.map((m, idx) => ({
    index: idx,
    data: m,
    x: FIRST_GIFT_X + idx * GAP_BETWEEN_GIFTS,
    opened: false,
    openAnim: 0,
    bounceOffset: idx * 0.9
  }));

  const collectibles = [];
  function populateCollectibles() {
    collectibles.length = 0;
    const segments = [
      [START_X + 120, FIRST_GIFT_X - 80]
    ];
    for (let i = 0; i < gifts.length - 1; i++) {
      segments.push([gifts[i].x + 110, gifts[i + 1].x - 110]);
    }
    if (gifts.length > 0) {
      segments.push([gifts[gifts.length - 1].x + 110, ARCH_X - 110]);
    }
    let id = 0;
    segments.forEach(([from, to]) => {
      const count = Math.max(1, Math.floor((to - from) / 115));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        collectibles.push({
          id: id++,
          x: from + (to - from) * t,
          yOffset: 68 + Math.sin(id * 1.7) * 20,
          collected: false,
          phase: Math.random() * Math.PI * 2
        });
      }
    });
  }

  // Decorative background elements
  const clouds = Array.from({ length: 14 }, (_, i) => ({
    x: i * 320 + Math.random() * 140,
    y: 45 + Math.random() * 130,
    scale: 0.65 + Math.random() * 0.85,
    speed: 6 + Math.random() * 10
  }));

  const stars = Array.from({ length: 65 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.52,
    size: 1 + Math.random() * 2.2,
    phase: Math.random() * Math.PI * 2
  }));

  const petals = Array.from({ length: 34 }, () => ({
    x: Math.random() * 1400,
    y: Math.random() * 700,
    size: 4 + Math.random() * 5,
    vx: -18 - Math.random() * 22,
    vy: 18 + Math.random() * 26,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 2.5,
    color: Math.random() > 0.35 ? "rgba(255, 190, 210, 0.85)" : "rgba(255, 224, 232, 0.9)"
  }));

  const trees = [];
  for (let x = 60; x < WORLD_END_X + 200; x += 210 + Math.random() * 90) {
    trees.push({
      x,
      scale: 0.8 + Math.random() * 0.48,
      type: Math.random() > 0.38 ? "blossom" : "pine",
      tint: Math.random()
    });
  }

  const lamps = [];
  for (let x = 280; x < ARCH_X - 80; x += 390) {
    lamps.push({ x });
  }

  const flowers = [];
  for (let x = 40; x < WORLD_END_X; x += 52 + Math.random() * 38) {
    flowers.push({
      x,
      color: ["#ff8fab", "#ffd166", "#ffffff", "#c4b5fd", "#ffa8a8"][Math.floor(Math.random() * 5)],
      size: 3.5 + Math.random() * 3,
      stem: 10 + Math.random() * 10
    });
  }

  const fireflies = Array.from({ length: 28 }, (_, i) => ({
    x: ARCH_X - 750 + Math.random() * 920,
    yOffset: 40 + Math.random() * 210,
    phase: i * 0.7,
    speed: 0.8 + Math.random() * 1.1
  }));

  // ==================== STATE ====================
  let width = window.innerWidth;
  let height = window.innerHeight;
  let groundY = height * 0.74;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let mode = "title"; // "title" | "playing"
  let time = 0;
  let cameraX = 0;
  let heartsCollected = 0;
  let currentMemoryIndex = -1;
  let finaleTriggered = false;
  let fireworksActive = false;
  let fireworkTimer = 0;
  let toastTimer = null;

  const player = {
    x: START_X,
    vx: 0,
    facing: 1,
    walkCycle: 0,
    targetX: null,
    stepHeartTimer: 0
  };

  const keys = { left: false, right: false };
  const particles = [];

  // ==================== INIT TEXT & DAYS ====================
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

    const days = computeLoveDays();
    if (days !== null) {
      daysCountText.textContent = `${days.toLocaleString("vi-VN")} ngày`;
      titleDaysBadge.textContent = `♥ Bên nhau ${days.toLocaleString("vi-VN")} ngày`;
    } else {
      daysCountText.textContent = "Yêu thương";
      titleDaysBadge.textContent = "♥ Hành trình của tụi mình";
    }

    // Final letter static fields
    const letter = CFG.finalLetter || {};
    document.getElementById("envelopeLabel").textContent = letter.badge || "Thư gửi người thương";
    document.getElementById("letterBadge").textContent = letter.badge || "Thư gửi người thương";
    document.getElementById("letterTitle").textContent = letter.title || "";
    document.getElementById("letterGreeting").textContent = letter.greeting || "";
    document.getElementById("letterClosing").textContent = letter.closing || "";
    document.getElementById("letterSignature").textContent = letter.signature || "";
    replayBtn.textContent = (letter.replayText || "Đi lại hành trình") + " ♥";

    const bodyEl = document.getElementById("letterBody");
    bodyEl.innerHTML = "";
    (letter.paragraphs || []).forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      bodyEl.appendChild(p);
    });

    renderProgress();
    updateSoundUI();
  }

  function renderProgress() {
    const opened = gifts.filter((g) => g.opened).length;
    giftProgressText.textContent = `${opened}/${gifts.length}`;
    heartCountText.textContent = String(heartsCollected);

    progressDots.innerHTML = "";
    gifts.forEach((g) => {
      const dot = document.createElement("span");
      dot.className = "progress-dot" + (g.opened ? " done" : "");
      progressDots.appendChild(dot);
    });
  }

  function showToast(msg, duration = 2800) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, duration);
  }

  // ==================== FALLBACK POLAROID SVG ILLUSTRATIONS ====================
  function buildMemorySVG(theme, color = "#ff8fab") {
    const palette = {
      meet: { bg1: "#ffe8d6", bg2: "#ffd6e0", accent: "#ff7aa8", icon: "☕" },
      date: { bg1: "#fff1c1", bg2: "#ffd6ba", accent: "#ff9f43", icon: "🎬" },
      trip: { bg1: "#d4f1ff", bg2: "#fff2cc", accent: "#38bdf8", icon: "🌊" },
      rain: { bg1: "#e0d7ff", bg2: "#dbeafe", accent: "#8b5cf6", icon: "☂️" },
      home: { bg1: "#ffe0e0", bg2: "#fff3d6", accent: "#ff6b6b", icon: "🎄" },
      star: { bg1: "#2d1f47", bg2: "#6b3d6d", accent: "#ffd166", icon: "✨" }
    }[theme] || { bg1: "#ffe6ee", bg2: "#fff5eb", accent: color, icon: "💖" };

    const isDark = theme === "star";
    const textColor = isDark ? "#ffe9f2" : "#6d4656";

    return `
      <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-${theme}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${palette.bg1}"/>
            <stop offset="100%" stop-color="${palette.bg2}"/>
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#g-${theme})"/>
        <circle cx="80" cy="70" r="38" fill="${palette.accent}" opacity="0.16"/>
        <circle cx="330" cy="220" r="56" fill="${palette.accent}" opacity="0.16"/>
        <circle cx="200" cy="138" r="68" fill="#ffffff" opacity="${isDark ? "0.14" : "0.62"}"/>
        <text x="200" y="156" text-anchor="middle" font-size="64">${palette.icon}</text>
        <g fill="${isDark ? "#ffd166" : palette.accent}" opacity="0.75">
          <text x="108" y="96" font-size="18">♥</text>
          <text x="292" y="108" font-size="14">♥</text>
          <text x="122" y="218" font-size="13">✦</text>
          <text x="278" y="210" font-size="16">✦</text>
        </g>
        <text x="200" y="254" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="14" font-weight="600" fill="${textColor}" opacity="0.82">
          Kỷ niệm đáng nhớ của tụi mình
        </text>
      </svg>
    `;
  }

  // ==================== MODALS & INTERACTION ====================
  function isAnyModalOpen() {
    return (
      !memoryModal.classList.contains("hidden") ||
      !letterModal.classList.contains("hidden") ||
      !mapModal.classList.contains("hidden")
    );
  }

  function openMemory(index) {
    const gift = gifts[index];
    if (!gift) return;
    currentMemoryIndex = index;

    if (!gift.opened) {
      gift.opened = true;
      spawnBurst(gift.x, groundY - 46, 22, gift.data.color || "#ff7aa8");
      sfxOpenGift();
      renderProgress();
    }

    const m = gift.data;
    memoryDate.textContent = m.date || "";
    memoryLocation.textContent = m.location || "";
    memoryTag.textContent = m.tag || `Chặng ${index + 1}`;
    memoryTitle.textContent = m.title || "";
    memoryMessage.textContent = m.message || "";

    memoryArt.innerHTML = buildMemorySVG(m.theme, m.color);

    if (m.photo && m.photo.trim() !== "") {
      memoryPhoto.classList.remove("hidden");
      memoryArt.classList.add("hidden");
      memoryPhoto.src = m.photo.trim();
      memoryPhoto.onerror = () => {
        memoryPhoto.classList.add("hidden");
        memoryArt.classList.remove("hidden");
      };
    } else {
      memoryPhoto.classList.add("hidden");
      memoryArt.classList.remove("hidden");
    }

    prevMemoryBtn.style.visibility = index > 0 ? "visible" : "hidden";
    closeMemoryBtn.textContent =
      index === gifts.length - 1 ? "Đến cổng hoa ♥" : "Đi tiếp thôi ♥";

    keys.left = false;
    keys.right = false;
    player.targetX = null;
    memoryModal.classList.remove("hidden");
  }

  function closeMemory() {
    memoryModal.classList.add("hidden");
    const unopened = gifts.filter((g) => !g.opened).length;
    if (unopened === 0 && !finaleTriggered) {
      showToast("Em đã mở hết quà rồi! Tiến tới cổng hoa cuối đường nhé 💕", 3400);
    }
  }

  function openFinale() {
    finaleTriggered = true;
    fireworksActive = true;
    sfxFinale();
    spawnFirework(ARCH_X, groundY - 220);
    spawnFirework(ARCH_X - 140, groundY - 190);
    spawnFirework(ARCH_X + 120, groundY - 210);

    envelopeView.classList.remove("hidden");
    letterPaper.classList.add("hidden");
    letterModal.classList.remove("hidden");
    keys.left = false;
    keys.right = false;
    player.targetX = null;
  }

  function renderMapList() {
    mapList.innerHTML = "";
    gifts.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-item" + (g.opened ? " opened" : "");
      btn.innerHTML = `
        <span class="map-item-icon">${g.data.icon || "🎁"}</span>
        <span class="map-item-info">
          <div class="map-item-title">${g.data.title}</div>
          <div class="map-item-date">${g.data.date || ""} • ${g.data.location || ""}</div>
        </span>
        <span class="map-item-status">${g.opened ? "💖" : "🎁"}</span>
      `;
      btn.addEventListener("click", () => {
        mapModal.classList.add("hidden");
        player.targetX = g.x - 10;
      });
      mapList.appendChild(btn);
    });

    const endBtn = document.createElement("button");
    endBtn.type = "button";
    endBtn.className = "map-item";
    endBtn.innerHTML = `
      <span class="map-item-icon">💌</span>
      <span class="map-item-info">
        <div class="map-item-title">Cổng hoa & Bức thư cuối</div>
        <div class="map-item-date">${CFG.couple?.yourName || "Anh"} đang chờ ở cuối đường</div>
      </span>
      <span class="map-item-status">✨</span>
    `;
    endBtn.addEventListener("click", () => {
      mapModal.classList.add("hidden");
      player.targetX = ARCH_X - 42;
    });
    mapList.appendChild(endBtn);
  }

  function resetGame() {
    gifts.forEach((g) => {
      g.opened = false;
      g.openAnim = 0;
    });
    populateCollectibles();
    heartsCollected = 0;
    player.x = START_X;
    player.vx = 0;
    player.facing = 1;
    player.targetX = null;
    cameraX = 0;
    finaleTriggered = false;
    fireworksActive = false;
    particles.length = 0;
    letterModal.classList.add("hidden");
    memoryModal.classList.add("hidden");
    mapModal.classList.add("hidden");
    renderProgress();
    showToast("Cùng dạo lại con đường kỷ niệm nhé ♥", 2400);
  }

  // ==================== PARTICLES & FIREWORKS ====================
  function spawnBurst(x, y, count = 16, color = "#ff7aa8") {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        color,
        shape: Math.random() > 0.35 ? "heart" : "dot"
      });
    }
  }

  function spawnFirework(x, y) {
    const colors = ["#ff7aa8", "#ffd166", "#a78bfa", "#7dd3fc", "#fff0f5", "#ff9e7d"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.12;
      const spd = 70 + Math.random() * 165;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 5,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.55,
        color,
        shape: i % 3 === 0 ? "heart" : "dot"
      });
    }
  }

  // ==================== NEAREST INTERACTABLE ====================
  function getNearbyTarget() {
    for (const g of gifts) {
      if (Math.abs(player.x - g.x) < 72) {
        return { type: "gift", gift: g };
      }
    }
    if (Math.abs(player.x - ARCH_X) < 92) {
      return { type: "arch" };
    }
    return null;
  }

  function triggerInteract() {
    const target = getNearbyTarget();
    if (!target) return;
    if (target.type === "gift") {
      openMemory(target.gift.index);
    } else if (target.type === "arch") {
      openFinale();
    }
  }

  // ==================== COLOR HELPERS ====================
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r},${g},${b})`;
  }

  function samplePalette(stops, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(scaled));
    return lerpColor(stops[i], stops[i + 1], scaled - i);
  }

  // ==================== DRAWING PRIMITIVES ====================
  function drawHeart(x, y, size, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(size * 0.5, -size * 0.25, size * 1.15, size * 0.25, 0, size * 1.1);
    ctx.bezierCurveTo(-size * 1.15, size * 0.25, -size * 0.5, -size * 0.25, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function drawSkyAndBackdrop(progress) {
    const topStops = [
      [255, 209, 220], // morning blush
      [255, 223, 186], // warm peach
      [255, 179, 150], // sunset coral
      [62, 46, 102]    // romantic twilight
    ];
    const botStops = [
      [255, 245, 238],
      [255, 243, 224],
      [255, 220, 185],
      [188, 128, 176]
    ];

    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, samplePalette(topStops, progress));
    skyGrad.addColorStop(1, samplePalette(botStops, progress));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, groundY + 10);

    // Stars fade in during sunset -> twilight
    const starAlpha = Math.max(0, (progress - 0.52) / 0.48);
    if (starAlpha > 0.02) {
      stars.forEach((s) => {
        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.5 + s.phase);
        ctx.fillStyle = `rgba(255, 250, 230, ${starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Sun -> Moon arc
    const sunX = lerp(width * 0.22, width * 0.78, progress);
    const sunY = lerp(height * 0.2, height * 0.34, Math.sin(progress * Math.PI * 0.85));
    if (progress < 0.78) {
      const sunAlpha = Math.max(0, 1 - Math.max(0, progress - 0.58) * 5);
      ctx.save();
      ctx.globalAlpha = sunAlpha;
      const g = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 92);
      g.addColorStop(0, "rgba(255, 248, 214, 0.95)");
      g.addColorStop(0.5, "rgba(255, 216, 176, 0.4)");
      g.addColorStop(1, "rgba(255, 216, 176, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crescent moon near twilight
    if (progress > 0.62) {
      const moonAlpha = Math.min(1, (progress - 0.62) / 0.25);
      const mx = width * 0.8;
      const my = height * 0.17;
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.fillStyle = "#fff5d6";
      ctx.shadowColor = "rgba(255, 240, 180, 0.65)";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = samplePalette(topStops, progress);
      ctx.beginPath();
      ctx.arc(mx + 10, my - 5, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft parallax clouds
    const cloudAlpha = lerp(0.86, 0.26, Math.max(0, progress - 0.45) * 1.6);
    clouds.forEach((c) => {
      const cx = ((c.x - cameraX * 0.16 - time * c.speed) % (width + 420) + (width + 420)) % (width + 420) - 180;
      ctx.save();
      ctx.translate(cx, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `rgba(255, 250, 248, ${cloudAlpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.arc(24, -10, 30, 0, Math.PI * 2);
      ctx.arc(54, -2, 24, 0, Math.PI * 2);
      ctx.arc(28, 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Distant rolling hills
    const hillBackStops = [
      [234, 198, 214],
      [232, 188, 178],
      [182, 134, 152],
      [88, 62, 118]
    ];
    ctx.fillStyle = samplePalette(hillBackStops, progress);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= width + 40; x += 40) {
      const wx = x + cameraX * 0.22;
      const y = groundY - 95 - Math.sin(wx * 0.0028) * 38 - Math.cos(wx * 0.006) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, groundY);
    ctx.closePath();
    ctx.fill();

    // Closer hills
    const hillFrontStops = [
      [196, 225, 192],
      [204, 214, 166],
      [166, 160, 138],
      [66, 68, 102]
    ];
    ctx.fillStyle = samplePalette(hillFrontStops, progress);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= width + 36; x += 36) {
      const wx = x + cameraX * 0.4;
      const y = groundY - 46 - Math.sin(wx * 0.0044 + 1.2) * 26 - Math.cos(wx * 0.009) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawTrees() {
    trees.forEach((tr) => {
      const sx = tr.x - cameraX;
      if (sx < -140 || sx > width + 140) return;

      ctx.save();
      ctx.translate(sx, groundY);
      ctx.scale(tr.scale, tr.scale);

      if (tr.type === "blossom") {
        // Trunk
        ctx.fillStyle = "#8d6356";
        ctx.fillRect(-7, -76, 14, 76);
        // Fluffy blossom crown
        const c1 = tr.tint > 0.5 ? "#ffb7cf" : "#ffc9dc";
        const c2 = "#ffe2ec";
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, -96, 38, 0, Math.PI * 2);
        ctx.arc(-28, -80, 26, 0, Math.PI * 2);
        ctx.arc(28, -80, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(-10, -108, 18, 0, Math.PI * 2);
        ctx.arc(16, -98, 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#7d5a4f";
        ctx.fillRect(-5, -58, 10, 58);
        ctx.fillStyle = "#6fa58e";
        ctx.beginPath();
        ctx.moveTo(0, -126);
        ctx.lineTo(-34, -56);
        ctx.lineTo(34, -56);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#85bb9f";
        ctx.beginPath();
        ctx.moveTo(0, -142);
        ctx.lineTo(-26, -86);
        ctx.lineTo(26, -86);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawRoad(progress) {
    // Grass strip
    const grassGrad = ctx.createLinearGradient(0, groundY - 6, 0, height);
    const topGrass = samplePalette([[146, 206, 142], [160, 196, 130], [130, 136, 110], [54, 72, 86]], progress);
    const botGrass = samplePalette([[114, 174, 120], [122, 152, 104], [94, 96, 86], [36, 48, 62]], progress);
    grassGrad.addColorStop(0, topGrass);
    grassGrad.addColorStop(1, botGrass);
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, groundY - 6, width, height - groundY + 6);

    // Cream cobblestone memory path
    const roadTop = groundY + 4;
    const roadH = 44;
    ctx.fillStyle = samplePalette([[255, 240, 224], [250, 232, 214], [234, 208, 196], [138, 118, 138]], progress);
    ctx.fillRect(0, roadTop, width, roadH);

    // Soft dashed path border
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(0, roadTop, width, 4);

    // Stepping stones
    const firstStone = Math.floor(cameraX / 66) * 66;
    for (let wx = firstStone; wx < cameraX + width + 66; wx += 66) {
      const sx = wx - cameraX;
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      ctx.beginPath();
      ctx.ellipse(sx, roadTop + 22, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little flowers along road edge
    flowers.forEach((f) => {
      const sx = f.x - cameraX;
      if (sx < -20 || sx > width + 20) return;
      ctx.strokeStyle = "rgba(96, 148, 98, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, groundY + 4);
      ctx.lineTo(sx, groundY + 4 - f.stem);
      ctx.stroke();

      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(sx, groundY + 4 - f.stem, f.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawLamps(progress) {
    const glowStrength = Math.max(0.15, (progress - 0.35) / 0.65);
    lamps.forEach((lamp) => {
      const sx = lamp.x - cameraX;
      if (sx < -80 || sx > width + 80) return;

      ctx.save();
      ctx.translate(sx, groundY + 4);
      // Pole
      ctx.fillStyle = "#4d3c47";
      ctx.fillRect(-3, -118, 6, 118);
      ctx.fillRect(-10, -4, 20, 6);
      // Lamp arm
      ctx.fillStyle = "#fff1c9";
      ctx.beginPath();
      ctx.arc(0, -124, 10, 0, Math.PI * 2);
      ctx.fill();

      // Warm halo
      const halo = ctx.createRadialGradient(0, -124, 4, 0, -124, 58);
      halo.addColorStop(0, `rgba(255, 224, 140, ${0.58 * glowStrength})`);
      halo.addColorStop(1, "rgba(255, 224, 140, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -124, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawCollectibles() {
    collectibles.forEach((c) => {
      if (c.collected) return;
      const sx = c.x - cameraX;
      if (sx < -30 || sx > width + 30) return;
      const bob = Math.sin(time * 3.6 + c.phase) * 7;
      drawHeart(sx, groundY - c.yOffset + bob, 9, "#ff6b9a", 0.92);
      drawHeart(sx - 2, groundY - c.yOffset + bob + 1, 3.5, "#ffd6e6", 0.85);
    });
  }

  function drawGifts() {
    gifts.forEach((g) => {
      const sx = g.x - cameraX;
      if (sx < -100 || sx > width + 100) return;

      const isNear = Math.abs(player.x - g.x) < 72 && mode === "playing";
      const bob = g.opened ? 0 : Math.sin(time * 3 + g.bounceOffset) * 5;
      const color = g.data.color || "#ff8fab";

      if (g.opened && g.openAnim < 1) {
        g.openAnim = Math.min(1, g.openAnim + 0.05);
      }

      ctx.save();
      ctx.translate(sx, groundY + 12);

      // Soft shadow
      ctx.fillStyle = "rgba(80, 40, 58, 0.2)";
      ctx.beginPath();
      ctx.ellipse(0, 6, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Highlight aura when near or unopened
      if (!g.opened || isNear) {
        const glow = ctx.createRadialGradient(0, -28 + bob, 6, 0, -28 + bob, isNear ? 58 : 42);
        glow.addColorStop(0, isNear ? "rgba(255, 224, 150, 0.72)" : "rgba(255, 190, 215, 0.5)");
        glow.addColorStop(1, "rgba(255, 200, 220, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -28 + bob, isNear ? 58 : 42, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(0, bob);

      // Box body
      ctx.fillStyle = g.opened ? "#ffe8ef" : color;
      roundRect(ctx, -23, -36, 46, 36, 8);
      ctx.fill();

      // Ribbon vertical
      ctx.fillStyle = g.opened ? "#ffb3cb" : "#fff7ea";
      ctx.fillRect(-5, -36, 10, 36);

      // Lid (tilts open after opened)
      ctx.save();
      if (g.opened) {
        ctx.translate(-22, -36);
        ctx.rotate(-0.68 * g.openAnim);
        ctx.fillStyle = "#ffbfd3";
        roundRect(ctx, -2, -12, 50, 13, 5);
        ctx.fill();
      } else {
        ctx.fillStyle = color;
        ctx.filter = "brightness(1.08)";
        roundRect(ctx, -26, -47, 52, 13, 5);
        ctx.fill();
        ctx.filter = "none";
        // Bow
        ctx.fillStyle = "#fff7ea";
        ctx.beginPath();
        ctx.ellipse(-8, -50, 9, 5.5, -0.35, 0, Math.PI * 2);
        ctx.ellipse(8, -50, 9, 5.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -49, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating heart or milestone badge
      if (g.opened) {
        drawHeart(0, -64 - Math.sin(time * 3 + g.bounceOffset) * 4, 8, "#ff5c93", 0.92);
      } else {
        // Small milestone number badge
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(0, -76, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#4a2e39";
        ctx.font = "700 12px Quicksand, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(g.index + 1), 0, -75.5);
      }

      // Prompt pill when near
      if (isNear) {
        drawPromptBubble(0, -108, g.opened ? "Xem lại 🎁" : "Mở quà 🎁");
      }

      ctx.restore();
    });
  }

  function drawFinaleArch() {
    const sx = ARCH_X - cameraX;
    if (sx < -220 || sx > width + 220) return;

    const isNear = Math.abs(player.x - ARCH_X) < 92 && mode === "playing";
    ctx.save();
    ctx.translate(sx, groundY + 12);

    // Warm fairy-light aura
    const glow = ctx.createRadialGradient(0, -90, 15, 0, -90, 155);
    glow.addColorStop(0, "rgba(255, 224, 178, 0.55)");
    glow.addColorStop(0.55, "rgba(255, 160, 198, 0.25)");
    glow.addColorStop(1, "rgba(255, 160, 198, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -90, 155, 0, Math.PI * 2);
    ctx.fill();

    // Archway pillars
    ctx.strokeStyle = "#fff5f7";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-64, 4);
    ctx.lineTo(-64, -108);
    ctx.arc(0, -108, 64, Math.PI, 0, false);
    ctx.lineTo(64, 4);
    ctx.stroke();

    // Floral dots along arch
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (Math.PI * i) / 10;
      const fx = Math.cos(a) * 64;
      const fy = -108 + Math.sin(a) * 64;
      ctx.fillStyle = i % 2 === 0 ? "#ff8fab" : "#ffd166";
      ctx.beginPath();
      ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing heart at top of arch
    drawHeart(0, -196 + Math.sin(time * 2.5) * 3, 14, "#ff6b9a", 0.96);

    // Waiting partner character ("Anh") holding bouquet
    drawCharacter(26, 0, {
      facing: -1,
      walkCycle: 0,
      hair: CFG.couple?.yourHair || "#3b2f2f",
      outfit: CFG.couple?.yourOutfit || "#6fa8dc",
      skin: CFG.couple?.characterSkin || "#ffe0cc",
      isPartnerWaiting: true
    });

    if (isNear) {
      drawPromptBubble(0, -218, "Mở lời chúc 💌");
    }

    ctx.restore();
  }

  function drawPromptBubble(x, y, text) {
    ctx.save();
    ctx.font = "700 13px Quicksand, sans-serif";
    const tw = ctx.measureText(text).width;
    const bw = tw + 24;
    const bh = 30;
    ctx.fillStyle = "rgba(255, 252, 248, 0.95)";
    roundRect(ctx, x - bw / 2, y - bh / 2, bw, bh, 15);
    ctx.fill();
    ctx.strokeStyle = "#ff7aa8";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#4a2e39";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawCharacter(x, y, opts) {
    const {
      facing = 1,
      walkCycle = 0,
      hair = "#5c3d2e",
      outfit = "#ff7fa5",
      skin = "#ffe0cc",
      isPartnerWaiting = false
    } = opts;

    const moving = Math.abs(Math.sin(walkCycle)) > 0.01 && !isPartnerWaiting;
    const bob = moving ? Math.abs(Math.sin(walkCycle)) * -6 : Math.sin(time * 2.2) * -1.8;
    const legSwing = moving ? Math.sin(walkCycle) * 10 : 0;

    ctx.save();
    ctx.translate(x, y);

    // Ground shadow
    ctx.fillStyle = "rgba(70, 35, 50, 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.scale(facing, 1);

    // Legs
    ctx.strokeStyle = "#5b3f4a";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 + legSwing, 2);
    ctx.moveTo(4, -14);
    ctx.lineTo(4 - legSwing, 2);
    ctx.stroke();

    // Outfit / Dress / Shirt
    ctx.fillStyle = outfit;
    if (isPartnerWaiting) {
      roundRect(ctx, -12, -40, 24, 28, 8);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-10, -38);
      ctx.lineTo(10, -38);
      ctx.lineTo(15, -10);
      ctx.lineTo(-15, -10);
      ctx.closePath();
      ctx.fill();
    }

    // Back hair for player
    if (!isPartnerWaiting) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(-6, -48, 12, 14, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, -54, 15, 0, Math.PI * 2);
    ctx.fill();

    // Hair top
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -58, 15.5, Math.PI, Math.PI * 2, false);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-3, -64, 13, 6.5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (occasional blink)
    const blink = Math.sin(time * 0.9 + (isPartnerWaiting ? 1.5 : 0)) > 0.97;
    ctx.fillStyle = "#3c242c";
    if (blink) {
      ctx.fillRect(3, -53, 5, 1.8);
      ctx.fillRect(-5, -53, 5, 1.8);
    } else {
      ctx.beginPath();
      ctx.arc(6, -52, 2.2, 0, Math.PI * 2);
      ctx.arc(-2, -52, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheeks
    ctx.fillStyle = "rgba(255, 120, 150, 0.52)";
    ctx.beginPath();
    ctx.ellipse(9, -47, 3.5, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(-6, -47, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute smile
    ctx.strokeStyle = "#7b4352";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(2.5, -48.5, 3.4, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Bouquet for waiting partner
    if (isPartnerWaiting) {
      ctx.save();
      ctx.translate(12, -28 + Math.sin(time * 3) * 2);
      ctx.fillStyle = "#78b584";
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(-7, -10);
      ctx.lineTo(7, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff6b9a";
      ctx.beginPath();
      ctx.arc(-4, -12, 4.5, 0, Math.PI * 2);
      ctx.arc(4, -12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(0, -16, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPetalsAndFireflies(progress) {
    // Drifting blossom petals
    petals.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Warm fireflies near end archway
    const ffAlpha = Math.max(0, (progress - 0.45) / 0.55);
    if (ffAlpha > 0.05) {
      fireflies.forEach((f) => {
        const sx = f.x - cameraX + Math.sin(time * f.speed + f.phase) * 18;
        if (sx < -30 || sx > width + 30) return;
        const sy = groundY - f.yOffset + Math.cos(time * 1.4 + f.phase) * 14;
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.2 + f.phase));
        const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, 10);
        grad.addColorStop(0, `rgba(255, 244, 178, ${ffAlpha * pulse})`);
        grad.addColorStop(1, "rgba(255, 244, 178, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function drawParticles() {
    particles.forEach((p) => {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      const sx = p.x - cameraX;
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

  // ==================== UPDATE LOOP ====================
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
      if (p.x < -30) {
        p.x = width + 20;
      }
    });

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 155 * dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
      }
    }

    // Periodic celebratory fireworks at finale
    if (fireworksActive) {
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        fireworkTimer = 0.95 + Math.random() * 0.7;
        spawnFirework(
          ARCH_X - 240 + Math.random() * 480,
          groundY - 170 - Math.random() * 140
        );
      }
    }

    // Player movement
    const speed = 265;
    let moveDir = 0;

    if (mode === "playing" && !isAnyModalOpen()) {
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;

      if (moveDir !== 0) {
        player.targetX = null;
      } else if (player.targetX !== null) {
        const diff = player.targetX - player.x;
        if (Math.abs(diff) > 10) {
          moveDir = Math.sign(diff);
        } else {
          player.targetX = null;
        }
      }
    }

    player.vx = moveDir * speed;
    player.x = Math.max(70, Math.min(ARCH_X - 24, player.x + player.vx * dt));

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.walkCycle += dt * 11;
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
    } else {
      player.walkCycle = 0;
    }

    // Collect floating mini-hearts
    if (mode === "playing") {
      collectibles.forEach((c) => {
        if (!c.collected && Math.abs(player.x - c.x) < 34) {
          c.collected = true;
          heartsCollected += 1;
          heartCountText.textContent = String(heartsCollected);
          spawnBurst(c.x, groundY - c.yOffset, 6, "#ff7aa8");
          sfxHeart();
        }
      });

      // Update action button visibility
      const target = getNearbyTarget();
      if (target && !isAnyModalOpen()) {
        btnAction.classList.remove("hidden");
        if (target.type === "gift") {
          btnActionText.textContent = target.gift.opened ? "Xem lại" : "Mở quà";
        } else {
          btnActionText.textContent = "Mở lời chúc";
        }
      } else {
        btnAction.classList.add("hidden");
      }
    }

    // Smooth camera tracking
    const desiredCam =
      mode === "title"
        ? 0
        : player.x - width * 0.42 + player.facing * 24;
    const maxCam = Math.max(0, WORLD_END_X - width);
    const clampedCam = Math.max(0, Math.min(maxCam, desiredCam));
    cameraX += (clampedCam - cameraX) * Math.min(1, dt * 6.5);
  }

  function render() {
    const progress = Math.max(0, Math.min(1, (player.x - START_X) / Math.max(1, ARCH_X - START_X)));
    drawSkyAndBackdrop(progress);
    drawTrees();
    drawRoad(progress);
    drawLamps(progress);
    drawCollectibles();
    drawGifts();
    drawFinaleArch();

    // Draw player character ("Em")
    drawCharacter(player.x - cameraX, groundY + 12, {
      facing: player.facing,
      walkCycle: player.walkCycle,
      hair: CFG.couple?.partnerHair || "#5c3d2e",
      outfit: CFG.couple?.partnerOutfit || "#ff7fa5",
      skin: CFG.couple?.characterSkin || "#ffe0cc",
      isPartnerWaiting: false
    });

    drawPetalsAndFireflies(progress);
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
    mode = "playing";
    titleScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    touchControls.classList.remove("hidden");
    ensureAudioCtx();
    startBgMusic();
    sfxHeart();
    showToast("Đi sang phải để khám phá từng hộp quà kỷ niệm nhé ♥", 3200);
  });

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    updateSoundUI();
    if (soundEnabled) sfxHeart();
  });

  mapToggleBtn.addEventListener("click", () => {
    renderMapList();
    mapModal.classList.remove("hidden");
  });

  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-close");
      if (id === "memoryModal") closeMemory();
      else document.getElementById(id)?.classList.add("hidden");
    });
  });

  prevMemoryBtn.addEventListener("click", () => {
    if (currentMemoryIndex > 0) openMemory(currentMemoryIndex - 1);
  });

  closeMemoryBtn.addEventListener("click", () => {
    closeMemory();
  });

  openEnvelopeBtn.addEventListener("click", () => {
    envelopeView.classList.add("hidden");
    letterPaper.classList.remove("hidden");
    sfxOpenGift();
    spawnFirework(ARCH_X - 80, groundY - 220);
    spawnFirework(ARCH_X + 80, groundY - 230);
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
    fireworksActive = true;
    showToast("Chạm vào cổng hoa để đọc lại bức thư bất cứ lúc nào nhé ✨", 3200);
  });

  replayBtn.addEventListener("click", () => {
    resetGame();
  });

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (mode !== "playing") {
      if (e.key === "Enter" || e.key === " ") startBtn.click();
      return;
    }

    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
      keys.left = true;
    } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
      keys.right = true;
    } else if (e.key === " " || e.key.toLowerCase() === "e" || e.key === "Enter") {
      if (!isAnyModalOpen()) {
        e.preventDefault();
        triggerInteract();
      }
    } else if (e.key === "Escape") {
      if (!memoryModal.classList.contains("hidden")) closeMemory();
      mapModal.classList.add("hidden");
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
  });

  // Hold buttons for touch / mouse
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

  btnAction.addEventListener("click", () => {
    triggerInteract();
  });

  // Click / Tap directly on canvas to walk or open gifts
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "playing" || isAnyModalOpen()) return;
    ensureAudioCtx();
    const rect = canvas.getBoundingClientRect();
    const worldX = e.clientX - rect.left + cameraX;

    // If clicking near a gift and player is close -> open directly
    for (const g of gifts) {
      if (Math.abs(worldX - g.x) < 48 && Math.abs(player.x - g.x) < 95) {
        openMemory(g.index);
        return;
      }
    }
    if (Math.abs(worldX - ARCH_X) < 88 && Math.abs(player.x - ARCH_X) < 120) {
      openFinale();
      return;
    }

    player.targetX = Math.max(70, Math.min(ARCH_X - 24, worldX));
  });

  // ==================== BOOT ====================
  populateCollectibles();
  applyConfigText();
  resize();
  requestAnimationFrame(loop);
})();
