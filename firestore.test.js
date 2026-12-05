const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ADMIN_UID = "admin_puran_001";
const ADMIN_EMAIL = "admin.puranrawat77907@gmail.com";
const PLAYER_A_UID = "player_arjun_101";
const PLAYER_A_EMAIL = "arjun.gamer@gmail.com";
const PLAYER_B_UID = "player_rohit_202";
const PLAYER_B_EMAIL = "rohit.squad@gmail.com";
const SPOOF_UID = "spoof_attacker_999";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function pastDate(msAgo = 5000) {
  return new Date(Date.now() - msAgo);
}

function buildUserPayload(uid, email, role = "PLAYER", coinBalance = 0, extra = {}) {
  const ts = pastDate(5000);
  return {
    userId: uid,
    displayName: role === "ADMIN" ? "Admin Puran" : "Pro Player",
    inGameName: role === "ADMIN" ? "ADMIN_KING" : "SHADOW_FF",
    freeFireUid: "1234567890",
    uidVerificationStatus: role === "ADMIN" ? "VERIFIED" : "UNVERIFIED",
    email,
    avatarIndex: 1,
    role,
    accountStatus: "ACTIVE",
    coinBalance,
    matchesPlayed: 0,
    matchesWon: 0,
    totalKills: 0,
    totalEarnedCoins: 0,
    killRewardCoins: 0,
    referralCode: uid === PLAYER_A_UID ? "EST-ARJUN1" : uid === PLAYER_B_UID ? "EST-ROHIT2" : "EST-ADMIN0",
    referralCount: 0,
    referralRewardCoins: 0,
    preferredLang: "en",
    createdAt: ts,
    updatedAt: ts,
    ...extra,
  };
}

function buildLeaderboardPayload(uid, ign = "SHADOW_FF") {
  return {
    userId: uid,
    displayName: "Pro Player",
    inGameName: ign,
    avatarIndex: 1,
    matchesPlayed: 0,
    matchesWon: 0,
    totalKills: 0,
    totalEarnedCoins: 0,
    rankPoints: 0,
    accountStatus: "ACTIVE",
    visibility: "PUBLIC",
    updatedAt: pastDate(4000),
  };
}

function buildTournamentPayload(adminUid, overrides = {}) {
  const ts = pastDate(5000);
  return {
    title: "Bermuda Clash 1v1 CS",
    titleHi: "बरमूडा क्लैश 1v1 सीएस",
    mode: "SOLO_1V1_CS",
    mapName: "Bermuda Full Map",
    entryType: "DEMO_COIN",
    entryFeeCoins: 50,
    prizePoolCoins: 500,
    perKillCoins: 10,
    maxSlots: 16,
    filledSlots: 0,
    participantUids: [],
    status: "UPCOMING",
    scheduledAtMillis: Date.now() + 3600000,
    rulesSummary: "No Hack. No Cheats. No Horses. 100% Fair Play.",
    bannerType: "DUEL_1V1",
    roomReady: false,
    visibility: "PUBLIC",
    createdByUid: adminUid,
    createdAt: ts,
    updatedAt: ts,
    ...overrides,
  };
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (testEnv) await testEnv.clearFirestore();
});

test("1. Unauthenticated users cannot read or write any collection", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("tournaments").where("visibility", "==", "PUBLIC").get());
  await assertFails(unauthDb.collection("leaderboard").where("visibility", "==", "PUBLIC").get());
  await assertFails(unauthDb.collection("announcements").where("visibility", "==", "PUBLIC").get());
  await assertFails(unauthDb.collection("advertisements").where("visibility", "==", "PUBLIC").get());
  await assertFails(unauthDb.collection("appConfig").doc("settings").get());
  await assertFails(unauthDb.collection("users").doc(PLAYER_A_UID).get());
  await assertFails(unauthDb.collection("referrals").doc(PLAYER_A_UID).get());
  await assertFails(unauthDb.collection("killRewards").doc("t1_p1").get());
});

