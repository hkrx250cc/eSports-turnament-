import React, { useState } from 'react';
import { AlertCircle, Lock, LogOut, Mail, Shield, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../types/esports';
import { ResilientImage } from './ResilientImage';

export function AdminLoginCard() {
  const { user, isSuperAdmin, signInWithGoogle, signInWithEmail, signOutUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('auth/operation-not-allowed')) {
        setError(
          'Email/Password login is not enabled in Firebase Console yet. Use Continue with Google above.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  // Signed in as a non-admin account
  if (user && !isSuperAdmin) {
    return (
      <section className="bg-white border border-rose-200 rounded-2xl p-8 text-center max-w-lg mx-auto space-y-4">
        <Shield className="w-11 h-11 text-rose-600 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Access Denied — Owner Super Admin Only
        </h2>
        <p className="text-sm text-slate-800 leading-relaxed">
          Signed in as <span className="font-mono text-green-700">{user.email}</span>
          {!user.emailVerified ? ' (unverified email)' : ''}. This dashboard is strictly locked by backend security rules to the authorized Owner Super Admin account(s).
        </p>
        <p className="text-xs text-slate-500">
          Users can never assign themselves Admin privileges.
        </p>
        <button
          type="button"
          onClick={() => signOutUser()}
          className="min-h-[44px] px-5 rounded-xl bg-slate-50 border border-green-200 hover:border-green-600 text-slate-900 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-green-700" />
          Sign Out &amp; Switch Account
        </button>
      </section>
    );
  }

  // Signed out: dedicated Owner Admin Login (NO public registration!)
  return (
    <section className="bg-white border-2 border-green-500 rounded-3xl overflow-hidden max-w-md mx-auto shadow-xl shadow-green-500/15">
      <div className="relative h-48 overflow-hidden bg-emerald-50">
        <img
          src="/assets/aistudio/ae292de1443d98ebe7e79182c1dc0bf7_7d5253b9.jpg"
          alt="Owner Admin Login Sticker"
          className="w-full h-full object-cover object-top select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-green-50 via-white to-black/35" />
        <div className="absolute bottom-3.5 left-5 right-5 flex items-center gap-3">
          <ResilientImage
            src={ASSETS.appLogo}
            alt="Legend's eSports Logo"
            className="w-11 h-11 rounded-xl object-cover border-2 border-green-500 shrink-0 bg-black"
          />
          <div>
            <p className="text-[11px] font-bold tracking-wider text-green-700 uppercase">
              Protected Backend Authorization
            </p>
            <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
              Owner Super Admin Login
            </h2>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5 bg-white">
        <p className="text-xs text-slate-500 leading-relaxed">
          Sign in with your verified Owner email to manage Legend&apos;s eSports. No public admin registration is permitted.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 shadow-md shadow-green-500/20"
        >
          <ShieldCheck className="w-4 h-4" />
          Sign In with Authorized Google Account
        </button>

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <div className="h-px flex-1 bg-emerald-200" />
        <span>or owner email login</span>
        <div className="h-px flex-1 bg-emerald-200" />
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium text-slate-800 mb-1">
            Owner Admin Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.com"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-[#64748B] focus:outline-none focus:border-green-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-800 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-[#64748B] focus:outline-none focus:border-green-500"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[44px] rounded-xl bg-green-50 border border-slate-200 hover:bg-green-600 hover:text-white hover:border-green-600 text-green-700 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Verifying Owner Access...' : 'Sign In as Owner Admin'}
        </button>
      </form>
      </div>
    </section>
  );
}
