package com.example.data

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp
import java.security.MessageDigest

/**
 * Verified server-matched admin & reward constants.
 * Authoritative enforcement is performed server-side inside `firestore.rules`.
 */
object AdminConfig {
    const val PRIMARY_ADMIN_EMAIL = "admin.puranrawat77907@gmail.com"
    const val ADMIN_STARTING_COINS = 5000L
    const val PLAYER_STARTING_COINS = 0L
    const val REFERRAL_REWARD_COINS = 10L
    const val DEFAULT_PER_KILL_COINS = 10L

    private val VERIFIED_ADMIN_EMAILS = setOf(
        "admin.puranrawat77907@gmail.com",
        "ffreefire77907@gmail.com"
    )

    fun isVerifiedAdminUser(user: FirebaseUser?): Boolean {
        if (user == null || !user.isEmailVerified) return false
        val email = user.email?.trim()?.lowercase() ?: return false
        return email in VERIFIED_ADMIN_EMAILS
    }

    /**
     * Generates a deterministic, uppercase alphanumeric referral code (`EST-XXXXXX`)
     * that strictly satisfies `firestore.rules` regex `^EST-[A-Z0-9]{4,10}$`.
     */
    fun generateReferralCode(uid: String): String {
        val alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        val digest = MessageDigest.getInstance("SHA-256").digest(uid.toByteArray(Charsets.UTF_8))
        val suffix = buildString(6) {
            for (i in 0 until 6) {
                val idx = (digest[i].toInt() and 0xFF) % alphabet.length
                append(alphabet[idx])
            }
        }
        return "EST-$suffix"
    }
}

sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val message: String) : UiState<Nothing>
}

enum class UidVerificationStatus(val wire: String) {
    UNVERIFIED("UNVERIFIED"),
    PENDING("PENDING"),
    VERIFIED("VERIFIED"),
    REJECTED("REJECTED");

    companion object {
        fun fromWire(raw: String?): UidVerificationStatus =
            entries.firstOrNull { it.wire == raw } ?: UNVERIFIED
    }
}

enum class ReferralStatus(val wire: String) {
    PENDING("PENDING"),
    APPROVED("APPROVED"),
    REJECTED("REJECTED");

    companion object {
        fun fromWire(raw: String?): ReferralStatus =
            entries.firstOrNull { it.wire == raw } ?: PENDING
    }
}

enum class AdPlacement(val wire: String) {
    HOME_BANNER("HOME_BANNER"),
    REWARDED_DEMO("REWARDED_DEMO"),
    TOURNAMENT_SPONSOR("TOURNAMENT_SPONSOR");

    companion object {
        fun fromWire(raw: String?): AdPlacement =
            entries.firstOrNull { it.wire == raw } ?: REWARDED_DEMO
    }
}

enum class AdNetwork(val wire: String) {
    ADMOB_PENDING("ADMOB_PENDING"),
    COMMUNITY_HOUSE("COMMUNITY_HOUSE");

    companion object {
        fun fromWire(raw: String?): AdNetwork =
            entries.firstOrNull { it.wire == raw } ?: ADMOB_PENDING
    }
}

enum class TournamentMode(val wire: String) {
    SOLO_1V1_CS("SOLO_1V1_CS"),
    DUO_2V2_CS("DUO_2V2_CS");

    companion object {
        fun fromWire(raw: String?): TournamentMode =
            entries.firstOrNull { it.wire == raw } ?: SOLO_1V1_CS
    }
}

enum class EntryType(val wire: String) {
    FREE("FREE"),
    DEMO_COIN("DEMO_COIN");

    companion object {
        fun fromWire(raw: String?): EntryType =
            entries.firstOrNull { it.wire == raw } ?: FREE
    }
}

enum class TournamentStatus(val wire: String) {
    UPCOMING("UPCOMING"),
    LIVE("LIVE"),
    COMPLETED("COMPLETED"),
    CANCELLED("CANCELLED");

    companion object {
        fun fromWire(raw: String?): TournamentStatus =
            entries.firstOrNull { it.wire == raw } ?: UPCOMING
    }
}

enum class BannerType(val wire: String) {
    ARENA("ARENA"),
    DUEL_1V1("DUEL_1V1"),
    DUO_2V2("DUO_2V2");

