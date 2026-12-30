import { useEffect, useState } from 'react';
import { Gamepad2, Star, Trophy, Users } from 'lucide-react';
import { ASSETS } from '../types/esports';
import { ResilientImage } from './ResilientImage';

const LOADING_STICKER_SRC =
  '/assets/aistudio/file_00000000fa0481fab27c91e615f49ee1_9b03e9e0.png';

export function SplashScreen() {
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1500);
    const doneTimer = window.setTimeout(() => setDone(true), 1750);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (done) return null;

  return (
    <div
      onClick={() => setDone(true)}
      role="status"
      aria-label="Loading Legend's eSports"
      className={`fixed inset-0 z-50 bg-white flex items-center justify-center overflow-hidden transition-opacity duration-200 cursor-pointer ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed loading sticker artwork framed cleanly on mobile & desktop */}
      <div className="relative w-full h-full sm:max-w-[460px] flex flex-col justify-between overflow-hidden shadow-2xl">
        <img
          src={LOADING_STICKER_SRC}
          alt="Legend's eSports Loading Screen"
          className="absolute inset-0 w-full h-full object-cover object-center select-none"
        />

        {/* Top Legend's eSports brand header overlay */}
        <div className="relative z-10 pt-8 pb-10 px-5 bg-gradient-to-b from-black/95 via-black/80 to-transparent flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-green-400/80 shadow-lg shadow-green-500/25 bg-black mb-2.5">
            <ResilientImage
              src={ASSETS.appLogo}
              alt="Legend's eSports Logo"
              className="w-full h-full object-cover"
              fallbackLabel="LE"
            />
          </div>
          <h1 className="font-display text-4xl sm:text-[42px] font-extrabold tracking-wide text-white leading-none drop-shadow">
            LEGEND&apos;S <span className="text-amber-300">eSPORTS</span>
          </h1>
          <p className="text-[11px] font-bold tracking-[0.22em] text-green-200 uppercase mt-1.5">
            Play · Compete · Win
          </p>
        </div>

        {/* Bottom loading bar & arena highlights (GPU transform only, zero layout reflow) */}
        <div className="relative z-10 pt-14 pb-7 px-5 bg-gradient-to-t from-black via-black/95 to-transparent space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="font-display text-base font-bold italic tracking-widest text-white uppercase">
                Loading Arena...
              </span>
              <span className="font-mono text-xs font-bold text-amber-300 uppercase">
                Ready
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-black/90 border border-green-400/70 p-0.5 overflow-hidden">
              <div className="h-full w-full rounded-full bg-gradient-to-r from-green-500 via-lime-300 to-amber-400 splash-progress-fill" />
            </div>
            <p className="text-[10px] font-semibold tracking-[0.24em] text-zinc-300 text-center uppercase">
              Be A Legend · Tap anywhere to skip
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/15 text-center">
            <div className="flex flex-col items-center gap-1">
              <Trophy className="w-5 h-5 text-amber-300" />
              <span className="text-[9px] font-bold tracking-wider text-zinc-200 uppercase">
                Tournaments
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Users className="w-5 h-5 text-green-300" />
              <span className="text-[9px] font-bold tracking-wider text-zinc-200 uppercase">
                Teams
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Gamepad2 className="w-5 h-5 text-amber-300" />
              <span className="text-[9px] font-bold tracking-wider text-zinc-200 uppercase">
                Battle
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Star className="w-5 h-5 text-green-300" />
              <span className="text-[9px] font-bold tracking-wider text-zinc-200 uppercase">
                Rewards
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
