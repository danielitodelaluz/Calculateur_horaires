// word-bubbles.js — Bulles de mots
// Même principe que les bulles de lettres, mais avec des MOTS à cliquer dans
// l'ordre alphabétique. La difficulté se règle par le nombre de lettres que
// les mots ont en commun au début : plus le préfixe commun est long, plus il
// faut aller loin dans le mot (3e, 4e, 5e lettre…) pour trancher l'ordre.

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
const ordinal = (n) => (n === 1 ? '1re' : `${n}e`);
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Banque de mots français en MAJUSCULES et SANS ACCENT : le tri lexicographique
// correspond alors exactement à l'ordre alphabétique. Elle contient
// volontairement des familles denses (CHAR·, CONT·, PORT·…) pour permettre les
// niveaux à long préfixe commun.
const WORDS = [
  // Familles à préfixe long (4 lettres communes)
  'CHARBON', 'CHARGE', 'CHARIOT', 'CHARME', 'CHARTE', 'CHARRUE', 'CHARADE', 'CHARNIERE', 'CHARPENTE',
  'CONTACT', 'CONTENU', 'CONTINENT', 'CONTOUR', 'CONTRAT', 'CONTROLE', 'CONTENIR',
  'PORTAIL', 'PORTABLE', 'PORTE', 'PORTEUR', 'PORTIER', 'PORTION', 'PORTRAIT',
  'PARTAGE', 'PARTENAIRE', 'PARTIE', 'PARTIR', 'PARTITION', 'PARTOUT', 'PARTICULE',
  'COMPAS', 'COMPLET', 'COMPOSER', 'COMPRIS', 'COMPTE', 'COMPAGNIE', 'COMPTOIR',
  'TERRAIN', 'TERRASSE', 'TERRE', 'TERRIBLE', 'TERRIER', 'TERRITOIRE', 'TERREUR',
  'TRANCHE', 'TRANQUILLE', 'TRANSFERT', 'TRANSIT', 'TRANSPORT', 'TRANSPARENT', 'TRANSMETTRE',
  // Familles à préfixe moyen (2-3 lettres communes)
  'CHAMBRE', 'CHAMP', 'CHANCE', 'CHANSON', 'CHAPEAU', 'CHAT', 'CHAUD',
  'CHEMIN', 'CHEVAL', 'CHEF', 'CHENE', 'CHIEN', 'CHIFFRE', 'CHOCOLAT', 'CHOSE', 'CHOIX',
  'COLLINE', 'COLONNE', 'COLLE', 'COURSE', 'COUTEAU', 'COULEUR', 'CORDE', 'COTE', 'COQUILLE',
  'CARAFE', 'CARBONE', 'CARESSE', 'CARNET', 'CARRE', 'CARTE', 'CARTON',
  'PAIN', 'PAIX', 'PANIER', 'PANNE', 'PASSAGE', 'PASSION',
  'PIERRE', 'PIED', 'PILOTE', 'PILIER', 'PISTE', 'PISTOLET', 'POISSON', 'POIRE', 'POMME', 'POMPE',
  'PLAGE', 'PLAINE', 'PLAN', 'PLANCHE', 'PLANETE', 'PLAT', 'PLATEAU',
  'TEMPS', 'TEMPETE', 'TENTE', 'TENIR',
  'TABLE', 'TABLEAU', 'TABLIER', 'TABOURET', 'TAPIS', 'TASSE', 'TOIT', 'TOILE', 'TOUR', 'TOURNER',
  'MARCHE', 'MARCHAND', 'MARIN', 'MARINE', 'MARQUE', 'MARTEAU', 'MARBRE', 'MAISON', 'MATIN',
  'MONTAGNE', 'MONTANT', 'MONTER', 'MONTRE', 'MOTEUR', 'MOTO', 'MOUCHE', 'MOUETTE', 'MOULIN', 'MOUTON', 'MOUSSE',
  'BALANCE', 'BALCON', 'BALLON', 'BALAI', 'BARQUE', 'BARRAGE', 'BARBE', 'BATEAU', 'BATON',
  'BOUTON', 'BOUCHE', 'BOUGIE',
  'FORME', 'FORMAT', 'FORMULE', 'FORET', 'FORTUNE', 'FORGE', 'FENETRE', 'FERME', 'FEUILLE', 'FLEUR', 'FLECHE',
  'GRAIN', 'GRAINE', 'GRAND', 'GRANIT', 'GRAVE', 'GRAVIER', 'GARAGE', 'GARDE', 'GLACE', 'GLACIER',
  'SOLDAT', 'SOLEIL', 'SOLIDE', 'SOLITUDE', 'SABLE', 'SABOT', 'SALLE', 'SALON',
  'SERPENT', 'SERRURE', 'SIGNAL', 'SIGNE',
  'VALLEE', 'VALISE', 'VENT', 'VENTE', 'VILLE', 'VILLAGE', 'VOITURE', 'VOILE', 'VOISIN',
  // Initiales variées (niveau facile)
  'AVION', 'ARBRE', 'ANIMAL', 'DESERT', 'DANSE', 'ECOLE', 'ETOILE', 'HIVER', 'HERBE',
  'JARDIN', 'JOURNAL', 'LAMPE', 'LUNE', 'NUAGE', 'NEIGE', 'ORAGE', 'OISEAU',
  'RADAR', 'RIVIERE', 'USINE', 'WAGON', 'ZEBRE', 'QUILLE',
];

