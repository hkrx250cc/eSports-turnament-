package com.example.ui.screens

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.OndemandVideo
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.Vibration
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.AdNetwork
import com.example.data.AdminConfig
import com.example.data.AdvertisementItem
import com.example.data.AppConfigSettings
import com.example.data.ReferralRecord
import com.example.data.ReferralStatus
import com.example.data.UiState
import com.example.data.UserProfile
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.media.ArenaAudioPrefs
import com.example.media.MusicTrackMode
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.DemoDisclaimerBanner
import com.example.ui.components.EmptyArenaState
import com.example.ui.components.GoldActionButton
import com.example.ui.components.NeonSectionHeader
import com.example.ui.components.SubScreenTopBar
import com.example.ui.components.formatCoins
import com.example.ui.components.formatShortDate
import com.example.ui.theme.LocalArenaColors

@Composable
fun ReferralsScreen(
    profile: UserProfile?,
    referralsOutState: UiState<List<ReferralRecord>>,
    myClaimState: UiState<ReferralRecord?>,
    busyAction: Boolean,
    onBack: () -> Unit,
    onCopyMessage: (String) -> Unit,
    onSubmitReferralCode: (code: String, onDone: () -> Unit) -> Unit
) {
    BackHandler(onBack = onBack)

    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val clipboard = LocalClipboardManager.current
    val context = LocalContext.current

    val myCode = profile?.effectiveReferralCode().orEmpty()
    var codeInput by remember { mutableStateOf("") }
    val myClaim = (myClaimState as? UiState.Success)?.data
    val alreadyLinkedCode = profile?.referredByCode?.takeIf { it.isNotBlank() } ?: myClaim?.referralCode

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(modifier = Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(
                title = s.referralsTitle,
                subtitle = "+${AdminConfig.REFERRAL_REWARD_COINS} ${s.virtualCoinsUnit}",
                onBack = onBack
            )

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Hero Unique Code Card
                item {
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderBrush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen, arena.brightJade))
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    Brush.linearGradient(listOf(arena.vaultStart, arena.vaultMid, arena.vaultEnd))
                                )
                                .padding(20.dp),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Filled.CardGiftcard, contentDescription = null, tint = arena.gold)
                                Text(
                                    text = s.yourReferralCode,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = arena.gold
                                )
                            }
                            Text(
                                text = s.referralsSubtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = arena.voidBg.copy(alpha = 0.72f),
                                border = BorderStroke(1.2.dp, arena.gold.copy(alpha = 0.7f)),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = myCode.ifBlank { "GENERATING..." },
                                        style = MaterialTheme.typography.headlineMedium.copy(letterSpacing = 2.sp),
                                        color = arena.gold,
                                        fontWeight = FontWeight.Bold
                                    )
                                    ArenaBadge(
                                        text = "+10 ${s.demoTag}",
                                        containerColor = arena.winSurface,
                                        contentColor = arena.winGreen
                                    )
                                }
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                OutlinedButton(
                                    onClick = {
                                        if (myCode.isNotBlank()) {
                                            clipboard.setText(AnnotatedString(myCode))
                                            onCopyMessage("$myCode: ${s.copiedMsg}")
                                        }
                                    },
                                    enabled = myCode.isNotBlank(),
                                    modifier = Modifier.weight(1f).defaultMinSize(minHeight = 48.dp).testTag("copy_referral_code_btn"),
                                    shape = RoundedCornerShape(12.dp),
                                    border = BorderStroke(1.dp, arena.royalGreen)
                                ) {
                                    Icon(Icons.Filled.ContentCopy, contentDescription = stringResource(R.string.cd_copy_clipboard), tint = arena.brightJade, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text(s.copyBtn, color = arena.brightJade, style = MaterialTheme.typography.labelLarge)
                                }
                                GoldActionButton(
                                    text = s.shareReferralBtn,
                                    icon = Icons.Filled.Share,
                                    enabled = myCode.isNotBlank(),
                                    onClick = {
                                        val shareText = "Join me on eSports Turnament (Free Fire MAX 1v1 & 2v2 CS Demo Arena)! Use my referral code $myCode to link your verified registration."
                                        val intent = Intent(Intent.ACTION_SEND).apply {
                                            type = "text/plain"
                                            putExtra(Intent.EXTRA_TEXT, shareText)
                                        }
                                        context.startActivity(Intent.createChooser(intent, s.shareReferralBtn))
                                    },
                                    modifier = Modifier.weight(1f).testTag("share_referral_code_btn")
                                )
                            }
                        }
                    }
                }

                // Summary Counters
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        ArenaCard(modifier = Modifier.weight(1f), borderColor = arena.royalGreen.copy(alpha = 0.5f)) {
                            Column(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text(
                                    text = (profile?.referralCount ?: 0L).toString(),
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = arena.brightJade,
                                    fontWeight = FontWeight.Bold
                                )
                                Text("Verified Friends", style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                            }
                        }
                        ArenaCard(modifier = Modifier.weight(1f), borderColor = arena.gold.copy(alpha = 0.5f)) {
                            Column(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text(
                                    text = "+${formatCoins(profile?.referralRewardCoins ?: 0L)}",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = arena.gold,
                                    fontWeight = FontWeight.Bold
                                )
                                Text("${s.referralRewardsLabel} (${s.demoTag})", style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                            }
                        }
                    }
                }

                // Claim a Friend's Code
                item {
                    ArenaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier.fillMaxWidth().padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(s.claimReferralTitle, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                            if (!alreadyLinkedCode.isNullOrBlank()) {
                                val st = myClaim?.parsedStatus() ?: ReferralStatus.PENDING
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (st == ReferralStatus.APPROVED) arena.winSurface else arena.goldSurface,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column {
                                            Text(
                                                text = "${s.referralClaimedBadge}: $alreadyLinkedCode",
                                                style = MaterialTheme.typography.labelLarge,
                                                color = if (st == ReferralStatus.APPROVED) arena.winGreen else arena.gold
                                            )
                                            if (myClaim?.referrerIgn?.isNotBlank() == true) {
                                                Text(
                                                    text = "Invited by ${myClaim.referrerIgn}",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = cs.onSurfaceVariant
                                                )
                                            }
                                        }
                                        ArenaBadge(
                                            text = st.wire,
                                            containerColor = arena.voidBg.copy(alpha = 0.6f),
                                            contentColor = when (st) {
                                                ReferralStatus.APPROVED -> arena.winGreen
                                                ReferralStatus.REJECTED -> cs.error
                                                ReferralStatus.PENDING -> arena.pendingAmber
                                            }
                                        )
                                    }
                                }
                            } else {
                                Text(
                                    text = "One-time anti-fraud claim. Self-referrals are blocked by server security rules. +10 demo coins are credited to your friend ONLY after verified admin approval.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = arena.mutedText
                                )
                                OutlinedTextField(
                                    value = codeInput,
                                    onValueChange = { codeInput = it.uppercase().take(16) },
                                    label = { Text(s.claimReferralHint) },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth().testTag("claim_referral_input")
                                )
                                GoldActionButton(
                                    text = s.claimReferralBtn,
                                    icon = Icons.Filled.CheckCircle,
                                    loading = busyAction,
                                    enabled = codeInput.trim().length >= 6,
                                    onClick = {
                                        onSubmitReferralCode(codeInput.trim()) { codeInput = "" }
                                    },
                                    modifier = Modifier.fillMaxWidth().testTag("submit_referral_code_btn")
                                )
                            }
                        }
                    }
                }

                // Referral & Reward History
                item { NeonSectionHeader(title = s.referralHistoryTitle) }

                when (referralsOutState) {
                    is UiState.Loading -> item { ArenaLoadingBox() }
                    is UiState.Error -> item { ArenaErrorCard(referralsOutState.message) }
                    is UiState.Success -> {
                        if (referralsOutState.data.isEmpty()) {
                            item {
                                EmptyArenaState(
                                    icon = Icons.Filled.CardGiftcard,
                                    title = s.noReferralsYet,
                                    subtitle = "Each friend who signs up with $myCode and passes admin verification earns you +10 non-redeemable demo coins."
                                )
                            }
                        } else {
                            items(referralsOutState.data, key = { it.id }) { rec ->
                                val st = rec.parsedStatus()
                                val stColor = when (st) {
                                    ReferralStatus.APPROVED -> arena.winGreen
                                    ReferralStatus.REJECTED -> cs.error
                                    ReferralStatus.PENDING -> arena.pendingAmber
                                }
                                ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = stColor.copy(alpha = 0.45f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Text(rec.referredIgn, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                            Text(
                                                text = "Code ${rec.referralCode} • ${formatShortDate(rec.createdAt?.toDate()?.time)}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = arena.mutedText
                                            )
                                            if (!rec.adminNote.isNullOrBlank()) {
                                                Text(rec.adminNote, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                            }
                                        }
                                        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Text(
                                                text = "+${rec.rewardCoins} ${s.demoTag}",
                                                style = MaterialTheme.typography.labelLarge,
                                                color = if (st == ReferralStatus.APPROVED) arena.gold else arena.mutedText
                                            )
                                            ArenaBadge(
                                                text = st.wire,
                                                containerColor = stColor.copy(alpha = 0.16f),
                                                contentColor = stColor
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    DemoDisclaimerBanner(
                        title = "ANTI-FRAUD DEMO REWARDS",
                        body = "Referral rewards are non-redeemable virtual demo coins with zero cash value. Duplicate accounts or fake sign-ups are rejected."
                    )
                }
                item { Spacer(Modifier.height(14.dp)) }
            }
        }
    }
}

@Composable
fun AdsAndRewardsScreen(
    language: AppLanguage,
    appConfig: AppConfigSettings,
    advertisementsState: UiState<List<AdvertisementItem>>,
    busyAction: Boolean,
    onBack: () -> Unit,
    onSubmitAdDemoRequest: (ad: AdvertisementItem) -> Unit
) {
    BackHandler(onBack = onBack)

    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(modifier = Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(
                title = s.adsSectionTitle,
                subtitle = s.adsPendingBadge,
                onBack = onBack
            )

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Honest AdMob status notice
                item {
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderBrush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen)),
                        containerColor = arena.goldSurface.copy(alpha = 0.45f)
                    ) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            ArenaBadge(
                                text = if (appConfig.admobConfigured) "ADMOB CONFIGURED" else "ADMOB ACCOUNT APPROVAL REQUIRED",
                                containerColor = arena.voidBg.copy(alpha = 0.65f),
                                contentColor = if (appConfig.admobConfigured) arena.winGreen else arena.gold,
                                icon = Icons.Filled.Info
                            )
                            Text(
                                text = "Transparent Optional Rewarded Ads",
                                style = MaterialTheme.typography.titleMedium,
                                color = cs.onBackground
                            )
                            Text(
                                text = "Google AdMob live ads are ONLY activated after publisher account approval, policy review, and real Ad Unit ID configuration. No fake ads, no misleading cash claims, and no auto-minted coins are triggered in preview mode.",
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                        }
                    }
                }

                if (!appConfig.adsEnabled) {
                    item {
                        EmptyArenaState(
                            icon = Icons.Filled.OndemandVideo,
                            title = "Ads section paused by Admin",
                            subtitle = "Global advertisements are currently disabled in Admin settings."
                        )
                    }
                } else {
                    item { NeonSectionHeader(title = "Optional Placements & Conditions") }
                    when (advertisementsState) {
                        is UiState.Loading -> item { ArenaLoadingBox() }
                        is UiState.Error -> item { ArenaErrorCard(advertisementsState.message) }
                        is UiState.Success -> {
                            val active = advertisementsState.data.filter { it.activeFlag }
                            if (active.isEmpty()) {
                                item {
                                    EmptyArenaState(
                                        icon = Icons.Filled.OndemandVideo,
                                        title = s.adsNoActiveYet,
                                        subtitle = "Admin can create transparent sponsor cards or optional rewarded previews in Admin -> Ads & Audio."
                                    )
                                }
                            } else {
                                items(active, key = { it.id }) { ad ->
                                    val isAdMob = ad.parsedNetwork() == AdNetwork.ADMOB_PENDING
                                    ArenaCard(
                                        modifier = Modifier.fillMaxWidth().testTag("ad_card_${ad.id}"),
                                        borderColor = if (isAdMob) arena.gold.copy(alpha = 0.6f) else arena.royalGreen.copy(alpha = 0.6f)
                                    ) {
                                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                ArenaBadge(
                                                    text = if (isAdMob) "ADMOB PENDING • DEMO" else "COMMUNITY SPONSOR",
                                                    containerColor = if (isAdMob) arena.goldSurface else arena.winSurface,
                                                    contentColor = if (isAdMob) arena.gold else arena.winGreen
                                                )
                                                if (ad.rewardCoins > 0L) {
                                                    ArenaBadge(
                                                        text = "+${ad.rewardCoins} ${s.demoTag}",
                                                        containerColor = arena.goldSurface,
                                                        contentColor = arena.gold,
                                                        icon = Icons.Filled.MonetizationOn
                                                    )
                                                }
                                            }
                                            Text(
                                                text = ad.localizedTitle(language.code),
                                                style = MaterialTheme.typography.titleMedium,
                                                color = cs.onBackground
                                            )
                                            Text(
                                                text = ad.localizedDescription(language.code),
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onSurfaceVariant
                                            )
                                            Surface(
                                                shape = RoundedCornerShape(10.dp),
                                                color = cs.surfaceVariant,
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                                    Text("Reward Conditions", style = MaterialTheme.typography.labelSmall, color = arena.gold)
                                                    Text(ad.rewardCondition, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                                }
                                            }
                                            if (ad.rewardCoins >= 5L) {
                                                OutlinedButton(
                                                    onClick = { onSubmitAdDemoRequest(ad) },
                                                    enabled = !busyAction,
                                                    modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("ad_request_btn_${ad.id}"),
                                                    shape = RoundedCornerShape(12.dp),
                                                    border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.7f))
                                                ) {
                                                    Text(
                                                        text = "${ad.ctaLabel?.ifBlank { "Log Optional Demo Request" } ?: "Log Optional Demo Request"} (+${ad.rewardCoins} ${s.demoTag} • Pending Admin)",
                                                        style = MaterialTheme.typography.labelMedium,
                                                        color = arena.gold,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis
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

                // AdMob Setup Checklist
                item {
                    ArenaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("Google AdMob Integration Guide (Post-Approval)", style = MaterialTheme.typography.titleSmall, color = arena.brightJade)
                            val steps = listOf(
                                "1. Create & verify a Google AdMob publisher account and register com.aistudio.esportsturnament.vqrzkm.",
                                "2. Add play-services-ads dependency after app policy approval and link your AdMob App ID in AndroidManifest.xml.",
                                "3. Configure Server-Side Verification (SSV) callback before crediting any live rewarded virtual demo coins.",
                                "4. Keep all rewarded placements strictly optional and clearly labeled non-redeemable."
                            )
                            steps.forEach { step ->
                                Text(step, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(14.dp)) }
            }
        }
    }
}

@Composable
fun AudioVibrationSettingsScreen(
    language: AppLanguage,
    audioPrefs: ArenaAudioPrefs,
    appConfig: AppConfigSettings,
    hasVibrator: Boolean,
    hasNotificationPermission: Boolean,
    onBack: () -> Unit,
    onToggleMusic: (Boolean) -> Unit,
    onSelectTrack: (MusicTrackMode) -> Unit,
    onVolumeChange: (Float) -> Unit,
    onToggleVibration: (Boolean) -> Unit,
    onTestVibration: () -> Unit,
    onRequestNotificationPermission: () -> Unit
) {
    BackHandler(onBack = onBack)

    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(modifier = Modifier.fillMaxSize().widthIn(max = 840.dp)) {
            SubScreenTopBar(
                title = s.soundSettingsTitle,
                subtitle = "Original AudioTrack Synth & Haptics",
                onBack = onBack
            )

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Background Gaming Music Card
                item {
                    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.royalGreen.copy(alpha = 0.55f)) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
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
                                    Box(
                                        modifier = Modifier
                                            .size(40.dp)
                                            .clip(CircleShape)
                                            .background(arena.winSurface),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(Icons.Filled.MusicNote, contentDescription = null, tint = arena.brightJade)
                                    }
                                    Column {
                                        Text(s.bgMusicLabel, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                        Text(
                                            text = "100% original procedural synth • Auto-pauses in background",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                    }
                                }
                                Switch(
                                    checked = audioPrefs.musicEnabled,
                                    onCheckedChange = onToggleMusic,
                                    modifier = Modifier.testTag("settings_music_switch"),
                                    colors = SwitchDefaults.colors(
                                        checkedThumbColor = arena.onGold,
                                        checkedTrackColor = arena.royalGreen
                                    )
                                )
                            }

                            Text(s.musicTrackLabel, style = MaterialTheme.typography.labelLarge, color = arena.gold)
                            MusicTrackMode.entries.forEach { mode ->
                                val selected = audioPrefs.musicTrack == mode
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) arena.winSurface.copy(alpha = 0.65f) else cs.surfaceVariant,
                                    border = BorderStroke(1.dp, if (selected) arena.royalGreen else arena.hairline),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable { onSelectTrack(mode) }
                                        .testTag("music_track_${mode.wire.lowercase()}")
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        RadioButton(
                                            selected = selected,
                                            onClick = { onSelectTrack(mode) },
                                            colors = RadioButtonDefaults.colors(selectedColor = arena.gold)
                                        )
                                        Icon(Icons.Filled.GraphicEq, contentDescription = null, tint = if (selected) arena.brightJade else arena.mutedText, modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(
                                            text = if (language == AppLanguage.HINDI) mode.labelHi else mode.labelEn,
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = cs.onBackground
                                        )
                                    }
                                }
                            }

                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(s.musicVolumeLabel, style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
                                    Text("${(audioPrefs.musicVolume * 100).toInt()}%", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                                }
                                Slider(
                                    value = audioPrefs.musicVolume,
                                    onValueChange = onVolumeChange,
                                    valueRange = 0.05f..1f,
                                    enabled = audioPrefs.musicEnabled,
                                    colors = SliderDefaults.colors(
                                        thumbColor = arena.gold,
                                        activeTrackColor = arena.royalGreen
                                    ),
                                    modifier = Modifier.testTag("settings_music_volume_slider")
                                )
                            }
                        }
                    }
                }

                // Vibration Feedback Card
                item {
                    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.gold.copy(alpha = 0.55f)) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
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
                                    Box(
                                        modifier = Modifier
                                            .size(40.dp)
                                            .clip(CircleShape)
                                            .background(arena.goldSurface),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(Icons.Filled.Vibration, contentDescription = stringResource(R.string.cd_vibration_toggle), tint = arena.gold)
                                    }
                                    Column {
                                        Text(s.vibrationLabel, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                        Text(
                                            text = if (hasVibrator) "Buzz on room alerts, match reminders & incoming notices"
                                            else "Hardware vibrator not detected on this device",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                    }
                                }
                                Switch(
                                    checked = audioPrefs.vibrationEnabled,
                                    onCheckedChange = onToggleVibration,
                                    modifier = Modifier.testTag("settings_vibration_switch"),
                                    colors = SwitchDefaults.colors(
                                        checkedThumbColor = arena.onGold,
                                        checkedTrackColor = arena.gold
                                    )
                                )
                            }
                            OutlinedButton(
                                onClick = onTestVibration,
                                enabled = audioPrefs.vibrationEnabled && hasVibrator,
                                modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 48.dp).testTag("test_vibration_button"),
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.7f))
                            ) {
                                Icon(Icons.Filled.Vibration, contentDescription = null, tint = arena.gold, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text(s.testVibrationBtn, color = arena.gold, style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }
                }

                // Android Notification Permission Status
                item {
                    ArenaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Icon(Icons.Filled.NotificationsActive, contentDescription = null, tint = arena.brightJade)
                                    Text("Match Reminder Alerts", style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                }
                                ArenaBadge(
                                    text = if (hasNotificationPermission) s.alertsEnabledBadge else "DISABLED",
                                    containerColor = if (hasNotificationPermission) arena.winSurface else arena.goldSurface,
                                    contentColor = if (hasNotificationPermission) arena.winGreen else arena.gold,
                                    icon = if (hasNotificationPermission) Icons.Filled.Verified else null
                                )
                            }
                            Text(
                                text = "Admin reminder lead time: ${appConfig.reminderLeadMinutes} min before match. Real-time Firestore alerts & local Android notifications are active. Background FCM server push requires connecting your Firebase Cloud Messaging key in Firebase Console.",
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                            if (!hasNotificationPermission) {
                                GoldActionButton(
                                    text = s.enableAlertsBtn,
                                    icon = Icons.Filled.NotificationsActive,
                                    onClick = onRequestNotificationPermission,
                                    modifier = Modifier.fillMaxWidth().testTag("enable_notif_perm_btn")
                                )
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(14.dp)) }
            }
        }
    }
}
