package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AdminConfig
import com.example.data.AdvertisementDraft
import com.example.data.AdvertisementItem
import com.example.data.Announcement
import com.example.data.AnnouncementCategory
import com.example.data.AppConfigSettings
import com.example.data.CoinRequest
import com.example.data.CoinRequestStatus
import com.example.data.KillRewardRecord
import com.example.data.ReferralRecord
import com.example.data.ReferralStatus
import com.example.data.ResultStatus
import com.example.data.ScheduledNotification
import com.example.data.Tournament
import com.example.data.TournamentDraft
import com.example.data.TournamentParticipant
import com.example.data.UiState
import com.example.data.UidVerificationStatus
import com.example.data.UserProfile
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.EmptyArenaState
import com.example.ui.components.GoldActionButton
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.SubScreenTopBar
import com.example.ui.components.TournamentStatusBadge
import com.example.ui.components.UidStatusBadge
import com.example.ui.components.formatCoins
import com.example.ui.components.formatShortDate
import com.example.ui.theme.LocalArenaColors
import com.example.viewmodel.RoomSecretUiState

private enum class PlayerAdminFilter(val label: String) {
    ALL("All"),
    PENDING_UID("Pending UID"),
    VERIFIED("Verified"),
    BANNED("Banned")
}

@Composable
fun AdminDashboardScreen(
    isVerifiedAdmin: Boolean,
    adminProfile: UserProfile?,
    language: AppLanguage,
    tournamentsState: UiState<List<Tournament>>,
    usersState: UiState<List<UserProfile>>,
    requestsState: UiState<List<CoinRequest>>,
    referralsState: UiState<List<ReferralRecord>>,
    killRewardsState: UiState<List<KillRewardRecord>>,
    advertisementsState: UiState<List<AdvertisementItem>>,
    scheduledNotifsState: UiState<List<ScheduledNotification>>,
    announcementsState: UiState<List<Announcement>>,
    appConfig: AppConfigSettings,
    participantsState: UiState<List<TournamentParticipant>>,
    roomSecretState: RoomSecretUiState,
    busyAction: Boolean,
    onBack: (() -> Unit)? = null,
    onSeedStarter: () -> Unit,
    onSaveTournament: (TournamentDraft, () -> Unit) -> Unit,
    onDeleteTournament: (String) -> Unit,
    onLoadRoomSecret: (Tournament) -> Unit,
    onSaveRoomSecret: (String, String, String, String, String?, Boolean, () -> Unit) -> Unit,
    onSelectTournamentParticipants: (String?) -> Unit,
    onSaveMatchResult: (String, String, Long, Long, Long, ResultStatus, Boolean, () -> Unit) -> Unit,
    onAwardKillReward: (String, String, Long, Long, String) -> Unit,
    onVerifyPlayerUid: (String, String, String, UidVerificationStatus, String, () -> Unit) -> Unit,
    onAdjustUserCoins: (String, Long, String, () -> Unit) -> Unit,
    onSetUserBan: (String, Boolean, String, () -> Unit) -> Unit,
    onReviewReferral: (String, Boolean, String, () -> Unit) -> Unit,
    onReviewRequest: (String, Boolean, String, () -> Unit) -> Unit,
    onSaveAdvertisement: (AdvertisementDraft, () -> Unit) -> Unit,
    onToggleAdvertisement: (String, Boolean) -> Unit,
    onDeleteAdvertisement: (String) -> Unit,
    onSaveAppConfig: (AppConfigSettings) -> Unit,
    onScheduleMatchNotification: (Tournament, String, String, Long, Boolean, () -> Unit) -> Unit,
    onDispatchScheduledNotification: (ScheduledNotification, List<String>) -> Unit,
    onPostAnnouncement: (String, String?, String, String?, AnnouncementCategory, Boolean, () -> Unit) -> Unit,
    onDeleteAnnouncement: (String) -> Unit
) {
    if (onBack != null) BackHandler(onBack = onBack)

    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    // Defense-in-depth UI gate (Firestore rules also enforce server-side!)
    if (!isVerifiedAdmin) {
        Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
            ArenaErrorCard(message = s.adminDeniedMsg)
        }
        return
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    var playerFilter by remember { mutableStateOf(PlayerAdminFilter.ALL) }

    var showCreateTournament by remember { mutableStateOf(false) }
    var editingTournament by remember { mutableStateOf<Tournament?>(null) }
    var roomTournament by remember { mutableStateOf<Tournament?>(null) }
    var resultsTournament by remember { mutableStateOf<Tournament?>(null) }
    var verifyUidPlayer by remember { mutableStateOf<UserProfile?>(null) }
    var coinPlayer by remember { mutableStateOf<UserProfile?>(null) }
    var banPlayer by remember { mutableStateOf<UserProfile?>(null) }
    var referralReviewPair by remember { mutableStateOf<Pair<ReferralRecord, Boolean>?>(null) }
    var reviewPair by remember { mutableStateOf<Pair<CoinRequest, Boolean>?>(null) }
    var showCreateAd by remember { mutableStateOf(false) }
    var editingAd by remember { mutableStateOf<AdvertisementItem?>(null) }
    var showScheduleNotif by remember { mutableStateOf(false) }
    var preselectedNotifTournament by remember { mutableStateOf<Tournament?>(null) }
    var showPostNotice by remember { mutableStateOf(false) }

    val usersList = (usersState as? UiState.Success)?.data.orEmpty()
    val tournamentsList = (tournamentsState as? UiState.Success)?.data.orEmpty()
    val requestsList = (requestsState as? UiState.Success)?.data.orEmpty()
    val referralsList = (referralsState as? UiState.Success)?.data.orEmpty()
    val killRewardsList = (killRewardsState as? UiState.Success)?.data.orEmpty()
    val adsList = (advertisementsState as? UiState.Success)?.data.orEmpty()
    val scheduledList = (scheduledNotifsState as? UiState.Success)?.data.orEmpty()

    val pendingReqCount = requestsList.count { it.status == CoinRequestStatus.PENDING.wire }
    val pendingRefCount = referralsList.count { it.parsedStatus() == ReferralStatus.PENDING }
    val pendingUidCount = usersList.count { it.parsedUidStatus() == UidVerificationStatus.PENDING }
    val bannedCount = usersList.count { it.hasBannedStatus() }

    val filteredUsers = remember(usersList, playerFilter) {
        when (playerFilter) {
            PlayerAdminFilter.ALL -> usersList
            PlayerAdminFilter.PENDING_UID -> usersList.filter { it.parsedUidStatus() == UidVerificationStatus.PENDING }
            PlayerAdminFilter.VERIFIED -> usersList.filter { it.parsedUidStatus() == UidVerificationStatus.VERIFIED }
            PlayerAdminFilter.BANNED -> usersList.filter { it.hasBannedStatus() }
        }
    }

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 920.dp)) {
            if (onBack != null) {
                SubScreenTopBar(
                    title = s.adminPanelTitle,
                    subtitle = AdminConfig.PRIMARY_ADMIN_EMAIL,
                    onBack = onBack,
                    trailing = {
                        ArenaBadge(s.adminVerifiedTag, arena.goldSurface, arena.gold, icon = Icons.Filled.AdminPanelSettings)
                    }
                )
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(s.adminPanelTitle, style = MaterialTheme.typography.headlineMedium, color = cs.onBackground)
                        Text(
                            adminProfile?.email ?: AdminConfig.PRIMARY_ADMIN_EMAIL,
                            style = MaterialTheme.typography.bodySmall,
                            color = arena.mutedText
                        )
                    }
                    ArenaBadge(s.adminVerifiedTag, arena.goldSurface, arena.gold, icon = Icons.Filled.AdminPanelSettings)
                }
            }

            // 7 Scrollable Admin Sub-Tabs
            val tabs = listOf(
                s.adminOverview,
                "${s.adminTournaments} (${tournamentsList.size})",
                "${s.adminPlayers} (${usersList.size})",
                "${s.adminReferrals} ($pendingRefCount)",
                "${s.adminRequests} ($pendingReqCount)",
                "${s.adminAdsAudio} (${adsList.size})",
                s.adminNotices
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                tabs.forEachIndexed { idx, label ->
                    val sel = selectedTab == idx
                    FilterChip(
                        selected = sel,
                        onClick = { selectedTab = idx },
                        label = { Text(label, style = MaterialTheme.typography.labelMedium) },
                        modifier = Modifier.defaultMinSize(minHeight = 40.dp).testTag("admin_tab_$idx"),
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = arena.goldSurface,
                            selectedLabelColor = arena.gold,
                            containerColor = cs.surfaceVariant
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = sel,
                            borderColor = arena.hairline,
                            selectedBorderColor = arena.gold
                        )
                    )
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                when (selectedTab) {
                    // 0. OVERVIEW
                    0 -> {
                        item {
                            ArenaCard(
                                modifier = Modifier.fillMaxWidth(),
                                borderBrush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen))
                            ) {
                                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("ADMIN DEMO WALLET", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                                    Text(
                                        "${formatCoins(adminProfile?.coinBalance ?: AdminConfig.ADMIN_STARTING_COINS)} ${s.virtualCoinsUnit}",
                                        style = MaterialTheme.typography.displayMedium,
                                        color = arena.gold,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(s.adminWalletNote, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                }
                            }
                        }
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AdminKpiTile(s.totalPlayers, "${usersList.size}", arena.brightJade, Modifier.weight(1f))
                                AdminKpiTile(s.activeEvents, "${tournamentsList.size}", arena.gold, Modifier.weight(1f))
                            }
                        }
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AdminKpiTile(s.pendingRequests, "$pendingReqCount", arena.pendingAmber, Modifier.weight(1f))
                                AdminKpiTile("Pending Referrals", "$pendingRefCount", arena.royalGreen, Modifier.weight(1f))
                            }
                        }
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AdminKpiTile("Pending UID Checks", "$pendingUidCount", arena.gold, Modifier.weight(1f))
                                AdminKpiTile(s.bannedPlayers, "$bannedCount", cs.error, Modifier.weight(1f))
                            }
                        }
                        item {
                            ArenaCard(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Text("Quick Admin Actions", style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                    GoldActionButton(
                                        text = s.createTournament,
                                        icon = Icons.Filled.Add,
                                        onClick = { showCreateTournament = true },
                                        modifier = Modifier.fillMaxWidth().testTag("admin_quick_create_tournament")
                                    )
                                    OutlinedButton(
                                        onClick = onSeedStarter,
                                        enabled = !busyAction,
                                        modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("admin_seed_starter_button"),
                                        border = BorderStroke(1.dp, arena.royalGreen)
                                    ) {
                                        Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = arena.brightJade, modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(s.seedStarterEvents, color = arena.brightJade, style = MaterialTheme.typography.labelLarge)
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            preselectedNotifTournament = tournamentsList.firstOrNull()
                                            showScheduleNotif = true
                                        },
                                        enabled = !busyAction,
                                        modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("admin_quick_schedule_push"),
                                        border = BorderStroke(1.dp, arena.gold)
                                    ) {
                                        Icon(Icons.Filled.NotificationsActive, contentDescription = null, tint = arena.gold, modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(s.scheduleMatchPush, color = arena.gold, style = MaterialTheme.typography.labelLarge)
                                    }
                                    OutlinedButton(
                                        onClick = { showPostNotice = true },
                                        enabled = !busyAction,
                                        modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("admin_quick_post_notice"),
                                        border = BorderStroke(1.dp, arena.hairline)
                                    ) {
                                        Icon(Icons.Filled.Campaign, contentDescription = null, tint = cs.onSurface, modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(s.postAnnouncement, color = cs.onSurface, style = MaterialTheme.typography.labelLarge)
                                    }
                                }
                            }
                        }
                    }

                    // 1. MATCHES / TOURNAMENTS + KILL REWARD AUDIT LOG
                    1 -> {
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                GoldActionButton(
                                    text = s.createTournament,
                                    icon = Icons.Filled.Add,
                                    onClick = { showCreateTournament = true },
                                    modifier = Modifier.weight(1f).testTag("admin_add_tournament_button")
                                )
                                OutlinedButton(
                                    onClick = onSeedStarter,
                                    enabled = !busyAction,
                                    modifier = Modifier.height(48.dp),
                                    border = BorderStroke(1.dp, arena.royalGreen)
                                ) {
                                    Icon(Icons.Filled.AutoAwesome, contentDescription = "Seed starter events", tint = arena.brightJade, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                        when (tournamentsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(tournamentsState.message) }
                            is UiState.Success -> {
                                if (tournamentsState.data.isEmpty()) {
                                    item {
                                        EmptyArenaState(
                                            icon = Icons.Filled.EmojiEvents,
                                            title = s.noTournamentsYet,
                                            subtitle = "Create a 1v1 or 2v2 CS tournament or publish 4 starter events.",
                                            actionLabel = s.seedStarterEvents,
                                            onAction = onSeedStarter
                                        )
                                    }
                                } else {
                                    items(tournamentsState.data, key = { it.id }) { t ->
                                        AdminTournamentRow(
                                            tournament = t,
                                            onEdit = { editingTournament = t },
                                            onRoom = {
                                                roomTournament = t
                                                onLoadRoomSecret(t)
                                            },
                                            onResults = {
                                                resultsTournament = t
                                                onSelectTournamentParticipants(t.id)
                                            },
                                            onRemind = {
                                                preselectedNotifTournament = t
                                                showScheduleNotif = true
                                            },
                                            onDelete = { onDeleteTournament(t.id) }
                                        )
                                    }
                                }
                            }
                        }
                        if (killRewardsList.isNotEmpty()) {
                            item {
                                Spacer(Modifier.height(6.dp))
                                Text(
                                    "Verified Kill Reward Audit Log (${killRewardsList.size})",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = arena.winGreen
                                )
                            }
                            items(killRewardsList.take(15), key = { "kr_${it.id}" }) { record ->
                                AdminKillRewardLogRow(record = record)
                            }
                        }
                    }

                    // 2. REGISTERED PLAYERS + UID/IGN VERIFICATION
                    2 -> {
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                PlayerAdminFilter.entries.forEach { f ->
                                    val count = when (f) {
                                        PlayerAdminFilter.ALL -> usersList.size
                                        PlayerAdminFilter.PENDING_UID -> pendingUidCount
                                        PlayerAdminFilter.VERIFIED -> usersList.count { it.parsedUidStatus() == UidVerificationStatus.VERIFIED }
                                        PlayerAdminFilter.BANNED -> bannedCount
                                    }
                                    FilterChip(
                                        selected = playerFilter == f,
                                        onClick = { playerFilter = f },
                                        label = { Text("${f.label} ($count)") },
                                        modifier = Modifier.testTag("admin_player_filter_${f.name.lowercase()}")
                                    )
                                }
                            }
                        }
                        when (usersState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(usersState.message) }
                            is UiState.Success -> {
                                if (filteredUsers.isEmpty()) {
                                    item {
                                        EmptyArenaState(
                                            Icons.Filled.People,
                                            "No matching players",
                                            "Try switching the filter chip above or wait for Google Sign-In registrations."
                                        )
                                    }
                                } else {
                                    items(filteredUsers, key = { it.userId }) { u ->
                                        AdminPlayerRow(
                                            user = u,
                                            onVerifyUid = { verifyUidPlayer = u },
                                            onCoins = { coinPlayer = u },
                                            onToggleBan = { banPlayer = u }
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 3. REFERRALS VERIFICATION (+10 DEMO COINS)
                    3 -> {
                        item {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = arena.goldSurface,
                                border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.4f))
                            ) {
                                Text(
                                    "Approve verified registrations to credit +${AdminConfig.REFERRAL_REWARD_COINS} non-redeemable DEMO coins to the referrer. Decisions are terminal and duplicate-locked in Firestore.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = arena.gold,
                                    modifier = Modifier.fillMaxWidth().padding(12.dp)
                                )
                            }
                        }
                        when (referralsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(referralsState.message) }
                            is UiState.Success -> {
                                if (referralsState.data.isEmpty()) {
                                    item {
                                        EmptyArenaState(
                                            Icons.Filled.CardGiftcard,
                                            "No referrals yet",
                                            "Player referral claims appear here for verified admin review."
                                        )
                                    }
                                } else {
                                    items(referralsState.data, key = { it.id }) { ref ->
                                        AdminReferralRow(
                                            referral = ref,
                                            onApprove = { referralReviewPair = ref to true },
                                            onReject = { referralReviewPair = ref to false }
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 4. DEMO COIN REQUESTS
                    4 -> {
                        when (requestsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(requestsState.message) }
                            is UiState.Success -> {
                                if (requestsState.data.isEmpty()) {
                                    item { EmptyArenaState(Icons.Filled.ReceiptLong, "No demo requests", "Player demo coin requests appear here.") }
                                } else {
                                    items(requestsState.data, key = { it.id }) { req ->
                                        AdminRequestRow(
                                            request = req,
                                            onApprove = { reviewPair = req to true },
                                            onReject = { reviewPair = req to false }
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 5. ADS & GLOBAL AUDIO/REWARD CONFIG
                    5 -> {
                        item {
                            GoldActionButton(
                                text = "Create Ad Preview",
                                icon = Icons.Filled.WorkspacePremium,
                                onClick = { showCreateAd = true },
                                modifier = Modifier.fillMaxWidth().testTag("admin_create_ad_button")
                            )
                        }
                        when (advertisementsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(advertisementsState.message) }
                            is UiState.Success -> {
                                if (advertisementsState.data.isEmpty()) {
                                    item {
                                        EmptyArenaState(
                                            Icons.Filled.WorkspacePremium,
                                            "No ad previews yet",
                                            "Add a transparent ADMOB_PENDING rewarded ad preview or house tournament banner."
                                        )
                                    }
                                } else {
                                    items(advertisementsState.data, key = { it.id }) { ad ->
                                        AdminAdvertisementRow(
                                            ad = ad,
                                            language = language,
                                            onToggle = { active -> onToggleAdvertisement(ad.id, active) },
                                            onEdit = { editingAd = ad },
                                            onDelete = { onDeleteAdvertisement(ad.id) }
                                        )
                                    }
                                }
                            }
                        }
                        item {
                            Spacer(Modifier.height(6.dp))
                            AdminGlobalConfigCard(
                                config = appConfig,
                                busy = busyAction,
                                onSave = onSaveAppConfig
                            )
                        }
                    }

                    // 6. ANNOUNCEMENTS & SCHEDULED MATCH PUSH
                    6 -> {
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                GoldActionButton(
                                    text = s.scheduleMatchPush,
                                    icon = Icons.Filled.NotificationsActive,
                                    onClick = {
                                        preselectedNotifTournament = tournamentsList.firstOrNull()
                                        showScheduleNotif = true
                                    },
                                    modifier = Modifier.weight(1f).testTag("admin_open_sched_push_button")
                                )
                            }
                        }
                        item {
                            OutlinedButton(
                                onClick = { showPostNotice = true },
                                enabled = !busyAction,
                                modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("admin_create_notice_button"),
                                border = BorderStroke(1.dp, arena.royalGreen)
                            ) {
                                Icon(Icons.Filled.Campaign, contentDescription = null, tint = arena.brightJade, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text(s.postAnnouncement, color = arena.brightJade, style = MaterialTheme.typography.labelLarge)
                            }
                        }
                        item { FcmSetupHonestCard() }

                        item {
                            Text(
                                "Scheduled Match Alerts (${scheduledList.size})",
                                style = MaterialTheme.typography.titleMedium,
                                color = arena.gold
                            )
                        }
                        when (scheduledNotifsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(scheduledNotifsState.message) }
                            is UiState.Success -> {
                                if (scheduledNotifsState.data.isEmpty()) {
                                    item {
                                        Text(
                                            "No scheduled match alerts yet. Tap above to notify registered tournament players.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                    }
                                } else {
                                    items(scheduledNotifsState.data, key = { "sn_${it.id}" }) { item ->
                                        val pUids = tournamentsList.firstOrNull { it.id == item.tournamentId }?.participantUids.orEmpty()
                                        AdminScheduledNotifRow(
                                            item = item,
                                            participantCount = pUids.size,
                                            busy = busyAction,
                                            onDispatchNow = { onDispatchScheduledNotification(item, pUids) }
                                        )
                                    }
                                }
                            }
                        }

                        item {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Global Bilingual Announcements",
                                style = MaterialTheme.typography.titleMedium,
                                color = cs.onBackground
                            )
                        }
                        when (announcementsState) {
                            is UiState.Loading -> item { ArenaLoadingBox() }
                            is UiState.Error -> item { ArenaErrorCard(announcementsState.message) }
                            is UiState.Success -> {
                                if (announcementsState.data.isEmpty()) {
                                    item { EmptyArenaState(Icons.Filled.Campaign, "No announcements", "Publish tournament or Fair Play notices.") }
                                } else {
                                    items(announcementsState.data, key = { it.id }) { a ->
                                        ArenaCard(modifier = Modifier.fillMaxWidth()) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                                verticalAlignment = Alignment.Top,
                                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                                            ) {
                                                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        ArenaBadge(a.category, arena.cyanSurface, arena.cyan)
                                                        if (a.priority == "HIGH") {
                                                            ArenaBadge("HIGH", cs.errorContainer, cs.error)
                                                        }
                                                    }
                                                    Text(a.localizedTitle(language.code), style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                                    Text(a.localizedMessage(language.code), style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                                }
                                                IconButton(onClick = { onDeleteAnnouncement(a.id) }) {
                                                    Icon(Icons.Filled.Delete, contentDescription = s.delete, tint = cs.error)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Admin Modal Dialogs
    if (showCreateTournament || editingTournament != null) {
        TournamentEditorDialog(
            existing = editingTournament,
            busy = busyAction,
            onDismiss = { showCreateTournament = false; editingTournament = null },
            onSave = { draft ->
                onSaveTournament(draft) {
                    showCreateTournament = false
                    editingTournament = null
                }
            }
        )
    }

    roomTournament?.let { t ->
        val existingSec = roomSecretState.secret?.takeIf { it.tournamentId == t.id }
        RoomVaultEditorDialog(
            tournament = t,
            initialRoomId = existingSec?.roomId ?: "",
            initialPassword = existingSec?.roomPassword ?: "",
            initialServer = existingSec?.serverRegion ?: "India",
            initialNotes = existingSec?.notes ?: "",
            busy = busyAction,
            onDismiss = { roomTournament = null },
            onSave = { rId, rPass, srv, notes, notifyParticipants ->
                onSaveRoomSecret(t.id, rId, rPass, srv, notes, notifyParticipants) { roomTournament = null }
            }
        )
    }

    resultsTournament?.let { t ->
        MatchResultsDialog(
            tournament = t,
            participantsState = participantsState,
            busy = busyAction,
            onDismiss = {
                resultsTournament = null
                onSelectTournamentParticipants(null)
            },
            onSaveResult = { uid, kills, rank, prize, st, completed ->
                onSaveMatchResult(t.id, uid, kills, rank, prize, st, completed) {}
            },
            onAwardKillReward = { uid, verifiedKills, coinsPerKill, note ->
                onAwardKillReward(t.id, uid, verifiedKills, coinsPerKill, note)
            }
        )
    }

    verifyUidPlayer?.let { p ->
        VerifyUidIgnDialog(
            player = p,
            busy = busyAction,
            onDismiss = { verifyUidPlayer = null },
            onConfirm = { ign, ffUid, status, note ->
                onVerifyPlayerUid(p.userId, ign, ffUid, status, note) { verifyUidPlayer = null }
            }
        )
    }

    coinPlayer?.let { p ->
        AdjustCoinsDialog(
            player = p,
            busy = busyAction,
            onDismiss = { coinPlayer = null },
            onConfirm = { delta, reason ->
                onAdjustUserCoins(p.userId, delta, reason) { coinPlayer = null }
            }
        )
    }

    banPlayer?.let { p ->
        BanPlayerDialog(
            player = p,
            busy = busyAction,
            onDismiss = { banPlayer = null },
            onConfirm = { ban, reason ->
                onSetUserBan(p.userId, ban, reason) { banPlayer = null }
            }
        )
    }

    referralReviewPair?.let { (ref, approve) ->
        ReviewReferralDialog(
            referral = ref,
            approve = approve,
            busy = busyAction,
            onDismiss = { referralReviewPair = null },
            onConfirm = { note ->
                onReviewReferral(ref.referredUid.ifBlank { ref.id }, approve, note) { referralReviewPair = null }
            }
        )
    }

    reviewPair?.let { (req, approve) ->
        ReviewRequestDialog(
            request = req,
            approve = approve,
            busy = busyAction,
            onDismiss = { reviewPair = null },
            onConfirm = { note ->
                onReviewRequest(req.id, approve, note) { reviewPair = null }
            }
        )
    }

    if (showCreateAd || editingAd != null) {
        AdEditorDialog(
            existing = editingAd,
            busy = busyAction,
            onDismiss = { showCreateAd = false; editingAd = null },
            onSave = { draft ->
                onSaveAdvertisement(draft) {
                    showCreateAd = false
                    editingAd = null
                }
            }
        )
    }

    if (showScheduleNotif) {
        ScheduleNotificationDialog(
            tournaments = tournamentsList,
            preselected = preselectedNotifTournament,
            defaultLeadMinutes = appConfig.reminderLeadMinutes,
            busy = busyAction,
            onDismiss = { showScheduleNotif = false },
            onSubmit = { target, title, message, schedAt, dispatchNow ->
                onScheduleMatchNotification(target, title, message, schedAt, dispatchNow) {
                    showScheduleNotif = false
                }
            }
        )
    }

    if (showPostNotice) {
        PostAnnouncementDialog(
            busy = busyAction,
            onDismiss = { showPostNotice = false },
            onPost = { title, titleHi, msg, msgHi, cat, high ->
                onPostAnnouncement(title, titleHi, msg, msgHi, cat, high) { showPostNotice = false }
            }
        )
    }
}

@Composable
private fun AdminKpiTile(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    ArenaCard(modifier = modifier, borderColor = accent.copy(alpha = 0.5f)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(value, style = MaterialTheme.typography.headlineLarge, color = accent, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.labelMedium, color = LocalArenaColors.current.mutedText, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun AdminTournamentRow(
    tournament: Tournament,
    onEdit: () -> Unit,
    onRoom: () -> Unit,
    onResults: () -> Unit,
    onRemind: () -> Unit,
    onDelete: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    ArenaCard(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(
                    tournament.title,
                    style = MaterialTheme.typography.titleSmall,
                    color = cs.onBackground,
                    modifier = Modifier.weight(1f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                TournamentStatusBadge(tournament.parsedStatus())
            }
            Text(
                "${tournament.mode.replace("_", " ")} • ${tournament.entryType} (${tournament.entryFeeCoins} C) • Prize: ${tournament.prizePoolCoins} C • +${tournament.perKillCoins}/Kill • Slots: ${tournament.filledSlots}/${tournament.maxSlots}",
                style = MaterialTheme.typography.bodySmall,
                color = arena.mutedText
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                OutlinedButton(onClick = onEdit, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                    Icon(Icons.Filled.Edit, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(s.edit, style = MaterialTheme.typography.labelSmall)
                }
                OutlinedButton(onClick = onRoom, border = BorderStroke(1.dp, arena.cyan), contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                    Icon(Icons.Filled.Key, contentDescription = null, tint = arena.cyan, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (tournament.roomReady) "Room ✓" else s.manageRoom, color = arena.cyan, style = MaterialTheme.typography.labelSmall)
                }
                OutlinedButton(onClick = onResults, border = BorderStroke(1.dp, arena.gold), contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = arena.gold, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("${s.manageResults} & Kills", color = arena.gold, style = MaterialTheme.typography.labelSmall)
                }
                OutlinedButton(onClick = onRemind, border = BorderStroke(1.dp, arena.royalGreen), contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                    Icon(Icons.Filled.NotificationsActive, contentDescription = null, tint = arena.brightJade, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Remind", color = arena.brightJade, style = MaterialTheme.typography.labelSmall)
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(36.dp)) {
                    Icon(Icons.Filled.Delete, contentDescription = s.delete, tint = cs.error, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@Composable
private fun AdminPlayerRow(
    user: UserProfile,
    onVerifyUid: () -> Unit,
    onCoins: () -> Unit,
    onToggleBan: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val banned = user.hasBannedStatus()

    ArenaCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = when {
            banned -> cs.error.copy(alpha = 0.7f)
            user.parsedUidStatus() == UidVerificationStatus.PENDING -> arena.pendingAmber.copy(alpha = 0.6f)
            else -> arena.hairline
        }
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PlayerAvatar(
                    user.avatarIndex,
                    user.photoUrl,
                    size = 44.dp,
                    borderColor = if (banned) cs.error else arena.royalGreen
                )
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.horizontalScroll(rememberScrollState())
                    ) {
                        Text(user.inGameName.ifBlank { user.displayName }, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                        ArenaBadge(user.role, if (user.hasAdminRole()) arena.goldSurface else cs.surfaceVariant, if (user.hasAdminRole()) arena.gold else arena.mutedText)
                        UidStatusBadge(user.parsedUidStatus())
                        if (banned) ArenaBadge("BANNED", cs.errorContainer, cs.error)
                    }
                    Text(user.email, style = MaterialTheme.typography.bodySmall, color = arena.mutedText, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        "FF MAX UID: ${user.freeFireUid.ifBlank { "Not set" }} • Ref: ${user.effectiveReferralCode()}",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.brightJade
                    )
                    Text(
                        "Bal: ${formatCoins(user.coinBalance)} DEMO • ${user.matchesWon}W/${user.matchesPlayed}M • ${user.totalKills}K • Refs: ${user.referralCount}",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.gold
                    )
                }
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())
            ) {
                OutlinedButton(
                    onClick = onVerifyUid,
                    border = BorderStroke(1.dp, arena.royalGreen),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                    modifier = Modifier.defaultMinSize(minHeight = 40.dp).testTag("admin_verify_uid_${user.userId}")
                ) {
                    Icon(Icons.Filled.VerifiedUser, contentDescription = null, tint = arena.brightJade, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(s.verifyUidIgn, color = arena.brightJade, style = MaterialTheme.typography.labelSmall)
                }
                OutlinedButton(
                    onClick = onCoins,
                    border = BorderStroke(1.dp, arena.gold),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                    modifier = Modifier.defaultMinSize(minHeight = 40.dp)
                ) {
                    Icon(Icons.Filled.MonetizationOn, contentDescription = null, tint = arena.gold, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(s.adjustCoins, color = arena.gold, style = MaterialTheme.typography.labelSmall)
                }
                if (!user.hasAdminRole()) {
                    OutlinedButton(
                        onClick = onToggleBan,
                        border = BorderStroke(1.dp, if (banned) arena.winGreen else cs.error),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                        modifier = Modifier.defaultMinSize(minHeight = 40.dp)
                    ) {
                        Icon(Icons.Filled.Block, contentDescription = null, tint = if (banned) arena.winGreen else cs.error, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(
                            if (banned) s.unbanPlayer else s.banPlayer,
                            color = if (banned) arena.winGreen else cs.error,
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AdminRequestRow(
    request: CoinRequest,
    onApprove: () -> Unit,
    onReject: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val pending = request.status == CoinRequestStatus.PENDING.wire
    val (bg, fg) = when (CoinRequestStatus.fromWire(request.status)) {
        CoinRequestStatus.PENDING -> arena.pendingSurface to arena.pendingAmber
        CoinRequestStatus.APPROVED -> arena.winSurface to arena.winGreen
        CoinRequestStatus.REJECTED -> cs.errorContainer to cs.error
    }

    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = fg.copy(alpha = 0.5f)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("${request.inGameName} • ${formatCoins(request.amountCoins)} C", style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                ArenaBadge(request.status, bg, fg)
            }
            Text("${request.requestType} • ${request.userEmail}", style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
            if (!request.upiPreview.isNullOrBlank()) {
                Text("UPI Preview: ${request.upiPreview} (Non-functional)", style = MaterialTheme.typography.bodySmall, color = arena.pendingAmber)
            }
            if (!request.note.isNullOrBlank()) {
                Text("Note: ${request.note}", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
            }
            Text(formatShortDate(request.createdAt?.toDate()?.time), style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
            if (pending) {
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = onApprove,
                        modifier = Modifier.weight(1f).defaultMinSize(minHeight = 42.dp),
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = arena.winGreen, contentColor = arena.onCyan)
                    ) {
                        Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(s.approve, style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(
                        onClick = onReject,
                        modifier = Modifier.weight(1f).defaultMinSize(minHeight = 42.dp),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, cs.error)
                    ) {
                        Icon(Icons.Filled.Close, contentDescription = null, tint = cs.error, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(s.reject, color = cs.error, style = MaterialTheme.typography.labelMedium)
                    }
                }
            } else if (!request.adminNote.isNullOrBlank()) {
                Surface(shape = RoundedCornerShape(8.dp), color = cs.surfaceVariant) {
                    Text(
                        "Decision note: ${request.adminNote}",
                        style = MaterialTheme.typography.bodySmall,
                        color = fg,
                        modifier = Modifier.fillMaxWidth().padding(8.dp)
                    )
                }
            }
        }
    }
}
