package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.EntryType
import com.example.data.Tournament
import com.example.data.TournamentMode
import com.example.data.TournamentStatus
import com.example.data.UiState
import com.example.data.UserProfile
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.media.OfficialGameLauncher
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.DemoDisclaimerBanner
import com.example.ui.components.EmptyArenaState
import com.example.ui.components.GoldActionButton
import com.example.ui.components.SubScreenTopBar
import com.example.ui.components.TournamentBannerImage
import com.example.ui.components.TournamentStatusBadge
import com.example.ui.components.formatCoins
import com.example.ui.components.formatScheduledTime
import com.example.ui.theme.LocalArenaColors
import com.example.viewmodel.RoomSecretStateTag
import com.example.viewmodel.RoomSecretUiState

@Composable
fun TournamentsScreen(
    tournamentsState: UiState<List<Tournament>>,
    currentUserId: String,
    isVerifiedAdmin: Boolean,
    language: AppLanguage,
    initialModeFilter: TournamentMode?,
    onModeFilterConsumed: () -> Unit,
    onOpenDetail: (Tournament) -> Unit,
    onOpenAdmin: () -> Unit,
    onInfoMessage: (String) -> Unit = {}
) {
    val context = LocalContext.current
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    var modeFilter by remember { mutableStateOf<TournamentMode?>(initialModeFilter) }
    var entryFilter by remember { mutableStateOf<EntryType?>(null) }
    var statusFilter by remember { mutableStateOf<TournamentStatus?>(null) }

    LaunchedEffect(initialModeFilter) {
        if (initialModeFilter != null) {
            modeFilter = initialModeFilter
            onModeFilterConsumed()
        }
    }

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().widthIn(max = 840.dp),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = s.tournamentsTitle,
                            style = MaterialTheme.typography.headlineLarge,
                            color = cs.onBackground
                        )
                        ArenaBadge(
                            text = "CS FULL MAP • ${s.demoTag}",
                            containerColor = arena.goldSurface,
                            contentColor = arena.gold
                        )
                    }
                    Text(
                        text = s.heroSubtitle,
                        style = MaterialTheme.typography.bodySmall,
                        color = arena.mutedText
                    )
                }
            }

            // Official Free Fire MAX external launcher strip (honest disclaimer — no Garena API claim)
            item {
                ArenaCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = arena.royalGreen.copy(alpha = 0.55f),
                    containerColor = cs.surfaceVariant.copy(alpha = 0.7f)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(
                                text = s.perKillBonusNote,
                                style = MaterialTheme.typography.labelMedium,
                                color = arena.gold
                            )
                            Text(
                                text = s.gameLaunchDisclaimer,
                                style = MaterialTheme.typography.bodySmall,
                                color = arena.mutedText
                            )
                        }
                        OutlinedButton(
                            onClick = {
                                when (OfficialGameLauncher.openOfficialFreeFireMax(context)) {
                                    OfficialGameLauncher.LaunchOutcome.OPENED_GAME ->
                                        onInfoMessage("Launching official Free Fire MAX...")
                                    OfficialGameLauncher.LaunchOutcome.OPENED_PLAY_STORE ->
                                        onInfoMessage("Opening Free Fire MAX on Google Play Store.")
                                    OfficialGameLauncher.LaunchOutcome.UNAVAILABLE ->
                                        onInfoMessage("Unable to open external app or Play Store on this device.")
                                }
                            },
                            modifier = Modifier.defaultMinSize(minHeight = 44.dp).testTag("open_ffmax_list_button"),
                            border = BorderStroke(1.dp, arena.royalGreen),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Icon(
                                Icons.Filled.OpenInNew,
                                contentDescription = stringResource(R.string.cd_open_game),
                                tint = arena.brightJade,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(4.dp))
                            Text("FF MAX", style = MaterialTheme.typography.labelMedium, color = arena.brightJade)
                        }
                    }
                }
            }

            // Mode & Entry Filter Row
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        ArenaChip(
                            selected = modeFilter == null,
                            label = s.filterAll,
                            accent = cs.primary,
                            onClick = { modeFilter = null },
                            tag = "filter_mode_all"
                        )
                        ArenaChip(
                            selected = modeFilter == TournamentMode.SOLO_1V1_CS,
                            label = s.filter1v1,
                            accent = arena.cyan,
                            onClick = { modeFilter = TournamentMode.SOLO_1V1_CS },
                            tag = "filter_mode_1v1"
                        )
                        ArenaChip(
                            selected = modeFilter == TournamentMode.DUO_2V2_CS,
                            label = s.filter2v2,
                            accent = arena.gold,
                            onClick = { modeFilter = TournamentMode.DUO_2V2_CS },
                            tag = "filter_mode_2v2"
                        )
                        ArenaChip(
                            selected = entryFilter == EntryType.FREE,
                            label = s.filterFree,
                            accent = arena.winGreen,
                            onClick = {
                                entryFilter = if (entryFilter == EntryType.FREE) null else EntryType.FREE
                            },
                            tag = "filter_entry_free"
                        )
                        ArenaChip(
                            selected = entryFilter == EntryType.DEMO_COIN,
                            label = s.filterDemoCoin,
                            accent = arena.moltenGold,
                            onClick = {
                                entryFilter = if (entryFilter == EntryType.DEMO_COIN) null else EntryType.DEMO_COIN
                            },
                            tag = "filter_entry_demo"
                        )
                    }

                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf(
                            null to s.filterAll,
                            TournamentStatus.UPCOMING to s.statusUpcoming,
                            TournamentStatus.LIVE to s.statusLive,
                            TournamentStatus.COMPLETED to s.statusCompleted
                        ).forEach { (st, lbl) ->
                            ArenaChip(
                                selected = statusFilter == st,
                                label = lbl,
                                accent = if (st == TournamentStatus.LIVE) cs.error else arena.neonPurple,
                                onClick = { statusFilter = st },
                                tag = "filter_status_${st?.wire ?: "ALL"}"
                            )
                        }
                    }
                }
            }

            when (tournamentsState) {
                is UiState.Loading -> item { ArenaLoadingBox() }
                is UiState.Error -> item { ArenaErrorCard(tournamentsState.message) }
                is UiState.Success -> {
                    val filtered = tournamentsState.data.filter { t ->
                        (modeFilter == null || t.parsedMode() == modeFilter) &&
                            (entryFilter == null || t.parsedEntryType() == entryFilter) &&
                            (statusFilter == null || t.parsedStatus() == statusFilter)
                    }
                    if (filtered.isEmpty()) {
                        item {
                            EmptyArenaState(
                                icon = Icons.Filled.SportsEsports,
                                title = s.noTournamentsYet,
                                subtitle = if (isVerifiedAdmin) s.seedStarterHint else s.noTournamentsHint,
                                actionLabel = if (isVerifiedAdmin) s.adminDashboard else null,
                                onAction = if (isVerifiedAdmin) onOpenAdmin else null
                            )
                        }
                    } else {
                        items(filtered, key = { it.id }) { tournament ->
                            TournamentArenaCard(
                                tournament = tournament,
                                currentUserId = currentUserId,
                                langCode = language.code,
                                onClick = { onOpenDetail(tournament) }
                            )
                        }
                    }
                }
            }

            item { Spacer(Modifier.height(14.dp)) }
        }
    }
}

