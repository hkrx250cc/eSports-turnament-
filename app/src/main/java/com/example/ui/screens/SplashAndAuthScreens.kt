package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.Login
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import com.example.R
import com.example.data.AdminConfig
import com.example.data.onGoogleSignInClicked
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.components.AppLogoEmblem
import com.example.ui.components.ArenaBadge
import com.example.ui.components.ArenaCard
import com.example.ui.components.DemoDisclaimerBanner
import com.example.ui.components.LanguageTogglePill
import com.example.ui.theme.LocalArenaColors

@Composable
fun SplashScreen() {
    val arena = LocalArenaColors.current
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val transition = rememberInfiniteTransition(label = "splash_anim")

    val pulseScale by transition.animateFloat(
        initialValue = 0.96f,
        targetValue = 1.05f,
        animationSpec = infiniteRepeatable(
            animation = tween(1100, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "logo_pulse"
    )
    val ringRotation by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(3200, easing = LinearEasing)
        ),
        label = "ring_rot"
    )

    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { visible = true }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(arena.voidBg)
            .safeDrawingPadding(),
        contentAlignment = Alignment.Center
    ) {
        // Subtle radial glow atmosphere
        Canvas(modifier = Modifier.fillMaxSize()) {
            val center = Offset(size.width / 2f, size.height * 0.44f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        arena.neonPurple.copy(alpha = 0.30f),
                        arena.gold.copy(alpha = 0.08f),
                        Color.Transparent
                    ),
                    center = center,
                    radius = size.minDimension * 0.62f
                ),
                center = center,
                radius = size.minDimension * 0.62f
            )
            rotate(ringRotation, pivot = center) {
                drawArc(
                    brush = Brush.sweepGradient(
                        listOf(
                            Color.Transparent,
                            arena.cyan,
                            arena.neonPurple,
                            arena.gold,
                            Color.Transparent
                        ),
                        center = center
                    ),
                    startAngle = 0f,
                    sweepAngle = 290f,
                    useCenter = false,
                    topLeft = Offset(center.x - 108.dp.toPx(), center.y - 108.dp.toPx()),
                    size = androidx.compose.ui.geometry.Size(216.dp.toPx(), 216.dp.toPx()),
                    style = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round)
                )
            }
        }

        AnimatedVisibility(
            visible = visible,
            enter = fadeIn(tween(450)) + scaleIn(tween(450), initialScale = 0.88f)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(18.dp),
                modifier = Modifier.padding(horizontal = 32.dp)
            ) {
                AppLogoEmblem(
                    size = 160.dp,
                    modifier = Modifier.scale(pulseScale),
                    glowBorder = true
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    text = s.appBrand,
                    style = MaterialTheme.typography.displayMedium,
                    color = cs.onBackground,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = s.tagline,
                    style = MaterialTheme.typography.labelLarge.copy(letterSpacing = 2.4.sp),
                    color = arena.gold,
                    textAlign = TextAlign.Center
                )
                Spacer(Modifier.height(22.dp))
                LinearProgressIndicator(
                    modifier = Modifier
                        .width(190.dp)
                        .height(5.dp)
                        .clip(RoundedCornerShape(4.dp)),
                    color = arena.gold,
                    trackColor = cs.surfaceVariant
                )
                Text(
                    text = s.loadingArena,
                    style = MaterialTheme.typography.labelSmall,
                    color = arena.cyan
                )
            }
        }
    }
}

