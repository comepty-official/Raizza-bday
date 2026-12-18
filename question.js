const NEXT_AFTER_QUESTIONS = 'profile.html'; const QUESTION_STORAGE_KEY = 'raizza_question_answers_v1';

const QUESTION_MUSIC = {
  src: 'music-3.mp3',
  startSec: 150,
  volume: 1,
  loop: true
};

const GAME_WORDS = [
  'Glowing',
  'Funny',
  'Rare',
  'Stubborn',
  'Sweet',
  'Iconic',
  'Warm',
  'Mine'
];

const QUESTION_FLOW = [
  {
    id: 'love_check',
    type: 'yesno',
    question: 'Raizza do you love me?',
    hint: 'Pick an answer below.',
    expected: 'no',
    yesLabel: 'Yes',
    noLabel: 'No',
    dodgeYes: true,
    yesDodgeLimit: 5,
    yesMorphToNoAfterLimit: true,
    wrongAnswerMsg: 'Not that one.'
  },
  {
    id: 'fav_color',
    type: 'choice',
    question: 'Let us see how much I know you babe, what is your favorite color?',
    hint: 'Pick one.',
    options: ['Red', 'Pink', 'Black', 'Yellow'],
    expected: 'Black',
    wrongAnswerMsg: 'Nope, it is black'
  },
  {
    id: 'turning_age',
    type: 'choice',
    question: 'How old are you turning?',
    hint: 'Do not mess this up.',
    options: ['18', '20', '16', '17'],
    expected: '17',
    wrongAnswerMsg: 'Wrong age.'
  },
  {
    id: 'birthday_treat',
    type: 'yesno',
    question: 'Are you actually going to let me buy you food on your birthday?',
    hint: 'Pick the expected answer.',
    expected: 'yes',
    yesLabel: 'Yes',
    noLabel: 'No',
    wrongAnswerMsg: 'Say yes already.'
  },
  {
    id: 'meet_up',
    type: 'yesno',
    question: 'Do you want us to meet up in real life?',
    hint: 'No dodging this one.',
    expected: 'yes',
    yesLabel: 'YESSSSSS',
    noLabel: 'Nooo',
    wrongAnswerMsg: 'Pick yes.'
  },
  {
    id: 'late_songs',
    type: 'yes',
    question: 'Do You hate me?',
    hint: 'Both dont count',
    expected: 'yes',
    yesLabel: 'Yes',
    noLabel: 'No',
    wrongAnswerMsg: 'Yes you do, shut up! (im sorry)'
  },
  {
    id: 'photo_debt',
    type: 'yesno',
    question: 'Do you still owe me a proper birthday picture?',
    hint: 'You know you do.',
    expected: 'yes',
    yesLabel: 'Yes',
    noLabel: 'No',
    wrongAnswerMsg: 'Nope, still yes.'
  },
  {
    id: 'final_verdict',
    type: 'yesno',
    question: 'Ready for the mini game?',
    hint: 'Tap yes.',
    expected: 'yes',
    yesLabel: 'Yes',
    noLabel: 'No',
    wrongAnswerMsg: 'Tap yes.'
  }
];

const qGhostStack = document.getElementById('qGhostStack');
const qCard = document.getElementById('qCard');
const qGame = document.getElementById('qGame');
const qDone = document.getElementById('qDone');
const qProgress = document.getElementById('qProgress');
const qTitle = document.getElementById('qTitle');
const qHint = document.getElementById('qHint');
const qArena = document.getElementById('qArena');
const yesBtn = document.getElementById('yesBtn');
const noBtn = document.getElementById('noBtn');
const qChoices = document.getElementById('qChoices');
const qNote = document.getElementById('qNote');
const qSummary = document.getElementById('qSummary');
const nextPageBtn = document.getElementById('nextPageBtn');

const qGameField = document.getElementById('qGameField');
const qGameScore = document.getElementById('qGameScore');
const qGameWords = document.getElementById('qGameWords');

let stepIndex = 0;
let yesAttempts = 0;
let yesMorphedToNo = false;
let isTransitioning = false;
const answers = [];

const bgAudio = new Audio();
bgAudio.preload = 'auto';
let musicStarted = false;
let musicSeekApplied = false;

function applyStartTime() {
  if (musicSeekApplied || QUESTION_MUSIC.startSec <= 0) return;
  if (!Number.isFinite(bgAudio.duration) || bgAudio.duration <= 0) return;
  try {
    bgAudio.currentTime = Math.min(QUESTION_MUSIC.startSec, Math.max(0, bgAudio.duration - 0.5));
    musicSeekApplied = true;
  } catch (_) { }
}

function tryPlayMusic() {
  applyStartTime();
  const promise = bgAudio.play();
  if (promise && typeof promise.then === 'function') {
    promise.then(() => {
      musicStarted = true;
      if (qNote.textContent === 'Tap anywhere to play music-2.mp3.') {
        qNote.textContent = '';
      }
    }).catch(() => { });
  }
}

