package com.example

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.AdminPanelSettings
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.AdminConfig
import com.example.data.CoinRequestType
import com.example.data.TournamentMode
import com.example.data.UiState
import com.example.data.attemptAutoSignIn
import com.example.data.performSafeSignOut
import com.example.i18n.AppLanguage
import com.example.i18n.LanguagePreferences
import com.example.i18n.LocalStrings
import com.example.i18n.stringsFor
import com.example.media.ArenaAudioPrefs
import com.example.media.ArenaHaptics
import com.example.media.ArenaMusicEngine
import com.example.media.ArenaNotificationHelper
import com.example.media.ArenaPreferences
import com.example.ui.components.AppLogoEmblem
import com.example.ui.components.ArenaErrorCard
import com.example.ui.components.ArenaLoadingBox
import com.example.ui.screens.AdminDashboardScreen
import com.example.ui.screens.AdsAndRewardsScreen
import com.example.ui.screens.ApkBuildGuideScreen
import com.example.ui.screens.AudioVibrationSettingsScreen
import com.example.ui.screens.AuthScreen
import com.example.ui.screens.BannedAccountScreen
import com.example.ui.screens.FairPlayScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.LeaderboardScreen
import com.example.ui.screens.MatchHistoryScreen
import com.example.ui.screens.NotificationsScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.ReferralsScreen
import com.example.ui.screens.SplashScreen
import com.example.ui.screens.TournamentDetailScreen
import com.example.ui.screens.TournamentsScreen
import com.example.ui.screens.WalletScreen
import com.example.ui.theme.ESportsTurnamentTheme
import com.example.ui.theme.LocalArenaColors
import com.example.viewmodel.AppViewModel
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private enum class MainTab(
    val routeId: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
) {
    HOME("home", Icons.Filled.Home, Icons.Outlined.Home),
    TOURNAMENTS("tournaments", Icons.Filled.EmojiEvents, Icons.Outlined.EmojiEvents),
    WALLET("wallet", Icons.Filled.AccountBalanceWallet, Icons.Outlined.AccountBalanceWallet),
    PROFILE("profile", Icons.Filled.Person, Icons.Outlined.Person),
    ADMIN("admin", Icons.Filled.AdminPanelSettings, Icons.Outlined.AdminPanelSettings)
}

private sealed interface SubRoute {
    data object None : SubRoute
    data class TournamentDetail(val tournamentId: String) : SubRoute
    data object Leaderboard : SubRoute
    data object Notifications : SubRoute
    data object MatchHistory : SubRoute
    data object FairPlay : SubRoute
    data object ApkGuide : SubRoute
    data object Referrals : SubRoute
    data object AdsAndRewards : SubRoute
    data object SoundSettings : SubRoute
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        )
        setContent {
            ESportsTurnamentTheme {
                AppContent()
            }
        }
    }
}

