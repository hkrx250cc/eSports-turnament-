package com.example.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.MusicOff
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material.icons.filled.RocketLaunch
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Whatshot
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.data.BannerType
import com.example.data.TournamentStatus
import com.example.data.UidVerificationStatus
import com.example.i18n.AppLanguage
import com.example.i18n.LocalStrings
import com.example.ui.theme.LocalArenaColors
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

fun formatCoins(value: Long): String =
    NumberFormat.getNumberInstance(Locale.US).format(value)

fun formatScheduledTime(millis: Long): String {
    if (millis <= 0L) return "TBA"
    return SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()).format(Date(millis))
}

fun formatShortDate(millis: Long?): String {
    if (millis == null || millis <= 0L) return "Just now"
    return SimpleDateFormat("dd MMM • hh:mm a", Locale.getDefault()).format(Date(millis))
}

data class AvatarEmblem(
    val icon: ImageVector,
    val label: String,
    val startColor: Color,
    val endColor: Color
)

@Composable
fun avatarEmblems(): List<AvatarEmblem> {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    return listOf(
        AvatarEmblem(Icons.Filled.SportsEsports, "Royal Pad", arena.royalGreen, arena.deepRoyalGreen),
        AvatarEmblem(Icons.Filled.EmojiEvents, "Gold Crown", arena.moltenGold, Color(0xFF5A3700)),
        AvatarEmblem(Icons.Filled.Bolt, "Jade Volt", arena.brightJade, Color(0xFF064028)),
        AvatarEmblem(Icons.Filled.LocalFireDepartment, "Blaze", cs.error, Color(0xFF6B102E)),
        AvatarEmblem(Icons.Filled.MilitaryTech, "Ace", arena.gold, arena.deepRoyalGreen),
        AvatarEmblem(Icons.Filled.Whatshot, "Amber Fury", arena.pendingAmber, Color(0xFF5B2C00)),
        AvatarEmblem(Icons.Filled.RocketLaunch, "Mint Nova", arena.cyan, arena.royalGreen),
        AvatarEmblem(Icons.Filled.Psychology, "Tactician", arena.winGreen, Color(0xFF053320))
    )
}

@Composable
fun PlayerAvatar(
    avatarIndex: Long,
    photoUrl: String?,
    size: Dp = 48.dp,
    borderColor: Color = LocalArenaColors.current.gold,
    preferEmblem: Boolean = false
) {
    val emblems = avatarEmblems()
    val emblem = emblems[(avatarIndex.toInt().coerceAtLeast(0)) % emblems.size]
    Box(
        modifier = Modifier
            .size(size)
            .clip(CircleShape)
            .background(Brush.linearGradient(listOf(emblem.startColor, emblem.endColor)))
            .border(2.dp, borderColor, CircleShape),
        contentAlignment = Alignment.Center
    ) {
        if (!preferEmblem && !photoUrl.isNullOrBlank()) {
            AsyncImage(
                model = photoUrl,
                contentDescription = stringResource(R.string.cd_player_avatar),
                modifier = Modifier.fillMaxSize().clip(CircleShape),
                contentScale = ContentScale.Crop
            )
        } else {
            Icon(
                imageVector = emblem.icon,
                contentDescription = stringResource(R.string.cd_player_avatar),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(size * 0.54f)
            )
        }
    }
}

@Composable
fun AppLogoEmblem(
    size: Dp = 64.dp,
    modifier: Modifier = Modifier,
    glowBorder: Boolean = true
) {
    val arena = LocalArenaColors.current
    Box(
        modifier = modifier
            .size(size)
            .clip(RoundedCornerShape(size * 0.24f))
            .background(arena.logoBg)
            .then(
                if (glowBorder) Modifier.border(
                    width = 1.5.dp,
                    brush = Brush.linearGradient(listOf(arena.gold, arena.royalGreen, arena.brightJade)),
                    shape = RoundedCornerShape(size * 0.24f)
                ) else Modifier
            ),
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(R.drawable.img_royal_logo_1796469861869),
            contentDescription = stringResource(R.string.cd_app_logo),
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
    }
}

@Composable
fun TournamentBannerImage(
    bannerType: BannerType,
    modifier: Modifier = Modifier
) {
    val resId = when (bannerType) {
        BannerType.ARENA -> R.drawable.img_royal_hero_1796469863701
        BannerType.DUEL_1V1 -> R.drawable.img_royal_1v1_1796469888872
        BannerType.DUO_2V2 -> R.drawable.img_royal_duel_1796469864234
    }
    Image(
        painter = painterResource(resId),
        contentDescription = stringResource(R.string.cd_tournament_banner),
        contentScale = ContentScale.Crop,
        modifier = modifier
    )
}

