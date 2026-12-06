import React from 'react';
import { sound } from '../utils/audio';

const MODES = [
  {
    id: 'daily', icon: '⚽', name: 'Daily Fixture',
    blurb: '7 questions, 20s clock. Rarer answers score more meters. Once a day.',
    border: 'border-emerald-500/60', title: 'text-emerald-400', btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  {
    id: 'scout', icon: '🕵️', name: 'Project: Scout', isNew: true,
    blurb: '1 mystery player/day. 6,000 budget, 8 hints & 3 guesses.',
    border: 'border-purple-500/60', title: 'text-purple-400', btn: 'bg-purple-600 hover:bg-purple-500 text-white',
  },
  {
    id: 'var', icon: '📺', name: 'VAR Room', isNew: true,
    blurb: 'Unscramble the player or club from the ref’s hint. 5 reviews/day.',
    border: 'border-yellow-500/60', title: 'text-yellow-400', btn: 'bg-yellow-500 hover:bg-yellow-400 text-black',
  },
  {
    id: 'cards', icon: '🟨', name: '2-Card Sudden Death',
    blurb: 'Free misses until 150m, then every miss = a card. Timeouts always cost you.',
    border: 'border-red-500/60', title: 'text-red-400', btn: 'bg-red-600 hover:bg-red-500 text-white',
  },
  {
    id: 'endless', icon: '♾️', name: 'Endless Survival',
    blurb: 'Shrinking clock trivia. 15 pts per answer. One miss or timeout ends it.',
    border: 'border-blue-500/60', title: 'text-blue-400', btn: 'bg-blue-600 hover:bg-blue-500 text-white',
  },
];

export default function WelcomeModal({ onPlay, onOpenPatchNotes, onClose, playedToday = {} }) {
  const handlePlay = (id) => { sound.playBeep(); onPlay(id); };
  const handleClose = () => { sound.playBeep(); onClose(); };
  const handlePatchNotes = () => { sound.playBeep(); onOpenPatchNotes(); };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Top Bins"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border-2 border-yellow-500/60 rounded-2xl w-full shadow-2xl text-zinc-200"
        style={{
          maxWidth: '320px',
          maxHeight: '78vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Pinned Header with X Button */}
        <div
          className="flex justify-between items-center gap-2 px-3 py-2.5 border-b border-zinc-800"
          style={{ flexShrink: 0 }}
        >
          <div className="min-w-0">
            <h2 className="text-xs font-black uppercase tracking-wide text-yellow-400 truncate">
              👋 Welcome to Top Bins
            </h2>
            <p className="text-[9px] text-zinc-400 mt-0.5 leading-tight">
              Pick a mode to start or scroll to view all 5:
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="w-7 h-7 flex items-center justify-center text-white bg-red-600 hover:bg-red-500 rounded-lg text-xs font-black transition-colors cursor-pointer"
            style={{ flexShrink: 0 }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Game Modes List */}
        <div
          className="p-2.5 space-y-2"
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {MODES.map((m) => {
            const done = Boolean(playedToday[m.id]);
            return (
              <div key={m.id} className={`bg-black/40 border rounded-lg p-2 ${m.border}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className={`text-[10px] font-black uppercase tracking-wider ${m.title}`}>
                    {m.icon} {m.name}
                    {m.isNew && (
                      <span className="ml-1.5 text-[8px] bg-red-600 text-white px-1 py-0.5 rounded font-bold align-middle">
                        NEW
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[9px] text-zinc-300 mt-1 leading-snug">{m.blurb}</p>
                <button
                  type="button"
                  onClick={() => handlePlay(m.id)}
                  disabled={done}
                  className={`mt-1.5 w-full py-1 text-[9px] font-black uppercase tracking-wider rounded transition-all active:scale-95 ${
                    done ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : `${m.btn} cursor-pointer shadow`
                  }`}
                >
                  {done ? 'DONE TODAY ✓' : 'PLAY ▶'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Pinned Footer */}
        <div
          className="px-3 py-2 border-t border-zinc-800 space-y-1.5"
          style={{ flexShrink: 0 }}
        >
          <button
            type="button"
            onClick={handlePatchNotes}
            className="w-full py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg border border-yellow-600/60 text-yellow-400 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            🚀 Patch Notes
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            Close / Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}