@Composable
fun AppContent() {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()
    val langPrefs = remember(context) { LanguagePreferences(context.applicationContext) }
    val arenaPrefs = remember(context) { ArenaPreferences(context.applicationContext) }
    val musicEngine = remember { ArenaMusicEngine() }
    val credentialManager = remember(context) { CredentialManager.create(context) }

    val language by langPrefs.languageFlow.collectAsStateWithLifecycle(initialValue = AppLanguage.ENGLISH)
    val audioPrefs by arenaPrefs.prefsFlow.collectAsStateWithLifecycle(initialValue = ArenaAudioPrefs())
    val strings = remember(language) { stringsFor(language) }

    // Create notification channel once
    LaunchedEffect(context) {
        ArenaNotificationHelper.ensureChannel(context.applicationContext)
    }

    // Lifecycle-aware original ambient gaming music synth
    DisposableEffect(lifecycleOwner, musicEngine) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> musicEngine.onForeground()
                Lifecycle.Event.ON_PAUSE -> musicEngine.onBackground()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            musicEngine.release()
        }
    }

    LaunchedEffect(audioPrefs.musicEnabled, audioPrefs.musicVolume, audioPrefs.musicTrack) {
        musicEngine.configure(
            enabled = audioPrefs.musicEnabled,
            volume = audioPrefs.musicVolume,
            track = audioPrefs.musicTrack
        )
    }

    var splashDone by remember { mutableStateOf(false) }
    var autoAuthChecked by remember { mutableStateOf(false) }
    var currentUser by remember { mutableStateOf<FirebaseUser?>(Firebase.auth.currentUser) }
    var requestedAdminAfterLogin by remember { mutableStateOf(false) }

    DisposableEffect(Unit) {
        val listener = FirebaseAuth.AuthStateListener { auth ->
            currentUser = auth.currentUser
        }
        Firebase.auth.addAuthStateListener(listener)
        onDispose { Firebase.auth.removeAuthStateListener(listener) }
    }

    LaunchedEffect(Unit) {
        attemptAutoSignIn(
            context = context,
            credentialManager = credentialManager,
            onAuthSuccess = {
                currentUser = Firebase.auth.currentUser
                autoAuthChecked = true
            },
            onUnauthenticated = { autoAuthChecked = true },
            scope = scope
        )
        delay(1250L)
        splashDone = true
    }

    val toggleLanguage: () -> Unit = {
        val next = if (language == AppLanguage.ENGLISH) AppLanguage.HINDI else AppLanguage.ENGLISH
        scope.launch { langPrefs.setLanguage(next) }
    }

    CompositionLocalProvider(LocalStrings provides strings) {
        val showSplash = !splashDone || !autoAuthChecked
        Crossfade(
            targetState = when {
                showSplash -> "splash"
                currentUser == null -> "auth"
                else -> "main_${currentUser!!.uid}"
            },
            animationSpec = tween(260),
            label = "root_transition"
        ) { target ->
            when {
                target == "splash" -> SplashScreen()
                target == "auth" -> AuthScreen(
                    language = language,
                    onToggleLanguage = toggleLanguage,
                    onAuthSuccess = { wantedAdmin ->
                        requestedAdminAfterLogin = wantedAdmin
                        currentUser = Firebase.auth.currentUser
                    }
                )
                else -> {
                    val user = currentUser
                    if (user != null) {
                        val uid = user.uid
                        val isVerifiedAdmin = AdminConfig.isVerifiedAdminUser(user)
                        // Strict UID keying so switching Google accounts disposes old Firestore listeners cleanly
                        key(uid) {
                            AuthenticatedArenaShell(
                                uid = uid,
                                isVerifiedAdmin = isVerifiedAdmin,
                                initialOpenAdmin = requestedAdminAfterLogin,
                                onAdminRequestConsumed = { requestedAdminAfterLogin = false },
                                language = language,
                                audioPrefs = audioPrefs,
                                arenaPrefs = arenaPrefs,
                                onToggleLanguage = toggleLanguage,
                                onSignOut = {
                                    requestedAdminAfterLogin = false
                                    performSafeSignOut(
                                        credentialManager = credentialManager,
                                        scope = scope,
                                        onSignOutComplete = { currentUser = null }
                                    )
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AuthenticatedArenaShell(
    uid: String,
    isVerifiedAdmin: Boolean,
    initialOpenAdmin: Boolean,
    onAdminRequestConsumed: () -> Unit,
    language: AppLanguage,
    audioPrefs: ArenaAudioPrefs,
    arenaPrefs: ArenaPreferences,
    onToggleLanguage: () -> Unit,
    onSignOut: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s = LocalStrings.current
    val arena = LocalArenaColors.current
    val cs = MaterialTheme.colorScheme

    val vm: AppViewModel = viewModel(
        key = uid,
        factory = AppViewModel.provideFactory(context, uid, isVerifiedAdmin, language.code)
    )

    val profileState by vm.profileState.collectAsStateWithLifecycle()
    val tournamentsState by vm.tournamentsState.collectAsStateWithLifecycle()
    val leaderboardState by vm.leaderboardState.collectAsStateWithLifecycle()
    val announcementsState by vm.announcementsState.collectAsStateWithLifecycle()
    val historyState by vm.historyState.collectAsStateWithLifecycle()
    val transactionsState by vm.transactionsState.collectAsStateWithLifecycle()
    val myCoinRequestsState by vm.myCoinRequestsState.collectAsStateWithLifecycle()
    val notificationsState by vm.notificationsState.collectAsStateWithLifecycle()
    val myReferralsOutState by vm.myReferralsOutState.collectAsStateWithLifecycle()
    val myReferralClaimState by vm.myReferralClaimState.collectAsStateWithLifecycle()
    val myKillRewardsState by vm.myKillRewardsState.collectAsStateWithLifecycle()
    val advertisementsState by vm.advertisementsState.collectAsStateWithLifecycle()
    val appConfig by vm.appConfigState.collectAsStateWithLifecycle()
    val unreadCount by vm.unreadNotificationCount.collectAsStateWithLifecycle()
    val adminUsersState by vm.adminUsersState.collectAsStateWithLifecycle()
    val adminRequestsState by vm.adminCoinRequestsState.collectAsStateWithLifecycle()
    val adminReferralsState by vm.adminReferralsState.collectAsStateWithLifecycle()
    val adminKillRewardsState by vm.adminKillRewardsState.collectAsStateWithLifecycle()
    val adminScheduledNotifsState by vm.adminScheduledNotifsState.collectAsStateWithLifecycle()
    val adminParticipantsState by vm.adminParticipantsState.collectAsStateWithLifecycle()
    val roomSecretState by vm.roomSecretState.collectAsStateWithLifecycle()
    val busyAction by vm.busyAction.collectAsStateWithLifecycle()
    val bootstrapError by vm.bootstrapError.collectAsStateWithLifecycle()

    val snackbarHostState = remember { SnackbarHostState() }
    var lastSnackIsError by remember { mutableStateOf(false) }

    var activeTab by remember {
        mutableStateOf(if (initialOpenAdmin && isVerifiedAdmin) MainTab.ADMIN else MainTab.HOME)
    }
    var subRoute by remember { mutableStateOf<SubRoute>(SubRoute.None) }
    var pendingModeFilter by remember { mutableStateOf<TournamentMode?>(null) }

    // Android 13+ (API 33) runtime notification permission flow
    var hasNotificationPermission by remember(context) {
        mutableStateOf(ArenaNotificationHelper.hasNotificationPermission(context))
    }
    val hasVibrator = remember(context) { ArenaHaptics.hasVibrator(context) }
    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasNotificationPermission = granted || ArenaNotificationHelper.hasNotificationPermission(context)
        if (granted) {
            ArenaHaptics.vibrateSuccess(context, audioPrefs.vibrationEnabled)
            vm.emitMessage(s.alertsEnabledBadge)
        } else {
            vm.emitMessage("System notifications denied. In-app alerts & vibration still work.", isError = false)
        }
    }
    val requestNotificationPermission: () -> Unit = {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            hasNotificationPermission = true
        }
    }

    // Trigger local Android notification + vibration ONLY on newly arriving unread alerts (skip historical ones on launch)
    var notifSnapshotSeeded by remember { mutableStateOf(false) }
    var seenNotifIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    LaunchedEffect(notificationsState, audioPrefs.vibrationEnabled) {
        val list = (notificationsState as? UiState.Success)?.data ?: return@LaunchedEffect
        val currentIds = list.map { it.id }.toSet()
        if (!notifSnapshotSeeded) {
            seenNotifIds = currentIds
            notifSnapshotSeeded = true
        } else {
            val freshUnread = list.filter { !it.readFlag && it.id !in seenNotifIds }
            if (freshUnread.isNotEmpty()) {
                val latest = freshUnread.first()
                ArenaNotificationHelper.showMatchAlert(
                    context = context.applicationContext,
                    notificationId = latest.id.hashCode(),
                    title = latest.title,
                    message = latest.message,
                    vibrateEnabled = audioPrefs.vibrationEnabled
                )
            }
            seenNotifIds = seenNotifIds + currentIds
        }
    }

    // Notify if a non-admin tried to sign in through the Admin tab
    LaunchedEffect(initialOpenAdmin, isVerifiedAdmin) {
        if (initialOpenAdmin) {
            if (isVerifiedAdmin) {
                activeTab = MainTab.ADMIN
            } else {
                vm.emitMessage(s.adminDeniedMsg, isError = true)
            }
            onAdminRequestConsumed()
        }
    }

    LaunchedEffect(vm) {
        vm.snackbarEvents.collect { evt ->
            lastSnackIsError = evt.isError
            snackbarHostState.showSnackbar(
                message = evt.message,
                duration = SnackbarDuration.Short
            )
        }
    }

    // Back press on non-Home root tabs returns smoothly to Home
    BackHandler(enabled = subRoute == SubRoute.None && activeTab != MainTab.HOME) {
        activeTab = MainTab.HOME
    }

    val profile = (profileState as? UiState.Success)?.data
    if (profile != null && profile.hasBannedStatus() && !isVerifiedAdmin) {
        BannedAccountScreen(banReason = profile.banReason, onSignOut = onSignOut)
        return
    }

    val navTabs = remember(isVerifiedAdmin) {
        if (isVerifiedAdmin) {
            listOf(MainTab.HOME, MainTab.TOURNAMENTS, MainTab.WALLET, MainTab.PROFILE, MainTab.ADMIN)
        } else {
            listOf(MainTab.HOME, MainTab.TOURNAMENTS, MainTab.WALLET, MainTab.PROFILE)
        }
    }

    val labelForTab: (MainTab) -> String = { tab ->
        when (tab) {
            MainTab.HOME -> s.navHome
            MainTab.TOURNAMENTS -> s.navTournaments
            MainTab.WALLET -> s.navWallet
            MainTab.PROFILE -> s.navProfile
            MainTab.ADMIN -> s.navAdmin
        }
    }

    val toggleAndSyncLanguage: () -> Unit = {
        val nextCode = if (language == AppLanguage.ENGLISH) "hi" else "en"
        onToggleLanguage()
        vm.syncLanguage(nextCode)
    }

    val quickToggleMusic: () -> Unit = {
        val next = !audioPrefs.musicEnabled
        ArenaHaptics.vibrateSoftTap(context, audioPrefs.vibrationEnabled)
        scope.launch { arenaPrefs.setMusicEnabled(next) }
        vm.emitMessage(if (next) "${s.bgMusicLabel}: ON" else "${s.bgMusicLabel}: OFF")
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
    ) {
        val useRail = maxWidth >= 720.dp

        val mainContent: @Composable (Modifier) -> Unit = { contentMod ->
            Box(modifier = contentMod.fillMaxSize()) {
                when (val route = subRoute) {
                    is SubRoute.TournamentDetail -> {
                        val list = (tournamentsState as? UiState.Success)?.data.orEmpty()
                        val target = list.firstOrNull { it.id == route.tournamentId }
                        if (target != null) {
                            TournamentDetailScreen(
                                tournament = target,
                                profile = profile,
                                currentUserId = uid,
                                isVerifiedAdmin = isVerifiedAdmin,
                                language = language,
                                roomSecretState = roomSecretState,
                                busyAction = busyAction,
                                onBack = {
                                    vm.clearRoomSecret()
                                    subRoute = SubRoute.None
                                },
                                onRefreshRoomSecret = { vm.loadRoomSecret(target) },
                                onCopyMessage = { vm.emitMessage(it) },
                                onRemindMe = { t, formattedTime ->
                                    if (!hasNotificationPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                        requestNotificationPermission()
                                    }
                                    vm.savePlayerMatchReminder(t, formattedTime, s.reminderSavedMsg) {
                                        ArenaNotificationHelper.showMatchAlert(
                                            context = context.applicationContext,
                                            notificationId = ("rem_${t.id}").hashCode(),
                                            title = "Reminder Set: ${t.title}",
                                            message = "Starts at $formattedTime. Check protected Room ID & Password inside the match screen.",
                                            vibrateEnabled = audioPrefs.vibrationEnabled
                                        )
                                    }
                                },
                                onJoinConfirm = { ign, ffUid, pIgn, pUid, onDone ->
                                    vm.joinTournament(
                                        tournament = target,
                                        ign = ign,
                                        ffUid = ffUid,
                                        partnerName = pIgn,
                                        partnerUid = pUid,
                                        insufficientCoinsMsg = s.insufficientCoins,
                                        successMsg = s.joinSuccess,
                                        onJoined = {
                                            ArenaHaptics.vibrateSuccess(context, audioPrefs.vibrationEnabled)
                                            onDone()
                                        }
                                    )
                                }
                            )
                        } else {
                            ArenaLoadingBox(label = s.loadingArena, modifier = Modifier.align(Alignment.Center))
                        }
                    }

                    SubRoute.Leaderboard -> LeaderboardScreen(
                        leaderboardState = leaderboardState,
                        currentUserId = uid,
                        onBack = { subRoute = SubRoute.None }
                    )

                    SubRoute.Notifications -> NotificationsScreen(
                        language = language,
                        announcementsState = announcementsState,
                        notificationsState = notificationsState,
                        onMarkRead = { vm.markNotificationRead(it) },
                        onMarkAllRead = { vm.markAllNotificationsRead() },
                        hasNotificationPermission = hasNotificationPermission,
                        onRequestNotificationPermission = requestNotificationPermission,
                        onBack = { subRoute = SubRoute.None }
                    )

                    SubRoute.MatchHistory -> MatchHistoryScreen(
                        historyState = historyState,
                        onBack = { subRoute = SubRoute.None }
                    )

                    SubRoute.FairPlay -> FairPlayScreen(
                        language = language,
                        onBack = { subRoute = SubRoute.None }
                    )

                    SubRoute.ApkGuide -> ApkBuildGuideScreen(
                        language = language,
                        completedChecklistIds = audioPrefs.completedChecklistIds,
                        onToggleChecklistItem = { id ->
                            ArenaHaptics.vibrateSoftTap(context, audioPrefs.vibrationEnabled)
                            scope.launch { arenaPrefs.toggleChecklistItem(id) }
                        },
                        onCopied = { vm.emitMessage(it) },
                        onBack = { subRoute = SubRoute.None }
                    )

                    SubRoute.Referrals -> ReferralsScreen(
                        profile = profile,
                        referralsOutState = myReferralsOutState,
                        myClaimState = myReferralClaimState,
                        busyAction = busyAction,
                        onBack = { subRoute = SubRoute.None },
                        onCopyMessage = { vm.emitMessage(it) },
                        onSubmitReferralCode = { code, onDone ->
                            vm.submitReferralCode(
                                code = code,
                                myIgn = profile?.inGameName?.ifBlank { profile.displayName } ?: "PLAYER",
                                onDone = {
                                    ArenaHaptics.vibrateSuccess(context, audioPrefs.vibrationEnabled)
                                    onDone()
                                }
                            )
                        }
                    )

                    SubRoute.AdsAndRewards -> AdsAndRewardsScreen(
                        language = language,
                        appConfig = appConfig,
                        advertisementsState = advertisementsState,
                        busyAction = busyAction,
                        onBack = { subRoute = SubRoute.None },
                        onSubmitAdDemoRequest = { ad ->
                            vm.submitDemoCoinRequest(
                                type = CoinRequestType.DEMO_ADD,
                                amountCoins = ad.rewardCoins.coerceAtLeast(5L),
                                ign = profile?.inGameName?.ifBlank { profile.displayName } ?: "PLAYER",
                                upiPreview = null,
                                note = "Optional ad preview request (pending admin review): ${ad.title}",
                                successMsg = s.requestSubmittedNote,
                                onDone = {
                                    ArenaHaptics.vibrateNotification(context, audioPrefs.vibrationEnabled)
                                }
                            )
                        }
                    )

                    SubRoute.SoundSettings -> AudioVibrationSettingsScreen(
                        language = language,
                        audioPrefs = audioPrefs,
                        appConfig = appConfig,
                        hasVibrator = hasVibrator,
                        hasNotificationPermission = hasNotificationPermission,
                        onBack = { subRoute = SubRoute.None },
                        onToggleMusic = { enabled ->
                            scope.launch { arenaPrefs.setMusicEnabled(enabled) }
                        },
                        onSelectTrack = { track ->
                            scope.launch { arenaPrefs.setMusicTrack(track) }
                        },
                        onVolumeChange = { vol ->
                            scope.launch { arenaPrefs.setMusicVolume(vol) }
                        },
                        onToggleVibration = { enabled ->
                            scope.launch { arenaPrefs.setVibrationEnabled(enabled) }
                        },
                        onTestVibration = {
                            if (hasVibrator) {
                                ArenaHaptics.vibrateNotification(context, true)
                                vm.emitMessage("Vibration alert tested!")
                            } else {
                                vm.emitMessage("This device/emulator does not report a vibration motor.")
                            }
                        },
                        onRequestNotificationPermission = requestNotificationPermission
                    )

                    SubRoute.None -> {
                        if (bootstrapError != null && profile == null) {
                            Box(Modifier.fillMaxSize().padding(20.dp), contentAlignment = Alignment.Center) {
                                ArenaErrorCard(
                                    message = bootstrapError!!,
                                    onRetry = { vm.bootstrapProfile(language.code) }
                                )
                            }
                        } else {
                            when (activeTab) {
                                MainTab.HOME -> HomeScreen(
                                    profile = profile,
                                    currentUserId = uid,
                                    isVerifiedAdmin = isVerifiedAdmin,
                                    language = language,
                                    unreadCount = unreadCount,
                                    musicEnabled = audioPrefs.musicEnabled,
                                    appConfig = appConfig,
                                    advertisementsState = advertisementsState,
                                    tournamentsState = tournamentsState,
                                    announcementsState = announcementsState,
                                    onToggleMusic = quickToggleMusic,
                                    onToggleLanguage = toggleAndSyncLanguage,
                                    onOpenWallet = { activeTab = MainTab.WALLET },
                                    onOpenNotifications = { subRoute = SubRoute.Notifications },
                                    onBrowseTournaments = { mode ->
                                        pendingModeFilter = mode
                                        activeTab = MainTab.TOURNAMENTS
                                    },
                                    onOpenTournamentDetail = { t ->
                                        subRoute = SubRoute.TournamentDetail(t.id)
                                    },
                                    onOpenReferrals = { subRoute = SubRoute.Referrals },
                                    onOpenAds = { subRoute = SubRoute.AdsAndRewards },
                                    onOpenLeaderboard = { subRoute = SubRoute.Leaderboard },
                                    onOpenFairPlay = { subRoute = SubRoute.FairPlay },
                                    onOpenApkGuide = { subRoute = SubRoute.ApkGuide },
                                    onOpenAdmin = { if (isVerifiedAdmin) activeTab = MainTab.ADMIN }
                                )

                                MainTab.TOURNAMENTS -> TournamentsScreen(
                                    tournamentsState = tournamentsState,
                                    currentUserId = uid,
                                    isVerifiedAdmin = isVerifiedAdmin,
                                    language = language,
                                    initialModeFilter = pendingModeFilter,
                                    onModeFilterConsumed = { pendingModeFilter = null },
                                    onOpenDetail = { t -> subRoute = SubRoute.TournamentDetail(t.id) },
                                    onOpenAdmin = { if (isVerifiedAdmin) activeTab = MainTab.ADMIN },
                                    onInfoMessage = { vm.emitMessage(it) }
                                )

                                MainTab.WALLET -> WalletScreen(
                                    profile = profile,
                                    isVerifiedAdmin = isVerifiedAdmin,
                                    requestsState = myCoinRequestsState,
                                    transactionsState = transactionsState,
                                    killRewardsState = myKillRewardsState,
                                    busyAction = busyAction,
                                    onSubmitDemoRequest = { type, amount, upi, note, onDone ->
                                        vm.submitDemoCoinRequest(
                                            type = type,
                                            amountCoins = amount,
                                            ign = profile?.inGameName ?: "PLAYER",
                                            upiPreview = upi,
                                            note = note,
                                            successMsg = s.requestSubmittedNote,
                                            onDone = onDone
                                        )
                                    }
                                )

                                MainTab.PROFILE -> ProfileScreen(
                                    profile = profile,
                                    isVerifiedAdmin = isVerifiedAdmin,
                                    language = language,
                                    unreadCount = unreadCount,
                                    busyAction = busyAction,
                                    onToggleLanguage = toggleAndSyncLanguage,
                                    onSaveProfile = { dName, ign, ffUid, avatarIdx, upi, onDone ->
                                        vm.updateProfile(
                                            displayName = dName,
                                            ign = ign,
                                            ffUid = ffUid,
                                            avatarIndex = avatarIdx,
                                            upiPreview = upi,
                                            langCode = language.code,
                                            successMsg = s.profileUpdated,
                                            onDone = onDone
                                        )
                                    },
                                    onRequestUidVerify = { ffUid ->
                                        vm.requestUidVerification(ffUid, s.uidVerifyRequestedMsg)
                                    },
                                    onCopyMessage = { vm.emitMessage(it) },
                                    onOpenReferrals = { subRoute = SubRoute.Referrals },
                                    onOpenSoundSettings = { subRoute = SubRoute.SoundSettings },
                                    onOpenAds = { subRoute = SubRoute.AdsAndRewards },
                                    onOpenHistory = { subRoute = SubRoute.MatchHistory },
                                    onOpenLeaderboard = { subRoute = SubRoute.Leaderboard },
                                    onOpenNotifications = { subRoute = SubRoute.Notifications },
                                    onOpenFairPlay = { subRoute = SubRoute.FairPlay },
                                    onOpenApkGuide = { subRoute = SubRoute.ApkGuide },
                                    onOpenAdmin = { if (isVerifiedAdmin) activeTab = MainTab.ADMIN },
                                    onSignOut = onSignOut
                                )

                                MainTab.ADMIN -> AdminDashboardScreen(
                                    isVerifiedAdmin = isVerifiedAdmin,
                                    adminProfile = profile,
                                    language = language,
                                    tournamentsState = tournamentsState,
                                    usersState = adminUsersState,
                                    requestsState = adminRequestsState,
                                    referralsState = adminReferralsState,
                                    killRewardsState = adminKillRewardsState,
                                    advertisementsState = advertisementsState,
                                    scheduledNotifsState = adminScheduledNotifsState,
                                    announcementsState = announcementsState,
                                    appConfig = appConfig,
                                    participantsState = adminParticipantsState,
                                    roomSecretState = roomSecretState,
                                    busyAction = busyAction,
                                    onSeedStarter = { vm.seedStarterTournaments() },
                                    onSaveTournament = { draft, onDone -> vm.saveTournament(draft, onDone) },
                                    onDeleteTournament = { vm.deleteTournament(it) },
                                    onLoadRoomSecret = { vm.loadRoomSecret(it) },
                                    onSaveRoomSecret = { tId, rId, rPass, srv, notes, notifyParticipants, onDone ->
                                        vm.saveRoomSecret(tId, rId, rPass, srv, notes, notifyParticipants, onDone)
                                    },
                                    onSelectTournamentParticipants = { vm.selectAdminTournamentForParticipants(it) },
                                    onSaveMatchResult = { tId, pUid, kills, rank, prize, st, comp, onDone ->
                                        vm.recordMatchResult(tId, pUid, kills, rank, prize, st, comp, onDone)
                                    },
                                    onAwardKillReward = { tId, pUid, kills, perKill, note ->
                                        vm.verifyAndAwardKillReward(tId, pUid, kills, perKill, note)
                                    },
                                    onVerifyPlayerUid = { targetUid, ign, ffUid, status, note, onDone ->
                                        vm.verifyPlayerUid(targetUid, ign, ffUid, status, note, onDone)
                                    },
                                    onAdjustUserCoins = { targetUid, delta, reason, onDone ->
                                        vm.adjustUserCoins(targetUid, delta, reason, onDone)
                                    },
                                    onSetUserBan = { targetUid, ban, reason, onDone ->
                                        vm.setUserBanStatus(targetUid, ban, reason, onDone)
                                    },
                                    onReviewReferral = { refUid, approve, note, onDone ->
                                        vm.reviewReferral(refUid, approve, note, onDone)
                                    },
                                    onReviewRequest = { rId, approve, note, onDone ->
                                        vm.reviewCoinRequest(rId, approve, note, onDone)
                                    },
                                    onSaveAdvertisement = { draft, onDone -> vm.saveAdvertisement(draft, onDone) },
                                    onToggleAdvertisement = { adId, active -> vm.toggleAdvertisement(adId, active) },
                                    onDeleteAdvertisement = { vm.deleteAdvertisement(it) },
                                    onSaveAppConfig = { vm.saveAppConfig(it) },
                                    onScheduleMatchNotification = { t, title, msg, schedAt, dispatchNow, onDone ->
                                        vm.scheduleOrDispatchMatchNotification(t, title, msg, schedAt, dispatchNow, onDone)
                                    },
                                    onDispatchScheduledNotification = { item, pUids ->
                                        vm.dispatchExistingScheduledNotification(item, pUids)
                                    },
                                    onPostAnnouncement = { title, titleHi, msg, msgHi, cat, high, onDone ->
                                        vm.postAnnouncement(title, titleHi, msg, msgHi, cat, high, onDone)
                                    },
                                    onDeleteAnnouncement = { vm.deleteAnnouncement(it) }
                                )
                            }
                        }
                    }
                }
            }
        }

        Scaffold(
            containerColor = cs.background,
            contentWindowInsets = WindowInsets.safeDrawing,
            snackbarHost = {
                SnackbarHost(snackbarHostState) { data ->
                    Snackbar(
                        snackbarData = data,
                        shape = RoundedCornerShape(14.dp),
                        containerColor = if (lastSnackIsError) cs.errorContainer else cs.surfaceContainerHighest,
                        contentColor = if (lastSnackIsError) cs.error else arena.gold
                    )
                }
            },
            bottomBar = {
                if (!useRail && subRoute == SubRoute.None) {
                    NavigationBar(
                        containerColor = cs.surfaceVariant,
                        tonalElevation = 6.dp,
                        windowInsets = WindowInsets.navigationBars
                    ) {
                        navTabs.forEach { tab ->
                            val selected = activeTab == tab
                            val isGold = tab == MainTab.ADMIN
                            NavigationBarItem(
                                selected = selected,
                                onClick = { activeTab = tab },
                                modifier = Modifier.testTag("nav_${tab.routeId}"),
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = labelForTab(tab)
                                    )
                                },
                                label = {
                                    Text(
                                        text = labelForTab(tab),
                                        style = MaterialTheme.typography.labelSmall,
                                        maxLines = 1
                                    )
                                },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = if (isGold) arena.onGold else arena.voidBg,
                                    selectedTextColor = if (isGold) arena.gold else arena.brightJade,
                                    indicatorColor = if (isGold) arena.gold else arena.royalGreen,
                                    unselectedIconColor = arena.mutedText,
                                    unselectedTextColor = arena.mutedText
                                )
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            if (useRail) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    NavigationRail(
                        containerColor = cs.surfaceVariant,
                        modifier = Modifier.fillMaxHeight().statusBarsPadding(),
                        header = {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(vertical = 12.dp)
                            ) {
                                AppLogoEmblem(size = 44.dp)
                                Spacer(Modifier.height(6.dp))
                            }
                        }
                    ) {
                        navTabs.forEach { tab ->
                            val selected = activeTab == tab && subRoute == SubRoute.None
                            val isGold = tab == MainTab.ADMIN
                            NavigationRailItem(
                                selected = selected,
                                onClick = {
                                    subRoute = SubRoute.None
                                    activeTab = tab
                                },
                                modifier = Modifier.testTag("rail_${tab.routeId}"),
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = labelForTab(tab)
                                    )
                                },
                                label = { Text(labelForTab(tab), style = MaterialTheme.typography.labelSmall) },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = if (isGold) arena.onGold else arena.voidBg,
                                    selectedTextColor = if (isGold) arena.gold else arena.brightJade,
                                    indicatorColor = if (isGold) arena.gold else arena.royalGreen,
                                    unselectedIconColor = arena.mutedText,
                                    unselectedTextColor = arena.mutedText
                                )
                            )
                        }
                    }
                    mainContent(Modifier.weight(1f))
                }
            } else {
                mainContent(Modifier.padding(innerPadding))
            }
        }
    }
}
