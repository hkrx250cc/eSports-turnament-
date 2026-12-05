package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.CoinRequest
import com.example.data.CoinRequestStatus
import com.example.data.CoinRequestType
import com.example.data.KillRewardRecord
import com.example.data.UiState
import com.example.data.UserProfile
import com.example.data.WalletTransaction
import com.example.i18n.LocalStrings
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.components.DemoDisclaimerBanner
import com.example.ui.components.GoldActionButton
import com.example.ui.components.NeonSectionHeader
import com.example.ui.components.formatCoins
import com.example.ui.components.formatShortDate
import com.example.ui.theme.LocalArenaColors

@Composable
fun WalletScreen(
    profile: UserProfile?,
    isVerifiedAdmin: Boolean,
    requestsState: UiState<List<CoinRequest>>,
    transactionsState: UiState<List<WalletTransaction>>,
    killRewardsState: UiState<List<KillRewardRecord>> = UiState.Success(emptyList()),
    busyAction: Boolean,
    onSubmitDemoRequest: (
        type: CoinRequestType,
        amountCoins: Long,
        upiPreview: String?,
        note: String?,
        onDone: () -> Unit
    ) -> Unit
) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    var activeTab by remember { mutableIntStateOf(0) } // 0 = Add Demo Coins, 1 = Withdraw UI Preview
    var txFilter by remember { mutableStateOf("ALL") }
    var addAmountText by remember { mutableStateOf("250") }
    var addNote by remember { mutableStateOf("") }
    var addError by remember { mutableStateOf<String?>(null) }

    var withdrawUpiPreview by remember(profile?.upiPreview) {
        mutableStateOf(profile?.upiPreview ?: "")
    }
    var withdrawAmountText by remember { mutableStateOf("100") }
    var withdrawError by remember { mutableStateOf<String?>(null) }

    val presets = listOf(100L, 250L, 500L, 1000L)

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().widthIn(max = 840.dp),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(s.walletTitle, style = MaterialTheme.typography.headlineLarge, color = cs.onBackground)
                    ArenaBadge(
                        text = "${s.demoTag} ONLY",
                        containerColor = arena.goldSurface,
                        contentColor = arena.gold,
                        icon = Icons.Filled.MonetizationOn
                    )
                }
            }

            // Metallic Obsidian-Gold Vault Card
            item {
                ArenaCard(
                    modifier = Modifier.fillMaxWidth().testTag("wallet_balance_card"),
                    borderBrush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen, arena.brightJade))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.linearGradient(
                                    listOf(
                                        arena.vaultStart,
                                        arena.vaultMid,
                                        arena.vaultEnd
                                    )
                                )
                            )
                            .padding(22.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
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
                                    Icons.Filled.AccountBalanceWallet,
                                    contentDescription = null,
                                    tint = arena.gold,
                                    modifier = Modifier.size(22.dp)
                                )
                                Text(
                                    text = s.availableDemoCoins,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = cs.onSurfaceVariant
                                )
                            }
                            ArenaBadge(
                                text = if (isVerifiedAdmin) s.roleAdminBadge else s.demoTag,
                                containerColor = arena.goldSurface,
                                contentColor = arena.gold
                            )
                        }

                        Row(
                            verticalAlignment = Alignment.Bottom,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                text = formatCoins(profile?.coinBalance ?: 0L),
                                style = MaterialTheme.typography.displayLarge,
                                color = arena.gold,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = s.virtualCoinsUnit,
                                style = MaterialTheme.typography.labelLarge,
                                color = arena.gold.copy(alpha = 0.8f),
                                modifier = Modifier.padding(bottom = 6.dp)
                            )
                        }

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = arena.voidBg.copy(alpha = 0.55f),
                            border = BorderStroke(1.dp, arena.hairline.copy(alpha = 0.6f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp, horizontal = 8.dp),
                                horizontalArrangement = Arrangement.SpaceEvenly
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("+${formatCoins(profile?.totalEarnedCoins ?: 0L)}", style = MaterialTheme.typography.titleSmall, color = arena.winGreen, fontWeight = FontWeight.Bold)
                                    Text(s.totalEarned, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                                }
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("+${formatCoins(profile?.killRewardCoins ?: 0L)}", style = MaterialTheme.typography.titleSmall, color = arena.brightJade, fontWeight = FontWeight.Bold)
                                    Text(s.killRewardsLabel, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                                }
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("+${formatCoins(profile?.referralRewardCoins ?: 0L)}", style = MaterialTheme.typography.titleSmall, color = arena.gold, fontWeight = FontWeight.Bold)
                                    Text(s.referralRewardsLabel, style = MaterialTheme.typography.labelSmall, color = arena.mutedText)
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "10 Demo / Verified Kill • 10 Demo / Referral",
                                style = MaterialTheme.typography.bodySmall,
                                color = arena.brightJade
                            )
                            Text(
                                text = if (isVerifiedAdmin) "Start: 5,000" else "Start: 0",
                                style = MaterialTheme.typography.bodySmall,
                                color = arena.mutedText
                            )
                        }
                    }
                }
            }

            // Mandatory Non-Redeemable Disclaimer
            item {
                DemoDisclaimerBanner(
                    title = s.demoDisclaimerTitle,
                    body = s.demoDisclaimerBody
                )
            }

            // Tab Switcher: Add Demo Coins vs Withdraw UI Preview
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(cs.surfaceVariant)
                        .padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    val isAdd = activeTab == 0
                    Surface(
                        onClick = { activeTab = 0 },
                        modifier = Modifier
                            .weight(1f)
                            .defaultMinSize(minHeight = 46.dp)
                            .testTag("wallet_add_tab"),
                        shape = RoundedCornerShape(11.dp),
                        color = if (isAdd) arena.gold else Color.Transparent
                    ) {
                        Row(
                            Modifier.fillMaxWidth().padding(vertical = 8.dp, horizontal = 6.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Filled.AddCircle,
                                contentDescription = null,
                                tint = if (isAdd) arena.onGold else arena.mutedText,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = s.addCoinsTab,
                                style = MaterialTheme.typography.labelMedium,
                                color = if (isAdd) arena.onGold else arena.mutedText
                            )
                        }
                    }
                    Surface(
                        onClick = { activeTab = 1 },
                        modifier = Modifier
                            .weight(1f)
                            .defaultMinSize(minHeight = 46.dp)
                            .testTag("wallet_withdraw_tab"),
                        shape = RoundedCornerShape(11.dp),
                        color = if (!isAdd) arena.neonPurple else Color.Transparent
                    ) {
                        Row(
                            Modifier.fillMaxWidth().padding(vertical = 8.dp, horizontal = 6.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Filled.Visibility,
                                contentDescription = null,
                                tint = if (!isAdd) cs.onBackground else arena.mutedText,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = s.withdrawPreviewTab,
                                style = MaterialTheme.typography.labelMedium,
                                color = if (!isAdd) cs.onBackground else arena.mutedText
                            )
                        }
                    }
                }
            }

            // Tab Content Card
            item {
                if (activeTab == 0) {
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderColor = arena.gold.copy(alpha = 0.45f)
                    ) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(s.addDemoCoinsTitle, style = MaterialTheme.typography.titleMedium, color = cs.onBackground)
                                ArenaBadge(s.demoTag, arena.goldSurface, arena.gold)
                            }
                            Text(s.addDemoCoinsDesc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                presets.forEach { preset ->
                                    val selected = addAmountText == preset.toString()
                                    FilterChip(
                                        selected = selected,
                                        onClick = { addAmountText = preset.toString(); addError = null },
                                        label = { Text("+$preset", style = MaterialTheme.typography.labelMedium) },
                                        modifier = Modifier.weight(1f).testTag("preset_coin_$preset"),
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = arena.goldSurface,
                                            selectedLabelColor = arena.gold
                                        )
                                    )
                                }
                            }

                            OutlinedTextField(
                                value = addAmountText,
                                onValueChange = { addAmountText = it.filter(Char::isDigit).take(5); addError = null },
                                label = { Text(s.coinAmountLabel) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth().testTag("wallet_add_amount_input")
                            )

                            OutlinedTextField(
                                value = addNote,
                                onValueChange = { addNote = it.take(200) },
                                label = { Text(s.noteOptionalLabel) },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth().testTag("wallet_add_note_input")
                            )

                            if (addError != null) {
                                Text(addError!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
                            }

                            GoldActionButton(
                                text = s.submitDemoRequest,
                                loading = busyAction,
                                icon = Icons.Filled.AddCircle,
                                onClick = {
                                    val amount = addAmountText.toLongOrNull()
                                    if (amount == null || amount !in 10L..50000L) {
                                        addError = "Enter between 10 and 50,000 virtual demo coins."
                                    } else {
                                        onSubmitDemoRequest(
                                            CoinRequestType.DEMO_ADD,
                                            amount,
                                            null,
                                            addNote.trim().takeIf { it.isNotEmpty() }
                                        ) {
                                            addNote = ""
                                        }
                                    }
                                },
                                modifier = Modifier.fillMaxWidth().testTag("submit_demo_add_button")
                            )
                        }
                    }
                } else {
                    // Non-functional Withdraw UI Preview (NO real payment collection or fake payout!)
                    ArenaCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderColor = arena.pendingAmber.copy(alpha = 0.6f)
                    ) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    s.withdrawDemoTitle,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = cs.onBackground,
                                    modifier = Modifier.weight(1f)
                                )
                                ArenaBadge("NON-FUNCTIONAL", arena.pendingSurface, arena.pendingAmber)
                            }

                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = cs.errorContainer.copy(alpha = 0.7f),
                                border = BorderStroke(1.dp, cs.error.copy(alpha = 0.5f))
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Icon(Icons.Filled.Warning, contentDescription = null, tint = cs.error, modifier = Modifier.size(18.dp))
                                    Text(
                                        text = s.withdrawDemoBanner,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = cs.onErrorContainer
                                    )
                                }
                            }

                            OutlinedTextField(
                                value = withdrawUpiPreview,
                                onValueChange = { withdrawUpiPreview = it.take(80); withdrawError = null },
                                label = { Text(s.upiPreviewLabel) },
                                placeholder = { Text(s.upiPreviewPlaceholder) },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth().testTag("wallet_upi_preview_input")
                            )

                            OutlinedTextField(
                                value = withdrawAmountText,
                                onValueChange = { withdrawAmountText = it.filter(Char::isDigit).take(5); withdrawError = null },
                                label = { Text(s.coinAmountLabel) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth().testTag("wallet_withdraw_amount_input")
                            )

                            if (withdrawError != null) {
                                Text(withdrawError!!, style = MaterialTheme.typography.bodySmall, color = cs.error)
                            }

                            // Permanently disabled button clearly showing real withdrawal does not exist
                            Button(
                                onClick = {},
                                enabled = false,
                                modifier = Modifier.fillMaxWidth().height(48.dp).testTag("withdraw_disabled_button"),
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(
                                    disabledContainerColor = cs.surfaceVariant,
                                    disabledContentColor = arena.mutedText
                                )
                            ) {
                                Icon(Icons.Filled.Block, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text(s.withdrawDisabledBtn, style = MaterialTheme.typography.labelMedium)
                            }

                            // Optional: log a clearly marked UI preview record for admin panel demonstration
                            OutlinedButton(
                                onClick = {
                                    val amt = withdrawAmountText.toLongOrNull()
                                    if (amt == null || amt !in 10L..50000L) {
                                        withdrawError = "Enter 10–50,000 for demo UI preview."
                                    } else {
                                        onSubmitDemoRequest(
                                            CoinRequestType.DEMO_WITHDRAW_PREVIEW,
                                            amt,
                                            withdrawUpiPreview.trim().ifEmpty { "example.demo@upi" },
                                            "Non-functional DEMO UI preview log (no transfer)"
                                        ) {}
                                    }
                                },
                                enabled = !busyAction,
                                modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 46.dp).testTag("log_withdraw_preview_button"),
                                border = BorderStroke(1.dp, arena.hairline)
                            ) {
                                Text(s.savePreviewNote, style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
                            }
                        }
                    }
                }
            }

            // My Demo Requests
            item { NeonSectionHeader(title = s.myDemoRequests) }
            when (requestsState) {
                is UiState.Loading -> item { ArenaLoadingBox() }
                is UiState.Error -> item { ArenaErrorCard(requestsState.message) }
                is UiState.Success -> {
                    if (requestsState.data.isEmpty()) {
                        item {
                            ArenaCard(Modifier.fillMaxWidth()) {
                                Row(
                                    Modifier.padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Filled.ReceiptLong, contentDescription = null, tint = arena.mutedText)
                                    Text(s.noRequestsYet, style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
                                }
                            }
                        }
                    } else {
                        items(requestsState.data.take(10), key = { it.id }) { req ->
                            CoinRequestRow(req)
                        }
                    }
                }
            }

            // Verified Kill Reward History (Duplicate-Proof Ledger)
            item { NeonSectionHeader(title = s.killRewardHistoryTitle) }
            when (killRewardsState) {
                is UiState.Loading -> item { ArenaLoadingBox() }
                is UiState.Error -> item { ArenaErrorCard(killRewardsState.message) }
                is UiState.Success -> {
                    if (killRewardsState.data.isEmpty()) {
                        item {
                            ArenaCard(Modifier.fillMaxWidth()) {
                                Row(
                                    Modifier.padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Filled.Verified, contentDescription = null, tint = arena.mutedText)
                                    Text(s.noKillRewardsYet, style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
                                }
                            }
                        }
                    } else {
                        items(killRewardsState.data.take(20), key = { it.id }) { kr ->
                            ArenaCard(
                                modifier = Modifier.fillMaxWidth(),
                                borderColor = arena.royalGreen.copy(alpha = 0.5f)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Text(kr.tournamentTitle, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                                        Text(
                                            text = "${kr.verifiedKills} kills × ${kr.coinsPerKill} Demo Coins • ${formatShortDate(kr.createdAt?.toDate()?.time)}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = arena.mutedText
                                        )
                                    }
                                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(
                                            text = "+${formatCoins(kr.totalCoinsAwarded)}",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = arena.gold,
                                            fontWeight = FontWeight.Bold
                                        )
                                        ArenaBadge(
                                            text = "VERIFIED",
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

            // Transaction Ledger with Category Filters
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    NeonSectionHeader(title = s.txHistoryTitle)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val filters = listOf(
                            "ALL" to s.filterAll,
                            "KILL_REWARD" to s.txFilterKills,
                            "REFERRAL_REWARD" to s.txFilterReferrals,
                            "PRIZE_WIN" to s.txFilterPrizes,
                            "ENTRY_FEE" to s.txFilterEntry,
                            "ADMIN" to s.txFilterAdmin
                        )
                        filters.forEach { (key, label) ->
                            val sel = txFilter == key
                            FilterChip(
                                selected = sel,
                                onClick = { txFilter = key },
                                label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                                modifier = Modifier.testTag("tx_filter_${key.lowercase()}"),
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = arena.goldSurface,
                                    selectedLabelColor = arena.gold
                                )
                            )
                        }
                    }
                }
            }
            when (transactionsState) {
                is UiState.Loading -> item { ArenaLoadingBox() }
                is UiState.Error -> item { ArenaErrorCard(transactionsState.message) }
                is UiState.Success -> {
                    val filteredTx = transactionsState.data.filter { tx ->
                        when (txFilter) {
                            "ALL" -> true
                            "ADMIN" -> tx.txType in setOf("ADMIN_CREDIT", "ADMIN_DEBIT", "DEMO_ADD_APPROVED", "SIGNUP_BONUS", "REFUND")
                            else -> tx.txType == txFilter
                        }
                    }
                    if (filteredTx.isEmpty()) {
                        item {
                            ArenaCard(Modifier.fillMaxWidth()) {
                                Row(
                                    Modifier.padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Filled.History, contentDescription = null, tint = arena.mutedText)
                                    Text(s.noTransactionsYet, style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
                                }
                            }
                        }
                    } else {
                        items(filteredTx.take(40), key = { it.id }) { tx ->
                            WalletTxRow(tx)
                        }
                    }
                }
            }

            item { Spacer(Modifier.height(14.dp)) }
        }
    }
}

