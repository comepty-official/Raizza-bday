/* =====================================================================
   HELPERS
===================================================================== */
function parseTime(value) {
  if (value == null) return null;
  if (typeof value === 'number') return Math.max(0, value);
  const parts = String(value).trim().split(':').map(Number);
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  const num = Number(value);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

function clampVolume(value, fallback = 1) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : fallback));
}

function loadLikedMap(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveLikedMap(storageKey, map) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(map));
  } catch (_) {}
}

/* =====================================================================
   1. FLOATING PETALS
===================================================================== */
function initPetals(count) {
  const petalsLayer = document.getElementById('petalsLayer');
  if (!petalsLayer) return;

  for (let i = 0; i < count; i++) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    const size = Math.random() * 13 + 9;
    petal.style.width = `${size}px`;
    petal.style.height = `${size * 1.25}px`;
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDuration = `${Math.random() * 8 + 9}s`;
    petal.style.animationDelay = `${Math.random() * 10}s`;
    petal.style.setProperty('--drift', `${(Math.random() - 0.5) * 90}px`);
    petal.style.setProperty('--spin', `${Math.random() > 0.5 ? '' : '-'}${Math.floor(Math.random() * 220 + 140)}deg`);
    petalsLayer.appendChild(petal);
  }
}

/* =====================================================================
   2. INSTAGRAM HEADER
===================================================================== */
function initIgHeader(cfg) {
  const handleEl = document.getElementById('igHandle');
  const subEl = document.getElementById('igSublabel');
  const avatarEl = document.getElementById('igAvatar');

  const handle = cfg.IG_HANDLE || 'raizza';
  if (handleEl) handleEl.textContent = handle;
  if (subEl) subEl.textContent = cfg.IG_SUBLABEL || 'Birthday Archive';
  if (avatarEl) avatarEl.textContent = handle.charAt(0).toUpperCase() || 'R';
}

/* =====================================================================
   3. BACKGROUND MUSIC ENGINE (DIRECT AUDIO)
===================================================================== */
function createMusicEngine(cfg) {
  const bgAudio = new Audio();
  bgAudio.preload = 'auto';

  let activeTrack = null;
  let hasEntered = false;
  let didSeekOnLoad = false;

  function getTrackForSlide(slideIndex) {
    if (!Array.isArray(cfg.MUSIC_TRACKS) || !cfg.MUSIC_TRACKS.length) return null;
    let chosen = cfg.MUSIC_TRACKS[0];
    for (const track of cfg.MUSIC_TRACKS) {
      if (slideIndex >= (track.startAt ?? 0)) chosen = track;
    }
    return chosen;
  }

  function seekToStart() {
    if (!activeTrack || didSeekOnLoad) return;
    const startSec = parseTime(activeTrack.startTime) ?? 0;
    if (startSec <= 0) return;

    try {
      bgAudio.currentTime = startSec;
      didSeekOnLoad = true;
    } catch (_) {}
  }

  bgAudio.addEventListener('loadedmetadata', seekToStart);
  bgAudio.addEventListener('canplay', seekToStart);

  bgAudio.addEventListener('timeupdate', () => {
    if (!activeTrack) return;
    const endSec = parseTime(activeTrack.endTime);
    if (endSec !== null && bgAudio.currentTime >= endSec) {
      if (activeTrack.loopSegment) {
        bgAudio.currentTime = parseTime(activeTrack.startTime) ?? 0;
        bgAudio.play().catch(() => {});
      } else {
        bgAudio.pause();
      }
    }
  });

  function switchForSlide(slideIndex) {
    const target = getTrackForSlide(slideIndex);
    if (!target) return;

    if (
      activeTrack &&
      activeTrack.src === target.src &&
      activeTrack.startTime === target.startTime &&
      activeTrack.endTime === target.endTime
    ) {
      return;
    }

    activeTrack = target;
    didSeekOnLoad = false;

    bgAudio.pause();
    bgAudio.volume = clampVolume(target.volume, cfg.DEFAULT_VOLUME);
    bgAudio.loop = !target.endTime && target.loopSegment !== false;
    bgAudio.src = target.src;
    bgAudio.load();

    if (hasEntered) {
      bgAudio.play().catch(() => {});
    }
  }

  return {
    setEntered(value) {
      hasEntered = Boolean(value);
    },
    switchForSlide
  };
}

