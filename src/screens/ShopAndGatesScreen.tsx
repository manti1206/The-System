import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { triggerLightHaptic, triggerSuccessHaptic, useTheme } from '../hooks';
import {
  SHOP_CATALOG,
  canChallengeBoss,
  canPurchaseItem,
  computeActiveGearModifiers,
  evaluateBossGates,
  isBossFightReadyToComplete,
  type SystemState,
} from '../lib';
import { theme, type ThemePalette } from '../theme';

interface ShopAndGatesScreenProps {
  state: SystemState;
  onBuyItem: (itemId: string) => { ok: boolean; message: string };
  onToggleEquip: (itemId: string) => void;
  onUseConsumable: (itemId: string) => { ok: boolean; message: string };
  onStartBoss: (bossId: string) => { ok: boolean; message: string };
  onClaimBossVictory: () => { ok: boolean; message: string };
}

type SubTab = 'shop' | 'gates';

export function ShopAndGatesScreen({
  state,
  onBuyItem,
  onToggleEquip,
  onUseConsumable,
  onStartBoss,
  onClaimBossVictory,
}: ShopAndGatesScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [tab, setTab] = useState<SubTab>('shop');
  const [feedback, setFeedback] = useState<string | null>(null);

  const modifiers = useMemo(
    () => computeActiveGearModifiers(state.inventory),
    [state.inventory],
  );

  const gates = useMemo(
    () => evaluateBossGates(state.player, state.activeBossFight),
    [state.player, state.activeBossFight],
  );

  const fightReady = state.activeBossFight
    ? isBossFightReadyToComplete(state.activeBossFight)
    : false;

  const handleBuy = (itemId: string) => {
    const res = onBuyItem(itemId);
    setFeedback(res.message);
    if (res.ok) {
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleUse = (itemId: string) => {
    const res = onUseConsumable(itemId);
    setFeedback(res.message);
    if (res.ok) {
      void triggerLightHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleStartBoss = (bossId: string) => {
    const res = onStartBoss(bossId);
    setFeedback(res.message);
    if (res.ok) {
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleClaimVictory = () => {
    const res = onClaimBossVictory();
    setFeedback(res.message);
    if (res.ok) {
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.segmentRow}>
        <Pressable
          style={[styles.segmentBtn, tab === 'shop' && styles.segmentActive]}
          onPress={() => setTab('shop')}
        >
          <Ionicons
            name="bag-handle-outline"
            size={16}
            color={tab === 'shop' ? colors.bg : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              tab === 'shop' && styles.segmentTextActive,
            ]}
          >
            Tienda e Inventario
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentBtn, tab === 'gates' && styles.segmentActive]}
          onPress={() => setTab('gates')}
        >
          <Ionicons
            name="skull-outline"
            size={16}
            color={tab === 'gates' ? colors.bg : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              tab === 'gates' && styles.segmentTextActive,
            ]}
          >
            Boss Gates
          </Text>
        </Pressable>
      </View>

      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      {tab === 'shop' ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>SALDO Y BUFFS ACTIVOS</Text>
              <Text style={styles.goldText}>{state.player.gold} monedas</Text>
            </View>
            <View style={styles.buffRow}>
              <Text style={styles.buffChip}>+{modifiers.flatXp} XP</Text>
              <Text style={styles.buffChip}>
                +{Math.round(modifiers.xpPercent * 100)}% XP
              </Text>
              <Text style={styles.buffChip}>
                +{Math.round(modifiers.goldPercent * 100)}% Oro
              </Text>
              {modifiers.hasStreakShield ? (
                <Text style={[styles.buffChip, styles.buffShield]}>
                  Escudo de racha
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>INVENTARIO</Text>
            {state.inventory.length === 0 ? (
              <Text style={styles.mutedText}>Tu inventario está vacío.</Text>
            ) : (
              state.inventory.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.name}
                      {item.category === 'consumable' ? ` x${item.quantity}` : ''}
                    </Text>
                    <Text style={styles.itemDesc}>{item.description}</Text>
                  </View>
                  {item.category === 'consumable' ? (
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => handleUse(item.id)}
                    >
                      <Text style={styles.actionBtnText}>Usar</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={[
                        styles.actionBtn,
                        item.equipped && styles.equippedBtn,
                      ]}
                      onPress={() => {
                        onToggleEquip(item.id);
                        void triggerLightHaptic(state.settings.hapticsEnabled);
                      }}
                    >
                      <Text
                        style={[
                          styles.actionBtnText,
                          item.equipped && { color: colors.success },
                        ]}
                      >
                        {item.equipped ? 'Equipado' : 'Equipar'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              ))
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>TIENDA DEL SISTEMA</Text>
            {SHOP_CATALOG.map((item) => {
              const check = canPurchaseItem(
                item,
                state.player.gold,
                state.player.rank,
                state.inventory,
              );
              return (
                <View key={item.id} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.name}{' '}
                      <Text
                        style={{ color: colors.ranks[item.requiredRank] }}
                      >
                        [Rango {item.requiredRank}]
                      </Text>
                    </Text>
                    <Text style={styles.itemDesc}>{item.description}</Text>
                    <Text style={styles.priceText}>{item.priceGold} monedas</Text>
                  </View>
                  <Pressable
                    style={[
                      styles.actionBtn,
                      !check.ok && styles.actionBtnDisabled,
                    ]}
                    disabled={!check.ok}
                    onPress={() => handleBuy(item.id)}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        !check.ok && styles.actionBtnTextDisabled,
                      ]}
                    >
                      {check.ok ? 'Comprar' : 'Bloq.'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>BOSS GATES (E → S)</Text>
          {gates.map((gate) => {
            const isActive = state.activeBossFight?.bossId === gate.id;
            const challengeable = canChallengeBoss(gate, state.player);
            const rankColor = colors.ranks[gate.rank];

            return (
              <View
                key={gate.id}
                style={[
                  styles.bossCard,
                  { borderColor: isActive ? colors.danger : colors.border },
                  gate.defeated && { borderColor: colors.gold },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.bossRank, { color: rankColor }]}>
                    RANGO {gate.rank}
                  </Text>
                  {gate.defeated ? (
                    <Text style={styles.defeatedTag}>DERROTADO</Text>
                  ) : isActive ? (
                    <Text style={styles.activeTag}>EN COMBATE</Text>
                  ) : null}
                </View>

                <Text style={styles.bossName}>{gate.name}</Text>
                <Text style={styles.bossEpithet}>{gate.epithet}</Text>

                <Text style={styles.subLabel}>Requisitos</Text>
                {gate.requirements.map((req) => (
                  <Text
                    key={req.id}
                    style={[
                      styles.reqText,
                      { color: req.met ? colors.success : colors.textMuted },
                    ]}
                  >
                    {req.met ? '✓' : '○'} {req.label}
                  </Text>
                ))}

                <Text style={styles.subLabel}>Tareas del combate</Text>
                {gate.tasks.map((task) => (
                  <View key={task.id} style={styles.rowBetween}>
                    <Text style={styles.taskLabel}>{task.label}</Text>
                    <Text style={styles.taskProgress}>
                      {task.progress}/{task.target} {task.unit}
                    </Text>
                  </View>
                ))}

                <Text style={styles.rewardLine}>
                  Recompensa: +{gate.rewardXp} XP · +{gate.rewardGold} monedas · +
                  {gate.rewardStatAll} todos · "{gate.rewardTitle}"
                </Text>

                {!gate.defeated ? (
                  isActive ? (
                    <Pressable
                      style={[
                        styles.victoryBtn,
                        !fightReady && styles.actionBtnDisabled,
                      ]}
                      disabled={!fightReady}
                      onPress={handleClaimVictory}
                    >
                      <Text
                        style={[
                          styles.victoryBtnText,
                          !fightReady && styles.actionBtnTextDisabled,
                        ]}
                      >
                        {fightReady
                          ? 'Reclamar victoria y ascender'
                          : 'Completa las tareas para vencer'}
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={[
                        styles.challengeBtn,
                        !challengeable && styles.actionBtnDisabled,
                      ]}
                      disabled={!challengeable}
                      onPress={() => handleStartBoss(gate.id)}
                    >
                      <Text
                        style={[
                          styles.actionBtnText,
                          !challengeable && styles.actionBtnTextDisabled,
                        ]}
                      >
                        {challengeable ? 'Desafiar Jefe' : 'Requisitos pendientes'}
                      </Text>
                    </Pressable>
                  )
                ) : null}
              </View>
            );
          })}
        </View>
      )}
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
  segmentRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.bg,
  },
  feedbackBox: {
    backgroundColor: 'rgba(34, 229, 139, 0.12)',
    borderColor: colors.success,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
  },
  feedbackText: {
    ...theme.typography.body,
    color: colors.success,
    textAlign: 'center',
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
  goldText: {
    ...theme.typography.mono,
    color: colors.gold,
  },
  buffRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  buffChip: {
    ...theme.typography.mono,
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  buffShield: {
    color: colors.gold,
    borderColor: colors.gold,
    backgroundColor: 'rgba(244, 197, 66, 0.12)',
  },
  mutedText: {
    ...theme.typography.body,
    color: colors.textMuted,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  itemDesc: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  priceText: {
    ...theme.typography.mono,
    color: colors.gold,
    marginTop: 2,
  },
  actionBtn: {
    backgroundColor: colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    minWidth: 74,
    alignItems: 'center',
  },
  equippedBtn: {
    backgroundColor: 'rgba(34, 229, 139, 0.12)',
    borderColor: colors.success,
    borderWidth: 1,
  },
  actionBtnDisabled: {
    backgroundColor: colors.surfaceElevated,
    borderColor: '#2a3c6e',
    borderWidth: 1,
    opacity: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.bg,
  },
  actionBtnTextDisabled: {
    color: colors.textSecondary,
  },
  bossCard: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: 6,
  },
  bossRank: {
    ...theme.typography.label,
  },
  defeatedTag: {
    ...theme.typography.label,
    color: colors.gold,
  },
  activeTag: {
    ...theme.typography.label,
    color: colors.danger,
  },
  bossName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  bossEpithet: {
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.textSecondary,
  },
  subLabel: {
    ...theme.typography.label,
    color: colors.textMuted,
    marginTop: 4,
  },
  reqText: {
    fontSize: 12,
  },
  taskLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  taskProgress: {
    ...theme.typography.mono,
    color: colors.primary,
  },
  rewardLine: {
    fontSize: 11,
    color: colors.gold,
    marginTop: 4,
  },
  challengeBtn: {
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  victoryBtn: {
    backgroundColor: colors.gold,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  victoryBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.bg,
  },
});
