// letter-order.js — Avant ou après
// Deux lettres sont affichées : la première vient-elle AVANT la seconde dans
// l'alphabet ? Réponse Oui / Non. Deux modes : chronométré (score à battre en
// temps limité) ou libre (série de questions, sans pression de temps).
// La difficulté se règle par l'écart entre les deux lettres : plus elles sont
// proches, plus il faut connaître précisément l'ordre alphabétique.

import { buildChoiceButtons } from '../ui.js';

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BEST_KEY = 'psy0_letterorder_best';

const GAP_RANGES = {
  near: [1, 2],
  mid: [3, 6],
  far: [7, 15],
  varied: [1, 20],
};

function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; }
  catch { return {}; }
}
function saveBest(all) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(all)); } catch {}
}

// Tire deux lettres distinctes séparées de l'écart voulu, dans un ordre
// d'affichage aléatoire (donc ~50 % de « oui » et 50 % de « non »).
function makePair(gapMode) {
  const [gmin, gmax] = GAP_RANGES[gapMode] || GAP_RANGES.varied;
  const gap = rand(gmin, Math.min(gmax, 25));
  const start = rand(0, 25 - gap);
  const lo = ALPHABET[start];
  const hi = ALPHABET[start + gap];
  const ascending = Math.random() < 0.5;
  return {
    first: ascending ? lo : hi,
    second: ascending ? hi : lo,
    answer: ascending ? 'oui' : 'non',
    gap,
  };
}

const fmtS = (ms) => `${(ms / 1000).toFixed(1)}s`;

