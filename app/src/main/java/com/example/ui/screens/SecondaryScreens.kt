package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Android
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.History
import androidx.compose.foundation.clickable
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.R
import com.example.data.Announcement
import com.example.data.AnnouncementCategory
import com.example.data.LeaderboardEntry
import com.example.data.MatchHistoryItem
import com.example.data.PlayerNotification
import com.example.data.ResultStatus
import com.example.data.TournamentMode
import com.example.data.UiState
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.components.AppLogoEmblem
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.EmptyArenaState
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.SubScreenTopBar
import com.example.ui.components.formatCoins
import com.example.ui.components.formatShortDate
import com.example.ui.theme.LocalArenaColors

@Composable
fun LeaderboardScreen(
    leaderboardState: UiState<List<LeaderboardEntry>>,
    currentUserId: String,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(
                title = s.leaderboard,
                subtitle = "Public Non-PII Competitive Rankings",
                onBack = onBack
            )

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (leaderboardState) {
                    is UiState.Loading -> item { ArenaLoadingBox() }
                    is UiState.Error -> item { ArenaErrorCard(leaderboardState.message) }
                    is UiState.Success -> {
                        val list = leaderboardState.data
                        if (list.isEmpty()) {
                            item {
                                EmptyArenaState(
                                    icon = Icons.Filled.EmojiEvents,
                                    title = s.leaderboard,
                                    subtitle = s.noLeaderboardYet
                                )
                            }
                        } else {
                            // Top-3 Podium
                            item {
                                val first = list.getOrNull(0)
                                val second = list.getOrNull(1)
                                val third = list.getOrNull(2)
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.Bottom
                                ) {
                                    PodiumCard(
                                        entry = second,
                                        rank = 2,
                                        accent = arena.silver,
                                        height = 148.dp,
                                        modifier = Modifier.weight(1f)
                                    )
                                    PodiumCard(
                                        entry = first,
                                        rank = 1,
                                        accent = arena.gold,
                                        height = 176.dp,
                                        modifier = Modifier.weight(1.1f)
                                    )
                                    PodiumCard(
                                        entry = third,
                                        rank = 3,
                                        accent = arena.bronze,
                                        height = 136.dp,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }

                            itemsIndexed(list, key = { _, e -> e.userId }) { idx, entry ->
                                val rank = idx + 1
                                val isMe = entry.userId == currentUserId
                                val rankColor = when (rank) {
                                    1 -> arena.gold
                                    2 -> arena.silver
                                    3 -> arena.bronze
                                    else -> arena.mutedText
                                }
                                ArenaCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    borderColor = if (isMe) arena.cyan else arena.hairline,
                                    containerColor = if (isMe) arena.cyanSurface.copy(alpha = 0.5f) else cs.surface
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text(
                                            text = "#$rank",
                                            style = MaterialTheme.typography.titleMedium,
                                            color = rankColor,
                                            fontWeight = FontWeight.Bold,
                                            modifier = Modifier.width(34.dp),
                                            textAlign = TextAlign.Center
                                        )
                                        PlayerAvatar(
                                            avatarIndex = entry.avatarIndex,
                                            photoUrl = entry.photoUrl,
                                            size = 42.dp,
                                            borderColor = rankColor
                                        )
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = entry.inGameName.ifBlank { entry.displayName } + if (isMe) " (You)" else "",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = cs.onBackground,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = "${entry.matchesWon}W • ${entry.totalKills}K • ${entry.matchesPlayed}M",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = arena.mutedText
                                            )
                                        }
                                        Column(horizontalAlignment = Alignment.End) {
                                            Text(
                                                text = "${formatCoins(entry.rankPoints)}",
                                                style = MaterialTheme.typography.titleMedium,
                                                color = arena.gold,
                                                fontWeight = FontWeight.Bold
                                            )
                                            Text(
                                                text = s.rankPoints,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = arena.mutedText
                                            )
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

@Composable
private fun PodiumCard(
    entry: LeaderboardEntry?,
    rank: Int,
    accent: Color,
    height: androidx.compose.ui.unit.Dp,
    modifier: Modifier = Modifier
) {
    val cs = MaterialTheme.colorScheme
    ArenaCard(
        modifier = modifier.height(height),
        borderColor = accent.copy(alpha = if (entry != null) 0.8f else 0.25f)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.verticalGradient(listOf(accent.copy(alpha = 0.2f), cs.surface)))
                .padding(8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text("#$rank", style = MaterialTheme.typography.labelLarge, color = accent, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            if (entry != null) {
                PlayerAvatar(
                    avatarIndex = entry.avatarIndex,
                    photoUrl = entry.photoUrl,
                    size = if (rank == 1) 52.dp else 40.dp,
                    borderColor = accent
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = entry.inGameName.ifBlank { entry.displayName },
                    style = MaterialTheme.typography.labelMedium,
                    color = cs.onBackground,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${formatCoins(entry.rankPoints)} pts",
                    style = MaterialTheme.typography.labelSmall,
                    color = accent
                )
                Text(
                    text = "${entry.matchesWon}W • ${entry.totalKills}K",
                    style = MaterialTheme.typography.bodySmall,
                    color = LocalArenaColors.current.mutedText,
                    maxLines = 1
                )
            } else {
                Text("—", style = MaterialTheme.typography.titleLarge, color = LocalArenaColors.current.mutedText)
            }
        }
    }
}

@Composable
fun NotificationsScreen(
    language: AppLanguage,
    announcementsState: UiState<List<Announcement>>,
    notificationsState: UiState<List<PlayerNotification>>,
    onMarkRead: (String) -> Unit,
    onMarkAllRead: () -> Unit,
    hasNotificationPermission: Boolean = true,
    onRequestNotificationPermission: () -> Unit = {},
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    var tab by remember { mutableIntStateOf(0) } // 0 = Personal Alerts, 1 = Global Announcements

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(
                title = s.notifications,
                onBack = onBack,
                trailing = {
                    if (tab == 0) {
                        TextButton(onClick = onMarkAllRead, modifier = Modifier.testTag("mark_all_read_button")) {
                            Icon(Icons.Filled.DoneAll, contentDescription = null, tint = arena.cyan, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(s.markAllRead, style = MaterialTheme.typography.labelMedium, color = arena.cyan)
                        }
                    }
                }
            )

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 6.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(cs.surfaceVariant)
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                listOf(s.personalAlerts, s.globalNotices).forEachIndexed { idx, label ->
                    val sel = tab == idx
                    Surface(
                        onClick = { tab = idx },
                        modifier = Modifier.weight(1f).defaultMinSize(minHeight = 42.dp).testTag("notif_tab_$idx"),
                        shape = RoundedCornerShape(10.dp),
                        color = if (sel) arena.neonPurple else Color.Transparent
                    ) {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 8.dp)) {
                            Text(
                                text = label,
                                style = MaterialTheme.typography.labelMedium,
                                color = if (sel) cs.onBackground else arena.mutedText
                            )
                        }
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (tab == 0) {
                    if (!hasNotificationPermission) {
                        item {
                            ArenaCard(
                                modifier = Modifier.fillMaxWidth(),
                                borderColor = arena.gold.copy(alpha = 0.6f),
                                containerColor = arena.goldSurface.copy(alpha = 0.45f)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Filled.NotificationsActive, contentDescription = null, tint = arena.gold)
                                    Column(Modifier.weight(1f)) {
                                        Text("Enable Local Alerts", style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                        Text("Allow Android notifications for room credentials & match reminders.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                    OutlinedButton(onClick = onRequestNotificationPermission, border = BorderStroke(1.dp, arena.gold)) {
                                        Text("Allow", color = arena.gold, style = MaterialTheme.typography.labelMedium)
                                    }
                                }
                            }
                        }
                    }
                    when (notificationsState) {
                        is UiState.Loading -> item { ArenaLoadingBox() }
                        is UiState.Error -> item { ArenaErrorCard(notificationsState.message) }
                        is UiState.Success -> {
                            if (notificationsState.data.isEmpty()) {
                                item {
                                    EmptyArenaState(
                                        icon = Icons.Filled.Notifications,
                                        title = s.personalAlerts,
                                        subtitle = s.noNotificationsYet
                                    )
                                }
                            } else {
                                items(notificationsState.data, key = { it.id }) { n ->
                                    val catAccent = when (n.category) {
                                        "KILL_REWARD", "REFERRAL_REWARD", "PRIZE_WIN" -> arena.gold
                                        "ROOM_READY", "UID_VERIFICATION" -> arena.winGreen
                                        "MATCH_REMINDER" -> arena.brightJade
                                        "FAIR_PLAY" -> cs.error
                                        else -> arena.cyan
                                    }
                                    ArenaCard(
                                        modifier = Modifier.fillMaxWidth(),
                                        borderColor = if (!n.readFlag) catAccent else arena.hairline,
                                        onClick = { if (!n.readFlag) onMarkRead(n.id) }
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(14.dp),
                                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                                            verticalAlignment = Alignment.Top
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(10.dp)
                                                    .padding(top = 4.dp)
                                                    .clip(CircleShape)
                                                    .background(if (!n.readFlag) catAccent else arena.hairline)
                                            )
                                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    ArenaBadge(
                                                        text = n.category.replace("_", " "),
                                                        containerColor = catAccent.copy(alpha = 0.16f),
                                                        contentColor = catAccent
                                                    )
                                                    Text(
                                                        formatShortDate(n.createdAt?.toDate()?.time),
                                                        style = MaterialTheme.typography.labelSmall,
                                                        color = arena.mutedText
                                                    )
                                                }
                                                Text(n.title, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                                Text(n.message, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                } else {
                    when (announcementsState) {
                        is UiState.Loading -> item { ArenaLoadingBox() }
                        is UiState.Error -> item { ArenaErrorCard(announcementsState.message) }
                        is UiState.Success -> {
                            if (announcementsState.data.isEmpty()) {
                                item {
                                    EmptyArenaState(
                                        icon = Icons.Filled.Campaign,
                                        title = s.globalNotices,
                                        subtitle = s.noNotificationsYet
                                    )
                                }
                            } else {
                                items(announcementsState.data, key = { it.id }) { a ->
                                    val cat = AnnouncementCategory.fromWire(a.category)
                                    val accent = when (cat) {
                                        AnnouncementCategory.FAIR_PLAY -> arena.winGreen
                                        AnnouncementCategory.WINNER -> arena.gold
                                        AnnouncementCategory.TOURNAMENT -> arena.cyan
                                        AnnouncementCategory.UPDATE -> cs.primary
                                    }
                                    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = accent.copy(alpha = 0.55f)) {
                                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Row(
                                                Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                ArenaBadge(cat.wire.replace("_", " "), accent.copy(alpha = 0.16f), accent)
                                                Text(
                                                    formatShortDate(a.createdAt?.toDate()?.time),
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = arena.mutedText
                                                )
                                            }
                                            Text(
                                                a.localizedTitle(language.code),
                                                style = MaterialTheme.typography.titleMedium,
                                                color = cs.onBackground
                                            )
                                            Text(
                                                a.localizedMessage(language.code),
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onSurfaceVariant
                                            )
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

@Composable
fun MatchHistoryScreen(
    historyState: UiState<List<MatchHistoryItem>>,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(title = s.matchHistory, onBack = onBack)

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (historyState) {
                    is UiState.Loading -> item { ArenaLoadingBox() }
                    is UiState.Error -> item { ArenaErrorCard(historyState.message) }
                    is UiState.Success -> {
                        if (historyState.data.isEmpty()) {
                            item {
                                EmptyArenaState(
                                    icon = Icons.Filled.History,
                                    title = s.noHistoryYet,
                                    subtitle = s.noHistoryHint
                                )
                            }
                        } else {
                            items(historyState.data, key = { it.id }) { h ->
                                val status = ResultStatus.fromWire(h.resultStatus)
                                val (bg, fg) = when (status) {
                                    ResultStatus.WINNER -> arena.goldSurface to arena.gold
                                    ResultStatus.RUNNER_UP -> cs.surfaceVariant to arena.silver
                                    ResultStatus.DISQUALIFIED -> cs.errorContainer to cs.error
                                    ResultStatus.PLAYED -> arena.winSurface to arena.winGreen
                                    ResultStatus.REGISTERED -> arena.cyanSurface to arena.cyan
                                }
                                val isDuo = TournamentMode.fromWire(h.mode) == TournamentMode.DUO_2V2_CS
                                ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = fg.copy(alpha = 0.5f)) {
                                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = h.tournamentTitle,
                                                style = MaterialTheme.typography.titleSmall,
                                                color = cs.onBackground,
                                                modifier = Modifier.weight(1f),
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            ArenaBadge(status.wire.replace("_", " "), bg, fg)
                                        }
                                        Text(
                                            text = "${if (isDuo) "2v2 CS" else "1v1 CS"} • ${h.mapName} • ${formatShortDate(h.joinedAt?.toDate()?.time)}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                        Row(
                                            Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween
                                        ) {
                                            Text("${s.kills}: ${h.kills}", style = MaterialTheme.typography.labelMedium, color = arena.cyan)
                                            Text(
                                                "Rank: ${if (h.placement > 0) "#${h.placement}" else "Pending"}",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = cs.onSurfaceVariant
                                            )
                                            Text(
                                                "Prize: +${formatCoins(h.prizeWonCoins)} ${s.demoTag}",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = arena.gold
                                            )
                                        }
                                        if (h.killRewardAwarded && h.killRewardCoins > 0L) {
                                            ArenaBadge(
                                                text = "Verified Kill Bonus: +${formatCoins(h.killRewardCoins)} ${s.demoTag}",
                                                containerColor = arena.winSurface,
                                                contentColor = arena.winGreen,
                                                icon = Icons.Filled.Lock
                                            )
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

@Composable
fun FairPlayScreen(
    language: AppLanguage,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val isHi = language == AppLanguage.HINDI

    val rules = if (isHi) {
        listOf(
            Triple(Icons.Filled.Block, "कोई हैक नहीं (No Hack)", "ऑटो-हेडशॉट पैनल, वॉल-हैक, AIMBOT, स्क्रिप्ट या मॉडिफाइड APK/OBB फाइलों का उपयोग पूरी तरह वर्जित है।"),
            Triple(Icons.Filled.Security, "कोई चीट नहीं (No Cheats)", "मैप बग, स्पीड ग्लिच, एंटीना फाइल या अनधिकृत थर्ड-पार्टी टूल्स पर तुरंत डिसक्वालिफाई व बैन किया जाएगा।"),
            Triple(Icons.Filled.Shield, "कोई हॉर्स नहीं (No Horses)", "अकाउंट पायलटिंग, किसी और से मैच खिलवाना, बूस्टिंग, घोस्टिंग या फेक स्मर्फ़ अकाउंट पूरी तरह प्रतिबंधित हैं।"),
            Triple(Icons.Filled.GppGood, "100% फेयर प्ले", "1v1 CS और 2v2 CS में कोई टीमिंग नहीं, कोई स्ट्रीम स्नाइपिंग नहीं। ईमानदार प्रतिस्पर्धा अनिवार्य है।"),
            Triple(Icons.Filled.Verified, "एंटी-फ्रॉड सत्यापन", "हर किल रिवॉर्ड (+10 डेमो/किल) और रेफरल (+10 डेमो) की एडमिन जांच व डुप्लीकेट-प्रूफ लॉक के बाद ही क्रेडिट होता है।"),
            Triple(Icons.Filled.Lock, "सुरक्षित प्रमाणीकरण व डेटा सुरक्षा", "सत्यापित Google Sign-In और सर्वर-साइड Firestore सुरक्षा नियमों द्वारा आपके ईमेल, रूम ID और डेटा की सुरक्षा की जाती है।")
        )
    } else {
        listOf(
            Triple(Icons.Filled.Block, "No Hack", "Auto-headshot panels, wall hacks, aimbots, DPI cheat injectors, or modified APK/OBB files are strictly prohibited."),
            Triple(Icons.Filled.Security, "No Cheats", "Exploiting map glitches, antenna files, config mods, or unauthorized third-party tools causes immediate ban."),
            Triple(Icons.Filled.Shield, "No Horses (No Account Piloting)", "Account piloting, letting another player play on your UID, boosting, ghosting, or duplicate smurf accounts are strictly forbidden."),
            Triple(Icons.Filled.GppGood, "100% Fair Play", "Zero teaming in 1v1 & 2v2 CS, no stream sniping, no sharing custom Room ID/Password with outsiders."),
            Triple(Icons.Filled.Verified, "Anti-Fraud Verification", "Every UID, referral (+10 demo coins), and kill reward (+10 demo coins/kill) requires verified admin review with immutable anti-duplicate locks."),
            Triple(Icons.Filled.Lock, "Secure Auth & Protect Player Data", "Protected by verified Google Sign-In and server-side zero-trust Firestore rules isolating private email/wallet data from public leaderboards.")
        )
    }

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(title = s.fairPlay, subtitle = s.fairPlaySubtitle, onBack = onBack)
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                ArenaCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = arena.winGreen,
                    containerColor = arena.winSurface.copy(alpha = 0.55f)
                ) {
                    Row(
                        modifier = Modifier.padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Icon(Icons.Filled.GppGood, contentDescription = null, tint = arena.winGreen, modifier = Modifier.size(40.dp))
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = if (isHi) "ज़ीरो-टॉलरेंस एंटी-चीट" else "Zero-Tolerance Anti-Cheat",
                                style = MaterialTheme.typography.titleLarge,
                                color = arena.winGreen
                            )
                            Text(
                                text = if (isHi) "100% फेयर प्ले • कोई हैक नहीं • कोई चीट नहीं • कोई हॉर्स नहीं" else "NO HACK • NO CHEATS • NO HORSES • 100% FAIR PLAY",
                                style = MaterialTheme.typography.labelMedium,
                                color = cs.onBackground
                            )
                        }
                    }
                }

                rules.forEach { (icon, title, body) ->
                    FairPlayRuleCard(icon = icon, title = title, body = body)
                }
            }
        }
    }
}

@Composable
private fun FairPlayRuleCard(icon: ImageVector, title: String, body: String) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    ArenaCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.Top
        ) {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(10.dp)).background(arena.winSurface),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = arena.winGreen, modifier = Modifier.size(20.dp))
            }
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                Text(body, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
            }
        }
    }
}

@Composable
fun ApkBuildGuideScreen(
    language: AppLanguage,
    completedChecklistIds: Set<String> = emptySet(),
    onToggleChecklistItem: (String) -> Unit = {},
    onCopied: (String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val clipboard = LocalClipboardManager.current
    val isHi = language == AppLanguage.HINDI

    val steps = listOf(
        Triple(
            "1",
            if (isHi) "सीधा APK / AAB एक्सपोर्ट (सबसे आसान)" else "Quick APK / AAB Export (Fastest)",
            if (isHi) "प्रोजेक्ट सेटिंग्स मेनू से सीधे साइन्ड Android APK या Google Play App Bundle (.aab) जेनरेट करें, या पूरा Android प्रोजेक्ट ZIP / GitHub पर एक्सपोर्ट करें।"
            else "Use the project settings menu to generate an installable APK or Google Play App Bundle (.aab) directly, or export the full project as a ZIP / GitHub repo."
        ),
        Triple(
            "2",
            if (isHi) "Android Studio में खोलें" else "Open in Android Studio (JDK 11+)",
            if (isHi) "एक्सपोर्ट किए गए प्रोजेक्ट को Android Studio में खोलें, app/google-services.json सत्यापित करें और Gradle Sync पूरा होने दें।"
            else "Open the exported Gradle project in Android Studio, verify app/google-services.json matches your SHA-1/SHA-256 certificate, and let Gradle Sync finish."
        ),
        Triple(
            "3",
            if (isHi) "Debug APK बिल्ड करें" else "Build Debug APK via Gradle",
            "gradle :app:assembleDebug\n# Output: app/build/outputs/apk/debug/app-debug.apk"
        ),
        Triple(
            "4",
            if (isHi) "Release APK / AAB बिल्ड करें" else "Build Signed Release APK / AAB",
            "gradle :app:assembleRelease\ngradle :app:bundleRelease\n# Outputs: app/build/outputs/apk/release/ & bundle/release/"
        ),
        Triple(
            "5",
            if (isHi) "Android डिवाइस पर इंस्टॉल करें" else "Install APK on Android Device",
            if (isHi) "app-debug.apk अपने फोन पर ट्रांसफर करें, 'Install unknown apps' अनुमति दें (या adb install -r app-debug.apk चलाएं), और Google से साइन इन करें।"
            else "Transfer the signed APK to your Android device (Android 7.0+ / API 24+), enable 'Install from this source', or install via USB using: adb install -r app-debug.apk"
        )
    )

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(title = s.apkGuideTitle, subtitle = s.apkGuideSubtitle, onBack = onBack)
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                ArenaCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderBrush = Brush.linearGradient(listOf(arena.winGreen, arena.cyan))
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        AppLogoEmblem(size = 64.dp)
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(s.appBrand, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                ArenaBadge("v${BuildConfig.VERSION_NAME}", arena.winSurface, arena.winGreen, icon = Icons.Filled.Android)
                            }
                            Text(
                                text = "Package: ${BuildConfig.APPLICATION_ID}",
                                style = MaterialTheme.typography.bodySmall,
                                color = arena.cyan
                            )
                            Text(
                                text = "Min SDK 24 (Android 7.0) • Target SDK 36",
                                style = MaterialTheme.typography.labelSmall,
                                color = arena.mutedText
                            )
                        }
                    }
                }

                // Honest Build & Publishing Status Banner (NO fake download button or fake Play Store live badge)
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = arena.goldSurface.copy(alpha = 0.55f),
                    border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.6f))
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        ArenaBadge(
                            text = if (isHi) "लोकल नेटिव बिल्ड • अभी पब्लिश नहीं" else "LOCAL NATIVE BUILD — NOT PUBLISHED",
                            containerColor = arena.voidBg.copy(alpha = 0.65f),
                            contentColor = arena.gold,
                            icon = Icons.Filled.Build
                        )
                        Text(
                            text = if (isHi) "कोई नकली डाउनलोड लिंक नहीं: आप नेटिव Android ऐप चला रहे हैं। नीचे दिए चरणों से प्रोजेक्ट सेटिंग्स मेनू या Gradle के जरिए अपना APK व साइन्ड AAB तैयार करें।"
                            else "Download APK Section (Honest Status): No fake direct-download server is attached. Generate the real installable APK or signed Google Play AAB via your project's Settings -> Export menu or the Gradle commands below.",
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant
                        )
                    }
                }

                steps.forEach { (num, title, body) ->
                    val isCmd = body.startsWith("gradle ")
                    ArenaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier.size(28.dp).clip(CircleShape).background(arena.goldSurface),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(num, style = MaterialTheme.typography.labelLarge, color = arena.gold)
                                }
                                Text(title, style = MaterialTheme.typography.titleSmall, color = cs.onBackground, modifier = Modifier.weight(1f))
                                if (isCmd) {
                                    IconButton(
                                        onClick = {
                                            clipboard.setText(AnnotatedString(body.lines().first()))
                                            onCopied(s.copiedMsg)
                                        },
                                        modifier = Modifier.size(38.dp).testTag("copy_gradle_step_$num")
                                    ) {
                                        Icon(
                                            Icons.Filled.ContentCopy,
                                            contentDescription = stringResource(R.string.cd_copy_clipboard),
                                            tint = arena.gold,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                            }
                            if (isCmd) {
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = arena.voidBg,
                                    border = BorderStroke(1.dp, arena.hairline)
                                ) {
                                    Text(
                                        text = body,
                                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                                        color = arena.cyan,
                                        modifier = Modifier.fillMaxWidth().padding(12.dp)
                                    )
                                }
                            } else {
                                Text(body, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                        }
                    }
                }

                // Signed Release Keystore Command
                ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.royalGreen.copy(alpha = 0.45f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = if (isHi) "Upload Keystore बनाएं (Play App Signing)" else "Generate Upload Keystore (Signed AAB)",
                            style = MaterialTheme.typography.titleSmall,
                            color = arena.brightJade
                        )
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = arena.voidBg,
                            border = BorderStroke(1.dp, arena.hairline)
                        ) {
                            Text(
                                text = "keytool -genkey -v -keystore my-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload",
                                style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                                color = arena.cyan,
                                modifier = Modifier.fillMaxWidth().padding(12.dp)
                            )
                        }
                        Text(
                            text = if (isHi) "नोट: Release कीस्टोर के SHA-1 व SHA-256 फ़िंगरप्रिंट Firebase Console में जोड़ें ताकि Google Sign-In काम करे।"
                            else "Add both your Upload & Play App Signing SHA-1 / SHA-256 fingerprints in Firebase Console so Google Sign-In works in production.",
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant
                        )
                    }
                }

                // Interactive Google Play Console Publishing Checklist
                val checklistItems = listOf(
                    "app_icon" to if (isHi) "कस्टम Adaptive Icon (512×512 PNG) व फीचर ग्राफिक (1024×500) तैयार करें" else "Prepare 512×512 app icon, 1024×500 feature graphic & phone/tablet screenshots",
                    "privacy_policy" to if (isHi) "सार्वजनिक Privacy Policy URL होस्ट करें व Data Safety फ़ॉर्म भरें" else "Host a public Privacy Policy URL & complete Play Console Data Safety form",
                    "demo_disclosure" to if (isHi) "स्पष्ट रूप से घोषित करें कि सभी कॉइन्स नॉन-रिडीमेबल DEMO हैं (कोई जुआ/नकद नहीं)" else "Disclose non-redeemable DEMO virtual coins (zero real-money gambling or cash prizes)",
                    "content_rating" to if (isHi) "IARC Content Rating प्रश्नावली और Target Audience पूरा करें" else "Complete IARC Content Rating questionnaire & Target Audience declarations",
                    "firebase_sha" to if (isHi) "Firebase Console में Release + Play Signing SHA-1/SHA-256 जोड़ें" else "Register Release & Play App Signing SHA-1/SHA-256 in Firebase Console",
                    "fcm_admob" to if (isHi) "वैकल्पिक: FCM सर्वर पुश व स्वीकृत Google AdMob ID कॉन्फ़िगर करें" else "Optional: Configure FCM server push & approved Google AdMob publisher IDs",
                    "closed_testing" to if (isHi) "Internal/Closed Testing ट्रैक पर साइन्ड .aab अपलोड कर टेस्ट करें" else "Upload signed app-release.aab to Internal/Closed Testing before production rollout"
                )
                val doneCount = checklistItems.count { (id, _) -> id in completedChecklistIds }
                ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.gold.copy(alpha = 0.55f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = if (isHi) "Google Play Console चेकलिस्ट" else "Google Play Console Checklist",
                                style = MaterialTheme.typography.titleMedium,
                                color = arena.gold
                            )
                            ArenaBadge(
                                text = "$doneCount / ${checklistItems.size}",
                                containerColor = arena.goldSurface,
                                contentColor = arena.gold
                            )
                        }
                        checklistItems.forEach { (id, label) ->
                            val checked = id in completedChecklistIds
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .clickable { onToggleChecklistItem(id) }
                                    .padding(vertical = 4.dp)
                                    .testTag("play_checklist_$id"),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Checkbox(
                                    checked = checked,
                                    onCheckedChange = { onToggleChecklistItem(id) },
                                    colors = CheckboxDefaults.colors(
                                        checkedColor = arena.royalGreen,
                                        checkmarkColor = arena.voidBg
                                    )
                                )
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (checked) arena.winGreen else cs.onSurfaceVariant,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
                Spacer(Modifier.height(14.dp))
            }
        }
    }
}