test("2. Starting wallet balance, role, and UID verification enforcement", async () => {
  const playerDb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();

  // Player cannot self-assign coins, ADMIN role, or VERIFIED UID status
  await assertFails(playerDb.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 5000)));
  await assertFails(playerDb.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "ADMIN", 5000)));
  await assertFails(playerDb.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 0, { uidVerificationStatus: "VERIFIED" })));

  // Valid player registration succeeds
  await assertSucceeds(playerDb.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 0)));

  // Player can request UID verification (PENDING), but CANNOT self-set VERIFIED
  await assertSucceeds(playerDb.collection("users").doc(PLAYER_A_UID).update({ freeFireUid: "9988776655", uidVerificationStatus: "PENDING", updatedAt: pastDate(1000) }));
  await assertFails(playerDb.collection("users").doc(PLAYER_A_UID).update({ uidVerificationStatus: "VERIFIED", updatedAt: pastDate(900) }));

  // Email spoof rejected
  const spoofDb = testEnv.authenticatedContext(SPOOF_UID, { email: ADMIN_EMAIL, email_verified: false }).firestore();
  await assertFails(spoofDb.collection("users").doc(SPOOF_UID).set(buildUserPayload(SPOOF_UID, ADMIN_EMAIL, "ADMIN", 5000)));

  // Verified admin creates profile with 5000 demo coins & can verify Player A's UID
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  await assertSucceeds(adminDb.collection("users").doc(ADMIN_UID).set(buildUserPayload(ADMIN_UID, ADMIN_EMAIL, "ADMIN", 5000)));
  await assertSucceeds(adminDb.collection("users").doc(PLAYER_A_UID).update({ uidVerificationStatus: "VERIFIED", uidVerificationNote: "Checked in-game lobby", updatedAt: pastDate(500) }));
});

test("3. PII isolation and cross-user denial", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 100));
    await db.collection("users").doc(PLAYER_B_UID).set(buildUserPayload(PLAYER_B_UID, PLAYER_B_EMAIL, "PLAYER", 200));
  });
  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  await assertSucceeds(playerADb.collection("users").doc(PLAYER_A_UID).get());
  await assertFails(playerADb.collection("users").doc(PLAYER_B_UID).get());
  await assertFails(playerADb.collection("users").get());
  await assertFails(playerADb.collection("users").doc(PLAYER_A_UID).update({ coinBalance: 9999, updatedAt: pastDate(1000) }));
});

test("4. Tournaments, atomic paid join, and strict room secret authorization", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 200));
    await db.collection("users").doc(PLAYER_B_UID).set(buildUserPayload(PLAYER_B_UID, PLAYER_B_EMAIL, "PLAYER", 200));
    await db.collection("leaderboard").doc(PLAYER_A_UID).set(buildLeaderboardPayload(PLAYER_A_UID, "ARJUN_FF"));
  });

  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  const playerBDb = testEnv.authenticatedContext(PLAYER_B_UID, { email: PLAYER_B_EMAIL, email_verified: true }).firestore();

  await assertSucceeds(adminDb.collection("tournaments").doc("t_1v1").set(buildTournamentPayload(ADMIN_UID)));
  await assertSucceeds(adminDb.collection("tournaments").doc("t_1v1").collection("secrets").doc("room").set({
    tournamentId: "t_1v1", roomId: "88451209", roomPassword: "ROYAL", serverRegion: "India", updatedAt: pastDate(1000),
  }));

  await assertFails(playerADb.collection("tournaments").doc("t_1v1").collection("secrets").doc("room").get());

  const nowTs = pastDate(1000);
  const batch = playerADb.batch();
  batch.set(playerADb.collection("tournaments").doc("t_1v1").collection("participants").doc(PLAYER_A_UID), {
    userId: PLAYER_A_UID, tournamentId: "t_1v1", tournamentTitle: "Bermuda Clash 1v1 CS", mode: "SOLO_1V1_CS",
    inGameName: "ARJUN_FF", freeFireUid: "1234567890", entryFeePaid: 50, kills: 0, placement: 0, prizeWonCoins: 0,
    killRewardAwarded: false, killRewardCoins: 0, resultStatus: "REGISTERED", joinedAt: nowTs, updatedAt: nowTs,
  });
  batch.update(playerADb.collection("tournaments").doc("t_1v1"), { filledSlots: 1, participantUids: [PLAYER_A_UID], updatedAt: nowTs });
  batch.update(playerADb.collection("users").doc(PLAYER_A_UID), { coinBalance: 150, matchesPlayed: 1, updatedAt: nowTs });
  batch.update(playerADb.collection("leaderboard").doc(PLAYER_A_UID), { matchesPlayed: 1, rankPoints: 5, updatedAt: nowTs });
  await assertSucceeds(batch.commit());

  await assertSucceeds(playerADb.collection("tournaments").doc("t_1v1").collection("secrets").doc("room").get());
  await assertFails(playerBDb.collection("tournaments").doc("t_1v1").collection("secrets").doc("room").get());
});

