import { useState, useEffect } from 'react';

export default function VarRoom({
  currentQuestion,
  timeLeft,
  totalTime,
  readCountdown,
  currentKickResult,
  invalidAttempt,
  isProcessingVar, // 🔄 New prop passed in from App.jsx
}) {
  const [isGlitching, setIsGlitching] = useState(false);
  const [displayedHint, setDisplayedHint] = useState('');

  useEffect(() => {
    if (invalidAttempt) {
      setIsGlitching(true);
      const timer = setTimeout(() => setIsGlitching(false), 400);
      return () => clearTimeout(timer);
    }
  }, [invalidAttempt]);

  const isReviewing = readCountdown > 0;
  const isComplete = Boolean(currentKickResult);
  const isSuccess = Boolean(currentKickResult) && currentKickResult.type === 'hit';

  const pct = totalTime > 0 ? Math.max(0, Math.min(100, (timeLeft / totalTime) * 100)) : 0;
  const clockLow = pct <= 25;

  const tierName = (currentKickResult && currentKickResult.tierName) || 'CHECK COMPLETE: GOAL';
  const tierColor = (currentKickResult && currentKickResult.tierColor) || '#facc15';
  const matchedName = currentKickResult && currentKickResult.player && currentKickResult.player.name;
  
  const correctAnswer =
    currentQuestion && currentQuestion.validAnswers && currentQuestion.validAnswers[0]
      ? currentQuestion.validAnswers[0].name
      : '';

  const fullHint = currentQuestion?.hint || '';
  const words = String((currentQuestion && currentQuestion.scrambled) || '???').split(' ');

  useEffect(() => {
    if (isReviewing || isProcessingVar) {
      setDisplayedHint('');
      return;
    }
    if (isComplete) {
      setDisplayedHint(fullHint);
      return;
    }
    
    let currentLength = 0;
    const interval = setInterval(() => {
      if (currentLength <= fullHint.length) {
        setDisplayedHint(fullHint.slice(0, currentLength));
        currentLength++;
      } else {
        clearInterval(interval);
      }
    }, 45); 

    return () => clearInterval(interval);
  }, [fullHint, isReviewing, isComplete, isProcessingVar]);

  return (
    <div className="relative w-full min-h-[340px] bg-black rounded-xl border-4 border-neutral-800 shadow-inner overflow-hidden flex flex-col select-none font-mono">
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.3)_50%)] bg-[length:100%_4px] z-20 opacity-50" />

      <div className="flex justify-between items-center bg-neutral-950 border-b border-yellow-900/50 px-3 py-1.5 text-[10px] z-10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
          <span className="text-red-500 font-bold tracking-widest uppercase">REC</span>
        </div>
        <span className="text-yellow-600 font-bold tracking-wider">CAM 04 - VAR BOOTH</span>
        <span className={`font-bold ${clockLow ? 'text-red-500' : 'text-yellow-400'}`}>{timeLeft}s</span>
      </div>

      <div className="h-1.5 w-full bg-neutral-900 z-10">
        <div
          className={`h-full transition-all duration-1000 ease-linear ${clockLow ? 'bg-red-500' : 'bg-yellow-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div
        className={`relative flex-1 flex flex-col items-center justify-center p-3 text-center z-10 transition-transform ${
          isGlitching ? 'translate-x-1 -translate-y-1 skew-x-2' : ''
        }`}
      >
        {isComplete ? (
          <div
            role="status"
            className="border-2 p-4 rounded bg-black w-full max-w-[300px]"
            style={{
              borderColor: isSuccess ? tierColor : '#dc2626',
              boxShadow: `0 0 20px ${isSuccess ? tierColor : '#dc2626'}66`,
            }}
          >
            <h2
              className={`text-lg sm:text-xl font-black mb-1 uppercase tracking-widest ${isSuccess ? '' : 'text-red-500 animate-pulse'}`}
              style={isSuccess ? { color: tierColor } : undefined}
            >
              {isSuccess ? tierName : 'NO GOAL'}
            </h2>
            {isSuccess ? (
              <>
                <div className="text-xs text-yellow-200 tracking-wider">
                  VALIDATED: {matchedName || correctAnswer}
                </div>
                <div className="mt-2 text-sm font-black" style={{ color: tierColor }}>
                  +{currentKickResult.meters}pts
                </div>
              </>
            ) : (
              <>
                <div className="text-xs text-yellow-200 tracking-wider">DECISION: NOT FOUND / TIMEOUT</div>
                {correctAnswer && (
                  <div className="mt-2 text-xs text-yellow-300 font-black tracking-wider">
                    ANSWER: {correctAnswer}
                  </div>
                )}
              </>
            )}
          </div>
        ) : isProcessingVar ? (
          // 🔄 NEW: High-tension spinning VAR animation while processing
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 border-4 border-yellow-500 rounded-full border-t-transparent animate-spin"></div>
            <div className="text-yellow-400 text-sm tracking-widest font-bold uppercase animate-pulse mt-2">
              VAR CHECK IN PROGRESS...
            </div>
          </div>
        ) : isReviewing ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-20 h-20 flex items-center justify-center border-4 border-red-600 rounded-full text-5xl font-black text-red-500 drop-shadow-[0_0_15px_rgba(220,38,38,0.8)] animate-[pulse_0.5s_ease-in-out_infinite]">
              {readCountdown}
            </div>
            <div className="text-yellow-400 text-sm tracking-widest font-bold uppercase animate-pulse">
              SYNCING FOOTAGE...
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center w-full gap-3">
            <div className="text-[10px] text-yellow-400 uppercase tracking-widest border border-yellow-900 bg-yellow-950/40 px-2 py-1 rounded">
              {(currentQuestion && currentQuestion.title) || 'VAR CHECK'}
            </div>

            <div className="flex flex-col items-center gap-2 w-full">
              {words.map((word, wi) => (
                <div key={wi} className="flex justify-center gap-1 w-full">
                  {word.split('').map((ch, ci) => (
                    <span
                      key={ci}
                      className={`flex-1 min-w-0 max-w-[2rem] h-9 flex items-center justify-center border-2 text-lg font-black transition-colors duration-75 ${
                        isGlitching
                          ? 'border-red-500 text-red-500 drop-shadow-[0_0_8px_rgba(220,38,38,0.8)]'
                          : 'border-yellow-400 text-yellow-300 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]'
                      }`}
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            <div className="text-xs text-yellow-200 italic w-full max-w-[300px] min-h-[40px] bg-neutral-950 p-2 rounded border border-yellow-900/60 text-left flex items-start">
              <span>{displayedHint}</span>
              {!isComplete && (
                <span className="w-1.5 h-3.5 bg-yellow-400 animate-pulse ml-0.5 mt-0.5"></span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-neutral-950 border-t border-yellow-900/50 px-3 py-1 text-[10px] text-yellow-700 flex justify-between z-10 uppercase tracking-widest">
        <span>SYS.VAR.v1.5</span>
        <span className={isProcessingVar ? 'text-yellow-400 font-bold animate-pulse' : isGlitching ? 'text-red-500 font-bold' : ''}>
          {isProcessingVar ? 'STATUS: ANALYZING...' : isGlitching ? 'ERROR: MISMATCH' : 'AWAITING INPUT...'}
        </span>
      </div>
    </div>
  );
}