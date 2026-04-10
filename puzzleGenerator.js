/**
 * ════════════════════════════════════════════════════
 *  BRAIN MATRIX — puzzleGenerator.js
 *  AI-driven dynamic puzzle generation engine
 *  Supports: Arithmetic, Geometric, Fibonacci, Multiplication,
 *            Magic Square, Mixed AI, Hidden Sequences
 * ════════════════════════════════════════════════════
 */

const PuzzleGenerator = (() => {

  // ── Pattern type definitions ──────────────────────
  const PATTERNS = {
    arithmetic:  { icon: '⚡', name: 'Arithmetic',    minLevel: 1  },
    geometric:   { icon: '🔷', name: 'Geometric',     minLevel: 2  },
    fibonacci:   { icon: '🌀', name: 'Fibonacci',     minLevel: 3  },
    multiply:    { icon: '✖️',  name: 'Multiply Grid', minLevel: 2  },
    magicSquare: { icon: '🧩', name: 'Magic Square',  minLevel: 4  },
    mixedAI:     { icon: '🎲', name: 'AI Mixed',      minLevel: 5  },
    prime:       { icon: '♾️',  name: 'Prime Seq',    minLevel: 6  },
    squared:     { icon: '⬜', name: 'Squares',       minLevel: 3  },
  };

  // ── Utility ───────────────────────────────────────
  const rand  = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const randF = (min, max, dp = 1) => parseFloat((Math.random() * (max - min) + min).toFixed(dp));
  const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Primes generator
  const getPrimes = (count) => {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];
    return primes.slice(0, count);
  };

  // ── Grid size by level ────────────────────────────
  const getGridSize = (level) => {
    if (level <= 3)  return 3;
    if (level <= 8)  return 4;
    return 4; // max 4x4 for playability
  };

  // ── Choose pattern type by level ─────────────────
  const choosePattern = (level) => {
    const available = Object.entries(PATTERNS)
      .filter(([, cfg]) => cfg.minLevel <= level)
      .map(([key]) => key);

    // Weight toward harder patterns at higher levels
    if (level >= 5 && Math.random() < 0.4) {
      const hard = available.filter(k => PATTERNS[k].minLevel >= 4);
      if (hard.length) return hard[rand(0, hard.length - 1)];
    }
    return available[rand(0, available.length - 1)];
  };

  // ── How many blanks ───────────────────────────────
  const getBlanks = (level, gridSize) => {
    const total = gridSize * gridSize;
    const minRatio = 0.25;
    const maxRatio = clamp(0.25 + level * 0.04, 0.25, 0.55);
    const ratio    = minRatio + (maxRatio - minRatio) * Math.random();
    return clamp(Math.round(total * ratio), 2, total - 3);
  };

  // ════════════════════════════════════════════════
  //  PATTERN GENERATORS
  //  Each returns { values: [], description: '', rule: '' }
  //  values = flat array of numbers for the grid
  // ════════════════════════════════════════════════

  // ── Arithmetic Row Progression ────────────────────
  const genArithmetic = (size, level) => {
    const values = [];
    for (let r = 0; r < size; r++) {
      const start = rand(1, 5 + level * 2);
      const step  = rand(1, 2 + Math.floor(level / 2));
      for (let c = 0; c < size; c++) {
        values.push(start + step * c);
      }
    }
    return { values, description: 'Each row follows an arithmetic sequence.', rule: 'Add the step value' };
  };

  // ── Geometric Sequence ────────────────────────────
  const genGeometric = (size, level) => {
    const values = [];
    for (let r = 0; r < size; r++) {
      const start  = rand(1, 4);
      const ratio  = rand(2, 2 + Math.floor(level / 3));
      for (let c = 0; c < size; c++) {
        values.push(start * Math.pow(ratio, c));
      }
    }
    return { values, description: 'Each row is a geometric progression.', rule: 'Multiply by ratio' };
  };

  // ── Fibonacci-like ────────────────────────────────
  const genFibonacci = (size, level) => {
    const values = [];
    const fib = (a, b, n) => {
      const seq = [a, b];
      while (seq.length < n) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
      return seq;
    };
    for (let r = 0; r < size; r++) {
      const a = rand(1, 1 + Math.floor(level / 2));
      const b = rand(1, 1 + Math.floor(level / 2));
      fib(a, b, size).forEach(v => values.push(v));
    }
    return { values, description: 'Each row follows a Fibonacci-like rule.', rule: 'Sum last two numbers' };
  };

  // ── Multiplication Grid ───────────────────────────
  const genMultiply = (size, level) => {
    const rowFactors = Array.from({ length: size }, () => rand(1, 2 + Math.floor(level / 2)));
    const colFactors = Array.from({ length: size }, () => rand(1, 2 + Math.floor(level / 2)));
    const values = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        values.push(rowFactors[r] * colFactors[c]);
      }
    }
    return { values, description: 'Cell = row factor × column factor.', rule: 'Multiply row × col' };
  };

  // ── Magic Square (3x3) ────────────────────────────
  const genMagicSquare = (size) => {
    // Classic 3×3 magic square, optionally shifted
    const base = [2,7,6, 9,5,1, 4,3,8];
    const offset = rand(0, 5) * rand(1, 3);
    const values = base.map(v => v + offset);
    // For 4x4, use doubled version
    if (size === 4) {
      const b4 = [16,3,2,13, 5,10,11,8, 9,6,7,12, 4,15,14,1];
      const off4 = rand(0, 3);
      return { values: b4.map(v => v + off4), description: 'All rows, columns and diagonals sum equally.', rule: 'Magic sum rule' };
    }
    return { values, description: 'All rows, columns and diagonals sum equally.', rule: 'Magic sum' };
  };

  // ── Prime Sequence ────────────────────────────────
  const genPrime = (size, level) => {
    const primes = getPrimes(size * size + rand(0, 4));
    const start  = rand(0, Math.min(4, level));
    const values = primes.slice(start, start + size * size);
    return { values, description: 'Numbers follow the prime number sequence.', rule: 'Prime numbers only' };
  };

  // ── Perfect Squares ───────────────────────────────
  const genSquared = (size, level) => {
    const values = [];
    for (let r = 0; r < size; r++) {
      const offset = rand(0, 2 + level);
      for (let c = 0; c < size; c++) {
        const n = c + 1 + offset + r * size;
        values.push(n * n);
      }
    }
    return { values, description: 'Each value is a perfect square.', rule: 'n²' };
  };

  // ── Mixed AI (blend of patterns per row) ─────────
  const genMixedAI = (size, level) => {
    const types = shuffle(['arithmetic', 'geometric', 'fibonacci', 'squared']);
    const values = [];
    for (let r = 0; r < size; r++) {
      const type = types[r % types.length];
      let row = [];
      if (type === 'arithmetic') {
        const start = rand(1, 8 + level); const step = rand(1, 3);
        for (let c = 0; c < size; c++) row.push(start + step * c);
      } else if (type === 'geometric') {
        const start = rand(1, 3); const ratio = rand(2, 3);
        for (let c = 0; c < size; c++) row.push(start * Math.pow(ratio, c));
      } else if (type === 'fibonacci') {
        let a = rand(1, 3), b = rand(1, 3);
        for (let c = 0; c < size; c++) { row.push(a); [a, b] = [b, a + b]; }
      } else {
        const n0 = rand(1, 4 + level);
        for (let c = 0; c < size; c++) row.push((n0 + c) * (n0 + c));
      }
      values.push(...row);
    }
    return { values, description: 'AI-mixed — each row has its own pattern!', rule: 'Detect each row\'s rule' };
  };

  // ════════════════════════════════════════════════
  //  MAIN: generatePuzzle
  // ════════════════════════════════════════════════
  const generatePuzzle = (level) => {
    const size        = getGridSize(level);
    const patternKey  = choosePattern(level);
    const patternCfg  = PATTERNS[patternKey];

    // Generate the solution values
    let result;
    switch (patternKey) {
      case 'arithmetic':  result = genArithmetic(size, level); break;
      case 'geometric':   result = genGeometric(size, level); break;
      case 'fibonacci':   result = genFibonacci(size, level); break;
      case 'multiply':    result = genMultiply(size, level); break;
      case 'magicSquare': result = genMagicSquare(size); break;
      case 'prime':       result = genPrime(size, level); break;
      case 'squared':     result = genSquared(size, level); break;
      case 'mixedAI':     result = genMixedAI(size, level); break;
      default:            result = genArithmetic(size, level);
    }

    const { values, description, rule } = result;
    const numBlanks = getBlanks(level, size);

    // Choose which cells to blank out (avoid blanking cell 0)
    const indices = shuffle([...Array(size * size).keys()].filter(i => i !== 0));
    const blankSet = new Set(indices.slice(0, numBlanks));

    // Build cell list
    const cells = values.map((val, i) => ({
      index:    i,
      row:      Math.floor(i / size),
      col:      i % size,
      value:    val,
      isBlank:  blankSet.has(i),
      userValue: null,
      revealed: false,
    }));

    return {
      gridSize: size,
      cells,
      patternKey,
      patternIcon:   patternCfg.icon,
      patternName:   patternCfg.name,
      description,
      rule,
      totalBlanks:   numBlanks,
      level,
    };
  };

  // ── Hint: reveal one random unfilled blank ────────
  const getHint = (puzzle) => {
    const blanks = puzzle.cells.filter(c => c.isBlank && !c.revealed && c.userValue !== c.value);
    if (!blanks.length) return null;
    const cell = blanks[rand(0, blanks.length - 1)];
    return cell.index;
  };

  // ── Validate a user's answer for a specific cell ──
  const validateAnswer = (puzzle, cellIndex, userValue) => {
    const cell = puzzle.cells[cellIndex];
    return cell && parseInt(userValue, 10) === cell.value;
  };

  // ── Calculate score for an answer ─────────────────
  const calculateScore = (level, timeLeft, maxTime, isCorrect, combo) => {
    if (!isCorrect) return -10;
    const baseScore    = 100 * level;
    const timeBonus    = Math.floor((timeLeft / maxTime) * 50 * level);
    const comboBonus   = Math.floor(baseScore * (combo - 1) * 0.25);
    return baseScore + timeBonus + comboBonus;
  };

  // ── Check puzzle completion ────────────────────────
  const isComplete = (puzzle) => {
    return puzzle.cells
      .filter(c => c.isBlank)
      .every(c => c.userValue === c.value);
  };

  // ── Completion stats ──────────────────────────────
  const getCompletionData = (puzzle, timeLeft, maxTime, errors) => {
    const blanks    = puzzle.cells.filter(c => c.isBlank).length;
    const accuracy  = Math.round(((blanks - errors) / blanks) * 100);
    const timeTaken = maxTime - timeLeft;
    const stars     = accuracy >= 100 ? 3 : accuracy >= 75 ? 2 : 1;
    return { accuracy: Math.max(0, accuracy), timeTaken, stars };
  };

  return {
    generatePuzzle,
    getHint,
    validateAnswer,
    calculateScore,
    isComplete,
    getCompletionData,
    PATTERNS,
  };

})();