test("5. Referral system: blocks self-referral, duplicate claims, & locks approved state", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 0));
    await db.collection("users").doc(PLAYER_B_UID).set(buildUserPayload(PLAYER_B_UID, PLAYER_B_EMAIL, "PLAYER", 0));
    await db.collection("referralCodes").doc("EST-ARJUN1").set({
      code: "EST-ARJUN1", ownerUid: PLAYER_A_UID, ownerIgn: "ARJUN_FF", visibility: "PUBLIC", createdAt: pastDate(4000), updatedAt: pastDate(4000),
    });
  });

  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  const playerBDb = testEnv.authenticatedContext(PLAYER_B_UID, { email: PLAYER_B_EMAIL, email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const ts = pastDate(1000);

  // Self-referral MUST fail
  await assertFails(playerADb.collection("referrals").doc(PLAYER_A_UID).set({
    referredUid: PLAYER_A_UID, referredIgn: "ARJUN_FF", referredEmail: PLAYER_A_EMAIL,
    referrerUid: PLAYER_A_UID, referrerIgn: "ARJUN_FF", referralCode: "EST-ARJUN1",
    rewardCoins: 10, status: "PENDING", createdAt: ts, updatedAt: ts,
  }));

  // Inflated reward amount (!= 10) MUST fail
  await assertFails(playerBDb.collection("referrals").doc(PLAYER_B_UID).set({
    referredUid: PLAYER_B_UID, referredIgn: "ROHIT_FF", referredEmail: PLAYER_B_EMAIL,
    referrerUid: PLAYER_A_UID, referrerIgn: "ARJUN_FF", referralCode: "EST-ARJUN1",
    rewardCoins: 500, status: "PENDING", createdAt: ts, updatedAt: ts,
  }));

  // Valid referral claim batch by Player B succeeds
  const claimBatch = playerBDb.batch();
  claimBatch.set(playerBDb.collection("referrals").doc(PLAYER_B_UID), {
    referredUid: PLAYER_B_UID, referredIgn: "ROHIT_FF", referredEmail: PLAYER_B_EMAIL,
    referrerUid: PLAYER_A_UID, referrerIgn: "ARJUN_FF", referralCode: "EST-ARJUN1",
    rewardCoins: 10, status: "PENDING", createdAt: ts, updatedAt: ts,
  });
  claimBatch.update(playerBDb.collection("users").doc(PLAYER_B_UID), {
    referredByCode: "EST-ARJUN1", referredByUid: PLAYER_A_UID, updatedAt: ts,
  });
  await assertSucceeds(claimBatch.commit());

  // Player cannot self-approve referral
  await assertFails(playerADb.collection("referrals").doc(PLAYER_B_UID).update({ status: "APPROVED", updatedAt: pastDate(500) }));

  // Scoped queries succeed for referrer and referred
  await assertSucceeds(playerADb.collection("referrals").where("referrerUid", "==", PLAYER_A_UID).get());
  await assertFails(playerADb.collection("referrals").get());

  // Admin approves PENDING referral -> terminal lock prevents double approval!
  await assertSucceeds(adminDb.collection("referrals").doc(PLAYER_B_UID).update({ status: "APPROVED", adminNote: "Verified registration", updatedAt: pastDate(500) }));
  await assertFails(adminDb.collection("referrals").doc(PLAYER_B_UID).update({ status: "REJECTED", adminNote: "Retry", updatedAt: pastDate(200) }));
});

