import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Headphones,
  History,
  Home,
  Lock,
  QrCode,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitWalletRequest, updateWalletUpiId } from '../services/esportsService';
import {
  AppRewardConfig,
  PlayerWallet,
  REFERRAL_REWARD_COINS,
  VALIDATION_LIMITS,
  WalletTransaction,
  formatTimestamp,
  generateReferralCode,
  isValidUpiId,
} from '../types/esports';
import { QrScannerModal, ScannedQrData } from './QrScannerModal';

interface WalletViewProps {
  wallet: PlayerWallet | null;
  transactions: WalletTransaction[];
  rewardConfig: AppRewardConfig;
  initialMode?: 'deposit' | 'withdraw';
  onOpenLegal: () => void;
  onBack?: () => void;
  onGoPlay?: () => void;
  onGoEarn?: () => void;
  onGoAccount?: () => void;
  onGoSupport?: () => void;
  onGoTournament?: () => void;
}

type PayMethod = 'upi' | 'gpay' | 'phonepe';
type TxFilter = 'all' | 'money_added' | 'tournament_reward' | 'referral_bonus' | 'withdrawal_request';

const PAY_METHOD_OPTIONS: { id: PayMethod; label: string; badge: string }[] = [
  { id: 'upi', label: 'UPI / Paytm', badge: 'UPI' },
  { id: 'gpay', label: 'Google Pay', badge: 'G Pay' },
  { id: 'phonepe', label: 'PhonePe', badge: 'Pe' },
];

const ADD_PRESETS = [10, 50, 100, 200, 500, 1000];
const WITHDRAW_PRESETS = [30, 50, 100, 200, 500];

interface ActiveDepositOrder {
  orderId: string;
  idempotencyKey: string;
  amount: number;
  method: PayMethod;
  paymentMode: 'demo' | 'gateway_live';
}

function buildUpiDeepLinks(params: {
  upiId: string;
  amount: number;
  ign: string;
  orderRef: string;
}): { standard: string; phonepe: string; gpay: string } | null {
  const cleanUpi = params.upiId.trim();
  const safeAmount = Math.round(Number(params.amount));
  if (!isValidUpiId(cleanUpi) || !Number.isFinite(safeAmount) || safeAmount < 1) {
    return null;
  }
  const cleanIgn = params.ign.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'Player';
  const cleanRef = params.orderRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'ORDER';
  const query = `pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(
    "Legend's eSports"
  )}&am=${safeAmount}.00&cu=INR&tr=${encodeURIComponent(cleanRef)}&tn=${encodeURIComponent(
    `Legends eSports ${cleanIgn}`
  )}`;

  return {
    standard: `upi://pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
    gpay: `tez://upi/pay?${query}`,
  };
}

function generateOrderId(mode: 'demo' | 'gateway_live'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()
      : Math.random().toString(36).slice(2, 12).toUpperCase();
  return `${mode === 'demo' ? 'DEMO' : 'ORD'}_${Date.now().toString(36).toUpperCase()}_${rand}`;
}

function classifyTransaction(tx: WalletTransaction): {
  filterKey: Exclude<TxFilter, 'all'>;
  title: string;
} {
  const refUpper = (tx.referenceCode || '').toUpperCase();
  const noteLower = (tx.note || '').toLowerCase();
  const isReferral =
    tx.txId.startsWith('wtx_ref') || refUpper.startsWith('REF_') || noteLower.includes('referral');

  if (tx.type === 'withdrawal_request') {
    return { filterKey: 'withdrawal_request', title: 'Withdrawal Request' };
  }
  if (isReferral) {
    return { filterKey: 'referral_bonus', title: 'Referral Bonus' };
  }
  if (tx.type === 'reward_credit') {
    return { filterKey: 'tournament_reward', title: 'Tournament Reward' };
  }
  if (tx.type === 'deposit_request') {
    return {
      filterKey: 'money_added',
      title: tx.paymentMode === 'demo' ? 'Money Added (Demo)' : 'Money Added',
    };
  }
  return { filterKey: 'tournament_reward', title: 'Wallet Adjustment' };
}