export default {
  id: 'letter-order',
  name: 'Avant ou après',
  category: 'lettres',
  icon: '⚖️',
  isSequential: true,
  requiresSpecialInput: false,
  numpadExtras: [],

  configSpec: {
    intro: 'La première lettre vient-elle avant la seconde dans l\'alphabet ?',
    params: [
      { id: 'mode', label: 'Mode', type: 'chips', def: 'timed',
        options: [{ v: 'timed', l: '⏱ Chronométré' }, { v: 'free', l: '🎯 Libre' }] },
      { id: 'dur', label: 'Durée', type: 'chips', def: 60000, showIf: (p) => p.mode === 'timed',
        options: [{ v: 30000, l: '30s' }, { v: 60000, l: '1 min' }, { v: 120000, l: '2 min' }] },
      { id: 'rounds', label: 'Questions', type: 'chips', def: 20, showIf: (p) => p.mode === 'free',
        options: [{ v: 10, l: '10' }, { v: 20, l: '20' }, { v: 30, l: '30' }] },
      { id: 'gap', label: 'Écart', type: 'chips', def: 'varied',
        note: 'Lettres proches = il faut vraiment connaître l\'ordre',
        options: [
          { v: 'near', l: 'Proche' }, { v: 'mid', l: 'Moyen' },
          { v: 'far', l: 'Large' }, { v: 'varied', l: 'Varié' },
        ] },
    ],
  },

  _timers: [],
  _keyHandler: null,

  getInputType() { return 'none'; },
  generate() { return { question: '', answer: '' }; },
  validate(u, c) { return { correct: u === c }; },
  renderQuestion() {},

  startSequence(params, onComplete) {
    this.cleanup();
    const qz = document.getElementById('exercise-question-zone');
    const si = document.getElementById('exercise-special-input');
    document.getElementById('numpad-area')?.classList.add('hidden');
    if (!qz) return;

    const mode = params.mode ?? 'timed';
    const dur = params.dur ?? 60000;
    const rounds = params.rounds ?? 20;
    const gapMode = params.gap ?? 'varied';
    const sig = `${mode}|${mode === 'timed' ? dur : rounds}|${gapMode}`;

    const flush = () => {
      for (const t of this._timers) { clearTimeout(t); clearInterval(t); }
      this._timers = [];
    };
    const rmKey = () => {
      if (this._keyHandler) { document.removeEventListener('keydown', this._keyHandler); this._keyHandler = null; }
    };

    const run = () => {
      flush(); rmKey();
      const items = [];
      let roundNum = 0;
      let pair = null;
      let locked = false;
      let ended = false;
      let t0 = null;
      let totalMs = 0;   // temps de réflexion cumulé (feedback exclu)
      let correctCount = 0;

      qz.innerHTML = '';
      qz.style.overflowY = '';
      qz.style.justifyContent = '';
      const screen = document.createElement('div');
      screen.className = 'cha-screen';
      qz.appendChild(screen);

      // Barre de pression rouge (mode chronométré uniquement)
      let timerBar = null, timerFill = null;
      if (mode === 'timed') {
        timerBar = document.createElement('div');
        timerBar.className = 'timer-bar';
        timerFill = document.createElement('div');
        timerFill.className = 'timer-bar-fill';
        timerBar.appendChild(timerFill);
        screen.appendChild(timerBar);
      }

      const counterEl = document.createElement('div');
      counterEl.className = 'cha-counter';
      counterEl.style.cssText = 'align-self:flex-end;padding-right:4px;';
      screen.appendChild(counterEl);

      const pairEl = document.createElement('div');
      pairEl.className = 'cha-expr';
      pairEl.style.cssText = 'font-size:3rem;letter-spacing:0.08em;margin:10px 0 2px;';
      screen.appendChild(pairEl);

      const askEl = document.createElement('div');
      askEl.style.cssText = 'font-size:0.95rem;color:var(--text-muted);font-weight:600;min-height:1.4em;text-align:center;';
      screen.appendChild(askEl);

      const fbEl = document.createElement('div');
      fbEl.className = 'cha-fb';
      screen.appendChild(fbEl);

      const activeMs = () => totalMs + (locked || t0 == null ? 0 : performance.now() - t0);

      if (mode === 'timed') {
        const tick = setInterval(() => {
          if (ended) return;
          const used = activeMs();
          const left = dur - used;
          if (left <= 0) {
            if (timerFill) timerFill.style.width = '100%';
            finish();
            return;
          }
          if (timerFill) timerFill.style.width = `${Math.min(100, (used / dur) * 100)}%`;
          if (timerBar) timerBar.classList.toggle('timer-bar--danger', left < 10000);
        }, 100);
        this._timers.push(tick);
      }

      const answer = (choice) => {
        if (locked || ended || !pair) return;
        locked = true;
        const ms = Math.round(performance.now() - t0);
        totalMs += ms;
        const correct = choice === pair.answer;
        if (correct) correctCount++;

        items.push({
          question: `${pair.first} avant ${pair.second} ?`,
          correctAnswer: pair.answer,
          userAnswer: choice,
          correct,
          partial: false,
          time_ms: ms,
        });

        fbEl.className = 'cha-fb ' + (correct ? 'cha-fb--ok' : 'cha-fb--err');
        fbEl.textContent = correct
          ? `✓ ${(ms / 1000).toFixed(2)}s`
          : `✗ ${pair.first} vient ${pair.answer === 'oui' ? 'avant' : 'après'} ${pair.second}`;

        const done = mode === 'free' && roundNum >= rounds;
        // On laisse voir la correction un peu plus longtemps quand c'est faux
        const delay = correct ? 250 : 900;
        const t = setTimeout(() => (done ? finish() : next()), delay);
        this._timers.push(t);
      };

      // Boutons Oui / Non
      if (si) {
        si.classList.remove('hidden');
        buildChoiceButtons(si, [
          { label: '✓ OUI', value: 'oui', className: 'btn-oui' },
          { label: '✗ NON', value: 'non', className: 'btn-non' },
        ], answer);
      }

      this._keyHandler = (e) => {
        const k = e.key.toLowerCase();
        if (k === 'o' || k === 'y') answer('oui');
        else if (k === 'n') answer('non');
      };
      document.addEventListener('keydown', this._keyHandler);

      const next = () => {
        if (ended) return;
        roundNum++;
        pair = makePair(gapMode);
        locked = false;
        fbEl.textContent = '';
        fbEl.className = 'cha-fb';
        counterEl.textContent = mode === 'free'
          ? `${roundNum} / ${rounds}`
          : `${correctCount} ✓`;
        pairEl.textContent = `${pair.first}    ${pair.second}`;
        askEl.textContent = `${pair.first} est-il avant ${pair.second} ?`;
        t0 = performance.now();
      };

      const finish = () => {
        if (ended) return;
        ended = true;
        showSummary(items, totalMs, correctCount);
      };

      next();
    };

    const showSummary = (items, totalMs, correctCount) => {
      flush(); rmKey();
      if (si) { si.classList.add('hidden'); si.innerHTML = ''; }
      const n = items.length;
      const errors = n - correctCount;
      const avg = n ? Math.round(totalMs / n) : 0;

      // Record : plus de bonnes réponses (chrono) / meilleur temps sans faute (libre)
      const bests = loadBest();
      const prev = bests[sig] ?? null;
      let isRecord = false;
      if (n > 0) {
        if (mode === 'timed') {
          isRecord = prev === null || correctCount > prev;
          if (isRecord) { bests[sig] = correctCount; saveBest(bests); }
        } else if (errors === 0) {
          isRecord = prev === null || totalMs < prev;
          if (isRecord) { bests[sig] = totalMs; saveBest(bests); }
        }
      }

      qz.innerHTML = '';
      qz.style.overflowY = 'auto';
      qz.style.justifyContent = 'flex-start';
      const s = document.createElement('div');
      s.className = 'cha-summary';
      s.style.width = '100%';
      qz.appendChild(s);

      const heroMain = mode === 'timed' ? `${correctCount}` : fmtS(totalMs);
      const heroSub = mode === 'timed'
        ? `bonne${correctCount > 1 ? 's' : ''} réponse${correctCount > 1 ? 's' : ''} en ${fmtS(dur)}`
        : `pour ${n} question${n > 1 ? 's' : ''}`;
      let recordLine = '';
      if (isRecord) recordLine = '🏆 Nouveau record !';
      else if (prev !== null) {
        recordLine = `Record : ${mode === 'timed' ? prev + ' bonnes réponses' : fmtS(prev)}`;
      } else if (mode === 'free' && errors > 0) {
        recordLine = 'Record enregistré uniquement sans faute';
      }

      const hero = document.createElement('div');
      hero.style.cssText = 'text-align:center;';
      hero.innerHTML = `
        <div style="font-size:2.6rem;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums;">${heroMain}</div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">${heroSub}</div>
        <div style="font-size:0.8rem;color:${isRecord ? 'var(--success)' : 'var(--text-muted)'};margin-top:4px;font-weight:700;">${recordLine}</div>`;
      s.appendChild(hero);

      if (n > 0) {
        const times = items.map((i) => i.time_ms);
        const best = Math.min(...times);
        const stats = document.createElement('div');
        stats.className = 'cha-stats';
        [
          { v: `${Math.round((correctCount / n) * 100)}%`, l: 'Précision', accent: errors === 0 },
          { v: `${errors}`, l: 'Erreurs' },
          { v: `${(avg / 1000).toFixed(2)}s`, l: 'Moyenne' },
          { v: `${(best / 1000).toFixed(2)}s`, l: 'Meilleur', accent: true },
        ].forEach(({ v, l, accent }) => {
          const c = document.createElement('div');
          c.className = 'cha-stat';
          c.innerHTML = `<div class="cha-stat-v${accent ? ' good' : ''}">${v}</div><div class="cha-stat-l">${l}</div>`;
          stats.appendChild(c);
        });
        s.appendChild(stats);

        // Erreurs à revoir
        const wrong = items.filter((i) => !i.correct);
        if (wrong.length) {
          const box = document.createElement('div');
          box.className = 'cha-chart';
          const t = document.createElement('div');
          t.className = 'cha-chart-title';
          t.textContent = 'À revoir';
          box.appendChild(t);
          wrong.slice(0, 6).forEach((w) => {
            const [a, b] = w.question.replace(' ?', '').split(' avant ');
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;justify-content:space-between;padding:5px 10px;background:var(--bg-card2);border:1px solid var(--border);border-radius:8px;margin-bottom:4px;font-size:0.82rem;';
            row.innerHTML = `<span style="font-weight:700;">${a} → ${b}</span>` +
              `<span style="color:var(--text-muted);">${a} vient ${w.correctAnswer === 'oui' ? 'AVANT' : 'APRÈS'}</span>`;
            box.appendChild(row);
          });
          s.appendChild(box);
        }
      }

      const btns = document.createElement('div');
      btns.className = 'cha-summary-btns';
      const mkBtn = (cls, txt, fn) => {
        const b = document.createElement('button');
        b.className = cls; b.textContent = txt;
        b.addEventListener('click', fn);
        btns.appendChild(b);
      };
      mkBtn('btn btn-secondary', '🔄 Rejouer', () => run());
      mkBtn('btn btn-primary', '✓ Terminer', () => { this.cleanup(); onComplete(items); });
      s.appendChild(btns);
    };

    run();
  },

  cleanup() {
    const si = document.getElementById('exercise-special-input');
    if (si) { si.classList.add('hidden'); si.innerHTML = ''; }
    const qz = document.getElementById('exercise-question-zone');
    if (qz) { qz.style.overflowY = ''; qz.style.justifyContent = ''; }
    for (const t of this._timers) { clearTimeout(t); clearInterval(t); }
    this._timers = [];
    if (this._keyHandler) { document.removeEventListener('keydown', this._keyHandler); this._keyHandler = null; }
  },
};
