import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HunterEmblem } from '../components/HunterEmblem';
import {
  syncDailyReminder,
  triggerLightHaptic,
  triggerWarningHaptic,
  useTheme,
} from '../hooks';
import type { UpdateDownloadState } from '../hooks';
import {
  INJURY_LABELS,
  formatBytesToMb,
  type EquipmentProfile,
  type InjuryArea,
  type PlayerRole,
  type SystemSettings,
  type SystemState,
  type UpdateCheckResult,
  type WeekdayIndex,
} from '../lib';
import { THEME_LIST, theme, type ThemePalette } from '../theme';

interface SettingsScreenProps {
  state: SystemState;
  currentVersion: string;
  currentBuild: number;
  checkingUpdate: boolean;
  updateResult: UpdateCheckResult | null;
  updateOpenError: string | null;
  downloadState: UpdateDownloadState;
  downloadProgress: number;
  downloadedBytes: number;
  totalBytes: number;
  updateStatusMessage: string | null;
  onCheckUpdates: () => Promise<void>;
  onOpenDownload: () => Promise<void>;
  onInstallInApp: () => Promise<void>;
  onCancelDownload: () => Promise<void>;
  onUpdateSettings: (partial: Partial<SystemSettings>) => void;
  onSetEquipment: (profile: EquipmentProfile) => void;
  onSetRole: (role: PlayerRole) => void;
  onSetName: (name: string) => void;
  onSetTrainingDays: (days: WeekdayIndex[]) => { ok: boolean; message: string };
  onUpdateInjuries: (injuries: InjuryArea[]) => void;
  onOpenOnboarding: () => void;
  onExportBackup: () => string;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetProgress: () => void;
  onOpenManual: () => void;
}

const WEEKDAY_TOGGLES: ReadonlyArray<{ day: WeekdayIndex; short: string }> = [
  { day: 1, short: 'L' },
  { day: 2, short: 'M' },
  { day: 3, short: 'X' },
  { day: 4, short: 'J' },
  { day: 5, short: 'V' },
  { day: 6, short: 'S' },
  { day: 0, short: 'D' },
];

const DEFAULT_TRAINING_DAYS: readonly WeekdayIndex[] = [1, 2, 3, 4, 5, 6];

const REMINDER_PRESETS: ReadonlyArray<{
  hour: number;
  minute: number;
  label: string;
}> = [
  { hour: 8, minute: 0, label: '08:00' },
  { hour: 13, minute: 0, label: '13:00' },
  { hour: 19, minute: 0, label: '19:00' },
  { hour: 20, minute: 0, label: '20:00' },
  { hour: 21, minute: 30, label: '21:30' },
];

const EQUIPMENT_OPTIONS: ReadonlyArray<{ key: EquipmentProfile; label: string }> = [
  { key: 'bodyweight', label: 'Peso corporal' },
  { key: 'minimal', label: 'Mínimo' },
  { key: 'dumbbells', label: 'Mancuernas' },
  { key: 'barbell', label: 'Barra' },
  { key: 'cables', label: 'Poleas' },
  { key: 'machines', label: 'Máquinas' },
  { key: 'full_gym', label: 'Gimnasio completo' },
];