function unlockMusicOnGesture() {
  if (musicStarted) return;
  if (!bgAudio.src) {
    bgAudio.src = QUESTION_MUSIC.src;
    bgAudio.load();
  }
  tryPlayMusic();
}

function startMusicTwo() {
  bgAudio.loop = QUESTION_MUSIC.loop;
  bgAudio.volume = QUESTION_MUSIC.volume;
  bgAudio.src = QUESTION_MUSIC.src;

  bgAudio.addEventListener('loadedmetadata', () => {
    applyStartTime();
    tryPlayMusic();
  });

  bgAudio.addEventListener('canplay', () => {
    if (!musicStarted) tryPlayMusic();
  });

  bgAudio.addEventListener('playing', () => {
    musicStarted = true;
    document.removeEventListener('pointerdown', unlockMusicOnGesture);
    document.removeEventListener('touchstart', unlockMusicOnGesture);
  });

  document.addEventListener('pointerdown', unlockMusicOnGesture, { passive: true });
  document.addEventListener('touchstart', unlockMusicOnGesture, { passive: true });

  bgAudio.load();
  tryPlayMusic();
}

function renderGhostStack() {
  if (!qGhostStack) return;
  qGhostStack.innerHTML = '';

  const recent = answers.slice(-3);
  recent.forEach((entry, i) => {
    const depth = recent.length - i;
    const ghost = document.createElement('div');
    ghost.className = 'q-ghost-card';
    ghost.style.opacity = String(Math.max(0.14, 0.42 - depth * 0.09));
    ghost.style.transform = `translate(${(i % 2 === 0 ? -1 : 1) * depth * 18}px, ${-depth * 26}px) rotate(${(i % 2 === 0 ? -1 : 1) * depth * 4.5}deg) scale(${1 - depth * 0.04})`;
    ghost.innerHTML = `
      <div class="q-ghost-q">${entry.question}</div>
      <span class="q-ghost-pick">Picked: ${entry.picked}</span>
    `;
    qGhostStack.appendChild(ghost);
  });
}

function currentStep() {
  return QUESTION_FLOW[stepIndex];
}

function resetButtonPositions() {
  yesBtn.style.left = '14%';
  yesBtn.style.top = '50%';
  yesBtn.style.right = 'auto';
  yesBtn.style.transform = 'translateY(-50%)';

  noBtn.style.right = '14%';
  noBtn.style.top = '50%';
  noBtn.style.left = 'auto';
  noBtn.style.transform = 'translateY(-50%)';
}

function renderQuestion() {
  renderGhostStack();
  const step = currentStep();
  if (!step) {
    startShootingGame();
    return;
  }

  yesAttempts = 0;
  yesMorphedToNo = false;

  qProgress.textContent = `${stepIndex + 1} / ${QUESTION_FLOW.length}`;
  qTitle.textContent = step.question;
  qHint.textContent = step.hint;
  qNote.textContent = '';

  yesBtn.classList.remove('is-morphed', 'is-dodging');
  qArena.classList.toggle('is-both-mode', step.expected === 'both');
  qArena.classList.toggle('is-choice-mode', step.type === 'choice');

  if (step.type === 'choice') {
    yesBtn.hidden = true;
    yesBtn.style.display = 'none';
    noBtn.hidden = true;
    noBtn.style.display = 'none';
    qChoices.hidden = false;
    qChoices.style.display = 'grid';
    qChoices.innerHTML = '';

    step.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-choice-btn';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (isTransitioning) return;
        if (opt === step.expected) {
          saveAndAdvance(opt);
        } else {
          btn.classList.add('is-wrong');
          qNote.textContent = step.wrongAnswerMsg || 'Try again.';
          setTimeout(() => btn.classList.remove('is-wrong'), 320);
        }
      });
      qChoices.appendChild(btn);
    });
  } else {
    qChoices.innerHTML = '';
    qChoices.hidden = true;
    qChoices.style.display = 'none';
    yesBtn.hidden = false;
    yesBtn.style.display = '';
    noBtn.hidden = false;
    noBtn.style.display = '';
    yesBtn.textContent = step.yesLabel || 'Yes';
    noBtn.textContent = step.noLabel || 'No';
    resetButtonPositions();
  }
}

function moveYesButton() {
  const arenaRect = qArena.getBoundingClientRect();
  const btnRect = yesBtn.getBoundingClientRect();
  const pad = 12;

  const maxX = Math.max(pad, arenaRect.width - btnRect.width - pad);
  const maxY = Math.max(pad, arenaRect.height - btnRect.height - pad);

  const nextX = Math.floor(pad + Math.random() * (maxX - pad));
  const nextY = Math.floor(pad + Math.random() * (maxY - pad));

  yesBtn.style.left = `${nextX}px`;
  yesBtn.style.top = `${nextY}px`;
  yesBtn.style.right = 'auto';
  yesBtn.style.transform = 'none';

  yesBtn.classList.remove('is-dodging');
  void yesBtn.offsetWidth;
  yesBtn.classList.add('is-dodging');
}

