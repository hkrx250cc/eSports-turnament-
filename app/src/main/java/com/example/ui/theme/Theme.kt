package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val ArenaDarkColorScheme = darkColorScheme(
    primary = BrightJade,
    onPrimary = OnEmeraldDark,
    primaryContainer = DeepRoyalGreen,
    onPrimaryContainer = TextPure,
    secondary = ChampGold,
    onSecondary = OnGoldDark,
    secondaryContainer = GoldSurface,
    onSecondaryContainer = ChampGold,
    tertiary = MintGlow,
    onTertiary = OnEmeraldDark,
    tertiaryContainer = MintSurface,
    onTertiaryContainer = MintGlow,
    background = ArenaDeep,
    onBackground = TextPure,
    surface = SurfaceSlate,
    onSurface = TextPure,
    surfaceVariant = SurfaceElevated,
    onSurfaceVariant = TextSecondary,
    surfaceContainerLowest = ObsidianVoid,
    surfaceContainerLow = ArenaDeep,
    surfaceContainer = SurfaceSlate,
    surfaceContainerHigh = SurfaceElevated,
    surfaceContainerHighest = SurfaceHigh,
    outline = HairlineEmerald,
    outlineVariant = Color(0xFF193D2B),
    error = CrimsonAlert,
    onError = TextPure,
    errorContainer = CrimsonSurface,
    onErrorContainer = CrimsonAlert
)

val ArenaShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Immutable
data class ArenaExtendedColors(
    val voidBg: Color = ObsidianVoid,
    val logoBg: Color = LogoMatchGreen,
    val royalGreen: Color = RoyalEmerald,
    val deepRoyalGreen: Color = DeepRoyalGreen,
    val brightJade: Color = BrightJade,
    val gold: Color = ChampGold,
    val moltenGold: Color = MoltenGold,
    val richBronzeGold: Color = RichBronzeGold,
    val goldSurface: Color = GoldSurface,
    val onGold: Color = OnGoldDark,
    // Keep semantic aliases used across screens mapped strictly to Royal Green / Mint / Gold
    val cyan: Color = MintGlow,
    val cyanSurface: Color = MintSurface,
    val onCyan: Color = OnEmeraldDark,
    val winGreen: Color = EmeraldWin,
    val winSurface: Color = EmeraldSurface,
    val pendingAmber: Color = AmberPending,
    val pendingSurface: Color = AmberSurface,
    val neonPurple: Color = RoyalEmerald,
    val hairline: Color = HairlineEmerald,
    val mutedText: Color = TextMuted,
    val silver: Color = SilverGlow,
    val bronze: Color = BronzeGlow,
    val vaultStart: Color = VaultGreenTop,
    val vaultMid: Color = VaultBlackMid,
    val vaultEnd: Color = VaultGoldBottom
)

val LocalArenaColors = staticCompositionLocalOf { ArenaExtendedColors() }

@Composable
fun ESportsTurnamentTheme(
    content: @Composable () -> Unit
) {
    val extendedColors = ArenaExtendedColors()
    CompositionLocalProvider(LocalArenaColors provides extendedColors) {
        MaterialTheme(
            colorScheme = ArenaDarkColorScheme,
            typography = ArenaTypography,
            shapes = ArenaShapes,
            content = content
        )
    }
}
