package com.example.data

import android.content.Context
import com.example.R
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

/**
 * Modular repository for upgraded community & admin collections:
 * - UID verification workflow
 * - Referral System (`/referralCodes/{code}`, `/referrals/{referredUid}`)
 * - Duplicate-proof Kill Rewards (`/killRewards/{tournamentId}_{userId}`)
 * - Match Reminders & Scheduled Notifications (`/scheduledNotifications/{schedId}`)
 * - Transparent Advertisements (`/advertisements/{adId}`)
 * - Global App Config (`/appConfig/settings`)
 */
class CommunityRepository(private val db: FirebaseFirestore) {

    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private val auth get() = Firebase.auth
    private val est = DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
    private val referralCodeRegex = Regex("^EST-[A-Z0-9]{4,10}$")

    private fun requireUser(): FirebaseUser =
        auth.currentUser
            ?: throw IllegalStateException("Please sign in with Google first.")

    private fun requireAdmin(): FirebaseUser {
        val user = requireUser()
        require(AdminConfig.isVerifiedAdminUser(user)) {
            "Admin authorization required."
        }
        return user
    }

    private fun <T> Flow<T>.logAndRethrow(uid: String, op: OperationType, path: String): Flow<T> =
        catch { error ->
            val firestoreError = generateSequence(error) { it.cause }
                .filterIsInstance<FirebaseFirestoreException>()
                .firstOrNull()
            if (firestoreError == null && error is CancellationException) throw error
            val toLog = firestoreError ?: (error as? Exception)
            if (toLog != null && auth.currentUser?.uid == uid) {
                handleFirestoreError(toLog, op, path)
            }
            throw error
        }

