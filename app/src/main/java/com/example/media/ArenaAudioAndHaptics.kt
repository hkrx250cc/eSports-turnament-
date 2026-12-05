package com.example.media

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.sin
import kotlin.math.tanh

private val Context.arenaMediaDataStore by preferencesDataStore(name = "esports_turnament_media_prefs")

enum class MusicTrackMode(val wire: String, val labelEn: String, val labelHi: String) {
    ROYAL_SYNTH("ROYAL_SYNTH", "Royal Arena Synth", "रॉयल एरीना सिंथ"),
    BATTLE_PULSE("BATTLE_PULSE", "Clash Battle Pulse", "क्लैश बैटल पल्स"),
    SILENT("SILENT", "Silent Mode", "साइलेंट मोड");

    companion object {
        fun fromWire(raw: String?): MusicTrackMode =
            entries.firstOrNull { it.wire.equals(raw, ignoreCase = true) } ?: ROYAL_SYNTH
    }
}

data class ArenaAudioPrefs(
    val musicEnabled: Boolean = false,
    val musicVolume: Float = 0.45f,
    val musicTrack: MusicTrackMode = MusicTrackMode.ROYAL_SYNTH,
    val vibrationEnabled: Boolean = true,
    val completedChecklistIds: Set<String> = emptySet()
)

class ArenaPreferences(private val context: Context) {
    private val keyMusicEnabled = booleanPreferencesKey("music_enabled")
    private val keyMusicVolume = floatPreferencesKey("music_volume")
    private val keyMusicTrack = stringPreferencesKey("music_track")
    private val keyVibrationEnabled = booleanPreferencesKey("vibration_enabled")
    private val keyChecklistCsv = stringPreferencesKey("play_checklist_csv")

    val prefsFlow: Flow<ArenaAudioPrefs> = context.arenaMediaDataStore.data.map { prefs ->
        val rawCsv = prefs[keyChecklistCsv].orEmpty()
        val ids = if (rawCsv.isBlank()) {
            emptySet()
        } else {
            rawCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }.toSet()
        }
        ArenaAudioPrefs(
            musicEnabled = prefs[keyMusicEnabled] ?: false,
            musicVolume = (prefs[keyMusicVolume] ?: 0.45f).coerceIn(0.05f, 1.0f),
            musicTrack = MusicTrackMode.fromWire(prefs[keyMusicTrack]),
            vibrationEnabled = prefs[keyVibrationEnabled] ?: true,
            completedChecklistIds = ids
        )
    }

    suspend fun setMusicEnabled(enabled: Boolean) {
        context.arenaMediaDataStore.edit { it[keyMusicEnabled] = enabled }
    }

    suspend fun setMusicVolume(volume: Float) {
        context.arenaMediaDataStore.edit { it[keyMusicVolume] = volume.coerceIn(0.05f, 1.0f) }
    }

    suspend fun setMusicTrack(track: MusicTrackMode) {
        context.arenaMediaDataStore.edit { it[keyMusicTrack] = track.wire }
    }

    suspend fun setVibrationEnabled(enabled: Boolean) {
        context.arenaMediaDataStore.edit { it[keyVibrationEnabled] = enabled }
    }

    suspend fun toggleChecklistItem(itemId: String) {
        context.arenaMediaDataStore.edit { prefs ->
            val current = prefs[keyChecklistCsv]
                .orEmpty()
                .split(",")
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .toMutableSet()
            if (!current.add(itemId)) {
                current.remove(itemId)
            }
            prefs[keyChecklistCsv] = current.joinToString(",")
        }
    }
}

/**
 * Original procedural ambient esports background music synthesizer using Android AudioTrack PCM.
 * Generates 100% original royalty-free harmonic synth progressions with zero external copyrighted assets.
 */
