import { useEffect, useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { triggerSuccessHaptic, useTheme } from '../hooks';
import type { CelebrationEvent } from '../lib';
import { theme, type ThemePalette } from '../theme';
import { RankHexBadge } from './RankHexBadge';

interface CelebrationModalProps {
  event: CelebrationEvent | null;
  hapticsEnabled: boolean;
  onClose: () => void;
}

export function CelebrationModal({
  event,
  hapticsEnabled,
  onClose,
}: CelebrationModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (event) {
      void triggerSuccessHaptic(hapticsEnabled);
    }
  }, [event?.id, hapticsEnabled]);

  const badgeColor = event?.accentTier
    ? colors.ranks[event.accentTier]
    : colors.accent;

  return (
    <Modal
      visible={event !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={[styles.card, { borderColor: badgeColor }]}>
          <Text style={[styles.eyebrow, { color: badgeColor }]}>
            {event?.eyebrow ?? ''}
          </Text>

          <RankHexBadge
            label={event?.badgeLabel ?? ''}
            color={badgeColor}
            bgColor={colors.surfaceElevated}
            borderColor={badgeColor}
            size={88}
          />

          <Text style={styles.title}>{event?.title ?? ''}</Text>
          <Text style={styles.subtitle}>{event?.subtitle ?? ''}</Text>

          <Pressable
            style={[styles.btn, { backgroundColor: badgeColor }]}
            onPress={onClose}
          >
            <Text style={styles.btnText}>Continuar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(5, 8, 20, 0.86)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: theme.spacing.xl,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderRadius: theme.radius.lg,
      paddingVertical: theme.spacing.xl,
      paddingHorizontal: theme.spacing.lg,
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    eyebrow: {
      ...theme.typography.label,
      fontSize: 11,
      letterSpacing: 2,
    },
    title: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    btn: {
      width: '100%',
      borderRadius: theme.radius.md,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: theme.spacing.xs,
    },
    btnText: {
      fontSize: 14,
      fontWeight: '900',
      color: '#050814',
    },
  });