export function WalletView({
  wallet,
  transactions,
  rewardConfig,
  initialMode,
  onOpenLegal,
  onBack,
  onGoPlay,
  onGoEarn,
  onGoAccount,
  onGoSupport,
  onGoTournament,
}: WalletViewProps) {
  const { user, profile, isAccountSuspended, setAuthModalOpen, resendVerificationEmail } =
    useAuth();

  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [activeSheet, setActiveSheet] = useState<null | 'add' | 'withdraw'>(
    initialMode === 'withdraw' ? null : null
  );

  // Add Money State
  const [payMethod, setPayMethod] = useState<PayMethod>('upi');
  const [depositAmount, setDepositAmount] = useState('100');
  const [activeOrder, setActiveOrder] = useState<ActiveDepositOrder | null>(null);
  const [orderQrDataUrl, setOrderQrDataUrl] = useState('');
  const [depositRefInput, setDepositRefInput] = useState('');
  const [depositSenderUpi, setDepositSenderUpi] = useState('');
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  // Withdraw (UPI Only) State
  const [withdrawAmount, setWithdrawAmount] = useState('50');
  const [withdrawUpi, setWithdrawUpi] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  // Linked UPI ID Card State
  const [upiBindInput, setUpiBindInput] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);

  // QR Scanner Modal
  const [qrTarget, setQrTarget] = useState<null | 'add' | 'ref' | 'withdraw_upi' | 'bind_upi'>(
    null
  );

  // Feedback / Copy state
  const [sheetError, setSheetError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<null | 'ref' | 'upi' | 'order'>(null);

  useEffect(() => {
    if (wallet?.upiId) {
      setUpiBindInput(wallet.upiId);
      setWithdrawUpi((prev) => prev || wallet.upiId || '');
    }
  }, [wallet?.upiId]);

  const realMoneyEnabled = Boolean(rewardConfig.realMoneyEnabled);
  const merchantUpiId = rewardConfig.merchantUpiId?.trim() || '';
  const balance = wallet?.balance ?? 0;
  const totalRewards = wallet?.totalRewardsEarned ?? 0;
  const totalDeposited = wallet?.totalDeposited ?? 0;
  const totalWithdrawn = wallet?.totalWithdrawn ?? 0;
  const playerIgn = profile?.ign || user?.displayName || 'Player';

  const referralCode = useMemo(() => {
    if (user?.uid) return generateReferralCode(user.uid);
    return 'LEG-PLAYER';
  }, [user?.uid]);

  const deepLinks =
    realMoneyEnabled && merchantUpiId && activeOrder
      ? buildUpiDeepLinks({
          upiId: merchantUpiId,
          amount: activeOrder.amount,
          ign: playerIgn,
          orderRef: activeOrder.orderId,
        })
      : null;

  const activeDeepLink =
    deepLinks &&
    (payMethod === 'phonepe'
      ? deepLinks.phonepe
      : payMethod === 'gpay'
      ? deepLinks.gpay
      : deepLinks.standard);

  const qrString = activeOrder ? deepLinks?.standard || activeOrder.orderId : '';

  useEffect(() => {
    if (!qrString) {
      setOrderQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(qrString, {
      width: 240,
      margin: 2,
      color: { dark: '#0B1F12', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setOrderQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setOrderQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [qrString]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'all') return transactions;
    return transactions.filter((tx) => classifyTransaction(tx).filterKey === txFilter);
  }, [transactions, txFilter]);

  const copyText = async (value: string, key: 'ref' | 'upi' | 'order', label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setFeedback({ type: 'ok', text: `${label} copied to clipboard.` });
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({ type: 'err', text: `Copy manually: ${value}` });
    }
  };

  const handleOpenSheet = (sheet: 'add' | 'withdraw') => {
    setSheetError('');
    setFeedback(null);
    setActiveSheet(sheet);
  };

  const handleGenerateOrder = () => {
    setSheetError('');
    if (isAccountSuspended) {
      setSheetError('Your account is suspended. Deposit requests are blocked.');
      return;
    }
    const amt = Math.round(Number(depositAmount));
    if (!Number.isFinite(amt) || amt < 10 || amt > 100000) {
      setSheetError('Enter an amount between ₹10 and ₹100,000.');
      return;
    }
    const mode = realMoneyEnabled ? 'gateway_live' : 'demo';
    const orderId = generateOrderId(mode);
    setActiveOrder({
      orderId,
      idempotencyKey: `${orderId}_${(user?.uid || 'usr').slice(0, 6)}`,
      amount: amt,
      method: payMethod,
      paymentMode: mode,
    });
    setDepositRefInput(mode === 'demo' ? orderId : '');
  };

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSheetError('');
    if (isAccountSuspended) {
      setSheetError('Your account is suspended. New deposit requests are disabled.');
      return;
    }
    if (!activeOrder) {
      setSheetError('Tap "Generate Payment Order" first to create your order ID & QR.');
      return;
    }
    const refCode = depositRefInput.trim() || activeOrder.orderId;
    if (refCode.length < 4) {
      setSheetError('Enter a valid UTR / Payment Reference ID (minimum 4 characters).');
      return;
    }

    setSubmittingDeposit(true);
    try {
      const notes = [
        activeOrder.paymentMode === 'demo'
          ? 'DEMO MODE (No Real Money)'
          : 'Live UPI Deposit Request',
        `Method: ${PAY_METHOD_OPTIONS.find((m) => m.id === activeOrder.method)?.label || 'UPI'}`,
      ];
      if (depositSenderUpi.trim()) notes.push(`From: ${depositSenderUpi.trim()}`);
      if (realMoneyEnabled && merchantUpiId) notes.push(`To: ${merchantUpiId}`);

      await submitWalletRequest({
        userId: user.uid,
        userIgn: playerIgn,
        type: 'deposit_request',
        amount: activeOrder.amount,
        referenceCode: refCode,
        paymentMode: activeOrder.paymentMode,
        gatewayOrderId: activeOrder.orderId,
        idempotencyKey:
          activeOrder.paymentMode === 'demo' ? activeOrder.idempotencyKey : refCode,
        realMoneyEnabled,
        note: notes.join(' · '),
      });

      const submittedAmt = activeOrder.amount;
      const submittedMode = activeOrder.paymentMode;
      setActiveOrder(null);
      setDepositRefInput('');
      setDepositSenderUpi('');
      setActiveSheet(null);
      setFeedback({
        type: 'ok',
        text: `₹${submittedAmt} ${
          submittedMode === 'demo' ? 'demo deposit' : 'real-money deposit'
        } submitted as Pending. Balance updates strictly after Owner Admin verification.`,
      });
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Unable to submit deposit request.');
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSheetError('');
    if (isAccountSuspended) {
      setSheetError('Your account is suspended. Withdrawals are disabled.');
      return;
    }
    const amt = Math.round(Number(withdrawAmount));
    if (!isValidUpiId(withdrawUpi)) {
      setSheetError('Enter a valid UPI ID (example: name@okaxis or 98xxxxxx@ybl).');
      return;
    }
    if (!Number.isFinite(amt) || amt < 10) {
      setSheetError('Minimum withdrawal amount is ₹10.');
      return;
    }
    if (amt > balance) {
      setSheetError(`Insufficient balance. Available balance is ₹${balance}.`);
      return;
    }

    setSubmittingWithdraw(true);
    try {
      await submitWalletRequest({
        userId: user.uid,
        userIgn: playerIgn,
        type: 'withdrawal_request',
        amount: amt,
        referenceCode: withdrawUpi.trim(),
        note: withdrawNote.trim() || 'UPI Withdrawal — Pending Owner Admin Payout',
      });
      setWithdrawNote('');
      setActiveSheet(null);
      setFeedback({
        type: 'ok',
        text: `UPI withdrawal request of ₹${amt} to ${withdrawUpi.trim()} submitted as Pending. Owner Admin verifies and transfers via UPI.`,
      });
    } catch (err) {
      setSheetError(
        err instanceof Error ? err.message : 'Unable to submit UPI withdrawal request.'
      );
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleSaveUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);
    if (!isValidUpiId(upiBindInput)) {
      setFeedback({
        type: 'err',
        text: 'Enter a valid UPI ID (example: player@ybl or name@okicici).',
      });
      return;
    }
    setSavingUpi(true);
    try {
      await updateWalletUpiId(user.uid, upiBindInput.trim());
      setWithdrawUpi(upiBindInput.trim());
      setFeedback({
        type: 'ok',
        text: `Saved UPI ID ${upiBindInput.trim()} for fast withdrawals.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save UPI ID.',
      });
    } finally {
      setSavingUpi(false);
    }
  };

  const handleQrScanned = (data: ScannedQrData) => {
    const target = qrTarget;
    setQrTarget(null);
    if (!target) return;

    if (target === 'bind_upi') {
      if (data.upiId) {
        setUpiBindInput(data.upiId);
        setFeedback({ type: 'ok', text: `Scanned UPI ID: ${data.upiId}` });
      } else {
        setFeedback({ type: 'err', text: 'No valid UPI ID found in that QR code.' });
      }
      return;
    }

    if (target === 'withdraw_upi') {
      if (data.upiId) {
        setWithdrawUpi(data.upiId);
        setSheetError('');
      } else {
        setSheetError('No valid recipient UPI ID found in that QR code.');
      }
      return;
    }

    if (target === 'ref') {
      const refVal = data.reference || data.raw;
      if (activeOrder?.paymentMode === 'demo') {
        setSheetError('Demo orders use the auto-generated sandbox Order ID.');
        return;
      }
      setDepositRefInput(refVal.slice(0, VALIDATION_LIMITS.txRefMax));
      setSheetError('');
      return;
    }

    // Add Money scan
    if (data.amount) {
      const clamped = Math.max(10, Math.min(100000, data.amount));
      setDepositAmount(String(clamped));
      if (activeOrder && activeOrder.amount !== clamped) setActiveOrder(null);
    }
    if (data.upiId && (!merchantUpiId || data.upiId.toLowerCase() !== merchantUpiId.toLowerCase())) {
      setDepositSenderUpi(data.upiId);
    }
    if (data.reference && activeOrder?.paymentMode !== 'demo') {
      setDepositRefInput(data.reference.slice(0, VALIDATION_LIMITS.txRefMax));
    }
    setActiveSheet('add');
  };

  const renderTxIcon = (key: Exclude<TxFilter, 'all'>) => {
    if (key === 'money_added') return <ArrowDownLeft className="w-5 h-5" />;
    if (key === 'tournament_reward') return <Trophy className="w-5 h-5" />;
    if (key === 'referral_bonus') return <Users className="w-5 h-5" />;
    return <ArrowUpRight className="w-5 h-5" />;
  };

  const getTxBoxClass = (key: Exclude<TxFilter, 'all'>) => {
    if (key === 'money_added') return 'bg-green-50 border-green-200 text-green-700';
    if (key === 'tournament_reward') return 'bg-amber-50 border-amber-200 text-amber-700';
    if (key === 'referral_bonus') return 'bg-emerald-50 border-emerald-200 text-emerald-700';
    return 'bg-indigo-50 border-indigo-200 text-indigo-700';
  };

  const renderStatusBadge = (status: WalletTransaction['status']) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
          <CheckCircle2 className="w-3 h-3" />
          Success
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 border border-rose-200 text-rose-700">
          <XCircle className="w-3 h-3" />
          Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 border border-amber-200 text-amber-700">
        <Clock className="w-3 h-3" />
        Pending
      </span>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 pb-8 space-y-5 text-slate-900 shadow-[0_12px_40px_rgba(15,23,42,0.08)] overflow-x-clip">
      {/* 1. Header: My Wallet + Support */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-amber-500 p-[1.5px] shrink-0 shadow-[0_4px_14px_rgba(34,197,94,0.22)]">
            <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center">
              <Wallet className="w-5 h-5 text-green-700" />
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-none truncate">
              My Wallet
            </h1>
            <p className="text-[11px] text-slate-500 mt-1 truncate">
              {realMoneyEnabled
                ? 'Verified UPI Add & Withdraw · Admin Approved'
                : 'Compliance Lock Active · Safe Demo Orders'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoSupport || onOpenLegal}
          className="min-h-[42px] px-3.5 rounded-xl bg-green-50 border border-green-200 hover:border-green-400 text-green-700 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
        >
          <Headphones className="w-4 h-4" />
          <span>Support</span>
        </button>
      </header>

      {/* Signed-Out View */}
      {!user ? (
        <section className="rounded-3xl bg-gradient-to-br from-green-50 via-white to-amber-50 border border-green-200 p-7 sm:p-10 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-green-500 p-0.5 shadow-[0_6px_20px_rgba(34,197,94,0.18)]">
            <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
              <Wallet className="w-8 h-8 text-green-700" />
            </div>
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Sign In to Access Your Wallet
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Sign in with Google to add money via UPI/QR, request UPI withdrawals, and track tournament and referral payouts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="min-h-[46px] px-7 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-sm transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </section>
      ) : !user.emailVerified ? (
        <section className="rounded-2xl bg-amber-50 border border-amber-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-base">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>Verify Email to Activate Wallet</span>
          </div>
          <p className="text-xs text-slate-700">
            Verify <span className="font-mono font-semibold text-amber-800">{user.email}</span> to enable Add Money and UPI Withdrawal requests.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => resendVerificationEmail()}
              className="min-h-[42px] px-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-xs cursor-pointer"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-xs cursor-pointer"
            >
              I Verified My Email
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Compliance / Mode Banner */}
          {!realMoneyEnabled && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-snug">
                <strong className="text-amber-800">Real-Money Mode Locked:</strong> Enable{' '}
                <span className="font-semibold text-slate-900">Real-Money Mode</span> and set your{' '}
                <span className="font-semibold text-slate-900">Official Deposit UPI ID</span> inside{' '}
                <strong>Super Admin → Rewards &amp; Wallet</strong> to activate live UPI payment links and QR deposits. Until then, Add Money creates safe <span className="font-mono">DEMO_...</span> verification requests.
              </p>
            </div>
          )}

          {isAccountSuspended && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-rose-800">
              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Your account is suspended. Deposits and withdrawals are disabled.</span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className={`rounded-xl px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* 2. Main Balance Card — White Card with Soft Purple & Gold Accents */}
          <section className="relative rounded-3xl p-[1.5px] bg-gradient-to-br from-green-400 via-emerald-300 to-amber-400 shadow-[0_8px_28px_rgba(34,197,94,0.14)]">
            <div className="relative rounded-[22px] bg-gradient-to-br from-white via-[#F0FDF4] to-[#FFFBEB] p-5 sm:p-6 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-14 w-56 h-56 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(251,191,36,0.20) 0%, rgba(251,191,36,0) 70%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(34,197,94,0.14) 0%, rgba(34,197,94,0) 70%)',
                }}
              />

              <div className="relative space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-green-700">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Available Balance</span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {playerIgn} · Legend&apos;s eSports
                    </p>
                  </div>

                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-400 to-green-500 p-[2px] shadow-[0_6px_18px_rgba(245,158,11,0.25)] shrink-0">
                    <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                      <Wallet className="w-7 h-7 text-green-700" />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="font-mono text-5xl sm:text-6xl font-black tabular-nums tracking-tight text-slate-900 leading-none">
                      ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg font-extrabold text-[10px] uppercase tracking-wider border ${
                        realMoneyEnabled
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-amber-50 border-amber-200 text-amber-700'
                      }`}
                    >
                      {realMoneyEnabled ? 'Verified Balance' : 'Demo Mode'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Updated only after Owner Admin verifies every deposit &amp; withdrawal.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3.5 border-t border-slate-200">
                  <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-500">Rewards</p>
                    <p className="font-mono text-sm font-extrabold text-emerald-700 tabular-nums mt-0.5">
                      ₹{totalRewards}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-500">Added</p>
                    <p className="font-mono text-sm font-extrabold text-amber-700 tabular-nums mt-0.5">
                      ₹{totalDeposited}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-500">Withdrawn</p>
                    <p className="font-mono text-sm font-extrabold text-green-700 tabular-nums mt-0.5">
                      ₹{totalWithdrawn}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Two Large Buttons: Add Money & Withdraw (UPI Only) */}
          <section className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isAccountSuspended}
              onClick={() => handleOpenSheet('add')}
              className="min-h-[64px] rounded-2xl p-[1.5px] bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.2)] cursor-pointer transition-colors disabled:opacity-45"
            >
              <div className="w-full h-full min-h-[61px] px-3 rounded-[14px] bg-amber-50 hover:bg-amber-100 flex flex-col items-center justify-center gap-1">
                <span className="inline-flex items-center gap-1.5 text-amber-800 font-extrabold text-sm sm:text-base whitespace-nowrap">
                  <ArrowDownLeft className="w-5 h-5" />
                  Add Money
                </span>
                <span className="text-[10px] font-semibold text-amber-700">
                  {realMoneyEnabled ? 'UPI · QR · GPay' : 'Demo Request'}
                </span>
              </div>
            </button>

            <button
              type="button"
              disabled={isAccountSuspended}
              onClick={() => handleOpenSheet('withdraw')}
              className="min-h-[64px] rounded-2xl p-[1.5px] bg-gradient-to-r from-green-500 via-lime-400 to-green-500 shadow-[0_6px_18px_rgba(34,197,94,0.2)] cursor-pointer transition-colors disabled:opacity-45"
            >
              <div className="w-full h-full min-h-[61px] px-3 rounded-[14px] bg-green-50 hover:bg-green-100 flex flex-col items-center justify-center gap-1">
                <span className="inline-flex items-center gap-1.5 text-green-800 font-extrabold text-sm sm:text-base whitespace-nowrap">
                  <ArrowUpRight className="w-5 h-5" />
                  Withdraw
                </span>
                <span className="text-[10px] font-semibold text-green-700">
                  UPI Only
                </span>
              </div>
            </button>
          </section>

          {/* Linked UPI ID Card */}
          <form
            onSubmit={handleSaveUpi}
            className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-green-700 shrink-0" />
                <h2 className="text-sm font-extrabold text-slate-900">Your Linked UPI ID</h2>
              </div>
              {wallet?.upiId && (
                <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Saved
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.upiIdMax}
                value={upiBindInput}
                onChange={(e) => setUpiBindInput(e.target.value)}
                placeholder="e.g. yourname@ybl"
                className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-green-500"
              />
              <button
                type="button"
                onClick={() => setQrTarget('bind_upi')}
                aria-label="Scan UPI QR"
                className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 hover:border-green-400 text-green-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <QrCode className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={savingUpi}
                className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingUpi ? 'Saving...' : wallet?.upiId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>

          {/* 5. Refer & Earn: Invite Friends · Earn ₹10 reward */}
          <section className="rounded-2xl p-[1.5px] bg-gradient-to-r from-green-300 via-amber-300 to-green-300 shadow-[0_6px_20px_rgba(34,197,94,0.08)]">
            <div className="rounded-[14px] bg-gradient-to-r from-green-50 via-white to-amber-50 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-green-500 p-[1.5px] shrink-0">
                    <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center">
                      <Gift className="w-5 h-5 text-green-700" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-green-700">
                      Refer &amp; Earn
                    </p>
                    <h2 className="font-display text-xl font-extrabold text-slate-900 leading-tight">
                      Invite Friends
                    </h2>
                    <p className="text-xs font-semibold text-amber-700 mt-0.5">
                      Earn ₹{REFERRAL_REWARD_COINS} per verified friend
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-300 font-mono text-xs font-black text-amber-800 shrink-0">
                  +₹{REFERRAL_REWARD_COINS}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-green-800 truncate">
                    {referralCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(referralCode, 'ref', 'Referral code')}
                    className="text-xs font-bold text-slate-600 hover:text-green-700 inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    {copiedKey === 'ref' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'ref' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onGoAccount || onGoEarn}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <Users className="w-4 h-4" />
                  <span>Invite Now</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4. Transaction History (Live Firestore) */}
          <section className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <History className="w-5 h-5 text-green-700 shrink-0" />
                <h2 className="font-display text-xl font-extrabold text-slate-900 truncate">
                  Transaction History
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                {filteredTransactions.length} entries
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['money_added', 'Money Added'],
                  ['tournament_reward', 'Tournament'],
                  ['referral_bonus', 'Referral'],
                  ['withdrawal_request', 'Withdrawals'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTxFilter(key)}
                  className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    txFilter === key
                      ? 'bg-gradient-to-r from-green-500 to-amber-500 border-transparent text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-green-400 hover:text-green-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <Wallet className="w-8 h-8 text-green-400 mx-auto" />
                <p className="text-sm font-bold text-slate-900">No transactions yet</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Use Add Money, Withdraw (UPI Only), win Free Fire MAX tournaments, or refer friends to see your verified ledger here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredTransactions.map((tx) => {
                  const info = classifyTransaction(tx);
                  const isDebit = tx.type === 'withdrawal_request';
                  return (
                    <div
                      key={tx.txId}
                      className="rounded-xl p-3.5 bg-white border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${getTxBoxClass(
                            info.filterKey
                          )}`}
                        >
                          {renderTxIcon(info.filterKey)}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                              {info.title}
                            </p>
                            {tx.paymentMode === 'demo' && (
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                DEMO
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-slate-500 break-all">
                            {isDebit ? 'UPI:' : 'Ref:'} {tx.referenceCode}
                          </p>
                          {tx.note && (
                            <p className="text-[11px] text-slate-600 truncate">{tx.note}</p>
                          )}
                          {tx.adminNote && (
                            <p className="text-[11px] text-amber-700 font-medium">Admin: {tx.adminNote}</p>
                          )}
                          <p className="text-[10px] font-mono text-slate-400">
                            {formatTimestamp(tx.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`font-mono text-base font-black tabular-nums leading-none ${
                            tx.status === 'rejected'
                              ? 'text-rose-600 line-through'
                              : isDebit
                              ? 'text-slate-800'
                              : 'text-emerald-700'
                          }`}
                        >
                          {isDebit ? '-' : '+'}₹{tx.amount}
                        </span>
                        {renderStatusBadge(tx.status)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* 6. Wallet Bottom Navigation: Home | Tournament | Wallet | Refer | Settings */}
      <nav
        aria-label="Wallet bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 min-h-[66px] pb-[env(safe-area-inset-bottom)] bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] grid grid-cols-5 items-center md:hidden"
      >
        <button
          type="button"
          onClick={onGoPlay || onBack}
          className="min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-green-700 transition-colors cursor-pointer"
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-bold">Home</span>
        </button>
        <button
          type="button"
          onClick={onGoTournament || onGoPlay}
          className="min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-green-700 transition-colors cursor-pointer"
        >
          <Trophy className="w-5 h-5" />
          <span className="text-[10px] font-bold">Tournament</span>
        </button>
        <button
          type="button"
          aria-current="page"
          className="relative min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-green-700 cursor-pointer"
        >
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-0.5 rounded-full bg-gradient-to-r from-green-500 to-amber-500" />
          <Wallet className="w-5 h-5" />
          <span className="text-[10px] font-extrabold">Wallet</span>
        </button>
        <button
          type="button"
          onClick={onGoEarn || onGoAccount}
          className="min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-green-700 transition-colors cursor-pointer"
        >
          <Gift className="w-5 h-5" />
          <span className="text-[10px] font-bold">Refer</span>
        </button>
        <button
          type="button"
          onClick={onGoAccount}
          className="min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-green-700 transition-colors cursor-pointer"
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px] font-bold">Settings</span>
        </button>
      </nav>

      {/* Desktop quick bar mirroring the same 5 items */}
      <nav
        aria-label="Wallet quick navigation"
        className="hidden md:grid grid-cols-5 gap-2 p-2 rounded-2xl bg-slate-50 border border-slate-200"
      >
        <button
          type="button"
          onClick={onGoPlay || onBack}
          className="min-h-[42px] rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:text-green-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Home
        </button>
        <button
          type="button"
          onClick={onGoTournament || onGoPlay}
          className="min-h-[42px] rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:text-green-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Trophy className="w-4 h-4" />
          Tournament
        </button>
        <span className="min-h-[42px] rounded-xl text-xs font-extrabold bg-gradient-to-r from-green-500 to-amber-500 text-white inline-flex items-center justify-center gap-1.5">
          <Wallet className="w-4 h-4" />
          Wallet
        </span>
        <button
          type="button"
          onClick={onGoEarn || onGoAccount}
          className="min-h-[42px] rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:text-green-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Gift className="w-4 h-4" />
          Refer
        </button>
        <button
          type="button"
          onClick={onGoAccount}
          className="min-h-[42px] rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:text-green-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          Settings
        </button>
      </nav>

      {/* Add Money Sheet (Real Firestore Request + UPI Deep Links + QR + Scanner) */}
      {activeSheet === 'add' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[90svh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-5 space-y-4 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-amber-700">
                  {realMoneyEnabled ? 'Add Money (UPI)' : 'Add Money (Demo Mode)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Balance updates only after Owner Admin verifies your UTR / Order ID.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDeposit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-700">Amount (₹)</label>
                  <button
                    type="button"
                    onClick={() => setQrTarget('add')}
                    className="text-[11px] font-bold text-green-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Scan QR
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2.5">
                  {ADD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDepositAmount(String(preset));
                        if (activeOrder && activeOrder.amount !== preset) setActiveOrder(null);
                      }}
                      className={`min-h-[40px] rounded-xl font-mono text-xs font-extrabold border cursor-pointer transition-colors ${
                        Number(depositAmount) === preset
                          ? 'bg-amber-400 border-amber-500 text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-amber-400'
                      }`}
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10}
                  max={100000}
                  required
                  value={depositAmount}
                  onChange={(e) => {
                    setDepositAmount(e.target.value);
                    if (activeOrder) setActiveOrder(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {PAY_METHOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPayMethod(opt.id);
                      if (activeOrder) setActiveOrder({ ...activeOrder, method: opt.id });
                    }}
                    className={`min-h-[44px] px-2 rounded-xl border text-center cursor-pointer transition-colors ${
                      payMethod === opt.id
                        ? 'bg-green-50 border-green-500 text-green-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span className="block text-xs font-black">{opt.badge}</span>
                    <span className="block text-[10px] opacity-80 truncate">{opt.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleGenerateOrder}
                className="w-full min-h-[44px] rounded-xl bg-green-50 border border-green-300 hover:border-green-600 text-green-800 font-bold text-xs cursor-pointer transition-colors"
              >
                {activeOrder ? 'Regenerate Payment Order & QR' : 'Generate Payment Order & QR'}
              </button>

              {activeOrder && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-mono font-bold text-green-800 truncate">
                      {activeOrder.orderId}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(activeOrder.orderId, 'order', 'Order ID')}
                      className="text-slate-600 hover:text-green-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'order' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </button>
                  </div>

                  {orderQrDataUrl && (
                    <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white border border-slate-200 text-[#0B1F12]">
                      <img
                        src={orderQrDataUrl}
                        alt="Payment QR"
                        className="w-40 h-40 rounded-lg"
                      />
                      <p className="text-[11px] font-bold text-center">
                        {deepLinks
                          ? `Scan & Pay ₹${activeOrder.amount} to ${merchantUpiId}`
                          : 'Demo Order Reference QR (No Real Money)'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const a = document.createElement('a');
                          a.href = orderQrDataUrl;
                          a.download = `legends-${activeOrder.orderId}.png`;
                          a.click();
                        }}
                        className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download QR
                      </button>
                    </div>
                  )}

                  {realMoneyEnabled && merchantUpiId && (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-900 truncate">{merchantUpiId}</span>
                        <button
                          type="button"
                          onClick={() => copyText(merchantUpiId, 'upi', 'Official UPI ID')}
                          className="text-green-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedKey === 'upi' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Copy UPI
                        </button>
                      </div>
                      {activeDeepLink && (
                        <a
                          href={activeDeepLink}
                          className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          Open UPI App to Pay ₹{activeOrder.amount}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  UTR / Order Reference ID *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={VALIDATION_LIMITS.txRefMax}
                    value={depositRefInput}
                    onChange={(e) => setDepositRefInput(e.target.value)}
                    readOnly={Boolean(activeOrder && activeOrder.paymentMode === 'demo')}
                    placeholder="Enter 12-digit UTR or Order ID"
                    className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-300 font-mono text-xs text-slate-900 focus:outline-none focus:border-green-500"
                  />
                  <button
                    type="button"
                    onClick={() => setQrTarget('ref')}
                    aria-label="Scan reference QR"
                    className="min-h-[44px] px-3 rounded-xl bg-slate-100 border border-slate-300 text-green-700 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Sender UPI ID (Optional)
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.upiIdMax}
                  value={depositSenderUpi}
                  onChange={(e) => setDepositSenderUpi(e.target.value)}
                  placeholder={wallet?.upiId || 'e.g. yourname@okicici'}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-300 font-mono text-xs text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              {sheetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {sheetError}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingDeposit || !activeOrder}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 font-extrabold text-sm cursor-pointer disabled:opacity-45"
              >
                {submittingDeposit
                  ? 'Submitting...'
                  : activeOrder
                  ? `Submit ₹${activeOrder.amount} Request`
                  : 'Generate Order First'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Withdraw (UPI Only) Sheet (Real Firestore Request) */}
      {activeSheet === 'withdraw' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[90svh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-5 space-y-4 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-green-800">
                  Withdraw (UPI Only)
                </h3>
                <p className="text-[11px] text-amber-700 font-mono font-semibold mt-0.5">
                  Available Balance: ₹{balance.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWithdraw} className="space-y-4">
              <div>
                <div className="grid grid-cols-5 gap-1.5 mb-2.5">
                  {WITHDRAW_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWithdrawAmount(String(preset))}
                      className={`min-h-[38px] rounded-lg font-mono text-[11px] font-bold border cursor-pointer ${
                        Number(withdrawAmount) === preset
                          ? 'bg-green-500 border-green-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-green-400'
                      }`}
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10}
                  max={Math.max(10, balance)}
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient UPI ID (PhonePe / GPay / Paytm) *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.upiIdMax}
                    value={withdrawUpi}
                    onChange={(e) => setWithdrawUpi(e.target.value)}
                    placeholder="e.g. playername@ybl"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:border-green-500"
                  />
                  <button
                    type="button"
                    onClick={() => setQrTarget('withdraw_upi')}
                    aria-label="Scan UPI QR"
                    className="min-h-[44px] px-3 rounded-xl bg-slate-100 border border-slate-300 text-green-700 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.txNoteMax}
                  value={withdrawNote}
                  onChange={(e) => setWithdrawNote(e.target.value)}
                  placeholder="e.g. PhonePe payout"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              {sheetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {sheetError}
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Minimum withdrawal: ₹10 · Verified and paid by Owner Admin via UPI.
              </p>

              <button
                type="submit"
                disabled={submittingWithdraw || balance < 10}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-700 hover:to-emerald-700 text-white font-extrabold text-sm cursor-pointer disabled:opacity-45"
              >
                {balance < 10
                  ? 'Minimum ₹10 Balance Required'
                  : submittingWithdraw
                  ? 'Submitting Request...'
                  : 'Request UPI Withdrawal'}
              </button>
            </form>
          </div>
        </div>
      )}

      <QrScannerModal
        open={qrTarget !== null}
        title={qrTarget === 'ref' ? 'Scan UTR / Order QR' : 'Scan UPI QR Code'}
        subtitle="Use camera or upload a QR image from your gallery."
        onClose={() => setQrTarget(null)}
        onScan={handleQrScanned}
      />
    </div>
  );
}
