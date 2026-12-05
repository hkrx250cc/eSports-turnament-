package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Android
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.OndemandVideo
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.IconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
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
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.UidVerificationStatus
import com.example.data.UserProfile
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.GoldActionButton
import com.example.ui.components.LanguageTogglePill
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.UidStatusBadge
import com.example.ui.components.avatarEmblems
import com.example.ui.components.formatCoins
import com.example.ui.theme.LocalArenaColors

@Composable
fun ProfileScreen(
    profile: UserProfile?,
    isVerifiedAdmin: Boolean,
    language: AppLanguage,
    unreadCount: Int,
    busyAction: Boolean,
    onToggleLanguage: () -> Unit,
    onSaveProfile: (
        displayName: String,
        ign: String,
        ffUid: String,
        avatarIndex: Long,
        upiPreview: String?,
        onDone: () -> Unit
    ) -> Unit,
    onRequestUidVerify: (String) -> Unit = {},
    onCopyMessage: (String) -> Unit = {},
    onOpenReferrals: () -> Unit = {},
    onOpenSoundSettings: () -> Unit = {},
    onOpenAds: () -> Unit = {},
    onOpenHistory: () -> Unit,
    onOpenLeaderboard: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenFairPlay: () -> Unit,
    onOpenApkGuide: () -> Unit,
    onOpenAdmin: () -> Unit,
    onSignOut: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val clipboard = LocalClipboardManager.current
    var showEditDialog by remember { mutableStateOf(false) }
    val uidStatus = profile?.parsedUidStatus() ?: UidVerificationStatus.UNVERIFIED
    val myRefCode = profile?.effectiveReferralCode().orEmpty()

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().widthIn(max = 840.dp),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(s.profileTitle, style = MaterialTheme.typography.headlineLarge, color = cs.onBackground)
                    LanguageTogglePill(language = language, onToggle = onToggleLanguage)
                }
            }

            // Player Identity Card
            item {
                ArenaCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderBrush = Brush.linearGradient(
                        listOf(
                            if (isVerifiedAdmin) arena.gold else arena.neonPurple,
                            arena.cyan
                        )
                    )
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth().padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            PlayerAvatar(
                                avatarIndex = profile?.avatarIndex ?: 0L,
                                photoUrl = profile?.photoUrl,
                                size = 72.dp,
                                borderColor = if (isVerifiedAdmin) arena.gold else arena.cyan
                            )
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text(
                                    text = profile?.inGameName?.ifBlank { profile.displayName } ?: "Player",
                                    style = MaterialTheme.typography.headlineSmall,
                                    color = cs.onBackground,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = profile?.email ?: "",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = arena.mutedText,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = if (!profile?.freeFireUid.isNullOrBlank()) "FF MAX UID: ${profile?.freeFireUid}"
                                    else "FF MAX UID: Not set",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = arena.brightJade
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    ArenaBadge(
                                        text = if (isVerifiedAdmin) s.roleAdminBadge else s.rolePlayerBadge,
                                        containerColor = if (isVerifiedAdmin) arena.goldSurface else cs.primaryContainer,
                                        contentColor = if (isVerifiedAdmin) arena.gold else cs.primary,
                                        icon = Icons.Filled.VerifiedUser
                                    )
                                    UidStatusBadge(uidStatus)
                                }
                                if (!profile?.uidVerificationNote.isNullOrBlank()) {
                                    Text(
                                        text = "Note: ${profile?.uidVerificationNote}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = if (uidStatus == UidVerificationStatus.REJECTED) cs.error else arena.mutedText
                                    )
                                }
                            }
                        }

                        // Compact Unique Referral Code Strip
                        if (myRefCode.isNotBlank()) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = arena.goldSurface.copy(alpha = 0.5f),
                                border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.45f)),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column {
                                        Text(s.yourReferralCode, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                                        Text(myRefCode, style = MaterialTheme.typography.titleSmall, color = arena.gold, fontWeight = FontWeight.Bold)
                                    }
                                    IconButton(
                                        onClick = {
                                            clipboard.setText(AnnotatedString(myRefCode))
                                            onCopyMessage("$myRefCode: ${s.copiedMsg}")
                                        },
                                        modifier = Modifier.size(40.dp).testTag("profile_copy_ref_code")
                                    ) {
                                        Icon(Icons.Filled.ContentCopy, contentDescription = s.copyBtn, tint = arena.gold, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                        }

                        // Compact stats strip
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = cs.surfaceVariant
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
                                horizontalArrangement = Arrangement.SpaceEvenly
                            ) {
                                MiniStat(s.matches, "${profile?.matchesPlayed ?: 0}", cs.onBackground)
                                MiniStat(s.wins, "${profile?.matchesWon ?: 0}", arena.gold)
                                MiniStat(s.kills, "${profile?.totalKills ?: 0}", arena.brightJade)
                                MiniStat(s.totalEarned, formatCoins(profile?.totalEarnedCoins ?: 0L), arena.winGreen)
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedButton(
                                onClick = { showEditDialog = true },
                                modifier = Modifier.weight(1f).defaultMinSize(minHeight = 46.dp).testTag("edit_profile_button"),
                                border = BorderStroke(1.dp, arena.royalGreen)
                            ) {
                                Icon(Icons.Filled.Edit, contentDescription = null, tint = arena.brightJade, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(s.editProfile, style = MaterialTheme.typography.labelLarge, color = arena.brightJade, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            if (uidStatus == UidVerificationStatus.UNVERIFIED || uidStatus == UidVerificationStatus.REJECTED) {
                                OutlinedButton(
                                    onClick = {
                                        val ff = profile?.freeFireUid?.trim().orEmpty()
                                        if (ff.length >= 5) onRequestUidVerify(ff) else showEditDialog = true
                                    },
                                    enabled = !busyAction,
                                    modifier = Modifier.weight(1f).defaultMinSize(minHeight = 46.dp).testTag("request_uid_verify_button"),
                                    border = BorderStroke(1.dp, arena.gold)
                                ) {
                                    Icon(Icons.Filled.Verified, contentDescription = null, tint = arena.gold, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text(s.requestUidVerify, style = MaterialTheme.typography.labelMedium, color = arena.gold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                            }
                        }
                    }
                }
            }

            // Admin Panel Shortcut (Strictly shown ONLY to verified admin)
            if (isVerifiedAdmin) {
                item {
                    ProfileMenuCard(
                        icon = Icons.Filled.AdminPanelSettings,
                        title = s.adminDashboard,
                        subtitle = s.adminVerifiedTag,
                        accent = arena.gold,
                        highlighted = true,
                        onClick = onOpenAdmin,
                        tag = "profile_admin_button"
                    )
                }
            }

            // Navigation Menu
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    ProfileMenuCard(
                        icon = Icons.Filled.CardGiftcard,
                        title = s.referralsTitle,
                        subtitle = "${profile?.referralCount ?: 0} verified • +${formatCoins(profile?.referralRewardCoins ?: 0L)} ${s.demoTag}",
                        accent = arena.gold,
                        onClick = onOpenReferrals,
                        tag = "profile_referrals_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.MusicNote,
                        title = s.soundSettingsTitle,
                        subtitle = "Gaming Synth Music & Notification Vibration",
                        accent = arena.brightJade,
                        onClick = onOpenSoundSettings,
                        tag = "profile_sound_settings_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.OndemandVideo,
                        title = s.adsSectionTitle,
                        subtitle = s.adsPendingBadge,
                        accent = arena.gold,
                        onClick = onOpenAds,
                        tag = "profile_ads_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.History,
                        title = s.matchHistory,
                        subtitle = "${profile?.matchesPlayed ?: 0} ${s.matches}",
                        accent = arena.cyan,
                        onClick = onOpenHistory,
                        tag = "profile_history_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.Leaderboard,
                        title = s.leaderboard,
                        subtitle = "Top 1v1 & 2v2 Rankings",
                        accent = arena.gold,
                        onClick = onOpenLeaderboard,
                        tag = "profile_leaderboard_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.Notifications,
                        title = s.notifications,
                        subtitle = if (unreadCount > 0) "$unreadCount unread" else s.globalNotices,
                        accent = cs.primary,
                        onClick = onOpenNotifications,
                        tag = "profile_notifications_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.GppGood,
                        title = s.fairPlay,
                        subtitle = "No Hack • No Cheats • Anti-Cheat Charter",
                        accent = arena.winGreen,
                        onClick = onOpenFairPlay,
                        tag = "profile_fair_play_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.Android,
                        title = s.apkGuideTitle,
                        subtitle = "Gradle APK / AAB Build & Export Steps",
                        accent = arena.winGreen,
                        onClick = onOpenApkGuide,
                        tag = "profile_apk_guide_button"
                    )
                    ProfileMenuCard(
                        icon = Icons.Filled.Language,
                        title = s.languageSetting,
                        subtitle = language.label,
                        accent = arena.neonPurple,
                        onClick = onToggleLanguage,
                        tag = "profile_language_button"
                    )
                }
            }

            // Sign Out
            item {
                OutlinedButton(
                    onClick = onSignOut,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                        .testTag("sign_out_button"),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, cs.error.copy(alpha = 0.7f))
                ) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = cs.error, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(s.signOut, style = MaterialTheme.typography.labelLarge, color = cs.error)
                }
            }

            item {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "${s.appBrand}  •  ${s.tagline}",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.mutedText
                    )
                }
            }
        }
    }

    if (showEditDialog && profile != null) {
        EditProfileDialog(
            profile = profile,
            busy = busyAction,
            onDismiss = { showEditDialog = false },
            onSave = { displayName, ign, ffUid, avatarIdx, upi ->
                onSaveProfile(displayName, ign, ffUid, avatarIdx, upi) {
                    showEditDialog = false
                }
            }
        )
    }
}

