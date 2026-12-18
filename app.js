/* =====================================================================
   TOP-LEVEL CUSTOMIZATION VARIABLES
===================================================================== */
const DEFAULT_VOLUME = 1;
const PETAL_COUNT = 18;
const TRANSITION_MS = 850;
const SWIPE_THRESHOLD = 65;

const MUSIC_TRACKS = [
  {
    startAt: 0,
    src: 'music-1.mp3',
    startTime: '00:11',
    endTime: null,
    loopSegment: true,
    volume: 1
  },
  
  
   
  
  

  {
    startAt: 3,
    src: 'music-2.mp3',
    startTime: '0:45',
    endTime: null,
    loopSegment: false,
    volume: 1
  }
];

const MEMORIES = [
  {
    type: 'video',
    src: 'haircut.mp4',
    backTitle: 'RAIZZA',
    caption: '“The hairCut u hated when going to school 😂😂”'
  },
  {
    type: 'image',
    src: 'memory-2.jpg',
    backTitle: 'DAY ONE',
    caption: 'Still one of my favorite days with you.'
  },
  {
    type: 'image',
    src: 'memory-3.jpg',
    backTitle: 'LAUGHS',
    caption: 'When we couldn’t stop laughing for no reason.'
  },
  
  
  
 
  
  
  {
    type: 'image',
    src: 'memory-4.jpg',
    backTitle: 'LATE NIGHT',
    caption: 'New song unlocked — our late-night vibe.'
  },
  {
    type: 'image',
    src: 'memory-5.jpg',
    backTitle: 'FOREVER',
    caption: 'More memories to make this year.'
  },
  
  
  
  
 
  
  
  
 
];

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

function clampVolume(value) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : DEFAULT_VOLUME));
}

/* =====================================================================
   1. FLOATING PETALS
===================================================================== */
const petalsLayer = document.getElementById('petalsLayer');
if (petalsLayer) {
  for (let i = 0; i < PETAL_COUNT; i++) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    const size = Math.random() * 14 + 10;
    petal.style.width = `${size}px`;
    petal.style.height = `${size * 1.28}px`;
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDuration = `${Math.random() * 8 + 9}s`;
    petal.style.animationDelay = `${Math.random() * 10}s`;
    petal.style.setProperty('--drift', `${(Math.random() - 0.5) * 90}px`);
    petal.style.setProperty('--spin', `${Math.random() > 0.5 ? '' : '-'}${Math.floor(Math.random() * 220 + 140)}deg`);
    petalsLayer.appendChild(petal);
  }
}

/* =====================================================================
   2. DANGLING CHAIN CARDS + LIQUID SWIPE
===================================================================== */
const deckStage = document.getElementById('deckStage');
const deckDots = document.getElementById('deckDots');
const bgTitle = document.getElementById('bgTitle');
const liquidPath = document.getElementById('liquidPath');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

let currentIndex = 0;
let isAnimatingSwipe = false;

const cards = MEMORIES.map((item, idx) => {
  const card = document.createElement('article');
  card.className = 'chain-card';

  const mediaTag = item.type === 'video'
    ? `<video class="card-media" src="${item.src}" playsinline loop muted preload="metadata"></video>`
    : `<img class="card-media" src="${item.src}" alt="${item.caption}" loading="eager" />`;

  card.innerHTML = `
    <div class="chain-cord" aria-hidden="true"></div>
    <div class="chain-clasp" aria-hidden="true"></div>
    <div class="card-frame">
      ${mediaTag}
      <div class="card-fallback">Add ${item.src} to your folder</div>
      <button class="like-btn" type="button" aria-label="Like memory">♥</button>
      <div class="card-caption-bar">
        <p class="card-caption">${item.caption}</p>
      </div>
    </div>
  `;

  const frame = card.querySelector('.card-frame');
  const media = card.querySelector('.card-media');
  media.addEventListener('error', () => frame.classList.add('is-missing'));

  const likeBtn = card.querySelector('.like-btn');
  likeBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  likeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    likeBtn.classList.toggle('is-liked');
  });

  deckStage.appendChild(card);

  const dot = document.createElement('span');
  dot.className = 'deck-dot';
  deckDots.appendChild(dot);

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

