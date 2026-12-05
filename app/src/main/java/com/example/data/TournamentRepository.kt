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

class TournamentRepository(private val db: FirebaseFirestore) {

    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private val auth get() = Firebase.auth
    private val est = DocumentSnapshot.ServerTimestampBehavior.ESTIMATE

    private fun requireUser(): FirebaseUser =
        auth.currentUser
            ?: throw IllegalStateException("User must be signed in with Google before accessing Firestore.")

    private fun requireUserId(): String = requireUser().uid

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
    // ACCOUNT BOOTSTRAP (Player starts at 0 coins; verified Admin at 5000 coins)
    // =========================================================================
    suspend fun ensureUserProfileExists(preferredLang: String): Result<UserProfile> {
        val user = auth.currentUser ?: return Result.failure(IllegalStateException("Not signed in"))
        val uid = user.uid
        var activePath = "users/$uid"
        var activeOp = OperationType.GET
        return try {
            val userRef = db.collection("users").document(uid)
            val snap = userRef.get().await()
            if (snap.exists()) {
                var existing = snap.toObject(UserProfile::class.java, est)
                    ?: throw IllegalStateException("Failed to deserialize profile")
                // Ensure public leaderboard mirror exists
                val lbRef = db.collection("leaderboard").document(uid)
                activePath = "leaderboard/$uid"
                activeOp = OperationType.GET
                if (!lbRef.get().await().exists()) {
                    activeOp = OperationType.CREATE
                    lbRef.set(buildLeaderboardCreateMap(uid, existing.displayName, existing.inGameName, existing.photoUrl, existing.avatarIndex)).await()
                }
                // Backfill unique referralCode & /referralCodes/{code} doc for existing accounts
                val desiredCode = existing.referralCode.ifBlank { AdminConfig.generateReferralCode(uid) }
                if (existing.referralCode.isBlank() && existing.accountStatus == "ACTIVE") {
                    activePath = "users/$uid"
                    activeOp = OperationType.UPDATE
                    userRef.update(
                        mapOf(
                            "referralCode" to desiredCode,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    ).await()
                    existing = existing.copy(referralCode = desiredCode)
                }
                val codeRef = db.collection("referralCodes").document(desiredCode)
                activePath = "referralCodes/$desiredCode"
                activeOp = OperationType.GET
                if (!codeRef.get().await().exists()) {
                    activeOp = OperationType.CREATE
                    codeRef.set(
                        mapOf(
                            "code" to desiredCode,
                            "ownerUid" to uid,
                            "ownerIgn" to existing.inGameName.ifBlank { "PLAYER" }.take(40),
                            "visibility" to "PUBLIC",
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    ).await()
                }
                Result.success(existing)
            } else {
                activePath = "users/$uid"
                activeOp = OperationType.CREATE
                val verifiedAdmin = AdminConfig.isVerifiedAdminUser(user)
                val email = user.email?.trim() ?: throw IllegalStateException("Verified Google email is required")
                val safeDisplay = (user.displayName?.trim()?.takeIf { it.isNotEmpty() }
                    ?: email.substringBefore("@")).take(60)
                val safeIgn = safeDisplay.replace(" ", "_").uppercase().take(24).ifEmpty { "PLAYER" }
                val startCoins = if (verifiedAdmin) AdminConfig.ADMIN_STARTING_COINS else AdminConfig.PLAYER_STARTING_COINS
                val role = if (verifiedAdmin) "ADMIN" else "PLAYER"
                val lang = if (preferredLang == "hi") "hi" else "en"
                val photoUrl = user.photoUrl?.toString()?.take(500)
                val avatarIdx = (uid.hashCode().toLong() and 0x7L)
                val refCode = AdminConfig.generateReferralCode(uid)

                val userMap = mutableMapOf<String, Any?>(
                    "userId" to uid,
                    "displayName" to safeDisplay,
                    "inGameName" to safeIgn,
                    "freeFireUid" to "",
                    "uidVerificationStatus" to UidVerificationStatus.UNVERIFIED.wire,
                    "email" to email,
                    "photoUrl" to photoUrl,
                    "avatarIndex" to avatarIdx,
                    "role" to role,
                    "accountStatus" to "ACTIVE",
                    "coinBalance" to startCoins,
                    "matchesPlayed" to 0L,
                    "matchesWon" to 0L,
                    "totalKills" to 0L,
                    "totalEarnedCoins" to 0L,
                    "killRewardCoins" to 0L,
                    "referralCode" to refCode,
                    "referralCount" to 0L,
                    "referralRewardCoins" to 0L,
                    "preferredLang" to lang,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }

                val batch = db.batch()
                batch.set(userRef, userMap)
                batch.set(
                    db.collection("leaderboard").document(uid),
                    buildLeaderboardCreateMap(uid, safeDisplay, safeIgn, photoUrl, avatarIdx)
                )
                batch.set(
                    db.collection("referralCodes").document(refCode),
                    mapOf(
                        "code" to refCode,
                        "ownerUid" to uid,
                        "ownerIgn" to safeIgn,
                        "visibility" to "PUBLIC",
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (verifiedAdmin) {
                    batch.set(
                        db.collection("admins").document(uid),
                        mapOf(
                            "userId" to uid,
                            "email" to email,
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                    val txRef = userRef.collection("transactions").document()
                    batch.set(
                        txRef,
                        mapOf(
                            "userId" to uid,
                            "txType" to "SIGNUP_BONUS",
                            "amountCoins" to startCoins,
                            "balanceAfter" to startCoins,
                            "title" to "Admin Starting Demo Wallet (5,000 Coins)",
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                batch.commit().await()

                val created = userRef.get().await().toObject(UserProfile::class.java, est)
                    ?: UserProfile(
                        id = uid,
                        userId = uid,
                        displayName = safeDisplay,
                        inGameName = safeIgn,
                        uidVerificationStatus = UidVerificationStatus.UNVERIFIED.wire,
                        email = email,
                        photoUrl = photoUrl,
                        avatarIndex = avatarIdx,
                        role = role,
                        accountStatus = "ACTIVE",
                        coinBalance = startCoins,
                        referralCode = refCode,
                        preferredLang = lang
                    )
                Result.success(created)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, activeOp, activePath)
            Result.failure(e)
        }
    }

    private fun buildLeaderboardCreateMap(
        uid: String,
        displayName: String,
        ign: String,
        photoUrl: String?,
        avatarIdx: Long
    ): Map<String, Any> = mapOf<String, Any?>(
        "userId" to uid,
        "displayName" to displayName.take(60),
        "inGameName" to ign.take(40),
        "photoUrl" to photoUrl?.take(500),
        "avatarIndex" to avatarIdx.coerceIn(0L, 7L),
        "matchesPlayed" to 0L,
        "matchesWon" to 0L,
        "totalKills" to 0L,
        "totalEarnedCoins" to 0L,
        "rankPoints" to 0L,
        "accountStatus" to "ACTIVE",
        "visibility" to "PUBLIC",
        "updatedAt" to FieldValue.serverTimestamp()
    ).filterValues { it != null }.mapValues { it.value!! }

    // =========================================================================
    // REAL-TIME STREAMS (Strict rule-aligned filters; Kotlin sorting -> zero index crashes)
    // =========================================================================
    fun observeMyProfile(uid: String): Flow<UserProfile?> = flow {
        val path = "users/$uid"
        emitAll(
            db.collection("users").document(uid).snapshots()
                .map { snap -> if (snap.exists()) snap.toObject(UserProfile::class.java, est) else null }
                .logAndRethrow(uid, OperationType.GET, path)
        )
    }

    fun observeTournaments(uid: String): Flow<List<Tournament>> = flow {
        val path = "tournaments"
        emitAll(
            db.collection("tournaments")
                .whereEqualTo("visibility", "PUBLIC")
                .snapshots()
                .map { snap ->
                    snap.toObjects(Tournament::class.java, est)
                        .sortedWith(
                            compareBy<Tournament> {
                                when (it.parsedStatus()) {
                                    TournamentStatus.LIVE -> 0
                                    TournamentStatus.UPCOMING -> 1
                                    TournamentStatus.COMPLETED -> 2
                                    TournamentStatus.CANCELLED -> 3
                                }
                            }.thenBy { it.scheduledAtMillis }
                        )
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeLeaderboard(uid: String): Flow<List<LeaderboardEntry>> = flow {
        val path = "leaderboard"
        emitAll(
            db.collection("leaderboard")
                .whereEqualTo("visibility", "PUBLIC")
                .snapshots()
                .map { snap ->
                    snap.toObjects(LeaderboardEntry::class.java, est)
                        .filter { it.accountStatus == "ACTIVE" }
                        .sortedWith(
                            compareByDescending<LeaderboardEntry> { it.rankPoints }
                                .thenByDescending { it.matchesWon }
                                .thenByDescending { it.totalKills }
                        )
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeAnnouncements(uid: String): Flow<List<Announcement>> = flow {
        val path = "announcements"
        emitAll(
            db.collection("announcements")
                .whereEqualTo("visibility", "PUBLIC")
                .snapshots()
                .map { snap ->
                    snap.toObjects(Announcement::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeMyHistory(uid: String): Flow<List<MatchHistoryItem>> = flow {
        val path = "users/$uid/history"
        emitAll(
            db.collection("users").document(uid).collection("history")
                .snapshots()
                .map { snap ->
                    snap.toObjects(MatchHistoryItem::class.java, est)
                        .sortedByDescending { it.joinedAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeMyTransactions(uid: String): Flow<List<WalletTransaction>> = flow {
        val path = "users/$uid/transactions"
        emitAll(
            db.collection("users").document(uid).collection("transactions")
                .snapshots()
                .map { snap ->
                    snap.toObjects(WalletTransaction::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeMyCoinRequests(uid: String): Flow<List<CoinRequest>> = flow {
        val path = "coinRequests"
        emitAll(
            db.collection("coinRequests")
                .whereEqualTo("userId", uid)
                .snapshots()
                .map { snap ->
                    snap.toObjects(CoinRequest::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeMyNotifications(uid: String): Flow<List<PlayerNotification>> = flow {
        val path = "users/$uid/notifications"
        emitAll(
            db.collection("users").document(uid).collection("notifications")
                .snapshots()
                .map { snap ->
                    snap.toObjects(PlayerNotification::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    // Admin-only streams (gated by isVerifiedAdminUser in ViewModel AND Firestore rules)
    fun observeAllUsersAdmin(uid: String): Flow<List<UserProfile>> = flow {
        val path = "users"
        emitAll(
            db.collection("users").snapshots()
                .map { snap ->
                    snap.toObjects(UserProfile::class.java, est)
                        .sortedByDescending { it.createdAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeAllCoinRequestsAdmin(uid: String): Flow<List<CoinRequest>> = flow {
        val path = "coinRequests"
        emitAll(
            db.collection("coinRequests").snapshots()
                .map { snap ->
                    snap.toObjects(CoinRequest::class.java, est)
                        .sortedWith(
                            compareBy<CoinRequest> { if (it.status == "PENDING") 0 else 1 }
                                .thenByDescending { it.createdAt?.toDate()?.time ?: 0L }
                        )
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    fun observeTournamentParticipantsAdmin(uid: String, tournamentId: String): Flow<List<TournamentParticipant>> = flow {
        val path = "tournaments/$tournamentId/participants"
        emitAll(
            db.collection("tournaments").document(tournamentId)
                .collection("participants")
                .snapshots()
                .map { snap ->
                    snap.toObjects(TournamentParticipant::class.java, est)
                        .sortedBy { it.joinedAt?.toDate()?.time ?: 0L }
                }
                .logAndRethrow(uid, OperationType.LIST, path)
        )
    }

    // =========================================================================
    // PROTECTED ROOM SECRET FETCH (Only admin OR registered participant passes rules)
    // =========================================================================
    suspend fun fetchRoomSecret(tournamentId: String): Result<RoomSecret?> {
        val path = "tournaments/$tournamentId/secrets/room"
        return try {
            requireUserId()
            require(tournamentId.isNotBlank()) { "Invalid tournament ID" }
            val snap = db.collection("tournaments").document(tournamentId)
                .collection("secrets").document("room")
                .get().await()
            val secret = if (snap.exists()) snap.toObject(RoomSecret::class.java, est) else null
            Result.success(secret)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.GET, path)
            Result.failure(e)
        }
    }

    // =========================================================================
    // PLAYER MUTATIONS
    // =========================================================================
    suspend fun updatePlayerProfile(
        displayName: String,
        inGameName: String,
        freeFireUid: String,
        avatarIndex: Long,
        upiPreview: String?,
        preferredLang: String
    ): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Not signed in"))
        val path = "users/$uid"
        return try {
            val cleanDisplay = displayName.trim()
            val cleanIgn = inGameName.trim()
            val cleanFfUid = freeFireUid.trim()
            val cleanUpi = upiPreview?.trim()?.takeIf { it.isNotEmpty() }
            val cleanLang = if (preferredLang == "hi") "hi" else "en"

            require(cleanDisplay.length in 1..60) { "Display name must be 1–60 characters." }
            require(cleanIgn.length in 1..40) { "In-Game Name must be 1–40 characters." }
            require(cleanFfUid.length <= 20) { "Free Fire UID must be 20 characters or fewer." }
            require(cleanUpi == null || cleanUpi.length <= 80) { "UPI preview must be 80 characters or fewer." }

            val userRef = db.collection("users").document(uid)
            val currentSnap = userRef.get().await()
            val prevUid = currentSnap.getString("freeFireUid").orEmpty().trim()
            val prevStatus = currentSnap.getString("uidVerificationStatus") ?: UidVerificationStatus.UNVERIFIED.wire
            val refCode = currentSnap.getString("referralCode").orEmpty()

            val userUpdates = mutableMapOf<String, Any?>(
                "displayName" to cleanDisplay,
                "inGameName" to cleanIgn,
                "freeFireUid" to cleanFfUid,
                "avatarIndex" to avatarIndex.coerceIn(0L, 7L),
                "upiPreview" to cleanUpi,
                "preferredLang" to cleanLang,
                "updatedAt" to FieldValue.serverTimestamp()
            )
            // Players can NEVER self-verify to VERIFIED; changing/adding a UID moves status to PENDING for admin check
            if (cleanFfUid.isEmpty()) {
                if (prevStatus != UidVerificationStatus.UNVERIFIED.wire) {
                    userUpdates["uidVerificationStatus"] = UidVerificationStatus.UNVERIFIED.wire
                }
            } else if (cleanFfUid != prevUid || prevStatus == UidVerificationStatus.UNVERIFIED.wire || prevStatus == UidVerificationStatus.REJECTED.wire) {
                userUpdates["uidVerificationStatus"] = UidVerificationStatus.PENDING.wire
            }

            val batch = db.batch()
            batch.update(userRef, userUpdates)
            batch.update(
                db.collection("leaderboard").document(uid),
                mapOf(
                    "displayName" to cleanDisplay,
                    "inGameName" to cleanIgn,
                    "avatarIndex" to avatarIndex.coerceIn(0L, 7L),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            if (refCode.isNotBlank()) {
                val codeRef = db.collection("referralCodes").document(refCode)
                if (codeRef.get().await().exists()) {
                    batch.update(
                        codeRef,
                        mapOf(
                            "ownerIgn" to cleanIgn,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
            }
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun syncLanguagePreference(preferredLang: String): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.success(Unit)
        val path = "users/$uid"
        return try {
            val cleanLang = if (preferredLang == "hi") "hi" else "en"
            db.collection("users").document(uid).update(
                mapOf(
                    "preferredLang" to cleanLang,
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

    /**
     * Atomic tournament join inside Firestore transaction:
     * Deducts demo coins (if paid), registers participant, updates slots, leaderboard, history, ledger & notification.
     */
    suspend fun joinTournament(
        tournamentId: String,
        inGameName: String,
        freeFireUid: String,
        partnerName: String?,
        partnerUid: String?
    ): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Not signed in"))
        val path = "tournaments/$tournamentId/participants/$uid"
        return try {
            val cleanIgn = inGameName.trim()
            val cleanFfUid = freeFireUid.trim()
            val cleanPartner = partnerName?.trim()?.takeIf { it.isNotEmpty() }
            val cleanPartnerUid = partnerUid?.trim()?.takeIf { it.isNotEmpty() }

            require(tournamentId.isNotBlank()) { "Invalid tournament" }
            require(cleanIgn.length in 1..40) { "Enter a valid In-Game Name (1–40 chars)." }
            require(cleanFfUid.length in 1..20) { "Enter a valid Free Fire UID (1–20 chars)." }

            val tournamentRef = db.collection("tournaments").document(tournamentId)
            val participantRef = tournamentRef.collection("participants").document(uid)
            val userRef = db.collection("users").document(uid)
            val leaderboardRef = db.collection("leaderboard").document(uid)
            val historyRef = userRef.collection("history").document(tournamentId)
            val txRef = userRef.collection("transactions").document()
            val notifRef = userRef.collection("notifications").document()

            db.runTransaction { tx ->
                val tSnap = tx.get(tournamentRef)
                if (!tSnap.exists()) throw IllegalStateException("Tournament no longer exists.")
                val uSnap = tx.get(userRef)
                if (!uSnap.exists()) throw IllegalStateException("Player profile not initialized.")
                val lbSnap = tx.get(leaderboardRef)

                val accountStatus = uSnap.getString("accountStatus") ?: "ACTIVE"
                if (accountStatus != "ACTIVE") {
                    throw IllegalStateException("Suspended accounts cannot join tournaments.")
                }

                val status = tSnap.getString("status") ?: "CANCELLED"
                if (status != TournamentStatus.UPCOMING.wire) {
                    throw IllegalStateException("Registration is closed for this tournament.")
                }

                val mode = tSnap.getString("mode") ?: TournamentMode.SOLO_1V1_CS.wire
                if (mode == TournamentMode.DUO_2V2_CS.wire && (cleanPartner == null || cleanPartnerUid == null)) {
                    throw IllegalStateException("2v2 CS requires your teammate's IGN and UID.")
                }

                val maxSlots = (tSnap.get("maxSlots") as? Number)?.toLong() ?: 0L
                val filledSlots = (tSnap.get("filledSlots") as? Number)?.toLong() ?: 0L
                val existingUids = (tSnap.get("participantUids") as? List<*>)
                    ?.mapNotNull { it as? String }
                    ?: emptyList()

                if (uid in existingUids) {
                    throw IllegalStateException("You have already joined this tournament.")
                }
                if (filledSlots >= maxSlots) {
                    throw IllegalStateException("All slots are full.")
                }

                val entryType = tSnap.getString("entryType") ?: EntryType.FREE.wire
                val entryFee = (tSnap.get("entryFeeCoins") as? Number)?.toLong() ?: 0L
                val title = (tSnap.getString("title") ?: "Tournament").take(80)
                val mapName = (tSnap.getString("mapName") ?: "Bermuda Full Map").take(40)

                val currentBalance = (uSnap.get("coinBalance") as? Number)?.toLong() ?: 0L
                val currentMatches = (uSnap.get("matchesPlayed") as? Number)?.toLong() ?: 0L
                if (currentBalance < entryFee) {
                    throw IllegalStateException("INSUFFICIENT_COINS")
                }

                val newBalance = currentBalance - entryFee
                val newUids = existingUids + uid

                val participantPayload = mapOf<String, Any?>(
                    "userId" to uid,
                    "tournamentId" to tournamentId,
                    "tournamentTitle" to title,
                    "mode" to mode,
                    "inGameName" to cleanIgn,
                    "freeFireUid" to cleanFfUid,
                    "partnerName" to cleanPartner,
                    "partnerUid" to cleanPartnerUid,
                    "entryFeePaid" to entryFee,
                    "kills" to 0L,
                    "placement" to 0L,
                    "prizeWonCoins" to 0L,
                    "resultStatus" to ResultStatus.REGISTERED.wire,
                    "joinedAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }

                tx.set(participantRef, participantPayload)
                tx.update(
                    tournamentRef,
                    mapOf(
                        "filledSlots" to (filledSlots + 1L),
                        "participantUids" to newUids,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                tx.update(
                    userRef,
                    mapOf(
                        "coinBalance" to newBalance,
                        "matchesPlayed" to (currentMatches + 1L),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (lbSnap.exists()) {
                    val lbMatches = (lbSnap.get("matchesPlayed") as? Number)?.toLong() ?: 0L
                    val lbPoints = (lbSnap.get("rankPoints") as? Number)?.toLong() ?: 0L
                    tx.update(
                        leaderboardRef,
                        mapOf(
                            "matchesPlayed" to (lbMatches + 1L),
                            "rankPoints" to (lbPoints + 5L),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.set(
                    historyRef,
                    mapOf(
                        "userId" to uid,
                        "tournamentId" to tournamentId,
                        "tournamentTitle" to title,
                        "mode" to mode,
                        "mapName" to mapName,
                        "entryType" to entryType,
                        "entryFeePaid" to entryFee,
                        "kills" to 0L,
                        "placement" to 0L,
                        "prizeWonCoins" to 0L,
                        "resultStatus" to ResultStatus.REGISTERED.wire,
                        "joinedAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (entryFee > 0L) {
                    tx.set(
                        txRef,
                        mapOf(
                            "userId" to uid,
                            "txType" to "ENTRY_FEE",
                            "amountCoins" to -entryFee,
                            "balanceAfter" to newBalance,
                            "title" to "Demo Entry: $title".take(100),
                            "referenceId" to tournamentId,
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.set(
                    notifRef,
                    mapOf(
                        "userId" to uid,
                        "title" to "Slot Confirmed: $title".take(100),
                        "message" to "You joined as $cleanIgn. Open tournament details to check the protected Room ID & Password vault.".take(400),
                        "category" to "TOURNAMENT_JOIN",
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
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun submitDemoCoinRequest(
        requestType: CoinRequestType,
        amountCoins: Long,
        inGameName: String,
        upiPreview: String?,
        note: String?
    ): Result<Unit> {
        val user = auth.currentUser ?: return Result.failure(IllegalStateException("Not signed in"))
        val docRef = db.collection("coinRequests").document()
        return try {
            require(amountCoins in 5L..50000L) { "Demo coin amount must be between 5 and 50,000." }
            val cleanIgn = inGameName.trim().ifEmpty { "PLAYER" }.take(40)
            val cleanUpi = upiPreview?.trim()?.takeIf { it.isNotEmpty() }?.take(80)
            val cleanNote = note?.trim()?.takeIf { it.isNotEmpty() }?.take(200)
            val email = (user.email ?: "unknown@gmail.com").take(120)

            val payload = mapOf<String, Any?>(
                "userId" to user.uid,
                "userEmail" to email,
                "inGameName" to cleanIgn,
                "requestType" to requestType.wire,
                "amountCoins" to amountCoins,
                "upiPreview" to cleanUpi,
                "note" to cleanNote,
                "status" to CoinRequestStatus.PENDING.wire,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            docRef.set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    suspend fun markNotificationRead(notifId: String): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Not signed in"))
        val path = "users/$uid/notifications/$notifId"
        return try {
            db.collection("users").document(uid)
                .collection("notifications").document(notifId)
                .update(
                    mapOf(
                        "readFlag" to true,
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

    suspend fun markAllNotificationsRead(unreadIds: List<String>): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.success(Unit)
        if (unreadIds.isEmpty()) return Result.success(Unit)
        val path = "users/$uid/notifications"
        return try {
            val batch = db.batch()
            unreadIds.take(50).forEach { id ->
                batch.update(
                    db.collection("users").document(uid).collection("notifications").document(id),
                    mapOf("readFlag" to true, "updatedAt" to FieldValue.serverTimestamp())
                )
            }
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    // =========================================================================
    // ADMIN MUTATIONS (Enforced server-side by firestore.rules `isAdmin()`)
    // =========================================================================
    suspend fun saveTournamentAdmin(draft: TournamentDraft): Result<String> {
        var path = "tournaments"
        return try {
            val admin = requireAdmin()
            val cleanTitle = draft.title.trim()
            val cleanTitleHi = draft.titleHi.trim().takeIf { it.isNotEmpty() }?.take(100)
            val cleanMap = draft.mapName.trim()
            val cleanRules = draft.rulesSummary.trim().take(600)
            val effectiveFee = if (draft.entryType == EntryType.FREE) 0L else draft.entryFeeCoins.coerceIn(1L, 10000L)

            require(cleanTitle.length in 3..80) { "Title must be 3–80 characters." }
            require(cleanMap.length in 2..40) { "Map name must be 2–40 characters." }
            require(draft.maxSlots in 2L..100L) { "Slots must be between 2 and 100." }
            require(draft.prizePoolCoins in 0L..100000L) { "Prize pool must be 0–100,000 demo coins." }
            require(draft.perKillCoins in 0L..5000L) { "Per-kill reward must be 0–5,000 demo coins." }

            if (draft.id.isNullOrBlank()) {
                val docRef = db.collection("tournaments").document()
                path = docRef.path
                val payload = mapOf<String, Any?>(
                    "title" to cleanTitle,
                    "titleHi" to cleanTitleHi,
                    "mode" to draft.mode.wire,
                    "mapName" to cleanMap,
                    "entryType" to draft.entryType.wire,
                    "entryFeeCoins" to effectiveFee,
                    "prizePoolCoins" to draft.prizePoolCoins,
                    "perKillCoins" to draft.perKillCoins,
                    "maxSlots" to draft.maxSlots,
                    "filledSlots" to 0L,
                    "participantUids" to emptyList<String>(),
                    "status" to draft.status.wire,
                    "scheduledAtMillis" to draft.scheduledAtMillis.coerceAtLeast(1L),
                    "rulesSummary" to cleanRules,
                    "bannerType" to draft.bannerType.wire,
                    "roomReady" to false,
                    "visibility" to "PUBLIC",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }
                docRef.set(payload).await()
                Result.success(docRef.id)
            } else {
                val docRef = db.collection("tournaments").document(draft.id)
                path = docRef.path
                val updates = mutableMapOf<String, Any?>(
                    "title" to cleanTitle,
                    "titleHi" to cleanTitleHi,
                    "mode" to draft.mode.wire,
                    "mapName" to cleanMap,
                    "entryType" to draft.entryType.wire,
                    "entryFeeCoins" to effectiveFee,
                    "prizePoolCoins" to draft.prizePoolCoins,
                    "perKillCoins" to draft.perKillCoins,
                    "maxSlots" to draft.maxSlots,
                    "status" to draft.status.wire,
                    "scheduledAtMillis" to draft.scheduledAtMillis.coerceAtLeast(1L),
                    "rulesSummary" to cleanRules,
                    "bannerType" to draft.bannerType.wire,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                docRef.update(updates).await()
                Result.success(draft.id)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun deleteTournamentAdmin(tournamentId: String): Result<Unit> {
        val path = "tournaments/$tournamentId"
        return try {
            requireAdmin()
            db.collection("tournaments").document(tournamentId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    suspend fun saveRoomSecretAdmin(
        tournamentId: String,
        roomId: String,
        roomPassword: String,
        serverRegion: String,
        notes: String?,
        notifyParticipants: Boolean = true
    ): Result<Int> {
        val path = "tournaments/$tournamentId/secrets/room"
        return try {
            requireAdmin()
            val cleanRoomId = roomId.trim()
            val cleanPass = roomPassword.trim()
            val cleanServer = serverRegion.trim().ifEmpty { "India" }.take(40)
            val cleanNotes = notes?.trim()?.takeIf { it.isNotEmpty() }?.take(200)

            require(cleanRoomId.length in 1..40) { "Room ID must be 1–40 characters." }
            require(cleanPass.length in 1..40) { "Room Password must be 1–40 characters." }

            val tRef = db.collection("tournaments").document(tournamentId)
            val tSnap = tRef.get().await()
            val tTitle = tSnap.getString("title") ?: "Tournament"
            val participantUids = (tSnap.get("participantUids") as? List<*>)
                ?.filterIsInstance<String>()
                ?.distinct()
                .orEmpty()

            val secretRef = tRef.collection("secrets").document("room")
            val payload = mapOf<String, Any?>(
                "tournamentId" to tournamentId,
                "roomId" to cleanRoomId,
                "roomPassword" to cleanPass,
                "serverRegion" to cleanServer,
                "notes" to cleanNotes,
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            val batch = db.batch()
            batch.set(secretRef, payload)
            batch.update(
                tRef,
                mapOf(
                    "roomReady" to true,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            var notified = 0
            if (notifyParticipants && participantUids.isNotEmpty()) {
                participantUids.take(400).forEach { pUid ->
                    val nRef = db.collection("users").document(pUid).collection("notifications").document()
                    batch.set(
                        nRef,
                        mapOf(
                            "userId" to pUid,
                            "title" to "Room Ready: $tTitle".take(100),
                            "message" to "Custom Room ID & Password are now unlocked in your tournament Room Vault (Server: $cleanServer). Fair play strictly enforced.".take(400),
                            "category" to "ROOM_READY",
                            "readFlag" to false,
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                    notified++
                }
            }
            batch.commit().await()
            Result.success(notified)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun recordMatchResultAdmin(
        tournamentId: String,
        participantUid: String,
        kills: Long,
        placement: Long,
        prizeCoins: Long,
        resultStatus: ResultStatus,
        markTournamentCompleted: Boolean
    ): Result<Unit> {
        val path = "tournaments/$tournamentId/participants/$participantUid"
        return try {
            requireAdmin()
            require(kills in 0L..200L) { "Kills must be 0–200." }
            require(placement in 0L..100L) { "Placement must be 0–100." }
            require(prizeCoins in 0L..100000L) { "Demo prize must be 0–100,000 coins." }

            val tRef = db.collection("tournaments").document(tournamentId)
            val pRef = tRef.collection("participants").document(participantUid)
            val uRef = db.collection("users").document(participantUid)
            val lbRef = db.collection("leaderboard").document(participantUid)
            val hRef = uRef.collection("history").document(tournamentId)
            val txRef = uRef.collection("transactions").document()
            val notifRef = uRef.collection("notifications").document()

            db.runTransaction { tx ->
                val pSnap = tx.get(pRef)
                val uSnap = tx.get(uRef)
                val lbSnap = tx.get(lbRef)
                val hSnap = tx.get(hRef)
                if (!pSnap.exists()) throw IllegalStateException("Participant record not found.")
                if (!uSnap.exists()) throw IllegalStateException("Player profile not found.")

                val prevKills = (pSnap.get("kills") as? Number)?.toLong() ?: 0L
                val prevPrize = (pSnap.get("prizeWonCoins") as? Number)?.toLong() ?: 0L
                val prevStatus = pSnap.getString("resultStatus") ?: ResultStatus.REGISTERED.wire
                val ign = pSnap.getString("inGameName") ?: "PLAYER"
                val tTitle = pSnap.getString("tournamentTitle") ?: "Tournament"

                val deltaKills = kills - prevKills
                val deltaPrize = prizeCoins - prevPrize
                val wasWinner = prevStatus == ResultStatus.WINNER.wire
                val isNowWinner = resultStatus == ResultStatus.WINNER
                val deltaWin = (if (isNowWinner) 1L else 0L) - (if (wasWinner) 1L else 0L)

                val uBal = ((uSnap.get("coinBalance") as? Number)?.toLong() ?: 0L) + deltaPrize
                val uKills = (((uSnap.get("totalKills") as? Number)?.toLong() ?: 0L) + deltaKills).coerceAtLeast(0L)
                val uWins = (((uSnap.get("matchesWon") as? Number)?.toLong() ?: 0L) + deltaWin).coerceAtLeast(0L)
                val uEarned = (((uSnap.get("totalEarnedCoins") as? Number)?.toLong() ?: 0L) + deltaPrize).coerceAtLeast(0L)
                val uPlayed = (uSnap.get("matchesPlayed") as? Number)?.toLong() ?: 0L
                val safeBal = uBal.coerceAtLeast(0L)
                val newRankPoints = (uWins * 100L + uKills * 10L + uPlayed * 5L).coerceAtLeast(0L)

                tx.update(
                    pRef,
                    mapOf(
                        "kills" to kills,
                        "placement" to placement,
                        "prizeWonCoins" to prizeCoins,
                        "resultStatus" to resultStatus.wire,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (hSnap.exists()) {
                    tx.update(
                        hRef,
                        mapOf(
                            "kills" to kills,
                            "placement" to placement,
                            "prizeWonCoins" to prizeCoins,
                            "resultStatus" to resultStatus.wire,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.update(
                    uRef,
                    mapOf(
                        "coinBalance" to safeBal,
                        "totalKills" to uKills,
                        "matchesWon" to uWins,
                        "totalEarnedCoins" to uEarned,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                if (lbSnap.exists()) {
                    tx.update(
                        lbRef,
                        mapOf(
                            "totalKills" to uKills,
                            "matchesWon" to uWins,
                            "totalEarnedCoins" to uEarned,
                            "rankPoints" to newRankPoints,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }

                val tUpdates = mutableMapOf<String, Any?>(
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (isNowWinner) {
                    tUpdates["winnerUid"] = participantUid
                    tUpdates["winnerName"] = ign.take(60)
                } else if (resultStatus == ResultStatus.RUNNER_UP) {
                    tUpdates["runnerUpName"] = ign.take(60)
                }
                if (markTournamentCompleted) {
                    tUpdates["status"] = TournamentStatus.COMPLETED.wire
                }
                if (tUpdates.size > 1) {
                    tx.update(tRef, tUpdates)
                }

                if (deltaPrize != 0L) {
                    tx.set(
                        txRef,
                        mapOf(
                            "userId" to participantUid,
                            "txType" to if (deltaPrize > 0L) "PRIZE_WIN" else "ADMIN_DEBIT",
                            "amountCoins" to deltaPrize,
                            "balanceAfter" to safeBal,
                            "title" to "Demo Prize: $tTitle".take(100),
                            "referenceId" to tournamentId,
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
                tx.set(
                    notifRef,
                    mapOf(
                        "userId" to participantUid,
                        "title" to "Match Result: $tTitle".take(100),
                        "message" to "Status: ${resultStatus.wire} • Kills: $kills • Demo Prize: +$prizeCoins virtual coins.".take(400),
                        "category" to "PRIZE_WIN",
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

    suspend fun adjustUserCoinsAdmin(
        targetUserId: String,
        deltaCoins: Long,
        reason: String
    ): Result<Unit> {
        val path = "users/$targetUserId"
        return try {
            requireAdmin()
            require(deltaCoins != 0L && deltaCoins in -100000L..100000L) {
                "Coin adjustment must be non-zero (-100,000 to +100,000)."
            }
            val cleanReason = reason.trim().ifEmpty {
                if (deltaCoins > 0) "Admin Demo Coin Credit" else "Admin Demo Coin Deduction"
            }.take(100)

            val uRef = db.collection("users").document(targetUserId)
            val txRef = uRef.collection("transactions").document()
            val notifRef = uRef.collection("notifications").document()

            db.runTransaction { tx ->
                val snap = tx.get(uRef)
                if (!snap.exists()) throw IllegalStateException("Player not found.")
                val current = (snap.get("coinBalance") as? Number)?.toLong() ?: 0L
                val next = (current + deltaCoins).coerceAtLeast(0L)
                val actualDelta = next - current

                tx.update(
                    uRef,
                    mapOf(
                        "coinBalance" to next,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                tx.set(
                    txRef,
                    mapOf(
                        "userId" to targetUserId,
                        "txType" to if (actualDelta >= 0L) "ADMIN_CREDIT" else "ADMIN_DEBIT",
                        "amountCoins" to actualDelta,
                        "balanceAfter" to next,
                        "title" to cleanReason,
                        "createdAt" to FieldValue.serverTimestamp()
                    )
                )
                tx.set(
                    notifRef,
                    mapOf(
                        "userId" to targetUserId,
                        "title" to if (actualDelta >= 0L) "Demo Coins Credited" else "Demo Coins Deducted",
                        "message" to "$cleanReason (${if (actualDelta >= 0) "+$actualDelta" else "$actualDelta"} virtual demo coins). New balance: $next.".take(400),
                        "category" to "COIN_REQUEST",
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

    suspend fun setUserBanStatusAdmin(
        targetUserId: String,
        ban: Boolean,
        reason: String
    ): Result<Unit> {
        val path = "users/$targetUserId"
        return try {
            requireAdmin()
            val status = if (ban) "BANNED" else "ACTIVE"
            val cleanReason = if (ban) {
                reason.trim().ifEmpty { "Violation of Fair Play Policy (No Hacks / No Cheats)." }.take(250)
            } else {
                null
            }
            val uRef = db.collection("users").document(targetUserId)
            val lbRef = db.collection("leaderboard").document(targetUserId)
            val notifRef = uRef.collection("notifications").document()

            val batch = db.batch()
            batch.update(
                uRef,
                mapOf(
                    "accountStatus" to status,
                    "banReason" to cleanReason,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            if (lbRef.get().await().exists()) {
                batch.update(
                    lbRef,
                    mapOf(
                        "accountStatus" to status,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
            }
            batch.set(
                notifRef,
                mapOf(
                    "userId" to targetUserId,
                    "title" to if (ban) "Account Banned — Fair Play" else "Account Reinstated",
                    "message" to (cleanReason ?: "Your Fair Play standing has been restored to ACTIVE.").take(400),
                    "category" to "FAIR_PLAY",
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

    suspend fun reviewCoinRequestAdmin(
        requestId: String,
        approve: Boolean,
        adminNote: String
    ): Result<Unit> {
        val path = "coinRequests/$requestId"
        return try {
            requireAdmin()
            val reqRef = db.collection("coinRequests").document(requestId)
            val cleanNote = adminNote.trim().take(200).ifEmpty {
                if (approve) "Reviewed in DEMO mode by Admin." else "Request rejected by Admin."
            }

            db.runTransaction { tx ->
                val rSnap = tx.get(reqRef)
                if (!rSnap.exists()) throw IllegalStateException("Request not found.")
                val curStatus = rSnap.getString("status") ?: "REJECTED"
                if (curStatus != CoinRequestStatus.PENDING.wire) {
                    throw IllegalStateException("Request was already $curStatus.")
                }
                val targetUid = rSnap.getString("userId") ?: throw IllegalStateException("Missing userId")
                val reqType = rSnap.getString("requestType") ?: CoinRequestType.DEMO_ADD.wire
                val amount = (rSnap.get("amountCoins") as? Number)?.toLong() ?: 0L

                val uRef = db.collection("users").document(targetUid)
                val uSnap = tx.get(uRef)
                val curBal = (uSnap.get("coinBalance") as? Number)?.toLong() ?: 0L

                val newStatus = if (approve) CoinRequestStatus.APPROVED.wire else CoinRequestStatus.REJECTED.wire
                tx.update(
                    reqRef,
                    mapOf(
                        "status" to newStatus,
                        "adminNote" to cleanNote,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )

                val notifRef = uRef.collection("notifications").document()
                if (approve && reqType == CoinRequestType.DEMO_ADD.wire && uSnap.exists()) {
                    val newBal = curBal + amount
                    tx.update(
                        uRef,
                        mapOf(
                            "coinBalance" to newBal,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                    tx.set(
                        uRef.collection("transactions").document(),
                        mapOf(
                            "userId" to targetUid,
                            "txType" to "DEMO_ADD_APPROVED",
                            "amountCoins" to amount,
                            "balanceAfter" to newBal,
                            "title" to "DEMO Coin Request Approved (+$amount)".take(100),
                            "referenceId" to requestId,
                            "createdAt" to FieldValue.serverTimestamp()
                        )
                    )
                    tx.set(
                        notifRef,
                        mapOf(
                            "userId" to targetUid,
                            "title" to "Demo Request Approved",
                            "message" to "+$amount non-redeemable virtual demo coins added. Note: $cleanNote".take(400),
                            "category" to "COIN_REQUEST",
                            "readFlag" to false,
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                } else {
                    val msg = if (approve && reqType == CoinRequestType.DEMO_WITHDRAW_PREVIEW.wire) {
                        "Demo UI preview logged as reviewed (no real money transfer occurs). Note: $cleanNote"
                    } else {
                        "Your demo coin request ($amount coins) was rejected. Note: $cleanNote"
                    }
                    tx.set(
                        notifRef,
                        mapOf(
                            "userId" to targetUid,
                            "title" to if (approve) "Demo Preview Reviewed" else "Demo Request Rejected",
                            "message" to msg.take(400),
                            "category" to "COIN_REQUEST",
                            "readFlag" to false,
                            "createdAt" to FieldValue.serverTimestamp(),
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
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

    suspend fun postAnnouncementAdmin(
        title: String,
        titleHi: String?,
        message: String,
        messageHi: String?,
        category: AnnouncementCategory,
        highPriority: Boolean
    ): Result<Unit> {
        val docRef = db.collection("announcements").document()
        return try {
            val admin = requireAdmin()
            val cleanTitle = title.trim()
            val cleanMsg = message.trim()
            require(cleanTitle.length in 2..100) { "Headline must be 2–100 characters." }
            require(cleanMsg.length in 2..500) { "Message must be 2–500 characters." }

            val payload = mapOf<String, Any?>(
                "title" to cleanTitle,
                "titleHi" to titleHi?.trim()?.takeIf { it.isNotEmpty() }?.take(120),
                "message" to cleanMsg,
                "messageHi" to messageHi?.trim()?.takeIf { it.isNotEmpty() }?.take(600),
                "category" to category.wire,
                "priority" to if (highPriority) "HIGH" else "NORMAL",
                "visibility" to "PUBLIC",
                "createdByUid" to admin.uid,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            docRef.set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    suspend fun deleteAnnouncementAdmin(announcementId: String): Result<Unit> {
        val path = "announcements/$announcementId"
        return try {
            requireAdmin()
            db.collection("announcements").document(announcementId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    /**
     * Explicit Admin action to publish 4 ready-to-play 1v1 & 2v2 CS demo tournaments + Fair Play notice.
     */
    suspend fun seedStarterTournamentsAdmin(): Result<Unit> {
        val path = "tournaments"
        return try {
            val admin = requireAdmin()
            val now = System.currentTimeMillis()
            val hour = 3600_000L

            val batch = db.batch()
            val starterSpecs = listOf(
                mapOf(
                    "title" to "Bermuda Crown 1v1 CS (Free)",
                    "titleHi" to "बरमूडा क्राउन 1v1 CS (फ्री)",
                    "mode" to TournamentMode.SOLO_1V1_CS.wire,
                    "mapName" to "Bermuda Full Map",
                    "entryType" to EntryType.FREE.wire,
                    "entryFeeCoins" to 0L,
                    "prizePoolCoins" to 250L,
                    "perKillCoins" to 10L,
                    "maxSlots" to 16L,
                    "scheduledAtMillis" to (now + 2 * hour),
                    "rulesSummary" to "Full Map 1v1 Clash Squad. No Hacks, No Panel/Config, No Emulators. Confirmed cheaters face permanent ban. Demo virtual coin prizes only.",
                    "bannerType" to BannerType.DUEL_1V1.wire
                ),
                mapOf(
                    "title" to "Neon Thunder 1v1 CS Pro",
                    "titleHi" to "नियॉन थंडर 1v1 CS प्रो",
                    "mode" to TournamentMode.SOLO_1V1_CS.wire,
                    "mapName" to "Nexterra Full Map",
                    "entryType" to EntryType.DEMO_COIN.wire,
                    "entryFeeCoins" to 50L,
                    "prizePoolCoins" to 1000L,
                    "perKillCoins" to 25L,
                    "maxSlots" to 16L,
                    "scheduledAtMillis" to (now + 5 * hour),
                    "rulesSummary" to "Paid Demo Entry (50 non-redeemable virtual coins). Headshot only respect, zero toxic chat, screen recording recommended for disputes.",
                    "bannerType" to BannerType.DUEL_1V1.wire
                ),
                mapOf(
                    "title" to "Royal Duo 2v2 CS (Free)",
                    "titleHi" to "रॉयल डुओ 2v2 CS (फ्री)",
                    "mode" to TournamentMode.DUO_2V2_CS.wire,
                    "mapName" to "Purgatory Full Map",
                    "entryType" to EntryType.FREE.wire,
                    "entryFeeCoins" to 0L,
                    "prizePoolCoins" to 500L,
                    "perKillCoins" to 15L,
                    "maxSlots" to 12L,
                    "scheduledAtMillis" to (now + 8 * hour),
                    "rulesSummary" to "Full Map 2v2 CS Squad Duel. Register with your teammate's IGN & Free Fire UID. No teaming, no wall hacks, fair play enforced.",
                    "bannerType" to BannerType.DUO_2V2.wire
                ),
                mapOf(
                    "title" to "Gold Max 2v2 CS Championship",
                    "titleHi" to "गोल्ड मैक्स 2v2 CS चैंपियनशिप",
                    "mode" to TournamentMode.DUO_2V2_CS.wire,
                    "mapName" to "Kalahari Full Map",
                    "entryType" to EntryType.DEMO_COIN.wire,
                    "entryFeeCoins" to 100L,
                    "prizePoolCoins" to 2500L,
                    "perKillCoins" to 40L,
                    "maxSlots" to 16L,
                    "scheduledAtMillis" to (now + 24 * hour),
                    "rulesSummary" to "Flagship 2v2 Demo Championship. Room ID & Password unlock automatically inside the vault 15 minutes before launch for registered duos.",
                    "bannerType" to BannerType.ARENA.wire
                )
            )

            starterSpecs.forEach { spec ->
                val ref = db.collection("tournaments").document()
                val full = spec + mapOf(
                    "filledSlots" to 0L,
                    "participantUids" to emptyList<String>(),
                    "status" to TournamentStatus.UPCOMING.wire,
                    "roomReady" to false,
                    "visibility" to "PUBLIC",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                batch.set(ref, full)
            }

            val noticeRef = db.collection("announcements").document()
            batch.set(
                noticeRef,
                mapOf(
                    "title" to "Zero-Tolerance Fair Play Charter",
                    "titleHi" to "ज़ीरो-टॉलरेंस फेयर प्ले नीति",
                    "message" to "No hacks, no cheats, no horses (account piloting/boosting). 100% Fair Play enforced. Earn 10 demo coins per verified kill & 10 demo coins per verified referral.",
                    "messageHi" to "कोई हैक, चीट या हॉर्स (अकाउंट शेयरिंग/बूस्टिंग) नहीं। 100% फेयर प्ले अनिवार्य। प्रति सत्यापित किल 10 डेमो कॉइन्स और प्रति सत्यापित रेफरल 10 डेमो कॉइन्स।",
                    "category" to AnnouncementCategory.FAIR_PLAY.wire,
                    "priority" to "HIGH",
                    "visibility" to "PUBLIC",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )

            // Seed transparent AdMob-pending rewarded preview item & default global settings
            val starterAdRef = db.collection("advertisements").document("starter_rewarded_preview")
            batch.set(
                starterAdRef,
                mapOf(
                    "title" to "Optional Rewarded Video (Preview)",
                    "titleHi" to "वैकल्पिक रिवॉर्डेड वीडियो (प्रीव्यू)",
                    "description" to "Placeholder slot prepared for Google AdMob after account approval & policy verification. No misleading ads or real-money payouts.",
                    "descriptionHi" to "Google AdMob खाता स्वीकृति के बाद सक्रिय होने वाला प्रीव्यू स्लॉट। कोई भ्रामक विज्ञापन या नकद इनाम नहीं।",
                    "placement" to AdPlacement.REWARDED_DEMO.wire,
                    "adNetwork" to AdNetwork.ADMOB_PENDING.wire,
                    "rewardCoins" to 10L,
                    "rewardCondition" to "Once AdMob is approved & linked, watching a full optional video grants +10 non-redeemable DEMO coins (admin-verified preview only right now).",
                    "ctaLabel" to "Submit Demo Request",
                    "activeFlag" to true,
                    "visibility" to "PUBLIC",
                    "createdByUid" to admin.uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            val configRef = db.collection("appConfig").document("settings")
            batch.set(
                configRef,
                mapOf(
                    "adsEnabled" to true,
                    "admobConfigured" to false,
                    "defaultMusicEnabled" to false,
                    "defaultVibrationEnabled" to true,
                    "defaultMusicTrack" to "ROYAL_SYNTH",
                    "reminderLeadMinutes" to 15L,
                    "referralRewardCoins" to AdminConfig.REFERRAL_REWARD_COINS,
                    "defaultPerKillCoins" to AdminConfig.DEFAULT_PER_KILL_COINS,
                    "updatedByUid" to admin.uid,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }
}