    // =========================================================================
    // REAL-TIME STREAMS (Rule-aligned filters + Kotlin sorting)
    // =========================================================================
    fun observeMyReferralsOut(uid: String): Flow<List<ReferralRecord>> = flow {
        val path = "referrals"
        emitAll(
            db.collection("referrals")
                .whereEqualTo("referrerUid", uid)
                .snapshots()
                .map { snap ->
                    snap.toObjects(ReferralRecord::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeMyReferralClaim(uid: String): Flow<ReferralRecord?> = flow {
        val path = "referrals/$uid"
        emitAll(
            db.collection("referrals").document(uid).snapshots()
                .map { snap -> if (snap.exists()) snap.toObject(ReferralRecord::class.java, est) else null }
                .logAndRethrow(uid, OperationType.GET, path)
        )
    }

    fun observeMyKillRewards(uid: String): Flow<List<KillRewardRecord>> = flow {
        val path = "killRewards"
        emitAll(
            db.collection("killRewards")
                .whereEqualTo("userId", uid)
                .snapshots()
                .map { snap ->
                    snap.toObjects(KillRewardRecord::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeAdvertisements(uid: String): Flow<List<AdvertisementItem>> = flow {
        val path = "advertisements"
        emitAll(
            db.collection("advertisements")
                .whereEqualTo("visibility", "PUBLIC")
                .snapshots()
                .map { snap ->
                    snap.toObjects(AdvertisementItem::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeAppConfig(uid: String): Flow<AppConfigSettings> = flow {
        val path = "appConfig/settings"
        emitAll(
            db.collection("appConfig").document("settings").snapshots()
                .map { snap ->
                    if (snap.exists()) snap.toObject(AppConfigSettings::class.java, est) ?: AppConfigSettings()
                    else AppConfigSettings()
                }
                .logAndRethrow(uid, OperationType.GET, path)
        )
    }

    fun observeAllReferralsAdmin(uid: String): Flow<List<ReferralRecord>> = flow {
        val path = "referrals"
        emitAll(
            db.collection("referrals").snapshots()
                .map { snap ->
                    snap.toObjects(ReferralRecord::class.java, est)
                        .sortedWith(
                            compareBy<ReferralRecord> {
                                when (it.parsedStatus()) {
                                    ReferralStatus.PENDING -> 0
                                    ReferralStatus.APPROVED -> 1
                                    ReferralStatus.REJECTED -> 2
                                }
                            }.thenByDescending { it.createdAt?.toDate()?.time ?: 0L }
                        )
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeAllKillRewardsAdmin(uid: String): Flow<List<KillRewardRecord>> = flow {
        val path = "killRewards"
        emitAll(
            db.collection("killRewards").snapshots()
                .map { snap ->
                    snap.toObjects(KillRewardRecord::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeScheduledNotificationsAdmin(uid: String): Flow<List<ScheduledNotification>> = flow {
        val path = "scheduledNotifications"
        emitAll(
            db.collection("scheduledNotifications").snapshots()
                .map { snap ->
                    snap.toObjects(ScheduledNotification::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    // =========================================================================
    // PLAYER ACTIONS
    // =========================================================================
    suspend fun requestUidVerification(freeFireUid: String): Result<Unit> {
        val user = requireUser()
        val path = "users/${user.uid}"
        return try {
            val cleanUid = freeFireUid.trim()
            require(cleanUid.length in 5..20) { "Enter a valid Free Fire MAX UID (5–20 characters)." }
            db.collection("users").document(user.uid).update(
                mapOf(
                    "freeFireUid" to cleanUid,
                    "uidVerificationStatus" to UidVerificationStatus.PENDING.wire,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun submitReferralCode(rawCode: String, myIgn: String): Result<Unit> {
        val user = requireUser()
        val uid = user.uid
        val path = "referrals/$uid"
        return try {
            val code = rawCode.trim().uppercase()
            require(referralCodeRegex.matches(code)) {
                "Invalid referral code format. Use format EST-XXXXXX."
            }
            val codeRef = db.collection("referralCodes").document(code)
            val codeSnap = codeRef.get().await()
            if (!codeSnap.exists()) {
                throw IllegalArgumentException("Referral code not found. Check spelling and try again.")
            }
            val referrerUid = codeSnap.getString("ownerUid")
                ?: throw IllegalStateException("Referral code is invalid.")
            val referrerIgn = (codeSnap.getString("ownerIgn") ?: "PLAYER").take(40)
            require(referrerUid != uid) { "You cannot claim your own referral code." }

            val email = user.email?.trim() ?: throw IllegalStateException("Verified email required.")
            val cleanMyIgn = myIgn.trim().ifEmpty { "PLAYER" }.take(40)
            val referralRef = db.collection("referrals").document(uid)
            val userRef = db.collection("users").document(uid)

            db.runTransaction { tx ->
                val existingRef = tx.get(referralRef)
                val mySnap = tx.get(userRef)
                if (existingRef.exists()) {
                    throw IllegalStateException("You have already submitted a referral code.")
                }
                if (!mySnap.exists()) {
                    throw IllegalStateException("Player profile not found.")
                }
                val alreadyReferred = mySnap.getString("referredByUid").orEmpty()
                if (alreadyReferred.isNotBlank()) {
                    throw IllegalStateException("A referral code is already linked to your account.")
                }

                tx.set(
                    referralRef,
                    mapOf(
                        "referredUid" to uid,
                        "referredIgn" to cleanMyIgn,
                        "referredEmail" to email.take(120),
                        "referrerUid" to referrerUid,
                        "referrerIgn" to referrerIgn,
                        "referralCode" to code,
                        "rewardCoins" to AdminConfig.REFERRAL_REWARD_COINS,
                        "status" to ReferralStatus.PENDING.wire,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                tx.update(
                    userRef,
                    mapOf(
                        "referredByCode" to code,
                        "referredByUid" to referrerUid,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                Unit
            }.await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun savePlayerMatchReminder(tournament: Tournament, formattedTime: String): Result<Unit> {
        val user = requireUser()
        val path = "users/${user.uid}/notifications"
        return try {
            val nRef = db.collection("users").document(user.uid).collection("notifications").document()
            nRef.set(
                mapOf(
                    "userId" to user.uid,
                    "title" to "Reminder Set: ${tournament.title}".take(100),
                    "message" to "Match scheduled for $formattedTime (${tournament.mapName}). Room ID & Password unlock in your tournament vault before launch.".take(400),
                    "category" to "MATCH_REMINDER",
                    "readFlag" to false,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    // =========================================================================
    // ADMIN ACTIONS (Server-verified via firestore.rules `isAdmin()`)
    // =========================================================================
    suspend fun verifyPlayerUidAdmin(
        targetUid: String,
        newIgn: String,
        newFreeFireUid: String,
        newStatus: UidVerificationStatus,
        note: String
    ): Result<Unit> {
        val path = "users/$targetUid"
        return try {
            requireAdmin()
            val cleanIgn = newIgn.trim()
            val cleanUid = newFreeFireUid.trim()
            val cleanNote = note.trim().takeIf { it.isNotEmpty() }?.take(200)
            require(cleanIgn.length in 1..40) { "IGN must be 1–40 characters." }
            require(cleanUid.length <= 20) { "Free Fire MAX UID must be 20 characters or fewer." }

            val userRef = db.collection("users").document(targetUid)
            val lbRef = db.collection("leaderboard").document(targetUid)
            val notifRef = userRef.collection("notifications").document()

            val batch = db.batch()
            batch.update(
                userRef,
                mapOf(
                    "inGameName" to cleanIgn,
                    "freeFireUid" to cleanUid,
                    "uidVerificationStatus" to newStatus.wire,
                    "uidVerificationNote" to cleanNote,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            if (lbRef.get().await().exists()) {
                batch.update(
                    lbRef,
                    mapOf(
                        "inGameName" to cleanIgn,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
            }
            val msgBody = when (newStatus) {
                UidVerificationStatus.VERIFIED -> "Your Free Fire MAX UID ($cleanUid) and IGN ($cleanIgn) have been verified by Admin."
                UidVerificationStatus.REJECTED -> "Your UID verification was rejected. ${cleanNote ?: "Please check your UID and re-submit."}"
                UidVerificationStatus.PENDING -> "Your UID ($cleanUid) is marked PENDING admin review."
                UidVerificationStatus.UNVERIFIED -> "Your UID verification status was reset to UNVERIFIED."
            }
            batch.set(
                notifRef,
                mapOf(
                    "userId" to targetUid,
                    "title" to "UID Status: ${newStatus.wire}".take(100),
                    "message" to msgBody.take(400),
                    "category" to "UID_VERIFICATION",
                    "readFlag" to false,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun reviewReferralAdmin(
        referredUid: String,
        approve: Boolean,
        adminNote: String
    ): Result<Unit> {
        val path = "referrals/$referredUid"
        return try {
            requireAdmin()
            val cleanNote = adminNote.trim().takeIf { it.isNotEmpty() }?.take(200)
            val refDoc = db.collection("referrals").document(referredUid)

            db.runTransaction { tx ->
                val refSnap = tx.get(refDoc)
                if (!refSnap.exists()) throw IllegalStateException("Referral record not found.")
                val curStatus = refSnap.getString("status") ?: ReferralStatus.PENDING.wire
                if (curStatus != ReferralStatus.PENDING.wire) {
                    throw IllegalStateException("Referral has already been reviewed ($curStatus).")
                }
                val referrerUid = refSnap.getString("referrerUid")
                    ?: throw IllegalStateException("Missing referrer UID.")
                val referredIgn = refSnap.getString("referredIgn") ?: "PLAYER"
                val rewardCoins = (refSnap.get("rewardCoins") as? Number)?.toLong()
                    ?: AdminConfig.REFERRAL_REWARD_COINS

                val referrerRef = db.collection("users").document(referrerUid)
                val referrerSnap = if (approve) tx.get(referrerRef) else null

                val nextStatus = if (approve) ReferralStatus.APPROVED.wire else ReferralStatus.REJECTED.wire
                tx.update(
                    refDoc,
                    mapOf(
                        "status" to nextStatus,
                        "adminNote" to cleanNote,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )

                if (approve && referrerSnap != null && referrerSnap.exists()) {
                    val curBal = (referrerSnap.get("coinBalance") as? Number)?.toLong() ?: 0L
                    val curEarned = (referrerSnap.get("totalEarnedCoins") as? Number)?.toLong() ?: 0L
                    val curRefCount = (referrerSnap.get("referralCount") as? Number)?.toLong() ?: 0L
                    val curRefCoins = (referrerSnap.get("referralRewardCoins") as? Number)?.toLong() ?: 0L
                    val newBal = curBal + rewardCoins

                    tx.update(
                        referrerRef,
                        mapOf(
                            "coinBalance" to newBal,
                            "totalEarnedCoins" to (curEarned + rewardCoins),
                            "referralCount" to (curRefCount + 1L),
                            "referralRewardCoins" to (curRefCoins + rewardCoins),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                    tx.set(
                        referrerRef.collection("transactions").document(),
                        mapOf(
                            "userId" to referrerUid,
                            "txType" to "REFERRAL_REWARD",
                            "amountCoins" to rewardCoins,
                            "balanceAfter" to newBal,
                            "title" to "Referral Bonus: $referredIgn (+$rewardCoins Demo)".take(100),
                            "referenceId" to referredUid,
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                    tx.set(
                        referrerRef.collection("notifications").document(),
                        mapOf(
                            "userId" to referrerUid,
                            "title" to "Referral Approved (+$rewardCoins Demo Coins)".take(100),
                            "message" to "Your invited friend $referredIgn passed verification! +$rewardCoins non-redeemable demo coins added to your wallet.".take(400),
                            "category" to "REFERRAL_REWARD",
                            "readFlag" to false,
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                val referredNotifRef = db.collection("users").document(referredUid)
                    .collection("notifications").document()
                tx.set(
                    referredNotifRef,
                    mapOf(
                        "userId" to referredUid,
                        "title" to if (approve) "Referral Verified!" else "Referral Rejected",
                        "message" to if (approve) {
                            "Your referral link was verified and your friend received +$rewardCoins demo coins."
                        } else {
                            "Your referral claim was rejected. ${cleanNote ?: "Anti-fraud verification check failed."}"
                        }.take(400),
                        "category" to "REFERRAL_REWARD",
                        "readFlag" to false,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                Unit
            }.await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    /**
     * Duplicate-proof atomic verified kill reward payout.
     * Uses deterministic composite ID `${tournamentId}_${participantUid}` on `/killRewards`,
     * enforced immutable (`allow update, delete: if false`) in `firestore.rules`.
     */
    suspend fun verifyAndAwardKillRewardAdmin(
        tournamentId: String,
        participantUid: String,
        verifiedKills: Long,
        coinsPerKill: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
        note: String = ""
    ): Result<Long> {
        val rewardId = "${tournamentId}_${participantUid}"
        val path = "killRewards/$rewardId"
        return try {
            val admin = requireAdmin()
            require(verifiedKills in 1L..200L) { "Verified kills must be between 1 and 200." }
            require(coinsPerKill in 1L..5000L) { "Coins per kill must be 1–5,000 demo coins." }
            val totalCoins = verifiedKills * coinsPerKill
            val adminEmail = (admin.email ?: AdminConfig.PRIMARY_ADMIN_EMAIL).take(120)
            val cleanNote = note.trim().takeIf { it.isNotEmpty() }?.take(200)

            val rewardRef = db.collection("killRewards").document(rewardId)
            val pRef = db.collection("tournaments").document(tournamentId)
                .collection("participants").document(participantUid)
            val uRef = db.collection("users").document(participantUid)
            val lbRef = db.collection("leaderboard").document(participantUid)
            val hRef = uRef.collection("history").document(tournamentId)

            db.runTransaction { tx ->
                val existingReward = tx.get(rewardRef)
                if (existingReward.exists()) {
                    throw IllegalStateException("Kill reward already paid & locked for this player in this tournament.")
                }
                val pSnap = tx.get(pRef)
                val uSnap = tx.get(uRef)
                val lbSnap = tx.get(lbRef)
                val hSnap = tx.get(hRef)

                if (!pSnap.exists()) throw IllegalStateException("Participant record not found.")
                if (!uSnap.exists()) throw IllegalStateException("Player profile not found.")
                if (pSnap.getBoolean("killRewardAwarded") == true) {
                    throw IllegalStateException("Duplicate kill reward blocked — already awarded.")
                }

                val tTitle = (pSnap.getString("tournamentTitle") ?: "Tournament").take(80)
                val ign = (pSnap.getString("inGameName") ?: "PLAYER").take(40)
                val ffUid = (pSnap.getString("freeFireUid")?.trim()?.takeIf { it.isNotEmpty() } ?: "PENDING").take(20)
                val prevKills = (pSnap.get("kills") as? Number)?.toLong() ?: 0L
                val deltaKills = (verifiedKills - prevKills).coerceAtLeast(0L)

                val curBal = (uSnap.get("coinBalance") as? Number)?.toLong() ?: 0L
                val curEarned = (uSnap.get("totalEarnedCoins") as? Number)?.toLong() ?: 0L
                val curKillCoins = (uSnap.get("killRewardCoins") as? Number)?.toLong() ?: 0L
                val curTotalKills = (uSnap.get("totalKills") as? Number)?.toLong() ?: 0L
                val curWins = (uSnap.get("matchesWon") as? Number)?.toLong() ?: 0L
                val curPlayed = (uSnap.get("matchesPlayed") as? Number)?.toLong() ?: 0L

                val newBal = curBal + totalCoins
                val newTotalKills = curTotalKills + deltaKills
                val newEarned = curEarned + totalCoins
                val newRankPoints = (curWins * 100L + newTotalKills * 10L + curPlayed * 5L).coerceAtLeast(0L)

                val rewardPayload = mapOf<String, Any?>(
                    "userId" to participantUid,
                    "tournamentId" to tournamentId,
                    "tournamentTitle" to tTitle,
                    "inGameName" to ign,
                    "freeFireUid" to ffUid,
                    "verifiedKills" to verifiedKills,
                    "coinsPerKill" to coinsPerKill,
                    "totalCoinsAwarded" to totalCoins,
                    "verifiedByUid" to admin.uid,
                    "verifiedByEmail" to adminEmail,
                    "note" to cleanNote,
                    "locked" to true,
                    "createdAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }

                tx.set(rewardRef, rewardPayload)
                tx.update(
                    pRef,
                    mapOf(
                        "kills" to maxOf(prevKills, verifiedKills),
                        "killRewardAwarded" to true,
                        "killRewardCoins" to totalCoins,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (hSnap.exists()) {
                    tx.update(
                        hRef,
                        mapOf(
                            "kills" to maxOf(prevKills, verifiedKills),
                            "killRewardAwarded" to true,
                            "killRewardCoins" to totalCoins,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.update(
                    uRef,
                    mapOf(
                        "coinBalance" to newBal,
                        "totalKills" to newTotalKills,
                        "totalEarnedCoins" to newEarned,
                        "killRewardCoins" to (curKillCoins + totalCoins),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (lbSnap.exists()) {
                    tx.update(
                        lbRef,
                        mapOf(
                            "totalKills" to newTotalKills,
                            "totalEarnedCoins" to newEarned,
                            "rankPoints" to newRankPoints,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.set(
                    uRef.collection("transactions").document(),
                    mapOf(
                        "userId" to participantUid,
                        "txType" to "KILL_REWARD",
                        "amountCoins" to totalCoins,
                        "balanceAfter" to newBal,
                        "title" to "Kill Reward: $verifiedKills×$coinsPerKill ($tTitle)".take(100),
                        "referenceId" to rewardId,
                        "createdAt" to FieldValue.serverTimestamp()
                    )
                )
                tx.set(
                    uRef.collection("notifications").document(),
                    mapOf(
                        "userId" to participantUid,
                        "title" to "Kill Reward: +$totalCoins Demo Coins".take(100),
                        "message" to "Verified $verifiedKills kills × $coinsPerKill demo coins in $tTitle. Credited to your demo wallet (duplicate-proof lock enabled).".take(400),
                        "category" to "KILL_REWARD",
                        "readFlag" to false,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                Unit
            }.await()
            Result.success(totalCoins)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun scheduleOrDispatchMatchNotificationAdmin(
        tournament: Tournament,
        title: String,
        message: String,
        scheduledForMillis: Long,
        dispatchNow: Boolean
    ): Result<Int> {
        val docRef = db.collection("scheduledNotifications").document()
        return try {
            val admin = requireAdmin()
            val cleanTitle = title.trim()
            val cleanMsg = message.trim()
            require(cleanTitle.length in 2..100) { "Title must be 2–100 characters." }
            require(cleanMsg.length in 2..400) { "Message must be 2–400 characters." }

            val recipients = tournament.participantUids.distinct().take(400)
            val batch = db.batch()
            if (dispatchNow) {
                recipients.forEach { pUid ->
                    val nRef = db.collection("users").document(pUid).collection("notifications").document()
                    batch.set(
                        nRef,
                        mapOf(
                            "userId" to pUid,
                            "title" to cleanTitle,
                            "message" to cleanMsg,
                            "category" to "MATCH_REMINDER",
                            "readFlag" to false,
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
            }
            batch.set(
                docRef,
                mapOf(
                    "tournamentId" to tournament.id,
                    "tournamentTitle" to tournament.title.take(80),
                    "title" to cleanTitle,
                    "message" to cleanMsg,
                    "scheduledForMillis" to scheduledForMillis.coerceAtLeast(1L),
                    "recipientCount" to recipients.size.toLong(),
                    "status" to if (dispatchNow) "DISPATCHED" else "SCHEDULED",
                    "dispatchChannel" to if (dispatchNow) "IN_APP_LOCAL" else "FCM_PENDING",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            batch.commit().await()
            Result.success(recipients.size)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    suspend fun dispatchExistingScheduledNotificationAdmin(
        item: ScheduledNotification,
        participantUids: List<String>
    ): Result<Int> {
        val path = "scheduledNotifications/${item.id}"
        return try {
            requireAdmin()
            val recipients = participantUids.distinct().take(400)
            val batch = db.batch()
            recipients.forEach { pUid ->
                val nRef = db.collection("users").document(pUid).collection("notifications").document()
                batch.set(
                    nRef,
                    mapOf(
                        "userId" to pUid,
                        "title" to item.title.take(100),
                        "message" to item.message.take(400),
                        "category" to "MATCH_REMINDER",
                        "readFlag" to false,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
            }
            batch.update(
                db.collection("scheduledNotifications").document(item.id),
                mapOf(
                    "status" to "DISPATCHED",
                    "dispatchChannel" to "IN_APP_LOCAL",
                    "recipientCount" to recipients.size.toLong(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            batch.commit().await()
            Result.success(recipients.size)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun saveAdvertisementAdmin(draft: AdvertisementDraft): Result<Unit> {
        var path = "advertisements"
        return try {
            val admin = requireAdmin()
            val cleanTitle = draft.title.trim()
            val cleanDesc = draft.description.trim()
            val cleanCond = draft.rewardCondition.trim()
            require(cleanTitle.length in 2..80) { "Ad title must be 2–80 characters." }
            require(cleanDesc.length in 2..300) { "Ad description must be 2–300 characters." }
            require(cleanCond.length in 2..260) { "Reward condition must be 2–260 characters." }
            val safeCoins = draft.rewardCoins.coerceIn(0L, 50L)

            if (draft.id.isNullOrBlank()) {
                val ref = db.collection("advertisements").document()
                path = ref.path
                val payload = mapOf<String, Any?>(
                    "title" to cleanTitle,
                    "titleHi" to draft.titleHi.trim().takeIf { it.isNotEmpty() }?.take(100),
                    "description" to cleanDesc,
                    "descriptionHi" to draft.descriptionHi.trim().takeIf { it.isNotEmpty() }?.take(360),
                    "placement" to draft.placement.wire,
                    "adNetwork" to draft.adNetwork.wire,
                    "rewardCoins" to safeCoins,
                    "rewardCondition" to cleanCond,
                    "ctaLabel" to draft.ctaLabel.trim().takeIf { it.isNotEmpty() }?.take(40),
                    "ctaUrl" to draft.ctaUrl.trim().takeIf { it.isNotEmpty() }?.take(300),
                    "activeFlag" to draft.activeFlag,
                    "visibility" to "PUBLIC",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }
                ref.set(payload).await()
            } else {
                val ref = db.collection("advertisements").document(draft.id)
                path = ref.path
                ref.update(
                    mapOf(
                        "title" to cleanTitle,
                        "titleHi" to draft.titleHi.trim().takeIf { it.isNotEmpty() }?.take(100),
                        "description" to cleanDesc,
                        "descriptionHi" to draft.descriptionHi.trim().takeIf { it.isNotEmpty() }?.take(360),
                        "placement" to draft.placement.wire,
                        "adNetwork" to draft.adNetwork.wire,
                        "rewardCoins" to safeCoins,
                        "rewardCondition" to cleanCond,
                        "ctaLabel" to draft.ctaLabel.trim().takeIf { it.isNotEmpty() }?.take(40),
                        "ctaUrl" to draft.ctaUrl.trim().takeIf { it.isNotEmpty() }?.take(300),
                        "activeFlag" to draft.activeFlag,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun toggleAdvertisementAdmin(adId: String, active: Boolean): Result<Unit> {
        val path = "advertisements/$adId"
        return try {
            requireAdmin()
            db.collection("advertisements").document(adId).update(
                mapOf(
                    "activeFlag" to active,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun deleteAdvertisementAdmin(adId: String): Result<Unit> {
        val path = "advertisements/$adId"
        return try {
            requireAdmin()
            db.collection("advertisements").document(adId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    suspend fun saveAppConfigAdmin(settings: AppConfigSettings): Result<Unit> {
        val path = "appConfig/settings"
        return try {
            val admin = requireAdmin()
            val safeTrack = if (settings.defaultMusicTrack in setOf("ROYAL_SYNTH", "BATTLE_PULSE", "SILENT")) {
                settings.defaultMusicTrack
            } else {
                "ROYAL_SYNTH"
            }
            db.collection("appConfig").document("settings").set(
                mapOf(
                    "adsEnabled" to settings.adsEnabled,
                    "admobConfigured" to settings.admobConfigured,
                    "defaultMusicEnabled" to settings.defaultMusicEnabled,
                    "defaultVibrationEnabled" to settings.defaultVibrationEnabled,
                    "defaultMusicTrack" to safeTrack,
                    "reminderLeadMinutes" to settings.reminderLeadMinutes.coerceIn(5L, 180L),
                    "referralRewardCoins" to settings.referralRewardCoins.coerceIn(1L, 100L),
                    "defaultPerKillCoins" to settings.defaultPerKillCoins.coerceIn(1L, 500L),
                    "updatedByUid" to admin.uid,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }
}