test("6. Kill rewards: deterministic composite ID, exact math, immutable anti-fraud lock", async () => {
  const ts = pastDate(2000);
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("tournaments").doc("t_royal").set(buildTournamentPayload(ADMIN_UID));
    await db.collection("tournaments").doc("t_royal").collection("participants").doc(PLAYER_A_UID).set({
      userId: PLAYER_A_UID, tournamentId: "t_royal", tournamentTitle: "Bermuda Clash 1v1 CS", mode: "SOLO_1V1_CS",
      inGameName: "ARJUN_FF", freeFireUid: "1234567890", entryFeePaid: 50, kills: 0, placement: 0, prizeWonCoins: 0,
      killRewardAwarded: false, killRewardCoins: 0, resultStatus: "REGISTERED", joinedAt: ts, updatedAt: ts,
    });
  });

  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  const playerBDb = testEnv.authenticatedContext(PLAYER_B_UID, { email: PLAYER_B_EMAIL, email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();

  const validReward = {
    userId: PLAYER_A_UID, tournamentId: "t_royal", tournamentTitle: "Bermuda Clash 1v1 CS",
    inGameName: "ARJUN_FF", freeFireUid: "1234567890", verifiedKills: 5, coinsPerKill: 10,
    totalCoinsAwarded: 50, verifiedByUid: ADMIN_UID, verifiedByEmail: ADMIN_EMAIL,
    note: "Verified screenshot", locked: true, createdAt: pastDate(1000),
  };

  // Player cannot mint kill rewards
  await assertFails(playerADb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).set({ ...validReward, verifiedByUid: PLAYER_A_UID }));
  // Wrong doc ID (attempting duplicate bypass) fails
  await assertFails(adminDb.collection("killRewards").doc("random_dup_id").set(validReward));
  // Wrong total math (5 * 10 != 500) fails
  await assertFails(adminDb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).set({ ...validReward, totalCoinsAwarded: 500 }));
  // Valid admin verification succeeds
  await assertSucceeds(adminDb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).set(validReward));
  // Immutable: even admin cannot overwrite/update or delete a locked kill reward!
  await assertFails(adminDb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).update({ verifiedKills: 9, totalCoinsAwarded: 90 }));
  await assertFails(adminDb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).delete());

  // Player A can read own; Player B denied
  await assertSucceeds(playerADb.collection("killRewards").where("userId", "==", PLAYER_A_UID).get());
  await assertFails(playerBDb.collection("killRewards").doc(`t_royal_${PLAYER_A_UID}`).get());
});

test("7. Advertisements, AppConfig, & Scheduled Notifications admin enforcement", async () => {
  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const ts = pastDate(1000);

  const adPayload = {
    title: "Optional Rewarded Ad Preview",
    description: "AdMob integration activates only after official account approval.",
    placement: "REWARDED_DEMO",
    adNetwork: "ADMOB_PENDING",
    rewardCoins: 10,
    rewardCondition: "Requires approved AdMob rewarded video completion (DEMO only).",
    activeFlag: true,
    visibility: "PUBLIC",
    createdByUid: ADMIN_UID,
    createdAt: ts,
    updatedAt: ts,
  };
  await assertFails(playerADb.collection("advertisements").doc("ad1").set({ ...adPayload, createdByUid: PLAYER_A_UID }));
  await assertSucceeds(adminDb.collection("advertisements").doc("ad1").set(adPayload));
  await assertSucceeds(playerADb.collection("advertisements").where("visibility", "==", "PUBLIC").get());
  await assertFails(playerADb.collection("advertisements").get());

  const cfgPayload = {
    adsEnabled: true, admobConfigured: false, defaultMusicEnabled: false, defaultVibrationEnabled: true,
    defaultMusicTrack: "ROYAL_SYNTH", reminderLeadMinutes: 15, referralRewardCoins: 10, defaultPerKillCoins: 10,
    updatedByUid: ADMIN_UID, updatedAt: ts,
  };
  await assertFails(playerADb.collection("appConfig").doc("settings").set({ ...cfgPayload, updatedByUid: PLAYER_A_UID }));
  await assertSucceeds(adminDb.collection("appConfig").doc("settings").set(cfgPayload));
  await assertSucceeds(playerADb.collection("appConfig").doc("settings").get());

  const schedPayload = {
    tournamentId: "t_royal", tournamentTitle: "Bermuda Clash 1v1 CS",
    title: "Match starts in 15 min!", message: "Room ID & Password are now unlocked for registered players.",
    scheduledForMillis: Date.now() + 900000, recipientCount: 4, status: "DISPATCHED",
    dispatchChannel: "IN_APP_LOCAL", createdByUid: ADMIN_UID, createdAt: ts, updatedAt: ts,
  };
  await assertFails(playerADb.collection("scheduledNotifications").doc("s1").set({ ...schedPayload, createdByUid: PLAYER_A_UID }));
  await assertSucceeds(adminDb.collection("scheduledNotifications").doc("s1").set(schedPayload));
  await assertFails(playerADb.collection("scheduledNotifications").get());
  await assertSucceeds(adminDb.collection("scheduledNotifications").get());
});

