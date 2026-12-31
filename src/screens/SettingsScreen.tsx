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
import { triggerLightHaptic, triggerWarningHaptic, useTheme } from '../hooks';
import type {
  EquipmentProfile,
  PlayerRole,
  SystemSettings,
  SystemState,
  UpdateCheckResult,
} from '../lib';
import { THEME_LIST, theme, type ThemePalette } from '../theme';

interface SettingsScreenProps {
  state: SystemState;
  currentVersion: string;
  currentBuild: number;
  checkingUpdate: boolean;
  updateResult: UpdateCheckResult | null;
  updateOpenError: string | null;
  onCheckUpdates: () => Promise<void>;
  onOpenDownload: () => Promise<void>;
  onUpdateSettings: (partial: Partial<SystemSettings>) => void;
  onSetEquipment: (profile: EquipmentProfile) => void;
  onSetRole: (role: PlayerRole) => void;
  onSetName: (name: string) => void;
  onExportBackup: () => string;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetProgress: () => void;
  onOpenManual: () => void;
}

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
  onCheckUpdates,
  onOpenDownload,
  onUpdateSettings,
  onSetEquipment,
  onSetRole,
  onSetName,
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
  const [confirmReset, setConfirmReset] = useState(false);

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
            <Pressable
              style={styles.downloadBtn}
              onPress={() => void onOpenDownload()}
            >
              <Text style={styles.downloadBtnText}>Descargar APK</Text>
            </Pressable>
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
