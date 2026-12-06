import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import questionsData from '../data/questions.json';
import pressQuestionsData from '../data/pressQuestions.json';
import cardQuestionsData from '../data/cardQuestions.json';
import varQuestionsData from '../data/varQuestions.json';
import scoutQuestionsData from '../data/scoutQuestions.json';
import { findFuzzyPlayer } from '../utils/fuzzyMatch';
import { BANTER_LINES } from '../data/banter';
import { sound } from '../utils/audio';
import { supabase } from '../utils/supabase';

const BASE_SHOT_CLOCK = 20;
const READING_SECONDS = 3;
const TOTAL_FIXTURES = 7;
const VAR_TOTAL_FIXTURES = 5;
const HARDCORE_THRESHOLD = 150;

const LAUNCH_DATE = new Date("2026-12-07T00:00:00+02:00");

function getDayNumber() {
  const now = new Date();
  const diffInMs = now - LAUNCH_DATE;
  return Math.max(0, Math.floor(diffInMs / (1000 * 60 * 60 * 24)));
}

function getTotalTimeForRound(mode, idx, hardcore) {
  if (mode === 'endless' || mode === 'cards') {
    const base = Math.max(8, BASE_SHOT_CLOCK - Math.floor(idx / 3) * 3);
    return hardcore ? Math.max(6, base - 4) : base;
  }
  return BASE_SHOT_CLOCK;
}

function getTodaysFixtures(allGames) {
  if (!Array.isArray(allGames) || allGames.length === 0) return [];
  if (!allGames[0].fixtures) return allGames;
  const dayNum = getDayNumber();
  const safeIndex = dayNum % allGames.length;
  return allGames[safeIndex]?.fixtures || [];
}

function getTodaysVarFixtures(allVarGames) {
  if (!Array.isArray(allVarGames) || allVarGames.length === 0) return [];
  const dayNum = getDayNumber();
  const startIndex = (dayNum * VAR_TOTAL_FIXTURES) % allVarGames.length;
  const fixtures = [];
  for (let i = 0; i < VAR_TOTAL_FIXTURES; i++) {
    fixtures.push(allVarGames[(startIndex + i) % allVarGames.length]);
  }
  return fixtures;
}

function getAllFixtures(allGames) {
  if (!Array.isArray(allGames) || allGames.length === 0) return [];
  if (!allGames[0].fixtures) return allGames;
  return allGames.flatMap((day) => day.fixtures || []);
}

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// One-time migration: day numbering restarted on 2026-12-07 (old day 0 = 2026-10-31, 37 days earlier)
(function migrateDayEpoch() {
  try {
    if (localStorage.getItem('topBinsDayEpoch') === '2') return;
    ['topBinsSave', 'topBinsVarSave', 'topBinsScoutSave'].forEach((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (typeof s.lastPlayedDay === 'number' && s.lastPlayedDay !== -1) s.lastPlayedDay -= 37;
      s.inProgressRun = null;
      localStorage.setItem(key, JSON.stringify(s));
    });
    localStorage.removeItem('topBinsScoutInProgress');
    localStorage.setItem('topBinsDayEpoch', '2');
  } catch (e) { /* ignore */ }
})();

const DEFAULT_SAVE = () => ({
  stats: { played: 0, currentStreak: 0, maxStreak: 0, totalDist: 0 },
  lastPlayedDay: -1,
  todayHistory: [],
  todayDistance: 0,
  inProgressRun: null
});

const loadSaveData = (key = 'topBinsSave', currentDayNum) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return DEFAULT_SAVE();
    const parsed = JSON.parse(saved);
    const base = DEFAULT_SAVE();

    let loadedSave = {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed && parsed.stats) },
      todayHistory: Array.isArray(parsed && parsed.todayHistory) ? parsed.todayHistory : [],
    };

    if (loadedSave.lastPlayedDay !== -1 && loadedSave.lastPlayedDay < currentDayNum - 1) {
      loadedSave.stats.currentStreak = 0;
    }

    if (loadedSave.inProgressRun && loadedSave.inProgressRun.dayNum !== currentDayNum) {
      loadedSave.inProgressRun = null;
    }

    return loadedSave;
  } catch (e) {
    console.warn('Could not read save data, starting fresh', e);
    return DEFAULT_SAVE();
  }
};