@Composable
private fun ArenaChip(
    selected: Boolean,
    label: String,
    accent: Color,
    onClick: () -> Unit,
    tag: String
) {
    FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(label, style = MaterialTheme.typography.labelMedium) },
        modifier = Modifier.defaultMinSize(minHeight = 40.dp).testTag(tag),
        colors = FilterChipDefaults.filterChipColors(
            selectedContainerColor = accent.copy(alpha = 0.22f),
            selectedLabelColor = accent,
            containerColor = MaterialTheme.colorScheme.surfaceVariant,
            labelColor = MaterialTheme.colorScheme.onSurfaceVariant
        ),
        border = FilterChipDefaults.filterChipBorder(
            enabled = true,
            selected = selected,
            borderColor = LocalArenaColors.current.hairline,
            selectedBorderColor = accent
        )
    )
}

@Composable
fun TournamentArenaCard(
    tournament: Tournament,
    currentUserId: String,
    langCode: String,
    onClick: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val joined = tournament.hasJoined(currentUserId)
    val is1v1 = tournament.parsedMode() == TournamentMode.SOLO_1V1_CS
    val modeColor = if (is1v1) arena.cyan else arena.gold
    val isFree = tournament.parsedEntryType() == EntryType.FREE

    ArenaCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("tournament_card_${tournament.id}"),
        borderColor = when {
            joined -> arena.winGreen.copy(alpha = 0.7f)
            tournament.parsedStatus() == TournamentStatus.LIVE -> cs.error.copy(alpha = 0.7f)
            else -> arena.hairline
        },
        onClick = onClick
    ) {
        Column {
            // Top artwork strip with gradient overlay & status pills
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(118.dp)
            ) {
                TournamentBannerImage(
                    bannerType = tournament.parsedBanner(),
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(
                                    arena.voidBg.copy(alpha = 0.3f),
                                    arena.voidBg.copy(alpha = 0.88f)
                                )
                            )
                        )
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(10.dp)
                        .align(Alignment.TopStart),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        TournamentStatusBadge(tournament.parsedStatus())
                        ArenaBadge(
                            text = if (is1v1) s.filter1v1 else s.filter2v2,
                            containerColor = modeColor.copy(alpha = 0.2f),
                            contentColor = modeColor,
                            icon = if (is1v1) Icons.Filled.Person else Icons.Filled.Groups
                        )
                    }
                    if (joined) {
                        ArenaBadge(
                            text = s.joinedBadge,
                            containerColor = arena.winSurface,
                            contentColor = arena.winGreen,
                            icon = Icons.Filled.CheckCircle
                        )
                    }
                }
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(horizontal = 14.dp, vertical = 10.dp)
                ) {
                    Text(
                        text = tournament.localizedTitle(langCode),
                        style = MaterialTheme.typography.titleLarge,
                        color = cs.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(Icons.Filled.Map, contentDescription = null, tint = arena.cyan, modifier = Modifier.size(13.dp))
                            Text(tournament.mapName, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(Icons.Filled.Schedule, contentDescription = null, tint = arena.gold, modifier = Modifier.size(13.dp))
                            Text(
                                formatScheduledTime(tournament.scheduledAtMillis),
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            // Metrics & Slot progress
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    MetricBlock(
                        label = s.prizePool,
                        value = "${formatCoins(tournament.prizePoolCoins)} ${s.demoTag}",
                        valueColor = arena.gold
                    )
                    MetricBlock(
                        label = s.perKill,
                        value = "${formatCoins(tournament.perKillCoins)} C",
                        valueColor = arena.cyan
                    )
                    MetricBlock(
                        label = s.entryLabel,
                        value = if (isFree) s.freeEntry else "${formatCoins(tournament.entryFeeCoins)} C",
                        valueColor = if (isFree) arena.winGreen else cs.primary
                    )
                }

                // Slot fill progress
                Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${s.slotsLabel}: ${tournament.filledSlots}/${tournament.maxSlots}",
                            style = MaterialTheme.typography.labelSmall,
                            color = cs.onSurfaceVariant
                        )
                        if (tournament.roomReady && joined) {
                            Text(
                                text = "ROOM ID READY",
                                style = MaterialTheme.typography.labelSmall,
                                color = arena.winGreen
                            )
                        } else if (tournament.slotsRemaining() == 0L) {
                            Text(
                                text = s.slotsFull,
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.error
                            )
                        } else {
                            Text(
                                text = "${tournament.slotsRemaining()} left",
                                style = MaterialTheme.typography.labelSmall,
                                color = arena.gold
                            )
                        }
                    }
                    LinearProgressIndicator(
                        progress = { tournament.fillFraction() },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(4.dp)),
                        color = if (tournament.slotsRemaining() == 0L) cs.error else modeColor,
                        trackColor = cs.surfaceVariant
                    )
                }

                if (!tournament.winnerName.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = arena.goldSurface,
                        border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.5f))
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = arena.gold, modifier = Modifier.size(16.dp))
                            Text(
                                text = "${s.winnerLabel}: ${tournament.winnerName}",
                                style = MaterialTheme.typography.labelMedium,
                                color = arena.gold
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MetricBlock(label: String, value: String, valueColor: Color) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = LocalArenaColors.current.mutedText)
        Text(value, style = MaterialTheme.typography.titleSmall, color = valueColor, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun TournamentDetailScreen(
    tournament: Tournament,
    profile: UserProfile?,
    currentUserId: String,
    isVerifiedAdmin: Boolean,
    language: AppLanguage,
    roomSecretState: RoomSecretUiState,
    busyAction: Boolean,
    onBack: () -> Unit,
    onRefreshRoomSecret: () -> Unit,
    onCopyMessage: (String) -> Unit,
    onRemindMe: (Tournament, String) -> Unit = { _, _ -> },
    onJoinConfirm: (ign: String, ffUid: String, partnerIgn: String?, partnerUid: String?, onDone: () -> Unit) -> Unit
) {
    BackHandler(onBack = onBack)

    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val clipboard = LocalClipboardManager.current
    val context = LocalContext.current

    val joined = tournament.hasJoined(currentUserId)
    val canAccessRoom = isVerifiedAdmin || joined
    val isDuo = tournament.parsedMode() == TournamentMode.DUO_2V2_CS
    val isFree = tournament.parsedEntryType() == EntryType.FREE
    val canJoin = !joined &&
        tournament.parsedStatus() == TournamentStatus.UPCOMING &&
        tournament.slotsRemaining() > 0L

    var showJoinDialog by remember { mutableStateOf(false) }

    LaunchedEffect(tournament.id, joined, isVerifiedAdmin, tournament.roomReady) {
        onRefreshRoomSecret()
    }

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 840.dp)
        ) {
            SubScreenTopBar(
                title = tournament.localizedTitle(language.code),
                subtitle = if (isDuo) s.modeDuoFull else s.modeSoloFull,
                onBack = onBack
            )

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Hero Banner
                ArenaCard(
                    modifier = Modifier.fillMaxWidth().height(180.dp),
                    borderBrush = Brush.linearGradient(listOf(arena.neonPurple, arena.gold))
                ) {
                    Box(Modifier.fillMaxSize()) {
                        TournamentBannerImage(tournament.parsedBanner(), Modifier.fillMaxSize())
                        Box(
                            Modifier.fillMaxSize().background(
                                Brush.verticalGradient(
                                    listOf(Color.Transparent, arena.voidBg.copy(alpha = 0.92f))
                                )
                            )
                        )
                        Row(
                            modifier = Modifier.align(Alignment.TopStart).padding(12.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            TournamentStatusBadge(tournament.parsedStatus())
                            ArenaBadge(
                                text = if (isDuo) s.filter2v2 else s.filter1v1,
                                containerColor = if (isDuo) arena.goldSurface else arena.cyanSurface,
                                contentColor = if (isDuo) arena.gold else arena.cyan
                            )
                            if (joined) {
                                ArenaBadge(
                                    text = s.joinedBadge,
                                    containerColor = arena.winSurface,
                                    contentColor = arena.winGreen,
                                    icon = Icons.Filled.CheckCircle
                                )
                            }
                        }
                        Column(
                            modifier = Modifier.align(Alignment.BottomStart).padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = tournament.localizedTitle(language.code),
                                style = MaterialTheme.typography.headlineMedium,
                                color = cs.onBackground
                            )
                            Text(
                                text = "${tournament.mapName}  •  ${formatScheduledTime(tournament.scheduledAtMillis)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                        }
                    }
                }

                // Prize & Entry Grid
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    DetailMetricCard(
                        label = s.prizePool,
                        value = "${formatCoins(tournament.prizePoolCoins)}",
                        unit = s.demoTag,
                        accent = arena.gold,
                        modifier = Modifier.weight(1f)
                    )
                    DetailMetricCard(
                        label = s.perKill,
                        value = "${formatCoins(tournament.perKillCoins)}",
                        unit = s.demoTag,
                        accent = arena.cyan,
                        modifier = Modifier.weight(1f)
                    )
                    DetailMetricCard(
                        label = s.entryLabel,
                        value = if (isFree) s.freeEntry else formatCoins(tournament.entryFeeCoins),
                        unit = if (isFree) "OPEN" else s.demoTag,
                        accent = if (isFree) arena.winGreen else cs.primary,
                        modifier = Modifier.weight(1f)
                    )
                }

                // Slots Card
                ArenaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(s.slotsLabel, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                            Text(
                                "${tournament.filledSlots} / ${tournament.maxSlots}",
                                style = MaterialTheme.typography.labelLarge,
                                color = arena.gold
                            )
                        }
                        LinearProgressIndicator(
                            progress = { tournament.fillFraction() },
                            modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)),
                            color = arena.gold,
                            trackColor = cs.surfaceVariant
                        )
                        Text(
                            text = s.perKillBonusNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = arena.brightJade
                        )
                    }
                }

                // Quick Actions: Match Reminder + Open Official Free Fire MAX
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = {
                            onRemindMe(tournament, formatScheduledTime(tournament.scheduledAtMillis))
                        },
                        enabled = !busyAction,
                        modifier = Modifier.weight(1f).defaultMinSize(minHeight = 48.dp).testTag("remind_me_button"),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.7f))
                    ) {
                        Icon(Icons.Filled.NotificationsActive, contentDescription = null, tint = arena.gold, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(s.remindMeBtn, style = MaterialTheme.typography.labelMedium, color = arena.gold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    OutlinedButton(
                        onClick = {
                            when (OfficialGameLauncher.openOfficialFreeFireMax(context)) {
                                OfficialGameLauncher.LaunchOutcome.OPENED_GAME ->
                                    onCopyMessage("Launching official Free Fire MAX...")
                                OfficialGameLauncher.LaunchOutcome.OPENED_PLAY_STORE ->
                                    onCopyMessage("Opening Free Fire MAX on Google Play Store.")
                                OfficialGameLauncher.LaunchOutcome.UNAVAILABLE ->
                                    onCopyMessage("Unable to launch Free Fire MAX or Play Store on this device.")
                            }
                        },
                        modifier = Modifier.weight(1f).defaultMinSize(minHeight = 48.dp).testTag("open_ffmax_detail_button"),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, arena.royalGreen)
                    ) {
                        Icon(Icons.Filled.OpenInNew, contentDescription = stringResource(R.string.cd_open_game), tint = arena.brightJade, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(s.openFreeFireMax, style = MaterialTheme.typography.labelMedium, color = arena.brightJade, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
                Text(
                    text = s.gameLaunchDisclaimer,
                    style = MaterialTheme.typography.bodySmall,
                    color = arena.mutedText
                )

                // Winner Podium (if completed / announced)
                if (!tournament.winnerName.isNullOrBlank() || !tournament.runnerUpName.isNullOrBlank()) {
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderBrush = Brush.linearGradient(listOf(arena.gold, arena.moltenGold)),
                        containerColor = arena.goldSurface.copy(alpha = 0.65f)
                    ) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = arena.gold)
                                Text(
                                    text = "${s.winnerLabel} & Results (${s.demoTag})",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = arena.gold
                                )
                            }
                            if (!tournament.winnerName.isNullOrBlank()) {
                                Text(
                                    text = "#1 ${s.winnerLabel}: ${tournament.winnerName}",
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = cs.onBackground,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            if (!tournament.runnerUpName.isNullOrBlank()) {
                                Text(
                                    text = "#2 ${s.runnerUpLabel}: ${tournament.runnerUpName}",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = arena.silver
                                )
                            }
                        }
                    }
                }

                // STRICTLY PROTECTED ROOM ID & PASSWORD VAULT
                ArenaCard(
                    modifier = Modifier.fillMaxWidth().testTag("room_credentials_vault"),
                    borderColor = if (canAccessRoom) arena.cyan.copy(alpha = 0.7f) else arena.hairline
                ) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = if (canAccessRoom) Icons.Filled.Key else Icons.Filled.Lock,
                                    contentDescription = null,
                                    tint = if (canAccessRoom) arena.cyan else arena.mutedText
                                )
                                Text(
                                    text = s.roomCredentialsTitle,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = cs.onBackground
                                )
                            }
                            if (canAccessRoom) {
                                IconButton(
                                    onClick = onRefreshRoomSecret,
                                    modifier = Modifier.size(40.dp).testTag("refresh_room_secret_button")
                                ) {
                                    Icon(Icons.Filled.Refresh, contentDescription = s.retry, tint = arena.cyan)
                                }
                            }
                        }

                        when {
                            !canAccessRoom || roomSecretState.tag == RoomSecretStateTag.LOCKED -> {
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = cs.surfaceVariant
                                ) {
                                    Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(s.roomLockedTitle, style = MaterialTheme.typography.labelLarge, color = arena.gold)
                                        Text(s.roomLockedDesc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                }
                            }
                            roomSecretState.tag == RoomSecretStateTag.LOADING -> ArenaLoadingBox()
                            roomSecretState.tag == RoomSecretStateTag.NOT_PUBLISHED -> {
                                Surface(shape = RoundedCornerShape(12.dp), color = arena.cyanSurface) {
                                    Text(
                                        text = s.roomNotPublished,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = arena.cyan,
                                        modifier = Modifier.fillMaxWidth().padding(14.dp)
                                    )
                                }
                            }
                            roomSecretState.tag == RoomSecretStateTag.ERROR -> {
                                ArenaErrorCard(
                                    message = roomSecretState.errorMessage ?: "Unable to fetch room secret",
                                    onRetry = onRefreshRoomSecret
                                )
                            }
                            roomSecretState.tag == RoomSecretStateTag.LOADED && roomSecretState.secret != null -> {
                                val sec = roomSecretState.secret
                                CredentialCopyRow(
                                    label = s.roomIdLabel,
                                    value = sec.roomId,
                                    onCopy = {
                                        clipboard.setText(AnnotatedString(sec.roomId))
                                        onCopyMessage("${s.roomIdLabel}: ${s.copiedMsg}")
                                    }
                                )
                                CredentialCopyRow(
                                    label = s.roomPassLabel,
                                    value = sec.roomPassword,
                                    onCopy = {
                                        clipboard.setText(AnnotatedString(sec.roomPassword))
                                        onCopyMessage("${s.roomPassLabel}: ${s.copiedMsg}")
                                    }
                                )
                                Text(
                                    text = "${s.serverLabel}: ${sec.serverRegion}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant
                                )
                                if (!sec.notes.isNullOrBlank()) {
                                    Text(
                                        text = sec.notes,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = arena.gold
                                    )
                                }
                            }
                        }
                    }
                }

                // Match Rules & Fair Play
                ArenaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Filled.GppGood, contentDescription = null, tint = arena.winGreen)
                            Text(s.rulesTitle, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                        }
                        Text(
                            text = tournament.rulesSummary.ifBlank {
                                "No Hack • No Cheats • No unfair gameplay. Confirmed cheaters are permanently banned."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant
                        )
                    }
                }

                DemoDisclaimerBanner(
                    title = s.demoDisclaimerTitle,
                    body = s.demoDisclaimerBody
                )

                Spacer(Modifier.height(8.dp))
            }

            // Sticky Join Footer
            Surface(
                color = cs.surfaceVariant,
                border = BorderStroke(1.dp, arena.hairline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(s.entryLabel, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(
                                Icons.Filled.MonetizationOn,
                                contentDescription = null,
                                tint = if (isFree) arena.winGreen else arena.gold,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = if (isFree) s.freeEntry else "${formatCoins(tournament.entryFeeCoins)} ${s.demoTag}",
                                style = MaterialTheme.typography.titleMedium,
                                color = if (isFree) arena.winGreen else arena.gold,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    GoldActionButton(
                        text = when {
                            joined -> s.joinedBadge
                            tournament.slotsRemaining() == 0L -> s.slotsFull
                            tournament.parsedStatus() != TournamentStatus.UPCOMING -> tournament.status
                            else -> s.joinTournament
                        },
                        enabled = canJoin,
                        loading = busyAction,
                        icon = if (joined) Icons.Filled.CheckCircle else Icons.Filled.SportsEsports,
                        onClick = { showJoinDialog = true },
                        modifier = Modifier.testTag("join_tournament_button")
                    )
                }
            }
        }
    }

    if (showJoinDialog) {
        JoinTournamentDialog(
            tournament = tournament,
            profile = profile,
            busy = busyAction,
            onDismiss = { showJoinDialog = false },
            onConfirm = { ign, ffUid, pIgn, pUid ->
                onJoinConfirm(ign, ffUid, pIgn, pUid) {
                    showJoinDialog = false
                }
            }
        )
    }
}

