import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  GameTitle,
  MatchMode,
  PublicProfile,
  UserPrivateProfile,
  VALIDATION_LIMITS,
  isSuperAdminEmail,
  sanitizeString,
} from './esports';

export interface ProfileFormPayload {
  displayName: string;
  ign: string;
  freeFireUid: string;
  preferredGame: GameTitle;
  preferredMode: MatchMode;
  squadName: string;
  phone: string;
}

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  profile: UserPrivateProfile | null;
  publicProfile: PublicProfile | null;
  profileLoading: boolean;
  isSuperAdmin: boolean;
  isAccountSuspended: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<{ verificationSent: boolean }>;
  resendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  savePlayerProfile: (payload: ProfileFormPayload) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserPrivateProfile | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Strictly owner-only verified Super Admin allowlist (never client-assignable)
  const isSuperAdmin =
    Boolean(user?.emailVerified) && isSuperAdminEmail(user?.email);
  const isAccountSuspended = profile?.accountStatus === 'suspended';

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setProfile(null);
      setPublicProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    let active = true;

    const userPath = `users/${user.uid}`;
    const pubPath = `public_profiles/${user.uid}`;

    const unsubUser = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (!active) return;
        setProfile(snap.exists() ? (snap.data() as UserPrivateProfile) : null);
        setProfileLoading(false);
      },
      (err) => {
        if (active) handleFirestoreError(err, OperationType.GET, userPath);
      }
    );

    const unsubPub = onSnapshot(
      doc(db, 'public_profiles', user.uid),
      (snap) => {
        if (!active) return;
        setPublicProfile(snap.exists() ? (snap.data() as PublicProfile) : null);
      },
      (err) => {
        if (active) handleFirestoreError(err, OperationType.GET, pubPath);
      }
    );

    return () => {
      active = false;
      unsubUser();
      unsubPub();
    };
  }, [user]);

  const signInWithGoogle = async () => {
    if (Capacitor.isNativePlatform()) {
      await GoogleSignIn.initialize({
        clientId: '778851880881-m11e3ur2v2m5f0aktels77bt2r5q8hc4.apps.googleusercontent.com',
      });

      const result = await GoogleSignIn.signIn();

      if (!result.idToken) {
        throw new Error('Google ID token not received.');
      }

      const credential = GoogleAuthProvider.credential(result.idToken);
      await signInWithCredential(auth, credential);
    } else {
      await signInWithPopup(auth, googleProvider);
    }

    setAuthModalOpen(false);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user);
    }
    setAuthModalOpen(false);
  };

  const registerWithEmail = async (email: string, password: string, displayName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = sanitizeString(displayName, VALIDATION_LIMITS.displayNameMax) || 'Player';
    await updateProfile(cred.user, { displayName: cleanName });
    await sendEmailVerification(cred.user);
    return { verificationSent: true };
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const savePlayerProfile = async (payload: ProfileFormPayload) => {
    if (!user) throw new Error('Please sign in first.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before saving your player profile.');
    }

    const cleanIgn = sanitizeString(payload.ign, VALIDATION_LIMITS.ignMax);
    if (cleanIgn.length < VALIDATION_LIMITS.ignMin) {
      throw new Error(`In-Game Name must be at least ${VALIDATION_LIMITS.ignMin} characters.`);
    }

    const cleanDisplay =
      sanitizeString(payload.displayName, VALIDATION_LIMITS.displayNameMax) ||
      user.displayName ||
      cleanIgn;
    const cleanFf = sanitizeString(payload.freeFireUid, VALIDATION_LIMITS.gameUidMax);
    const cleanSquad = sanitizeString(payload.squadName, VALIDATION_LIMITS.squadNameMax);
    const cleanPhone = sanitizeString(payload.phone, VALIDATION_LIMITS.phoneMax);

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', user.uid);
    const pubRef = doc(db, 'public_profiles', user.uid);
    const now = serverTimestamp();

    const privateData: Record<string, unknown> = {
      uid: user.uid,
      email: sanitizeString(user.email || '', 200),
      displayName: cleanDisplay,
      ign: cleanIgn,
      preferredGame: 'Free Fire MAX',
      preferredMode: payload.preferredMode,
      updatedAt: now,
    };
    if (cleanFf) privateData.freeFireUid = cleanFf;
    if (cleanSquad) privateData.squadName = cleanSquad;
    if (cleanPhone) privateData.phone = cleanPhone;

    if (profile) {
      privateData.createdAt = profile.createdAt;
      batch.update(userRef, privateData);
    } else {
      privateData.createdAt = now;
      batch.set(userRef, privateData);
    }

    const pubUpdate: Record<string, unknown> = {
      ign: cleanIgn,
      preferredGame: 'Free Fire MAX',
      updatedAt: now,
    };
    if (cleanSquad) pubUpdate.squadName = cleanSquad;
    if (cleanFf) pubUpdate.freeFireUid = cleanFf;

    if (publicProfile) {
      batch.update(pubRef, pubUpdate);
    } else {
      batch.set(pubRef, {
        uid: user.uid,
        ign: cleanIgn,
        preferredGame: 'Free Fire MAX',
        ...(cleanSquad ? { squadName: cleanSquad } : {}),
        ...(cleanFf ? { freeFireUid: cleanFf } : {}),
        matchesPlayed: 0,
        wins: 0,
        totalKills: 0,
        totalPoints: 0,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        profile,
        publicProfile,
        profileLoading,
        isSuperAdmin,
        isAccountSuspended,
        authModalOpen,
        setAuthModalOpen,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        signOutUser,
        savePlayerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