const logContestedAnswer = (questionPrompt, answerText, source = 'POST_MATCH_REPORT') => {
  try {
    const existing = JSON.parse(localStorage.getItem('topBinsContestedAnswers') || '[]');
    existing.push({ question: questionPrompt, contestedAnswer: answerText, source, timestamp: new Date().toISOString() });
    localStorage.setItem('topBinsContestedAnswers', JSON.stringify(existing));
  } catch (e) {
    console.warn('Could not log contested answer locally', e);
  }

  supabase.from('contested_answers').insert([{
    question: String(questionPrompt || 'Unknown fixture').slice(0, 500),
    contested_answer: String(answerText || 'POST_MATCH_FLAG').slice(0, 150),
    source,
  }]).then(({ error }) => {
    if (error) console.error('Failed to log contested answer to Supabase:', error);
  });
};

const logPlayerGuess = async (rawGuess, mode, currentQ, matched) => {
  try {
    supabase.from('guess_logs').insert([{
      guess: rawGuess,
      game_mode: mode,
      question: currentQ?.prompt || currentQ?.hint || 'No question prompt',
      matched: matched
    }]).then(({ error }) => {
      if (error) console.error("Guess log failed:", error);
    });
  } catch (err) {
    console.error("Could not reach Supabase logger", err);
  }
};