function saveAndAdvance(pickedChoice) {
  if (isTransitioning) return;
  const step = currentStep();

  answers.push({
    id: step.id,
    question: step.question,
    expected: step.expected,
    picked: pickedChoice
  });

  try {
    localStorage.setItem(QUESTION_STORAGE_KEY, JSON.stringify(answers));
  } catch (_) { }

  isTransitioning = true;
  qCard.classList.add('is-swapping');

  setTimeout(() => {
    stepIndex += 1;
    qCard.classList.remove('is-swapping');
    isTransitioning = false;
    renderQuestion();
  }, 240);
}

function handleYesClick() {
  const step = currentStep();
  if (!step || isTransitioning) return;

  if (yesMorphedToNo) {
    saveAndAdvance('no');
    return;
  }

  if (step.dodgeYes) {
    yesAttempts += 1;
    const limit = step.yesDodgeLimit || 5;

    if (yesAttempts >= limit && step.yesMorphToNoAfterLimit) {
      yesMorphedToNo = true;
      yesBtn.textContent = step.noLabel || 'No';
      yesBtn.classList.add('is-morphed');
      resetButtonPositions();
      qNote.textContent = 'Fine, it is No now.';
      return;
    }

    moveYesButton();
    qNote.textContent = `Nice try (${yesAttempts}/${limit})`;
    return;
  }

  if (step.expected === 'yes' || step.expected === 'both') {
    saveAndAdvance('yes');
  } else {
    qNote.textContent = step.wrongAnswerMsg || 'Pick the other one.';
  }
}

function handleNoClick() {
  const step = currentStep();
  if (!step || isTransitioning) return;

  if (step.expected === 'no' || step.expected === 'both') {
    saveAndAdvance('no');
  } else {
    qNote.textContent = step.wrongAnswerMsg || 'Try Yes.';
  }
}

function startShootingGame() {
  qCard.hidden = true;
  document.body.classList.add('is-game-dark');
  qGame.hidden = false;

  let popped = 0;
  const total = GAME_WORDS.length;
  qGameScore.textContent = `0 / ${total}`;
  qGameWords.innerHTML = '';
  qGameField.innerHTML = '';

  function spawnTarget() {
    if (popped >= total) return;

    const word = GAME_WORDS[popped];
    const target = document.createElement('button');
    target.type = 'button';
    target.className = 'q-target';
    target.textContent = '✦';

    const fieldW = qGameField.clientWidth || 320;
    const fieldH = qGameField.clientHeight || 260;
    const size = 56;
    const pad = 12;

    const x = Math.floor(pad + Math.random() * Math.max(1, fieldW - size - pad * 2));
    const y = Math.floor(pad + Math.random() * Math.max(1, fieldH - size - pad * 2));

    target.style.left = `${x}px`;
    target.style.top = `${y}px`;

    target.addEventListener('click', () => {
      target.remove();
      popped += 1;
      qGameScore.textContent = `${popped} / ${total}`;

      const popLabel = document.createElement('span');
      popLabel.className = 'q-pop-word';
      popLabel.textContent = word;
      popLabel.style.left = `${x + size / 2}px`;
      popLabel.style.top = `${y + size / 2}px`;
      qGameField.appendChild(popLabel);
      setTimeout(() => popLabel.remove(), 1150);

      const chip = document.createElement('span');
      chip.className = 'q-word-chip';
      chip.textContent = word;
      qGameWords.appendChild(chip);

      if (popped >= total) {
        setTimeout(showDone, 750);
      } else {
        setTimeout(spawnTarget, 180);
      }
    });

    qGameField.appendChild(target);
  }

  spawnTarget();
}

function showDone() {
  document.body.classList.remove('is-game-dark');
  qGame.hidden = true;
  qDone.hidden = false;
  qSummary.textContent = `You cleared all ${QUESTION_FLOW.length} questions and popped every word.`;
}

yesBtn.addEventListener('pointerdown', (e) => {
  const step = currentStep();
  if (!step || yesMorphedToNo || !step.dodgeYes) return;
  if (e.pointerType === 'mouse' && yesAttempts < (step.yesDodgeLimit || 5) - 1) {
    yesAttempts += 1;
    moveYesButton();
    qNote.textContent = `Too slow (${yesAttempts}/${step.yesDodgeLimit || 5})`;
  }
});

yesBtn.addEventListener('click', handleYesClick);
noBtn.addEventListener('click', handleNoClick);

nextPageBtn.addEventListener('click', () => {
  window.location.href = NEXT_AFTER_QUESTIONS;
});

startMusicTwo();
renderQuestion();