@Composable
private fun CoinRequestRow(req: CoinRequest) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val status = CoinRequestStatus.fromWire(req.status)
    val isAdd = CoinRequestType.fromWire(req.requestType) == CoinRequestType.DEMO_ADD
    val (bg, fg, lbl) = when (status) {
        CoinRequestStatus.PENDING -> Triple(arena.pendingSurface, arena.pendingAmber, s.statusPending)
        CoinRequestStatus.APPROVED -> Triple(arena.winSurface, arena.winGreen, s.statusApproved)
        CoinRequestStatus.REJECTED -> Triple(cs.errorContainer, cs.error, s.statusRejected)
    }

    ArenaCard(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (isAdd) "DEMO ADD • ${formatCoins(req.amountCoins)} Coins"
                    else "WITHDRAW PREVIEW • ${formatCoins(req.amountCoins)} Coins",
                    style = MaterialTheme.typography.titleSmall,
                    color = cs.onBackground
                )
                ArenaBadge(lbl, bg, fg)
            }
            if (!req.upiPreview.isNullOrBlank()) {
                Text("UPI Preview: ${req.upiPreview}", style = MaterialTheme.typography.bodySmall, color = arena.mutedText)
            }
            if (!req.adminNote.isNullOrBlank()) {
                Text("Admin: ${req.adminNote}", style = MaterialTheme.typography.bodySmall, color = fg)
            }
            Text(
                text = formatShortDate(req.createdAt?.toDate()?.time),
                style = MaterialTheme.typography.labelSmall,
                color = arena.mutedText
            )
        }
    }
}

@Composable
private fun WalletTxRow(tx: WalletTransaction) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val positive = tx.amountCoins >= 0L
    val tint = if (positive) arena.winGreen else cs.error

    ArenaCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .clip(CircleShape)
                    .background(tint.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (positive) Icons.Filled.ArrowDownward else Icons.Filled.ArrowUpward,
                    contentDescription = null,
                    tint = tint,
                    modifier = Modifier.size(18.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(tx.title, style = MaterialTheme.typography.titleSmall, color = cs.onBackground)
                Text(
                    text = "${formatShortDate(tx.createdAt?.toDate()?.time)}  •  Bal: ${formatCoins(tx.balanceAfter)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = arena.mutedText
                )
            }
            Text(
                text = if (positive) "+${formatCoins(tx.amountCoins)}" else formatCoins(tx.amountCoins),
                style = MaterialTheme.typography.labelLarge,
                color = tint,
                fontWeight = FontWeight.Bold
            )
        }
    }
}
