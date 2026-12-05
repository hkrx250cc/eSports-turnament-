package com.example.viewmodel

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.data.AdminConfig
import com.example.data.AdvertisementDraft
import com.example.data.AdvertisementItem
import com.example.data.Announcement
import com.example.data.AnnouncementCategory
import com.example.data.AppConfigSettings
import com.example.data.CoinRequest
import com.example.data.CoinRequestType
import com.example.data.CommunityRepository
import com.example.data.KillRewardRecord
import com.example.data.LeaderboardEntry
import com.example.data.MatchHistoryItem
import com.example.data.PlayerNotification
import com.example.data.ReferralRecord
import com.example.data.ResultStatus
import com.example.data.RoomSecret
import com.example.data.ScheduledNotification
import com.example.data.Tournament
import com.example.data.TournamentDraft
import com.example.data.TournamentParticipant
import com.example.data.TournamentRepository
import com.example.data.UiState
import com.example.data.UidVerificationStatus
import com.example.data.UserProfile
import com.example.data.WalletTransaction
import com.example.data.friendlyFirestoreMessage
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class SnackbarEvent(
    val message: String,
    val isError: Boolean = false
)

enum class RoomSecretStateTag { IDLE, LOADING, LOADED, NOT_PUBLISHED, LOCKED, ERROR }

data class RoomSecretUiState(
    val tag: RoomSecretStateTag = RoomSecretStateTag.IDLE,
    val secret: RoomSecret? = null,
    val errorMessage: String? = null
)

