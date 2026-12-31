import { evaluateAchievements } from './achievements';
import type { SystemState } from './storage';
import type { HunterRank } from './types';
import {
  HUNTER_RANKS,
  RANK_TITLES,
  STAT_POINTS_PER_LEVEL,
} from './xp';

export type CelebrationKind = 'level_up' | 'rank_up' | 'achievement';

export interface CelebrationEvent {
  id: string;
  kind: CelebrationKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  accentTier?: HunterRank;
}

export function detectCelebrationEvents(
  prev: SystemState,
  next: SystemState,
): CelebrationEvent[] {
  const events: CelebrationEvent[] = [];

  const prevRankIdx = HUNTER_RANKS.indexOf(prev.player.rank);
  const nextRankIdx = HUNTER_RANKS.indexOf(next.player.rank);
  if (nextRankIdx > prevRankIdx) {
    events.push({
      id: `rank-${next.player.rank}-${next.updatedAt}`,
      kind: 'rank_up',
      eyebrow: 'ASCENSO DE RANGO',
      title: `¡RANGO ${next.player.rank} ALCANZADO!`,
      subtitle: next.player.activeTitle ?? RANK_TITLES[next.player.rank],
      badgeLabel: next.player.rank,
      accentTier: next.player.rank,
    });
  }

  if (next.player.level > prev.player.level) {
    const gained = next.player.level - prev.player.level;
    const pts = gained * STAT_POINTS_PER_LEVEL;
    events.push({
      id: `lvl-${next.player.level}-${next.updatedAt}`,
      kind: 'level_up',
      eyebrow: 'SUBIDA DE NIVEL',
      title: `¡NIVEL ${next.player.level}!`,
      subtitle: `+${pts} puntos libres · HP y MP restaurados.`,
      badgeLabel: `Nv.${next.player.level}`,
    });
  }

  const prevAchs = evaluateAchievements(prev);
  const nextAchs = evaluateAchievements(next);
  const prevUnlocked = new Set(
    prevAchs.filter((a) => a.unlocked).map((a) => a.id),
  );

  for (const ach of nextAchs) {
    if (ach.unlocked && !prevUnlocked.has(ach.id)) {
      events.push({
        id: `ach-${ach.id}`,
        kind: 'achievement',
        eyebrow: 'LOGRO DESBLOQUEADO',
        title: ach.title,
        subtitle: ach.description,
        badgeLabel: ach.tier,
        accentTier: ach.tier,
      });
    }
  }

  return events;
}