// Tire `count` mots partageant au moins `k` lettres au début.
// k = 0 → initiales toutes différentes (l'ordre se lit sur la 1re lettre).
// Renvoie null si aucun groupe ne peut fournir assez de mots.
function pickWordSet(count, k) {
  if (k <= 0) {
    const byInitial = {};
    for (const w of WORDS) (byInitial[w[0]] = byInitial[w[0]] || []).push(w);
    const letters = shuffle(Object.keys(byInitial));
    if (letters.length < count) return null;
    return letters.slice(0, count).map((L) => pick(byInitial[L]));
  }
  const byPrefix = {};
  for (const w of WORDS) {
    if (w.length > k) (byPrefix[w.slice(0, k)] = byPrefix[w.slice(0, k)] || []).push(w);
  }
  const pool = Object.values(byPrefix).filter((g) => g.length >= count);
  if (!pool.length) return null;
  return shuffle(pick(pool)).slice(0, count);
}

// Choisit un jeu de mots pour le niveau demandé, en dégradant le préfixe
// commun si la banque ne permet pas d'aller aussi loin avec ce nombre de mots.
function buildWords(count, level) {
  for (let k = level; k >= 0; k--) {
    const set = pickWordSet(count, k);
    if (set) return { words: set, commonPrefix: k };
  }
  return { words: pickWordSet(count, 0) || WORDS.slice(0, count), commonPrefix: 0 };
}

// Place des pastilles (largeurs variables) sans chevauchement. Si le placement
// aléatoire n'y arrive pas, on retombe sur une disposition en lignes.
function layoutRects(sizes, areaW, areaH) {
  const pad = 8;
  const positions = [];
  let ok = true;
  for (const { w, h } of sizes) {
    let placed = null;
    for (let t = 0; t < 500; t++) {
      const x = rand(0, Math.max(0, areaW - w));
      const y = rand(0, Math.max(0, areaH - h));
      const clash = positions.some((p) =>
        x < p.x + p.w + pad && x + w + pad > p.x && y < p.y + p.h + pad && y + h + pad > p.y);
      if (!clash) { placed = { x, y, w, h }; break; }
    }
    if (!placed) { ok = false; break; }
    positions.push(placed);
  }
  if (ok) return positions;

  // Repli : lignes successives, décalage horizontal aléatoire pour éviter
  // un alignement trop régulier qui rendrait la lecture triviale.
  const rows = [];
  let row = [], rowW = 0;
  for (const s of sizes) {
    if (rowW + s.w + pad > areaW && row.length) { rows.push(row); row = []; rowW = 0; }
    row.push(s); rowW += s.w + pad;
  }
  if (row.length) rows.push(row);

  const out = [];
  const rowH = Math.max(...sizes.map((s) => s.h)) + pad;
  const topOffset = Math.max(0, (areaH - rows.length * rowH) / 2);
  rows.forEach((r, ri) => {
    const totalW = r.reduce((a, s) => a + s.w + pad, -pad);
    let x = Math.max(0, rand(0, Math.max(0, areaW - totalW)));
    const y = topOffset + ri * rowH;
    for (const s of r) { out.push({ x, y, w: s.w, h: s.h }); x += s.w + pad; }
  });
  return out;
}

