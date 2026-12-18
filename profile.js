const PROFILE = {
  username: 'r41lwk',
  displayName: 'Aizza',
  pronouns: 'she/her',
  avatar: 'memory2.jpg',
  bio: '5 videos I love about you.',
  followersText: '10M',
  followingCount: 1
};

const VIDEOS = [
  {
    id: 'vid_1',
    src: 'haircut.mp4',
    title: 'School haircut',
    caption: 'The haircut you hated when going to school 😂'
  },
  {
    id: 'vid_2',
    src: 'raizza6.mp4',
    title: 'Valentines Day',
    caption: 'You did this on Valentines Day, really appreciate having you.'
  },
  {
    id: 'vid_3',
    src: 'raizza7.mp4',
    title: 'AI vid',
    caption: 'The AI generated vid I made for both of us 😂'
  },
  {
    id: 'vid_4',
    src: 'raizza13.mp4',
    title: 'Favorite one',
    caption: 'The way you walked left me speechless babe❤️❤️'
  },
  {
    id: 'vid_5',
    src: 'raizza10.mp4',
    title: 'Favorite one',
    caption: 'When you used to send me vid like this in bed,I missed you Soo much babe.'
  }
];

const FOLLOW_STORAGE_KEY = 'raizza_profile_follow_v1';
const LIKES_STORAGE_KEY = 'raizza_profile_likes_v1';
const SKY_PAGE = 'sky.html';
const SKY_PULL_THRESHOLD = 125;
const PREVIE_DELAY_MS = 10000;

const usernameEl = document.getElementById('profileUsername');
const avatarEl = document.getElementById('profileAvatar');
const nameEl = document.getElementById('profileName');
const pronounsEl = document.getElementById('profilePronouns');
const bioEl = document.getElementById('profileBio');
const statPostsEl = document.getElementById('statPosts');
const statFollowersEl = document.getElementById('statFollowers');
const statFollowingEl = document.getElementById('statFollowing');
const followBtn = document.getElementById('followBtn');
const previeBtn = document.getElementById('previeBtn');
const videoGrid = document.getElementById('videoGrid');

const videoModal = document.getElementById('videoModal');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalHandle = document.getElementById('modalHandle');
const modalVideo = document.getElementById('modalVideo');
const modalLikeBtn = document.getElementById('modalLikeBtn');
const modalLikeLabel = document.getElementById('modalLikeLabel');
const modalCaption = document.getElementById('modalCaption');

const igApp = document.getElementById('igApp');
const pullToSky = document.getElementById('pullToSky');
const pullToSkyText = document.getElementById('pullToSkyText');
const skyCurtain = document.getElementById('skyCurtain');

let activeVideoId = null;

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function loadLikes() {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveLikes(map) {
  try {
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(map));
  } catch (_) { }
}

let likesMap = loadLikes();
let isFollowing = localStorage.getItem(FOLLOW_STORAGE_KEY) === 'true';

function syncProfile() {
  usernameEl.textContent = PROFILE.username;
  avatarEl.src = PROFILE.avatar;
  nameEl.textContent = PROFILE.displayName;
  pronounsEl.textContent = PROFILE.pronouns;
  bioEl.textContent = PROFILE.bio;
  statPostsEl.textContent = String(VIDEOS.length);
  statFollowersEl.textContent = isFollowing ? '10M+1' : PROFILE.followersText;
  statFollowingEl.textContent = String(PROFILE.followingCount);
  modalHandle.textContent = PROFILE.username;

  followBtn.textContent = isFollowing ? 'Following' : 'Follow';
  followBtn.classList.toggle('is-following', isFollowing);
}

function syncModalLike() {
  if (!activeVideoId) return;
  const liked = Boolean(likesMap[activeVideoId]);
  modalLikeBtn.textContent = liked ? '♥' : '♡';
  modalLikeBtn.classList.toggle('is-liked', liked);
  modalLikeLabel.textContent = liked ? '1 like · saved' : '0 likes';
}

function openVideo(item) {
  activeVideoId = item.id;
  modalVideo.src = item.src;
  modalVideo.currentTime = 0;
  modalCaption.textContent = item.caption;
  syncModalLike();
  videoModal.hidden = false;
  document.body.style.overflow = 'hidden';
  modalVideo.play().catch(() => { });
}

function closeVideo() {
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
  videoModal.hidden = true;
  document.body.style.overflow = '';
  activeVideoId = null;
}