/* =====================================================================
   4. INSTAGRAM DECK + CLAMPED LIQUID SWIPE (NO WRAP-AROUND)
===================================================================== */
function initDeck(cfg, musicEngine) {
  const deckStage = document.getElementById('deckStage');
  const deckDots = document.getElementById('deckDots');
  const bgTitle = document.getElementById('bgTitle');
  const counterEl = document.getElementById('igCounter');
  const liquidPath = document.getElementById('liquidPath');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');

  const storageKey = cfg.IG_STORAGE_KEY || 'raizza_ig_likes_v1';
  const likedMap = loadLikedMap(storageKey);
  const bubbleText = cfg.IG_LIKE_BUBBLE_TEXT || 'You liked this memory';
  const handle = cfg.IG_HANDLE || 'raizza';
  const nextPage = cfg.NEXT_PAGE || 'question.html';
  const redirectDelay = cfg.REDIRECT_DELAY_MS ?? 380;

  let currentIndex = 0;
  let isAnimatingSwipe = false;
  let isLeavingToQuestion = false;

  const cards = cfg.MEMORIES.map((item, idx) => {
    const card = document.createElement('article');
    card.className = 'chain-card';

    const mediaTag = item.type === 'video'
      ? `<video class="card-media" src="${item.src}" playsinline loop muted preload="metadata"></video>`
      : `<img class="card-media" src="${item.src}" alt="${item.caption}" loading="eager" />`;

    card.innerHTML = `
      <div class="chain-cord" aria-hidden="true"></div>
      <div class="chain-clasp" aria-hidden="true"></div>
      <div class="ig-post">
        <div class="card-frame">
          ${mediaTag}
          <div class="card-fallback">Add ${item.src} to your folder</div>
          <div class="double-tap-heart" aria-hidden="true">♥</div>
        </div>
        <div class="ig-actions">
          <button class="like-btn" type="button" aria-label="Like memory">♡</button>
          <div class="ig-like-bubble" role="status" aria-live="polite">♥ ${bubbleText}</div>
        </div>
        <div class="ig-meta">
          <div class="ig-likes-count">0 likes</div>
          <p class="card-caption"><strong>${handle}</strong>${item.caption}</p>
        </div>
      </div>
    `;

    const frame = card.querySelector('.card-frame');
    const media = card.querySelector('.card-media');
    const popHeart = card.querySelector('.double-tap-heart');
    const likeBtn = card.querySelector('.like-btn');
    const bubble = card.querySelector('.ig-like-bubble');
    const likesCountEl = card.querySelector('.ig-likes-count');

    let bubbleTimer = null;
    let lastTap = 0;

    function syncLikeUI(showBubble) {
      const isLiked = Boolean(likedMap[idx]);
      likeBtn.classList.toggle('is-liked', isLiked);
      likeBtn.textContent = isLiked ? '♥' : '♡';
      likesCountEl.textContent = isLiked ? '1 like · saved' : '0 likes';

      if (showBubble && isLiked) {
        bubble.classList.add('is-visible');
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(() => bubble.classList.remove('is-visible'), 2200);
      } else if (!isLiked) {
        bubble.classList.remove('is-visible');
      }
    }

    function triggerPopHeart() {
      popHeart.classList.remove('is-popping');
      void popHeart.offsetWidth;
      popHeart.classList.add('is-popping');
    }

    media.addEventListener('error', () => frame.classList.add('is-missing'));

    likeBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    likeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextState = !likedMap[idx];
      likedMap[idx] = nextState;
      saveLikedMap(storageKey, likedMap);
      syncLikeUI(nextState);
      if (nextState) triggerPopHeart();
    });

    frame.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 320) {
        likedMap[idx] = true;
        saveLikedMap(storageKey, likedMap);
        syncLikeUI(true);
        triggerPopHeart();
      }
      lastTap = now;
    });

    syncLikeUI(false);

    if (deckStage) deckStage.appendChild(card);

    let dot = null;
    if (deckDots) {
      dot = document.createElement('span');
      dot.className = 'deck-dot';
      deckDots.appendChild(dot);
    }

    return { card, media, dot, item, idx };
  });

  function syncVideos() {
    cards.forEach(({ media, item }, idx) => {
      if (item.type !== 'video') return;
      if (idx === currentIndex) {
        media.play().catch(() => {});
      } else {
        media.pause();
      }
    });
  }

  function playLiquidSwipe(direction = 'next') {
    if (!liquidPath) return;
    const start = performance.now();
    const duration = 480;

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const bulge = Math.sin(t * Math.PI) * 22;

      if (direction === 'next') {
        const edge = 100 - ease * 100;
        const ctrl = Math.max(0, edge - bulge);
        liquidPath.setAttribute('d', `M 100 0 L ${edge} 0 Q ${ctrl} 50 ${edge} 100 L 100 100 Z`);
      } else {
        const edge = ease * 100;
        const ctrl = Math.min(100, edge + bulge);
        liquidPath.setAttribute('d', `M 0 0 L ${edge} 0 Q ${ctrl} 50 ${edge} 100 L 0 100 Z`);
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        liquidPath.setAttribute('d', 'M 100 0 L 100 0 L 100 100 L 100 100 Z');
      }
    }

    requestAnimationFrame(frame);
  }

  function goToQuestionPage() {
    if (isLeavingToQuestion) return;
    isLeavingToQuestion = true;
    playLiquidSwipe('next');
    setTimeout(() => {
      window.location.href = nextPage;
    }, redirectDelay);
  }

  function renderDeck() {
    const active = cards[currentIndex];
    if (bgTitle && active) {
      bgTitle.textContent = active.item.backTitle || 'RAIZZA';
    }
    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${cards.length}`;
    }

    cards.forEach(({ card, dot }, idx) => {
      const isActive = idx === currentIndex;
      card.classList.toggle('is-active', isActive);
      card.style.transform = isActive
        ? ''
        : `translateX(${idx < currentIndex ? '-130%' : '130%'}) rotate(${idx < currentIndex ? '-10deg' : '10deg'})`;
      card.style.zIndex = isActive ? '3' : '1';
      if (dot) dot.classList.toggle('is-active', isActive);
    });

    const isLastCard = currentIndex === cards.length - 1;
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = isLastCard;
    if (nextPageBtn) nextPageBtn.classList.toggle('is-visible', isLastCard);

    syncVideos();
  }

  function goToCard(targetIndex, direction = 'next') {
    if (isAnimatingSwipe || isLeavingToQuestion || !cards.length) return;
    if (targetIndex < 0 || targetIndex >= cards.length || targetIndex === currentIndex) return;

    isAnimatingSwipe = true;
    playLiquidSwipe(direction);

    setTimeout(() => {
      currentIndex = targetIndex;
      renderDeck();
      musicEngine.switchForSlide(currentIndex);
      isAnimatingSwipe = false;
    }, 180);
  }

  renderDeck();

  if (deckStage && cards.length) {
    let dragStartX = 0;
    let dragDeltaX = 0;
    let isDragging = false;

    deckStage.addEventListener('pointerdown', (e) => {
      if (isAnimatingSwipe || isLeavingToQuestion) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragDeltaX = 0;
      cards[currentIndex].card.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const rawDelta = e.clientX - dragStartX;
      const atFirst = currentIndex === 0 && rawDelta > 0;
      const atLast = currentIndex === cards.length - 1 && rawDelta < 0;

      dragDeltaX = (atFirst || atLast) ? rawDelta * 0.15 : rawDelta;
      cards[currentIndex].card.style.transform = `translateX(${dragDeltaX}px) rotate(${dragDeltaX * 0.06}deg)`;
    });

    window.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      const activeCard = cards[currentIndex].card;
      activeCard.classList.remove('is-dragging');

      if (dragDeltaX < -cfg.SWIPE_THRESHOLD && currentIndex < cards.length - 1) {
        goToCard(currentIndex + 1, 'next');
      } else if (dragDeltaX > cfg.SWIPE_THRESHOLD && currentIndex > 0) {
        goToCard(currentIndex - 1, 'prev');
      } else {
        activeCard.style.transform = '';
      }
    });
  }

  prevBtn?.addEventListener('click', () => goToCard(currentIndex - 1, 'prev'));
  nextBtn?.addEventListener('click', () => goToCard(currentIndex + 1, 'next'));
  nextPageBtn?.addEventListener('click', () => goToQuestionPage());

  return {
    getCurrentIndex: () => currentIndex,
    syncVideos
  };
}

/* =====================================================================
   5. ENTRY SCREEN TRANSITION
===================================================================== */
function initEntry(cfg, musicEngine, deckApi) {
  const entryScreen = document.getElementById('entryScreen');
  const memoriesWrapper = document.getElementById('memoriesWrapper');
  const enterBtn = document.getElementById('enterBtn');
  if (!enterBtn) return;

  enterBtn.addEventListener('click', () => {
    musicEngine.setEntered(true);
    musicEngine.switchForSlide(deckApi.getCurrentIndex());
    deckApi.syncVideos();

    entryScreen?.classList.add('is-leaving');
    memoriesWrapper?.classList.add('is-active');

    setTimeout(() => {
      if (entryScreen) entryScreen.style.display = 'none';
    }, cfg.TRANSITION_MS);
  });
}

/* =====================================================================
   BOOT
===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.APP_CONFIG;
  if (!cfg) return;

  initPetals(cfg.PETAL_COUNT);
  initIgHeader(cfg);
  const musicEngine = createMusicEngine(cfg);
  const deckApi = initDeck(cfg, musicEngine);
  initEntry(cfg, musicEngine, deckApi);
});
