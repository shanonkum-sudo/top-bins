import React, { useState } from 'react';
import { PixelBall, PixelCrowdTop } from './PixelSprites';
import { sound } from '../utils/audio';

export default function MainMenu({
  onStartDaily, onStartCards, onStartEndless, onStartVar,
  hasPlayedToday, viewTodaysResults,
  hasPlayedVarToday, viewTodaysVarResults,
  onStartScout, hasPlayedScoutToday, viewTodaysScoutResults,
  stats, varStats, onViewLeaderboard,
  onOpenWelcome, showWhatsNew, onOpenWhatsNew, onCloseWhatsNew
}) {
  const [isPlayingMusic, setIsPlayingMusic] = useState(() => Boolean(sound.isMusicPlaying));
  const [trackName, setTrackName] = useState(() => sound.getTrackName());

  const changeTrack = (dir) => {
    sound.playBeep();
    if (dir > 0) sound.nextTrack(); else sound.prevTrack();
    setTrackName(sound.getTrackName());
  };

  const handleToggleMusic = () => {
    sound.playBeep();
    const isPlaying = sound.toggleLobbyMusic();
    setIsPlayingMusic(isPlaying);
    try {
      localStorage.setItem('topBinsMusicEnabled', String(isPlaying));
    } catch (e) {
      /* ignore */
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 select-none relative">
      <div className="bg-[#0b1f13] border-2 border-[#1e4a2b] rounded-t p-1.5">
        <PixelCrowdTop excitement="medium" />
      </div>

      <div className="text-center my-3 bg-[#08180e] border-2 border-[#1e4a2b] py-4 px-10 rounded shadow-inner relative">
        <button
          onClick={() => { sound.playBeep(); onOpenWelcome(); }}
          className="absolute top-2 left-2 w-8 h-8 bg-zinc-800 hover:bg-zinc-700 text-emerald-400 border border-emerald-500/50 ring-2 ring-emerald-400/20 rounded-full flex items-center justify-center font-black text-sm shadow transition-all cursor-pointer animate-pulse"
          title="Welcome & Game Modes"
        >
          ?
        </button>
        <button
          onClick={() => { sound.playBeep(); onOpenWhatsNew(); }}
          className="absolute top-2 right-2 w-8 h-8 bg-zinc-800 hover:bg-zinc-700 text-yellow-400 border border-yellow-500/50 ring-2 ring-yellow-400/20 rounded-full flex items-center justify-center font-black text-sm shadow transition-all cursor-pointer animate-pulse"
          title="What's New"
        >
          !
        </button>
        <div className="flex justify-center items-center gap-2 mb-1.5">
          <PixelBall size={22} />
          <h1 className="text-2xl sm:text-3xl font-black text-yellow-400 tracking-wider uppercase drop-shadow whitespace-nowrap">
            TOP BINS
          </h1>
          <PixelBall size={22} />
        </div>
        <p className="text-xs text-green-400 tracking-widest uppercase font-bold">
          RETRO FOOTBALL TRIVIA ARCADE
        </p>
      </div>

      <div className="bg-black/60 border border-[#1e4a2b] rounded p-3 mb-3 grid grid-cols-4 gap-1 text-center divide-x divide-[#1e4a2b]">
        <div><div className="text-[11px] text-gray-400 uppercase tracking-widest mb-1 font-bold">Played</div><div className="text-base font-black text-white font-mono">{stats.played}</div></div>
        <div><div className="text-[11px] text-gray-400 uppercase tracking-widest mb-1 font-bold">Streak</div><div className="text-base font-black text-yellow-400 font-mono">{stats.currentStreak}</div></div>
        <div><div className="text-[11px] text-gray-400 uppercase tracking-widest mb-1 font-bold">Max Strk</div><div className="text-base font-black text-white font-mono">{stats.maxStreak}</div></div>
        <div><div className="text-[11px] text-gray-400 uppercase tracking-widest mb-1 font-bold">Total m</div><div className="text-base font-black text-green-400 font-mono">{stats.totalDist}</div></div>
      </div>

      <div className="flex items-center gap-1.5 bg-black/50 border border-[#1e4a2b] p-2 rounded mb-3">
        <button type="button" onClick={() => changeTrack(-1)} aria-label="Previous song" title="Previous song" className="w-8 h-8 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-emerald-400 border border-[#1e4a2b] rounded flex items-center justify-center font-black text-xs transition-all cursor-pointer">◀</button>
        <div className="flex-1 min-w-0 text-center text-xs text-gray-200 font-bold truncate"><span>🕹️ </span><span>{trackName}</span></div>
        <button type="button" onClick={() => changeTrack(1)} aria-label="Next song" title="Next song" className="w-8 h-8 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-emerald-400 border border-[#1e4a2b] rounded flex items-center justify-center font-black text-xs transition-all cursor-pointer">▶</button>
        <button type="button" onClick={handleToggleMusic} className={`shrink-0 w-[78px] text-xs py-1.5 rounded font-bold uppercase transition-all shadow-sm cursor-pointer ${isPlayingMusic ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-yellow-400 text-black hover:bg-yellow-300'}`}>{isPlayingMusic ? 'MUTE 🔇' : 'PLAY 🔊'}</button>
      </div>

      <div className="space-y-2.5 my-auto">

        {/* 1. Main Daily */}
        {hasPlayedToday ? (
          <button onClick={viewTodaysResults} className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black p-3.5 rounded border-2 border-emerald-400 text-left transition-all shadow-lg flex justify-between items-center group cursor-pointer">
            <div>
              <div className="text-sm sm:text-base uppercase tracking-wider flex items-center gap-2"><span>📋</span> VIEW TODAY'S RESULTS</div>
              <div className="text-xs text-emerald-100 font-medium mt-1">Matchday complete! Come back tomorrow.</div>
            </div>
            <span className="text-base group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        ) : (
          <button onClick={onStartDaily} className="w-full bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-black font-black p-3.5 rounded border-2 border-yellow-500 text-left transition-all shadow-lg flex justify-between items-center group cursor-pointer animate-pulse">
            <div>
              <div className="text-sm sm:text-base uppercase tracking-wider flex items-center gap-2"><span>▶</span> DAILY FIXTURE (7 ROUNDS)</div>
              <div className="text-xs text-gray-800 font-medium mt-1">Major competitions • 20s shot clock</div>
            </div>
            <span className="text-base group-hover:translate-x-1 transition-transform">⚽</span>
          </button>
        )}

        {/* 2. Project Scout (Purple) */}
        {hasPlayedScoutToday ? (
          <button onClick={viewTodaysScoutResults} className="w-full bg-[#1b0a1a] hover:bg-[#2b1029] active:scale-95 border-2 border-purple-500/50 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
            <div>
              <div className="text-xs sm:text-sm font-black text-purple-400 uppercase tracking-wider">📁 VIEW SCOUT DOSSIER</div>
              <div className="text-xs text-purple-400/80 mt-1 font-medium">Review your filed report.</div>
            </div>
            <span className="text-base text-purple-400 group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        ) : (
          <button onClick={onStartScout} className="w-full bg-[#110512] hover:bg-[#1f0a21] active:scale-95 border-2 border-purple-600 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-purple-400 uppercase tracking-wider">🕵️‍♂️ PROJECT: SCOUT</span>
                <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded font-bold uppercase animate-pulse">NEW</span>
              </div>
              <div className="text-xs text-gray-300 mt-1 font-medium">Identify the target • Manage your budget</div>
            </div>
            <span className="text-base text-purple-400 group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        )}

        {/* 3. VAR Room */}
        {hasPlayedVarToday ? (
          <button onClick={viewTodaysVarResults} className="w-full bg-[#1a1500] hover:bg-[#261f00] active:scale-95 border-2 border-yellow-600/50 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
            <div>
              <div className="text-xs sm:text-sm font-black text-yellow-500 uppercase tracking-wider">📺 VIEW VAR RESULTS</div>
              <div className="text-xs text-yellow-600 mt-1 font-medium">Daily review complete! Check back tomorrow.</div>
            </div>
            <span className="text-base text-yellow-500 group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        ) : (
          <button onClick={onStartVar} className="w-full bg-[#111111] hover:bg-[#1a1a1a] active:scale-95 border-2 border-yellow-600 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-yellow-500 uppercase tracking-wider">📺 VAR ROOM REVIEW</span>
                <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded font-bold uppercase animate-pulse">NEW</span>
              </div>
              <div className="text-xs text-gray-300 mt-1 font-medium">Unscramble the player • Beat the shot clock</div>
            </div>
            <span className="text-base text-yellow-500 group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        )}

        {/* 4. Cards */}
        <button onClick={onStartCards} className="w-full bg-[#0d2216] hover:bg-[#133220] active:scale-95 border-2 border-red-500/80 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-black text-yellow-400 uppercase tracking-wider">🟨🟥 2-CARD SUDDEN DEATH</span>
            <div className="text-xs text-gray-300 mt-1 font-medium">Warning ➔ Yellow ➔ Red Card • 1 VAR Check</div>
          </div>
          <span className="text-base text-yellow-400 group-hover:translate-x-1 transition-transform">➔</span>
        </button>

        {/* 5. Endless */}
        <button onClick={onStartEndless} className="w-full bg-[#050a14] hover:bg-[#0a1426] active:scale-95 border-2 border-blue-500/80 p-3 rounded text-left transition-all shadow-md flex justify-between items-center group cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-black text-blue-400 uppercase tracking-wider">♾️ ENDLESS SURVIVAL</span>
            <div className="text-xs text-gray-300 mt-1 font-medium">Shrinking timer • 15 pts per goal</div>
          </div>
          <span className="text-base text-blue-400 group-hover:translate-x-1 transition-transform">➔</span>
        </button>

        <button onClick={onViewLeaderboard} className="w-full bg-[#0c1c2e] hover:bg-[#16304d] active:scale-95 border-2 border-blue-500/50 p-3 rounded text-center transition-all shadow-md cursor-pointer mt-2">
          <span className="text-xs sm:text-sm font-black text-blue-300 uppercase tracking-wider">🏆 VIEW LEADERBOARDS</span>
        </button>
      </div>

      <div className="text-center mt-3 pt-3 border-t border-[#1e4a2b]">
        <span className="text-[11px] text-gray-400 uppercase tracking-widest font-bold">• SELECT A GAME MODE TO ENTER STADIUM •</span>
      </div>

      {showWhatsNew && (
        <div
          onClick={onCloseWhatsNew}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-zinc-900 border-2 border-yellow-500/50 rounded-2xl max-w-md w-full p-5 shadow-2xl relative text-zinc-200"
          >
            <div className="flex justify-between items-center mb-4 border-b border-zinc-800 pb-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-yellow-400 uppercase tracking-wide flex items-center gap-2">🚀 What's New</h2>
                <p className="text-xs text-gray-400 tracking-wider uppercase font-bold mt-1">Patch Notes History</p>
              </div>
              <button onClick={onCloseWhatsNew} className="text-zinc-400 hover:text-white text-lg font-bold px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer">✕</button>
            </div>

            <div className="space-y-6 text-sm sm:text-[15px] text-zinc-300 mb-5 max-h-[55vh] overflow-y-auto pr-2">
              <div>
                <h3 className="text-xs text-yellow-400 tracking-wider uppercase font-bold mb-3 border-b border-zinc-800 pb-1.5">Version 1.5 Update — Launch Overhaul</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="text-amber-500 font-bold text-base">🕵️‍♂️</span>
                    <p className="leading-relaxed"><strong className="text-white">Project: Scout Gamemode:</strong> The Scout Gamemode is real! Daily which means one player a day, difficulty ramps up as the week progresses with saturday and sunday offering something special.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-red-500 font-bold text-base">📺</span>
                    <p className="leading-relaxed"><strong className="text-white">VAR Room Gamemode:</strong> The VAR Review mode is a go! Unscramble the players names before the timer runs out, there are hints to help you.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-emerald-400 font-bold text-base">🎨</span>
                    <p className="leading-relaxed"><strong className="text-white">UI & Font Size Overhaul:</strong> Scaled up font sizes across the menus, modals, and match screens so everything reads cleanly on mobile without squinting.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-sky-400 font-bold text-base">⚙️</span>
                    <p className="leading-relaxed"><strong className="text-white">Core Mechanics & Autosave Rework:</strong> Made it so that leaving the game mid run now saves your progress automatically.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-purple-400 font-bold text-base">📦</span>
                    <p className="leading-relaxed"><strong className="text-white">Question Expansion:</strong> Added new questions to the existing pools and improved the variety of topics covered.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-amber-400 font-bold text-base">🎵</span>
                    <p className="leading-relaxed"><strong className="text-white">New Chiptune Track & Soundboard:</strong> I could not stand the music so I added new tracks and made you able to select which track to play while in the lobby.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-yellow-400 font-bold text-base">🏆</span>
                    <p className="leading-relaxed"><strong className="text-white">Full Mode Tracking:</strong> Connected VAR Room and Project: Scout runs to live leaderboards and percentile bars with server-side score guardrails.</p>
                  </div>
                </div>
              </div>

              <div className="opacity-85">
                <h3 className="text-xs text-yellow-400 tracking-wider uppercase font-bold mb-3 border-b border-zinc-800 pb-1.5">Version 1.4 Update</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="text-emerald-400 font-bold text-base">🔋</span>
                    <p className="leading-relaxed"><strong className="text-white">Percentile Battery Bar:</strong> Added a retro battery display on the post-match screen that calculates how your daily score stacks up against the community in real time. Let us hold hands and hope it works lol.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-purple-400 font-bold text-base">📦</span>
                    <p className="leading-relaxed"><strong className="text-white">Massive Content Expansion:</strong> Stocked up questions across all existing modes with bounded lists, trying to eliminate false negatives and ensuring infinite replayability.</p>
                  </div>
                </div>
              </div>

              <div className="opacity-75">
                <h3 className="text-xs text-zinc-500 tracking-wider uppercase font-bold mb-3 border-b border-zinc-800 pb-1.5">Version 1.3 Update</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="text-emerald-400 font-bold text-base">🏆</span>
                    <p className="leading-relaxed"><strong className="text-white">Leaderboard Overhaul:</strong> Reworked Leader board so that it now displays the top 50 players and updates automatically also made it so that you can have 10 character names. I hope it works this time.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-purple-400 font-bold text-base">🎙️</span>
                    <p className="leading-relaxed"><strong className="text-white">Press Conference Expansion:</strong> Updated questions, should be more diverse now and repeats should be rarer.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-blue-400 font-bold text-base">⚡</span>
                    <p className="leading-relaxed"><strong className="text-white">Arcade Loop:</strong> Improved the flow for quick play-again options in non-daily modes.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center mt-5">
              <button onClick={onCloseWhatsNew} className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-black text-sm uppercase tracking-wider rounded-xl transition-all shadow-lg cursor-pointer">CLOSE PATCH NOTES</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}