    companion object {
        fun fromWire(raw: String?): BannerType =
            entries.firstOrNull { it.wire == raw } ?: ARENA
    }
}

enum class ResultStatus(val wire: String) {
    REGISTERED("REGISTERED"),
    WINNER("WINNER"),
    RUNNER_UP("RUNNER_UP"),
    PLAYED("PLAYED"),
    DISQUALIFIED("DISQUALIFIED");

    companion object {
        fun fromWire(raw: String?): ResultStatus =
            entries.firstOrNull { it.wire == raw } ?: REGISTERED
    }
}

enum class CoinRequestType(val wire: String) {
    DEMO_ADD("DEMO_ADD"),
    DEMO_WITHDRAW_PREVIEW("DEMO_WITHDRAW_PREVIEW");

    companion object {
        fun fromWire(raw: String?): CoinRequestType =
            entries.firstOrNull { it.wire == raw } ?: DEMO_ADD
    }
}

enum class CoinRequestStatus(val wire: String) {
    PENDING("PENDING"),
    APPROVED("APPROVED"),
    REJECTED("REJECTED");

    companion object {
        fun fromWire(raw: String?): CoinRequestStatus =
            entries.firstOrNull { it.wire == raw } ?: PENDING
    }
}

enum class AnnouncementCategory(val wire: String) {
    TOURNAMENT("TOURNAMENT"),
    FAIR_PLAY("FAIR_PLAY"),
    UPDATE("UPDATE"),
    WINNER("WINNER");

    companion object {
        fun fromWire(raw: String?): AnnouncementCategory =
            entries.firstOrNull { it.wire == raw } ?: UPDATE
    }
}

@Keep
@IgnoreExtraProperties
data class UserProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val inGameName: String = "",
    val freeFireUid: String = "",
    val uidVerificationStatus: String = UidVerificationStatus.UNVERIFIED.wire,
    val uidVerificationNote: String? = null,
    val email: String = "",
    val photoUrl: String? = null,
    val avatarIndex: Long = 0L,
    val upiPreview: String? = null,
    val role: String = "PLAYER",
    val accountStatus: String = "ACTIVE",
    val banReason: String? = null,
    val coinBalance: Long = 0L,
    val matchesPlayed: Long = 0L,
    val matchesWon: Long = 0L,
    val totalKills: Long = 0L,
    val totalEarnedCoins: Long = 0L,
    val killRewardCoins: Long = 0L,
    val referralCode: String = "",
    val referredByCode: String? = null,
    val referredByUid: String? = null,
    val referralCount: Long = 0L,
    val referralRewardCoins: Long = 0L,
    val preferredLang: String = "en",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun hasAdminRole(): Boolean = role == "ADMIN"
    fun hasBannedStatus(): Boolean = accountStatus == "BANNED"
    fun parsedUidStatus(): UidVerificationStatus = UidVerificationStatus.fromWire(uidVerificationStatus)
    fun effectiveReferralCode(): String =
        referralCode.ifBlank { if (userId.isNotBlank()) AdminConfig.generateReferralCode(userId) else "" }
    fun winRatePercent(): Int =
        if (matchesPlayed <= 0L) 0 else ((matchesWon * 100.0) / matchesPlayed).toInt().coerceIn(0, 100)
}

