package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import com.example.data.AnnouncementCategory
import com.example.data.BannerType
import com.example.data.CoinRequest
import com.example.data.EntryType
import com.example.data.ResultStatus
import com.example.data.Tournament
import com.example.data.TournamentDraft
import com.example.data.TournamentMode
import com.example.data.TournamentParticipant
import com.example.data.TournamentStatus
import com.example.data.UiState
import com.example.data.UserProfile
import com.example.i18n.LocalStrings
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.GoldActionButton
import com.example.ui.components.formatCoins
import com.example.ui.theme.LocalArenaColors

@Composable
fun TournamentEditorDialog(
    existing: Tournament?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (TournamentDraft) -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme

    var title by remember { mutableStateOf(existing?.title ?: "") }
    var titleHi by remember { mutableStateOf(existing?.titleHi ?: "") }
    var mapName by remember { mutableStateOf(existing?.mapName ?: "Bermuda Full Map") }
    var mode by remember { mutableStateOf(existing?.parsedMode() ?: TournamentMode.SOLO_1V1_CS) }
    var entryType by remember { mutableStateOf(existing?.parsedEntryType() ?: EntryType.FREE) }
    var entryFee by remember { mutableStateOf((existing?.entryFeeCoins ?: 50L).toString()) }
    var prizePool by remember { mutableStateOf((existing?.prizePoolCoins ?: 500L).toString()) }
    var perKill by remember { mutableStateOf((existing?.perKillCoins ?: 10L).toString()) }
    var maxSlots by remember { mutableStateOf((existing?.maxSlots ?: 16L).toString()) }
    var hoursFromNow by remember { mutableStateOf("2") }
    var status by remember { mutableStateOf(existing?.parsedStatus() ?: TournamentStatus.UPCOMING) }
    var rules by remember {
        mutableStateOf(
            existing?.rulesSummary
                ?: "No Hack. No Cheats. Fair Play mandatory. Demo virtual coin prizes only."
        )
    }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = {
            Text(
                if (existing == null) s.createTournament else s.editTournament,
                style = MaterialTheme.typography.headlineSmall,
                color = cs.onBackground
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(80); error = null },
                    label = { Text("Title (English)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_tournament_title_input")
                )
                OutlinedTextField(
                    value = titleHi,
                    onValueChange = { titleHi = it.take(100) },
                    label = { Text("Title (Hindi, optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = mapName,
                    onValueChange = { mapName = it.take(40); error = null },
                    label = { Text("Map Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text("Mode", style = MaterialTheme.typography.labelMedium, color = LocalArenaColors.current.gold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = mode == TournamentMode.SOLO_1V1_CS,
                        onClick = { mode = TournamentMode.SOLO_1V1_CS },
                        label = { Text("1v1 CS") }
                    )
                    FilterChip(
                        selected = mode == TournamentMode.DUO_2V2_CS,
                        onClick = { mode = TournamentMode.DUO_2V2_CS },
                        label = { Text("2v2 CS") }
                    )
                }

                Text("Entry Type (Demo)", style = MaterialTheme.typography.labelMedium, color = LocalArenaColors.current.gold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = entryType == EntryType.FREE,
                        onClick = { entryType = EntryType.FREE },
                        label = { Text("Free") }
                    )
                    FilterChip(
                        selected = entryType == EntryType.DEMO_COIN,
                        onClick = { entryType = EntryType.DEMO_COIN },
                        label = { Text("Demo Coins") }
                    )
                }

                if (entryType == EntryType.DEMO_COIN) {
                    OutlinedTextField(
                        value = entryFee,
                        onValueChange = { entryFee = it.filter(Char::isDigit).take(5) },
                        label = { Text("Entry Fee (1–10,000 demo coins)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = prizePool,
                        onValueChange = { prizePool = it.filter(Char::isDigit).take(6) },
                        label = { Text("Prize Pool") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = perKill,
                        onValueChange = { perKill = it.filter(Char::isDigit).take(4) },
                        label = { Text("Per Kill") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = maxSlots,
                        onValueChange = { maxSlots = it.filter(Char::isDigit).take(3) },
                        label = { Text("Max Slots (2–100)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    if (existing == null) {
                        OutlinedTextField(
                            value = hoursFromNow,
                            onValueChange = { hoursFromNow = it.filter(Char::isDigit).take(3) },
                            label = { Text("Starts in (hrs)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                if (existing != null) {
                    Text("Status", style = MaterialTheme.typography.labelMedium, color = LocalArenaColors.current.gold)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(
                            TournamentStatus.UPCOMING,
                            TournamentStatus.LIVE,
                            TournamentStatus.COMPLETED
                        ).forEach { st ->
                            FilterChip(
                                selected = status == st,
                                onClick = { status = st },
                                label = { Text(st.wire.take(4)) }
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = rules,
                    onValueChange = { rules = it.take(600) },
                    label = { Text("Match & Fair Play Rules") },
                    minLines = 2,
                    maxLines = 4,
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
                    val slots = maxSlots.toLongOrNull() ?: 0L
                    val fee = if (entryType == EntryType.FREE) 0L else (entryFee.toLongOrNull() ?: 0L)
                    val prize = prizePool.toLongOrNull() ?: -1L
                    val kill = perKill.toLongOrNull() ?: -1L
                    val hrs = (hoursFromNow.toLongOrNull() ?: 2L).coerceIn(1L, 720L)

                    when {
                        title.trim().length < 3 -> error = "Title must be at least 3 characters."
                        mapName.trim().length < 2 -> error = "Map name must be at least 2 characters."
                        slots !in 2L..100L -> error = "Max slots must be 2–100."
                        existing != null && slots < existing.filledSlots -> error = "Slots cannot be less than filled slots (${existing.filledSlots})."
                        entryType == EntryType.DEMO_COIN && fee !in 1L..10000L -> error = "Demo entry fee must be 1–10,000."
                        prize !in 0L..100000L -> error = "Prize pool must be 0–100,000."
                        kill !in 0L..5000L -> error = "Per kill must be 0–5,000."
                        else -> onSave(
                            TournamentDraft(
                                id = existing?.id,
                                title = title.trim(),
                                titleHi = titleHi.trim(),
                                mode = mode,
                                mapName = mapName.trim(),
                                entryType = entryType,
                                entryFeeCoins = fee,
                                prizePoolCoins = prize,
                                perKillCoins = kill,
                                maxSlots = slots,
                                status = status,
                                scheduledAtMillis = existing?.scheduledAtMillis
                                    ?: (System.currentTimeMillis() + hrs * 3600_000L),
                                rulesSummary = rules.trim(),
                                bannerType = if (mode == TournamentMode.DUO_2V2_CS) BannerType.DUO_2V2 else BannerType.DUEL_1V1
                            )
                        )
                    }
                },
                modifier = Modifier.testTag("admin_save_tournament_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(s.cancel) }
        }
    )
}

@Composable
fun RoomVaultEditorDialog(
    tournament: Tournament,
    initialRoomId: String,
    initialPassword: String,
    initialServer: String,
    initialNotes: String,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (roomId: String, password: String, server: String, notes: String?, notifyParticipants: Boolean) -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current
    var roomId by remember(initialRoomId) { mutableStateOf(initialRoomId) }
    var password by remember(initialPassword) { mutableStateOf(initialPassword) }
    var server by remember(initialServer) { mutableStateOf(initialServer.ifBlank { "India" }) }
    var notes by remember(initialNotes) { mutableStateOf(initialNotes) }
    var notifyParticipants by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text("${s.manageRoom}: ${tournament.title}", style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    "Stored in /tournaments/{id}/secrets/room. Readable ONLY by verified admin and joined participants.",
                    style = MaterialTheme.typography.bodySmall,
                    color = arena.cyan
                )
                OutlinedTextField(
                    value = roomId,
                    onValueChange = { roomId = it.take(40); error = null },
                    label = { Text(s.roomIdLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_room_id_input")
                )
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it.take(40); error = null },
                    label = { Text(s.roomPassLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_room_pass_input")
                )
                OutlinedTextField(
                    value = server,
                    onValueChange = { server = it.take(40) },
                    label = { Text(s.serverLabel) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it.take(200) },
                    label = { Text("Pre-match Notes (optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Surface(shape = RoundedCornerShape(10.dp), color = arena.goldSurface) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Checkbox(
                            checked = notifyParticipants,
                            onCheckedChange = { notifyParticipants = it },
                            modifier = Modifier.testTag("admin_room_notify_checkbox")
                        )
                        Text(
                            "${s.notifyRoomCheckbox} (${tournament.participantUids.size})",
                            style = MaterialTheme.typography.bodySmall,
                            color = arena.gold
                        )
                    }
                }
                if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
            }
        },
        confirmButton = {
            GoldActionButton(
                text = s.save,
                loading = busy,
                onClick = {
                    when {
                        roomId.trim().isEmpty() -> error = "Room ID is required."
                        password.trim().isEmpty() -> error = "Room Password is required."
                        else -> onSave(
                            roomId.trim(),
                            password.trim(),
                            server.trim().ifEmpty { "India" },
                            notes.trim().takeIf { it.isNotEmpty() },
                            notifyParticipants
                        )
                    }
                },
                modifier = Modifier.testTag("admin_save_room_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(s.cancel) }
        }
    )
}

@Composable
fun MatchResultsDialog(
    tournament: Tournament,
    participantsState: UiState<List<TournamentParticipant>>,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSaveResult: (
        participantUid: String,
        kills: Long,
        placement: Long,
        prizeCoins: Long,
        status: ResultStatus,
        markCompleted: Boolean
    ) -> Unit,
    onAwardKillReward: (
        participantUid: String,
        verifiedKills: Long,
        coinsPerKill: Long,
        note: String
    ) -> Unit = { _, _, _, _ -> }
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current

    var editingParticipant by remember { mutableStateOf<TournamentParticipant?>(null) }
    val perKillRate = tournament.perKillCoins.coerceAtLeast(1L)

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text("${s.manageResults}: ${tournament.title}", style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(shape = RoundedCornerShape(8.dp), color = arena.winSurface) {
                    Text(
                        "Per-Kill Rate: +$perKillRate DEMO coins/kill • Anti-duplicate lock prevents paying the same player twice per match.",
                        style = MaterialTheme.typography.labelSmall,
                        color = arena.winGreen,
                        modifier = Modifier.fillMaxWidth().padding(8.dp)
                    )
                }
                when (participantsState) {
                    is UiState.Loading -> ArenaLoadingBox()
                    is UiState.Error -> Text(participantsState.message, color = cs.error)
                    is UiState.Success -> {
                        val list = participantsState.data
                        if (list.isEmpty()) {
                            Text("No players have joined this tournament yet.", style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
                        } else if (editingParticipant == null) {
                            list.forEach { p ->
                                ArenaCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    onClick = { editingParticipant = p }
                                ) {
                                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Text(p.inGameName, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                            ArenaBadge(p.resultStatus, arena.cyanSurface, arena.cyan)
                                        }
                                        Text(
                                            "UID: ${p.freeFireUid}" + if (!p.partnerName.isNullOrBlank()) " • Partner: ${p.partnerName}" else "",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                        Text(
                                            "Kills: ${p.kills} • Rank: #${p.placement} • Prize: +${p.prizeWonCoins} DEMO",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = arena.gold
                                        )
                                        if (p.killRewardAwarded) {
                                            ArenaBadge(
                                                "${s.killRewardPaidBadge} (+${formatCoins(p.killRewardCoins)} DEMO)",
                                                arena.winSurface,
                                                arena.winGreen
                                            )
                                        } else if (p.kills > 0L) {
                                            val calcTotal = p.kills * perKillRate
                                            GoldActionButton(
                                                text = "Pay Kill Coins (+$calcTotal DEMO)",
                                                loading = busy,
                                                onClick = {
                                                    onAwardKillReward(
                                                        p.userId,
                                                        p.kills,
                                                        perKillRate,
                                                        "Referee verified ${p.kills} kill(s) × $perKillRate DEMO"
                                                    )
                                                },
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .testTag("admin_pay_kill_${p.userId}")
                                            )
                                        } else {
                                            Text(
                                                "Tap card to record kills, rank, prize & verify kill bonus.",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = arena.mutedText
                                            )
                                        }
                                    }
                                }
                            }
                        } else {
                            val current = list.firstOrNull { it.userId == editingParticipant!!.userId } ?: editingParticipant!!
                            var kills by remember(current.userId) { mutableStateOf(current.kills.toString()) }
                            var placement by remember(current.userId) { mutableStateOf(if (current.placement > 0) current.placement.toString() else "1") }
                            var prize by remember(current.userId) { mutableStateOf(current.prizeWonCoins.toString()) }
                            var status by remember(current.userId) { mutableStateOf(ResultStatus.fromWire(current.resultStatus)) }
                            var killNote by remember(current.userId) { mutableStateOf("Screenshot & lobby verified") }
                            var markCompleted by remember { mutableStateOf(false) }
                            var killError by remember { mutableStateOf<String?>(null) }

                            Text("Update Result: ${current.inGameName}", style = MaterialTheme.typography.titleSmall, color = arena.gold)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = kills,
                                    onValueChange = { kills = it.filter(Char::isDigit).take(3); killError = null },
                                    label = { Text("Kills") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    singleLine = true,
                                    modifier = Modifier.weight(1f).testTag("admin_result_kills_input")
                                )
                                OutlinedTextField(
                                    value = placement,
                                    onValueChange = { placement = it.filter(Char::isDigit).take(3) },
                                    label = { Text("Rank") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            OutlinedTextField(
                                value = prize,
                                onValueChange = { prize = it.filter(Char::isDigit).take(6) },
                                label = { Text("Demo Prize Coins (auto-credits delta)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(ResultStatus.WINNER, ResultStatus.RUNNER_UP, ResultStatus.PLAYED).forEach { st ->
                                    FilterChip(
                                        selected = status == st,
                                        onClick = { status = st },
                                        label = { Text(st.wire.replace("_", " ").take(6)) }
                                    )
                                }
                            }
                            FilterChip(
                                selected = status == ResultStatus.DISQUALIFIED,
                                onClick = { status = ResultStatus.DISQUALIFIED },
                                label = { Text("DISQUALIFIED") }
                            )
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(checked = markCompleted, onCheckedChange = { markCompleted = it })
                                Text("Mark tournament COMPLETED", style = MaterialTheme.typography.bodySmall)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                TextButton(onClick = { editingParticipant = null }) { Text("Back") }
                                GoldActionButton(
                                    text = "Save Result",
                                    loading = busy,
                                    onClick = {
                                        onSaveResult(
                                            current.userId,
                                            (kills.toLongOrNull() ?: 0L).coerceIn(0L, 200L),
                                            (placement.toLongOrNull() ?: 0L).coerceIn(0L, 100L),
                                            (prize.toLongOrNull() ?: 0L).coerceIn(0L, 100000L),
                                            status,
                                            markCompleted
                                        )
                                        editingParticipant = null
                                    },
                                    modifier = Modifier.testTag("admin_save_result_button")
                                )
                            }

                            Spacer(Modifier.height(4.dp))
                            Surface(shape = RoundedCornerShape(12.dp), color = cs.surfaceVariant) {
                                Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text(
                                        "Referee Verified Kill Bonus (1-Time Lock)",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = arena.winGreen
                                    )
                                    if (current.killRewardAwarded) {
                                        ArenaBadge(
                                            "${s.killRewardPaidBadge} (+${formatCoins(current.killRewardCoins)} DEMO)",
                                            arena.winSurface,
                                            arena.winGreen
                                        )
                                        Text(
                                            "Immutable record locked in /killRewards/${tournament.id}_${current.userId}.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                    } else {
                                        val parsedKills = (kills.toLongOrNull() ?: 0L).coerceIn(0L, 200L)
                                        val expectedCoins = parsedKills * perKillRate
                                        OutlinedTextField(
                                            value = killNote,
                                            onValueChange = { killNote = it.take(180) },
                                            label = { Text("Verification Note") },
                                            singleLine = true,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        if (killError != null) {
                                            Text(killError!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
                                        }
                                        GoldActionButton(
                                            text = "${s.awardKillRewardBtn} (+$expectedCoins DEMO)",
                                            loading = busy,
                                            onClick = {
                                                if (parsedKills !in 1L..200L) {
                                                    killError = "Enter at least 1 verified kill before paying kill bonus."
                                                } else {
                                                    onAwardKillReward(current.userId, parsedKills, perKillRate, killNote.trim())
                                                }
                                            },
                                            modifier = Modifier.fillMaxWidth().testTag("admin_award_kill_button")
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text(s.close) }
        }
    )
}

@Composable
fun AdjustCoinsDialog(
    player: UserProfile,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (delta: Long, reason: String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current
    var isCredit by remember { mutableStateOf(true) }
    var amountText by remember { mutableStateOf("250") }
    var reason by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = cs.surface,
        title = { Text("Adjust Demo Coins: ${player.inGameName}", style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Surface(shape = RoundedCornerShape(8.dp), color = arena.goldSurface) {
                    Text(
                        "Current Balance: ${formatCoins(player.coinBalance)} DEMO coins",
                        style = MaterialTheme.typography.labelMedium,
                        color = arena.gold,
                        modifier = Modifier.fillMaxWidth().padding(10.dp)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = isCredit, onClick = { isCredit = true }, label = { Text("+ Add Demo Coins") })
                    FilterChip(selected = !isCredit, onClick = { isCredit = false }, label = { Text("- Deduct") })
                }
                OutlinedTextField(
                    value = amountText,
                    onValueChange = { amountText = it.filter(Char::isDigit).take(6); error = null },
                    label = { Text("Amount (1–100,000)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_coin_amount_input")
                )
                OutlinedTextField(
                    value = reason,
                    onValueChange = { reason = it.take(100) },
                    label = { Text("Reason / Note") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
            }
        },
        confirmButton = {
            GoldActionButton(
                text = if (isCredit) "Add Coins" else "Deduct Coins",
                loading = busy,
                onClick = {
                    val amt = amountText.toLongOrNull()
                    if (amt == null || amt !in 1L..100000L) {
                        error = "Enter a valid amount between 1 and 100,000."
                    } else {
                        onConfirm(if (isCredit) amt else -amt, reason.trim())
                    }
                },
                modifier = Modifier.testTag("admin_confirm_coins_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(LocalStrings.current.cancel) }
        }
    )
}

@Composable
fun BanPlayerDialog(
    player: UserProfile,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (ban: Boolean, reason: String) -> Unit
) {
    val currentlyBanned = player.hasBannedStatus()
    var reason by remember { mutableStateOf(player.banReason ?: "Confirmed cheating / hack tool usage") }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = MaterialTheme.colorScheme.surface,
        title = {
            Text(
                if (currentlyBanned) "Unban ${player.inGameName}?" else "Ban ${player.inGameName}?",
                style = MaterialTheme.typography.titleMedium
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    if (currentlyBanned) "Restore this player's Fair Play standing to ACTIVE."
                    else "Banned accounts are locked out of tournaments and removed from public leaderboards.",
                    style = MaterialTheme.typography.bodySmall
                )
                if (!currentlyBanned) {
                    OutlinedTextField(
                        value = reason,
                        onValueChange = { reason = it.take(250) },
                        label = { Text("Fair Play Violation Reason") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        },
        confirmButton = {
            GoldActionButton(
                text = if (currentlyBanned) "Unban" else "Confirm Ban",
                loading = busy,
                onClick = { onConfirm(!currentlyBanned, reason.trim()) }
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(LocalStrings.current.cancel) }
        }
    )
}

@Composable
fun ReviewRequestDialog(
    request: CoinRequest,
    approve: Boolean,
    busy: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (note: String) -> Unit
) {
    var note by remember {
        mutableStateOf(
            if (approve) "Approved in DEMO mode (non-redeemable)."
            else "Rejected by Admin."
        )
    }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = MaterialTheme.colorScheme.surface,
        title = {
            Text(
                "${if (approve) "Approve" else "Reject"} ${request.requestType}",
                style = MaterialTheme.typography.titleMedium
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "${request.inGameName} • ${formatCoins(request.amountCoins)} DEMO coins",
                    style = MaterialTheme.typography.titleSmall,
                    color = LocalArenaColors.current.gold
                )
                if (request.requestType == "DEMO_WITHDRAW_PREVIEW") {
                    Text(
                        "Note: This is a non-functional DEMO UI preview log. No coins represent cash and no real payout occurs.",
                        style = MaterialTheme.typography.bodySmall,
                        color = LocalArenaColors.current.pendingAmber
                    )
                }
                Spacer(Modifier.height(4.dp))
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it.take(200) },
                    label = { Text("Admin Note") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            GoldActionButton(
                text = if (approve) "Confirm Approve" else "Confirm Reject",
                loading = busy,
                onClick = { onConfirm(note.trim()) }
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(LocalStrings.current.cancel) }
        }
    )
}

@Composable
fun PostAnnouncementDialog(
    busy: Boolean,
    onDismiss: () -> Unit,
    onPost: (title: String, titleHi: String?, message: String, messageHi: String?, cat: AnnouncementCategory, high: Boolean) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var titleHi by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var messageHi by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(AnnouncementCategory.TOURNAMENT) }
    var highPriority by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = MaterialTheme.colorScheme.surface,
        title = { Text(LocalStrings.current.postAnnouncement, style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(100); error = null },
                    label = { Text("Headline (English)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("admin_notice_title_input")
                )
                OutlinedTextField(
                    value = titleHi,
                    onValueChange = { titleHi = it.take(120) },
                    label = { Text("Headline (Hindi, optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = message,
                    onValueChange = { message = it.take(500); error = null },
                    label = { Text("Message (English)") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth().testTag("admin_notice_msg_input")
                )
                OutlinedTextField(
                    value = messageHi,
                    onValueChange = { messageHi = it.take(600) },
                    label = { Text("Message (Hindi, optional)") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    AnnouncementCategory.entries.forEach { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat.wire.take(4)) }
                        )
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = highPriority, onCheckedChange = { highPriority = it })
                    Text("High Priority Alert", style = MaterialTheme.typography.bodySmall)
                }
                if (error != null) Text(error!!, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
            }
        },
        confirmButton = {
            GoldActionButton(
                text = "Publish",
                loading = busy,
                onClick = {
                    when {
                        title.trim().length < 2 -> error = "Headline must be at least 2 characters."
                        message.trim().length < 2 -> error = "Message must be at least 2 characters."
                        else -> onPost(
                            title.trim(),
                            titleHi.trim().takeIf { it.isNotEmpty() },
                            message.trim(),
                            messageHi.trim().takeIf { it.isNotEmpty() },
                            category,
                            highPriority
                        )
                    }
                },
                modifier = Modifier.testTag("admin_publish_notice_button")
            )
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !busy) { Text(LocalStrings.current.cancel) }
        }
    )
}
