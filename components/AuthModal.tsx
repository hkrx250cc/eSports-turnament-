import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../types/esports';
import { ResilientImage } from './ResilientImage';

const LOGIN_STICKER_SRC =
  '/assets/aistudio/ae292de1443d98ebe7e79182c1dc0bf7_7d5253b9.jpg';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white border-2 border-green-200 rounded-3xl overflow-hidden shadow-md shadow-green-500/12">
        {/* Top Prime Green Login Sticker Hero */}
        <div className="relative h-60 sm:h-64 overflow-hidden bg-[#F8FAFC]">
          <img
            src={LOGIN_STICKER_SRC}
            alt="Legend's eSports Login Sticker"
            className="w-full h-full object-cover object-top select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-green-50 via-white/30 to-black/35" />

          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="absolute top-3.5 right-3.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-black/55 border border-green-200 text-white hover:bg-green-700 hover:text-white transition-colors cursor-pointer shadow-md"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3.5 left-5 right-5 flex items-center gap-3">
            <ResilientImage
              src={ASSETS.appLogo}
              alt="Legend's eSports Logo"
              className="w-12 h-12 rounded-xl object-cover border-2 border-green-500 shrink-0 shadow-md shadow-green-500/12 bg-black"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.2em] text-green-700 uppercase">
                Legend&apos;s eSports
              </p>
              <h2
                id="auth-modal-title"
                className="font-display text-3xl font-extrabold tracking-wide text-white leading-none"
              >
                Player Login
              </h2>
            </div>
          </div>
        </div>

        {/* Obsidian & Neon Prime Green Actions */}
        <div className="p-6 bg-white space-y-4">
          <p className="text-sm text-slate-800 leading-relaxed">
            Sign in with your Google account to join Free Fire MAX tournaments, track rankings, and unlock room IDs.
          </p>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="neon-btn w-full min-h-[52px] flex items-center justify-center gap-3 rounded-xl font-extrabold text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0">
              <GoogleMark />
            </span>
            {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
          </button>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-500 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-green-700 shrink-0" />
            <span>
              Verified Google Sign-In only — fast, secure, and password-free.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
