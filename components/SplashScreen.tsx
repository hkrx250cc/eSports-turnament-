import { useEffect, useState } from 'react';

const LOADING_SCREEN_SRC = '/assets/images/loading_screen_legend_esports.jpg';

export function SplashScreen() {
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 2200);
    const doneTimer = window.setTimeout(() => setDone(true), 2450);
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
      className={`fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden transition-opacity duration-200 cursor-pointer ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src={LOADING_SCREEN_SRC}
        alt="Legend's eSports loading screen"
        className="w-full h-full max-w-[560px] object-contain object-center select-none"
      />
    </div>
  );
}
