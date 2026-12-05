package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AdNetwork
import com.example.data.AdvertisementItem
import com.example.data.AppConfigSettings
import com.example.data.KillRewardRecord
import com.example.data.ReferralRecord
import com.example.data.ReferralStatus
import com.example.data.ScheduledNotification
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.media.MusicTrackMode
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.GoldActionButton
import com.example.ui.components.formatCoins
import com.example.ui.components.formatScheduledTime
import com.example.ui.components.formatShortDate
import com.example.ui.theme.LocalArenaColors

@Composable
internal fun AdminReferralRow(
    referral: ReferralRecord,
    onApprove: () -> Unit,
    onReject: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val pending = referral.parsedStatus() == ReferralStatus.PENDING
    val (bg, fg) = when (referral.parsedStatus()) {
        ReferralStatus.PENDING -> arena.pendingSurface to arena.pendingAmber
        ReferralStatus.APPROVED -> arena.winSurface to arena.winGreen
        ReferralStatus.REJECTED -> cs.errorContainer to cs.error
    }

    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = fg.copy(alpha = 0.5f)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "${referral.referralCode} • +${referral.rewardCoins} DEMO",
                    style = MaterialTheme.typography.titleSmall,
                    color = arena.gold,
                    fontWeight = FontWeight.Bold
                )
                ArenaBadge(
                    text = if (pending) referral.status else "${referral.status} • LOCKED",
                    containerColor = bg,
                    contentColor = fg,
                    icon = if (pending) null else Icons.Filled.Lock
                )
            }
            Text(
                "Referrer: ${referral.referrerIgn.ifBlank { referral.referrerUid.take(8) }}",
                style = MaterialTheme.typography.bodySmall,
                color = cs.onBackground
            )
            Text(
                "Invited: ${referral.referredIgn.ifBlank { "Player" }} (${referral.referredEmail})",
                style = MaterialTheme.typography.bodySmall,
                color = arena.mutedText,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                formatShortDate(referral.createdAt?.toDate()?.time),
                style = MaterialTheme.typography.labelSmall,
                color = arena.mutedText
            )
            if (pending) {
                Spacer(Modifier.height(2.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = onApprove,
                        modifier = Modifier
                            .weight(1f)
                            .defaultMinSize(minHeight = 44.dp)
                            .testTag("admin_ref_approve_${referral.id}"),
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = arena.winGreen, contentColor = arena.onCyan)
                    ) {
                        Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("${s.approve} (+${referral.rewardCoins})", style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(
                        onClick = onReject,
                        modifier = Modifier
                            .weight(1f)
                            .defaultMinSize(minHeight = 44.dp)
                            .testTag("admin_ref_reject_${referral.id}"),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, cs.error)
                    ) {
                        Icon(Icons.Filled.Close, contentDescription = null, tint = cs.error, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(s.reject, color = cs.error, style = MaterialTheme.typography.labelMedium)
                    }
                }
            } else if (!referral.adminNote.isNullOrBlank()) {
                Surface(shape = RoundedCornerShape(8.dp), color = cs.surfaceVariant) {
                    Text(
                        "Decision note: ${referral.adminNote}",
                        style = MaterialTheme.typography.bodySmall,
                        color = fg,
                        modifier = Modifier.fillMaxWidth().padding(8.dp)
                    )
                }
            }
        }
    }
}

@Composable
internal fun AdminKillRewardLogRow(record: KillRewardRecord) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.winGreen.copy(alpha = 0.4f)) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    "${record.inGameName} • ${record.tournamentTitle}",
                    style = MaterialTheme.typography.titleSmall,
                    color = cs.onBackground,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    "UID: ${record.freeFireUid} • ${record.verifiedKills} kills × ${record.coinsPerKill} DEMO",
                    style = MaterialTheme.typography.bodySmall,
                    color = arena.mutedText
                )
                Text(
                    formatShortDate(record.createdAt?.toDate()?.time),
                    style = MaterialTheme.typography.labelSmall,
                    color = arena.mutedText
                )
            }
            ArenaBadge(
                "+${formatCoins(record.totalCoinsAwarded)} C",
                arena.winSurface,
                arena.winGreen,
                icon = Icons.Filled.Lock
            )
        }
    }
}