@OptIn(ExperimentalCoroutinesApi::class)
class AppViewModel(
    private val repository: TournamentRepository,
    private val communityRepo: CommunityRepository,
    val currentUserId: String,
    val isVerifiedAdmin: Boolean,
    initialLangCode: String
) : ViewModel() {

    private val _bootstrapError = MutableStateFlow<String?>(null)
    val bootstrapError: StateFlow<String?> = _bootstrapError.asStateFlow()

    private val _busyAction = MutableStateFlow(false)
    val busyAction: StateFlow<Boolean> = _busyAction.asStateFlow()

    private val _snackbarEvents = MutableSharedFlow<SnackbarEvent>(extraBufferCapacity = 8)
    val snackbarEvents: SharedFlow<SnackbarEvent> = _snackbarEvents.asSharedFlow()

    private val _roomSecretState = MutableStateFlow(RoomSecretUiState())
    val roomSecretState: StateFlow<RoomSecretUiState> = _roomSecretState.asStateFlow()

    private val _selectedAdminTournamentId = MutableStateFlow<String?>(null)
    val selectedAdminTournamentId: StateFlow<String?> = _selectedAdminTournamentId.asStateFlow()

    // Core Player & Public Streams
    val profileState: StateFlow<UiState<UserProfile?>> =
        repository.observeMyProfile(currentUserId).toUiState()

    val tournamentsState: StateFlow<UiState<List<Tournament>>> =
        repository.observeTournaments(currentUserId).toUiState()

    val leaderboardState: StateFlow<UiState<List<LeaderboardEntry>>> =
        repository.observeLeaderboard(currentUserId).toUiState()

    val announcementsState: StateFlow<UiState<List<Announcement>>> =
        repository.observeAnnouncements(currentUserId).toUiState()

    val historyState: StateFlow<UiState<List<MatchHistoryItem>>> =
        repository.observeMyHistory(currentUserId).toUiState()

    val transactionsState: StateFlow<UiState<List<WalletTransaction>>> =
        repository.observeMyTransactions(currentUserId).toUiState()

    val myCoinRequestsState: StateFlow<UiState<List<CoinRequest>>> =
        repository.observeMyCoinRequests(currentUserId).toUiState()

    val notificationsState: StateFlow<UiState<List<PlayerNotification>>> =
        repository.observeMyNotifications(currentUserId).toUiState()

    // Upgrade Community Streams
    val myReferralsOutState: StateFlow<UiState<List<ReferralRecord>>> =
        communityRepo.observeMyReferralsOut(currentUserId).toUiState()

    val myReferralClaimState: StateFlow<UiState<ReferralRecord?>> =
        communityRepo.observeMyReferralClaim(currentUserId).toUiState()

    val myKillRewardsState: StateFlow<UiState<List<KillRewardRecord>>> =
        communityRepo.observeMyKillRewards(currentUserId).toUiState()

    val advertisementsState: StateFlow<UiState<List<AdvertisementItem>>> =
        communityRepo.observeAdvertisements(currentUserId).toUiState()

    val appConfigState: StateFlow<AppConfigSettings> =
        communityRepo.observeAppConfig(currentUserId)
            .catch { error ->
                val firestoreError = generateSequence(error) { it.cause }
                    .filterIsInstance<FirebaseFirestoreException>()
                    .firstOrNull()
                if (firestoreError == null && error is CancellationException) throw error
                emit(AppConfigSettings())
            }
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), AppConfigSettings())

    val unreadNotificationCount: StateFlow<Int> = notificationsState
        .map { state ->
            if (state is UiState.Success) state.data.count { !it.readFlag } else 0
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), 0)

    // Admin-only streams: NEVER attached for regular player sessions
    val adminUsersState: StateFlow<UiState<List<UserProfile>>> =
        if (isVerifiedAdmin) repository.observeAllUsersAdmin(currentUserId).toUiState()
        else MutableStateFlow(UiState.Success(emptyList()))

    val adminCoinRequestsState: StateFlow<UiState<List<CoinRequest>>> =
        if (isVerifiedAdmin) repository.observeAllCoinRequestsAdmin(currentUserId).toUiState()
        else MutableStateFlow(UiState.Success(emptyList()))

    val adminReferralsState: StateFlow<UiState<List<ReferralRecord>>> =
        if (isVerifiedAdmin) communityRepo.observeAllReferralsAdmin(currentUserId).toUiState()
        else MutableStateFlow(UiState.Success(emptyList()))

    val adminKillRewardsState: StateFlow<UiState<List<KillRewardRecord>>> =
        if (isVerifiedAdmin) communityRepo.observeAllKillRewardsAdmin(currentUserId).toUiState()
        else MutableStateFlow(UiState.Success(emptyList()))

    val adminScheduledNotifsState: StateFlow<UiState<List<ScheduledNotification>>> =
        if (isVerifiedAdmin) communityRepo.observeScheduledNotificationsAdmin(currentUserId).toUiState()
        else MutableStateFlow(UiState.Success(emptyList()))

    val adminParticipantsState: StateFlow<UiState<List<TournamentParticipant>>> =
        if (isVerifiedAdmin) {
            _selectedAdminTournamentId
                .flatMapLatest { tId ->
                    if (tId.isNullOrBlank()) flowOf(emptyList())
                    else repository.observeTournamentParticipantsAdmin(currentUserId, tId)
                }
                .toUiState()
        } else {
            MutableStateFlow(UiState.Success(emptyList()))
        }

    init {
        bootstrapProfile(initialLangCode)
    }

    private fun <T> Flow<T>.toUiState(): StateFlow<UiState<T>> =
        map<T, UiState<T>> { UiState.Success(it) }
            .catch { error ->
                val firestoreError = generateSequence(error) { it.cause }
                    .filterIsInstance<FirebaseFirestoreException>()
                    .firstOrNull()
                if (firestoreError == null && error is CancellationException) throw error
                val root = firestoreError ?: error
                emit(UiState.Error(friendlyFirestoreMessage(root)))
            }
            .stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(5000L),
                initialValue = UiState.Loading
            )

    fun bootstrapProfile(langCode: String) {
        viewModelScope.launch {
            _bootstrapError.value = null
            repository.ensureUserProfileExists(langCode)
                .onFailure { err -> _bootstrapError.value = friendlyFirestoreMessage(err) }
        }
    }

    fun syncLanguage(langCode: String) {
        viewModelScope.launch { repository.syncLanguagePreference(langCode) }
    }

    fun emitMessage(message: String, isError: Boolean = false) {
        _snackbarEvents.tryEmit(SnackbarEvent(message, isError))
    }

    fun loadRoomSecret(tournament: Tournament) {
        val authorized = isVerifiedAdmin || tournament.hasJoined(currentUserId)
        if (!authorized) {
            _roomSecretState.value = RoomSecretUiState(tag = RoomSecretStateTag.LOCKED)
            return
        }
        viewModelScope.launch {
            _roomSecretState.value = RoomSecretUiState(tag = RoomSecretStateTag.LOADING)
            repository.fetchRoomSecret(tournament.id)
                .onSuccess { secret ->
                    _roomSecretState.value = if (secret == null) {
                        RoomSecretUiState(tag = RoomSecretStateTag.NOT_PUBLISHED)
                    } else {
                        RoomSecretUiState(tag = RoomSecretStateTag.LOADED, secret = secret)
                    }
                }
                .onFailure { err ->
                    val isDenied = generateSequence(err) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .any { it.code == FirebaseFirestoreException.Code.PERMISSION_DENIED }
                    _roomSecretState.value = if (isDenied) {
                        RoomSecretUiState(tag = RoomSecretStateTag.LOCKED)
                    } else {
                        RoomSecretUiState(
                            tag = RoomSecretStateTag.ERROR,
                            errorMessage = friendlyFirestoreMessage(err)
                        )
                    }
                }
        }
    }

    fun clearRoomSecret() {
        _roomSecretState.value = RoomSecretUiState()
    }

    // =========================================================================
    // PLAYER MUTATIONS
    // =========================================================================
    fun joinTournament(
        tournament: Tournament,
        ign: String,
        ffUid: String,
        partnerName: String?,
        partnerUid: String?,
        insufficientCoinsMsg: String,
        successMsg: String,
        onJoined: () -> Unit
    ) {
        viewModelScope.launch {
            _busyAction.value = true
            repository.joinTournament(
                tournamentId = tournament.id,
                inGameName = ign,
                freeFireUid = ffUid,
                partnerName = partnerName,
                partnerUid = partnerUid
            ).onSuccess {
                emitMessage(successMsg)
                onJoined()
                loadRoomSecret(tournament.copy(participantUids = tournament.participantUids + currentUserId))
            }.onFailure { err ->
                val msg = if (err.message == "INSUFFICIENT_COINS") insufficientCoinsMsg
                else friendlyFirestoreMessage(err)
                emitMessage(msg, isError = true)
            }
            _busyAction.value = false
        }
    }

    fun updateProfile(
        displayName: String,
        ign: String,
        ffUid: String,
        avatarIndex: Long,
        upiPreview: String?,
        langCode: String,
        successMsg: String,
        onDone: () -> Unit
    ) {
        viewModelScope.launch {
            _busyAction.value = true
            repository.updatePlayerProfile(displayName, ign, ffUid, avatarIndex, upiPreview, langCode)
                .onSuccess {
                    emitMessage(successMsg)
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun requestUidVerification(freeFireUid: String, successMsg: String) {
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.requestUidVerification(freeFireUid)
                .onSuccess { emitMessage(successMsg) }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun submitReferralCode(code: String, myIgn: String, onDone: () -> Unit) {
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.submitReferralCode(code, myIgn)
                .onSuccess {
                    emitMessage("Referral code submitted as PENDING for verified admin approval (+10 demo coins on verification).")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun savePlayerMatchReminder(tournament: Tournament, formattedTime: String, successMsg: String, onSaved: () -> Unit) {
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.savePlayerMatchReminder(tournament, formattedTime)
                .onSuccess {
                    emitMessage(successMsg)
                    onSaved()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun submitDemoCoinRequest(
        type: CoinRequestType,
        amountCoins: Long,
        ign: String,
        upiPreview: String?,
        note: String?,
        successMsg: String,
        onDone: () -> Unit
    ) {
        viewModelScope.launch {
            _busyAction.value = true
            repository.submitDemoCoinRequest(type, amountCoins, ign, upiPreview, note)
                .onSuccess {
                    emitMessage(successMsg)
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun markNotificationRead(id: String) {
        viewModelScope.launch { repository.markNotificationRead(id) }
    }

    fun markAllNotificationsRead() {
        val current = (notificationsState.value as? UiState.Success)?.data.orEmpty()
        val unread = current.filter { !it.readFlag }.map { it.id }
        if (unread.isEmpty()) return
        viewModelScope.launch { repository.markAllNotificationsRead(unread) }
    }

    // =========================================================================
    // ADMIN ACTIONS
    // =========================================================================
    fun selectAdminTournamentForParticipants(tournamentId: String?) {
        _selectedAdminTournamentId.value = tournamentId
    }

    fun seedStarterTournaments() {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.seedStarterTournamentsAdmin()
                .onSuccess { emitMessage("Published 4 starter 1v1 & 2v2 CS events, Fair Play notice, & ad preview.") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun saveTournament(draft: TournamentDraft, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.saveTournamentAdmin(draft)
                .onSuccess {
                    emitMessage(if (draft.id == null) "Tournament created!" else "Tournament updated!")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun deleteTournament(tournamentId: String) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.deleteTournamentAdmin(tournamentId)
                .onSuccess { emitMessage("Tournament deleted.") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun saveRoomSecret(
        tournamentId: String,
        roomId: String,
        password: String,
        serverRegion: String,
        notes: String?,
        notifyParticipants: Boolean = true,
        onDone: () -> Unit
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.saveRoomSecretAdmin(
                tournamentId, roomId, password, serverRegion, notes, notifyParticipants
            ).onSuccess { notifiedCount ->
                val suffix = if (notifyParticipants && notifiedCount > 0) {
                    " Notified $notifiedCount registered player(s)."
                } else ""
                emitMessage("Protected Room ID & Password saved!$suffix")
                onDone()
            }.onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun recordMatchResult(
        tournamentId: String,
        participantUid: String,
        kills: Long,
        placement: Long,
        prizeCoins: Long,
        status: ResultStatus,
        markCompleted: Boolean,
        onDone: () -> Unit
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.recordMatchResultAdmin(
                tournamentId, participantUid, kills, placement, prizeCoins, status, markCompleted
            ).onSuccess {
                emitMessage("Match result & demo prize saved!")
                onDone()
            }.onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun verifyAndAwardKillReward(
        tournamentId: String,
        participantUid: String,
        verifiedKills: Long,
        coinsPerKill: Long = AdminConfig.DEFAULT_PER_KILL_COINS,
        note: String = "",
        onDone: () -> Unit = {}
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.verifyAndAwardKillRewardAdmin(
                tournamentId, participantUid, verifiedKills, coinsPerKill, note
            ).onSuccess { awarded ->
                emitMessage("Verified & paid +$awarded demo kill coins (duplicate-proof lock enabled).")
                onDone()
            }.onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun verifyPlayerUid(
        targetUid: String,
        ign: String,
        freeFireUid: String,
        status: UidVerificationStatus,
        note: String,
        onDone: () -> Unit
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.verifyPlayerUidAdmin(targetUid, ign, freeFireUid, status, note)
                .onSuccess {
                    emitMessage("Player UID/IGN updated (${status.wire}).")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun reviewReferral(referredUid: String, approve: Boolean, adminNote: String, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.reviewReferralAdmin(referredUid, approve, adminNote)
                .onSuccess {
                    emitMessage(
                        if (approve) "Referral approved! +10 demo coins credited to referrer."
                        else "Referral rejected and locked."
                    )
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun scheduleOrDispatchMatchNotification(
        tournament: Tournament,
        title: String,
        message: String,
        scheduledForMillis: Long,
        dispatchNow: Boolean,
        onDone: () -> Unit
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.scheduleOrDispatchMatchNotificationAdmin(
                tournament, title, message, scheduledForMillis, dispatchNow
            ).onSuccess { count ->
                emitMessage(
                    if (dispatchNow) "Match alert sent to $count registered player(s)!"
                    else "Match notification scheduled ($count participant(s) queued)."
                )
                onDone()
            }.onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun dispatchExistingScheduledNotification(item: ScheduledNotification, participantUids: List<String>) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.dispatchExistingScheduledNotificationAdmin(item, participantUids)
                .onSuccess { count -> emitMessage("Dispatched to $count registered player(s)!") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun saveAdvertisement(draft: AdvertisementDraft, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.saveAdvertisementAdmin(draft)
                .onSuccess {
                    emitMessage(if (draft.id == null) "Ad preview created!" else "Ad preview updated!")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun toggleAdvertisement(adId: String, active: Boolean) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            communityRepo.toggleAdvertisementAdmin(adId, active)
                .onSuccess { emitMessage(if (active) "Ad enabled." else "Ad paused.") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
        }
    }

    fun deleteAdvertisement(adId: String) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            communityRepo.deleteAdvertisementAdmin(adId)
                .onSuccess { emitMessage("Ad deleted.") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
        }
    }

    fun saveAppConfig(settings: AppConfigSettings) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            communityRepo.saveAppConfigAdmin(settings)
                .onSuccess { emitMessage("Global audio, ads & reward defaults saved!") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun adjustUserCoins(targetUid: String, delta: Long, reason: String, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.adjustUserCoinsAdmin(targetUid, delta, reason)
                .onSuccess {
                    emitMessage("Demo coin balance updated (${if (delta > 0) "+$delta" else delta}).")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun setUserBanStatus(targetUid: String, ban: Boolean, reason: String, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.setUserBanStatusAdmin(targetUid, ban, reason)
                .onSuccess {
                    emitMessage(if (ban) "Player banned under Fair Play policy." else "Player account reinstated.")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun reviewCoinRequest(requestId: String, approve: Boolean, adminNote: String, onDone: () -> Unit) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.reviewCoinRequestAdmin(requestId, approve, adminNote)
                .onSuccess {
                    emitMessage(if (approve) "Demo request approved." else "Demo request rejected.")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun postAnnouncement(
        title: String,
        titleHi: String?,
        message: String,
        messageHi: String?,
        category: AnnouncementCategory,
        highPriority: Boolean,
        onDone: () -> Unit
    ) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            _busyAction.value = true
            repository.postAnnouncementAdmin(title, titleHi, message, messageHi, category, highPriority)
                .onSuccess {
                    emitMessage("Announcement published!")
                    onDone()
                }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
            _busyAction.value = false
        }
    }

    fun deleteAnnouncement(id: String) {
        if (!isVerifiedAdmin) return
        viewModelScope.launch {
            repository.deleteAnnouncementAdmin(id)
                .onSuccess { emitMessage("Announcement deleted.") }
                .onFailure { err -> emitMessage(friendlyFirestoreMessage(err), isError = true) }
        }
    }

    companion object {
        fun provideFactory(
            context: Context,
            currentUserId: String,
            isVerifiedAdmin: Boolean,
            initialLangCode: String
        ): ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val appCtx = context.applicationContext
                AppViewModel(
                    repository = TournamentRepository(appCtx),
                    communityRepo = CommunityRepository(appCtx),
                    currentUserId = currentUserId,
                    isVerifiedAdmin = isVerifiedAdmin,
                    initialLangCode = initialLangCode
                )
            }
        }
    }
}