export function useGame() {
  const currentDayNum = getDayNumber();

  const [saveData, setSaveData] = useState(() => loadSaveData('topBinsSave', currentDayNum));
  const [varSaveData, setVarSaveData] = useState(() => loadSaveData('topBinsVarSave', currentDayNum));
  const [scoutSaveData, setScoutSaveData] = useState(() => loadSaveData('topBinsScoutSave', currentDayNum));

  const [gameState, setGameState] = useState('menu');
  const [gameMode, setGameMode] = useState('daily');
  const [fixtureIndex, setFixtureIndex] = useState(0);

  const [isHardcoreActive, setIsHardcoreActive] = useState(false);
  const [hardcoreTransitionEvent, setHardcoreTransitionEvent] = useState(null);

  const totalTime = useMemo(
    () => getTotalTimeForRound(gameMode, fixtureIndex, isHardcoreActive),
    [gameMode, fixtureIndex, isHardcoreActive]
  );

  const [timeLeft, setTimeLeft] = useState(BASE_SHOT_CLOCK);
  const [readCountdown, setReadCountdown] = useState(READING_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [history, setHistory] = useState([]);
  const [currentKickResult, setCurrentKickResult] = useState(null);
  const [invalidAttempt, setInvalidAttempt] = useState(null);

  const [isProcessingVar, setIsProcessingVar] = useState(false);

  const [shuffledPressQuestions, setShuffledPressQuestions] = useState(pressQuestionsData);
  const [shuffledCardQuestions, setShuffledCardQuestions] = useState(cardQuestionsData);
  const [pendingAutocorrect, setPendingAutocorrect] = useState(null);

  const [strikes, setStrikes] = useState(0);
  const [varAvailable, setVarAvailable] = useState(true);
  const [cardEvent, setCardEvent] = useState(null);

  const cardTimerRef = useRef(null);
  const secondStepTimerRef = useRef(null);
  const hardcoreTimerRef = useRef(null);
  const pendingActionTimerRef = useRef(null);
  const rejectedGuessesMapRef = useRef({});

  const hasPlayedToday = saveData.lastPlayedDay === currentDayNum;
  const hasPlayedVarToday = varSaveData.lastPlayedDay === currentDayNum || loadSaveData('topBinsVarSave', currentDayNum).lastPlayedDay === currentDayNum;

  const ENABLE_SCOUT_LOCKOUT = true;
  const hasPlayedScoutToday = ENABLE_SCOUT_LOCKOUT
    ? (scoutSaveData.lastPlayedDay === currentDayNum || loadSaveData('topBinsScoutSave', currentDayNum).lastPlayedDay === currentDayNum)
    : false;

  const todaysFixtures = useMemo(() => getTodaysFixtures(questionsData), []);
  const todaysVarFixtures = useMemo(() => getTodaysVarFixtures(varQuestionsData), []);
  const todaysScoutMission = useMemo(() => scoutQuestionsData[currentDayNum % scoutQuestionsData.length] || scoutQuestionsData[0], [currentDayNum]);
  const allFixturesPool = useMemo(() => getAllFixtures(questionsData), []);

  const activeFixtures = useMemo(() => {
    if (gameMode === 'daily') return todaysFixtures;
    if (gameMode === 'cards') return shuffledCardQuestions;
    if (gameMode === 'endless') return shuffledPressQuestions;
    if (gameMode === 'var') return todaysVarFixtures;
    return allFixturesPool;
  }, [gameMode, todaysFixtures, allFixturesPool, shuffledPressQuestions, shuffledCardQuestions, todaysVarFixtures]);

  const allPlayersList = useMemo(() => {
    const names = new Set();
    const list = [];
    const addPlayers = (questions) => {
      questions.forEach((q) => {
        if (q.fixtures) addPlayers(q.fixtures);
        if (q.validAnswers) {
          q.validAnswers.forEach((ans) => {
            if (!names.has(ans.name)) { names.add(ans.name); list.push(ans); }
          });
        }
      });
    };
    addPlayers(questionsData); addPlayers(pressQuestionsData); addPlayers(cardQuestionsData); addPlayers(varQuestionsData);
    scoutQuestionsData.forEach((q) => {
      if (!names.has(q.targetPlayer)) { names.add(q.targetPlayer); list.push({ name: q.targetPlayer }); }
    });
    return list;
  }, []);

  const banterIndices = useRef({ topBins: 0, worldie: 0, hollywoodBall: 0, throughBall: 0, tapIn: 0, timeout: 0, groan: 0 });

  const getNextBanter = (categoryKey) => {
    const pool = BANTER_LINES[categoryKey] || BANTER_LINES.tapIn;
    const currentIndex = banterIndices.current[categoryKey] || 0;
    const line = pool[currentIndex % pool.length];
    banterIndices.current[categoryKey] = currentIndex + 1;
    return line;
  };

  const currentQuestion = useMemo(() => {
    if (!activeFixtures || activeFixtures.length === 0) return { validAnswers: [] };
    return activeFixtures[fixtureIndex % activeFixtures.length] || { validAnswers: [] };
  }, [fixtureIndex, activeFixtures]);

  const totalDistance = useMemo(() => {
    if (gameMode === 'daily' && gameState === 'finished' && hasPlayedToday && history.length === 0) return saveData.todayDistance;
    if (gameMode === 'var' && gameState === 'finished' && hasPlayedVarToday && history.length === 0) return varSaveData.todayDistance;
    return history.reduce((sum, item) => sum + (item.meters || 0), 0);
  }, [history, gameState, gameMode, hasPlayedToday, saveData, hasPlayedVarToday, varSaveData]);

  // Mid-run autosave: always store the NEXT unanswered index (history.length) to prevent reload stacking
  useEffect(() => {
    if (gameState === 'playing' && (gameMode === 'daily' || gameMode === 'var')) {
      const isVar = gameMode === 'var';
      const saveKey = isVar ? 'topBinsVarSave' : 'topBinsSave';
      const activeSave = loadSaveData(saveKey, currentDayNum);

      const updatedSave = {
        ...activeSave,
        inProgressRun: {
          dayNum: currentDayNum,
          fixtureIndex: Math.max(fixtureIndex, history.length),
          history,
          strikes,
          varAvailable,
          rejectedGuessesMap: rejectedGuessesMapRef.current
        }
      };

      try {
        localStorage.setItem(saveKey, JSON.stringify(updatedSave));
      } catch (e) {
        console.warn('Could not save mid-run progress', e);
      }
    }
  }, [history, fixtureIndex, strikes, varAvailable, gameState, gameMode, currentDayNum]);

  const clearCardTimers = () => {
    if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
    if (secondStepTimerRef.current) clearTimeout(secondStepTimerRef.current);
    if (hardcoreTimerRef.current) clearTimeout(hardcoreTimerRef.current);
    if (pendingActionTimerRef.current) clearTimeout(pendingActionTimerRef.current);
  };

  useEffect(() => { return () => clearCardTimers(); }, []);

  // Only trigger Hardcore in 2-Card Sudden Death while actively playing, after previous kick clears
  useEffect(() => {
    if (gameState === 'playing' && gameMode === 'cards' && !isHardcoreActive && !currentKickResult && totalDistance >= HARDCORE_THRESHOLD) {
      setIsHardcoreActive(true);
      setIsTimerRunning(false);
      sound.playDoubleWhistle();
      setHardcoreTransitionEvent({
        title: "🚨 BALL KNOWLEDGE OVERLOAD!",
        subtitle: "SUDDEN DEATH PROTOCOL ENGAGED",
        description: "Training wheels are off. The clock is faster, and 1 wrong guess = 1 referee card!"
      });
      hardcoreTimerRef.current = setTimeout(() => {
        setHardcoreTransitionEvent(null);
        setTimeLeft(getTotalTimeForRound(gameMode, fixtureIndex, true));
      }, 3500);
    }
  }, [gameState, totalDistance, gameMode, fixtureIndex, isHardcoreActive, currentKickResult]);

  useEffect(() => {
    if (gameState !== 'playing' || currentKickResult || cardEvent || pendingAutocorrect || hardcoreTransitionEvent || isProcessingVar) return;
    if (readCountdown > 0) {
      setIsTimerRunning(false);
      const timer = setTimeout(() => setReadCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setIsTimerRunning(true);
    }
  }, [readCountdown, gameState, currentKickResult, cardEvent, pendingAutocorrect, hardcoreTransitionEvent, isProcessingVar]);

  useEffect(() => {
    if (!isTimerRunning || gameState !== 'playing' || currentKickResult || readCountdown > 0 || cardEvent || pendingAutocorrect || hardcoreTransitionEvent || isProcessingVar) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, gameState, currentKickResult, readCountdown, cardEvent, pendingAutocorrect, hardcoreTransitionEvent, isProcessingVar]);

  const finishGame = useCallback((currentHistory, overrideDist = null) => {
    clearCardTimers();
    const finalDist = overrideDist !== null ? overrideDist : currentHistory.reduce((sum, item) => sum + (item.meters || 0), 0);

    if (gameMode === 'daily' || gameMode === 'var') {
      const isVar = gameMode === 'var';
      const saveKey = isVar ? 'topBinsVarSave' : 'topBinsSave';
      const currentSave = loadSaveData(saveKey, currentDayNum);

      let newStreak = currentSave.stats.currentStreak;
      if (currentSave.lastPlayedDay === currentDayNum - 1) newStreak += 1;
      else if (currentSave.lastPlayedDay !== currentDayNum) newStreak = 1;

      const newStats = {
        played: currentSave.stats.played + 1,
        currentStreak: newStreak,
        maxStreak: Math.max(currentSave.stats.maxStreak, newStreak),
        totalDist: currentSave.stats.totalDist + finalDist
      };

      const newSave = {
        stats: newStats,
        lastPlayedDay: currentDayNum,
        todayHistory: currentHistory,
        todayDistance: finalDist,
        inProgressRun: null
      };

      try { localStorage.setItem(saveKey, JSON.stringify(newSave)); } catch (e) { console.warn('Could not save progress', e); }
      if (isVar) setVarSaveData(newSave); else setSaveData(newSave);

      supabase.from('leaderboard').insert([{ mode: gameMode, score: finalDist }]).then(({ error }) => {
        if (error) console.error(`Failed to log ${gameMode} run:`, error);
      });
    }

    setCardEvent(null);
    setHardcoreTransitionEvent(null);
    setGameState('finished');
    setIsTimerRunning(false);
    setIsProcessingVar(false);
    setCurrentKickResult(null);
  }, [gameMode, currentDayNum]);

  const finishScoutMission = useCallback((finalScore, resultStatus, finalHintIndex, finalGuessesLeft, finalGuessHistory) => {
    const newStats = {
      played: scoutSaveData.stats.played + 1,
      currentStreak: resultStatus === 'won' ? (scoutSaveData.lastPlayedDay === currentDayNum - 1 ? scoutSaveData.stats.currentStreak + 1 : 1) : 0,
      maxStreak: Math.max(scoutSaveData.stats.maxStreak, resultStatus === 'won' ? (scoutSaveData.lastPlayedDay === currentDayNum - 1 ? scoutSaveData.stats.currentStreak + 1 : 1) : 0),
      totalDist: scoutSaveData.stats.totalDist + finalScore
    };

    const newSave = {
      stats: newStats,
      lastPlayedDay: currentDayNum,
      todayScore: finalScore,
      todayResult: resultStatus,
      todayHintIndex: finalHintIndex,
      todayGuessesLeft: finalGuessesLeft,
      todayGuessHistory: finalGuessHistory
    };

    try {
      localStorage.setItem('topBinsScoutSave', JSON.stringify(newSave));
      localStorage.removeItem('topBinsScoutInProgress');
      setScoutSaveData(newSave);
    } catch (e) { console.warn('Could not save scout progress', e); }

    supabase.from('leaderboard').insert([{ mode: 'scout', score: finalScore }]).then(({ error }) => {
      if (error) console.error('Failed to log scout run:', error);
    });
    setGameState('finished');
  }, [scoutSaveData, currentDayNum]);

  const triggerCardStrike = useCallback((contestedInput, reasonText) => {
    if (cardEvent) return;
    clearCardTimers();
    setIsTimerRunning(false);
    setInvalidAttempt(null);
    setPendingAutocorrect(null);

    const nextStrikes = strikes + 1;
    setStrikes(nextStrikes);
    const canUseVar = varAvailable;
    const windowMs = canUseVar ? 4500 : 3500;

    const strikeKickData = {
      type: 'strike', meters: 0,
      tierName: nextStrikes === 1 ? 'WARNING ⚠️' : nextStrikes === 2 ? 'YELLOW CARD 🟨' : 'RED CARD 🟥',
      tierKey: 'groan', tierColor: nextStrikes === 1 ? '#fb923c' : nextStrikes === 2 ? '#facc15' : '#ef4444',
      banter: reasonText, question: currentQuestion, player: contestedInput ? { name: contestedInput } : null,
      allAnswers: currentQuestion.validAnswers || [],
    };

    const updatedHistory = [...history, strikeKickData];
    setHistory(updatedHistory);

    if (nextStrikes === 1) {
      sound.playWhistle();
      setCardEvent({ phase: 'warning', contestedInput, reason: reasonText, subCommentary: "Strict warning from the official. Calm down or get booked!", canUseVar, windowMs });
      cardTimerRef.current = setTimeout(() => {
        const nextIdx = fixtureIndex + 1;
        setCardEvent(null);
        setFixtureIndex(nextIdx);
        setTimeLeft(getTotalTimeForRound(gameMode, nextIdx, isHardcoreActive));
        setReadCountdown(READING_SECONDS);
      }, windowMs);
    } else if (nextStrikes === 2) {
      sound.playDoubleWhistle();
      setCardEvent({ phase: 'yellow', contestedInput, reason: reasonText, subCommentary: "A clear caution! Watch your step, you're on a tightrope now.", canUseVar, windowMs });
      cardTimerRef.current = setTimeout(() => {
        const nextIdx = fixtureIndex + 1;
        setCardEvent(null);
        setFixtureIndex(nextIdx);
        setTimeLeft(getTotalTimeForRound(gameMode, nextIdx, isHardcoreActive));
        setReadCountdown(READING_SECONDS);
      }, windowMs);
    } else {
      sound.playDoubleWhistle();
      setCardEvent({ phase: 'secondYellow', contestedInput, reason: '2ND YELLOW CARD...', subCommentary: "The referee reaches into the pocket once more...", canUseVar, windowMs: canUseVar ? 4800 : 3800 });
      secondStepTimerRef.current = setTimeout(() => {
        sound.playWhistle();
        setCardEvent((prevEv) => prevEv && (prevEv.phase === 'secondYellow' || prevEv.phase === 'red') ? { ...prevEv, phase: 'red', reason: 'SENT OFF! RED CARD 🟥', subCommentary: "Early bath! You've talked your way straight into an early shower." } : prevEv);
      }, 1200);
      cardTimerRef.current = setTimeout(() => { finishGame(updatedHistory); }, canUseVar ? 4800 : 3800);
    }
  }, [cardEvent, strikes, varAvailable, currentQuestion, history, fixtureIndex, gameMode, isHardcoreActive, finishGame]);

  const triggerVarChallenge = () => {
    if (!cardEvent || !varAvailable || !cardEvent.canUseVar) return;
    clearCardTimers();
    sound.playBeep();
    const isTimeoutAppeal = !cardEvent.contestedInput;
    const contestedName = cardEvent.contestedInput || 'TIME VIOLATION APPEAL';
    const awardedMeters = isTimeoutAppeal ? 0 : 15;

    setVarAvailable(false);
    setCardEvent({ phase: 'varEar', contestedInput: contestedName, reason: 'HOLD PLAY! CHECKING WITH VAR BOOTH...', subCommentary: "The stadium holds its collective breath..." });

    cardTimerRef.current = setTimeout(() => {
      sound.playVarBeep();
      setCardEvent({ phase: 'varChecking', contestedInput: contestedName, reason: isTimeoutAppeal ? 'CHECKING SHOT CLOCK...' : 'MEASURING PLAYER ELIGIBILITY...', subCommentary: "Analyzing pixel frames and database logs..." });
      secondStepTimerRef.current = setTimeout(() => {
        sound.playDoubleWhistle();
        sound.playChime(false);
        setStrikes((prev) => Math.max(0, prev - 1));

        setHistory((prev) => {
          const copy = [...prev];
          if (copy.length > 0) {
            copy[copy.length - 1] = {
              type: 'hit',
              meters: awardedMeters,
              tierName: isTimeoutAppeal ? 'VAR RESCINDED (0m)' : 'VAR OVERTURNED (+15m)',
              tierKey: 'throughBall',
              tierColor: '#38bdf8',
              banter: isTimeoutAppeal ? 'Card rescinded by VAR! Play on.' : 'Card cancelled by VAR! Provisional 15m awarded.',
              question: currentQuestion,
              player: { name: `${contestedName} (VAR)` },
              allAnswers: currentQuestion.validAnswers || [],
            };
          }
          return copy;
        });
        setCardEvent({
          phase: 'varCancelled',
          contestedInput: contestedName,
          meters: awardedMeters,
          reason: isTimeoutAppeal ? 'CARD RESCINDED! PLAY ON' : 'CARD CANCELLED! +15m AWARDED',
          subCommentary: "Absolute scenes in the technical area!"
        });
        cardTimerRef.current = setTimeout(() => {
          const nextIdx = fixtureIndex + 1;
          setCardEvent(null);
          setFixtureIndex(nextIdx);
          setTimeLeft(getTotalTimeForRound(gameMode, nextIdx, isHardcoreActive));
          setReadCountdown(READING_SECONDS);
        }, 2200);
      }, 2000);
    }, 1000);
  };

  const handleTimeout = useCallback(() => {
    setIsTimerRunning(false);
    setPendingAutocorrect(null);
    if (gameMode === 'cards' || isHardcoreActive) { triggerCardStrike('', 'SHOT CLOCK EXPIRED! DELAY OF GAME'); return; }

    if (gameMode === 'endless' || gameMode === 'var') {
      const timeoutKick = {
        type: 'timeout', meters: 0,
        tierName: gameMode === 'var' ? 'DECISION: NO GOAL' : 'SACKED IN THE MORNING',
        tierKey: 'groan', tierColor: '#ef4444', banter: getNextBanter('timeout'),
        question: currentQuestion, player: null, allAnswers: currentQuestion.validAnswers || [],
      };

      if (gameMode === 'var') {
        setIsProcessingVar(true);
        pendingActionTimerRef.current = setTimeout(() => {
          setIsProcessingVar(false);
          sound.playInvalidBuzz();
          setCurrentKickResult(timeoutKick);
          setHistory((prev) => [...prev, timeoutKick]);
        }, 2000);
      } else {
        setCurrentKickResult(timeoutKick);
        setHistory((prev) => [...prev, timeoutKick]);
        pendingActionTimerRef.current = setTimeout(() => { finishGame([...history, timeoutKick]); }, 2200);
      }
      return;
    }

    const kickData = {
      type: 'timeout', meters: 0, tierName: 'BLANKED!', tierKey: 'groan', tierColor: '#ef4444',
      banter: getNextBanter('timeout'), question: currentQuestion, player: null, allAnswers: currentQuestion.validAnswers || [],
    };
    setCurrentKickResult(kickData);
    setHistory((prev) => [...prev, kickData]);
  }, [currentQuestion, gameMode, isHardcoreActive, triggerCardStrike, finishGame, history]);

  useEffect(() => {
    if (timeLeft === 0 && isTimerRunning && !isProcessingVar && gameState === 'playing' && !currentKickResult) handleTimeout();
  }, [timeLeft, isTimerRunning, isProcessingVar, gameState, currentKickResult, handleTimeout]);

  const commitMatchedAnswer = (matchedAnswer) => {
    setIsTimerRunning(false); setInvalidAttempt(null); setPendingAutocorrect(null);
    const isFlatMode = gameMode === 'endless';
    const finalTierName = isFlatMode ? 'SPOT ON (+15)' : matchedAnswer.tierName;

    const kickData = {
      type: 'hit', meters: isFlatMode ? 15 : matchedAnswer.meters, tierName: finalTierName, tierKey: matchedAnswer.tierKey,
      tierColor: matchedAnswer.tierColor, banter: getNextBanter(matchedAnswer.tierKey),
      player: matchedAnswer, question: currentQuestion, allAnswers: currentQuestion.validAnswers || [],
    };

    if (gameMode === 'var') {
      setIsProcessingVar(true);
      pendingActionTimerRef.current = setTimeout(() => {
        setIsProcessingVar(false);
        setCurrentKickResult(kickData);
        setHistory((prev) => [...prev, kickData]);
      }, 2000);
    } else {
      setCurrentKickResult(kickData);
      setHistory((prev) => [...prev, kickData]);
      if (gameMode === 'endless') {
        pendingActionTimerRef.current = setTimeout(() => nextFixture(), 1600);
      }
    }
  };

  const shoot = (inputName, forceConfirm = false) => {
    if (gameState !== 'playing' || currentKickResult || readCountdown > 0 || cardEvent || hardcoreTransitionEvent || isProcessingVar) return;

    const validPool = currentQuestion.validAnswers || [];
    const rawGuess = inputName.trim();
    const cleanInput = rawGuess.toLowerCase();
    const isMultipleChoice = Array.isArray(currentQuestion.options) && currentQuestion.options.length > 0;
    const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

    // Strict exact match (accent-insensitive) for Multiple Choice; fuzzy match for free text
    let matchResult = null;
    if (isMultipleChoice) {
      const exactPlayer = validPool.find((ans) => norm(ans.name) === norm(rawGuess));
      if (exactPlayer) matchResult = { player: exactPlayer, isExact: true };
    } else {
      matchResult = findFuzzyPlayer(inputName, validPool);
    }

    if (rawGuess) { logPlayerGuess(rawGuess, gameMode, currentQuestion, Boolean(matchResult)); }

    if (!matchResult) {
      const qKey = currentQuestion?.prompt || currentQuestion?.hint;
      if (qKey && rawGuess) {
        const prevMisses = rejectedGuessesMapRef.current[qKey] || [];
        if (!prevMisses.some((g) => g.toLowerCase() === rawGuess.toLowerCase())) {
          rejectedGuessesMapRef.current[qKey] = [...prevMisses, rawGuess];
        }
      }

      setPendingAutocorrect(null);
      if (isHardcoreActive) { triggerCardStrike(rawGuess.toUpperCase(), `"${rawGuess.toUpperCase()}" IS INCORRECT!`); return; }

      if (gameMode === 'endless' || gameMode === 'var') {
        const wrongKick = {
          type: 'miss', meters: 0, tierName: gameMode === 'var' ? 'DECISION: NO GOAL' : 'SACKED IN THE MORNING',
          tierKey: 'groan', tierColor: '#ef4444', banter: `Incorrect guess "${inputName}".`,
          question: currentQuestion, player: { name: inputName }, allAnswers: validPool,
        };

        if (gameMode === 'var') {
          setIsTimerRunning(false); setIsProcessingVar(true);
          pendingActionTimerRef.current = setTimeout(() => {
            setIsProcessingVar(false);
            sound.playInvalidBuzz();
            setCurrentKickResult(wrongKick);
            setHistory((prev) => [...prev, wrongKick]);
          }, 2000);
        } else {
          sound.playInvalidBuzz();
          const updatedHistory = [...history, wrongKick];
          setCurrentKickResult(wrongKick);
          setHistory(updatedHistory);
          pendingActionTimerRef.current = setTimeout(() => finishGame(updatedHistory), 2200);
        }
        return;
      }

      // Prevent brute-forcing Daily / Cards multiple-choice buttons
      if (isMultipleChoice) {
        setIsTimerRunning(false);
        sound.playInvalidBuzz();
        const mcMiss = {
          type: 'timeout',
          meters: 0,
          tierName: 'WRONG OPTION! (0m)',
          tierKey: 'groan',
          tierColor: '#ef4444',
          banter: `"${rawGuess}" was incorrect.`,
          question: currentQuestion,
          player: { name: rawGuess },
          allAnswers: validPool,
        };
        setCurrentKickResult(mcMiss);
        setHistory((prev) => [...prev, mcMiss]);
        return;
      }

      sound.playInvalidBuzz();
      setInvalidAttempt({ name: inputName, reason: 'Not a qualifying answer for this fixture!' });
      setTimeout(() => setInvalidAttempt(null), 2000);
      return;
    }

    const targetName = matchResult.player.name.toLowerCase();
    const isExactOrPart = matchResult.isExact || cleanInput === targetName || targetName.includes(cleanInput);

    if (isExactOrPart || forceConfirm || isMultipleChoice) commitMatchedAnswer(matchResult.player);
    else { sound.playBeep(); setIsTimerRunning(false); setPendingAutocorrect({ matchedAnswer: matchResult.player, rawInput: inputName }); }
  };

  const cancelAutocorrect = () => { sound.playBeep(); setPendingAutocorrect(null); setIsTimerRunning(true); };

  const reportMissingPostMatch = (questionPrompt, playerInput) => {
    sound.playBeep();
    const typedMisses = rejectedGuessesMapRef.current[questionPrompt];
    const loggedAnswer = typedMisses?.length
      ? typedMisses.join(', ')
      : (playerInput || 'POST_MATCH_FLAG');
    logContestedAnswer(questionPrompt, loggedAnswer, 'POST_MATCH_REPORT');
  };

  const startDailyMatch = () => {
    clearCardTimers(); sound.playBeep(); sound.stopLobbyMusic(); setGameState('playing');

    const saveKey = gameMode === 'var' ? 'topBinsVarSave' : 'topBinsSave';
    const freshSave = loadSaveData(saveKey, currentDayNum);

    if ((gameMode === 'daily' || gameMode === 'var') && freshSave.inProgressRun && freshSave.inProgressRun.dayNum === currentDayNum) {
      const {
        fixtureIndex: savedIdx,
        history: savedHist,
        strikes: savedStrikes,
        varAvailable: savedVar,
        rejectedGuessesMap: savedMisses
      } = freshSave.inProgressRun;
      const targetTotal = gameMode === 'var' ? VAR_TOTAL_FIXTURES : TOTAL_FIXTURES;
      const resumeIdx = Math.max(savedIdx || 0, (savedHist || []).length);

      rejectedGuessesMapRef.current = savedMisses || {};

      if (resumeIdx >= targetTotal) {
        setHistory(savedHist || []);
        finishGame(savedHist || []);
        return;
      }

      setFixtureIndex(resumeIdx);
      setHistory(savedHist || []);
      setStrikes(savedStrikes || 0);
      setVarAvailable(savedVar ?? true);
    } else {
      rejectedGuessesMapRef.current = {};
      setFixtureIndex(0); setHistory([]); setStrikes(0); setVarAvailable(true);
    }

    setTimeLeft(BASE_SHOT_CLOCK); setReadCountdown(READING_SECONDS);
    setCurrentKickResult(null); setInvalidAttempt(null); setPendingAutocorrect(null);
    setCardEvent(null); setHardcoreTransitionEvent(null); setIsProcessingVar(false); setIsTimerRunning(false);
  };

  const startScoutMatch = () => { sound.playBeep(); sound.stopLobbyMusic(); setGameState('playing'); };

  const nextFixture = () => {
    clearCardTimers();
    sound.playBeep(); setPendingAutocorrect(null); setIsProcessingVar(false);
    const isDailyFinished = gameMode === 'daily' && fixtureIndex + 1 >= TOTAL_FIXTURES;
    const isVarFinished = gameMode === 'var' && fixtureIndex + 1 >= VAR_TOTAL_FIXTURES;

    if (isDailyFinished || isVarFinished) {
      const currentTotalDist = history.reduce((sum, item) => sum + (item.meters || 0), 0);
      finishGame(history, currentTotalDist);
    } else {
      const nextIdx = fixtureIndex + 1;
      setCurrentKickResult(null);
      setInvalidAttempt(null);
      setFixtureIndex(nextIdx);
      setTimeLeft(getTotalTimeForRound(gameMode, nextIdx, isHardcoreActive));
      setReadCountdown(READING_SECONDS);
      setIsTimerRunning(false);
    }
  };

  const goToMenu = () => {
    clearCardTimers(); sound.playBeep();
    rejectedGuessesMapRef.current = {};
    setCardEvent(null); setHardcoreTransitionEvent(null); setIsProcessingVar(false);
    setIsHardcoreActive(false); setHistory([]); setStrikes(0);
    setGameState('menu'); setCurrentKickResult(null); setPendingAutocorrect(null);
  };

  return {
    currentDayNum,
    gameState, gameMode, fixtureIndex, totalFixtures: gameMode === 'var' ? VAR_TOTAL_FIXTURES : TOTAL_FIXTURES,
    currentQuestion, timeLeft, readCountdown, totalTime, totalDistance, history, currentKickResult, invalidAttempt, pendingAutocorrect,
    strikes, varAvailable, cardEvent, hardcoreTransitionEvent, isHardcoreActive, isProcessingVar,
    triggerVarChallenge, reportMissingPostMatch, shoot, cancelAutocorrect, nextFixture, startDailyMatch, goToMenu,

    allPlayersList, todaysScoutMission, hasPlayedScoutToday, finishScoutMission, startScoutMatch, scoutSaveData,
    stats: saveData.stats, hasPlayedToday, viewTodaysResults: () => { sound.playBeep(); setGameMode('daily'); setHistory(saveData.todayHistory); setGameState('finished'); },
    varStats: varSaveData.stats, hasPlayedVarToday, viewTodaysVarResults: () => { sound.playBeep(); setGameMode('var'); setHistory(varSaveData.todayHistory); setGameState('finished'); },
    viewTodaysScoutResults: () => { sound.playBeep(); setGameMode('scout'); setGameState('finished'); },

    prepareDailyMatch: () => { sound.playBeep(); setGameMode('daily'); setHistory([]); setIsHardcoreActive(false); setGameState('staging'); },
    prepareCardsMatch: () => { sound.playBeep(); setGameMode('cards'); setHistory([]); setIsHardcoreActive(false); setShuffledCardQuestions(shuffleArray(cardQuestionsData)); setGameState('staging'); },
    prepareEndlessMatch: () => { sound.playBeep(); setGameMode('endless'); setHistory([]); setIsHardcoreActive(false); setShuffledPressQuestions(shuffleArray(pressQuestionsData)); setGameState('staging'); },
    prepareVarMatch: () => { sound.playBeep(); setGameMode('var'); setHistory([]); setIsHardcoreActive(false); setGameState('staging'); },
    prepareScoutMatch: () => { sound.playBeep(); setGameMode('scout'); setHistory([]); setIsHardcoreActive(false); setGameState('staging'); }
  };
}