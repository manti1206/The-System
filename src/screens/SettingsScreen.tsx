import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { triggerLightHaptic, triggerWarningHaptic } from '../hooks';
import type {
  EquipmentProfile,
  PlayerRole,
  SystemSettings,
  SystemState,
  UpdateCheckResult,
} from '../lib';
import { theme } from '../theme';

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
            color={theme.colors.primary}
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
          color={theme.colors.primary}
        />
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>PERFIL Y EQUIPO</Text>

        <Text style={styles.label}>Nombre del cazador</Text>
        <View style={styles.nameRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Tu nombre"
            placeholderTextColor={theme.colors.textMuted}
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
              false: theme.colors.surfaceElevated,
              true: theme.colors.danger,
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
              false: theme.colors.surfaceElevated,
              true: theme.colors.primary,
            }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>RESPALDO JSON</Text>
        <View style={styles.btnRow}>
          <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={handleExport}>
            <Ionicons name="copy-outline" size={16} color={theme.colors.bg} />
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
          placeholderTextColor={theme.colors.textMuted}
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
            color={theme.colors.bg}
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
        <Text style={[styles.sectionTitle, { color: theme.colors.danger }]}>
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bg,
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
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
  },
  manualIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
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
    color: theme.colors.primary,
  },
  manualDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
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
    color: theme.colors.text,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  nameRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    color: theme.colors.text,
    fontSize: 14,
  },
  smallPrimaryBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
  },
  smallPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    backgroundColor: theme.colors.surfaceElevated,
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
  },
  chipText: {
    ...theme.typography.mono,
    color: theme.colors.textSecondary,
  },
  chipTextActive: {
    color: theme.colors.primary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  toggleDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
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
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  secondaryBtnFull: {
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  jsonInput: {
    minHeight: 92,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  feedbackText: {
    ...theme.typography.body,
    color: theme.colors.primary,
  },
  versionText: {
    ...theme.typography.mono,
    color: theme.colors.textSecondary,
  },
  successText: {
    ...theme.typography.body,
    color: theme.colors.success,
  },
  warnText: {
    ...theme.typography.body,
    color: theme.colors.warning,
  },
  updateBox: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  updateTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  downloadBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  downloadBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  dangerBtnOutline: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 69, 96, 0.1)',
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.danger,
  },
  dangerBtn: {
    backgroundColor: theme.colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  dangerSolidText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.text,
  },
});
