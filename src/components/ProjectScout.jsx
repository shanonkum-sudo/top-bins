import React, { useState, useEffect, useRef } from 'react';
import { sound } from '../utils/audio';

const HINT_COSTS = [0, 200, 300, 400, 500, 600, 700, 800];
const MAX_GUESSES = 3;
const WRONG_GUESS_PENALTY = 500;
const STARTING_SCORE = 6000;
const SCOUT_PROGRESS_KEY = 'topBinsScoutInProgress';

const normalizeName = (str) =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

const isScoutMatch = (guess, target) => {
  const g = normalizeName(guess);
  const t = normalizeName(target);
  if (!g || !t) return false;
  if (g === t) return true;

  // Allow matching surname (e.g., "Mahrez" for "Riyad Mahrez" or "Van Dijk" for "Virgil van Dijk")
  const parts = t.split(/\s+/);
  if (parts.length >= 2) {
    const lastPart = parts[parts.length - 1];
    const lastTwo = parts.slice(-2).join(' ');
    if (g.length >= 4 && g === lastPart) return true;
    if (parts.length >= 3 && g === lastTwo) return true;
  }
  return false;
};

const loadScoutProgress = (missionId, todayDateStr) => {
  try {
    const raw = localStorage.getItem(SCOUT_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.missionId === missionId && parsed.date === todayDateStr) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const TypewriterHint = ({ text, shouldType }) => {
  const [displayed, setDisplayed] = useState(shouldType ? '' : text);

  useEffect(() => {
    if (!shouldType) {
      setDisplayed(text);
      return;
    }
    let i = 0;
    setDisplayed('');
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 20);
    return () => clearInterval(timer);
  }, [text, shouldType]);

  return <>{displayed}</>;
};

export default function ProjectScout({
  mission, allPlayers, onMissionComplete,
  isReviewMode = false, reviewData = null
}) {
  const todayDateStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
  const savedProgress = !isReviewMode ? loadScoutProgress(mission.id, todayDateStr) : null;

  const [score, setScore] = useState(
    isReviewMode ? reviewData.score : (savedProgress?.score ?? STARTING_SCORE)
  );
  const [activeHintIndex, setActiveHintIndex] = useState(
    isReviewMode ? reviewData.activeHintIndex : (savedProgress?.activeHintIndex ?? 0)
  );
  const [guessesLeft, setGuessesLeft] = useState(
    isReviewMode ? reviewData.guessesLeft : (savedProgress?.guessesLeft ?? MAX_GUESSES)
  );
  const [guessHistory, setGuessHistory] = useState(
    isReviewMode ? reviewData.guessHistory : (savedProgress?.guessHistory ?? [])
  );

  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [status, setStatus] = useState(isReviewMode ? reviewData.status : 'playing');
  const inputRef = useRef(null);

  // Persist mid-run Scout state so leaving & re-entering cannot reset hints/budget/guesses
  useEffect(() => {
    if (isReviewMode || status !== 'playing') return;
    try {
      localStorage.setItem(
        SCOUT_PROGRESS_KEY,
        JSON.stringify({
          missionId: mission.id,
          date: todayDateStr,
          score,
          activeHintIndex,
          guessesLeft,
          guessHistory
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [isReviewMode, status, mission.id, todayDateStr, score, activeHintIndex, guessesLeft, guessHistory]);

  const getScoutRank = (finalScore) => {
    if (finalScore === STARTING_SCORE) return { title: 'CHIEF VISIONARY', color: 'text-purple-600' };
    if (finalScore >= 4800) return { title: 'HEAD OF RECRUITMENT', color: 'text-blue-600' };
    if (finalScore >= 3200) return { title: 'FIRST-TEAM SCOUT', color: 'text-emerald-600' };
    if (finalScore >= 1500) return { title: 'ACADEMY OBSERVER', color: 'text-orange-600' };
    return { title: 'TACTICAL FRAUD', color: 'text-red-600' };
  };

  useEffect(() => {
    if (isReviewMode) return;
    if (inputValue.trim().length > 1) {
      const query = normalizeName(inputValue);
      const matches = allPlayers.filter((p) => normalizeName(p.name).includes(query)).slice(0, 5);
      setSuggestions(matches);
      setIsDropdownOpen(matches.length > 0);
    } else {
      setSuggestions([]);
      setIsDropdownOpen(false);
    }
  }, [inputValue, allPlayers, isReviewMode]);

  const unlockNextHint = () => {
    if (isReviewMode || status !== 'playing') return;
    if (activeHintIndex < mission.hints.length - 1) {
      sound.playBeep();
      const nextIndex = activeHintIndex + 1;
      const cost = HINT_COSTS[nextIndex];
      setScore((prev) => Math.max(0, prev - cost));
      setActiveHintIndex(nextIndex);
    }
  };

  const submitGuess = (guessedName) => {
    if (isReviewMode || status !== 'playing') return;
    sound.playBeep();
    setInputValue('');
    setIsDropdownOpen(false);

    if (isScoutMatch(guessedName, mission.targetPlayer)) {
      sound.playWhistle();
      setStatus('won');
      try { localStorage.removeItem(SCOUT_PROGRESS_KEY); } catch {}
      onMissionComplete(score, 'won', activeHintIndex, guessesLeft, [...guessHistory, mission.targetPlayer]);
      return;
    }

    sound.playInvalidBuzz();
    const remainingGuesses = guessesLeft - 1;
    const newHistory = [...guessHistory, guessedName];
    setGuessesLeft(remainingGuesses);
    setScore((prev) => Math.max(0, prev - WRONG_GUESS_PENALTY));
    setGuessHistory(newHistory);

    if (remainingGuesses <= 0) {
      setScore(0);
      setStatus('lost');
      try { localStorage.removeItem(SCOUT_PROGRESS_KEY); } catch {}
      onMissionComplete(0, 'lost', activeHintIndex, 0, newHistory);
    }
  };

  const handleForfeit = () => {
    if (isReviewMode || status !== 'playing') return;
    sound.playInvalidBuzz();
    setInputValue('');
    setIsDropdownOpen(false);
    setScore(0);
    setGuessesLeft(0);
    setStatus('lost');
    try { localStorage.removeItem(SCOUT_PROGRESS_KEY); } catch {}
    onMissionComplete(0, 'lost', activeHintIndex, 0, guessHistory);
  };

  return (
    <div className="relative w-full min-h-[420px] bg-[#d9cda5] rounded-lg shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] border-l-8 border-purple-900 p-4 font-mono text-slate-900 flex flex-col select-none">

      <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-6 bg-gradient-to-b from-gray-300 to-gray-400 rounded-t-md border-2 border-gray-500 shadow-md flex items-center justify-center">
        <div className="w-4 h-2 bg-gray-600 rounded-full opacity-50"></div>
      </div>

      <div className="border-b-2 border-slate-800 pb-2 mb-3 mt-2 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-black uppercase tracking-tighter">PROJECT: SCOUT</h2>
          <div className="text-[10px] font-bold uppercase text-slate-600">DOSSIER • {todayDateStr}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase font-bold text-slate-600">BUDGET</div>
          <div className={`text-2xl font-black ${score < 3000 ? 'text-red-700' : 'text-emerald-700'}`}>
            {score.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="flex-1 bg-[repeating-linear-gradient(transparent,transparent_23px,#cbd5e1_24px)] rounded border border-slate-300 p-2 overflow-y-auto mb-3 relative">

        {/* Compact top result banner so unlocked hints stay readable in review mode */}
        {status === 'lost' && (
          <div className="mb-3 bg-red-100/95 border-2 border-red-600 rounded p-2.5 text-center shadow-sm">
            <div className="text-sm font-black text-red-600 tracking-widest uppercase">
              🔴 SACKED
            </div>
            <div className="text-[10px] font-bold text-slate-600 uppercase mt-0.5">
              TARGET WAS: <span className="text-slate-900 font-black">{mission.targetPlayer}</span>
            </div>
          </div>
        )}

        {status === 'won' && (
          <div className="mb-3 bg-emerald-100/95 border-2 border-emerald-600 rounded p-2.5 text-center shadow-sm">
            <div className="text-sm font-black text-emerald-700 tracking-widest uppercase">
              ✅ TARGET ACQUIRED • {mission.targetPlayer}
            </div>
            <div className={`text-xs font-black uppercase mt-0.5 ${getScoutRank(score).color}`}>
              {getScoutRank(score).title}
            </div>
          </div>
        )}

        <div className="space-y-3 pb-2">
          {mission.hints.map((hint, idx) => (
            <div key={idx} className={`transition-all duration-500 ${idx <= activeHintIndex ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 hidden'}`}>
              <div className="flex items-start gap-2">
                <span className="bg-slate-800 text-white text-[10px] px-1.5 py-0.5 rounded font-bold mt-0.5 shadow">#{idx + 1}</span>
                <p className="text-sm font-medium leading-tight text-slate-800 min-h-[1.25rem]">
                  <TypewriterHint text={hint} shouldType={idx === activeHintIndex && !isReviewMode && status === 'playing'} />
                </p>
              </div>
            </div>
          ))}

          {activeHintIndex < mission.hints.length - 1 && status === 'playing' && (
            <button onClick={unlockNextHint} className="mt-4 w-full bg-slate-200 hover:bg-slate-300 border border-slate-400 text-slate-700 font-bold py-2 rounded text-xs uppercase tracking-wider transition-colors border-dashed flex justify-between px-3 items-center cursor-pointer">
              <span>🕵️ Request Intel</span>
              <span className="text-red-600 font-black">- {HINT_COSTS[activeHintIndex + 1]} PTS</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-auto">
        <div className="flex justify-between items-center mb-1.5 px-1">
          <div className="text-[10px] font-bold text-slate-600 uppercase">TARGET IDENTIFICATION:</div>
          <div className="flex gap-1">
            {[...Array(MAX_GUESSES)].map((_, i) => {
              const isUsed = i < (MAX_GUESSES - guessesLeft);
              return (
                <div key={i} className={`w-3.5 h-3.5 border border-slate-800 rounded-sm flex items-center justify-center ${isUsed ? 'bg-red-600' : 'bg-transparent'}`}>
                  {isUsed && <span className="text-[9px] text-white font-black leading-none">X</span>}
                </div>
              );
            })}
          </div>
        </div>

        {isReviewMode ? (
          <div className="border-t-2 border-slate-800 pt-2">
            <div className="text-[10px] font-bold text-slate-600 uppercase mb-1">GUESS HISTORY:</div>
            <div className="flex gap-1.5 text-[10px] font-bold flex-wrap">
              {guessHistory.length > 0 ? (
                guessHistory.map((g, i) => {
                  const isWinner = isScoutMatch(g, mission.targetPlayer);
                  return (
                    <span key={i} className={`px-2 py-1 rounded border shadow-sm ${isWinner ? 'bg-emerald-200 text-emerald-800 border-emerald-400' : 'bg-red-200 text-red-800 border-red-400'}`}>
                      {g}
                    </span>
                  );
                })
              ) : (
                <span className="text-slate-500 italic uppercase">Forfeited (0 guesses used)</span>
              )}
            </div>
          </div>
        ) : (
          <>
            {isDropdownOpen && suggestions.length > 0 && (
              <ul className="absolute bottom-full mb-1 w-full bg-white border-2 border-slate-800 rounded shadow-xl z-30 max-h-40 overflow-y-auto">
                {suggestions.map((player, idx) => (
                  <li
                    key={idx}
                    onClick={() => {
                      setInputValue(player.name);
                      setIsDropdownOpen(false);
                    }}
                    className="px-3 py-2 text-sm border-b border-slate-200 hover:bg-amber-100 cursor-pointer font-bold last:border-0 uppercase"
                  >
                    {player.name}
                  </li>
                ))}
              </ul>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (inputValue.trim()) submitGuess(inputValue.trim());
              }}
              className="flex gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={status !== 'playing'}
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="ENTER PLAYER..."
                className="flex-1 bg-white border-2 border-slate-800 text-slate-900 placeholder-slate-400 p-2 rounded outline-none uppercase font-bold text-base disabled:opacity-50"
              />
              <button type="submit" disabled={status !== 'playing' || !inputValue.trim()} className="bg-slate-800 hover:bg-slate-700 text-white font-black px-4 py-2 rounded border-b-4 border-slate-950 active:border-b-0 active:translate-y-[4px] transition-all disabled:opacity-50 uppercase text-xs cursor-pointer">
                SUBMIT
              </button>
            </form>

            {status === 'playing' && (
              <button
                type="button"
                onClick={handleForfeit}
                className="mt-2 w-full bg-red-900/10 hover:bg-red-600 text-red-800 hover:text-white border border-red-800/40 font-bold py-1.5 rounded text-[10px] uppercase tracking-widest transition-colors cursor-pointer"
              >
                🏳️ FORFEIT MISSION (0 PTS)
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}