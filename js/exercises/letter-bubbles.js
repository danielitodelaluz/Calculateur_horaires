// letter-bubbles.js — Bulles de lettres
// Des lettres apparaissent dans des bulles dispersées ; il faut cliquer dessus
// le plus vite possible dans l'ordre demandé (alphabétique ou inverse).
// Réglages : sens, espacement des lettres (proches = plus difficile),
// nombre de bulles, nombre de rounds.

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Tire `count` lettres distinctes en pilotant les ÉCARTS entre lettres
// consécutives (une fois triées), plutôt que les lettres elles-mêmes.
//  varied : écarts irréguliers — certaines lettres voisines, d'autres très
//           éloignées. Impossible de « suivre l'alphabet », il faut connaître
//           la position de chaque lettre.
//  near   : tous les écarts serrés (mais jamais une suite contiguë A-B-C-D)
//  far    : tous les écarts larges, dans la limite de ce que permet l'alphabet
function pickLetters(count, spacing) {
  const MAX_SPAN = 25;            // de A (0) à Z (25)
  const gaps = count - 1;
  if (gaps <= 0) return [pick(ALPHABET.split(''))];
  const avgMax = MAX_SPAN / gaps; // écart moyen maximal possible

  // Construit un tirage à partir d'une fonction d'écart ; `needContrast`
  // impose que les écarts ne soient pas tous semblables.
  const attempt = (gapFn, needContrast) => {
    for (let t = 0; t < 400; t++) {
      const list = Array.from({ length: gaps }, gapFn);
      const span = list.reduce((a, b) => a + b, 0);
      if (span > MAX_SPAN) continue;
      if (needContrast && gaps >= 2) {
        const mn = Math.min(...list), mx = Math.max(...list);
        // Contraste réel : soit un rapport du simple au double, soit 3 crans d'écart
        if (mx < mn * 2 && mx - mn < 3) continue;
      }
      const start = rand(0, MAX_SPAN - span);
      const out = [ALPHABET[start]];
      let p = start;
      for (const g of list) { p += g; out.push(ALPHABET[p]); }
      return shuffle(out);
    }
    return null;
  };

  let res = null;
  if (spacing === 'near') {
    const hi = Math.max(1, Math.min(3, Math.floor(avgMax)));
    res = attempt(() => rand(1, hi), false);
  } else if (spacing === 'far') {
    const lo = Math.max(2, Math.floor(avgMax * 0.6));
    const hi = Math.max(lo, Math.floor(avgMax));
    res = attempt(() => rand(lo, hi), false);
  } else {
    // Varié : on alterne délibérément petits et grands écarts
    const bigMax = Math.max(3, Math.floor(avgMax * 1.6));
    res = attempt(() => (Math.random() < 0.45 ? rand(1, 2) : rand(3, bigMax)), true);
  }
  if (res) return res;

  // Repli : positions distinctes au hasard
  const pool = ALPHABET.split('');
  const chosen = [];
  for (let i = 0; i < count; i++) {
    chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return chosen;
}

// Place des bulles sans chevauchement dans une zone (w × h).
function layoutPositions(count, areaW, areaH, diameter) {
  const positions = [];
  const minDist = diameter + 10;
  let attempts = 0;
  while (positions.length < count && attempts < 2000) {
    attempts++;
    const x = rand(0, areaW - diameter);
    const y = rand(0, areaH - diameter);
    const cx = x + diameter / 2;
    const cy = y + diameter / 2;
    const ok = positions.every((p) => {
      const dx = (p.x + diameter / 2) - cx;
      const dy = (p.y + diameter / 2) - cy;
      return Math.hypot(dx, dy) >= minDist;
    });
    if (ok) positions.push({ x, y });
  }
  // Repli : si on n'a pas tout placé (zone trop dense), on tolère un peu de chevauchement
  while (positions.length < count) {
    positions.push({ x: rand(0, areaW - diameter), y: rand(0, areaH - diameter) });
  }
  return positions;
}

export default {
  id: 'letter-bubbles',
  name: 'Bulles de lettres',
  category: 'lettres',
  icon: '🫧',
  isSequential: true,
  requiresSpecialInput: false,
  numpadExtras: [],

  configSpec: {
    intro: 'Cliquez les bulles dans l\'ordre demandé, le plus vite possible',
    params: [
      { id: 'direction', label: 'Sens', type: 'chips', def: 'mix',
        options: [{ v: 'asc', l: 'A→Z' }, { v: 'desc', l: 'Z→A' }, { v: 'mix', l: 'Mixte' }] },
      { id: 'spacing', label: 'Espacement', type: 'chips', def: 'varied',
        note: 'Varié = écarts irréguliers : impossible de suivre l\'alphabet de proche en proche',
        options: [{ v: 'varied', l: 'Varié' }, { v: 'near', l: 'Serré' }, { v: 'far', l: 'Large' }] },
      { id: 'strict', label: 'Mode strict', type: 'chips', def: 'off',
        note: 'Une erreur et la série repart depuis le début',
        options: [{ v: 'off', l: 'Désactivé' }, { v: 'on', l: 'Activé' }] },
      { id: 'count', label: 'Bulles', type: 'stepper', min: 4, max: 12, def: 5 },
      { id: 'rounds', label: 'Rounds', type: 'stepper', min: 2, max: 5, def: 3 },
    ],
  },

  _timers: [],
  _keyHandler: null,

  getInputType() { return 'none'; },

  generate() { return { question: 'Bulles de lettres', answer: '' }; },
  validate(u, c) { return { correct: u === c }; },
  renderQuestion() {},

  startSequence(params, onComplete) {
    this._timers = [];
    const count = params.count ?? 5;
    const ROUNDS = params.rounds ?? 3;
    const strict = params.strict === 'on';
    const diameter = count >= 11 ? 42 : count >= 9 ? 46 : count >= 7 ? 52 : count >= 6 ? 56 : 62;
    const items = [];
    let roundNum = 0;

    const questionZone = document.getElementById('exercise-question-zone');
    const specialInput = document.getElementById('exercise-special-input');
    document.getElementById('numpad-area')?.classList.add('hidden');
    if (specialInput) { specialInput.classList.add('hidden'); specialInput.innerHTML = ''; }
    if (!questionZone) return;

    // État du round courant, accessible par le gestionnaire clavier.
    const current = { bubbleByLetter: {}, expected: [], expectedIndex: 0, errors: 0, locked: true, startTime: 0 };

    const handleSelect = (letter) => {
      if (current.locked) return;
      const expectedLetter = current.expected[current.expectedIndex];
      const bubble = current.bubbleByLetter[letter];
      if (!bubble || bubble.dataset.done === '1') return;

      if (letter === expectedLetter) {
        bubble.dataset.done = '1';
        bubble.style.background = '#22c55e';
        bubble.style.borderColor = '#86efac';
        bubble.style.color = '#fff';
        bubble.style.transform = 'scale(0.92)';
        current.expectedIndex++;
        if (current.expectedIndex >= current.expected.length) {
          finishRound();
        }
      } else {
        current.errors++;
        bubble.style.background = '#ef4444';
        bubble.style.borderColor = '#fca5a5';
        const t = setTimeout(() => {
          if (bubble.dataset.done !== '1') {
            bubble.style.background = '#1e293b';
            bubble.style.borderColor = '#475569';
          }
        }, 350);
        this._timers.push(t);

        // Mode strict : la progression est perdue, on repart de la 1re lettre.
        // Le chrono continue de tourner — l'erreur coûte donc du temps.
        if (strict) {
          resetProgress();
          const status = document.getElementById('lb-status');
          if (status) {
            status.textContent = '✗ Raté — on recommence la série !';
            status.style.color = '#ef4444';
            const t2 = setTimeout(() => {
              if (status.textContent.startsWith('✗ Raté')) status.textContent = '';
            }, 900);
            this._timers.push(t2);
          }
        }
      }
    };

    // Remet toutes les bulles à l'état initial et repart de la première lettre.
    const resetProgress = () => {
      current.expectedIndex = 0;
      for (const b of Object.values(current.bubbleByLetter)) {
        b.dataset.done = '0';
        b.style.background = '#1e293b';
        b.style.borderColor = '#475569';
        b.style.color = '#e2e8f0';
        b.style.transform = '';
      }
    };

    const finishRound = () => {
      current.locked = true;
      const time_ms = Math.round(performance.now() - current.startTime);
      const correct = current.errors === 0;
      items.push({
        question: `${current.expected.length} bulles, ordre ${current.direction === 'asc' ? 'alphabétique' : 'inverse'}${strict ? ' (strict)' : ''}`,
        correctAnswer: current.expected.join(''),
        userAnswer: correct ? current.expected.join('') : `${current.errors} erreur(s)`,
        correct,
        partial: !correct,
        time_ms,
      });

      const status = document.getElementById('lb-status');
      if (status) {
        status.textContent = correct
          ? `✓ Round réussi en ${(time_ms / 1000).toFixed(1)}s`
          : `Terminé — ${current.errors} erreur(s)`;
        status.style.color = correct ? '#22c55e' : '#f59e0b';
      }

      const t = setTimeout(startRound, 900);
      this._timers.push(t);
    };

    const startRound = () => {
      if (roundNum >= ROUNDS) {
        this.cleanup();
        onComplete(items);
        return;
      }
      roundNum++;

      const letters = pickLetters(count, params.spacing ?? 'varied');
      const sorted = [...letters].sort();
      const direction = params.direction === 'mix' ? pick(['asc', 'desc']) : (params.direction ?? 'asc');
      const expected = direction === 'asc' ? sorted : [...sorted].reverse();

      current.expected = expected;
      current.direction = direction;
      current.expectedIndex = 0;
      current.errors = 0;
      current.bubbleByLetter = {};
      current.locked = true;

      // En-tête : consigne + progression
      questionZone.innerHTML = `
        <div style="text-align:center;margin-bottom:8px;">
          <div style="font-size:1rem;font-weight:700;color:#e2e8f0;">
            Ordre ${direction === 'asc' ? 'alphabétique (A→Z)' : 'inverse (Z→A)'}
          </div>
          <div style="font-size:0.78rem;color:#94a3b8;margin-top:2px;">
            Round ${roundNum}/${ROUNDS} — cliquez vite et dans l'ordre${strict ? ' · <b style="color:#f59e0b">mode strict</b>' : ''}
          </div>
          <div id="lb-status" style="font-size:0.82rem;min-height:1.1em;margin-top:4px;font-weight:600;"></div>
        </div>
      `;

      // Zone de jeu
      const areaW = Math.min(questionZone.clientWidth - 24, 340) || 320;
      const areaH = count >= 9 ? 350 : 300;
      const playArea = document.createElement('div');
      playArea.style.cssText = `position:relative;width:${areaW}px;height:${areaH}px;margin:0 auto;`;
      questionZone.appendChild(playArea);

      const positions = layoutPositions(count, areaW, areaH, diameter);

      letters.forEach((letter, i) => {
        const pos = positions[i];
        const bubble = document.createElement('button');
        bubble.type = 'button';
        bubble.textContent = letter;
        bubble.dataset.letter = letter;
        bubble.style.cssText = [
          'position:absolute',
          `left:${pos.x}px`, `top:${pos.y}px`,
          `width:${diameter}px`, `height:${diameter}px`,
          'border-radius:50%',
          'background:#1e293b', 'border:2px solid #475569', 'color:#e2e8f0',
          `font-size:${Math.round(diameter * 0.42)}px`, 'font-weight:800',
          'cursor:pointer', 'user-select:none', '-webkit-tap-highlight-color:transparent',
          'transition:background 0.12s,border-color 0.12s,transform 0.12s',
          'display:flex', 'align-items:center', 'justify-content:center',
        ].join(';');
        bubble.addEventListener('click', () => handleSelect(letter));
        playArea.appendChild(bubble);
        current.bubbleByLetter[letter] = bubble;
      });

      // Petit délai avant déverrouillage pour laisser le temps de visualiser
      const t = setTimeout(() => {
        current.locked = false;
        current.startTime = performance.now();
      }, 350);
      this._timers.push(t);
    };

    // Clavier physique : taper la lettre la sélectionne
    this._keyHandler = (e) => {
      if (/^[a-zA-Z]$/.test(e.key) && e.key.length === 1) {
        handleSelect(e.key.toUpperCase());
      }
    };
    document.addEventListener('keydown', this._keyHandler);

    startRound();
  },

  cleanup() {
    for (const t of this._timers) clearTimeout(t);
    this._timers = [];
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
  },
};
