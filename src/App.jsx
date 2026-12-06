import { Analytics } from '@vercel/analytics/react';
import React, { useState, useEffect, useRef } from 'react';
import { useGame } from './hooks/useGame';
import ArcadePitch from './components/ArcadePitch';
import PressConference from './components/PressConference';
import VarRoom from './components/VarRoom';
import ProjectScout from './components/ProjectScout';
import MainMenu from './components/MainMenu';
import HowToPlayModal from './components/HowToPlayModal';
import WelcomeModal from './components/WelcomeModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PercentileBar } from './components/PercentileBar';
import { PixelStriker, PixelBall, PixelCrowdTop, PixelCrowdSide } from './components/PixelSprites';
import { supabase } from './utils/supabase';
import { sound } from './utils/audio';

export default function App() {
  const {
    currentDayNum,
    gameState, gameMode, fixtureIndex, totalFixtures, currentQuestion,
    timeLeft, readCountdown, totalTime, totalDistance, history,
    currentKickResult, invalidAttempt, pendingAutocorrect, strikes,
    varAvailable, cardEvent, hardcoreTransitionEvent, triggerVarChallenge, reportMissingPostMatch,
    isProcessingVar,
    stats, hasPlayedToday, viewTodaysResults,
    varStats, hasPlayedVarToday, viewTodaysVarResults,

    allPlayersList, todaysScoutMission, hasPlayedScoutToday, finishScoutMission,
    prepareScoutMatch, startScoutMatch, scoutSaveData, viewTodaysScoutResults,

    shoot, cancelAutocorrect, nextFixture, prepareDailyMatch,
    prepareCardsMatch, prepareEndlessMatch, prepareVarMatch,
    startDailyMatch, goToMenu,
  } = useGame();

  const [inputName, setInputName] = useState('');
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [selectedTierFilter, setSelectedTierFilter] = useState({});
  const [copyFeedback, setCopyFeedback] = useState(null); // 'copied' | 'failed' | null
  const [reportedIndices, setReportedIndices] = useState({});
  const [dailyPercentile, setDailyPercentile] = useState(null);
  const [nextGameTimer, setNextGameTimer] = useState('');

  const [showWelcome, setShowWelcome] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState('endless');

  const [isDevMode, setIsDevMode] = useState(false);
  const inputRef = useRef(null);

  // Dev flag + First-visit Welcome modal auto-open (guarded against blocked storage)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        setIsDevMode(localStorage.getItem('devMode') === 'true');
        if (!localStorage.getItem('hasSeenWelcomeV2')) {
          setShowWelcome(true);
          localStorage.setItem('hasSeenWelcomeV2', 'true');
        }
      } catch (e) {
        console.warn('Storage unavailable:', e);
      }
    }
  }, []);

  // Reset post-match UI state whenever leaving the finished screen
  useEffect(() => {
    if (gameState !== 'finished') {
      setReportedIndices({});
      setExpandedIndex(null);
      setSelectedTierFilter({});
      setDailyPercentile(null);
    }
  }, [gameState, gameMode]);

  // Warn before closing/reloading tab mid-run with mode-accurate messaging
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (gameState === 'playing') {
        const isSavedMode = gameMode === 'daily' || gameMode === 'var' || gameMode === 'scout';
        const msg = isSavedMode
          ? 'Leave? Your progress is saved for today.'
          : 'Leave? Your current run will end.';
        e.preventDefault();
        e.returnValue = msg;
        return msg;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [gameState, gameMode]);

  // SAST midnight countdown on finished screen
  useEffect(() => {
    if (gameState !== 'finished') return;
    const updateTimer = () => {
      const now = new Date();
      const sastTime = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Johannesburg' }));
      const nextMidnight = new Date(sastTime);
      nextMidnight.setHours(24, 0, 0, 0);
      const diffMs = Math.max(0, nextMidnight - sastTime);
      const h = Math.floor(diffMs / (1000 * 60 * 60)).toString().padStart(2, '0');
      const m = Math.floor((diffMs / (1000 * 60)) % 60).toString().padStart(2, '0');
      const s = Math.floor((diffMs / 1000) % 60).toString().padStart(2, '0');
      setNextGameTimer(`${h}:${m}:${s}`);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [gameState]);

  const dayAtLoad = useRef(new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' }));
  useEffect(() => {
    const check = () => {
      const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
      if (document.visibilityState === 'visible' && now !== dayAtLoad.current && gameState !== 'playing') window.location.reload();
    };
    document.addEventListener('visibilitychange', check);
    const id = setInterval(check, 60000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(id); };
  }, [gameState]);

  // Fetch daily percentile (including 0 scores)
  useEffect(() => {
    const fetchPercentile = async () => {
      if (gameState === 'finished' && (gameMode === 'daily' || gameMode === 'var')) {
        try {
          const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
          const { data, error } = await supabase.rpc('get_daily_percentile', {
            player_score: totalDistance,
            target_date: today,
            p_mode: gameMode
          });
          if (error) throw error;
          setDailyPercentile(data == null ? null : Math.round(data));
        } catch (error) {
          setDailyPercentile(null);
        }
      }
    };
    fetchPercentile();
  }, [gameState, gameMode, totalDistance]);

  const isInputLocked = Boolean(currentKickResult) || readCountdown > 0 || Boolean(cardEvent) || Boolean(hardcoreTransitionEvent) || isProcessingVar;
  const hasOptions = (gameMode === 'daily' || gameMode === 'endless' || gameMode === 'var') && Array.isArray(currentQuestion.options) && currentQuestion.options.length > 0;

  // Refocus input automatically after each question unlocks
  useEffect(() => {
    if (gameState === 'playing' && !isInputLocked && !hasOptions && gameMode !== 'scout') {
      inputRef.current?.focus();
    }
  }, [gameState, isInputLocked, hasOptions, gameMode, fixtureIndex]);

  const handleShoot = (e) => {
    e.preventDefault();
    if (pendingAutocorrect) { sound.playBeep(); shoot(pendingAutocorrect.rawInput, true); setInputName(''); return; }
    if (!inputName.trim() || isInputLocked || hasOptions) return;
    sound.playBeep(); shoot(inputName); setInputName('');
  };

  const handleWelcomePlay = (modeId) => {
    setShowWelcome(false);
    if (modeId === 'daily') prepareDailyMatch();
    else if (modeId === 'scout') prepareScoutMatch();
    else if (modeId === 'var') prepareVarMatch();
    else if (modeId === 'cards') prepareCardsMatch();
    else if (modeId === 'endless') prepareEndlessMatch();
  };

  const handleWelcomePatchNotes = () => {
    setShowWelcome(false);
    setShowWhatsNew(true);
  };

  const fallbackCopy = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => {
          setCopyFeedback('copied');
          setTimeout(() => setCopyFeedback(null), 2500);
        })
        .catch(() => {
          setCopyFeedback('failed');
          setTimeout(() => setCopyFeedback(null), 3000);
        });
    } else {
      setCopyFeedback('failed');
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const handleShareResult = async () => {
    sound.playBeep();
    const fixtureNumber = currentDayNum + 1;

    let shareText = '';

    if (gameMode === 'scout') {
      const score = scoutSaveData.todayScore || 0;
      const status = scoutSaveData.todayResult;
      const hintsUsed = (scoutSaveData.todayHintIndex ?? 0) + 1;
      const guesses = scoutSaveData.todayGuessHistory || [];

      const getRank = (s, res) => {
        if (res === 'lost' || s === 0) return 'TACTICAL FRAUD 🔴';
        if (s === 6000) return 'CHIEF VISIONARY 🟣';
        if (s >= 4800) return 'HEAD OF RECRUITMENT 🔵';
        if (s >= 3200) return 'FIRST-TEAM SCOUT 🟢';
        return 'ACADEMY OBSERVER 🟠';
      };

      const guessTrack = guesses.length > 0
        ? guesses.map((g) => (g.toLowerCase() === todaysScoutMission.targetPlayer.toLowerCase() ? '✅' : '❌')).join('')
        : '🏳️';

      shareText = [
        `🕵️‍♂️ TOP BINS • PROJECT: SCOUT`,
        `📁 Dossier #${fixtureNumber}`,
        `🏅 ${getRank(score, status)}`,
        `💰 Budget: ${score.toLocaleString()} / 6,000`,
        `🔎 Intel Used: ${hintsUsed}/8`,
        `🎯 Attempts: ${guessTrack}`,
        ``,
        `Play today: topbins.app`
      ].join('\n');
    } else {
      const tierEmojis = { topBins: '🟢', worldie: '🔵', hollywoodBall: '🟣', throughBall: '🟡', tapIn: '⚪', groan: '🔴' };
      const lines = history.map((kick, i) => {
        const emoji = tierEmojis[kick.tierKey] || '🔴';
        const pts = (gameMode === 'endless' || gameMode === 'var') ? `${kick.meters}pts`.padStart(6, ' ') : `${kick.meters}m`.padStart(3, ' ');
        return `${i + 1}. ${emoji} ${pts}`;
      });

      const modeTitle = gameMode === 'cards' ? '2-Card Sudden Death' : gameMode === 'var' ? `VAR Room • Day ${fixtureNumber}` : gameMode === 'endless' ? 'Press Conference (Endless)' : `Fixture ${fixtureNumber}`;
      const scoreTitle = (gameMode === 'endless' || gameMode === 'var') ? `Accuracy Score: ${totalDistance} PTS` : `Total Distance: ${totalDistance}m`;

      shareText = [`⚽ TOP BINS ARCADE • ${modeTitle}`, `🏆 ${scoreTitle}`, ``, ...lines, ``, `Play today: topbins.app`].join('\n');
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Top Bins Arcade',
          text: shareText,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          fallbackCopy(shareText);
        }
      }
    } else {
      fallbackCopy(shareText);
    }
  };

  const getShareButtonLabel = (defaultLabel) => {
    if (copyFeedback === 'copied') return 'COPIED TO CLIPBOARD! ✅';
    if (copyFeedback === 'failed') return 'COPY FAILED — SCREENSHOT INSTEAD ⚠️';
    return defaultLabel;
  };

  const handleLeaveMidGame = () => {
    const isSavedMode = gameMode === 'daily' || gameMode === 'var' || gameMode === 'scout';
    const confirmMsg = isSavedMode
      ? 'Return to menu? Your progress is saved.'
      : 'Return to menu? Your current run will end.';
    if (window.confirm(confirmMsg)) {
      goToMenu();
    }
  };

  const handleResetSave = () => {
    try {
      localStorage.removeItem('topBinsSave');
      localStorage.removeItem('topBinsVarSave');
      localStorage.removeItem('topBinsScoutSave');
      localStorage.removeItem('topBinsScoutInProgress');
      localStorage.removeItem('hasSeenWelcomeV2');
    } catch (e) {
      console.warn('Could not clear storage:', e);
    }
    window.location.reload();
  };

  const isTimeCritical = timeLeft <= 6 && readCountdown === 0;
  const isEndless = gameMode === 'endless';

  const cabinetBg = gameMode === 'scout' ? 'bg-[#0e0512]' : isEndless ? 'bg-[#04080e]' : gameMode === 'var' ? 'bg-black' : 'bg-[#050b07]';
  const cabinetFrame = gameMode === 'scout' ? 'bg-[#1a0a1f] border-4 border-[#6b21a8]' : isEndless ? 'bg-[#091320] border-4 border-[#243b55]' : gameMode === 'var' ? 'bg-neutral-900 border-4 border-yellow-900' : 'bg-[#0a180e] border-4 border-[#1e4a2b]';
  const headerBorder = gameMode === 'scout' ? 'border-[#6b21a8]' : isEndless ? 'border-[#243b55]' : gameMode === 'var' ? 'border-yellow-900' : 'border-[#1e4a2b]';
  const headerText = gameMode === 'scout' ? 'text-purple-400' : isEndless ? 'text-blue-400' : gameMode === 'var' ? 'text-yellow-500' : 'text-green-400';

  return (
    <div onClick={() => sound.init()} className={`min-h-[100dvh] ${cabinetBg} text-gray-100 flex flex-col justify-between items-center p-2 sm:p-4 select-none transition-colors duration-500`}>
      <main className={`w-full max-w-md flex-1 flex flex-col justify-between ${cabinetFrame} rounded-2xl p-3 shadow-2xl transition-colors duration-500`}>

        <header className={`flex justify-between items-center border-b-2 ${headerBorder} pb-2 mb-2`}>
          <div>
            <span className={`text-[10px] ${headerText} tracking-widest uppercase block font-bold mb-0.5`}>
              {gameState === 'playing' || (gameState === 'finished' && gameMode === 'scout')
                ? gameMode === 'daily'
                  ? `FIXTURE ${fixtureIndex + 1}/${totalFixtures}`
                  : gameMode === 'var'
                  ? `REVIEW ${fixtureIndex + 1}/${totalFixtures}`
                  : gameMode === 'scout'
                  ? 'CONFIDENTIAL DOSSIER'
                  : `ROUND ${fixtureIndex + 1}`
                : 'ARCADE CAB'}
            </span>
            <h1 className="text-sm font-black tracking-wider text-yellow-400 uppercase drop-shadow">⚽ TOP BINS</h1>
          </div>
          <div className="text-right flex flex-col justify-center">
            <span className="text-[10px] text-gray-400 uppercase tracking-widest block font-bold mb-0.5">{gameMode === 'scout' ? 'BUDGET' : isEndless ? 'APPROVAL' : gameMode === 'var' ? 'ACCURACY' : 'DISTANCE'}</span>
            <span className={`text-base font-black ${headerText} font-mono leading-none`}>{gameMode === 'scout' ? '???' : isEndless || gameMode === 'var' ? `${totalDistance} PTS` : `${totalDistance}m`}</span>
          </div>
        </header>

        {gameState === 'menu' && (
          <MainMenu
            onStartDaily={prepareDailyMatch} onStartCards={prepareCardsMatch} onStartEndless={prepareEndlessMatch} onStartVar={prepareVarMatch}
            hasPlayedToday={hasPlayedToday} viewTodaysResults={viewTodaysResults} stats={stats}
            varStats={varStats} hasPlayedVarToday={hasPlayedVarToday} viewTodaysVarResults={viewTodaysVarResults}
            onStartScout={prepareScoutMatch} hasPlayedScoutToday={hasPlayedScoutToday} viewTodaysScoutResults={viewTodaysScoutResults}
            onViewLeaderboard={() => { sound.playBeep(); setLeaderboardTab('endless'); setShowLeaderboard(true); }}
            onOpenWelcome={() => setShowWelcome(true)}
            showWhatsNew={showWhatsNew}
            onOpenWhatsNew={() => setShowWhatsNew(true)}
            onCloseWhatsNew={() => setShowWhatsNew(false)}
          />
        )}

        {gameState === 'staging' && (
          <div className="flex-1 flex flex-col justify-between py-1 select-none animate-fade-in">
            <div className={`${gameMode === 'scout' ? 'bg-[#2a0e33] border-[#6b21a8]' : isEndless ? 'bg-[#102238] border-[#243b55]' : gameMode === 'var' ? 'bg-neutral-950 border-yellow-900/50' : 'bg-[#0e2415] border-[#1e4a2b]'} border-2 rounded p-3 text-center mb-3 shadow-inner`}>
              <span className="text-xs text-yellow-400 uppercase tracking-widest block mb-1.5 font-bold">
                {gameMode === 'daily' && 'MATCHDAY CONFIRMATION'}
                {gameMode === 'cards' && '🟨🟥 2-CARD SUDDEN DEATH'}
                {gameMode === 'endless' && '🎙️ PRESS CONFERENCE SURVIVAL'}
                {gameMode === 'var' && '📺 VAR ROOM - OFFICIATING CHECK'}
                {gameMode === 'scout' && '🕵️‍♂️ DOSSIER RECEIVED'}
              </span>
              <h2 className="text-sm text-white leading-relaxed font-medium">
                {gameMode === 'daily' && 'FIXTURE 1 READY • 7 ROUNDS • 20s SHOT CLOCK'}
                {gameMode === 'cards' && '3 STRIKES & YOU ARE SENT OFF • 1 VAR LIFELINE'}
                {gameMode === 'endless' && 'SHRINKING TIMER • 15 PTS PER ANSWER • SURVIVE'}
                {gameMode === 'var' && 'DAILY 5 REVIEWS • UNSCRAMBLE THE NAME • BEAT THE SHOT CLOCK'}
                {gameMode === 'scout' && 'DAILY MISSION • REVEAL INTEL • IDENTIFY THE TARGET'}
              </h2>
            </div>

            {gameMode === 'scout' ? (
              <div className="relative w-full flex-1 min-h-[250px] bg-[#d9cda5] rounded-xl border-4 border-purple-900 shadow-inner overflow-hidden flex flex-col justify-center items-center p-4 select-none">
                <div className="text-5xl mb-3 drop-shadow">📁</div>
                <h3 className="text-purple-900 text-sm font-black uppercase tracking-wider mb-2">CLASSIFIED FILE</h3>
                <p className="text-purple-950 text-xs leading-relaxed max-w-[280px] text-center font-bold">
                  Identify today's mystery target using as few hints as possible. Your department budget is 6,000 pts. Do not fail.
                </p>
              </div>
            ) : gameMode === 'var' ? (
              <div className="relative w-full flex-1 min-h-[250px] bg-black rounded-xl border-4 border-neutral-800 shadow-inner overflow-hidden flex flex-col justify-between p-3 select-none font-mono">
                <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.3)_50%)] bg-[length:100%_4px] z-20 opacity-50"></div>
                <div className="flex justify-between items-center bg-neutral-950 border-b border-yellow-900/50 rounded px-3 py-2 text-[10px] text-gray-300 z-10">
                  <span className="text-red-500 font-bold flex items-center gap-1.5 text-xs"><div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" /> REC</span>
                  <button onClick={() => { sound.playBeep(); setShowHowToPlay(true); }} className="relative z-50 pointer-events-auto bg-neutral-900 text-yellow-500 px-2 py-1 rounded cursor-pointer hover:bg-neutral-800 transition-colors border border-yellow-700/50 font-bold uppercase">HOW TO PLAY [?]</button>
                </div>
                <div className="relative flex-1 flex flex-col items-center justify-center bg-black my-2 p-3 text-center z-10">
                  <div className="text-4xl mb-3 text-yellow-500">📺</div>
                  <h3 className="text-yellow-400 text-sm font-black uppercase tracking-wider mb-2">VAR REVIEW BOOTH</h3>
                  <p className="text-gray-400 text-xs leading-relaxed max-w-[260px]">Unscramble the players name before the review concludes! Watch out for visual glitches.</p>
                </div>
              </div>
            ) : isEndless ? (
              <div className="relative w-full flex-1 min-h-[250px] bg-[#0c1624] rounded-xl border-4 border-[#243b55] shadow-inner overflow-hidden flex flex-col justify-between p-3 select-none scanlines pixelated">
                <div className="flex justify-between items-center bg-[#060b12] border border-[#243b55] rounded px-3 py-2 text-[10px] text-gray-300">
                  <span className="text-red-500 font-bold text-xs">🔴 PRESS ROOM STAGING</span>
                  <button onClick={() => { sound.playBeep(); setShowHowToPlay(true); }} className="relative z-50 pointer-events-auto bg-[#102238] text-yellow-400 px-2 py-1 rounded animate-pulse cursor-pointer hover:bg-slate-800 transition-colors border border-slate-700 font-bold uppercase">HOW TO PLAY [?]</button>
                </div>
                <div className="relative flex-1 flex flex-col items-center justify-center bg-[#102238] rounded border border-[#1b3656] my-2 p-3 text-center">
                  <div className="text-4xl mb-3">🎙️</div>
                  <h3 className="text-yellow-400 text-sm font-black uppercase tracking-wider mb-2">PRESS CONFERENCE MODE</h3>
                  <p className="text-gray-300 text-xs leading-relaxed max-w-[280px]">You are in the hot seat. Answer rapid-fire football trivia into the studio microphones before the shrinking clock runs out!</p>
                </div>
                <div className="bg-[#060b12] border border-[#243b55] rounded p-2 text-center text-[10px] font-bold text-gray-400">PRESS KICK OFF TO FACE THE REPORTERS</div>
              </div>
            ) : (
              <div className="relative w-full flex-1 min-h-[250px] bg-[#0c2415] rounded-xl border-4 border-[#25613a] shadow-inner overflow-hidden flex select-none scanlines pixelated">
                <PixelCrowdSide side="left" excitement="medium" />
                <div className="relative flex-1 h-full flex flex-col justify-between overflow-hidden bg-[#143e23]">
                  <div className="relative z-20 w-full bg-[#0a190e] border-b-2 border-[#1c4d2c]">
                    <PixelCrowdTop excitement="medium" />
                    <div className="w-full bg-yellow-400 text-black text-[10px] py-1 px-3 flex justify-between items-center font-bold tracking-widest uppercase">
                      <span>TOP BINS ARENA</span>
                      <button onClick={() => { sound.playBeep(); setShowHowToPlay(true); }} className="relative z-50 pointer-events-auto bg-black text-yellow-400 px-2 py-0.5 rounded animate-pulse cursor-pointer hover:bg-gray-900 transition-colors">HOW TO PLAY [?]</button>
                    </div>
                  </div>
                  <div className="relative flex-1 flex flex-col justify-end items-center pb-8 pitch-stripes">
                    <div className="relative z-10 flex items-center justify-center">
                      <div className="mr-8 scale-125"><PixelStriker isKicking={false} /></div>
                      <div className="scale-125"><PixelBall size={20} /></div>
                    </div>
                  </div>
                </div>
                <PixelCrowdSide side="right" excitement="medium" />
              </div>
            )}

            <div className="mt-4 space-y-3">
              <button type="button" onClick={gameMode === 'scout' ? startScoutMatch : startDailyMatch} className={`w-full ${gameMode === 'scout' ? 'bg-purple-700 hover:bg-purple-600' : gameMode === 'var' ? 'bg-yellow-500 hover:bg-yellow-400' : 'bg-green-500 hover:bg-green-400'} active:scale-95 text-white font-black py-3 rounded text-sm tracking-wider uppercase transition-all shadow-lg cursor-pointer animate-pulse`}>
                {gameMode === 'scout' ? 'OPEN DOSSIER ➔' : gameMode === 'var' ? 'START REVIEW ➔' : 'KICK OFF ➔'}
              </button>
              <button type="button" onClick={goToMenu} className="w-full bg-gray-800 hover:bg-gray-700 active:scale-95 text-gray-200 font-bold py-2.5 rounded text-xs tracking-wider uppercase transition-all cursor-pointer">
                BACK TO MENU 🏠
              </button>
            </div>
          </div>
        )}

        {gameState === 'playing' && (
          <div className="flex-1 flex flex-col justify-between">
            {gameMode !== 'var' && gameMode !== 'scout' && (
              <div className={`mb-2 ${isEndless ? 'bg-[#04080e] border-[#243b55]' : 'bg-[#050a07] border-[#1e4a2b]'} p-2 rounded border shadow-[inset_0_0_8px_rgba(0,0,0,0.8)]`}>
                <div className="flex justify-between items-center text-[10px] sm:text-xs tracking-widest mb-1.5 font-mono px-1">
                  <span className={isTimeCritical ? 'text-red-500 animate-pulse font-black drop-shadow-[0_0_3px_rgba(239,68,68,0.8)]' : isEndless ? 'text-blue-400 font-bold' : 'text-green-400 font-bold'}>{readCountdown > 0 ? `PREVIEWING (${readCountdown}s)` : `SHOT CLOCK: ${timeLeft}s`}</span>
                  <span className="text-gray-500 font-bold">{gameMode === 'cards' ? 'SUDDEN DEATH' : isEndless ? `HOT SEAT (${totalTime}s)` : 'NO CHEATS'}</span>
                </div>
                <div className={`w-full ${isEndless ? 'bg-[#091320]' : 'bg-[#0a180e]'} rounded h-3 overflow-hidden relative`}>
                  <div className={`h-full transition-all duration-1000 ease-linear flex justify-end ${readCountdown > 0 ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]' : isTimeCritical ? 'bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]' : isEndless ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]'}`} style={{ width: readCountdown > 0 ? '100%' : `${(timeLeft / totalTime) * 100}%` }}>
                    <div className="w-1 h-full bg-white/40" />
                  </div>
                </div>
              </div>
            )}

            {gameMode !== 'var' && gameMode !== 'scout' && (
              <div className={`${isEndless ? 'bg-[#102238] border-[#243b55]' : 'bg-[#0e2415] border-[#1e4a2b]'} border-2 rounded p-3 text-center mb-2 shadow-inner`}>
                <span className={`text-[10px] ${isEndless ? 'text-blue-300' : 'text-emerald-400'} uppercase tracking-widest block mb-1.5 font-bold`}>{currentQuestion.title}</span>
                <h2 className="text-xs sm:text-sm text-white leading-relaxed">{currentQuestion.prompt}</h2>
              </div>
            )}

            {gameMode !== 'endless' && gameMode !== 'var' && gameMode !== 'scout' && Array.isArray(currentQuestion.options) && currentQuestion.options.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-2">
                {currentQuestion.options.map((opt, idx) => (
                  <button key={idx} type="button" disabled={isInputLocked} onClick={() => { sound.playBeep(); shoot(opt, true); }} className="bg-[#0b1f13] hover:bg-[#153522] active:scale-95 border border-[#1e4a2b] hover:border-yellow-400/80 text-yellow-300 font-mono text-[10px] sm:text-xs p-2.5 rounded uppercase tracking-wider transition-all shadow cursor-pointer disabled:opacity-50">{opt}</button>
                ))}
              </div>
            )}

            {gameMode === 'scout' ? (
              <ProjectScout mission={todaysScoutMission} allPlayers={allPlayersList} onMissionComplete={finishScoutMission} />
            ) : gameMode === 'var' ? (
              <VarRoom currentQuestion={currentQuestion} timeLeft={timeLeft} totalTime={totalTime} readCountdown={readCountdown} currentKickResult={currentKickResult} invalidAttempt={invalidAttempt} isProcessingVar={isProcessingVar} />
            ) : isEndless ? (
              <PressConference currentQuestion={currentQuestion} isInputLocked={isInputLocked} shoot={shoot} timeLeft={timeLeft} totalTime={totalTime} readCountdown={readCountdown} currentKickResult={currentKickResult} />
            ) : (
              <ArcadePitch currentKickResult={currentKickResult} nextFixture={nextFixture} readCountdown={readCountdown} gameMode={gameMode} strikes={strikes} varAvailable={varAvailable} cardEvent={cardEvent} onTriggerVar={triggerVarChallenge} />
            )}

            {invalidAttempt && gameMode !== 'var' && gameMode !== 'scout' && (
              <div className="h-8 flex items-center justify-center my-2">
                <div className="bg-red-950 border border-red-600 px-4 py-1.5 rounded text-center animate-shake">
                  <span className="text-[10px] text-red-400 tracking-wider uppercase font-bold">⚠️ {invalidAttempt.reason} TRY AGAIN!</span>
                </div>
              </div>
            )}

            {pendingAutocorrect && gameMode !== 'scout' && (
              <div className="bg-blue-950 border-2 border-blue-400 p-3 rounded mb-2 text-center animate-bounce shadow-xl">
                <span className="text-[10px] text-blue-300 block uppercase tracking-wider mb-1.5 font-bold">🔍 DID YOU MEAN THIS PLAYER?</span>
                <div className="text-xs sm:text-sm text-yellow-300 font-black tracking-wide uppercase mb-3">{pendingAutocorrect.matchedAnswer.name}</div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => shoot(pendingAutocorrect.matchedAnswer.name, true)} className="flex-1 bg-green-600 hover:bg-green-500 text-black font-black py-2 rounded text-[10px] uppercase tracking-wider cursor-pointer">CONFIRM [ENTER] ✅</button>
                  <button type="button" onClick={cancelAutocorrect} className="flex-1 bg-red-950 hover:bg-red-900 text-red-300 border border-red-600 font-bold py-2 rounded text-[10px] uppercase tracking-wider cursor-pointer">CANCEL [ESC] ❌</button>
                </div>
              </div>
            )}

            {currentKickResult && gameMode === 'var' ? (
              <button type="button" onClick={nextFixture} className="w-full bg-yellow-500 hover:bg-yellow-400 active:translate-y-1 active:border-b-0 border-b-4 border-yellow-700 text-black font-black px-4 py-3.5 rounded text-xs sm:text-sm tracking-widest uppercase transition-all cursor-pointer flex-shrink-0 mt-auto shadow-lg">NEXT REVIEW ➔</button>
            ) : !hasOptions && gameMode !== 'scout' && (
              <form onSubmit={handleShoot} className="flex gap-2 mt-auto pt-2">
                <div className="relative flex-1">
                  <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isEndless ? 'text-blue-400' : gameMode === 'var' ? 'text-yellow-500' : 'text-green-500'} text-xs font-mono animate-pulse`}>{">"}</span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder={isProcessingVar ? 'ANALYZING FOOTAGE...' : readCountdown > 0 ? 'READING...' : cardEvent ? 'REFEREE RULING...' : isEndless ? "SPEAK INTO MIC..." : gameMode === 'var' ? "UNSCRAMBLE..." : "ENTER PLAYER..."}
                    disabled={isInputLocked}
                    autoFocus
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={`w-full ${isEndless ? 'bg-[#04080e] border-[#243b55] text-blue-300 placeholder-blue-900/60 focus:border-blue-400' : gameMode === 'var' ? 'bg-neutral-900 border-yellow-900/50 text-yellow-400 placeholder-yellow-900/60 focus:border-yellow-500' : 'bg-[#050b07] border-[#1e4a2b] text-green-400 placeholder-green-900/60 focus:border-green-400'} border-2 rounded pl-8 pr-3 py-2.5 text-base outline-none uppercase font-mono tracking-widest disabled:opacity-50 transition-all`}
                  />
                </div>

                <button type="submit" disabled={isInputLocked || (!inputName.trim() && !pendingAutocorrect)} className="bg-red-600 hover:bg-red-500 active:bg-red-700 active:border-b-0 active:translate-y-[4px] border-b-4 border-red-800 disabled:bg-gray-800 disabled:border-gray-900 disabled:text-gray-600 text-white font-black px-4 rounded text-[10px] sm:text-xs tracking-widest uppercase transition-all cursor-pointer flex-shrink-0">
                  {isEndless ? 'ANSWER 🎙️' : gameMode === 'var' ? 'REVIEW 📺' : 'STRIKE ⚽'}
                </button>
              </form>
            )}

            <div className="mt-3">
              <button
                type="button"
                onClick={handleLeaveMidGame}
                className="w-full bg-gray-800/80 hover:bg-gray-700 active:scale-95 text-gray-300 font-bold py-2 rounded text-[10px] tracking-wider uppercase transition-all cursor-pointer"
              >
                BACK TO MENU 🏠
              </button>
            </div>
          </div>
        )}

        {gameState === 'finished' && gameMode === 'scout' && (
          <div className="flex-1 flex flex-col justify-between">
            <ProjectScout
              mission={todaysScoutMission}
              allPlayers={[]}
              isReviewMode={true}
              reviewData={{
                score: scoutSaveData.todayScore,
                activeHintIndex: scoutSaveData.todayHintIndex,
                guessesLeft: scoutSaveData.todayGuessesLeft,
                guessHistory: scoutSaveData.todayGuessHistory,
                status: scoutSaveData.todayResult
              }}
            />
            <div className="mt-4 text-center space-y-2.5">
              <div className="mb-1 bg-black/40 border border-purple-900 rounded py-1.5 px-4 inline-block">
                <span className="text-xs text-purple-300 font-mono font-black uppercase">
                  Next dossier in {nextGameTimer}
                </span>
              </div>
              <button
                onClick={handleShareResult}
                className="w-full bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-black py-3 rounded text-xs tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer border border-purple-400"
              >
                <span>{getShareButtonLabel('SHARE SCOUT REPORT 📋')}</span>
              </button>
              <button
                onClick={goToMenu}
                className="w-full bg-gray-800 hover:bg-gray-700 active:scale-95 text-gray-200 font-bold py-3 rounded text-xs tracking-wider uppercase transition-all cursor-pointer"
              >
                MAIN MENU 🏠
              </button>
            </div>
          </div>
        )}

        {gameState === 'finished' && gameMode !== 'scout' && (
          <div className="flex-1 flex flex-col justify-between py-2">
            <div className={`text-center pb-3 border-b-2 ${isEndless ? 'border-[#243b55]' : gameMode === 'var' ? 'border-yellow-900' : 'border-[#1e4a2b]'}`}>
              <div className="text-4xl mb-2">{gameMode === 'cards' && strikes >= 3 ? '🟥' : isEndless ? '🎙️' : gameMode === 'var' ? '📺' : '🏆'}</div>
              <h2 className="text-lg font-black text-yellow-400 tracking-wider uppercase">{gameMode === 'cards' && strikes >= 3 ? 'SENT OFF! GAME OVER' : isEndless ? 'PRESS CONFERENCE CONCLUDED' : gameMode === 'var' ? 'VAR REVIEW CONCLUDED' : 'FULL TIME!'}</h2>
              <div className={`mt-2 text-2xl font-mono font-black ${isEndless ? 'text-blue-400' : gameMode === 'var' ? 'text-yellow-500' : 'text-green-400'}`}>{isEndless || gameMode === 'var' ? `${totalDistance} PTS` : `${totalDistance}m`}</div>

              {(gameMode === 'daily' || gameMode === 'var') && (
                <div className="mt-3 bg-black/40 border border-zinc-700 rounded py-1.5 px-4 inline-block">
                  <span className="text-xs text-yellow-400 font-mono font-black uppercase">
                    Next fixture in {nextGameTimer}
                  </span>
                </div>
              )}
            </div>

            {(gameMode === 'daily' || gameMode === 'var') && (<PercentileBar percent={dailyPercentile} />)}

            <div className="flex-1 overflow-y-auto max-h-[220px] my-3 space-y-2 pr-2">
              {history.map((kick, idx) => {
                const currentFilter = selectedTierFilter[idx] || 'ALL';
                const filteredAnswers = (kick.allAnswers || []).filter((ans) => { if (currentFilter === 'ALL') return true; return ans.tierKey === currentFilter; });
                return (
                  <div key={idx} className={`${isEndless ? 'bg-[#102238] border-[#243b55]' : gameMode === 'var' ? 'bg-neutral-900 border-yellow-900/50' : 'bg-[#0e2415] border-[#1e4a2b]'} border-2 rounded p-3 transition-all`}>
                    <div className="flex justify-between items-center cursor-pointer" onClick={() => { sound.playBeep(); setExpandedIndex(expandedIndex === idx ? null : idx); }}>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-bold">Round {idx + 1}</span>
                        <span className="text-xs text-white font-bold">{kick.player?.name || 'SACKED (0s)'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-black block" style={{ color: kick.tierColor }}>+{kick.meters} {isEndless || gameMode === 'var' ? 'pts' : 'm'}</span>
                        <span className="text-[10px] text-gray-400 uppercase font-bold">{kick.tierName} {expandedIndex === idx ? '▲' : '▼'}</span>
                      </div>
                    </div>

                    {expandedIndex === idx && (
                      <div className={`mt-3 pt-3 border-t ${isEndless ? 'border-[#243b55]' : gameMode === 'var' ? 'border-yellow-900' : 'border-[#1e4a2b]'} text-xs`}>
                        <div className="text-gray-300 mb-3 leading-relaxed">
                          <span className="text-yellow-400 font-bold">Question: </span>
                          {kick.question.prompt || kick.question.hint}
                        </div>

                        <div className="mb-3 flex justify-between items-center bg-black/50 p-2 rounded border border-zinc-800">
                          <span className="text-[10px] text-gray-400 uppercase font-bold">Valid answer missing?</span>
                          <button type="button" disabled={Boolean(reportedIndices[idx])} onClick={() => { reportMissingPostMatch(kick.question.prompt || kick.question.hint, kick.player?.name); setReportedIndices((prev) => ({ ...prev, [idx]: true })); }} className={`text-[10px] font-bold px-2.5 py-1 rounded uppercase cursor-pointer ${reportedIndices[idx] ? 'bg-emerald-900 text-emerald-300' : 'bg-red-950 hover:bg-red-900 text-red-300 border border-red-700'}`}>{reportedIndices[idx] ? 'LOGGED FOR REVIEW ✅' : '🚩 REPORT MISSING ANSWER'}</button>
                        </div>

                        {gameMode !== 'var' && gameMode !== 'endless' ? (
                          <div className="flex items-center gap-2 mb-2">
                            <label className="text-[10px] text-gray-400 uppercase font-bold">Filter Tier:</label>
                            <select value={currentFilter} onChange={(e) => { sound.playBeep(); setSelectedTierFilter((prev) => ({ ...prev, [idx]: e.target.value })); }} className="bg-black/70 border border-[#2b6d43] text-white text-[10px] p-1.5 rounded font-mono outline-none cursor-pointer">
                              <option value="ALL">ALL ANSWERS ({kick.allAnswers?.length || 0})</option>
                              <option value="topBins">🔥 TOP BINS (81-100m)</option>
                              <option value="worldie">⚡ WORLDIE (61-80m)</option>
                              <option value="hollywoodBall">🎯 HOLLYWOOD (41-60m)</option>
                              <option value="throughBall">👟 THROUGH BALL (21-40m)</option>
                              <option value="tapIn">🥱 TAP-IN (1-20m)</option>
                            </select>
                          </div>
                        ) : (
                          <div className="text-[10px] text-gray-400 uppercase font-bold mb-1.5">
                            Accepted Answers:
                          </div>
                        )}

                        <div className={`space-y-1.5 max-h-[160px] overflow-y-auto pr-2 bg-black/40 p-2 rounded border ${isEndless ? 'border-[#243b55]' : gameMode === 'var' ? 'border-yellow-900' : 'border-[#1e4a2b]'}`}>
                          {filteredAnswers.length > 0 ? (filteredAnswers.map((ans) => (
                            <div key={ans.id || ans.name} className="flex justify-between items-center py-1 border-b border-gray-800/60 last:border-0">
                              <span className="text-gray-200 text-[10px] font-bold">{ans.name}</span>
                              <span className="font-mono font-bold text-[10px]" style={{ color: ans.tierColor }}>+{ans.meters}{gameMode === 'var' || isEndless ? 'pts' : 'm'}</span>
                            </div>
                          ))) : (
                            <div className="text-[10px] text-gray-500 py-2 text-center font-bold">No players found in this tier.</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5 mt-3">
              <button onClick={handleShareResult} className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-black py-2.5 rounded text-[10px] sm:text-xs tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer">
                <span>{getShareButtonLabel('SHARE MATCH RESULT 📋')}</span>
              </button>
              {(gameMode === 'endless' || gameMode === 'cards') && totalDistance > 0 && (
                <button onClick={() => { sound.playBeep(); setLeaderboardTab(gameMode); setShowLeaderboard(true); }} className="w-full bg-yellow-500 hover:bg-yellow-400 active:scale-95 text-black font-black py-2.5 rounded text-[10px] sm:text-xs tracking-wider uppercase transition-all shadow-md cursor-pointer border border-yellow-300">🏆 SUBMIT / VIEW LEADERBOARD</button>
              )}
              {gameMode !== 'daily' && gameMode !== 'var' && (
                <button onClick={gameMode === 'cards' ? prepareCardsMatch : prepareEndlessMatch} className="w-full bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-black py-2.5 rounded text-[10px] sm:text-xs tracking-wider uppercase transition-all shadow-md cursor-pointer border border-purple-400">PLAY AGAIN 🔄</button>
              )}
              <button onClick={goToMenu} className="w-full bg-gray-800 hover:bg-gray-700 active:scale-95 text-gray-200 font-bold py-2.5 rounded text-[10px] sm:text-xs tracking-wider uppercase transition-all cursor-pointer">
                MAIN MENU 🏠
              </button>
            </div>
          </div>
        )}
      </main>

      {hardcoreTransitionEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-xs bg-zinc-950 border-4 border-red-600 rounded-2xl p-5 text-center shadow-2xl animate-pulse">
            <div className="text-xs font-black text-red-500 uppercase tracking-widest mb-1">
              {hardcoreTransitionEvent.title}
            </div>
            <div className="text-base font-black text-yellow-400 uppercase tracking-wider mb-3">
              {hardcoreTransitionEvent.subtitle}
            </div>
            <p className="text-xs text-gray-200 leading-relaxed font-medium">
              {hardcoreTransitionEvent.description}
            </p>
          </div>
        </div>
      )}

      {showWelcome && (
        <WelcomeModal
          onPlay={handleWelcomePlay}
          onOpenPatchNotes={handleWelcomePatchNotes}
          onClose={() => setShowWelcome(false)}
          playedToday={{
            daily: hasPlayedToday,
            scout: hasPlayedScoutToday,
            var: hasPlayedVarToday,
          }}
        />
      )}

      {showLeaderboard && (<LeaderboardModal finalScore={totalDistance} gameMode={leaderboardTab} onClose={() => setShowLeaderboard(false)} />)}
      {showHowToPlay && (<HowToPlayModal gameMode={gameMode} onClose={() => setShowHowToPlay(false)} />)}

      <footer className="text-[10px] text-gray-500 mt-4 mb-2 flex flex-col items-center gap-2 uppercase tracking-widest font-bold">
        <span>TOP BINS • RETRO FOOTBALL ARCADE</span>
        {isDevMode && (<button onClick={handleResetSave} className="text-red-500 border border-red-900 bg-red-950/30 px-3 py-1.5 rounded hover:bg-red-900/50 transition-colors cursor-pointer mt-1">[DEV] Reset Save Data</button>)}
      </footer>
      <Analytics />
    </div>
  );
}