function captureVideoThumb(src, onReady, onFail) {
  const probe = document.createElement('video');
  probe.muted = true;
  probe.playsInline = true;
  probe.preload = 'metadata';
  probe.crossOrigin = 'anonymous';
  probe.src = src;

  let done = false;
  let durationSec = 0;

  const finishFail = () => {
    if (done) return;
    done = true;
    onFail();
  };

  probe.addEventListener('loadedmetadata', () => {
    durationSec = Number.isFinite(probe.duration) ? probe.duration : 0;
    const seekTo = Math.min(0.6, Math.max(0.05, (durationSec || 1) * 0.1));
    try {
      probe.currentTime = seekTo;
    } catch (_) {
      finishFail();
    }
  });

  probe.addEventListener('seeked', () => {
    if (done) return;
    try {
      const w = probe.videoWidth || 360;
      const h = probe.videoHeight || 640;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(probe, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      done = true;
      onReady({ dataUrl, durationText: formatDuration(durationSec) });
    } catch (_) {
      finishFail();
    }
  });

  probe.addEventListener('error', finishFail);
  setTimeout(finishFail, 4000);
}

function renderGrid() {
  videoGrid.innerHTML = '';

  VIDEOS.forEach((item) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'ig-tile';
    tile.innerHTML = `
      <div class="ig-tile-fallback">${item.title}</div>
      <div class="ig-tile-overlay">
        <div class="ig-tile-top">
          <span class="ig-tile-duration" hidden></span>
          <span class="ig-reel-icon">▶</span>
        </div>
        <span class="ig-tile-title">${item.title}</span>
      </div>
    `;

    const fallback = tile.querySelector('.ig-tile-fallback');
    const durationBadge = tile.querySelector('.ig-tile-duration');

    captureVideoThumb(
      item.src,
      ({ dataUrl, durationText }) => {
        const img = document.createElement('img');
        img.className = 'ig-tile-thumb';
        img.src = dataUrl;
        img.alt = item.title;
        fallback.replaceWith(img);

        if (durationText) {
          durationBadge.textContent = durationText;
          durationBadge.hidden = false;
        }
      },
      () => { }
    );

    tile.addEventListener('click', () => openVideo(item));
    videoGrid.appendChild(tile);
  });
}

followBtn.addEventListener('click', () => {
  isFollowing = !isFollowing;
  try {
    localStorage.setItem(FOLLOW_STORAGE_KEY, String(isFollowing));
  } catch (_) { }
  syncProfile();
});

modalLikeBtn.addEventListener('click', () => {
  if (!activeVideoId) return;
  likesMap[activeVideoId] = !likesMap[activeVideoId];
  saveLikes(likesMap);
  syncModalLike();
});

let lastModalTap = 0;
modalVideo.addEventListener('click', () => {
  const now = Date.now();
  if (now - lastModalTap < 320 && activeVideoId) {
    likesMap[activeVideoId] = true;
    saveLikes(likesMap);
    syncModalLike();
  }
  lastModalTap = now;
});

modalCloseBtn.addEventListener('click', closeVideo);
modalBackdrop.addEventListener('click', closeVideo);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !videoModal.hidden) closeVideo();
});

// Pull-down-to-sky transformation
let pullStartY = 0;
let isPullingToSky = false;
let isWarpingToSky = false;

function resetPullState() {
  isPullingToSky = false;
  if (igApp && !isWarpingToSky) {
    igApp.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
    igApp.style.transform = '';
  }
  if (pullToSky) {
    pullToSky.classList.remove('is-armed');
    pullToSky.style.transform = 'translate(-50%, -100%)';
  }
}

function triggerSkyTransformation() {
  if (isWarpingToSky) return;
  isWarpingToSky = true;
  modalVideo.pause();
  videoModal.hidden = true;
  document.body.style.overflow = '';

  if (pullToSky) pullToSky.style.transform = 'translate(-50%, -100%)';
  if (igApp) igApp.classList.add('is-warping');
  if (skyCurtain) skyCurtain.classList.add('is-active');

  setTimeout(() => {
    window.location.href = SKY_PAGE;
  }, 620);
}

previeBtn?.addEventListener('click', triggerSkyTransformation);

setTimeout(() => {
  if (previeBtn) previeBtn.hidden = false;
}, PREVIE_DELAY_MS);

document.addEventListener('touchstart', (e) => {
  if (isWarpingToSky || !videoModal.hidden) return;
  if (window.scrollY > 2 || e.touches.length !== 1) return;
  pullStartY = e.touches[0].clientY;
  isPullingToSky = true;
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (!isPullingToSky || isWarpingToSky || !videoModal.hidden) return;
  const deltaY = e.touches[0].clientY - pullStartY;

  if (deltaY <= 0 || window.scrollY > 2) {
    resetPullState();
    return;
  }

  const dampened = Math.min(180, deltaY * 0.52);
  const scale = 1 - Math.min(0.06, dampened * 0.0003);
  const armed = deltaY >= SKY_PULL_THRESHOLD;

  if (igApp) {
    igApp.style.transition = 'none';
    igApp.style.transform = `translateY(${dampened}px) scale(${scale})`;
  }
  if (pullToSky) {
    const pillY = Math.min(20, dampened * 0.25 - 24);
    pullToSky.style.transform = `translate(-50%, ${pillY}px)`;
    pullToSky.classList.toggle('is-armed', armed);
  }
  if (pullToSkyText) {
    pullToSkyText.textContent = armed ? 'Release for sky' : 'Pull down for sky';
  }
}, { passive: true });

document.addEventListener('touchend', (e) => {
  if (!isPullingToSky || isWarpingToSky) return;
  const endY = e.changedTouches[0]?.clientY ?? pullStartY;
  const deltaY = endY - pullStartY;

  if (window.scrollY <= 2 && deltaY >= SKY_PULL_THRESHOLD) {
    isPullingToSky = false;
    triggerSkyTransformation();
  } else {
    resetPullState();
  }
});

document.addEventListener('touchcancel', resetPullState);

syncProfile();
renderGrid();