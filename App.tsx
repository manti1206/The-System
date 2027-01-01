import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CelebrationModal } from './src/components/CelebrationModal';
import { HunterEmblem } from './src/components/HunterEmblem';
import {
  ThemeProvider,
  triggerLightHaptic,
  useAppUpdater,
  useSystemState,
  useTheme,
} from './src/hooks';
import {
  classifyUpdateKind,
  formatBytesToMb,
  type ManualTargetTab,
} from './src/lib';
import {
  CalendarScreen,
  FocusScreen,
  ManualScreen,
  MissionsScreen,
  OnboardingScreen,
  SettingsScreen,
  ShopAndGatesScreen,
  StatusScreen,
  TrainingScreen,
} from './src/screens';
import { theme, type ThemePalette } from './src/theme';

type TabKey = 'status' | 'missions' | 'training' | 'focus' | 'shop' | 'settings';

const TABS: ReadonlyArray<{
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'status', label: 'Estado', icon: 'person-outline', activeIcon: 'person' },
  { key: 'missions', label: 'Misiones', icon: 'list-outline', activeIcon: 'list' },
  { key: 'training', label: 'Entreno', icon: 'barbell-outline', activeIcon: 'barbell' },
  { key: 'focus', label: 'Enfoque', icon: 'timer-outline', activeIcon: 'timer' },
  { key: 'shop', label: 'Tienda', icon: 'storefront-outline', activeIcon: 'storefront' },
  { key: 'settings', label: 'Ajustes', icon: 'settings-outline', activeIcon: 'settings' },
];

interface AppShellProps {
  system: ReturnType<typeof useSystemState>;
  updater: ReturnType<typeof useAppUpdater>;
}