@Keep
@IgnoreExtraProperties
data class ReferralCodeDoc(
    @DocumentId val id: String = "",
    val code: String = "",
    val ownerUid: String = "",
    val ownerIgn: String = "",
    val visibility: String = "PUBLIC",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class ReferralRecord(
    @DocumentId val id: String = "",
    val referredUid: String = "",
    val referredIgn: String = "",
    val referredEmail: String = "",
    val referrerUid: String = "",
    val referrerIgn: String = "",
    val referralCode: String = "",
    val rewardCoins: Long = AdminConfig.REFERRAL_REWARD_COINS,
    val status: String = ReferralStatus.PENDING.wire,
    val adminNote: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun parsedStatus(): ReferralStatus = ReferralStatus.fromWire(status)
}

@Keep
@IgnoreExtraProperties
data class KillRewardRecord(
    @DocumentId val id: String = "",
    val userId: String = "",
    val tournamentId: String = "",
    val tournamentTitle: String = "",
    val inGameName: String = "",
    val freeFireUid: String = "",
    val verifiedKills: Long = 0L,
    val coinsPerKill: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
    val totalCoinsAwarded: Long = 0L,
    val verifiedByUid: String = "",
    val verifiedByEmail: String = "",
    val note: String? = null,
    val locked: Boolean = true,
    @ServerTimestamp val createdAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class AdvertisementItem(
    @DocumentId val id: String = "",
    val title: String = "",
    val titleHi: String? = null,
    val description: String = "",
    val descriptionHi: String? = null,
    val placement: String = AdPlacement.REWARDED_DEMO.wire,
    val adNetwork: String = AdNetwork.ADMOB_PENDING.wire,
    val rewardCoins: Long = 10L,
    val rewardCondition: String = "",
    val ctaLabel: String? = null,
    val ctaUrl: String? = null,
    val activeFlag: Boolean = true,
    val visibility: String = "PUBLIC",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun parsedPlacement(): AdPlacement = AdPlacement.fromWire(placement)
    fun parsedNetwork(): AdNetwork = AdNetwork.fromWire(adNetwork)
    fun localizedTitle(langCode: String): String =
        if (langCode == "hi" && !titleHi.isNullOrBlank()) titleHi else title
    fun localizedDescription(langCode: String): String =
        if (langCode == "hi" && !descriptionHi.isNullOrBlank()) descriptionHi else description
}

@Keep
@IgnoreExtraProperties
data class ScheduledNotification(
    @DocumentId val id: String = "",
    val tournamentId: String = "",
    val tournamentTitle: String = "",
    val title: String = "",
    val message: String = "",
    val scheduledForMillis: Long = 0L,
    val recipientCount: Long = 0L,
    val status: String = "SCHEDULED",
    val dispatchChannel: String = "IN_APP_LOCAL",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class AppConfigSettings(
    @DocumentId val id: String = "settings",
    val adsEnabled: Boolean = true,
    val admobConfigured: Boolean = false,
    val defaultMusicEnabled: Boolean = false,
    val defaultVibrationEnabled: Boolean = true,
    val defaultMusicTrack: String = "ROYAL_SYNTH",
    val reminderLeadMinutes: Long = 15L,
    val referralRewardCoins: Long = AdminConfig.REFERRAL_REWARD_COINS,
    val defaultPerKillCoins: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
    val updatedByUid: String = "",
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class LeaderboardEntry(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val inGameName: String = "",
    val photoUrl: String? = null,
    val avatarIndex: Long = 0L,
    val matchesPlayed: Long = 0L,
    val matchesWon: Long = 0L,
    val totalKills: Long = 0L,
    val totalEarnedCoins: Long = 0L,
    val rankPoints: Long = 0L,
    val accountStatus: String = "ACTIVE",
    val visibility: String = "PUBLIC",
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class Tournament(
    @DocumentId val id: String = "",
    val title: String = "",
    val titleHi: String? = null,
    val mode: String = TournamentMode.SOLO_1V1_CS.wire,
    val mapName: String = "Bermuda Full Map",
    val entryType: String = EntryType.FREE.wire,
    val entryFeeCoins: Long = 0L,
    val prizePoolCoins: Long = 0L,
    val perKillCoins: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
    val maxSlots: Long = 16L,
    val filledSlots: Long = 0L,
    val participantUids: List<String> = emptyList(),
    val status: String = TournamentStatus.UPCOMING.wire,
    val scheduledAtMillis: Long = 0L,
    val rulesSummary: String = "",
    val bannerType: String = BannerType.DUEL_1V1.wire,
    val winnerUid: String? = null,
    val winnerName: String? = null,
    val runnerUpName: String? = null,
    val roomReady: Boolean = false,
    val visibility: String = "PUBLIC",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun parsedMode(): TournamentMode = TournamentMode.fromWire(mode)
    fun parsedEntryType(): EntryType = EntryType.fromWire(entryType)
    fun parsedStatus(): TournamentStatus = TournamentStatus.fromWire(status)
    fun parsedBanner(): BannerType = BannerType.fromWire(bannerType)
    fun hasJoined(uid: String): Boolean = uid.isNotBlank() && uid in participantUids
    fun slotsRemaining(): Long = (maxSlots - filledSlots).coerceAtLeast(0L)
    fun fillFraction(): Float =
        if (maxSlots <= 0L) 0f else (filledSlots.toFloat() / maxSlots.toFloat()).coerceIn(0f, 1f)
    fun localizedTitle(langCode: String): String =
        if (langCode == "hi" && !titleHi.isNullOrBlank()) titleHi else title
}

@Keep
@IgnoreExtraProperties
data class RoomSecret(
    @DocumentId val id: String = "",
    val tournamentId: String = "",
    val roomId: String = "",
    val roomPassword: String = "",
    val serverRegion: String = "India",
    val notes: String? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class TournamentParticipant(
    @DocumentId val id: String = "",
    val userId: String = "",
    val tournamentId: String = "",
    val tournamentTitle: String = "",
    val mode: String = TournamentMode.SOLO_1V1_CS.wire,
    val inGameName: String = "",
    val freeFireUid: String = "",
    val partnerName: String? = null,
    val partnerUid: String? = null,
    val entryFeePaid: Long = 0L,
    val kills: Long = 0L,
    val placement: Long = 0L,
    val prizeWonCoins: Long = 0L,
    val killRewardAwarded: Boolean = false,
    val killRewardCoins: Long = 0L,
    val resultStatus: String = ResultStatus.REGISTERED.wire,
    @ServerTimestamp val joinedAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class MatchHistoryItem(
    @DocumentId val id: String = "",
    val userId: String = "",
    val tournamentId: String = "",
    val tournamentTitle: String = "",
    val mode: String = TournamentMode.SOLO_1V1_CS.wire,
    val mapName: String = "",
    val entryType: String = EntryType.FREE.wire,
    val entryFeePaid: Long = 0L,
    val kills: Long = 0L,
    val placement: Long = 0L,
    val prizeWonCoins: Long = 0L,
    val killRewardAwarded: Boolean = false,
    val killRewardCoins: Long = 0L,
    val resultStatus: String = ResultStatus.REGISTERED.wire,
    @ServerTimestamp val joinedAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class CoinRequest(
    @DocumentId val id: String = "",
    val userId: String = "",
    val userEmail: String = "",
    val inGameName: String = "",
    val requestType: String = CoinRequestType.DEMO_ADD.wire,
    val amountCoins: Long = 0L,
    val upiPreview: String? = null,
    val note: String? = null,
    val status: String = CoinRequestStatus.PENDING.wire,
    val adminNote: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class WalletTransaction(
    @DocumentId val id: String = "",
    val userId: String = "",
    val txType: String = "ENTRY_FEE",
    val amountCoins: Long = 0L,
    val balanceAfter: Long = 0L,
    val title: String = "",
    val referenceId: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class Announcement(
    @DocumentId val id: String = "",
    val title: String = "",
    val titleHi: String? = null,
    val message: String = "",
    val messageHi: String? = null,
    val category: String = AnnouncementCategory.UPDATE.wire,
    val priority: String = "NORMAL",
    val visibility: String = "PUBLIC",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun localizedTitle(langCode: String): String =
        if (langCode == "hi" && !titleHi.isNullOrBlank()) titleHi else title
    fun localizedMessage(langCode: String): String =
        if (langCode == "hi" && !messageHi.isNullOrBlank()) messageHi else message
}

@Keep
@IgnoreExtraProperties
data class PlayerNotification(
    @DocumentId val id: String = "",
    val userId: String = "",
    val title: String = "",
    val message: String = "",
    val category: String = "SYSTEM",
    val readFlag: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

data class TournamentDraft(
    val id: String? = null,
    val title: String,
    val titleHi: String = "",
    val mode: TournamentMode,
    val mapName: String,
    val entryType: EntryType,
    val entryFeeCoins: Long,
    val prizePoolCoins: Long,
    val perKillCoins: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
    val maxSlots: Long,
    val status: TournamentStatus = TournamentStatus.UPCOMING,
    val scheduledAtMillis: Long,
    val rulesSummary: String,
    val bannerType: BannerType
)

data class AdvertisementDraft(
    val id: String? = null,
    val title: String,
    val titleHi: String = "",
    val description: String,
    val descriptionHi: String = "",
    val placement: AdPlacement,
    val adNetwork: AdNetwork,
    val rewardCoins: Long = 10L,
    val rewardCondition: String,
    val ctaLabel: String = "",
    val ctaUrl: String = "",
    val activeFlag: Boolean = true
)