class ArenaMusicEngine {
    companion object {
        private const val TAG = "ArenaMusicEngine"
        private const val SAMPLE_RATE = 22050
        private const val CHUNK_SAMPLES = 2205 // 100 ms chunks
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var playbackJob: Job? = null

    @Volatile
    private var isForeground: Boolean = true

    @Volatile
    private var desiredEnabled: Boolean = false

    @Volatile
    private var desiredVolume: Float = 0.45f

    @Volatile
    private var desiredTrack: MusicTrackMode = MusicTrackMode.ROYAL_SYNTH

    @Synchronized
    fun configure(enabled: Boolean, volume: Float, track: MusicTrackMode) {
        desiredEnabled = enabled
        desiredVolume = volume.coerceIn(0.05f, 1.0f)
        desiredTrack = track
        syncPlayback()
    }

    @Synchronized
    fun onForeground() {
        isForeground = true
        syncPlayback()
    }

    @Synchronized
    fun onBackground() {
        isForeground = false
        stopInternal()
    }

    @Synchronized
    fun release() {
        desiredEnabled = false
        stopInternal()
        scope.cancel()
    }

    private fun syncPlayback() {
        val shouldPlay = isForeground && desiredEnabled && desiredTrack != MusicTrackMode.SILENT
        if (shouldPlay && (playbackJob == null || playbackJob?.isActive != true)) {
            startInternal()
        } else if (!shouldPlay) {
            stopInternal()
        }
    }

    private fun startInternal() {
        stopInternal()
        playbackJob = scope.launch {
            var track: AudioTrack? = null
            try {
                val minBuf = AudioTrack.getMinBufferSize(
                    SAMPLE_RATE,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                ).coerceAtLeast(CHUNK_SAMPLES * 2)

                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(SAMPLE_RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(minBuf * 2)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build()

                track.play()
                val buffer = ShortArray(CHUNK_SAMPLES)
                var sampleIndex = 0L

                // Original minor-pentatonic & Dorian progressions (D minor / F / C / G)
                val royalRoots = doubleArrayOf(73.42, 87.31, 65.41, 98.00) // D2, F2, C2, G2
                val royalArp = doubleArrayOf(293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 293.66)
                val pulseRoots = doubleArrayOf(82.41, 98.00, 73.42, 110.00) // E2, G2, D2, A2
                val pulseLead = doubleArrayOf(329.63, 392.00, 493.88, 659.25, 493.88, 392.00, 369.99, 329.63)

                while (isActive && desiredEnabled && isForeground && desiredTrack != MusicTrackMode.SILENT) {
                    val mode = desiredTrack
                    val gain = desiredVolume * 0.24
                    val stepDurSec = if (mode == MusicTrackMode.BATTLE_PULSE) 0.25 else 0.375
                    val barDurSec = stepDurSec * 8.0

                    for (i in buffer.indices) {
                        val t = (sampleIndex + i).toDouble() / SAMPLE_RATE.toDouble()
                        val barIdx = ((t / barDurSec).toInt()) % 4
                        val stepIdx = ((t / stepDurSec).toInt()) % 8
                        val stepPos = (t % stepDurSec) / stepDurSec

                        val sample = if (mode == MusicTrackMode.ROYAL_SYNTH) {
                            val root = royalRoots[barIdx]
                            val pad1 = sin(2.0 * PI * root * t) * 0.42
                            val pad2 = sin(2.0 * PI * (root * 1.5) * t) * 0.24
                            val pad3 = sin(2.0 * PI * (root * 2.0) * t) * 0.16
                            val shimmerEnv = (1.0 - stepPos) * (1.0 - stepPos)
                            val arpFreq = royalArp[stepIdx] * (if (barIdx == 2) 0.8909 else 1.0)
                            val arp = sin(2.0 * PI * arpFreq * t) * 0.22 * shimmerEnv
                            val lfo = 0.78 + 0.22 * sin(2.0 * PI * 0.35 * t)
                            tanh((pad1 + pad2 + pad3) * lfo + arp)
                        } else {
                            val root = pulseRoots[barIdx]
                            val bassEnv = (1.0 - stepPos * 0.72).coerceAtLeast(0.15)
                            val bass = (sin(2.0 * PI * root * t) + 0.35 * sin(4.0 * PI * root * t)) * 0.48 * bassEnv
                            val beatPos = (t % (stepDurSec * 2.0)) / (stepDurSec * 2.0)
                            val kick = if (beatPos < 0.16) {
                                val kEnv = 1.0 - (beatPos / 0.16)
                                sin(2.0 * PI * (48.0 + 75.0 * kEnv) * beatPos) * 0.45 * kEnv
                            } else {
                                0.0
                            }
                            val leadEnv = (1.0 - stepPos) * (1.0 - stepPos)
                            val lead = sin(2.0 * PI * pulseLead[stepIdx] * t) * 0.20 * leadEnv
                            tanh(bass + kick + lead)
                        }

                        val scaled = (sample * gain * Short.MAX_VALUE).toInt()
                            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                        buffer[i] = scaled.toShort()
                    }
                    sampleIndex += CHUNK_SAMPLES
                    val written = track.write(buffer, 0, buffer.size)
                    if (written < 0) break
                }
            } catch (t: Throwable) {
                Log.w(TAG, "AudioTrack ambient synth unavailable: ${t.message}")
            } finally {
                try {
                    track?.pause()
                    track?.flush()
                    track?.stop()
                    track?.release()
                } catch (_: Throwable) {
                    // Best-effort cleanup on audio device teardown
                }
            }
        }
    }

    private fun stopInternal() {
        playbackJob?.cancel()
        playbackJob = null
    }
}

object ArenaHaptics {
    private fun getVibrator(context: Context): Vibrator? {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val mgr = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                mgr?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
        } catch (_: Throwable) {
            null
        }
    }

    fun hasVibrator(context: Context): Boolean =
        try {
            getVibrator(context)?.hasVibrator() == true
        } catch (_: Throwable) {
            false
        }

    fun vibrateNotification(context: Context, enabled: Boolean) {
        if (!enabled) return
        val vibrator = getVibrator(context) ?: return
        if (!vibrator.hasVibrator()) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val pattern = longArrayOf(0L, 110L, 70L, 150L)
                val amplitudes = intArrayOf(0, 180, 0, 230)
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, amplitudes, -1))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(longArrayOf(0L, 110L, 70L, 150L), -1)
            }
        } catch (_: Throwable) {
            // Device may disallow vibration in silent/DND mode
        }
    }

    fun vibrateSuccess(context: Context, enabled: Boolean) {
        if (!enabled) return
        val vibrator = getVibrator(context) ?: return
        if (!vibrator.hasVibrator()) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(65L, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(65L)
            }
        } catch (_: Throwable) {
            // Safe fallback
        }
    }

    fun vibrateSoftTap(context: Context, enabled: Boolean) {
        if (!enabled) return
        val vibrator = getVibrator(context) ?: return
        if (!vibrator.hasVibrator()) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                vibrator.vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK))
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(25L, 90))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(25L)
            }
        } catch (_: Throwable) {
            // Safe fallback
        }
    }
}