function AppShell({ system, updater }: AppShellProps) {
  const { colors, isUrgent, urgentAccent } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [activeTab, setActiveTab] = useState<TabKey>('status');
  const [overlay, setOverlay] = useState<
    'none' | 'manual' | 'calendar' | 'onboarding'
  >('none');

  const manualOpen = overlay === 'manual';
  const calendarOpen = overlay === 'calendar';
  const showOnboarding =
    overlay === 'onboarding' ||
    (system.hydrated && system.state.player.onboardingCompleted === false);

  const showUpdateModal =
    updater.result?.status === 'update-available' && !updater.dismissed;

  const rankColor = colors.ranks[system.state.player.rank];

  const handleSelectTab = (tab: TabKey) => {
    setOverlay('none');
    setActiveTab(tab);
    void triggerLightHaptic(system.state.settings.hapticsEnabled);
  };

  const handleNavigateFromManual = (tab: ManualTargetTab) => {
    setActiveTab(tab);
    setOverlay('none');
  };

  const handleToggleManual = () => {
    setOverlay((prev) => (prev === 'manual' ? 'none' : 'manual'));
    void triggerLightHaptic(system.state.settings.hapticsEnabled);
  };

  const handleToggleCalendar = () => {
    setOverlay((prev) => (prev === 'calendar' ? 'none' : 'calendar'));
    void triggerLightHaptic(system.state.settings.hapticsEnabled);
  };

  if (showOnboarding) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="light" />
        <OnboardingScreen
          state={system.state}
          isRevisit={overlay === 'onboarding'}
          onComplete={(input) => {
            const res = system.completeOnboarding(input);
            setOverlay('none');
            return res;
          }}
          onDismiss={() => {
            if (system.state.player.onboardingCompleted === false) {
              system.dismissOnboarding();
            }
            setOverlay('none');
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />

      <View
        style={[
          styles.topBar,
          isUrgent && { borderBottomColor: urgentAccent },
        ]}
      >
        <View style={styles.brandRow}>
          <HunterEmblem
            accentColor={isUrgent ? urgentAccent : colors.accent}
            bgColor={colors.bg}
            glowBorder={isUrgent ? `${urgentAccent}55` : colors.glowBorder}
            size={34}
          />
          <View>
            <Text style={styles.brand}>THE SYSTEM</Text>
            <Text style={styles.brandSub}>
              Nv.{system.state.player.level} · {system.state.player.gold} monedas
            </Text>
          </View>
        </View>

        <View style={styles.topBarRight}>
          <View style={[styles.topRankBadge, { borderColor: rankColor }]}>
            <Text style={[styles.topRankText, { color: rankColor }]}>
              RANGO {system.state.player.rank}
            </Text>
          </View>
          <Pressable
            style={[styles.helpBtn, calendarOpen && styles.helpBtnActive]}
            onPress={handleToggleCalendar}
            accessibilityLabel="Abrir Calendario del Sistema"
            hitSlop={6}
          >
            <Ionicons
              name={calendarOpen ? 'calendar' : 'calendar-outline'}
              size={18}
              color={calendarOpen ? colors.bg : colors.accent}
            />
          </Pressable>
          <Pressable
            style={[styles.helpBtn, manualOpen && styles.helpBtnActive]}
            onPress={handleToggleManual}
            accessibilityLabel="Abrir Manual del Sistema"
            hitSlop={6}
          >
            <Ionicons
              name={manualOpen ? 'help-circle' : 'help-circle-outline'}
              size={20}
              color={manualOpen ? colors.bg : colors.accent}
            />
          </Pressable>
        </View>
      </View>

      {system.persistenceError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{system.persistenceError}</Text>
        </View>
      ) : null}

      <View style={styles.body}>
        {manualOpen ? (
          <ManualScreen
            hapticsEnabled={system.state.settings.hapticsEnabled}
            onNavigateToTab={handleNavigateFromManual}
            onClose={() => setOverlay('none')}
          />
        ) : null}

        {calendarOpen ? (
          <CalendarScreen
            state={system.state}
            onClose={() => setOverlay('none')}
            onMoveEntry={system.moveCalendarEntry}
            onEditWorkoutSet={system.editCalendarWorkoutSet}
            onEditWeight={system.editCalendarWeight}
            onEditFocus={system.editCalendarFocus}
            onDeleteEntry={system.deleteCalendarEntry}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'status' ? (
          <StatusScreen
            state={system.state}
            onAllocateStat={system.allocateStatPoint}
            onOpenCalendar={() => setOverlay('calendar')}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'missions' ? (
          <MissionsScreen
            state={system.state}
            onCompleteQuest={system.completeQuest}
            onUncompleteQuest={system.uncompleteQuest}
            onAddHabit={system.addCustomHabit}
            onDeleteQuest={system.deleteQuest}
            onCompletePenaltyTask={system.completePenaltyTask}
            onRegenerateDaily={system.regenerateDailyMissions}
            onTakeRestDay={system.takeRestDayToday}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'training' ? (
          <TrainingScreen
            state={system.state}
            onLogSet={system.logWorkoutSet}
            onUpdateBiometrics={system.updateBiometrics}
            onAddWeightLog={system.addWeightLog}
            onOpenCalendar={() => setOverlay('calendar')}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'focus' ? (
          <FocusScreen
            state={system.state}
            onCompleteSession={system.completeFocusSession}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'shop' ? (
          <ShopAndGatesScreen
            state={system.state}
            onBuyItem={system.buyShopItem}
            onToggleEquip={system.toggleEquip}
            onUseConsumable={system.useConsumable}
            onStartBoss={system.startBossFight}
            onClaimBossVictory={system.claimBossVictory}
          />
        ) : null}

        {overlay === 'none' && activeTab === 'settings' ? (
          <SettingsScreen
            state={system.state}
            currentVersion={updater.currentVersion}
            currentBuild={updater.currentBuild}
            checkingUpdate={updater.checking}
            updateResult={updater.result}
            updateOpenError={updater.openError}
            downloadState={updater.downloadState}
            downloadProgress={updater.downloadProgress}
            downloadedBytes={updater.downloadedBytes}
            totalBytes={updater.totalBytes}
            updateStatusMessage={updater.statusMessage}
            onCheckUpdates={async () => updater.checkNow(true)}
            onOpenDownload={updater.openDownload}
            onInstallInApp={() =>
              updater.installUpdateInApp(system.exportBackupJson())
            }
            onCancelDownload={updater.cancelDownload}
            onUpdateSettings={system.updateSettings}
            onSetEquipment={system.setEquipmentProfile}
            onSetRole={system.setPlayerRole}
            onSetName={system.setPlayerName}
            onSetTrainingDays={system.setTrainingDays}
            onUpdateInjuries={system.updateInjuries}
            onOpenOnboarding={() => setOverlay('onboarding')}
            onExportBackup={system.exportBackupJson}
            onImportBackup={system.importBackupJson}
            onResetProgress={system.resetProgress}
            onOpenManual={() => setOverlay('manual')}
          />
        ) : null}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const focused = overlay === 'none' && activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={styles.tabItem}
              onPress={() => handleSelectTab(tab.key)}
            >
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={20}
                color={focused ? colors.accent : colors.textMuted}
              />
              <Text
                style={[styles.tabLabel, focused && styles.tabLabelActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Modal
        visible={showUpdateModal}
        transparent
        animationType="fade"
        onRequestClose={updater.dismissBanner}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalEyebrow}>
              {updater.result?.status === 'update-available' &&
              classifyUpdateKind(
                updater.currentVersion,
                updater.result.latestVersion,
                updater.currentBuild,
              ) === 'build'
                ? 'ACTUALIZACIÓN RÁPIDA'
                : 'ACTUALIZACIÓN DEL SISTEMA'}
            </Text>
            <Text style={styles.modalTitle}>
              {updater.result?.status === 'update-available'
                ? updater.result.releaseName
                : ''}
            </Text>
            <Text style={styles.modalBody}>
              {updater.result?.status === 'update-available' &&
              updater.result.releaseNotes.trim().length > 0
                ? updater.result.releaseNotes.slice(0, 260)
                : 'Nueva mejora disponible. Se acopla sobre tu app actual.'}
            </Text>
            <Text style={styles.modalSafeNote}>
              Se crea un respaldo local automático. Tus datos no se pierden.
            </Text>

            {updater.downloadState === 'backing-up' ||
            updater.downloadState === 'downloading' ||
            updater.downloadState === 'installing' ? (
              <View style={styles.modalProgressWrap}>
                <View style={styles.modalProgressRow}>
                  <Text style={styles.modalSafeNote}>
                    {updater.downloadState === 'backing-up'
                      ? 'Guardando respaldo...'
                      : updater.downloadState === 'installing'
                        ? 'Abriendo instalador...'
                        : `${Math.round(updater.downloadProgress * 100)}%`}
                  </Text>
                  {updater.totalBytes > 0 ? (
                    <Text style={styles.modalSafeNote}>
                      {formatBytesToMb(updater.downloadedBytes)} /{' '}
                      {formatBytesToMb(updater.totalBytes)}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.modalBarTrack}>
                  <View
                    style={[
                      styles.modalBarFill,
                      {
                        width: `${Math.min(100, Math.round(updater.downloadProgress * 100))}%`,
                      },
                    ]}
                  />
                </View>
                {updater.downloadState === 'downloading' ? (
                  <Pressable
                    style={styles.modalSecondaryBtn}
                    onPress={() => void updater.cancelDownload()}
                  >
                    <Text style={styles.modalSecondaryText}>Cancelar</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <>
                {updater.statusMessage ? (
                  <Text style={styles.modalSafeNote}>
                    {updater.statusMessage}
                  </Text>
                ) : null}
                {updater.openError ? (
                  <View style={{ gap: 6 }}>
                    <Text style={styles.modalError}>{updater.openError}</Text>
                    <Pressable onPress={() => void updater.openDownload()}>
                      <Text style={styles.modalFallbackLink}>
                        Abrir enlace externo
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
                <View style={styles.modalActions}>
                  <Pressable
                    style={styles.modalSecondaryBtn}
                    onPress={updater.dismissBanner}
                  >
                    <Text style={styles.modalSecondaryText}>Más tarde</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalPrimaryBtn}
                    onPress={() =>
                      void updater.installUpdateInApp(system.exportBackupJson())
                    }
                  >
                    <Text style={styles.modalPrimaryText}>Actualizar aquí</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
      <CelebrationModal
        event={system.activeCelebration}
        hapticsEnabled={system.state.settings.hapticsEnabled}
        onClose={system.dismissCelebration}
      />
    </SafeAreaView>
  );
}

export default function App() {
  const system = useSystemState();
  const updater = useAppUpdater();

  return (
    <SafeAreaProvider>
      <ThemeProvider
        themeId={system.state.settings.themeId}
        onChangeTheme={(themeId) => system.updateSettings({ themeId })}
        isUrgent={
          system.state.penalty.active || system.state.activeBossFight !== null
        }
      >
        <AppShell system={system} updater={updater} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.glowBorder,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    brand: {
      fontSize: 15,
      fontWeight: '900',
      letterSpacing: 1.8,
      color: colors.text,
    },
    brandSub: {
      ...theme.typography.mono,
      fontSize: 10,
      color: colors.textAccent,
    },
    topBarRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    topRankBadge: {
      borderWidth: 1,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 4,
      backgroundColor: colors.surfaceElevated,
    },
    helpBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.glowBorder,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    helpBtnActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    topRankText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.1,
    },
    errorBanner: {
      backgroundColor: 'rgba(255, 69, 96, 0.16)',
      borderBottomWidth: 1,
      borderBottomColor: colors.danger,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: 6,
    },
    errorBannerText: {
      fontSize: 12,
      color: colors.danger,
      textAlign: 'center',
    },
    body: {
      flex: 1,
    },
    tabBar: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.glowBorder,
      paddingVertical: 6,
      paddingHorizontal: 4,
    },
    tabItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingVertical: 4,
    },
    tabLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: colors.textMuted,
    },
    tabLabelActive: {
      color: colors.accent,
      fontWeight: '800',
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(5, 8, 20, 0.82)',
      justifyContent: 'center',
      padding: theme.spacing.xl,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderColor: colors.accent,
      borderWidth: 1,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    modalEyebrow: {
      ...theme.typography.label,
      color: colors.accent,
    },
    modalTitle: {
      ...theme.typography.heading,
      color: colors.text,
    },
    modalBody: {
      ...theme.typography.body,
      color: colors.textSecondary,
    },
    modalError: {
      fontSize: 12,
      color: colors.danger,
    },
    modalSafeNote: {
      fontSize: 11,
      color: colors.textAccent,
    },
    modalProgressWrap: {
      gap: 8,
      marginTop: 4,
    },
    modalProgressRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    modalBarTrack: {
      height: 8,
      borderRadius: theme.radius.pill,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.glowBorder,
      overflow: 'hidden',
    },
    modalBarFill: {
      height: '100%',
      borderRadius: theme.radius.pill,
      backgroundColor: colors.accent,
    },
    modalFallbackLink: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textAccent,
      textDecorationLine: 'underline',
      textAlign: 'center',
    },
    modalActions: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    modalSecondaryBtn: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingVertical: 10,
      alignItems: 'center',
    },
    modalSecondaryText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    modalPrimaryBtn: {
      flex: 1,
      backgroundColor: colors.accent,
      borderRadius: theme.radius.md,
      paddingVertical: 10,
      alignItems: 'center',
    },
    modalPrimaryText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.bg,
    },
  });
