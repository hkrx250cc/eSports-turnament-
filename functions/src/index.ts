import { initializeApp } from "firebase-admin/app";
import {
getFirestore,
FieldValue,
} from "firebase-admin/firestore";

import {
onCall,
HttpsError,
} from "firebase-functions/v2/https";

import { setGlobalOptions } from "firebase-functions";

setGlobalOptions({
maxInstances: 10,
region: "asia-east1",
});

initializeApp();

const db = getFirestore();

export const joinTournament = onCall(async (request) => {
if (!request.auth) {
throw new HttpsError("unauthenticated", "Please login first.");
}

if (request.auth.token.email_verified !== true) {
throw new HttpsError("permission-denied", "Verify your email first.");
}

const uid = request.auth.uid;

const {
tournamentId,
playerIgn,
gameUid,
teamName,
teammates,
} = request.data || {};

if (
typeof tournamentId !== "string" ||
tournamentId.length < 3 ||
tournamentId.length > 150 ||
typeof playerIgn !== "string" ||
playerIgn.trim().length < 2 ||
playerIgn.trim().length > 32 ||
typeof gameUid !== "string" ||
gameUid.trim().length < 4 ||
gameUid.trim().length > 24
) {
throw new HttpsError("invalid-argument", "Invalid registration details.");
}

const tournamentRef = db.collection("tournaments").doc(tournamentId);
const registrationRef = tournamentRef.collection("registrations").doc(uid);
const walletRef = db.collection("wallets").doc(uid);
const userRef = db.collection("users").doc(uid);

const cleanIgn = playerIgn.trim();
const cleanGameUid = gameUid.trim();
const cleanTeam =
typeof teamName === "string" ? teamName.trim().slice(0, 40) : "";

const cleanTeammates = Array.isArray(teammates)
? teammates
.filter((item: unknown) => typeof item === "string")
.map((item: string) => item.trim().slice(0, 40))
.filter(Boolean)
.slice(0, 3)
: [];

try {
await db.runTransaction(async (tx) => {
const tournamentSnap = await tx.get(tournamentRef);
const registrationSnap = await tx.get(registrationRef);
const userSnap = await tx.get(userRef);

  if (!tournamentSnap.exists) {
    throw new HttpsError("not-found", "Tournament not found.");
  }

  const tournament = tournamentSnap.data()!;

  if (
    userSnap.exists &&
    userSnap.data()?.accountStatus === "suspended"
  ) {
    throw new HttpsError("permission-denied", "Account suspended.");
  }

  if (tournament.status !== "upcoming") {
    throw new HttpsError("failed-precondition", "Registration closed.");
  }

  if (
    !Number.isInteger(tournament.joinedCount) ||
    !Number.isInteger(tournament.maxSlots) ||
    tournament.joinedCount < 0 ||
    tournament.joinedCount >= tournament.maxSlots
  ) {
    throw new HttpsError("resource-exhausted", "Tournament slots full.");
  }

  if (registrationSnap.exists) {
    throw new HttpsError("already-exists", "Already registered.");
  }

  const entryType =
    tournament.entryType === "paid" ||
    (
      tournament.entryType !== "free" &&
      Number(tournament.entryFee) > 0
    )
      ? "paid"
      : "free";

  const entryFee = entryType === "paid"
    ? Number(tournament.entryFee)
    : 0;

  if (
    entryType === "paid" &&
    (!Number.isSafeInteger(entryFee) || entryFee < 1 || entryFee > 10000)
  ) {
    throw new HttpsError("failed-precondition", "Invalid entry fee.");
  }

  if (entryType === "paid") {
    const walletSnap = await tx.get(walletRef);

    if (!walletSnap.exists) {
      throw new HttpsError("failed-precondition", "Wallet not initialized.");
    }

    const wallet = walletSnap.data()!;
    const balance = Number(wallet.balance);

    if (!Number.isSafeInteger(balance) || balance < entryFee) {
      throw new HttpsError(
        "failed-precondition",
        `Insufficient coins. Required: ${entryFee}, available: ${balance}.`
      );
    }

    const ledgerRef = db.collection("wallet_transactions").doc();

    tx.update(walletRef, {
      balance: balance - entryFee,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(ledgerRef, {
      txId: ledgerRef.id,
      userId: uid,
      userIgn: cleanIgn,
      type: "tournament_entry_debit",
      amount: entryFee,
      status: "approved",
      referenceCode: `tournament:${tournamentId}`,
      note: `Entry fee for ${tournament.title}`,
      tournamentId,
      processedBy: "system",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  const registration: Record<string, unknown> = {
    registrationId: uid,
    tournamentId,
    tournamentTitle: tournament.title,
    game: tournament.game,
    mode: tournament.mode,
    userId: uid,
    playerIgn: cleanIgn,
    gameUid: cleanGameUid,
    teammates: cleanTeammates,
    status: "approved",
    slotNumber: tournament.joinedCount + 1,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (cleanTeam) {
    registration.teamName = cleanTeam;
  }

  tx.set(registrationRef, registration);

  tx.update(tournamentRef, {
    joinedCount: tournament.joinedCount + 1,
    updatedAt: FieldValue.serverTimestamp(),
  });
});

return {
  success: true,
  message: "Tournament registration successful.",
};

} catch (error) {
if (error instanceof HttpsError) {
throw error;
}

console.error("Tournament registration failed:", error);

throw new HttpsError("internal", "Registration failed.");

}
});
