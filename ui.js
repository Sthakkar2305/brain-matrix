/**
 * ════════════════════════════════════════════════════
 *  BRAIN MATRIX — ui.js
 *  UI Controller: screens, animations, modals, theme, sound, particles
 * ════════════════════════════════════════════════════
 */

const UI = (() => {

  // ── State ─────────────────────────────────────────
  let currentMode  = 'classic';
  let soundEnabled = true;
  let isLight      = false;
  let toastTimer   = null;

  // Audio context (lazily created on first interaction)
  let audioCtx = null;
  const getAudioCtx = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  };

  // ── Sound synthesis (no external files needed) ────
  const playTone = (freq, type, duration, gain = 0.3, delay = 0) => {
    if (!soundEnabled) return;
    try {
      const ctx  = getAudioCtx();
      const osc  = ctx.createOscillator();
      const env  = ctx.createGain();
      osc.connect(env);
      env.connect(ctx.destination);
      osc.type      = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      env.gain.setValueAtTime(0, ctx.currentTime + delay);
      env.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.05);
    } catch (e) { /* silent fail */ }
  };

  const Sounds = {
    click:   () => playTone(880, 'sine', 0.08, 0.15),
    correct: () => {
      playTone(523, 'sine', 0.12, 0.2, 0);
      playTone(659, 'sine', 0.12, 0.2, 0.1);
      playTone(784, 'sine', 0.15, 0.25, 0.2);
    },
    wrong: () => {
      playTone(220, 'sawtooth', 0.15, 0.3);
      playTone(180, 'sawtooth', 0.12, 0.2, 0.1);
    },
    levelComplete: () => {
      [523, 659, 784, 1047].forEach((f, i) => playTone(f, 'sine', 0.2, 0.3, i * 0.1));
    },
    gameOver: () => {
      [440, 330, 220, 110].forEach((f, i) => playTone(f, 'sawtooth', 0.25, 0.3, i * 0.1));
    },
    hint: () => {
      playTone(440, 'sine', 0.08, 0.2, 0);
      playTone(554, 'sine', 0.08, 0.2, 0.08);
    },
    tick: () => playTone(660, 'square', 0.04, 0.05),
    urgency: () => {
      playTone(880, 'square', 0.06, 0.15);
      playTone(1100, 'square', 0.05, 0.15, 0.06);
    },
  };

  // ════════════════════════════════════════════════
  //  BACKGROUND PARTICLE CANVAS
  // ════════════════════════════════════════════════
  const initParticles = () => {
    const canvas = document.getElementById('bgCanvas');
    const ctx    = canvas.getContext('2d');
    let W, H, particles, lines;

    const resize = () => {
      W = canvas.width  = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };

    const NUM_PARTICLES = 60;
    const NUM_LINES     = 25;

    const makeParticle = () => ({
      x:   Math.random() * W,
      y:   Math.random() * H,
      r:   Math.random() * 1.5 + 0.5,
      vx:  (Math.random() - 0.5) * 0.3,
      vy:  (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.5 + 0.1,
    });

    const makeLine = () => ({
      x1: Math.random() * W,
      y1: Math.random() * H,
      x2: Math.random() * W,
      y2: Math.random() * H,
      opacity: Math.random() * 0.06 + 0.01,
      pulse: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.01 + 0.005,
    });

    const init = () => {
      resize();
      particles = Array.from({ length: NUM_PARTICLES }, makeParticle);
      lines     = Array.from({ length: NUM_LINES }, makeLine);
    };

    let frame = 0;
    const animate = () => {
      ctx.clearRect(0, 0, W, H);
      frame++;

      // Draw neural lines
      lines.forEach(l => {
        l.pulse += l.speed;
        const alpha = (Math.sin(l.pulse) * 0.5 + 0.5) * l.opacity;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.strokeStyle = `rgba(0,245,255,${alpha})`;
        ctx.lineWidth   = 0.5;
        ctx.stroke();
      });

      // Draw particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -5)  p.x = W + 5;
        if (p.x > W+5) p.x = -5;
        if (p.y < -5)  p.y = H + 5;
        if (p.y > H+5) p.y = -5;

        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        grd.addColorStop(0, `rgba(124,58,237,${p.opacity})`);
        grd.addColorStop(1, 'transparent');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();
      });

      // Scan line effect (subtle)
      if (frame % 2 === 0) {
        const scanY = (frame * 0.5) % H;
        ctx.fillStyle = 'rgba(0,245,255,0.015)';
        ctx.fillRect(0, scanY, W, 2);
      }

      requestAnimationFrame(animate);
    };

    window.addEventListener('resize', () => { resize(); init(); });
    init();
    animate();
  };

  // ════════════════════════════════════════════════
  //  SCREEN MANAGEMENT
  // ════════════════════════════════════════════════
  const showScreen = (id) => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) {
      // Small delay to allow transition
      requestAnimationFrame(() => {
        requestAnimationFrame(() => el.classList.add('active'));
      });
    }
  };

  const goHome = () => {
    Sounds.click();
    showScreen('screen-splash');
    updateSplashStats();
    // Monetization hook
    showInterstitialAd();
  };

  // ════════════════════════════════════════════════
  //  GAME BOARD RENDERER
  // ════════════════════════════════════════════════
  const renderBoard = (puzzle, selectedIndex, onCellClick) => {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    board.className = `game-board grid-${puzzle.gridSize}`;

    puzzle.cells.forEach(cell => {
      const div = document.createElement('div');
      div.className = 'cell' + (cell.isBlank ? ' empty' : ' known');
      div.dataset.index = cell.index;

      if (!cell.isBlank) {
        div.textContent = cell.value;
      } else if (cell.userValue !== null) {
        div.textContent = cell.userValue;
        div.classList.add(cell.userValue === cell.value ? 'correct' : 'wrong');
      } else {
        div.textContent = '?';
      }

      if (cell.isBlank && cell.index === selectedIndex) {
        div.classList.add('selected');
      }

      if (cell.isBlank) {
        div.addEventListener('click', () => {
          Sounds.click();
          onCellClick(cell.index);
        });
      }

      board.appendChild(div);
    });
  };

  // Update a single cell without full re-render
  const updateCell = (index, value, state) => {
    const cell = document.querySelector(`.cell[data-index="${index}"]`);
    if (!cell) return;
    cell.textContent = value ?? '?';
    cell.classList.remove('correct', 'wrong', 'hint-reveal', 'selected');
    if (state) cell.classList.add(state);
  };

  // ════════════════════════════════════════════════
  //  NUMPAD
  // ════════════════════════════════════════════════
  const renderNumpad = (maxNum, onInput) => {
    const numpad = document.getElementById('numpad');
    numpad.innerHTML = '';

    // Determine range based on max answer
    const top = Math.min(Math.max(maxNum + 5, 15), 99);
    const nums = [];
    for (let i = 1; i <= 10; i++) nums.push(i);
    // Add larger numbers based on puzzle difficulty
    if (top > 15) {
      const step = Math.floor(top / 5);
      for (let i = 10 + step; i <= top; i += step) {
        if (nums.length < 15 && !nums.includes(i)) nums.push(i);
      }
    }
    nums.push(0);

    nums.slice(0, 10).forEach(n => {
      const btn = document.createElement('button');
      btn.className = 'num-btn';
      btn.textContent = n;
      btn.addEventListener('click', () => {
        Sounds.click();
        onInput(n);
      });
      numpad.appendChild(btn);
    });
  };

  // Build numpad with the right range of numbers
  const buildSmartNumpad = (puzzle, onInput) => {
    const blanks = puzzle.cells.filter(c => c.isBlank);
    const answers = blanks.map(c => c.value);
    const maxAns  = Math.max(...answers);

    // Show relevant numbers as buttons
    const numpad  = document.getElementById('numpad');
    numpad.innerHTML = '';

    // Always show 1-9, plus puzzle-specific key numbers
    const baseNums   = [1,2,3,4,5,6,7,8,9,0];
    const extraNums  = [...new Set(answers)].filter(n => n > 9 && n <= 999);

    const allNums = [...new Set([...baseNums, ...extraNums.slice(0, 5)])].sort((a,b)=>a-b);

    // Split into two rows of ~5
    const cols = Math.min(allNums.length, 10);
    numpad.style.gridTemplateColumns = `repeat(${Math.min(cols, 5)}, 1fr)`;

    allNums.slice(0, 10).forEach(n => {
      const btn = document.createElement('button');
      btn.className   = 'num-btn';
      btn.textContent = n;
      btn.addEventListener('click', () => {
        Sounds.click();
        onInput(String(n));
      });
      numpad.appendChild(btn);
    });
  };

  // ════════════════════════════════════════════════
  //  HUD UPDATES
  // ════════════════════════════════════════════════
  const updateHUD = ({ score, timer, level, hints, maxTimer }) => {
    const scoreEl = document.getElementById('hud-score');
    const timerEl = document.getElementById('hud-timer');
    const levelEl = document.getElementById('hud-level');
    const hintEl  = document.getElementById('hint-count');
    const ring    = document.getElementById('timer-ring');

    if (scoreEl) scoreEl.textContent = score;
    if (timerEl) timerEl.textContent = timer;
    if (levelEl) levelEl.textContent = level;
    if (hintEl)  hintEl.textContent  = hints;

    // Timer ring animation
    if (ring && maxTimer) {
      const pct      = timer / maxTimer;
      const circum   = 163.36;
      const dashOff  = circum * (1 - pct);
      ring.style.strokeDashoffset = dashOff;
      // Color shifts: cyan → orange → red
      if (pct > 0.5) {
        ring.style.stroke = 'url(#ringGrad)';
      } else if (pct > 0.25) {
        ring.style.stroke = '#f97316';
        timerEl && (timerEl.style.color = '#f97316');
      } else {
        ring.style.stroke = '#ef4444';
        timerEl && (timerEl.style.color = '#ef4444');
        // Urgency pulse
        if (timer <= 10 && timer % 2 === 0) Sounds.urgency();
      }
    }

    if (timer <= 0 && timerEl) {
      timerEl.style.color = '#ef4444';
    }
  };

  const resetTimerColor = () => {
    const timerEl = document.getElementById('hud-timer');
    const ring    = document.getElementById('timer-ring');
    if (timerEl) timerEl.style.color = 'var(--cyan)';
    if (ring)    ring.style.stroke   = 'url(#ringGrad)';
  };

  const updatePatternInfo = (icon, name) => {
    const iconEl = document.getElementById('pattern-icon');
    const nameEl = document.getElementById('pattern-name');
    if (iconEl) iconEl.textContent = icon;
    if (nameEl) nameEl.textContent = name;
  };

  const updateProgress = (done, total) => {
    const bar   = document.getElementById('progress-bar');
    const label = document.getElementById('progress-label');
    const pct   = total > 0 ? (done / total) * 100 : 0;
    if (bar)   bar.style.width = pct + '%';
    if (label) label.textContent = `${done} / ${total}`;
  };

  const updateSelectedDisplay = (index, row, col) => {
    const el = document.getElementById('sel-pos');
    if (el) el.textContent = index !== null ? `R${row + 1} C${col + 1}` : '—';
  };

  const showCombo = (count) => {
    const el = document.getElementById('combo-display');
    const cnt = document.getElementById('combo-count');
    if (!el) return;
    if (count >= 2) {
      el.style.display = 'block';
      if (cnt) cnt.textContent = count;
      el.style.animation = 'none';
      requestAnimationFrame(() => { el.style.animation = 'comboAnim 0.5s var(--transition-spring)'; });
    } else {
      el.style.display = 'none';
    }
  };

  // ════════════════════════════════════════════════
  //  SCORE POP ANIMATION
  // ════════════════════════════════════════════════
  const showScorePop = (points, x, y) => {
    const el = document.createElement('div');
    el.className = 'score-pop';
    el.textContent = points > 0 ? `+${points}` : points;
    el.style.left = x + 'px';
    el.style.top  = y + 'px';
    if (points < 0) el.style.color = 'var(--red)';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  };

  // ════════════════════════════════════════════════
  //  LEVEL COMPLETE SCREEN
  // ════════════════════════════════════════════════
  const showLevelComplete = (data) => {
    Sounds.levelComplete();
    showScreen('screen-levelcomplete');

    // Medal
    const medals = { 3: '🥇', 2: '🥈', 1: '🥉' };
    document.getElementById('medal-display').textContent = medals[data.stars] || '🥉';

    // Stats
    document.getElementById('lc-score').textContent    = `+${data.score}`;
    document.getElementById('lc-time').textContent     = `${data.timeTaken}s`;
    document.getElementById('lc-accuracy').textContent = `${data.accuracy}%`;

    // Message
    const msgs = [
      'Outstanding neural performance!',
      'Pattern mastery detected!',
      'Synaptic surge unlocked!',
      'Matrix decoded perfectly!',
      'AI-level cognition achieved!',
    ];
    document.getElementById('lc-message').textContent = msgs[Math.floor(Math.random() * msgs.length)];

    // Stars (with staggered animation)
    [1, 2, 3].forEach(i => {
      const star = document.getElementById(`star${i}`);
      if (star) {
        star.classList.remove('earned');
        if (i <= data.stars) {
          setTimeout(() => star.classList.add('earned'), i * 250 + 300);
        }
      }
    });

    // Confetti
    spawnConfetti();

    // Show interstitial ad hook
    setTimeout(() => showInterstitialAd(), 2000);
  };

  // ════════════════════════════════════════════════
  //  GAME OVER SCREEN
  // ════════════════════════════════════════════════
  const showGameOver = (score, best) => {
    Sounds.gameOver();
    showScreen('screen-gameover');
    document.getElementById('go-score').textContent = score;
    document.getElementById('go-best').textContent  = best;

    const msgs = [
      'Neural circuit overloaded…',
      'Time synapse collapsed!',
      'Matrix sequence broken!',
      'Pattern recognition failed!',
    ];
    document.getElementById('go-message').textContent = msgs[Math.floor(Math.random() * msgs.length)];

    showInterstitialAd();
  };

  // ════════════════════════════════════════════════
  //  CONFETTI
  // ════════════════════════════════════════════════
  const spawnConfetti = () => {
    const colors = ['#00f5ff', '#7c3aed', '#ec4899', '#fbbf24', '#10b981'];
    for (let i = 0; i < 60; i++) {
      setTimeout(() => {
        const el     = document.createElement('div');
        el.className = 'confetti-piece';
        el.style.left     = Math.random() * 100 + 'vw';
        el.style.top      = '-20px';
        el.style.background = colors[Math.floor(Math.random() * colors.length)];
        el.style.animationDuration = (Math.random() * 2 + 1.5) + 's';
        el.style.animationDelay   = '0s';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 3500);
      }, i * 30);
    }
  };

  // ════════════════════════════════════════════════
  //  TOAST NOTIFICATIONS
  // ════════════════════════════════════════════════
  const showToast = (msg, type = 'info', duration = 2000) => {
    const container = document.getElementById('toast-container');
    const toast     = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 350);
    }, duration);
  };

  // ════════════════════════════════════════════════
  //  MODALS
  // ════════════════════════════════════════════════
  const showHowToPlay = () => {
    Sounds.click();
    document.getElementById('modal-howtoplay').classList.add('open');
  };

  const showLeaderboard = () => {
    Sounds.click();
    const scores = getLeaderboard();
    const list   = document.getElementById('leaderboard-list');
    list.innerHTML = '';

    if (!scores.length) {
      list.innerHTML = '<p style="color:var(--text-dim);text-align:center;padding:20px;font-family:var(--font-mono);font-size:12px;">No scores yet. Play your first game!</p>';
    } else {
      const rankClasses = ['gold', 'silver', 'bronze'];
      scores.forEach((entry, i) => {
        const row       = document.createElement('div');
        row.className   = 'lb-row';
        const rankClass = rankClasses[i] || '';
        row.innerHTML = `
          <span class="lb-rank ${rankClass}">${i < 3 ? ['🥇','🥈','🥉'][i] : '#' + (i+1)}</span>
          <span class="lb-name">${entry.name || 'Player'}</span>
          <span class="lb-score">${entry.score.toLocaleString()}</span>
        `;
        list.appendChild(row);
      });
    }

    document.getElementById('modal-leaderboard').classList.add('open');
  };

  const closeModal = (id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  };

  // ════════════════════════════════════════════════
  //  PAUSE SCREEN
  // ════════════════════════════════════════════════
  const showPause = (score, level) => {
    document.getElementById('pause-score').textContent = score;
    document.getElementById('pause-level').textContent = level;
    showScreen('screen-pause');
  };

  // ════════════════════════════════════════════════
  //  HINT HANDLER
  // ════════════════════════════════════════════════
  const useHint = () => {
    Sounds.click();
    if (typeof Game !== 'undefined') Game.hint();
  };

  // ════════════════════════════════════════════════
  //  MODE SELECTION
  // ════════════════════════════════════════════════
  const selectMode = (mode) => {
    Sounds.click();
    currentMode = mode;
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  };

  const getMode = () => currentMode;

  // ════════════════════════════════════════════════
  //  THEME TOGGLE
  // ════════════════════════════════════════════════
  const toggleTheme = () => {
    Sounds.click();
    isLight = !isLight;
    document.body.classList.toggle('light-theme', isLight);
    localStorage.setItem('brainmatrix_theme', isLight ? 'light' : 'dark');
    showToast(isLight ? '☀️ Light Mode' : '🌙 Dark Mode', 'info', 1200);
  };

  // ════════════════════════════════════════════════
  //  SOUND TOGGLE
  // ════════════════════════════════════════════════
  const toggleSound = () => {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('sound-toggle');
    if (btn) btn.textContent = soundEnabled ? '🔊' : '🔇';
    localStorage.setItem('brainmatrix_sound', soundEnabled ? '1' : '0');
    if (soundEnabled) Sounds.click();
    showToast(soundEnabled ? '🔊 Sound On' : '🔇 Sound Off', 'info', 1200);
  };

  // ════════════════════════════════════════════════
  //  SPLASH STATS
  // ════════════════════════════════════════════════
  const updateSplashStats = () => {
    const best    = parseInt(localStorage.getItem('brainmatrix_best') || '0', 10);
    const level   = parseInt(localStorage.getItem('brainmatrix_level') || '1', 10);
    const streak  = parseInt(localStorage.getItem('brainmatrix_streak') || '0', 10);
    const elBest   = document.getElementById('splash-highscore');
    const elLevel  = document.getElementById('splash-level');
    const elStreak = document.getElementById('splash-streak');
    if (elBest)   elBest.textContent   = best.toLocaleString();
    if (elLevel)  elLevel.textContent  = level;
    if (elStreak) elStreak.textContent = streak;
  };

  // ════════════════════════════════════════════════
  //  LEADERBOARD (LocalStorage)
  // ════════════════════════════════════════════════
  const saveScore = (score, level) => {
    const scores = getLeaderboard();
    scores.push({ name: 'Player', score, level, date: Date.now() });
    scores.sort((a, b) => b.score - a.score);
    localStorage.setItem('brainmatrix_leaderboard', JSON.stringify(scores.slice(0, 10)));
  };

  const getLeaderboard = () => {
    try {
      return JSON.parse(localStorage.getItem('brainmatrix_leaderboard') || '[]');
    } catch { return []; }
  };

  // ════════════════════════════════════════════════
  //  MONETIZATION HOOKS
  // ════════════════════════════════════════════════
  const showBannerAd = () => {
    // Placeholder — integrate AdMob / Google Ads here
    // console.log('[AD] Banner ad displayed');
  };

  const showInterstitialAd = () => {
    // Placeholder — fire interstitial between levels
    // console.log('[AD] Interstitial ad triggered');
  };

  // ════════════════════════════════════════════════
  //  KEYBOARD INPUT
  // ════════════════════════════════════════════════
  const initKeyboard = (onInput, onSubmit, onClear) => {
    document.addEventListener('keydown', (e) => {
      if (e.key >= '0' && e.key <= '9') {
        onInput(e.key);
      } else if (e.key === 'Enter') {
        onSubmit();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        onClear();
      }
    });
  };

  // ════════════════════════════════════════════════
  //  INIT
  // ════════════════════════════════════════════════
  const init = () => {
    // Load saved preferences
    const savedTheme = localStorage.getItem('brainmatrix_theme');
    const savedSound = localStorage.getItem('brainmatrix_sound');

    if (savedTheme === 'light') { isLight = true; document.body.classList.add('light-theme'); }
    if (savedSound === '0') {
      soundEnabled = false;
      const btn = document.getElementById('sound-toggle');
      if (btn) btn.textContent = '🔇';
    }

    initParticles();
    updateSplashStats();
    showScreen('screen-splash');

    // Expose ad hooks globally for monetization integration
    window.showBannerAd      = showBannerAd;
    window.showInterstitialAd = showInterstitialAd;
  };

  return {
    init,
    showScreen,
    goHome,
    renderBoard,
    updateCell,
    buildSmartNumpad,
    updateHUD,
    resetTimerColor,
    updatePatternInfo,
    updateProgress,
    updateSelectedDisplay,
    showCombo,
    showScorePop,
    showLevelComplete,
    showGameOver,
    showPause,
    showToast,
    showHowToPlay,
    showLeaderboard,
    closeModal,
    useHint,
    selectMode,
    getMode,
    toggleTheme,
    toggleSound,
    updateSplashStats,
    saveScore,
    spawnConfetti,
    Sounds,
    initKeyboard,
    showBannerAd,
    showInterstitialAd,
  };

})();

// Initialize UI on DOM ready
document.addEventListener('DOMContentLoaded', UI.init);
