package com.example.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.AdNetwork
import com.example.data.AdPlacement
import com.example.data.AdvertisementDraft
import com.example.data.AdvertisementItem
import com.example.data.ReferralRecord
import com.example.data.Tournament
import com.example.data.UidVerificationStatus
import com.example.data.UserProfile
import com.example.i18n.LocalStrings
import com.example.ui.components.GoldActionButton
import com.example.ui.theme.LocalArenaColors

@Composable
fun VerifyUidIgnDialog(
    player: UserProfile,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (ign: String, freeFireUid: String, status: UidVerificationStatus, note: String) -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current

    var ign by remember(player.userId) { mutableStateOf(player.inGameName) }
    var ffUid by remember(player.userId) { mutableStateOf(player.freeFireUid) }
    var status by remember(player.userId) { mutableStateOf(player.parsedUidStatus()) }
    var note by remember(player.userId) { mutableStateOf(player.uidVerificationNote ?: "") }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = {
            Text(
                "${s.verifyUidIgn}: ${player.displayName.ifBlank { player.inGameName }}",
                style = MaterialTheme.typography.titleMedium
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(shape = RoundedCornerShape(8.dp), color = arena.goldSurface) {
                    Text(
                        "Only a verified Admin can mark a player's Free Fire MAX UID as VERIFIED.",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.gold,
                        modifier = Modifier.fillMaxWidth().padding(8.dp)
                    )
                }
                OutlinedTextField(
                    value = ign,
                    onValueChange = { ign = it.take(32); error = null },
                    label = { Text(s.ignLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_verify_ign_input")
                )
                OutlinedTextField(
                    value = ffUid,
                    onValueChange = { ffUid = it.filter(Char::isDigit).take(16); error = null },
                    label = { Text(s.ffUidLabel) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_verify_uid_input")
                )
                Text("UID Verification Status", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    UidVerificationStatus.entries.forEach { st ->
                        FilterChip(
                            selected = status == st,
                            onClick = { status = st; error = null },
                            label = { Text(st.wire) },
                            modifier = Modifier.testTag("admin_uid_status_${st.wire.lowercase()}")
                        )
                    }
                }
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it.take(200) },
                    label = { Text("Verification Note (optional)") },
                    minLines = 2,
                    maxLines = 3,
                    modifier = Modifier.fillMaxWidth()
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
                    val cleanIgn = ign.trim()
                    val cleanUid = ffUid.trim()
                    when {
                        cleanIgn.length < 2 -> error = "In-Game Name must be at least 2 characters."
                        status == UidVerificationStatus.VERIFIED && cleanUid.length !in 5..16 ->
                            error = "A valid 5–16 digit Free Fire MAX UID is required to approve VERIFIED status."
                        else -> onConfirm(cleanIgn, cleanUid, status, note.trim())
                    }
                },
                modifier = Modifier.testTag("admin_confirm_uid_verify_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(s.cancel) }
        }
    )
}

@Composable
fun ReviewReferralDialog(
    referral: ReferralRecord,
    approve: Boolean,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (adminNote: String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current
    var note by remember(referral.id, approve) {
        mutableStateOf(
            if (approve) "Verified registration. +${referral.rewardCoins} DEMO referral coins unlocked."
            else "Rejected: duplicate/unverified registration."
        )
    }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = {
            Text(
                if (approve) "Approve Referral (+${referral.rewardCoins} DEMO)" else "Reject Referral",
                style = MaterialTheme.typography.titleMedium
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Surface(shape = RoundedCornerShape(10.dp), color = cs.surfaceVariant) {
                    Column(Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Code: ${referral.referralCode}", style = MaterialTheme.typography.labelLarge, color = arena.gold)
                        Text("Referrer: ${referral.referrerIgn}", style = MaterialTheme.typography.bodySmall, color = cs.onBackground)
                        Text("New Player: ${referral.referredIgn} (${referral.referredEmail})", style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
                    }
                }
                Text(
                    if (approve) "Terminal action: credits +${referral.rewardCoins} non-redeemable demo coins to ${referral.referrerIgn} and permanently locks this referral record."
                    else "Terminal action: marks this referral REJECTED and permanently locks it against replay.",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (approve) arena.winGreen else cs.error
                )
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it.take(200) },
                    label = { Text("Admin Decision Note") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_referral_note_input")
                )
            }
        },
        confirmButton = {
            GoldActionButton(
                text = if (approve) "Confirm Approve" else "Confirm Reject",
                loading = busy,
                onClick = { onConfirm(note.trim()) },
                modifier = Modifier.testTag("admin_confirm_referral_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(LocalStrings.current.cancel) }
        }
    )
}

@Composable
fun ScheduleNotificationDialog(
    tournaments: List<Tournament>,
    preselected: Tournament?,
    defaultLeadMinutes: Long,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (
        tournament: Tournament,
        title: String,
        message: String,
        scheduledForMillis: Long,
        dispatchNow: Boolean
    ) -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current

    var selected by remember(preselected, tournaments) {
        mutableStateOf(preselected ?: tournaments.firstOrNull())
    }
    var title by remember(selected?.id) {
        mutableStateOf(
            selected?.let { "Match Alert: ${it.title}" } ?: "Match Starting Soon"
        )
    }
    var message by remember(selected?.id) {
        mutableStateOf(
            selected?.let {
                "Join the custom lobby soon! Check protected Room ID & Password inside ${it.title}. No Hack • No Cheats • No Horses."
            } ?: ""
        )
    }
    var offsetMinutes by remember { mutableStateOf(defaultLeadMinutes.coerceIn(5L, 180L).toString()) }
    var dispatchNow by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text(s.scheduleMatchPush, style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (tournaments.isEmpty()) {
                    Text(
                        "Create or seed at least one tournament before scheduling a match alert.",
                        style = MaterialTheme.typography.bodySmall,
                        color = cs.error
                    )
                } else {
                    Text("Target Tournament", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        tournaments.forEach { t ->
                            FilterChip(
                                selected = selected?.id == t.id,
                                onClick = { selected = t },
                                label = { Text("${t.title.take(18)} (${t.participantUids.size})") }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it.take(100); error = null },
                        label = { Text("Alert Title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth().testTag("admin_sched_title_input")
                    )
                    OutlinedTextField(
                        value = message,
                        onValueChange = { message = it.take(400); error = null },
                        label = { Text("Message to Registered Players") },
                        minLines = 2,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth().testTag("admin_sched_msg_input")
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(
                            checked = dispatchNow,
                            onCheckedChange = { dispatchNow = it },
                            modifier = Modifier.testTag("admin_sched_dispatch_now")
                        )
                        Text(
                            "Send immediately to ${selected?.participantUids?.size ?: 0} registered player(s)",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    if (!dispatchNow) {
                        OutlinedTextField(
                            value = offsetMinutes,
                            onValueChange = { offsetMinutes = it.filter(Char::isDigit).take(4) },
                            label = { Text("Schedule minutes from now (5–1440)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Text(
                            "Queued in Firestore (/scheduledNotifications). Tap 'Dispatch Now' at match time, or link a Cloud Function for unattended FCM push.",
                            style = MaterialTheme.typography.labelSmall,
                            color = arena.mutedText
                        )
                    }
                }
                if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
            }
        },
        confirmButton = {
            if (tournaments.isNotEmpty()) {
                GoldActionButton(
                    text = if (dispatchNow) "Send Now" else "Queue Alert",
                    loading = busy,
                    onClick = {
                        val target = selected
                        when {
                            target == null -> error = "Select a tournament."
                            title.trim().length < 2 -> error = "Title must be at least 2 characters."
                            message.trim().length < 2 -> error = "Message must be at least 2 characters."
                            else -> {
                                val mins = (offsetMinutes.toLongOrNull() ?: defaultLeadMinutes).coerceIn(1L, 1440L)
                                val schedAt = if (dispatchNow) System.currentTimeMillis() else System.currentTimeMillis() + mins * 60_000L
                                onSubmit(target, title.trim(), message.trim(), schedAt, dispatchNow)
                            }
                        }
                    },
                    modifier = Modifier.testTag("admin_sched_confirm_button")
                )
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(s.cancel) }
        }
    )
}

@Composable
fun AdEditorDialog(
    existing: AdvertisementItem?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (AdvertisementDraft) -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current

    var title by remember(existing?.id) { mutableStateOf(existing?.title ?: "") }
    var titleHi by remember(existing?.id) { mutableStateOf(existing?.titleHi ?: "") }
    var description by remember(existing?.id) { mutableStateOf(existing?.description ?: "") }
    var descriptionHi by remember(existing?.id) { mutableStateOf(existing?.descriptionHi ?: "") }
    var placement by remember(existing?.id) { mutableStateOf(existing?.parsedPlacement() ?: AdPlacement.REWARDED_DEMO) }
    var network by remember(existing?.id) { mutableStateOf(existing?.parsedNetwork() ?: AdNetwork.ADMOB_PENDING) }
    var rewardCoins by remember(existing?.id) { mutableStateOf((existing?.rewardCoins ?: 10L).toString()) }
    var rewardCondition by remember(existing?.id) {
        mutableStateOf(
            existing?.rewardCondition
                ?: "Optional rewarded ad slot. Live rewards activate only after Google AdMob account approval & server-side SSV verification."
        )
    }
    var ctaLabel by remember(existing?.id) { mutableStateOf(existing?.ctaLabel ?: "Request Demo Preview") }
    var activeFlag by remember(existing?.id) { mutableStateOf(existing?.activeFlag ?: true) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = {
            Text(
                if (existing == null) "Create Ad Preview" else "Edit Ad Preview",
                style = MaterialTheme.typography.titleMedium
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(100); error = null },
                    label = { Text("Title (English)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_ad_title_input")
                )
                OutlinedTextField(
                    value = titleHi,
                    onValueChange = { titleHi = it.take(120) },
                    label = { Text("Title (Hindi, optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it.take(400); error = null },
                    label = { Text("Description (English)") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth().testTag("admin_ad_desc_input")
                )
                OutlinedTextField(
                    value = descriptionHi,
                    onValueChange = { descriptionHi = it.take(400) },
                    label = { Text("Description (Hindi, optional)") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                Text("Placement", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    AdPlacement.entries.forEach { p ->
                        FilterChip(
                            selected = placement == p,
                            onClick = { placement = p },
                            label = { Text(p.wire.replace("_", " ")) }
                        )
                    }
                }
                Text("Ad Network", style = MaterialTheme.typography.labelMedium, color = arena.gold)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    AdNetwork.entries.forEach { n ->
                        FilterChip(
                            selected = network == n,
                            onClick = { network = n },
                            label = { Text(n.wire.replace("_", " ")) }
                        )
                    }
                }
                OutlinedTextField(
                    value = rewardCoins,
                    onValueChange = { rewardCoins = it.filter(Char::isDigit).take(2); error = null },
                    label = { Text("Reward Demo Coins (0–50)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = rewardCondition,
                    onValueChange = { rewardCondition = it.take(240) },
                    label = { Text("Transparent Reward Condition") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = ctaLabel,
                    onValueChange = { ctaLabel = it.take(40) },
                    label = { Text("Button Label (optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Visible to players", style = MaterialTheme.typography.bodyMedium)
                    Switch(checked = activeFlag, onCheckedChange = { activeFlag = it })
                }
                if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
            }
        },
        confirmButton = {
            GoldActionButton(
                text = s.save,
                loading = busy,
                onClick = {
                    val coins = rewardCoins.toLongOrNull() ?: -1L
                    when {
                        title.trim().length < 2 -> error = "Title must be at least 2 characters."
                        description.trim().length < 2 -> error = "Description must be at least 2 characters."
                        coins !in 0L..50L -> error = "Reward demo coins must be 0–50."
                        else -> onSave(
                            AdvertisementDraft(
                                id = existing?.id,
                                title = title.trim(),
                                titleHi = titleHi.trim(),
                                description = description.trim(),
                                descriptionHi = descriptionHi.trim(),
                                placement = placement,
                                adNetwork = network,
                                rewardCoins = coins,
                                rewardCondition = rewardCondition.trim().ifEmpty { "Optional demo preview; pending AdMob approval." },
                                ctaLabel = ctaLabel.trim(),
                                ctaUrl = "",
                                activeFlag = activeFlag
                            )
                        )
                    }
                },
                modifier = Modifier.testTag("admin_save_ad_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(s.cancel) }
        }
    )
}