object ArenaNotificationHelper {
    const val CHANNEL_ID = "esports_match_alerts"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (mgr.getNotificationChannel(CHANNEL_ID) != null) return
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Match Alerts & Room Credentials",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Scheduled match reminders, custom room alerts, kill rewards, and referral notices."
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 110L, 70L, 150L)
            }
            mgr.createNotificationChannel(channel)
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun showMatchAlert(
        context: Context,
        notificationId: Int,
        title: String,
        message: String,
        vibrateEnabled: Boolean
    ): Boolean {
        ensureChannel(context)
        if (vibrateEnabled) {
            ArenaHaptics.vibrateNotification(context, true)
        }
        if (!hasNotificationPermission(context)) return false
        return try {
            val builder = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(message)
                .setStyle(NotificationCompat.BigTextStyle().bigText(message))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
            if (!vibrateEnabled) {
                builder.setVibrate(longArrayOf(0L))
            }
            NotificationManagerCompat.from(context).notify(notificationId, builder.build())
            true
        } catch (_: SecurityException) {
            false
        } catch (_: Throwable) {
            false
        }
    }
}

/**
 * Opens the official Free Fire MAX app if installed on this device,
 * otherwise opens its official Google Play Store listing.
 * Independent launcher only — does not claim automatic Garena API integration.
 */
object OfficialGameLauncher {
    const val FREE_FIRE_MAX_PACKAGE = "com.dts.freefiremax"
    private const val PLAY_STORE_URL =
        "https://play.google.com/store/apps/details?id=$FREE_FIRE_MAX_PACKAGE"

    enum class LaunchOutcome {
        OPENED_GAME,
        OPENED_PLAY_STORE,
        UNAVAILABLE
    }

    fun openOfficialFreeFireMax(context: Context): LaunchOutcome {
        val launchIntent = try {
            context.packageManager.getLaunchIntentForPackage(FREE_FIRE_MAX_PACKAGE)
        } catch (_: Throwable) {
            null
        }
        if (launchIntent != null) {
            return try {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launchIntent)
                LaunchOutcome.OPENED_GAME
            } catch (_: Throwable) {
                openPlayStoreFallback(context)
            }
        }
        return openPlayStoreFallback(context)
    }

    private fun openPlayStoreFallback(context: Context): LaunchOutcome {
        val marketIntent = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$FREE_FIRE_MAX_PACKAGE"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            context.startActivity(marketIntent)
            return LaunchOutcome.OPENED_PLAY_STORE
        } catch (_: ActivityNotFoundException) {
            // Fall through to HTTPS Play Store link
        } catch (_: Throwable) {
            // Fall through
        }

        val webIntent = Intent(Intent.ACTION_VIEW, Uri.parse(PLAY_STORE_URL))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            context.startActivity(webIntent)
            LaunchOutcome.OPENED_PLAY_STORE
        } catch (_: Throwable) {
            LaunchOutcome.UNAVAILABLE
        }
    }
}