@Composable
fun AuthScreen(
    language: AppLanguage,
    onToggleLanguage: () -> Unit,
    onAuthSuccess: (requestedAdminTab: Boolean) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    val s = LocalStrings.current

    var selectedTab by remember { mutableIntStateOf(0) } // 0 = Player, 1 = Admin
    var isLoading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(arena.voidBg)
    ) {
        // Dramatic top hero arena artwork fading seamlessly into obsidian void
        Image(
            painter = painterResource(R.drawable.img_royal_hero_1796469863701),
            contentDescription = stringResource(R.string.cd_hero_banner),
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxWidth()
                .height(340.dp)
                .alpha(0.48f)
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(360.dp)
                .background(
                    Brush.verticalGradient(
                        listOf(
                            arena.voidBg.copy(alpha = 0.25f),
                            arena.voidBg.copy(alpha = 0.75f),
                            arena.voidBg
                        )
                    )
                )
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top bar with Demo tag & Language Switcher
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 520.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                ArenaBadge(
                    text = "1v1 • 2v2 CS • ${s.demoTag}",
                    containerColor = arena.goldSurface,
                    contentColor = arena.gold,
                    icon = Icons.Filled.Bolt
                )
                LanguageTogglePill(language = language, onToggle = onToggleLanguage)
            }

            Spacer(Modifier.height(28.dp))

            AppLogoEmblem(size = 112.dp, glowBorder = true)

            Spacer(Modifier.height(16.dp))

            Text(
                text = s.appBrand,
                style = MaterialTheme.typography.displayMedium,
                color = cs.onBackground,
                textAlign = TextAlign.Center
            )
            Text(
                text = s.tagline,
                style = MaterialTheme.typography.labelLarge.copy(letterSpacing = 2.2.sp),
                color = arena.gold,
                textAlign = TextAlign.Center
            )

            Spacer(Modifier.height(24.dp))

            // Main Login Card (constrained width for tablets)
            ArenaCard(
                modifier = Modifier.fillMaxWidth().widthIn(max = 480.dp),
                borderBrush = Brush.linearGradient(
                    listOf(arena.neonPurple.copy(alpha = 0.8f), arena.gold.copy(alpha = 0.6f))
                ),
                containerColor = cs.surface.copy(alpha = 0.94f)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // Player vs Admin mode selector
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(cs.surfaceVariant)
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        val isPlayer = selectedTab == 0
                        Surface(
                            onClick = { selectedTab = 0; errorMsg = null },
                            modifier = Modifier
                                .weight(1f)
                                .defaultMinSize(minHeight = 44.dp)
                                .testTag("auth_player_tab"),
                            shape = RoundedCornerShape(10.dp),
                            color = if (isPlayer) arena.neonPurple else Color.Transparent
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    Icons.Filled.Person,
                                    contentDescription = null,
                                    tint = if (isPlayer) cs.onBackground else arena.mutedText,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = s.playerTab,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (isPlayer) cs.onBackground else arena.mutedText
                                )
                            }
                        }

                        Surface(
                            onClick = { selectedTab = 1; errorMsg = null },
                            modifier = Modifier
                                .weight(1f)
                                .defaultMinSize(minHeight = 44.dp)
                                .testTag("auth_admin_tab"),
                            shape = RoundedCornerShape(10.dp),
                            color = if (!isPlayer) arena.gold else Color.Transparent
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    Icons.Filled.AdminPanelSettings,
                                    contentDescription = null,
                                    tint = if (!isPlayer) arena.onGold else arena.mutedText,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = s.adminTab,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (!isPlayer) arena.onGold else arena.mutedText
                                )
                            }
                        }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = if (selectedTab == 0) s.signInTitle else s.adminPanelTitle,
                            style = MaterialTheme.typography.headlineSmall,
                            color = cs.onBackground
                        )
                        Text(
                            text = if (selectedTab == 0) s.signInSubtitle else s.adminLoginHint,
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant
                        )
                    }

                    if (selectedTab == 1) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = arena.goldSurface,
                            border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.5f))
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Icon(
                                    Icons.Filled.Shield,
                                    contentDescription = stringResource(R.string.cd_admin_shield),
                                    tint = arena.gold,
                                    modifier = Modifier.size(20.dp)
                                )
                                Column {
                                    Text(
                                        text = AdminConfig.PRIMARY_ADMIN_EMAIL,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = arena.gold
                                    )
                                    Text(
                                        text = s.adminWalletNote,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = cs.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }

                    if (errorMsg != null) {
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = cs.errorContainer,
                            border = BorderStroke(1.dp, cs.error.copy(alpha = 0.6f))
                        ) {
                            Text(
                                text = errorMsg!!,
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.error,
                                modifier = Modifier.fillMaxWidth().padding(12.dp)
                            )
                        }
                    }

                    // Mandatory interactive Google Sign-In button using GetSignInWithGoogleOption
                    Button(
                        onClick = {
                            errorMsg = null
                            isLoading = true
                            onGoogleSignInClicked(
                                context = context,
                                credentialManager = credentialManager,
                                onAuthSuccess = {
                                    isLoading = false
                                    onAuthSuccess(selectedTab == 1)
                                },
                                onAuthError = { msg ->
                                    isLoading = false
                                    errorMsg = msg
                                },
                                scope = scope,
                                onAuthCancelled = {
                                    isLoading = false
                                }
                            )
                        },
                        enabled = !isLoading,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp)
                            .testTag("google_sign_in_button"),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (selectedTab == 1) arena.gold else cs.onBackground,
                            contentColor = arena.voidBg
                        )
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(22.dp),
                                color = arena.voidBg,
                                strokeWidth = 2.5.dp
                            )
                            Spacer(Modifier.width(10.dp))
                            Text(s.signingIn, style = MaterialTheme.typography.labelLarge)
                        } else {
                            Icon(
                                imageVector = Icons.Filled.Login,
                                contentDescription = null,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(Modifier.width(10.dp))
                            Text(
                                text = s.signInWithGoogle,
                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 14.sp),
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    // Feature pills row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AuthMiniHighlight(
                            icon = Icons.Filled.EmojiEvents,
                            label = "1v1 & 2v2 CS",
                            tint = arena.cyan,
                            modifier = Modifier.weight(1f)
                        )
                        AuthMiniHighlight(
                            icon = Icons.Filled.GppGood,
                            label = "Fair Play",
                            tint = arena.winGreen,
                            modifier = Modifier.weight(1f)
                        )
                        AuthMiniHighlight(
                            icon = Icons.Filled.Bolt,
                            label = "+10 Kill/Ref",
                            tint = arena.gold,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            Spacer(Modifier.height(16.dp))

            DemoDisclaimerBanner(
                title = s.demoDisclaimerTitle,
                body = s.authDemoNote,
                modifier = Modifier.widthIn(max = 480.dp)
            )

            Spacer(Modifier.height(12.dp))

            Text(
                text = s.authFairPlayNote,
                style = MaterialTheme.typography.bodySmall,
                color = arena.winGreen,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun AuthMiniHighlight(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    tint: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(10.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(14.dp))
            Spacer(Modifier.width(4.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1
            )
        }
    }
}

@Composable
fun BannedAccountScreen(
    banReason: String?,
    onSignOut: () -> Unit
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    val arena = LocalArenaColors.current

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(arena.voidBg)
            .safeDrawingPadding()
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        ArenaCard(
            modifier = Modifier.fillMaxWidth().widthIn(max = 440.dp),
            borderColor = cs.error
        ) {
            Column(
                modifier = Modifier.padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Icon(
                    imageVector = Icons.Filled.Block,
                    contentDescription = null,
                    tint = cs.error,
                    modifier = Modifier.size(56.dp)
                )
                Text(
                    text = s.bannedTitle,
                    style = MaterialTheme.typography.headlineMedium,
                    color = cs.error,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = s.bannedDesc,
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                if (!banReason.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = cs.errorContainer,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(Modifier.padding(12.dp)) {
                            Text(
                                text = s.banReasonLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.error
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = banReason,
                                style = MaterialTheme.typography.bodyMedium,
                                color = cs.onErrorContainer
                            )
                        }
                    }
                }
                Spacer(Modifier.height(8.dp))
                OutlinedButton(
                    onClick = onSignOut,
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("banned_sign_out_button"),
                    border = BorderStroke(1.dp, cs.error)
                ) {
                    Text(s.signOut, color = cs.error, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}