@Composable
private fun MiniStat(label: String, value: String, tint: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleMedium, color = tint, fontWeight = FontWeight.Bold)
        Text(label, style = MaterialTheme.typography.labelSmall, color = LocalArenaColors.current.mutedText)
    }
}

@Composable
private fun ProfileMenuCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    accent: Color,
    highlighted: Boolean = false,
    onClick: () -> Unit,
    tag: String
) {
    ArenaCard(
        modifier = Modifier.fillMaxWidth().testTag(tag),
        borderColor = if (highlighted) accent else LocalArenaColors.current.hairline,
        containerColor = if (highlighted) accent.copy(alpha = 0.12f) else MaterialTheme.colorScheme.surface,
        onClick = onClick
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .defaultMinSize(minHeight = 62.dp)
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(accent.copy(alpha = 0.18f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(20.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onBackground)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = LocalArenaColors.current.mutedText)
            }
            Icon(
                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                contentDescription = null,
                tint = if (highlighted) accent else LocalArenaColors.current.mutedText
            )
        }
    }
}

@Composable
private fun EditProfileDialog(
    profile: UserProfile,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (String, String, String, Long, String?) -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val emblems = avatarEmblems()

    var displayName by remember { mutableStateOf(profile.displayName) }
    var ign by remember { mutableStateOf(profile.inGameName) }
    var ffUid by remember { mutableStateOf(profile.freeFireUid) }
    var upiPreview by remember { mutableStateOf(profile.upiPreview ?: "") }
    var selectedAvatar by remember { mutableLongStateOf(profile.avatarIndex) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text(s.editProfile, style = MaterialTheme.typography.headlineSmall, color = cs.onBackground) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(s.chooseAvatar, style = MaterialTheme.typography.labelMedium, color = arena.gold)
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (row in 0..1) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            for (col in 0..3) {
                                val idx = (row * 4 + col).toLong()
                                val emblem = emblems[idx.toInt()]
                                val isSel = selectedAvatar == idx
                                Box(
                                    modifier = Modifier
                                        .size(48.dp)
                                        .clip(CircleShape)
                                        .background(Brush.linearGradient(listOf(emblem.startColor, emblem.endColor)))
                                        .border(
                                            width = if (isSel) 3.dp else 1.dp,
                                            color = if (isSel) arena.gold else arena.hairline,
                                            shape = CircleShape
                                        )
                                        .clickable { selectedAvatar = idx }
                                        .testTag("avatar_emblem_$idx"),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(emblem.icon, contentDescription = emblem.label, tint = cs.onBackground, modifier = Modifier.size(24.dp))
                                }
                            }
                        }
                    }
                }

                OutlinedTextField(
                    value = displayName,
                    onValueChange = { displayName = it.take(60); error = null },
                    label = { Text(s.displayNameLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("edit_display_name_input")
                )
                OutlinedTextField(
                    value = ign,
                    onValueChange = { ign = it.take(40); error = null },
                    label = { Text(s.ignLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("edit_ign_input")
                )
                OutlinedTextField(
                    value = ffUid,
                    onValueChange = { ffUid = it.take(20); error = null },
                    label = { Text(s.ffUidLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("edit_ff_uid_input")
                )
                OutlinedTextField(
                    value = upiPreview,
                    onValueChange = { upiPreview = it.take(80) },
                    label = { Text(s.upiPreviewLabel) },
                    placeholder = { Text(s.upiPreviewPlaceholder) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("edit_upi_preview_input")
                )
                if (error != null) {
                    Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
                }
            }
        },
        confirmButton = {
            GoldActionButton(
                text = s.save,
                loading = busy,
                onClick = {
                    if (displayName.trim().isEmpty()) {
                        error = "Display name cannot be empty."
                    } else if (ign.trim().isEmpty()) {
                        error = "In-Game Name cannot be empty."
                    } else {
                        onSave(
                            displayName.trim(),
                            ign.trim(),
                            ffUid.trim(),
                            selectedAvatar,
                            upiPreview.trim().takeIf { it.isNotEmpty() }
                        )
                    }
                },
                modifier = Modifier.testTag("save_profile_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) {
                Text(s.cancel, color = cs.onSurfaceVariant)
            }
        }
    )
}