@Composable
internal fun AdminAdvertisementRow(
    ad: AdvertisementItem,
    language: AppLanguage,
    onToggle: (Boolean) -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val isPendingAdmob = ad.parsedNetwork() == AdNetwork.ADMOB_PENDING

    ArenaCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = if (ad.activeFlag) arena.gold.copy(alpha = 0.45f) else arena.hairline
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.weight(1f).horizontalScroll(rememberScrollState())
                ) {
                    ArenaBadge(
                        ad.placement.replace("_", " "),
                        arena.cyanSurface,
                        arena.cyan
                    )
                    ArenaBadge(
                        if (isPendingAdmob) "ADMOB PENDING" else "HOUSE",
                        if (isPendingAdmob) arena.pendingSurface else arena.goldSurface,
                        if (isPendingAdmob) arena.pendingAmber else arena.gold
                    )
                    if (ad.rewardCoins > 0L) {
                        ArenaBadge("+${ad.rewardCoins} DEMO", arena.winSurface, arena.winGreen)
                    }
                }
                Switch(
                    checked = ad.activeFlag,
                    onCheckedChange = onToggle,
                    modifier = Modifier.testTag("admin_ad_toggle_${ad.id}")
                )
            }
            Text(
                ad.localizedTitle(language.code),
                style = MaterialTheme.typography.titleSmall,
                color = cs.onBackground
            )
            Text(
                ad.localizedDescription(language.code),
                style = MaterialTheme.typography.bodySmall,
                color = cs.onSurfaceVariant
            )
            if (ad.rewardCondition.isNotBlank()) {
                Surface(shape = RoundedCornerShape(8.dp), color = cs.surfaceVariant) {
                    Text(
                        "Condition: ${ad.rewardCondition}",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.mutedText,
                        modifier = Modifier.fillMaxWidth().padding(8.dp)
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(
                    onClick = onEdit,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                    modifier = Modifier.defaultMinSize(minHeight = 40.dp)
                ) {
                    Icon(Icons.Filled.Edit, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(s.edit, style = MaterialTheme.typography.labelSmall)
                }
                Spacer(Modifier.weight(1f))
                IconButton(onClick = onDelete, modifier = Modifier.size(40.dp)) {
                    Icon(Icons.Filled.Delete, contentDescription = s.delete, tint = cs.error, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@Composable
internal fun AdminGlobalConfigCard(
    config: AppConfigSettings,
    busy: Boolean,
    onSave: (AppConfigSettings) -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    var adsEnabled by remember(config) { mutableStateOf(config.adsEnabled) }
    var admobConfigured by remember(config) { mutableStateOf(config.admobConfigured) }
    var defaultMusicEnabled by remember(config) { mutableStateOf(config.defaultMusicEnabled) }
    var defaultVibrationEnabled by remember(config) { mutableStateOf(config.defaultVibrationEnabled) }
    var defaultTrack by remember(config) { mutableStateOf(MusicTrackMode.fromWire(config.defaultMusicTrack)) }
    var leadMins by remember(config) { mutableStateOf(config.reminderLeadMinutes.toString()) }
    var refCoins by remember(config) { mutableStateOf(config.referralRewardCoins.toString()) }
    var killCoins by remember(config) { mutableStateOf(config.defaultPerKillCoins.toString()) }
    var error by remember { mutableStateOf<String?>(null) }

    ArenaCard(modifier = Modifier.fillMaxWidth(), borderColor = arena.royalGreen.copy(alpha = 0.55f)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Filled.MusicNote, contentDescription = null, tint = arena.royalGreen)
                Column {
                    Text("Global Ads, Audio & Reward Defaults", style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                    Text("Saved to /appConfig/settings (Admin-only write)", style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                }
            }

            ConfigToggleRow("Enable Ads Preview Section", adsEnabled) { adsEnabled = it }
            ConfigToggleRow("Google AdMob Approved & Configured", admobConfigured) { admobConfigured = it }
            ConfigToggleRow("Default Background Music ON", defaultMusicEnabled) { defaultMusicEnabled = it }
            ConfigToggleRow("Default Notification Vibration ON", defaultVibrationEnabled) { defaultVibrationEnabled = it }

            Text("Default Synth Track", style = MaterialTheme.typography.labelMedium, color = arena.gold)
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                MusicTrackMode.entries.forEach { mode ->
                    FilterChip(
                        selected = defaultTrack == mode,
                        onClick = { defaultTrack = mode },
                        label = { Text(mode.labelEn) }
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = leadMins,
                    onValueChange = { leadMins = it.filter(Char::isDigit).take(3); error = null },
                    label = { Text("Lead min") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = refCoins,
                    onValueChange = { refCoins = it.filter(Char::isDigit).take(3); error = null },
                    label = { Text("Ref coins") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = killCoins,
                    onValueChange = { killCoins = it.filter(Char::isDigit).take(3); error = null },
                    label = { Text("Kill coins") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
            }
            Text(
                "Allowed ranges: Lead 5–180 min • Referral 1–100 demo coins • Per-Kill 1–500 demo coins.",
                style = MaterialTheme.typography.labelSmall,
                color = arena.mutedText
            )
            if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)

            GoldActionButton(
                text = "${s.save} Global Settings",
                loading = busy,
                onClick = {
                    val mins = leadMins.toLongOrNull() ?: -1L
                    val rC = refCoins.toLongOrNull() ?: -1L
                    val kC = killCoins.toLongOrNull() ?: -1L
                    when {
                        mins !in 5L..180L -> error = "Reminder lead time must be 5–180 minutes."
                        rC !in 1L..100L -> error = "Referral reward must be 1–100 demo coins."
                        kC !in 1L..500L -> error = "Per-kill reward must be 1–500 demo coins."
                        else -> onSave(
                            config.copy(
                                adsEnabled = adsEnabled,
                                admobConfigured = admobConfigured,
                                defaultMusicEnabled = defaultMusicEnabled,
                                defaultVibrationEnabled = defaultVibrationEnabled,
                                defaultMusicTrack = defaultTrack.wire,
                                reminderLeadMinutes = mins,
                                referralRewardCoins = rC,
                                defaultPerKillCoins = kC
                            )
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth().testTag("admin_save_config_button")
            )
        }
    }
}

@Composable
private fun ConfigToggleRow(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onBackground, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@Composable
internal fun AdminScheduledNotifRow(
    item: ScheduledNotification,
    participantCount: Int,
    busy: Boolean,
    onDispatchNow: () -> Unit
) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val isDispatched = item.status == "DISPATCHED"

    ArenaCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = if (isDispatched) arena.winGreen.copy(alpha = 0.45f) else arena.pendingAmber.copy(alpha = 0.55f)
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                    Icon(
                        if (isDispatched) Icons.Filled.NotificationsActive else Icons.Filled.Campaign,
                        contentDescription = null,
                        tint = if (isDispatched) arena.winGreen else arena.pendingAmber,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        item.title,
                        style = MaterialTheme.typography.titleSmall,
                        color = cs.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                ArenaBadge(
                    item.status,
                    if (isDispatched) arena.winSurface else arena.pendingSurface,
                    if (isDispatched) arena.winGreen else arena.pendingAmber
                )
            }
            Text(item.message, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
            Text(
                "${item.tournamentTitle} • ${formatScheduledTime(item.scheduledForMillis)} • Recipients: ${if (isDispatched) item.recipientCount else participantCount}",
                style = MaterialTheme.typography.labelSmall,
                color = arena.mutedText
            )
            if (!isDispatched) {
                Spacer(Modifier.height(2.dp))
                GoldActionButton(
                    text = "Dispatch Now ($participantCount players)",
                    icon = Icons.Filled.Send,
                    loading = busy,
                    onClick = onDispatchNow,
                    modifier = Modifier.fillMaxWidth().testTag("admin_dispatch_sched_${item.id}")
                )
            }
        }
    }
}

@Composable
internal fun FcmSetupHonestCard() {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = arena.cyanSurface.copy(alpha = 0.65f),
        border = BorderStroke(1.dp, arena.cyan.copy(alpha = 0.4f))
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.Top
        ) {
            Icon(Icons.Filled.Info, contentDescription = null, tint = arena.cyan, modifier = Modifier.size(20.dp))
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    "In-App Alerts Active • Background FCM Note",
                    style = MaterialTheme.typography.labelLarge,
                    color = arena.cyan
                )
                Text(
                    "Dispatching alerts writes directly to each registered player's /notifications inbox, firing local Android notifications + vibration while active. Unattended background push when the app is killed requires configuring a Firebase Cloud Messaging (FCM) service account / Cloud Function in your Firebase Console.",
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.onSurfaceVariant
                )
            }
        }
    }
}
