// Main Application Controller: Blind-Bag Stages, Snow Overlay, Music, Letter & 238-Photo Gallery
(function () {
  const photos = window.CHRISTMAS_PHOTOS || [];
  const wishes = window.CHRISTMAS_WISHES || ["Anh yêu em"];
  const audio = window.ChristmasAudio;

  // DOM References
  const sceneCanvas = document.getElementById("scene-canvas");
  const snowCanvas = document.getElementById("snow-overlay");
  const albumSubtitle = document.getElementById("album-subtitle");

  const btnMusicToggle = document.getElementById("btn-music-toggle");
  const btnMusicNext = document.getElementById("btn-music-next");
  const musicIcon = document.getElementById("music-icon");
  const musicLabel = document.getElementById("music-label");
  const btnSnowToggle = document.getElementById("btn-snow-toggle");
  const snowLabel = document.getElementById("snow-label");

  const stageToast = document.getElementById("stage-toast");
  const unboxHud = document.getElementById("unbox-hud");
  const unboxBadge = document.getElementById("unbox-badge");
  const tapPulseHint = document.getElementById("tap-pulse-hint");
  const unboxTitle = document.getElementById("unbox-title");
  const unboxProgressFill = document.getElementById("unbox-progress-fill");
  const sealSteps = Array.from(document.querySelectorAll(".seal-step"));

  const openedDock = document.getElementById("opened-dock");
  const btnDrawBlind = document.getElementById("btn-draw-blind");
  const discoveredCountEl = document.getElementById("discovered-count");
  const btnOpenLetter = document.getElementById("btn-open-letter");
  const btnOpenGallery = document.getElementById("btn-open-gallery");
  const btnRewrap = document.getElementById("btn-rewrap");

  // Modals
  const letterModal = document.getElementById("letter-modal");
  const wishBadge = document.getElementById("wish-badge");
  const letterHeading = document.getElementById("letter-heading");
  const wishesCountEl = document.getElementById("wishes-count");
  const btnPrevWish = document.getElementById("btn-prev-wish");
  const btnRandomWish = document.getElementById("btn-random-wish");
  const btnNextWish = document.getElementById("btn-next-wish");
  const btnCloseLetter = document.getElementById("btn-close-letter");
  const btnLetterDraw = document.getElementById("btn-letter-draw");
  const btnLetterExplore = document.getElementById("btn-letter-explore");

  const photoModal = document.getElementById("photo-modal");
  const btnClosePhoto = document.getElementById("btn-close-photo");
  const blindRevealBanner = document.getElementById("blind-reveal-banner");
  const lightboxImg = document.getElementById("lightbox-img");
  const photoCaptionTitle = document.getElementById("photo-caption-title");
  const photoCaptionDate = document.getElementById("photo-caption-date");
  const btnPrevPhoto = document.getElementById("btn-prev-photo");
  const btnNextPhoto = document.getElementById("btn-next-photo");
  const btnLightboxRandom = document.getElementById("btn-lightbox-random");
  const btnLightboxSlideshow = document.getElementById("btn-lightbox-slideshow");
  const btnLightboxGallery = document.getElementById("btn-lightbox-gallery");

  const galleryModal = document.getElementById("gallery-modal");
  const galleryGrid = document.getElementById("gallery-grid");
  const galleryStats = document.getElementById("gallery-stats");
  const btnCloseGallery = document.getElementById("btn-close-gallery");
  const btnGallerySlideshow = document.getElementById("btn-gallery-slideshow");

  // State
  let userMutedMusic = false;
  let snowMode = "heavy"; // 'heavy' | 'gentle' | 'off'
  let currentPhotoIdx = 0;
  let currentWishIdx = 0;
  let slideshowTimer = null;
  let toastTimer = null;
  let galleryBuilt = false;
  const discoveredSet = new Set();

  const STAGE_COPY = [
    {
      badge: "🎁 LỚP BỌC 0 / 5",
      title: "Nhấn đúp nhiều lần để mở hộp quà túi mù!",
      toast: ""
    },
    {
      badge: "🎀 LỚP BỌC 1 / 5",
      title: "Đã tháo chiếc nơ vàng! Nhấn đúp tiếp nào!",
      toast: "🎀 Tách! Chiếc nơ đã được tháo — Nhấn đúp tiếp nhé!"
    },
    {
      badge: "✨ LỚP BỌC 2 / 5",
      title: "Đã xé dải ruy-băng niêm phong! Tiếp tục nào!",
      toast: "✨ Xoẹt! Lớp giấy niêm phong vừa bung ra!"
    },
    {
      badge: "🌟 LỚP BỌC 3 / 5",
      title: "Nắp hộp đã hé mở, ánh sáng kỳ diệu tỏa ra!",
      toast: "🌟 Ánh sáng vàng ấm đang hé lộ từ bên trong!"
    },
    {
      badge: "🔥 LỚP BỌC 4 / 5",
      title: "Chỉ còn 1 lần nhấn đúp cuối cùng! Sẵn sàng chưa?!",
      toast: "🔥 Hộp quà rung mạnh rồi — Nhấn đúp lần cuối để BUNG QUÀ!"
    },
    {
      badge: "🎄 CÂY THÔNG ĐÃ MỌC LÊN!",
      title: "Chúc em Giáng Sinh an lành!",
      toast: "🎄 Cây thông Noel mang 238 ảnh & 18 tờ giấy lời chúc đã xuất hiện!"
    }
  ];

  // ---------- 2D Foreground Bokeh Snow Overlay ----------
  class ForegroundSnow {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.flakes = [];
      this.mode = "heavy";
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.initFlakes();
      this.loop();
    }

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = this.w;
      this.canvas.height = this.h;
    }

    initFlakes() {
      this.flakes = [];
      const total = window.innerWidth <= 680 ? 34 : 65;
      for (let i = 0; i < total; i++) {
        this.flakes.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          r: 1.8 + Math.random() * 4.5,
          vy: 0.45 + Math.random() * 1.15,
          vx: (Math.random() - 0.5) * 0.45,
          alpha: 0.14 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    setMode(mode) {
      this.mode = mode;
    }

    loop() {
      requestAnimationFrame(() => this.loop());
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      if (this.mode === "off") return;

      const count = this.mode === "heavy" ? this.flakes.length : Math.floor(this.flakes.length * 0.45);
      const t = performance.now() * 0.001;

      for (let i = 0; i < count; i++) {
        const f = this.flakes[i];
        f.y += f.vy;
        f.x += f.vx + Math.sin(t + f.phase) * 0.35;
        if (f.y > this.h + 10) {
          f.y = -10;
          f.x = Math.random() * this.w;
        }
        if (f.x > this.w + 10) f.x = -10;
        if (f.x < -10) f.x = this.w + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
    }
  }

  const fgSnow = new ForegroundSnow(snowCanvas);

  // ---------- Helpers ----------
  function showToast(msg, duration = 2600) {
    if (!msg) return;
    stageToast.textContent = msg;
    stageToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      stageToast.classList.add("hidden");
    }, duration);
  }

  function ensureAutoMusic() {
    if (!userMutedMusic && audio && !audio.isPlaying) {
      audio.startMusic();
    }
  }

  function updateMusicUI(track, playing) {
    const compact = window.innerWidth <= 540;
    if (playing) {
      musicIcon.textContent = "🎶";
      let title = track ? track.title : "Đang phát";
      if (compact && title === "We Wish You a Merry Christmas") {
        title = "Merry Xmas";
      }
      musicLabel.textContent = title;
      btnMusicToggle.classList.add("active");
    } else {
      musicIcon.textContent = "🎵";
      musicLabel.textContent = compact ? "Nhạc" : "Bật nhạc Noel";
      btnMusicToggle.classList.remove("active");
    }
  }

  if (audio) {
    audio.onTrackChange = updateMusicUI;
    updateMusicUI(audio.getCurrentTrack(), audio.isPlaying);
    window.addEventListener("resize", () => updateMusicUI(audio.getCurrentTrack(), audio.isPlaying));
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && audio.isPlaying && audio.ctx && audio.ctx.state !== "running") {
        audio.ctx.resume().catch(() => {});
      }
    });
  }

  function updateDiscoveryStats() {
    const total = photos.length;
    discoveredCountEl.textContent = `${discoveredSet.size}/${total}`;
    galleryStats.textContent = `Đã khám phá ${discoveredSet.size} / ${total} ảnh túi mù`;
    if (galleryBuilt) {
      const items = galleryGrid.querySelectorAll(".gallery-item");
      items.forEach((el, idx) => {
        el.classList.toggle("discovered", discoveredSet.has(idx));
      });
    }
  }

  function updateStageHUD(stage, maxStages) {
    const copy = STAGE_COPY[stage] || STAGE_COPY[0];
    unboxBadge.textContent = copy.badge;
    unboxTitle.textContent = copy.title;
    unboxProgressFill.style.width = `${(stage / maxStages) * 100}%`;

    sealSteps.forEach((el) => {
      const stepNum = Number(el.dataset.step);
      el.classList.toggle("done", stepNum <= stage);
      el.classList.toggle("next", stepNum === stage + 1);
    });

    if (copy.toast) {
      showToast(copy.toast, stage === maxStages ? 3800 : 2200);
    }

    if (stage < maxStages) {
      unboxHud.classList.remove("hidden");
      openedDock.classList.add("hidden");
      albumSubtitle.textContent = `Túi mù bí mật • ${photos.length} kỷ niệm đang chờ mở`;
      tapPulseHint.textContent = "Nhấn đúp vào hộp quà!";
      tapPulseHint.classList.remove("pulse");
    } else {
      unboxHud.classList.add("hidden");
      openedDock.classList.remove("hidden");
      albumSubtitle.textContent = `🎄 Chạm vào ảnh hoặc từng tờ giấy lời chúc trên cây!`;
    }
  }

  // ---------- Modals ----------
  function openWishModal(idx = currentWishIdx) {
    if (!wishes.length) return;
    currentWishIdx = ((idx % wishes.length) + wishes.length) % wishes.length;
    wishBadge.textContent = `💌 Tờ giấy lời chúc #${currentWishIdx + 1} / ${wishes.length}`;
    letterHeading.textContent = wishes[currentWishIdx];

    stopSlideshow();
    photoModal.classList.add("hidden");
    galleryModal.classList.add("hidden");
    letterModal.classList.remove("hidden");
    if (audio) audio.playPaperOpen();
  }

  function drawRandomWish() {
    if (wishes.length <= 1) {
      openWishModal(0);
      return;
    }
    let next = currentWishIdx;
    while (next === currentWishIdx) {
      next = Math.floor(Math.random() * wishes.length);
    }
    openWishModal(next);
  }

  function closeLetterModal() {
    letterModal.classList.add("hidden");
  }

  function openPhoto(idx, isBlindReveal = false) {
    if (!photos.length) return;
    currentPhotoIdx = ((idx % photos.length) + photos.length) % photos.length;
    const item = photos[currentPhotoIdx];
    discoveredSet.add(currentPhotoIdx);
    updateDiscoveryStats();

    lightboxImg.src = item.src;
    photoCaptionTitle.textContent = `Kỷ niệm #${String(item.index).padStart(3, "0")} / ${photos.length}`;
    photoCaptionDate.textContent = item.date ? `📅 ${item.date}` : "";
    blindRevealBanner.classList.toggle("hidden", !isBlindReveal);

    letterModal.classList.add("hidden");
    galleryModal.classList.add("hidden");
    photoModal.classList.remove("hidden");
  }

  function drawRandomBlindPhoto() {
    if (!photos.length) return;
    ensureAutoMusic();
    const undiscovered = [];
    for (let i = 0; i < photos.length; i++) {
      if (!discoveredSet.has(i)) undiscovered.push(i);
    }
    const pool = undiscovered.length > 0 ? undiscovered : photos.map((_, i) => i);
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    if (audio) audio.playMysteryDraw();
    scene3D.spawnBurst(
      new THREE.Vector3(0, 3.2, 0),
      70,
      [0xfde047, 0xef4444, 0xffffff, 0x38bdf8],
      1.0
    );
    openPhoto(chosen, true);
  }

  function closePhotoModal() {
    stopSlideshow();
    photoModal.classList.add("hidden");
  }

  function toggleSlideshow() {
    if (slideshowTimer) {
      stopSlideshow();
    } else {
      if (photoModal.classList.contains("hidden")) {
        openPhoto(currentPhotoIdx, false);
      }
      btnLightboxSlideshow.textContent = "⏸ Dừng Chiếu";
      btnLightboxSlideshow.classList.add("dock-btn-gold");
      slideshowTimer = setInterval(() => {
        openPhoto(currentPhotoIdx + 1, false);
      }, 3200);
    }
  }

  function stopSlideshow() {
    if (slideshowTimer) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
    btnLightboxSlideshow.textContent = "▶ Trình Chiếu";
    btnLightboxSlideshow.classList.remove("dock-btn-gold");
  }

  function buildGalleryIfNeeded() {
    if (galleryBuilt) return;
    galleryBuilt = true;
    const frag = document.createDocumentFragment();
    photos.forEach((p, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-item";
      if (discoveredSet.has(idx)) card.classList.add("discovered");

      const img = document.createElement("img");
      img.src = p.src;
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = `Ảnh kỷ niệm ${p.index}`;

      const label = document.createElement("span");
      label.innerHTML = `<i>#${String(p.index).padStart(3, "0")}</i><i>${p.date || ""}</i>`;

      card.appendChild(img);
      card.appendChild(label);
      card.addEventListener("click", () => openPhoto(idx, false));
      frag.appendChild(card);
    });
    galleryGrid.appendChild(frag);
  }

  function openGalleryModal() {
    stopSlideshow();
    buildGalleryIfNeeded();
    updateDiscoveryStats();
    letterModal.classList.add("hidden");
    photoModal.classList.add("hidden");
    galleryModal.classList.remove("hidden");
  }

  function closeGalleryModal() {
    galleryModal.classList.add("hidden");
  }

  // ---------- Initialize 3D Scene ----------
  const scene3D = new window.ChristmasScene(sceneCanvas, {
    onFirstTapBox: () => {
      ensureAutoMusic();
      if (audio) audio.playTapHint();
      tapPulseHint.textContent = "👆 Chạm thêm 1 nhịp nữa!";
      tapPulseHint.classList.add("pulse");
      setTimeout(() => {
        if (scene3D.stage < scene3D.maxStages) {
          tapPulseHint.textContent = "Nhấn đúp vào hộp quà!";
          tapPulseHint.classList.remove("pulse");
        }
      }, 650);
    },
    onStageChange: (stage, maxStages) => {
      ensureAutoMusic();
      updateStageHUD(stage, maxStages);

      if (stage > 0 && stage < maxStages) {
        if (audio) audio.playStagePop(stage);
      } else if (stage === maxStages) {
        if (audio) audio.playGrandOpen();
      }
    },
    onWishClick: (idx) => {
      openWishModal(idx);
    },
    onPhotoClick: (idx) => {
      if (audio) audio.playMysteryDraw();
      openPhoto(idx, false);
    }
  });

  // ---------- Event Bindings ----------
  btnMusicToggle.addEventListener("click", () => {
    if (!audio) return;
    const playing = audio.toggleMusic();
    userMutedMusic = !playing;
  });

  btnMusicNext.addEventListener("click", () => {
    if (!audio) return;
    userMutedMusic = false;
    audio.nextTrack();
  });

  btnSnowToggle.addEventListener("click", () => {
    const order = ["heavy", "gentle", "off"];
    const nextIdx = (order.indexOf(snowMode) + 1) % order.length;
    snowMode = order[nextIdx];
    scene3D.setSnowMode(snowMode);
    fgSnow.setMode(snowMode);
    const labels = { heavy: "Tuyết: Dày", gentle: "Tuyết: Nhẹ", off: "Tuyết: Tắt" };
    snowLabel.textContent = labels[snowMode];
    btnSnowToggle.classList.toggle("active", snowMode !== "off");
  });

  btnDrawBlind.addEventListener("click", drawRandomBlindPhoto);
  btnOpenLetter.addEventListener("click", () => openWishModal(currentWishIdx));
  btnOpenGallery.addEventListener("click", openGalleryModal);
  btnRewrap.addEventListener("click", () => {
    closeLetterModal();
    closePhotoModal();
    closeGalleryModal();
    scene3D.resetBox();
    showToast("🎀 Đã gói quà lại! Nhấn đúp nhiều lần để mở túi mù nhé!");
  });

  btnPrevWish.addEventListener("click", () => openWishModal(currentWishIdx - 1));
  btnRandomWish.addEventListener("click", drawRandomWish);
  btnNextWish.addEventListener("click", () => openWishModal(currentWishIdx + 1));
  btnCloseLetter.addEventListener("click", closeLetterModal);
  btnLetterDraw.addEventListener("click", drawRandomBlindPhoto);
  btnLetterExplore.addEventListener("click", closeLetterModal);

  btnClosePhoto.addEventListener("click", closePhotoModal);
  btnPrevPhoto.addEventListener("click", () => {
    stopSlideshow();
    openPhoto(currentPhotoIdx - 1, false);
  });
  btnNextPhoto.addEventListener("click", () => {
    stopSlideshow();
    openPhoto(currentPhotoIdx + 1, false);
  });
  btnLightboxRandom.addEventListener("click", drawRandomBlindPhoto);
  btnLightboxSlideshow.addEventListener("click", toggleSlideshow);
  btnLightboxGallery.addEventListener("click", openGalleryModal);

  btnCloseGallery.addEventListener("click", closeGalleryModal);
  btnGallerySlideshow.addEventListener("click", () => {
    openPhoto(0, false);
    toggleSlideshow();
  });

  // Shared touch swipe left/right helper for Photo Lightbox & Wish Papers
  function attachHorizontalSwipe(el, onSwipeLeft, onSwipeRight) {
    if (!el) return;
    let startX = null;
    let startY = null;
    el.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );
    el.addEventListener(
      "touchend",
      (e) => {
        if (startX === null || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        startX = null;
        startY = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) onSwipeLeft();
          else onSwipeRight();
        }
      },
      { passive: true }
    );
  }

  attachHorizontalSwipe(
    photoModal.querySelector(".polaroid-stage"),
    () => {
      stopSlideshow();
      openPhoto(currentPhotoIdx + 1, false);
    },
    () => {
      stopSlideshow();
      openPhoto(currentPhotoIdx - 1, false);
    }
  );
  attachHorizontalSwipe(
    letterModal.querySelector(".letter-paper"),
    () => openWishModal(currentWishIdx + 1),
    () => openWishModal(currentWishIdx - 1)
  );

  // Backdrop click to close modals
  [letterModal, photoModal, galleryModal].forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        if (backdrop === letterModal) closeLetterModal();
        if (backdrop === photoModal) closePhotoModal();
        if (backdrop === galleryModal) closeGalleryModal();
      }
    });
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLetterModal();
      closePhotoModal();
      closeGalleryModal();
    } else if (!photoModal.classList.contains("hidden")) {
      if (e.key === "ArrowLeft") {
        stopSlideshow();
        openPhoto(currentPhotoIdx - 1, false);
      } else if (e.key === "ArrowRight") {
        stopSlideshow();
        openPhoto(currentPhotoIdx + 1, false);
      }
    } else if (!letterModal.classList.contains("hidden")) {
      if (e.key === "ArrowLeft") openWishModal(currentWishIdx - 1);
      else if (e.key === "ArrowRight") openWishModal(currentWishIdx + 1);
    }
  });

  // Initial HUD sync
  if (wishesCountEl) wishesCountEl.textContent = String(wishes.length);
  updateStageHUD(0, scene3D.maxStages);
  updateDiscoveryStats();
})();