@Composable
private fun DetailMetricCard(
    label: String,
    value: String,
    unit: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    ArenaCard(modifier = modifier, borderColor = accent.copy(alpha = 0.45f)) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = LocalArenaColors.current.mutedText, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(value, style = MaterialTheme.typography.headlineSmall, color = accent, fontWeight = FontWeight.Bold)
            Text(unit, style = MaterialTheme.typography.labelSmall, color = accent.copy(alpha = 0.8f))
        }
    }
}

@Composable
private fun CredentialCopyRow(label: String, value: String, onCopy: () -> Unit) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = cs.surfaceVariant,
        border = BorderStroke(1.dp, arena.cyan.copy(alpha = 0.4f))
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column {
                Text(label, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                Text(value, style = MaterialTheme.typography.titleMedium, color = arena.cyan, fontWeight = FontWeight.Bold)
            }
            IconButton(
                onClick = onCopy,
                modifier = Modifier.size(44.dp).testTag("copy_${label.lowercase().replace(" ", "_")}")
            ) {
                Icon(
                    imageVector = Icons.Filled.ContentCopy,
                    contentDescription = stringResource(R.string.cd_copy_clipboard),
                    tint = arena.gold
                )
            }
        }
    }
}

@Composable
private fun JoinTournamentDialog(
    tournament: Tournament,
    profile: UserProfile?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (String, String, String?, String?) -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val isDuo = tournament.parsedMode() == TournamentMode.DUO_2V2_CS

    var ign by remember { mutableStateOf(profile?.inGameName ?: "") }
    var ffUid by remember { mutableStateOf(profile?.freeFireUid ?: "") }
    var partnerIgn by remember { mutableStateOf("") }
    var partnerUid by remember { mutableStateOf("") }
    var validationError by remember { mutableStateOf<String?>(null) }

    val myCoins = profile?.coinBalance ?: 0L
    val hasEnough = myCoins >= tournament.entryFeeCoins

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text(s.joinDialogTitle, style = MaterialTheme.typography.headlineSmall, color = cs.onBackground) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = if (hasEnough) arena.goldSurface else cs.errorContainer
                ) {
                    Text(
                        text = if (tournament.entryFeeCoins == 0L) {
                            "${s.entryLabel}: ${s.freeEntry}"
                        } else {
                            "${s.entryLabel}: ${formatCoins(tournament.entryFeeCoins)} ${s.demoTag}  •  Balance: ${formatCoins(myCoins)}"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = if (hasEnough) arena.gold else cs.error,
                        modifier = Modifier.fillMaxWidth().padding(10.dp)
                    )
                }

                OutlinedTextField(
                    value = ign,
                    onValueChange = { ign = it.take(40); validationError = null },
                    label = { Text(s.ignLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("join_ign_input")
                )
                OutlinedTextField(
                    value = ffUid,
                    onValueChange = { ffUid = it.take(20); validationError = null },
                    label = { Text(s.ffUidLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("join_uid_input")
                )
                if (isDuo) {
                    OutlinedTextField(
                        value = partnerIgn,
                        onValueChange = { partnerIgn = it.take(40); validationError = null },
                        label = { Text(s.partnerIgnLabel) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth().testTag("join_partner_ign_input")
                    )
                    OutlinedTextField(
                        value = partnerUid,
                        onValueChange = { partnerUid = it.take(20); validationError = null },
                        label = { Text(s.partnerUidLabel) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth().testTag("join_partner_uid_input")
                    )
                }
                if (!hasEnough) {
                    Text(s.insufficientCoins, style = MaterialTheme.typography.bodySmall, color = cs.error)
                }
                if (validationError != null) {
                    Text(validationError!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
                }
            }
        },
        confirmButton = {
            GoldActionButton(
                text = s.confirmJoin,
                enabled = hasEnough && !busy,
                loading = busy,
                onClick = {
                    when {
                        ign.trim().isEmpty() -> validationError = "Enter your In-Game Name (IGN)."
                        ffUid.trim().isEmpty() -> validationError = "Enter your Free Fire UID."
                        isDuo && partnerIgn.trim().isEmpty() -> validationError = "Enter your teammate's IGN for 2v2 CS."
                        isDuo && partnerUid.trim().isEmpty() -> validationError = "Enter your teammate's UID for 2v2 CS."
                        else -> onConfirm(
                            ign.trim(),
                            ffUid.trim(),
                            partnerIgn.trim().takeIf { isDuo && it.isNotEmpty() },
                            partnerUid.trim().takeIf { isDuo && it.isNotEmpty() }
                        )
                    }
                },
                modifier = Modifier.testTag("confirm_join_dialog_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) {
                Text(s.cancel, color = cs.onSurfaceVariant)
            }
        }
    )
}