@Composable
fun DemoCoinPill(
    coins: Long,
    onClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    val s = LocalStrings.current
    Surface(
        modifier = modifier
            .defaultMinSize(minHeight = 40.dp)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(20.dp),
        color = arena.goldSurface,
        border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.7f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(
                imageVector = Icons.Filled.MonetizationOn,
                contentDescription = stringResource(R.string.cd_demo_coin),
                tint = arena.gold,
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = formatCoins(coins),
                style = MaterialTheme.typography.labelLarge,
                color = arena.gold
            )
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .background(arena.gold.copy(alpha = 0.22f))
                    .padding(horizontal = 5.dp, vertical = 1.dp)
            ) {
                Text(
                    text = s.demoTag,
                    style = MaterialTheme.typography.labelSmall,
                    color = arena.gold
                )
            }
        }
    }
}

@Composable
fun LanguageTogglePill(
    language: AppLanguage,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    Surface(
        onClick = onToggle,
        modifier = modifier
            .defaultMinSize(minWidth = 48.dp, minHeight = 40.dp)
            .testTag("language_toggle_button"),
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surfaceVariant,
        border = BorderStroke(1.dp, arena.hairline)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(
                text = "EN",
                style = MaterialTheme.typography.labelSmall,
                color = if (language == AppLanguage.ENGLISH) arena.cyan else arena.mutedText
            )
            Text(
                text = "|",
                style = MaterialTheme.typography.labelSmall,
                color = arena.hairline
            )
            Text(
                text = "हिं",
                style = MaterialTheme.typography.labelSmall,
                color = if (language == AppLanguage.HINDI) arena.gold else arena.mutedText
            )
        }
    }
}

@Composable
fun ArenaBadge(
    text: String,
    containerColor: Color,
    contentColor: Color,
    borderColor: Color = contentColor.copy(alpha = 0.45f),
    icon: ImageVector? = null,
    pulsing: Boolean = false
) {
    val alpha = if (pulsing) {
        val transition = rememberInfiniteTransition(label = "live_pulse")
        val a by transition.animateFloat(
            initialValue = 0.55f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(
                animation = tween(750, easing = FastOutSlowInEasing),
                repeatMode = RepeatMode.Reverse
            ),
            label = "pulse_alpha"
        )
        a
    } else 1f

    Surface(
        shape = RoundedCornerShape(8.dp),
        color = containerColor,
        border = BorderStroke(1.dp, borderColor.copy(alpha = alpha))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            if (pulsing) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(contentColor.copy(alpha = alpha))
                )
            } else if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = contentColor,
                    modifier = Modifier.size(12.dp)
                )
            }
            Text(
                text = text,
                style = MaterialTheme.typography.labelSmall,
                color = contentColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun TournamentStatusBadge(status: TournamentStatus) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    when (status) {
        TournamentStatus.LIVE -> ArenaBadge(
            text = s.statusLive,
            containerColor = cs.errorContainer,
            contentColor = cs.error,
            pulsing = true
        )
        TournamentStatus.UPCOMING -> ArenaBadge(
            text = s.statusUpcoming,
            containerColor = arena.cyanSurface,
            contentColor = arena.cyan
        )
        TournamentStatus.COMPLETED -> ArenaBadge(
            text = s.statusCompleted,
            containerColor = arena.goldSurface,
            contentColor = arena.gold,
            icon = Icons.Filled.Star
        )
        TournamentStatus.CANCELLED -> ArenaBadge(
            text = s.statusCancelled,
            containerColor = cs.surfaceVariant,
            contentColor = arena.mutedText
        )
    }
}

@Composable
fun ArenaCard(
    modifier: Modifier = Modifier,
    borderBrush: Brush? = null,
    borderColor: Color = LocalArenaColors.current.hairline.copy(alpha = 0.7f),
    containerColor: Color = MaterialTheme.colorScheme.surface,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val shape = RoundedCornerShape(18.dp)
    val border = if (borderBrush != null) {
        BorderStroke(1.2.dp, borderBrush)
    } else {
        BorderStroke(1.dp, borderColor)
    }
    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = modifier,
            shape = shape,
            color = containerColor,
            border = border,
            tonalElevation = 2.dp
        ) {
            content()
        }
    } else {
        Surface(
            modifier = modifier,
            shape = shape,
            color = containerColor,
            border = border,
            tonalElevation = 2.dp
        ) {
            content()
        }
    }
}

