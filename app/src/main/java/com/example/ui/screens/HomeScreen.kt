package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Android
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.OndemandVideo
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.AdPlacement
import com.example.data.AdvertisementItem
import com.example.data.Announcement
import com.example.data.AnnouncementCategory
import com.example.data.AppConfigSettings
import com.example.data.Tournament
import com.example.data.TournamentMode
import com.example.data.UiState
import com.example.data.UidVerificationStatus
import com.example.data.UserProfile
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.DemoCoinPill
import com.example.ui.components.EmptyArenaState
import com.example.ui.components.FairPlayMiniStrip
import com.example.ui.components.GoldActionButton
import com.example.ui.components.LanguageTogglePill
import com.example.ui.components.MusicQuickToggleButton
import com.example.ui.components.NeonSectionHeader
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.UidStatusBadge
import com.example.ui.theme.LocalArenaColors

@Composable
fun HomeScreen(
    profile: UserProfile?,
    currentUserId: String,
    isVerifiedAdmin: Boolean,
    language: AppLanguage,
    unreadCount: Int,
    musicEnabled: Boolean,
    appConfig: AppConfigSettings,
    advertisementsState: UiState<List<AdvertisementItem>>,
    tournamentsState: UiState<List<Tournament>>,
    announcementsState: UiState<List<Announcement>>,
    onToggleMusic: () -> Unit,
    onToggleLanguage: () -> Unit,
    onOpenWallet: () -> Unit,
    onOpenNotifications: () -> Unit,
    onBrowseTournaments: (TournamentMode?) -> Unit,
    onOpenTournamentDetail: (Tournament) -> Unit,
    onOpenReferrals: () -> Unit,
    onOpenAds: () -> Unit,
    onOpenLeaderboard: () -> Unit,
    onOpenFairPlay: () -> Unit,
    onOpenApkGuide: () -> Unit,
    onOpenAdmin: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 840.dp),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            // 1. Pro Gaming Header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        PlayerAvatar(
                            avatarIndex = profile?.avatarIndex ?: 0L,
                            photoUrl = profile?.photoUrl,
                            size = 44.dp,
                            borderColor = if (isVerifiedAdmin) arena.gold else arena.neonPurple
                        )
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(
                                text = profile?.inGameName?.ifBlank { profile.displayName } ?: s.appBrand,
                                style = MaterialTheme.typography.titleMedium,
                                color = cs.onBackground,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            UidStatusBadge(profile?.parsedUidStatus() ?: UidVerificationStatus.UNVERIFIED)
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        MusicQuickToggleButton(
                            musicEnabled = musicEnabled,
                            onToggle = onToggleMusic
                        )
                        DemoCoinPill(
                            coins = profile?.coinBalance ?: 0L,
                            onClick = onOpenWallet,
                            modifier = Modifier.testTag("home_coin_pill")
                        )
                        LanguageTogglePill(language = language, onToggle = onToggleLanguage)
                        IconButton(
                            onClick = onOpenNotifications,
                            modifier = Modifier.size(44.dp).testTag("home_notifications_button")
                        ) {
                            BadgedBox(
                                badge = {
                                    if (unreadCount > 0) {
                                        Badge(containerColor = cs.error) {
                                            Text(if (unreadCount > 9) "9+" else unreadCount.toString())
                                        }
                                    }
                                }
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Notifications,
                                    contentDescription = stringResource(R.string.cd_notifications),
                                    tint = cs.onBackground
                                )
                            }
                        }
                    }
                }
            }

            // 2. Hero Arena Banner Card
            item {
                ArenaCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(216.dp)
                        .testTag("home_hero_card"),
                    borderBrush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen, arena.brightJade)),
                    onClick = { onBrowseTournaments(null) }
                ) {
                    Box(modifier = Modifier.fillMaxSize()) {
                        Image(
                            painter = painterResource(R.drawable.img_royal_hero_1796469863701),
                            contentDescription = stringResource(R.string.cd_hero_banner),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(
                                    Brush.horizontalGradient(
                                        listOf(
                                            arena.voidBg.copy(alpha = 0.94f),
                                            arena.voidBg.copy(alpha = 0.72f),
                                            arena.voidBg.copy(alpha = 0.22f)
                                        )
                                    )
                                )
                        )
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(18.dp),
                            verticalArrangement = Arrangement.SpaceBetween
                        ) {
                            ArenaBadge(
                                text = s.heroBadge,
                                containerColor = arena.goldSurface.copy(alpha = 0.9f),
                                contentColor = arena.gold,
                                icon = Icons.Filled.Bolt
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(
                                    text = s.heroTitle,
                                    style = MaterialTheme.typography.headlineLarge,
                                    color = cs.onBackground,
                                    maxLines = 2
                                )
                                Text(
                                    text = s.heroSubtitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant,
                                    maxLines = 2,
                                    modifier = Modifier.fillMaxWidth(0.84f)
                                )
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                GoldActionButton(
                                    text = s.exploreArena,
                                    onClick = { onBrowseTournaments(null) },
                                    icon = Icons.Filled.SportsEsports,
                                    modifier = Modifier.testTag("home_explore_button")
                                )
                                if (isVerifiedAdmin) {
                                    Surface(
                                        onClick = onOpenAdmin,
                                        shape = RoundedCornerShape(12.dp),
                                        color = cs.primaryContainer.copy(alpha = 0.92f),
                                        border = BorderStroke(1.dp, arena.cyan.copy(alpha = 0.7f)),
                                        modifier = Modifier.height(48.dp).testTag("home_admin_shortcut")
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 12.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Icon(
                                                Icons.Filled.AdminPanelSettings,
                                                contentDescription = null,
                                                tint = arena.cyan,
                                                modifier = Modifier.size(18.dp)
                                            )
                                            Text(
                                                s.navAdmin,
                                                style = MaterialTheme.typography.labelLarge,
                                                color = arena.cyan
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 3. Fair Play Strip
            item {
                FairPlayMiniStrip(
                    text = s.authFairPlayNote,
                    onClick = onOpenFairPlay,
                    modifier = Modifier.testTag("home_fair_play_strip")
                )
            }

            // 4. Quick Launch Grid
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    NeonSectionHeader(title = s.quickActions)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        QuickActionTile(
                            icon = Icons.Filled.Person,
                            title = s.solo1v1Short,
                            subtitle = "Full Map",
                            accent = arena.cyan,
                            onClick = { onBrowseTournaments(TournamentMode.SOLO_1V1_CS) },
                            modifier = Modifier.weight(1f).testTag("quick_1v1_tile")
                        )
                        QuickActionTile(
                            icon = Icons.Filled.Groups,
                            title = s.duo2v2Short,
                            subtitle = "Squad Duo",
                            accent = arena.gold,
                            onClick = { onBrowseTournaments(TournamentMode.DUO_2V2_CS) },
                            modifier = Modifier.weight(1f).testTag("quick_2v2_tile")
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        QuickActionTile(
                            icon = Icons.Filled.CardGiftcard,
                            title = s.referralsShort,
                            subtitle = "+${appConfig.referralRewardCoins} ${s.demoTag}",
                            accent = arena.gold,
                            onClick = onOpenReferrals,
                            modifier = Modifier.weight(1f).testTag("quick_referrals_tile")
                        )
                        QuickActionTile(
                            icon = Icons.Filled.OndemandVideo,
                            title = s.adsShort,
                            subtitle = "AdMob Preview",
                            accent = arena.brightJade,
                            onClick = onOpenAds,
                            modifier = Modifier.weight(1f).testTag("quick_ads_tile")
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        QuickActionTile(
                            icon = Icons.Filled.Leaderboard,
                            title = s.leaderboard,
                            subtitle = "Top Ranks",
                            accent = arena.royalGreen,
                            onClick = onOpenLeaderboard,
                            modifier = Modifier.weight(1f).testTag("quick_leaderboard_tile")
                        )
                        QuickActionTile(
                            icon = Icons.Filled.Android,
                            title = s.publishGuideShort,
                            subtitle = "APK / AAB",
                            accent = arena.winGreen,
                            onClick = onOpenApkGuide,
                            modifier = Modifier.weight(1f).testTag("quick_apk_tile")
                        )
                    }
                }
            }

            // 4b. Transparent Sponsor / Rewarded Ad Preview Strip (when enabled)
            if (appConfig.adsEnabled && advertisementsState is UiState.Success) {
                val activeBanner = advertisementsState.data
                    .filter { it.activeFlag }
                    .firstOrNull { it.parsedPlacement() == AdPlacement.HOME_BANNER }
                    ?: advertisementsState.data.firstOrNull { it.activeFlag }
                if (activeBanner != null) {
                    item {
                        ArenaCard(
                            modifier = Modifier.fillMaxWidth().testTag("home_ad_preview_card"),
                            borderBrush = Brush.horizontalGradient(
                                listOf(arena.gold.copy(alpha = 0.65f), arena.royalGreen.copy(alpha = 0.65f))
                            ),
                            containerColor = arena.goldSurface.copy(alpha = 0.35f),
                            onClick = onOpenAds
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(42.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(arena.gold.copy(alpha = 0.2f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        Icons.Filled.OndemandVideo,
                                        contentDescription = null,
                                        tint = arena.gold,
                                        modifier = Modifier.size(22.dp)
                                    )
                                }
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    ArenaBadge(
                                        text = if (activeBanner.adNetwork == "ADMOB_PENDING") "ADMOB PENDING • DEMO" else "COMMUNITY SPONSOR",
                                        containerColor = arena.goldSurface,
                                        contentColor = arena.gold
                                    )
                                    Text(
                                        text = activeBanner.localizedTitle(language.code),
                                        style = MaterialTheme.typography.titleSmall,
                                        color = cs.onBackground,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = activeBanner.localizedDescription(language.code),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = cs.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // 5. Combat Telemetry Stats Strip
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    NeonSectionHeader(title = s.yourStats)
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderColor = arena.hairline
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    Brush.horizontalGradient(
                                        listOf(cs.surface, cs.surfaceVariant.copy(alpha = 0.7f), cs.surface)
                                    )
                                )
                                .padding(vertical = 16.dp, horizontal = 8.dp),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            StatPillItem(
                                value = (profile?.matchesPlayed ?: 0L).toString(),
                                label = s.matches,
                                color = cs.onBackground
                            )
                            StatDivider()
                            StatPillItem(
                                value = (profile?.matchesWon ?: 0L).toString(),
                                label = s.wins,
                                color = arena.gold
                            )
                            StatDivider()
                            StatPillItem(
                                value = (profile?.totalKills ?: 0L).toString(),
                                label = s.kills,
                                color = arena.cyan
                            )
                            StatDivider()
                            StatPillItem(
                                value = "${profile?.winRatePercent() ?: 0}%",
                                label = s.winRate,
                                color = arena.winGreen
                            )
                        }
                    }
                }
            }

            // 6. Live Announcements Preview (if any exist)
            if (announcementsState is UiState.Success && announcementsState.data.isNotEmpty()) {
                item {
                    val latest = announcementsState.data.first()
                    val cat = AnnouncementCategory.fromWire(latest.category)
                    val accent = when (cat) {
                        AnnouncementCategory.FAIR_PLAY -> arena.winGreen
                        AnnouncementCategory.WINNER -> arena.gold
                        AnnouncementCategory.TOURNAMENT -> arena.cyan
                        AnnouncementCategory.UPDATE -> cs.primary
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        NeonSectionHeader(
                            title = s.announcements,
                            actionLabel = s.seeAll,
                            onAction = onOpenNotifications
                        )
                        ArenaCard(
                            modifier = Modifier.fillMaxWidth(),
                            borderColor = accent.copy(alpha = 0.55f),
                            onClick = onOpenNotifications
                        ) {
                            Row(
                                modifier = Modifier.padding(14.dp),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(38.dp)
                                        .clip(CircleShape)
                                        .background(accent.copy(alpha = 0.16f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = if (cat == AnnouncementCategory.FAIR_PLAY) Icons.Filled.GppGood else Icons.Filled.Campaign,
                                        contentDescription = null,
                                        tint = accent,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                                Column(
                                    modifier = Modifier.weight(1f),
                                    verticalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            text = latest.localizedTitle(language.code),
                                            style = MaterialTheme.typography.titleSmall,
                                            color = cs.onBackground,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f, fill = false)
                                        )
                                        ArenaBadge(
                                            text = cat.wire.replace("_", " "),
                                            containerColor = accent.copy(alpha = 0.15f),
                                            contentColor = accent
                                        )
                                    }
                                    Text(
                                        text = latest.localizedMessage(language.code),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = cs.onSurfaceVariant,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // 7. Featured Tournaments
            item {
                NeonSectionHeader(
                    title = s.featuredMatches,
                    actionLabel = s.seeAll,
                    onAction = { onBrowseTournaments(null) }
                )
            }

            when (tournamentsState) {
                is UiState.Loading -> item { ArenaLoadingBox() }
                is UiState.Error -> item { ArenaErrorCard(message = tournamentsState.message) }
                is UiState.Success -> {
                    val featured = tournamentsState.data.take(4)
                    if (featured.isEmpty()) {
                        item {
                            EmptyArenaState(
                                icon = Icons.Filled.EmojiEvents,
                                title = s.noTournamentsYet,
                                subtitle = if (isVerifiedAdmin) s.seedStarterHint else s.noTournamentsHint,
                                actionLabel = if (isVerifiedAdmin) s.adminDashboard else null,
                                onAction = if (isVerifiedAdmin) onOpenAdmin else null
                            )
                        }
                    } else {
                        items(featured, key = { it.id }) { tournament ->
                            TournamentArenaCard(
                                tournament = tournament,
                                currentUserId = currentUserId,
                                langCode = language.code,
                                onClick = { onOpenTournamentDetail(tournament) }
                            )
                        }
                    }
                }
            }

            item { Spacer(Modifier.height(12.dp)) }
        }
    }
}

@Composable
private fun QuickActionTile(
    icon: ImageVector,
    title: String,
    subtitle: String,
    accent: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    ArenaCard(
        modifier = modifier.height(82.dp),
        borderColor = accent.copy(alpha = 0.45f),
        onClick = onClick
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.linearGradient(
                        listOf(
                            accent.copy(alpha = 0.14f),
                            MaterialTheme.colorScheme.surface
                        )
                    )
                )
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(accent.copy(alpha = 0.18f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(22.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onBackground,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = accent,
                    maxLines = 1
                )
            }
        }
    }
}

@Composable
private fun StatPillItem(value: String, label: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = value,
            style = MaterialTheme.typography.headlineMedium,
            color = color,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = LocalArenaColors.current.mutedText
        )
    }
}

@Composable
private fun StatDivider() {
    Box(
        modifier = Modifier
            .width(1.dp)
            .height(34.dp)
            .background(LocalArenaColors.current.hairline.copy(alpha = 0.7f))
    )
}