export function SettingsScreen({
  state,
  currentVersion,
  currentBuild,
  checkingUpdate,
  updateResult,
  updateOpenError,
  downloadState,
  downloadProgress,
  downloadedBytes,
  totalBytes,
  updateStatusMessage,
  onCheckUpdates,
  onOpenDownload,
  onInstallInApp,
  onCancelDownload,
  onUpdateSettings,
  onSetEquipment,
  onSetRole,
  onSetName,
  onSetTrainingDays,
  onUpdateInjuries,
  onOpenOnboarding,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onOpenManual,
}: SettingsScreenProps) {
  const { colors, activeThemeId, setTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [nameInput, setNameInput] = useState(state.player.name);
  const [backupText, setBackupText] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [scheduleFeedback, setScheduleFeedback] = useState<string | null>(null);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const reminderEnabled = Boolean(state.settings.dailyReminderEnabled);
  const reminderHour = state.settings.dailyReminderHour ?? 20;
  const reminderMinute = state.settings.dailyReminderMinute ?? 0;

  const handleToggleReminder = async (enabled: boolean) => {
    const res = await syncDailyReminder({
      enabled,
      hour: reminderHour,
      minute: reminderMinute,
    });
    setReminderFeedback(res.message);
    onUpdateSettings({
      dailyReminderEnabled: res.ok ? enabled : false,
      dailyReminderHour: reminderHour,
      dailyReminderMinute: reminderMinute,
    });
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handleSelectReminderTime = async (hour: number, minute: number) => {
    onUpdateSettings({
      dailyReminderHour: hour,
      dailyReminderMinute: minute,
    });
    if (reminderEnabled) {
      const res = await syncDailyReminder({ enabled: true, hour, minute });
      setReminderFeedback(res.message);
    } else {
      setReminderFeedback(
        `Hora guardada (${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}). Activa el interruptor para programarla.`,
      );
    }
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const activeTrainingDays =
    state.settings.trainingDays && state.settings.trainingDays.length > 0
      ? state.settings.trainingDays
      : DEFAULT_TRAINING_DAYS;

  const userInjuries = state.player.injuries ?? [];

  const handleToggleInjury = (area: InjuryArea) => {
    const next = userInjuries.includes(area)
      ? userInjuries.filter((i) => i !== area)
      : [...userInjuries, area];
    onUpdateInjuries(next);
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handleToggleDay = (day: WeekdayIndex) => {
    const exists = activeTrainingDays.includes(day);
    const next = exists
      ? activeTrainingDays.filter((d) => d !== day)
      : [...activeTrainingDays, day];
    const res = onSetTrainingDays(next);
    setScheduleFeedback(res.message);
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handleExport = async () => {
    const json = onExportBackup();
    setBackupText(json);
    try {
      await Clipboard.setStringAsync(json);
      setBackupFeedback('Respaldo JSON generado y copiado al portapapeles.');
    } catch {
      setBackupFeedback('Respaldo generado abajo (copia manualmente).');
    }
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handlePaste = async () => {
    try {
      const content = await Clipboard.getStringAsync();
      setBackupText(content);
      setBackupFeedback('Contenido pegado desde el portapapeles.');
    } catch {
      setBackupFeedback('No se pudo leer el portapapeles.');
    }
  };

  const handleImport = () => {
    const res = onImportBackup(backupText);
    setBackupFeedback(res.message);
    if (res.ok) {
      void triggerLightHaptic(state.settings.hapticsEnabled);
    } else {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        style={styles.manualCard}
        onPress={() => {
          void triggerLightHaptic(state.settings.hapticsEnabled);
          onOpenManual();
        }}
      >
        <View style={styles.manualIconWrap}>
          <Ionicons
            name="book-outline"
            size={22}
            color={colors.primary}
          />
        </View>
        <View style={styles.manualTextWrap}>
          <Text style={styles.manualTitle}>Manual / Guía del Sistema</Text>
          <Text style={styles.manualDesc}>
            Aprende cómo funcionan los rangos, stall check, Pomodoro y respaldos.
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.accent}
        />
      </Pressable>

      <Pressable
        style={styles.manualCard}
        onPress={() => {
          void triggerLightHaptic(state.settings.hapticsEnabled);
          onOpenOnboarding();
        }}
      >
        <View style={styles.manualIconWrap}>
          <Ionicons name="flash-outline" size={22} color={colors.accent} />
        </View>
        <View style={styles.manualTextWrap}>
          <Text style={styles.manualTitle}>
            Repetir evaluación (Despertar 90 días)
          </Text>
          <Text style={styles.manualDesc}>
            Recalibra objetivo, nivel, lesiones, calorías y tu proyección de rango.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.accent} />
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          NÚCLEO DEL SISTEMA — CALIBRACIÓN DE COLOR
        </Text>
        <Text style={styles.toggleDesc}>
          Selecciona la energía visual de tu interfaz. El cambio es instantáneo y se guarda localmente.
        </Text>

        <View style={styles.themeGrid}>
          {THEME_LIST.map((palette) => {
            const active = activeThemeId === palette.id;
            return (
              <Pressable
                key={palette.id}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: palette.surface,
                    borderColor: active ? palette.accent : palette.glowBorder,
                    borderWidth: active ? 1.8 : 1,
                  },
                ]}
                onPress={() => {
                  setTheme(palette.id);
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              >
                <View style={styles.themeTopRow}>
                  <HunterEmblem
                    accentColor={palette.accent}
                    bgColor={palette.bg}
                    glowBorder={palette.glowBorder}
                    size={42}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[
                        styles.themeName,
                        { color: palette.textAccent },
                      ]}
                      numberOfLines={1}
                    >
                      {palette.name}
                    </Text>
                    <Text style={styles.themeSubtitle}>
                      {palette.subtitle}
                    </Text>
                  </View>
                  {active ? (
                    <View
                      style={[
                        styles.activeBadge,
                        { backgroundColor: palette.accent },
                      ]}
                    >
                      <Text
                        style={[
                          styles.activeBadgeText,
                          { color: palette.bg },
                        ]}
                      >
                        ACTIVO
                      </Text>
                    </View>
                  ) : palette.badge ? (
                    <View
                      style={[
                        styles.rankHintBadge,
                        { borderColor: palette.accent },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankHintText,
                          { color: palette.textAccent },
                        ]}
                      >
                        {palette.badge}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.swatchRow}>
                  {[
                    palette.bg,
                    palette.surfaceElevated,
                    palette.accent,
                    palette.textAccent,
                  ].map((hex) => (
                    <View
                      key={`${palette.id}-${hex}`}
                      style={[styles.swatch, { backgroundColor: hex }]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>PERFIL Y EQUIPO</Text>

        <Text style={styles.label}>Nombre del cazador</Text>
        <View style={styles.nameRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Tu nombre"
            placeholderTextColor={colors.textMuted}
          />
          <Pressable
            style={styles.smallPrimaryBtn}
            onPress={() => {
              onSetName(nameInput);
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text style={styles.smallPrimaryBtnText}>Guardar</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Rol diario</Text>
        <View style={styles.chipRow}>
          <Pressable
            style={[
              styles.chip,
              state.player.role === 'general' && styles.chipActive,
            ]}
            onPress={() => onSetRole('general')}
          >
            <Text
              style={[
                styles.chipText,
                state.player.role === 'general' && styles.chipTextActive,
              ]}
            >
              General (Cardio)
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.chip,
              state.player.role === 'student' && styles.chipActive,
            ]}
            onPress={() => onSetRole('student')}
          >
            <Text
              style={[
                styles.chipText,
                state.player.role === 'student' && styles.chipTextActive,
              ]}
            >
              Estudiante (Estudio)
            </Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Equipo disponible</Text>
        <View style={styles.chipRow}>
          {EQUIPMENT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.key}
              style={[
                styles.chip,
                state.player.equipmentProfile === opt.key && styles.chipActive,
              ]}
              onPress={() => onSetEquipment(opt.key)}
            >
              <Text
                style={[
                  styles.chipText,
                  state.player.equipmentProfile === opt.key &&
                    styles.chipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Días de entrenamiento (el resto son descanso)</Text>
        <View style={styles.daysRow}>
          {WEEKDAY_TOGGLES.map((item) => {
            const active = activeTrainingDays.includes(item.day);
            return (
              <Pressable
                key={item.day}
                style={[styles.dayCircle, active && styles.dayCircleActive]}
                onPress={() => handleToggleDay(item.day)}
              >
                <Text
                  style={[
                    styles.dayCircleText,
                    active && styles.dayCircleTextActive,
                  ]}
                >
                  {item.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {scheduleFeedback ? (
          <Text style={styles.feedbackText}>{scheduleFeedback}</Text>
        ) : null}

        <Text style={styles.label}>Protección articular / Lesiones</Text>
        <View style={styles.chipRow}>
          <Pressable
            style={[
              styles.chip,
              userInjuries.length === 0 && styles.chipActive,
            ]}
            onPress={() => {
              onUpdateInjuries([]);
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text
              style={[
                styles.chipText,
                userInjuries.length === 0 && styles.chipTextActive,
              ]}
            >
              Ninguna
            </Text>
          </Pressable>
          {(['rodillas', 'espalda_baja', 'hombros', 'impacto'] as const).map(
            (area) => {
              const active = userInjuries.includes(area);
              return (
                <Pressable
                  key={area}
                  style={[
                    styles.chip,
                    active && {
                      borderColor: colors.warning,
                      backgroundColor: 'rgba(245, 158, 11, 0.14)',
                    },
                  ]}
                  onPress={() => handleToggleInjury(area)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active && { color: colors.warning },
                    ]}
                  >
                    {INJURY_LABELS[area]}
                  </Text>
                </Pressable>
              );
            },
          )}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>SISTEMA</Text>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleLabel}>Penalizaciones por días perdidos</Text>
            <Text style={styles.toggleDesc}>
              Opcional: activa la Zona de Penalización si fallas un día.
            </Text>
          </View>
          <Switch
            value={state.settings.penaltiesEnabled}
            onValueChange={(value) =>
              onUpdateSettings({ penaltiesEnabled: value })
            }
            trackColor={{
              false: colors.surfaceElevated,
              true: colors.danger,
            }}
          />
        </View>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleLabel}>Vibración háptica</Text>
            <Text style={styles.toggleDesc}>
              Respuesta táctil en acciones y temporizadores.
            </Text>
          </View>
          <Switch
            value={state.settings.hapticsEnabled}
            onValueChange={(value) =>
              onUpdateSettings({ hapticsEnabled: value })
            }
            trackColor={{
              false: colors.surfaceElevated,
              true: colors.primary,
            }}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleLabel}>
              Recordatorio diario (100% offline)
            </Text>
            <Text style={styles.toggleDesc}>
              Notificación local para proteger tu racha y tus misiones.
            </Text>
          </View>
          <Switch
            value={reminderEnabled}
            onValueChange={(value) => void handleToggleReminder(value)}
            trackColor={{
              false: colors.surfaceElevated,
              true: colors.accent,
            }}
          />
        </View>

        <Text style={styles.label}>Hora del recordatorio</Text>
        <View style={styles.chipRow}>
          {REMINDER_PRESETS.map((preset) => {
            const active =
              reminderHour === preset.hour && reminderMinute === preset.minute;
            return (
              <Pressable
                key={preset.label}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() =>
                  void handleSelectReminderTime(preset.hour, preset.minute)
                }
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {reminderFeedback ? (
          <Text style={styles.feedbackText}>{reminderFeedback}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>RESPALDO JSON</Text>
        <View style={styles.btnRow}>
          <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={handleExport}>
            <Ionicons name="copy-outline" size={16} color={colors.bg} />
            <Text style={styles.primaryBtnText}>Exportar y copiar</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={handlePaste}>
            <Text style={styles.secondaryBtnText}>Pegar</Text>
          </Pressable>
        </View>

        <TextInput
          style={styles.jsonInput}
          multiline
          placeholder="Pega aquí tu respaldo JSON para importar..."
          placeholderTextColor={colors.textMuted}
          value={backupText}
          onChangeText={setBackupText}
        />

        <Pressable style={styles.secondaryBtnFull} onPress={handleImport}>
          <Text style={styles.secondaryBtnText}>Importar JSON</Text>
        </Pressable>

        {backupFeedback ? (
          <Text style={styles.feedbackText}>{backupFeedback}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>ACTUALIZACIONES</Text>
          <Text style={styles.versionText}>
            v{currentVersion} (b{currentBuild})
          </Text>
        </View>

        <Pressable
          style={styles.primaryBtn}
          disabled={checkingUpdate}
          onPress={() => void onCheckUpdates()}
        >
          <Ionicons
            name="cloud-download-outline"
            size={16}
            color={colors.bg}
          />
          <Text style={styles.primaryBtnText}>
            {checkingUpdate ? 'Buscando...' : 'Buscar actualizaciones'}
          </Text>
        </Pressable>

        {updateResult?.status === 'up-to-date' ? (
          <Text style={styles.successText}>
            Tienes la última versión disponible ({updateResult.latestVersion}).
          </Text>
        ) : null}

        {updateResult?.status === 'error' ? (
          <Text style={styles.warnText}>{updateResult.message}</Text>
        ) : null}

        {updateResult?.status === 'update-available' ? (
          <View style={styles.updateBox}>
            <Text style={styles.updateTitle}>
              Nueva versión disponible: {updateResult.latestVersion}
            </Text>
            <Text style={styles.toggleDesc}>
              Se guarda un respaldo local automático antes de actualizar.
            </Text>

            {downloadState === 'backing-up' ||
            downloadState === 'downloading' ||
            downloadState === 'installing' ? (
              <View style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.toggleDesc}>
                    {downloadState === 'backing-up'
                      ? 'Respaldando datos...'
                      : downloadState === 'installing'
                        ? 'Abriendo instalador...'
                        : `${Math.round(downloadProgress * 100)}%`}
                  </Text>
                  {totalBytes > 0 ? (
                    <Text style={styles.versionText}>
                      {formatBytesToMb(downloadedBytes)} /{' '}
                      {formatBytesToMb(totalBytes)}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.updateBarTrack}>
                  <View
                    style={[
                      styles.updateBarFill,
                      {
                        width: `${Math.min(100, Math.round(downloadProgress * 100))}%`,
                      },
                    ]}
                  />
                </View>
                {downloadState === 'downloading' ? (
                  <Pressable
                    style={styles.secondaryBtnFull}
                    onPress={() => void onCancelDownload()}
                  >
                    <Text style={styles.secondaryBtnText}>Cancelar</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <Pressable
                style={styles.downloadBtn}
                onPress={() => void onInstallInApp()}
              >
                <Text style={styles.downloadBtnText}>
                  Actualizar dentro de la app
                </Text>
              </Pressable>
            )}

            {updateStatusMessage ? (
              <Text style={styles.feedbackText}>{updateStatusMessage}</Text>
            ) : null}

            {updateOpenError ? (
              <Pressable onPress={() => void onOpenDownload()}>
                <Text style={styles.fallbackLinkText}>
                  Abrir enlace externo (respaldo)
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {updateOpenError ? (
          <Text style={styles.warnText}>{updateOpenError}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.danger }]}>
          ZONA DE PELIGRO
        </Text>
        {!confirmReset ? (
          <Pressable
            style={styles.dangerBtnOutline}
            onPress={() => setConfirmReset(true)}
          >
            <Text style={styles.dangerBtnText}>Reiniciar progreso</Text>
          </Pressable>
        ) : (
          <View style={styles.btnRow}>
            <Pressable
              style={[styles.dangerBtn, { flex: 1 }]}
              onPress={() => {
                onResetProgress();
                setConfirmReset(false);
                setBackupFeedback('Progreso reiniciado a Nivel 1.');
                void triggerWarningHaptic(state.settings.hapticsEnabled);
              }}
            >
              <Text style={styles.dangerSolidText}>Confirmar reinicio</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => setConfirmReset(false)}
            >
              <Text style={styles.secondaryBtnText}>Cancelar</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  manualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: colors.surface,
    borderColor: colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
  },
  manualIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderActive,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualTextWrap: {
    flex: 1,
    gap: 2,
  },
  manualTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  manualDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  themeGrid: {
    gap: theme.spacing.sm,
  },
  themeCard: {
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  themeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  themeName: {
    fontSize: 14,
    fontWeight: '800',
  },
  themeSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  activeBadge: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activeBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  rankHintBadge: {
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  rankHintText: {
    fontSize: 9,
    fontWeight: '700',
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
  },
  swatch: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: colors.text,
  },
  label: {
    ...theme.typography.label,
    color: colors.textMuted,
  },
  nameRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    color: colors.text,
    fontSize: 14,
  },
  smallPrimaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
  },
  smallPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.bg,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.surfaceElevated,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: {
    ...theme.typography.mono,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayCircle: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  dayCircleText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  dayCircleTextActive: {
    color: colors.bg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  toggleDesc: {
    fontSize: 12,
    color: colors.textMuted,
  },
  btnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.bg,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  secondaryBtnFull: {
    borderWidth: 1,
    borderColor: colors.borderActive,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  jsonInput: {
    minHeight: 92,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
    color: colors.text,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  feedbackText: {
    ...theme.typography.body,
    color: colors.primary,
  },
  versionText: {
    ...theme.typography.mono,
    color: colors.textSecondary,
  },
  successText: {
    ...theme.typography.body,
    color: colors.success,
  },
  warnText: {
    ...theme.typography.body,
    color: colors.warning,
  },
  updateBox: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  updateTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  downloadBtn: {
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  downloadBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.bg,
  },
  updateBarTrack: {
    height: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.glowBorder,
    overflow: 'hidden',
  },
  updateBarFill: {
    height: '100%',
    borderRadius: theme.radius.pill,
    backgroundColor: colors.accent,
  },
  fallbackLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textAccent,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  dangerBtnOutline: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 69, 96, 0.1)',
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.danger,
  },
  dangerBtn: {
    backgroundColor: colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  dangerSolidText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
});