function playLiquidSwipe(direction) {
  if (!liquidPath) return;
  const start = performance.now();
  const duration = 520;

  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const bulge = Math.sin(t * Math.PI) * 26;

    if (direction === 'next') {
      const edge = 100 - ease * 100;
      const ctrl = Math.max(0, edge - bulge);
      liquidPath.setAttribute(
        'd',
        `M 100 0 L ${edge} 0 Q ${ctrl} 50 ${edge} 100 L 100 100 Z`
      );
    } else {
      const edge = ease * 100;
      const ctrl = Math.min(100, edge + bulge);
      liquidPath.setAttribute(
        'd',
        `M 0 0 L ${edge} 0 Q ${ctrl} 50 ${edge} 100 L 0 100 Z`
      );
    }

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      liquidPath.setAttribute('d', 'M 100 0 L 100 0 L 100 100 L 100 100 Z');
    }
  }

  requestAnimationFrame(frame);
}

function goToCard(nextIndex, direction = 'next') {
  if (isAnimatingSwipe) return;
  const wrapped = (nextIndex + cards.length) % cards.length;
  if (wrapped === currentIndex) return;

  isAnimatingSwipe = true;
  playLiquidSwipe(direction);

  setTimeout(() => {
    currentIndex = wrapped;
    renderDeck();
    if (hasEntered) switchMusicIfNeeded(currentIndex);
    isAnimatingSwipe = false;
  }, 190);
}

function renderDeck() {
  const active = cards[currentIndex];
  if (bgTitle && active) {
    bgTitle.textContent = active.item.backTitle || 'RAIZZA';
  }

  cards.forEach(({ card, dot }, idx) => {
    const isActive = idx === currentIndex;
    card.classList.toggle('is-active', isActive);
    card.style.transform = isActive ? '' : `translateX(${idx < currentIndex ? '-130%' : '130%'}) rotate(${idx < currentIndex ? '-12deg' : '12deg'})`;
    card.style.zIndex = isActive ? '3' : '1';
    dot.classList.toggle('is-active', isActive);
  });

  syncVideos();
}

renderDeck();

/* Pointer Left/Right Swipe */
let dragStartX = 0;
let dragDeltaX = 0;
let isDragging = false;

deckStage.addEventListener('pointerdown', (e) => {
  if (!hasEntered || isAnimatingSwipe) return;
  isDragging = true;
  dragStartX = e.clientX;
  dragDeltaX = 0;
  cards[currentIndex].card.classList.add('is-dragging');
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  dragDeltaX = e.clientX - dragStartX;
  const tilt = dragDeltaX * 0.08;
  cards[currentIndex].card.style.transform = `translateX(${dragDeltaX}px) rotate(${tilt}deg)`;
});

window.addEventListener('pointerup', () => {
  if (!isDragging) return;
  isDragging = false;
  const activeCard = cards[currentIndex].card;
  activeCard.classList.remove('is-dragging');

  if (Math.abs(dragDeltaX) > SWIPE_THRESHOLD) {
    goToCard(currentIndex + (dragDeltaX < 0 ? 1 : -1), dragDeltaX < 0 ? 'next' : 'prev');
  } else {
    activeCard.style.transform = '';
  }
});

prevBtn?.addEventListener('click', () => goToCard(currentIndex - 1, 'prev'));
nextBtn?.addEventListener('click', () => goToCard(currentIndex + 1, 'next'));

/* =====================================================================
   3. BACKGROUND MUSIC ENGINE (DIRECT AUDIO)
===================================================================== */
const bgAudio = new Audio();
bgAudio.preload = 'auto';

let activeTrack = null;
let hasEntered = false;
let didSeekOnLoad = false;

function getTrackForSlide(slideIndex) {
  let chosen = MUSIC_TRACKS[0];
  for (const track of MUSIC_TRACKS) {
    if (slideIndex >= track.startAt) chosen = track;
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

function switchMusicIfNeeded(slideIndex) {
  const target = getTrackForSlide(slideIndex);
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
  bgAudio.volume = clampVolume(target.volume ?? DEFAULT_VOLUME);
  bgAudio.loop = !target.endTime && target.loopSegment !== false;
  bgAudio.src = target.src;
  bgAudio.load();

  if (hasEntered) {
    bgAudio.play().catch(() => {});
  }
}

/* =====================================================================
   4. ENTRY SCREEN TRANSITION
===================================================================== */
const entryScreen = document.getElementById('entryScreen');
const memoriesWrapper = document.getElementById('memoriesWrapper');
const enterBtn = document.getElementById('enterBtn');

enterBtn.addEventListener('click', () => {
  hasEntered = true;
  switchMusicIfNeeded(currentIndex);
  syncVideos();

  entryScreen.classList.add('is-leaving');
  memoriesWrapper.classList.add('is-active');

  setTimeout(() => {
    entryScreen.style.display = 'none';
  }, TRANSITION_MS);
});