export default {
  id: 'word-bubbles',
  name: 'Bulles de mots',
  category: 'lettres',
  icon: '💬',
  isSequential: true,
  requiresSpecialInput: false,
  numpadExtras: [],

  configSpec: {
    intro: 'Cliquez les mots dans l\'ordre alphabétique, le plus vite possible',
    params: [
      { id: 'direction', label: 'Sens', type: 'chips', def: 'mix',
        options: [{ v: 'asc', l: 'A→Z' }, { v: 'desc', l: 'Z→A' }, { v: 'mix', l: 'Mixte' }] },
      { id: 'common', label: 'Se décide à la', type: 'chips', def: 0,
        note: 'Plus le préfixe commun est long, plus il faut lire loin dans le mot',
        options: [
          { v: 0, l: '1re lettre' }, { v: 2, l: '3e' },
          { v: 3, l: '4e' }, { v: 4, l: '5e' }, { v: 'mix', l: 'Mixte' },
        ] },
      { id: 'strict', label: 'Mode strict', type: 'chips', def: 'off',
        note: 'Une erreur et la série repart depuis le début',
        options: [{ v: 'off', l: 'Désactivé' }, { v: 'on', l: 'Activé' }] },
      { id: 'count', label: 'Mots', type: 'stepper', min: 3, max: 7, def: 5 },
      { id: 'rounds', label: 'Rounds', type: 'stepper', min: 2, max: 5, def: 3 },
    ],
  },

  _timers: [],

  getInputType() { return 'none'; },
  generate() { return { question: 'Bulles de mots', answer: '' }; },
  validate(u, c) { return { correct: u === c }; },
  renderQuestion() {},

  startSequence(params, onComplete) {
    this._timers = [];
    const count = params.count ?? 5;
    const ROUNDS = params.rounds ?? 3;
    const strict = params.strict === 'on';
    const items = [];
    let roundNum = 0;

    const questionZone = document.getElementById('exercise-question-zone');
    const specialInput = document.getElementById('exercise-special-input');
    document.getElementById('numpad-area')?.classList.add('hidden');
    if (specialInput) { specialInput.classList.add('hidden'); specialInput.innerHTML = ''; }
    if (!questionZone) return;

    const current = { byWord: {}, expected: [], expectedIndex: 0, errors: 0, locked: true, startTime: 0 };

    // Remet toutes les pastilles à l'état initial (mode strict).
    const resetProgress = () => {
      current.expectedIndex = 0;
      for (const b of Object.values(current.byWord)) {
        b.dataset.done = '0';
        b.style.background = '#1e293b';
        b.style.borderColor = '#475569';
        b.style.color = '#e2e8f0';
        b.style.transform = '';
      }
    };

    const handleSelect = (word) => {
      if (current.locked) return;
      const bubble = current.byWord[word];
      if (!bubble || bubble.dataset.done === '1') return;

      if (word === current.expected[current.expectedIndex]) {
        bubble.dataset.done = '1';
        bubble.style.background = '#22c55e';
        bubble.style.borderColor = '#86efac';
        bubble.style.color = '#fff';
        bubble.style.transform = 'scale(0.95)';
        current.expectedIndex++;
        if (current.expectedIndex >= current.expected.length) finishRound();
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

        if (strict) {
          resetProgress();
          const status = document.getElementById('wb-status');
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

    const finishRound = () => {
      current.locked = true;
      const time_ms = Math.round(performance.now() - current.startTime);
      const correct = current.errors === 0;
      items.push({
        question: `${current.expected.length} mots, ordre ${current.direction === 'asc' ? 'alphabétique' : 'inverse'}` +
          ` (tranché à la ${ordinal(current.commonPrefix + 1)} lettre)${strict ? ' (strict)' : ''}`,
        correctAnswer: current.expected.join(' '),
        userAnswer: correct ? current.expected.join(' ') : `${current.errors} erreur(s)`,
        correct,
        partial: !correct,
        time_ms,
      });

      const status = document.getElementById('wb-status');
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

      const level = params.common === 'mix' ? pick([0, 2, 3, 4]) : (params.common ?? 0);
      const { words, commonPrefix } = buildWords(count, level);
      const sorted = [...words].sort();
      const direction = params.direction === 'mix' ? pick(['asc', 'desc']) : (params.direction ?? 'asc');
      const expected = direction === 'asc' ? sorted : [...sorted].reverse();

      current.expected = expected;
      current.direction = direction;
      current.commonPrefix = commonPrefix;
      current.expectedIndex = 0;
      current.errors = 0;
      current.byWord = {};
      current.locked = true;

      questionZone.innerHTML = `
        <div style="text-align:center;margin-bottom:8px;">
          <div style="font-size:1rem;font-weight:700;color:#e2e8f0;">
            Ordre ${direction === 'asc' ? 'alphabétique (A→Z)' : 'inverse (Z→A)'}
          </div>
          <div style="font-size:0.78rem;color:#94a3b8;margin-top:2px;">
            Round ${roundNum}/${ROUNDS}${commonPrefix > 0 ? ` · ${commonPrefix} lettres communes` : ''}${strict ? ' · <b style="color:#f59e0b">mode strict</b>' : ''}
          </div>
          <div id="wb-status" style="font-size:0.82rem;min-height:1.1em;margin-top:4px;font-weight:600;"></div>
        </div>
      `;

      const areaW = Math.min(questionZone.clientWidth - 24, 340) || 320;
      const areaH = 320;
      const playArea = document.createElement('div');
      playArea.style.cssText = `position:relative;width:${areaW}px;height:${areaH}px;margin:0 auto;`;
      questionZone.appendChild(playArea);

      // Taille des pastilles selon la longueur des mots
      const fontSize = count >= 7 ? 13 : count >= 6 ? 14 : 15;
      const height = fontSize + 20;
      const sizes = words.map((w) => ({
        w: Math.min(areaW, Math.round(w.length * fontSize * 0.62) + 22),
        h: height,
      }));
      const positions = layoutRects(sizes, areaW, areaH);

      words.forEach((word, i) => {
        const pos = positions[i];
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = word;
        b.dataset.word = word;
        b.dataset.done = '0';
        b.style.cssText = [
          'position:absolute',
          `left:${pos.x}px`, `top:${pos.y}px`,
          `width:${pos.w}px`, `height:${pos.h}px`,
          'border-radius:999px',
          'background:#1e293b', 'border:2px solid #475569', 'color:#e2e8f0',
          `font-size:${fontSize}px`, 'font-weight:800', 'letter-spacing:0.02em',
          'cursor:pointer', 'user-select:none', '-webkit-tap-highlight-color:transparent',
          'transition:background 0.12s,border-color 0.12s,transform 0.12s',
          'display:flex', 'align-items:center', 'justify-content:center',
          'padding:0 6px', 'overflow:hidden',
        ].join(';');
        b.addEventListener('click', () => handleSelect(word));
        playArea.appendChild(b);
        current.byWord[word] = b;
      });

      const t = setTimeout(() => {
        current.locked = false;
        current.startTime = performance.now();
      }, 400);
      this._timers.push(t);
    };

    startRound();
  },

  cleanup() {
    for (const t of this._timers) clearTimeout(t);
    this._timers = [];
  },
};
