// registry.js — Registre de tous les exercices
// Importe chaque module et les regroupe dans un tableau ordonné.

import MathTrainer from './math-trainer.js';
import Fractions from './fractions.js';
import Percentages from './percentages.js';
import Divisibility from './divisibility.js';
import PrimeNumbers from './prime-numbers.js';
import AlphabetRank from './alphabet-rank.js';
import LetterOrder from './letter-order.js';
import LetterGap from './letter-gap.js';
import LetterJumps from './letter-jumps.js';
import Anagrams from './anagrams.js';
import WordBox from './word-box.js';
import LetterBubbles from './letter-bubbles.js';
import WordBubbles from './word-bubbles.js';
import NBack from './nback.js';
import DigitSpan from './digit-span.js';
import FlashMemory from './flash-memory.js';
import StroopGonogo from './stroop-gonogo.js';
import VisualSearch from './visual-search.js';
import ReactionTime from './reaction-time.js';
import LogicSeries from './logic-series.js';
import AngleEstimation from './angle-estimation.js';
import Marbles from './marbles.js';

export const registry = [
  MathTrainer,
  Fractions,
  Percentages,
  Divisibility,
  PrimeNumbers,
  AlphabetRank,
  LetterOrder,
  LetterGap,
  LetterJumps,
  Anagrams,
  WordBox,
  LetterBubbles,
  WordBubbles,
  NBack,
  DigitSpan,
  FlashMemory,
  StroopGonogo,
  VisualSearch,
  ReactionTime,
  LogicSeries,
  AngleEstimation,
  Marbles,
];
