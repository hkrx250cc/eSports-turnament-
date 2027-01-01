import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../types/esports';
import { ResilientImage } from './ResilientImage';

const LOGIN_STICKER_SRC =
  '/assets/images/legends_esports_logo_1796411919303.jpg';

function GoogleMark() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.27V6.62H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.38l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.6 4.59 1.79l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.11c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('auth/popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing login. Please try again.');
      } else if (msg.includes('auth/popup-blocked')) {
        setError('Browser blocked the Google sign-in popup. Please allow popups and try again.');
      } else if (msg.includes('auth/unauthorized-domain')) {
        setError('This domain is not authorized for Google Sign-In in Firebase Console yet.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black flex flex-col items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full h-full max-w-[560px] flex flex-col items-center justify-center bg-black">

        <img
          src="/assets/images/loading_screen_legend_esports.jpg"
          alt="Legend's eSports"
          className="absolute inset-0 w-full h-full object-contain select-none"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/30" />

        <div className="absolute bottom-[12%] left-5 right-5 z-10 space-y-4">

          <div className="text-center">
            <h2 id="auth-modal-title"
              className="text-3xl font-black tracking-widest text-white">
              LEGEND'S <span className="text-green-400">ESPORTS</span>
            </h2>
            <p className="text-xs tracking-[0.3em] text-green-300 mt-2">
              ENTER THE BATTLE ARENA
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full min-h-[58px] flex items-center justify-center gap-3 rounded-2xl border-2 border-green-400 bg-green-500 text-black font-black text-base shadow-[0_0_30px_rgba(34,197,94,0.5)] active:scale-95 transition-all disabled:opacity-60"
          >
            <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
              <GoogleMark />
            </span>
            {busy ? 'CONNECTING...' : 'LOGIN WITH GOOGLE'}
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/90 border border-red-500 text-sm text-white text-center">
              {error}
            </div>
          )}

          <p className="text-center text-[10px] tracking-widest text-slate-400">
            SECURE PLAYER AUTHENTICATION
          </p>
        </div>
      </div>
    </div>
  );
}
