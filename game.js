/**
 * ════════════════════════════════════════════════════
 *  BRAIN MATRIX — game.js
 *  Core game loop, state machine, score, timer
 * ════════════════════════════════════════════════════
 */

const Game = (() => {

  // ── Game State ────────────────────────────────────
  const STATE = { IDLE: 'idle', PLAYING: 'playing', PAUSED: 'paused', COMPLETE: 'complete', GAMEOVER: 'gameover' };

  let state         = STATE.IDLE;
  let puzzle        = null;
  let selectedIndex = null;
  let score         = 0;
  let level         = 1;
  let hints         = 3;
  let combo         = 0;
  let errors        = 0;
  let timerVal      = 60;
  let maxTimer      = 60;
  let timerInterval = null;
  let mode          = 'classic';  // classic | blitz | zen
  let inputBuffer   = '';         // multi-digit input accumulation
  let completedBlanks = 0;

  // ── Persistence ───────────────────────────────────
  const saveProgress = () => {
    localStorage.setItem('brainmatrix_level',  level);
    localStorage.setItem('brainmatrix_score',  score);
    localStorage.setItem('brainmatrix_streak', combo);
    const best = parseInt(localStorage.getItem('brainmatrix_best') || '0', 10);
    if (score > best) localStorage.setItem('brainmatrix_best', score);
  };

  const loadProgress = () => {
    level = parseInt(localStorage.getItem('brainmatrix_level') || '1', 10);
    score = 0; // score resets each session
  };

  // ── Timer Config by Mode ──────────────────────────
  const getTimerConfig = (lvl, gameMode) => {
    if (gameMode === 'zen')   return { max: Infinity, start: Infinity };
    if (gameMode === 'blitz') return { max: 30, start: 30 };
    // Classic: decreasing timer with level
    const t = Math.max(20, 90 - (lvl - 1) * 5);
    return { max: t, start: t };
  };

  // ══════════════════════════════════════════════════
  //  START / RESTART
  // ══════════════════════════════════════════════════
  const start = () => {
    UI.Sounds.click();
    loadProgress();
    mode  = UI.getMode();
    score = 0;
    combo = 0;
    errors = 0;

    UI.showScreen('screen-game');
    setTimeout(() => _loadLevel(), 100);
  };

  const restart = () => {
    UI.Sounds.click();
    stopTimer();
    level  = 1;
    score  = 0;
    combo  = 0;
    errors = 0;
    localStorage.removeItem('brainmatrix_level');
    _loadLevel();
    UI.showScreen('screen-game');
  };

  const nextLevel = () => {
    UI.Sounds.click();
    level++;
    combo = Math.floor(combo * 0.5); // carry partial combo
    errors = 0;
    saveProgress();
    UI.showScreen('screen-game');
    setTimeout(() => _loadLevel(), 150);
  };

  // ══════════════════════════════════════════════════
  //  LOAD LEVEL
  // ══════════════════════════════════════════════════
  const _loadLevel = () => {
    stopTimer();
    state         = STATE.PLAYING;
    selectedIndex = null;
    hints         = 3;
    inputBuffer   = '';
    completedBlanks = 0;

    // Generate puzzle
    puzzle = PuzzleGenerator.generatePuzzle(level);

    // Build board
    UI.renderBoard(puzzle, selectedIndex, _onCellClick);

    // Build smart numpad
    UI.buildSmartNumpad(puzzle, _onNumInput);

    // Update pattern info
    UI.updatePatternInfo(puzzle.patternIcon, puzzle.patternName);

    // Update HUD
    const timerCfg = getTimerConfig(level, mode);
    maxTimer       = timerCfg.max;
    timerVal       = timerCfg.start;
    _updateHUD();

    // Progress
    UI.updateProgress(0, puzzle.totalBlanks);
    UI.updateSelectedDisplay(null, 0, 0);
    UI.resetTimerColor();
    UI.showCombo(combo);

    // Show pattern toast
    UI.showToast(`${puzzle.patternIcon} ${puzzle.patternName}`, 'info', 1800);

    // Start timer
    if (mode !== 'zen') startTimer();

    // Keyboard support
    UI.initKeyboard(_onNumInput, submitAnswer, clearCell);
  };

  // ══════════════════════════════════════════════════
  //  TIMER
  // ══════════════════════════════════════════════════
  const startTimer = () => {
    stopTimer();
    timerInterval = setInterval(() => {
      if (state !== STATE.PLAYING) return;
      timerVal--;
      _updateHUD();

      if (timerVal <= 0) {
        stopTimer();
        _triggerGameOver();
      }
    }, 1000);
  };

  const stopTimer = () => {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  };

  // ══════════════════════════════════════════════════
  //  PAUSE / RESUME
  // ══════════════════════════════════════════════════
  const pause = () => {
    if (state !== STATE.PLAYING) return;
    UI.Sounds.click();
    state = STATE.PAUSED;
    stopTimer();
    UI.showPause(score, level);
  };

  const resume = () => {
    UI.Sounds.click();
    state = STATE.PLAYING;
    UI.showScreen('screen-game');
    if (mode !== 'zen') startTimer();
  };

  // ══════════════════════════════════════════════════
  //  CELL SELECTION
  // ══════════════════════════════════════════════════
  const _onCellClick = (index) => {
    if (state !== STATE.PLAYING) return;
    selectedIndex = index;
    inputBuffer   = '';

    // Re-render to update selection highlight
    UI.renderBoard(puzzle, selectedIndex, _onCellClick);

    const cell = puzzle.cells[index];
    UI.updateSelectedDisplay(index, cell.row, cell.col);
  };

  // ══════════════════════════════════════════════════
  //  NUM INPUT
  // ══════════════════════════════════════════════════
  const _onNumInput = (digit) => {
    if (state !== STATE.PLAYING || selectedIndex === null) return;

    inputBuffer += String(digit);

    // Show partial input in cell
    const cell = puzzle.cells[selectedIndex];
    const el   = document.querySelector(`.cell[data-index="${selectedIndex}"]`);
    if (el) {
      el.textContent = inputBuffer;
      el.classList.remove('correct', 'wrong');
    }

    // Auto-submit if the buffer matches or exceeds expected length
    const expected = String(cell.value);
    if (inputBuffer.length >= expected.length) {
      setTimeout(() => submitAnswer(), 150);
    }
  };

  // ══════════════════════════════════════════════════
  //  SUBMIT ANSWER
  // ══════════════════════════════════════════════════
  const submitAnswer = () => {
    if (state !== STATE.PLAYING || selectedIndex === null || !inputBuffer) return;

    const userVal = parseInt(inputBuffer, 10);
    const isRight = PuzzleGenerator.validateAnswer(puzzle, selectedIndex, userVal);
    const cell    = puzzle.cells[selectedIndex];

    // Get cell DOM position for score pop
    const cellEl = document.querySelector(`.cell[data-index="${selectedIndex}"]`);
    const rect   = cellEl ? cellEl.getBoundingClientRect() : { left: 200, top: 300 };

    if (isRight) {
      // Correct!
      UI.Sounds.correct();
      combo++;
      cell.userValue = userVal;

      UI.updateCell(selectedIndex, userVal, 'correct');
      UI.showCombo(combo);

      const points = PuzzleGenerator.calculateScore(level, timerVal, maxTimer, true, combo);
      score       += points;
      completedBlanks++;

      UI.showScorePop(points, rect.left + rect.width / 2, rect.top);
      UI.updateProgress(completedBlanks, puzzle.totalBlanks);

      // Check completion
      if (PuzzleGenerator.isComplete(puzzle)) {
        setTimeout(() => _triggerLevelComplete(), 400);
        return;
      }

      // Auto-advance to next blank
      setTimeout(() => _selectNextBlank(), 300);

    } else {
      // Wrong!
      UI.Sounds.wrong();
      combo  = 0;
      errors++;
      cell.userValue = userVal;

      UI.updateCell(selectedIndex, userVal, 'wrong');
      UI.showCombo(0);

      const penalty = PuzzleGenerator.calculateScore(level, timerVal, maxTimer, false, 1);
      score  = Math.max(0, score + penalty);

      UI.showScorePop(penalty, rect.left + rect.width / 2, rect.top);

      // Clear wrong after delay
      setTimeout(() => {
        cell.userValue = null;
        UI.updateCell(selectedIndex, null, 'empty');
        if (selectedIndex !== null) {
          const el = document.querySelector(`.cell[data-index="${selectedIndex}"]`);
          if (el) el.classList.add('selected');
        }
      }, 800);
    }

    inputBuffer = '';
    _updateHUD();
  };

  // ── Select next unfilled blank ────────────────────
  const _selectNextBlank = () => {
    const blanks  = puzzle.cells.filter(c => c.isBlank && c.userValue !== c.value);
    if (!blanks.length) return;
    const next  = blanks[0];
    selectedIndex = next.index;
    inputBuffer   = '';
    UI.renderBoard(puzzle, selectedIndex, _onCellClick);
    UI.updateSelectedDisplay(selectedIndex, next.row, next.col);
  };

  // ══════════════════════════════════════════════════
  //  CLEAR CELL
  // ══════════════════════════════════════════════════
  const clearCell = () => {
    if (state !== STATE.PLAYING || selectedIndex === null) return;
    UI.Sounds.click();
    inputBuffer = '';
    const cell  = puzzle.cells[selectedIndex];
    cell.userValue = null;
    UI.updateCell(selectedIndex, null, 'empty');
    const el = document.querySelector(`.cell[data-index="${selectedIndex}"]`);
    if (el) { el.textContent = '?'; el.classList.add('selected'); }
  };

  // ══════════════════════════════════════════════════
  //  HINT
  // ══════════════════════════════════════════════════
  const hint = () => {
    if (state !== STATE.PLAYING || hints <= 0) {
      UI.showToast('No hints left!', 'warning');
      return;
    }

    const hintIndex = PuzzleGenerator.getHint(puzzle);
    if (hintIndex === null) {
      UI.showToast('No blanks to reveal!', 'info');
      return;
    }

    UI.Sounds.hint();
    hints--;

    const cell    = puzzle.cells[hintIndex];
    cell.userValue = cell.value;
    cell.revealed  = true;

    UI.updateCell(hintIndex, cell.value, 'hint-reveal');
    completedBlanks++;

    UI.updateProgress(completedBlanks, puzzle.totalBlanks);
    _updateHUD();

    // Deselect and move on
    selectedIndex = null;
    UI.updateSelectedDisplay(null, 0, 0);

    // Hint costs points
    score = Math.max(0, score - 25 * level);
    UI.showToast(`💡 Hint used! (-${25 * level} pts)`, 'warning');

    if (PuzzleGenerator.isComplete(puzzle)) {
      setTimeout(() => _triggerLevelComplete(), 400);
    }
  };

  // ══════════════════════════════════════════════════
  //  LEVEL COMPLETE
  // ══════════════════════════════════════════════════
  const _triggerLevelComplete = () => {
    state = STATE.COMPLETE;
    stopTimer();
    saveProgress();

    const { accuracy, timeTaken, stars } = PuzzleGenerator.getCompletionData(
      puzzle, timerVal, maxTimer, errors
    );

    // Bonus for speed
    const speedBonus = mode === 'blitz' ? Math.floor(timerVal * 15) : Math.floor(timerVal * 5);
    score += speedBonus;

    UI.saveScore(score, level);

    UI.showLevelComplete({ score, timeTaken, accuracy, stars });
  };

  // ══════════════════════════════════════════════════
  //  GAME OVER
  // ══════════════════════════════════════════════════
  const _triggerGameOver = () => {
    state = STATE.GAMEOVER;
    stopTimer();
    saveProgress();

    const best = parseInt(localStorage.getItem('brainmatrix_best') || '0', 10);
    UI.saveScore(score, level);
    UI.showGameOver(score, Math.max(best, score));
  };

  // ── HUD helper ────────────────────────────────────
  const _updateHUD = () => {
    UI.updateHUD({
      score,
      timer:    mode === 'zen' ? '∞' : timerVal,
      level,
      hints,
      maxTimer: mode === 'zen' ? null : maxTimer,
    });
  };

  // ══════════════════════════════════════════════════
  //  PUBLIC API
  // ══════════════════════════════════════════════════
  return {
    start,
    restart,
    nextLevel,
    pause,
    resume,
    hint,
    submitAnswer,
    clearCell,
    getState: () => state,
    getScore: () => score,
    getLevel: () => level,
  };

})();
