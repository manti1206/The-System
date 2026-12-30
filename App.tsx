import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { triggerLightHaptic, useAppUpdater, useSystemState } from './src/hooks';
import {
  CalendarScreen,
  FocusScreen,
  ManualScreen,
  MissionsScreen,
  SettingsScreen,
  ShopAndGatesScreen,
  StatusScreen,
  TrainingScreen,
} from './src/screens';
import type { ManualTargetTab } from './src/lib';
import { theme } from './src/theme';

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

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('status');
  const [overlay, setOverlay] = useState<'none' | 'manual' | 'calendar'>('none');
  const system = useSystemState();
  const updater = useAppUpdater();

  const manualOpen = overlay === 'manual';
  const calendarOpen = overlay === 'calendar';

  const showUpdateModal =
    updater.result?.status === 'update-available' && !updater.dismissed;

  const rankColor = theme.colors.ranks[system.state.player.rank];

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

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="light" />

        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>THE SYSTEM</Text>
            <Text style={styles.brandSub}>
              Nv.{system.state.player.level} · {system.state.player.gold} monedas
            </Text>
          </View>
          <View style={styles.topBarRight}>
            <View style={[styles.topRankBadge, { borderColor: rankColor }]}>
              <Text style={[styles.topRankText, { color: rankColor }]}>
                RANGO {system.state.player.rank}
              </Text>
            </View>
            <Pressable
              style={[
                styles.helpBtn,
                calendarOpen && styles.helpBtnActive,
              ]}
              onPress={handleToggleCalendar}
              accessibilityLabel="Abrir Calendario del Sistema"
              hitSlop={6}
            >
              <Ionicons
                name={calendarOpen ? 'calendar' : 'calendar-outline'}
                size={19}
                color={calendarOpen ? theme.colors.bg : theme.colors.primary}
              />
            </Pressable>
            <Pressable
              style={[
                styles.helpBtn,
                manualOpen && styles.helpBtnActive,
              ]}
              onPress={handleToggleManual}
              accessibilityLabel="Abrir Manual del Sistema"
              hitSlop={6}
            >
              <Ionicons
                name={manualOpen ? 'help-circle' : 'help-circle-outline'}
                size={21}
                color={manualOpen ? theme.colors.bg : theme.colors.primary}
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
              onCheckUpdates={async () => updater.checkNow(true)}
              onOpenDownload={updater.openDownload}
              onUpdateSettings={system.updateSettings}
              onSetEquipment={system.setEquipmentProfile}
              onSetRole={system.setPlayerRole}
              onSetName={system.setPlayerName}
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
                  color={focused ? theme.colors.primary : theme.colors.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    focused && styles.tabLabelActive,
                  ]}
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
              <Text style={styles.modalEyebrow}>ACTUALIZACIÓN DEL SISTEMA</Text>
              <Text style={styles.modalTitle}>
                {updater.result?.status === 'update-available'
                  ? updater.result.releaseName
                  : ''}
              </Text>
              <Text style={styles.modalBody}>
                {updater.result?.status === 'update-available' &&
                updater.result.releaseNotes.trim().length > 0
                  ? updater.result.releaseNotes.slice(0, 260)
                  : 'Hay una nueva versión disponible en GitHub Releases.'}
              </Text>
              {updater.openError ? (
                <Text style={styles.modalError}>{updater.openError}</Text>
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
                  onPress={() => void updater.openDownload()}
                >
                  <Text style={styles.modalPrimaryText}>Descargar APK</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  brand: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
    color: theme.colors.text,
  },
  brandSub: {
    ...theme.typography.mono,
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  topRankBadge: {
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    backgroundColor: theme.colors.surfaceElevated,
  },
  helpBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpBtnActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  topRankText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 69, 96, 0.16)',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.danger,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 6,
  },
  errorBannerText: {
    fontSize: 12,
    color: theme.colors.danger,
    textAlign: 'center',
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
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
    color: theme.colors.textMuted,
  },
  tabLabelActive: {
    color: theme.colors.primary,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 20, 0.8)',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  modalEyebrow: {
    ...theme.typography.label,
    color: theme.colors.primary,
  },
  modalTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  modalBody: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  modalError: {
    fontSize: 12,
    color: theme.colors.danger,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  modalSecondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  modalPrimaryBtn: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
});