@Composable
fun DemoDisclaimerBanner(
    title: String,
    body: String,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        color = arena.goldSurface.copy(alpha = 0.75f),
        border = BorderStroke(1.dp, arena.gold.copy(alpha = 0.45f))
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.Top
        ) {
            Icon(
                imageVector = Icons.Filled.Info,
                contentDescription = null,
                tint = arena.gold,
                modifier = Modifier.size(20.dp).padding(top = 2.dp)
            )
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.labelMedium,
                    color = arena.gold,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = body,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
fun FairPlayMiniStrip(
    text: String,
    onClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(12.dp),
        color = arena.winSurface.copy(alpha = 0.65f),
        border = BorderStroke(1.dp, arena.winGreen.copy(alpha = 0.4f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Filled.GppGood,
                contentDescription = null,
                tint = arena.winGreen,
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = text,
                style = MaterialTheme.typography.bodySmall,
                color = arena.winGreen,
                fontWeight = FontWeight.Medium,
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
fun SubScreenTopBar(
    title: String,
    subtitle: String? = null,
    onBack: () -> Unit,
    trailing: @Composable () -> Unit = {}
) {
    val arena = LocalArenaColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        IconButton(
            onClick = onBack,
            modifier = Modifier.size(48.dp).testTag("back_button")
        ) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(R.string.cd_back_navigation),
                tint = MaterialTheme.colorScheme.onBackground
            )
        }
        Column(modifier = Modifier.weight(1f).padding(horizontal = 4.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = arena.mutedText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        trailing()
    }
}

@Composable
fun EmptyArenaState(
    icon: ImageVector,
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    ArenaCard(modifier = modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(58.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.surfaceVariant),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = arena.neonPurple,
                    modifier = Modifier.size(28.dp)
                )
            }
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground,
                textAlign = TextAlign.Center
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(4.dp))
                GoldActionButton(text = actionLabel, onClick = onAction)
            }
        }
    }
}

@Composable
fun ArenaLoadingBox(
    label: String? = null,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    Column(
        modifier = modifier.fillMaxWidth().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        CircularProgressIndicator(
            color = arena.gold,
            trackColor = MaterialTheme.colorScheme.surfaceVariant,
            strokeWidth = 3.dp,
            modifier = Modifier.size(34.dp)
        )
        if (label != null) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = arena.mutedText
            )
        }
    }
}

@Composable
fun ArenaErrorCard(
    message: String,
    onRetry: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val s = LocalStrings.current
    val cs = MaterialTheme.colorScheme
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = cs.errorContainer.copy(alpha = 0.85f),
        border = BorderStroke(1.dp, cs.error.copy(alpha = 0.6f))
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(Icons.Filled.Security, contentDescription = null, tint = cs.error)
                Text(
                    text = message,
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onErrorContainer,
                    modifier = Modifier.weight(1f)
                )
            }
            if (onRetry != null) {
                Button(
                    onClick = onRetry,
                    colors = ButtonDefaults.buttonColors(containerColor = cs.error),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp)
                ) {
                    Text(s.retry, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
fun GoldActionButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    icon: ImageVector? = null
) {
    val arena = LocalArenaColors.current
    Button(
        onClick = onClick,
        enabled = enabled && !loading,
        modifier = modifier.defaultMinSize(minHeight = 48.dp),
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = arena.gold,
            contentColor = arena.onGold,
            disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
            disabledContentColor = arena.mutedText
        ),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 12.dp)
    ) {
        if (loading) {
            CircularProgressIndicator(
                modifier = Modifier.size(20.dp),
                color = arena.onGold,
                strokeWidth = 2.dp
            )
            Spacer(Modifier.width(8.dp))
        } else if (icon != null) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text = text, style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
fun NeonSectionHeader(
    title: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .width(4.dp)
                    .height(18.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(Brush.verticalGradient(listOf(arena.gold, arena.neonPurple)))
            )
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onBackground
            )
        }
        if (actionLabel != null && onAction != null) {
            Text(
                text = actionLabel,
                style = MaterialTheme.typography.labelLarge,
                color = arena.cyan,
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .clickable(onClick = onAction)
                    .padding(horizontal = 8.dp, vertical = 6.dp)
            )
        }
    }
}

@Composable
fun UidStatusBadge(status: UidVerificationStatus) {
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    when (status) {
        UidVerificationStatus.VERIFIED -> ArenaBadge(
            text = s.uidVerified,
            containerColor = arena.winSurface,
            contentColor = arena.winGreen,
            icon = Icons.Filled.Verified
        )
        UidVerificationStatus.PENDING -> ArenaBadge(
            text = s.uidPending,
            containerColor = arena.goldSurface,
            contentColor = arena.pendingAmber,
            icon = Icons.Filled.Info
        )
        UidVerificationStatus.REJECTED -> ArenaBadge(
            text = s.uidRejected,
            containerColor = cs.errorContainer,
            contentColor = cs.error,
            icon = Icons.Filled.Warning
        )
        UidVerificationStatus.UNVERIFIED -> ArenaBadge(
            text = s.uidUnverified,
            containerColor = cs.surfaceVariant,
            contentColor = arena.mutedText
        )
    }
}

@Composable
fun MusicQuickToggleButton(
    musicEnabled: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier
) {
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme
    Surface(
        onClick = onToggle,
        modifier = modifier
            .size(40.dp)
            .testTag("music_quick_toggle_button"),
        shape = CircleShape,
        color = if (musicEnabled) arena.winSurface else cs.surfaceVariant,
        border = BorderStroke(1.dp, if (musicEnabled) arena.royalGreen else arena.hairline)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = if (musicEnabled) Icons.Filled.MusicNote else Icons.Filled.MusicOff,
                contentDescription = stringResource(R.string.cd_music_toggle),
                tint = if (musicEnabled) arena.brightJade else arena.mutedText,
                modifier = Modifier.size(19.dp)
            )
        }
    }
}