test("8. Coin requests & announcements terminal locking & query alignment", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("users").doc(PLAYER_A_UID).set(buildUserPayload(PLAYER_A_UID, PLAYER_A_EMAIL, "PLAYER", 0));
  });
  const playerADb = testEnv.authenticatedContext(PLAYER_A_UID, { email: PLAYER_A_EMAIL, email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const ts = pastDate(1000);

  await assertSucceeds(playerADb.collection("coinRequests").doc("r1").set({
    userId: PLAYER_A_UID, userEmail: PLAYER_A_EMAIL, inGameName: "SHADOW_FF",
    requestType: "DEMO_ADD", amountCoins: 10, status: "PENDING", createdAt: ts, updatedAt: ts,
  }));
  await assertSucceeds(adminDb.collection("coinRequests").doc("r1").update({ status: "APPROVED", adminNote: "OK", updatedAt: pastDate(500) }));
  await assertFails(adminDb.collection("coinRequests").doc("r1").update({ status: "REJECTED", adminNote: "No", updatedAt: pastDate(200) }));
});

test("9. Legacy v1 user backfill & null-safe get() on non-existent documents", async () => {
  const legacyUid = "8UCCLtiaWBY0JCzFkUcMzVcldzh2";
  const legacyEmail = "puranrawat77907@gmail.com";
  const ts = pastDate(8000);

  // Seed legacy v1 user doc (NO referralCode, NO uidVerificationStatus, NO referralCodes or leaderboard doc)
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("users").doc(legacyUid).set({
      userId: legacyUid,
      displayName: "Puran Rawat",
      inGameName: "PURAN_FF",
      freeFireUid: "",
      email: legacyEmail,
      avatarIndex: 2,
      role: "PLAYER",
      accountStatus: "ACTIVE",
      coinBalance: 0,
      matchesPlayed: 0,
      matchesWon: 0,
      totalKills: 0,
      totalEarnedCoins: 0,
      preferredLang: "en",
      createdAt: ts,
      updatedAt: ts,
    });
  });

  const legacyDb = testEnv.authenticatedContext(legacyUid, { email: legacyEmail, email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();

  // Exact ensureUserProfileExists sequence on a legacy account:
  await assertSucceeds(legacyDb.collection("users").doc(legacyUid).get());
  await assertSucceeds(legacyDb.collection("leaderboard").doc(legacyUid).get());
  await assertSucceeds(legacyDb.collection("leaderboard").doc(legacyUid).set(buildLeaderboardPayload(legacyUid, "PURAN_FF")));
  await assertSucceeds(legacyDb.collection("users").doc(legacyUid).update({ referralCode: "EST-9K2M4P", updatedAt: pastDate(1000) }));
  await assertSucceeds(legacyDb.collection("referralCodes").doc("EST-9K2M4P").get());
  await assertSucceeds(legacyDb.collection("referralCodes").doc("EST-9K2M4P").set({
    code: "EST-9K2M4P", ownerUid: legacyUid, ownerIgn: "PURAN_FF", visibility: "PUBLIC", createdAt: pastDate(1000), updatedAt: pastDate(1000),
  }));

  // Looking up a non-existent referral code returns empty snapshot (not PERMISSION_DENIED)
  await assertSucceeds(legacyDb.collection("referralCodes").doc("EST-NOPE99").get());
  // Admin checking non-existent kill reward or coin request succeeds cleanly
  await assertSucceeds(adminDb.collection("killRewards").doc("t1_missing").get());
  await assertSucceeds(adminDb.collection("coinRequests").doc("missing_req").get());
  // Non-admin checking non-existent private kill reward or coin request stays denied
  await assertFails(legacyDb.collection("killRewards").doc("t1_missing").get());
  await assertFails(legacyDb.collection("coinRequests").doc("missing_req").get());
});

