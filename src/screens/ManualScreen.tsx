import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SystemAvatar } from '../components/SystemAvatars';
import { triggerLightHaptic } from '../hooks';
import {
  DAILY_XP_CAP,
  HUNTER_RANKS,
  MANUAL_CATEGORIES,
  MANUAL_GLOSSARY,
  MANUAL_LEGEND,
  MANUAL_QA,
  MANUAL_QUICK_SEARCHES,
  MANUAL_SECTIONS,
  applyXpGain,
  applyXpModifiers,
  calculateDerivedVitals,
  estimateE1RM,
  evaluateMissedDayPenalty,
  filterGlossary,
  filterManualQa,
  filterManualSections,
  getDailyDayType,
  parseAndValidateSystemBackup,
  type FlowNodeKind,
  type ManualCategory,
  type ManualDemoType,
  type ManualSection,
  type ManualTargetTab,
} from '../lib';
import { theme } from '../theme';

interface ManualScreenProps {
  hapticsEnabled: boolean;
  onNavigateToTab: (tab: ManualTargetTab) => void;
  onClose: () => void;
}

type ManualPillar = 'flows' | 'qa' | 'glossary';

const NODE_COLORS: Readonly<Record<FlowNodeKind, string>> = {
  action: '#38bdf8',
  decision: '#f5b82e',
  reward: '#22e58b',
  alert: '#ff4560',
};

function ManualLiveDemo({
  demoType,
  hapticsEnabled,
}: {
  demoType: ManualDemoType;
  hapticsEnabled: boolean;
}) {
  // Demo: offline
  const [airplaneMode, setAirplaneMode] = useState(true);

  // Demo: xp
  const [demoLevel, setDemoLevel] = useState(1);
  const [demoXp, setDemoXp] = useState(120);
  const [demoVit, setDemoVit] = useState(10);
  const [demoPts, setDemoPts] = useState(0);

  // Demo: missions
  const [demoDate, setDemoDate] = useState('2026-12-28'); // Monday
  const [demoShield, setDemoShield] = useState(false);

  // Demo: e1rm
  const [demoWeight, setDemoWeight] = useState(80);
  const [demoReps, setDemoReps] = useState(6);
  const [demoStall, setDemoStall] = useState(false);

  // Demo: focus
  const [demoFocusMin, setDemoFocusMin] = useState(25);

  // Demo: shop_gates
  const [hasDagger, setHasDagger] = useState(true);
  const [hasBlade, setHasBlade] = useState(false);

  // Demo: backup
  const [sampleMode, setSampleMode] = useState<'valid' | 'corrupt'>('valid');

  const tap = () => void triggerLightHaptic(hapticsEnabled);

  switch (demoType) {
    case 'offline': {
      const modules = ['Estado', 'Misiones', 'Entreno', 'Calendario'];
      return (
        <View style={demoStyles.box}>
          <View style={demoStyles.topRow}>
            <Text style={demoStyles.title}>PRUEBA EN VIVO · MODO SIN RED</Text>
            <Pressable
              style={[
                demoStyles.pill,
                airplaneMode ? demoStyles.pillCyan : demoStyles.pillIdle,
              ]}
              onPress={() => {
                setAirplaneMode((v) => !v);
                tap();
              }}
            >
              <Ionicons
                name={airplaneMode ? 'airplane' : 'wifi'}
                size={13}
                color={airplaneMode ? theme.colors.bg : theme.colors.text}
              />
              <Text
                style={[
                  demoStyles.pillText,
                  airplaneMode && { color: theme.colors.bg },
                ]}
              >
                {airplaneMode ? 'Sin internet' : 'Con red'}
              </Text>
            </Pressable>
          </View>
          <View style={demoStyles.grid2}>
            {modules.map((name) => (
              <View key={name} style={demoStyles.statusTile}>
                <View style={demoStyles.dotGreen} />
                <Text style={demoStyles.tileText}>{name}</Text>
                <Text style={demoStyles.tileTag}>LOCAL OK</Text>
              </View>
            ))}
          </View>
        </View>
      );
    }

    case 'xp': {
      const currentVitals = calculateDerivedVitals(demoLevel, demoVit, 10);
      const req = 200 + (demoLevel - 1) * 40;
      const pct = Math.min(100, Math.round((demoXp / req) * 100));

      const addXp = (amount: number) => {
        const res = applyXpGain(
          {
            level: demoLevel,
            xp: demoXp,
            totalXp: demoXp,
            statPoints: demoPts,
            defeatedBossRanks: [],
          },
          amount,
        );
        setDemoLevel(res.level);
        setDemoXp(res.xp);
        setDemoPts(res.statPoints);
        tap();
      };

      return (
        <View style={demoStyles.box}>
          <View style={demoStyles.topRow}>
            <Text style={demoStyles.title}>PRUEBA EN VIVO · SIMULADOR XP</Text>
            <Text style={demoStyles.readout}>
              Nv.{demoLevel} · HP {currentVitals.maxHp} · {demoPts} pts
            </Text>
          </View>
          <View style={demoStyles.track}>
            <View style={[demoStyles.fill, { width: `${pct}%` }]} />
          </View>
          <Text style={demoStyles.subReadout}>
            {demoXp} / {req} XP ({pct}%)
          </Text>
          <View style={demoStyles.btnRow}>
            <Pressable style={demoStyles.actBtn} onPress={() => addXp(60)}>
              <Text style={demoStyles.actBtnText}>+60 XP</Text>
            </Pressable>
            <Pressable style={demoStyles.actBtn} onPress={() => addXp(150)}>
              <Text style={demoStyles.actBtnText}>+150 XP</Text>
            </Pressable>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoVit((v) => v + 1);
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>+1 VIT</Text>
            </Pressable>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoLevel(1);
                setDemoXp(120);
                setDemoVit(10);
                setDemoPts(0);
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>Reset</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    case 'missions': {
      const dayType = getDailyDayType(demoDate);
      const dayMeta = {
        training: { label: 'Entrenamiento', xp: 155, color: theme.colors.primary },
        light: { label: 'Recuperación', xp: 95, color: theme.colors.warning },
        rest: { label: 'Descanso', xp: 60, color: theme.colors.success },
      }[dayType];
      const penaltyEval = evaluateMissedDayPenalty({
        lastCompletedDate: '2026-12-28',
        todayIso: '2026-12-30',
        penaltiesEnabled: true,
        currentXp: 120,
        currentGold: 200,
        hasStreakShield: demoShield,
        streakShieldUsedThisWeek: false,
      });

      return (
        <View style={demoStyles.box}>
          <View style={demoStyles.topRow}>
            <Text style={demoStyles.title}>PRUEBA EN VIVO · DÍA Y ESCUDO</Text>
            <Text style={[demoStyles.readout, { color: dayMeta.color }]}>
              {dayMeta.label}
            </Text>
          </View>
          <View style={demoStyles.btnRow}>
            {[
              { label: 'Lun', iso: '2026-12-28' },
              { label: 'Jue', iso: '2026-12-24' },
              { label: 'Dom', iso: '2026-12-27' },
            ].map((d) => (
              <Pressable
                key={d.label}
                style={[
                  demoStyles.actBtnAlt,
                  demoDate === d.iso && demoStyles.actBtnSelected,
                ]}
                onPress={() => {
                  setDemoDate(d.iso);
                  tap();
                }}
              >
                <Text
                  style={[
                    demoStyles.actBtnAltText,
                    demoDate === d.iso && { color: theme.colors.bg },
                  ]}
                >
                  {d.label}
                </Text>
              </Pressable>
            ))}
            <Pressable
              style={[
                demoStyles.actBtnAlt,
                demoShield && { borderColor: theme.colors.gold, backgroundColor: 'rgba(244,197,66,0.18)' },
              ]}
              onPress={() => {
                setDemoShield((s) => !s);
                tap();
              }}
            >
              <Text style={[demoStyles.actBtnAltText, demoShield && { color: theme.colors.gold }]}>
                {demoShield ? 'Escudo ON' : 'Escudo OFF'}
              </Text>
            </Pressable>
          </View>
          <View style={demoStyles.track}>
            <View
              style={[
                demoStyles.fill,
                {
                  width: `${Math.round((dayMeta.xp / DAILY_XP_CAP) * 100)}%`,
                  backgroundColor: dayMeta.color,
                },
              ]}
            />
          </View>
          <Text style={demoStyles.subReadout}>
            {dayMeta.xp}/{DAILY_XP_CAP} XP · Si faltas 1 día:{' '}
            {penaltyEval.usedStreakShield
              ? 'Escudo absorbe el fallo'
              : `Penalización (-${penaltyEval.xpLost} XP, -${penaltyEval.goldLost} oro)`}
          </Text>
        </View>
      );
    }

    case 'e1rm': {
      const e1rm = estimateE1RM(demoWeight, demoReps);
      return (
        <View style={demoStyles.box}>
          <View style={demoStyles.topRow}>
            <Text style={demoStyles.title}>PRUEBA EN VIVO · CALCULADORA e1RM</Text>
            <Text style={demoStyles.bigNumber}>{e1rm} kg</Text>
          </View>
          <View style={demoStyles.btnRow}>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoWeight((w) => Math.max(5, w - 5));
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>-5 kg</Text>
            </Pressable>
            <Text style={demoStyles.centerVal}>{demoWeight} kg</Text>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoWeight((w) => w + 5);
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>+5 kg</Text>
            </Pressable>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoReps((r) => Math.max(1, r - 1));
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>-1 rep</Text>
            </Pressable>
            <Text style={demoStyles.centerVal}>{demoReps}r</Text>
            <Pressable
              style={demoStyles.actBtnAlt}
              onPress={() => {
                setDemoReps((r) => Math.min(20, r + 1));
                tap();
              }}
            >
              <Text style={demoStyles.actBtnAltText}>+1 rep</Text>
            </Pressable>
          </View>
          <Pressable
            style={[
              demoStyles.stallBar,
              demoStall && demoStyles.stallBarActive,
            ]}
            onPress={() => {
              setDemoStall((s) => !s);
              tap();
            }}
          >
            <Ionicons
              name={demoStall ? 'warning' : 'trending-up'}
              size={14}
              color={demoStall ? theme.colors.warning : theme.colors.success}
            />
            <Text
              style={[
                demoStyles.stallText,
                { color: demoStall ? theme.colors.warning : theme.colors.success },
              ]}
            >
              {demoStall
                ? 'Stall detectado (3 sesiones planas): considera Deload'
                : 'Toca aquí para simular 3 sesiones iguales'}
            </Text>
          </Pressable>
        </View>
      );
    }

    case 'focus': {
      const xp = Math.max(10, Math.round(demoFocusMin * 1.2));
      const gold = Math.max(5, Math.round(demoFocusMin * 0.4));
      return (
        <View style={demoStyles.box}>
          <Text style={demoStyles.title}>PRUEBA EN VIVO · BLOQUE POMODORO</Text>
          <View style={demoStyles.btnRow}>
            {[15, 25, 45, 60].map((m) => (
              <Pressable
                key={m}
                style={[
                  demoStyles.actBtnAlt,
                  demoFocusMin === m && demoStyles.actBtnSelected,
                ]}
                onPress={() => {
                  setDemoFocusMin(m);
                  tap();
                }}
              >
                <Text
                  style={[
                    demoStyles.actBtnAltText,
                    demoFocusMin === m && { color: theme.colors.bg },
                  ]}
                >
                  {m}m
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={demoStyles.kpiStrip}>
            <View style={demoStyles.kpiCell}>
              <Text style={demoStyles.kpiLbl}>XP</Text>
              <Text style={demoStyles.kpiNum}>+{xp}</Text>
            </View>
            <View style={demoStyles.kpiCell}>
              <Text style={demoStyles.kpiLbl}>ORO</Text>
              <Text style={[demoStyles.kpiNum, { color: theme.colors.gold }]}>+{gold}</Text>
            </View>
            <View style={demoStyles.kpiCell}>
              <Text style={demoStyles.kpiLbl}>STATS</Text>
              <Text style={[demoStyles.kpiNum, { color: '#a855f7' }]}>
                {demoFocusMin >= 25 ? '+INT/PER' : '+PER'}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    case 'shop_gates': {
      const totalXp = applyXpModifiers(40, {
        flatXp: hasDagger ? 5 : 0,
        xpPercent: hasBlade ? 0.12 : 0,
        goldPercent: 0,
        hasStreakShield: false,
        statCapAll: 0,
        statCapPerStat: {},
      });
      return (
        <View style={demoStyles.box}>
          <View style={demoStyles.topRow}>
            <Text style={demoStyles.title}>PRUEBA EN VIVO · BUFFS Y RANGOS</Text>
            <Text style={demoStyles.readout}>40 XP base → {totalXp} XP</Text>
          </View>
          <View style={demoStyles.btnRow}>
            <Pressable
              style={[
                demoStyles.actBtnAlt,
                hasDagger && demoStyles.actBtnSelected,
              ]}
              onPress={() => {
                setHasDagger((v) => !v);
                tap();
              }}
            >
              <Text style={[demoStyles.actBtnAltText, hasDagger && { color: theme.colors.bg }]}>
                Daga (+5 XP)
              </Text>
            </Pressable>
            <Pressable
              style={[
                demoStyles.actBtnAlt,
                hasBlade && demoStyles.actBtnSelected,
              ]}
              onPress={() => {
                setHasBlade((v) => !v);
                tap();
              }}
            >
              <Text style={[demoStyles.actBtnAltText, hasBlade && { color: theme.colors.bg }]}>
                Espada (+12%)
              </Text>
            </Pressable>
          </View>
          <View style={demoStyles.rankLadder}>
            {HUNTER_RANKS.map((r, i) => (
              <View key={r} style={demoStyles.rankStep}>
                <View
                  style={[
                    demoStyles.rankDot,
                    { borderColor: theme.colors.ranks[r] },
                  ]}
                >
                  <Text style={[demoStyles.rankDotText, { color: theme.colors.ranks[r] }]}>
                    {r}
                  </Text>
                </View>
                {i < HUNTER_RANKS.length - 1 ? (
                  <Text style={demoStyles.rankArrow}>›</Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      );
    }

    case 'backup': {
      const sampleJson =
        sampleMode === 'valid'
          ? JSON.stringify({
              schemaVersion: 1,
              data: {
                player: {
                  level: 4,
                  stats: { STR: 12, VIT: 12, AGI: 11, INT: 10, PER: 10 },
                },
                quests: [],
                workouts: [],
                weightLog: [],
                focusSessions: [],
                inventory: [],
              },
            })
          : '{ "schemaVersion": 1, roto...';
      const check = parseAndValidateSystemBackup(sampleJson);

      return (
        <View style={demoStyles.box}>
          <Text style={demoStyles.title}>PRUEBA EN VIVO · VALIDADOR JSON</Text>
          <View style={demoStyles.btnRow}>
            <Pressable
              style={[
                demoStyles.actBtnAlt,
                sampleMode === 'valid' && demoStyles.actBtnSelected,
              ]}
              onPress={() => {
                setSampleMode('valid');
                tap();
              }}
            >
              <Text
                style={[
                  demoStyles.actBtnAltText,
                  sampleMode === 'valid' && { color: theme.colors.bg },
                ]}
              >
                JSON Sano
              </Text>
            </Pressable>
            <Pressable
              style={[
                demoStyles.actBtnAlt,
                sampleMode === 'corrupt' && { borderColor: theme.colors.danger, backgroundColor: 'rgba(255,69,96,0.2)' },
              ]}
              onPress={() => {
                setSampleMode('corrupt');
                tap();
              }}
            >
              <Text
                style={[
                  demoStyles.actBtnAltText,
                  sampleMode === 'corrupt' && { color: theme.colors.danger },
                ]}
              >
                JSON Roto
              </Text>
            </Pressable>
          </View>
          <View
            style={[
              demoStyles.stallBar,
              check.ok ? demoStyles.okBar : demoStyles.errBar,
            ]}
          >
            <Ionicons
              name={check.ok ? 'shield-checkmark' : 'close-circle'}
              size={15}
              color={check.ok ? theme.colors.success : theme.colors.danger}
            />
            <Text
              style={[
                demoStyles.stallText,
                { color: check.ok ? theme.colors.success : theme.colors.danger },
              ]}
            >
              {check.ok
                ? 'Válido: listo para importar sin errores'
                : `Bloqueado: ${check.error}`}
            </Text>
          </View>
        </View>
      );
    }
  }
}

export function ManualScreen({
  hapticsEnabled,
  onNavigateToTab,
  onClose,
}: ManualScreenProps) {
  const [pillar, setPillar] = useState<ManualPillar>('flows');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ManualCategory>('all');
  const [tourIndex, setTourIndex] = useState(0);
  const [showAllCards, setShowAllCards] = useState(false);
  const [openQaId, setOpenQaId] = useState<string | null>(MANUAL_QA[0]?.id ?? null);

  const sections = useMemo(
    () => filterManualSections(MANUAL_SECTIONS, query, category),
    [query, category],
  );

  const qaItems = useMemo(
    () => filterManualQa(MANUAL_QA, query, category),
    [query, category],
  );

  const glossary = useMemo(
    () => filterGlossary(MANUAL_GLOSSARY, query),
    [query],
  );

  const isFiltering = query.trim().length > 0 || category !== 'all';
  const safeTourIndex = sections.length > 0 ? Math.min(tourIndex, sections.length - 1) : 0;
  const visibleSections: ManualSection[] =
    showAllCards || isFiltering
      ? sections
      : sections[safeTourIndex]
        ? [sections[safeTourIndex]]
        : [];

  const handleNavigate = (tab: ManualTargetTab) => {
    void triggerLightHaptic(hapticsEnabled);
    onNavigateToTab(tab);
  };

  const handleQuickSearch = (term: string) => {
    setQuery(term);
    setCategory('all');
    void triggerLightHaptic(hapticsEnabled);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header + Search */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>GUÍA DEL CAZADOR</Text>
            <Text style={styles.title}>Centro Visual del Sistema</Text>
          </View>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={16} color={theme.colors.text} />
            <Text style={styles.closeBtnText}>Volver</Text>
          </Pressable>
        </View>

        {/* Pillars inspired by La Cantera */}
        <View style={styles.pillarRow}>
          <Pressable
            style={[styles.pillarBtn, pillar === 'flows' && styles.pillarActive]}
            onPress={() => {
              setPillar('flows');
              void triggerLightHaptic(hapticsEnabled);
            }}
          >
            <Text style={[styles.pillarText, pillar === 'flows' && styles.pillarTextActive]}>
              Flujos ({MANUAL_SECTIONS.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.pillarBtn, pillar === 'qa' && styles.pillarActive]}
            onPress={() => {
              setPillar('qa');
              void triggerLightHaptic(hapticsEnabled);
            }}
          >
            <Text style={[styles.pillarText, pillar === 'qa' && styles.pillarTextActive]}>
              Dudas ({MANUAL_QA.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.pillarBtn, pillar === 'glossary' && styles.pillarActive]}
            onPress={() => {
              setPillar('glossary');
              void triggerLightHaptic(hapticsEnabled);
            }}
          >
            <Text style={[styles.pillarText, pillar === 'glossary' && styles.pillarTextActive]}>
              Glosario ({MANUAL_GLOSSARY.length})
            </Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={17} color={theme.colors.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar: stall, rango, calendario, respaldo..."
            placeholderTextColor={theme.colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={theme.colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.quickRow}>
          {MANUAL_QUICK_SEARCHES.map((term) => (
            <Pressable
              key={term}
              style={styles.quickChip}
              onPress={() => handleQuickSearch(term)}
            >
              <Text style={styles.quickChipText}>{term}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {pillar !== 'glossary' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {MANUAL_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <Pressable
                key={cat.key}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => {
                  setCategory(cat.key);
                  setTourIndex(0);
                  void triggerLightHaptic(hapticsEnabled);
                }}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* PILAR 1: FLUJOS Y DEMOS INTERACTIVAS */}
      {pillar === 'flows' ? (
        <>
          <View style={styles.legendBar}>
            {MANUAL_LEGEND.map((item) => (
              <View key={item.kind} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: NODE_COLORS[item.kind] }]} />
                <Text style={styles.legendText}>{item.label}</Text>
              </View>
            ))}
          </View>

          {!isFiltering ? (
            <View style={styles.tourControls}>
              <View style={styles.dotsRow}>
                {sections.map((s, idx) => (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setTourIndex(idx);
                      setShowAllCards(false);
                      void triggerLightHaptic(hapticsEnabled);
                    }}
                    style={[
                      styles.tourDot,
                      !showAllCards && idx === safeTourIndex && styles.tourDotActive,
                    ]}
                  />
                ))}
              </View>
              <Pressable
                style={styles.toggleAllBtn}
                onPress={() => {
                  setShowAllCards((v) => !v);
                  void triggerLightHaptic(hapticsEnabled);
                }}
              >
                <Text style={styles.toggleAllText}>
                  {showAllCards ? 'Modo Tour' : 'Ver todos'}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {visibleSections.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin módulos para "{query}".</Text>
            </View>
          ) : (
            visibleSections.map((section) => (
              <View key={section.id} style={styles.visualCard}>
                <View style={styles.visualHeader}>
                  <SystemAvatar avatar={section.avatar} size={62} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.moduleTag}>
                      MÓDULO 0{section.order} · {section.categoryLabel.toUpperCase()}
                    </Text>
                    <Text style={styles.visualTitle}>{section.title}</Text>
                    <Text style={styles.visualSummary}>{section.summary}</Text>
                  </View>
                </View>

                {/* Interactive live demo */}
                <ManualLiveDemo demoType={section.demoType} hapticsEnabled={hapticsEnabled} />

                {/* 2x2 Visual Flow Nodes */}
                <View style={styles.flowGrid}>
                  {section.flowNodes.map((node) => {
                    const accent = NODE_COLORS[node.kind];
                    return (
                      <View
                        key={`${section.id}-node-${node.step}`}
                        style={[styles.flowNode, { borderLeftColor: accent }]}
                      >
                        <Text style={[styles.flowStep, { color: accent }]}>
                          {node.step}. {node.label}
                        </Text>
                        <Text style={styles.flowCaption}>{node.caption}</Text>
                      </View>
                    );
                  })}
                </View>

                {/* Undo hint (La Cantera style) */}
                <View style={styles.undoBox}>
                  <Ionicons name="arrow-undo-outline" size={15} color={theme.colors.warning} />
                  <Text style={styles.undoText}>{section.undoHint}</Text>
                </View>

                <View style={styles.cardFooter}>
                  <Pressable
                    style={styles.goBtn}
                    onPress={() => handleNavigate(section.targetTab)}
                  >
                    <Text style={styles.goBtnText}>{section.targetLabel}</Text>
                    <Ionicons name="arrow-forward" size={15} color={theme.colors.bg} />
                  </Pressable>
                </View>
              </View>
            ))
          )}

          {!showAllCards && !isFiltering && sections.length > 1 ? (
            <View style={styles.stepperRow}>
              <Pressable
                style={[styles.stepBtn, safeTourIndex === 0 && styles.stepBtnDisabled]}
                disabled={safeTourIndex === 0}
                onPress={() => {
                  setTourIndex((i) => Math.max(0, i - 1));
                  void triggerLightHaptic(hapticsEnabled);
                }}
              >
                <Ionicons name="chevron-back" size={16} color={theme.colors.text} />
                <Text style={styles.stepBtnText}>Anterior</Text>
              </Pressable>
              <Text style={styles.stepCounter}>
                {safeTourIndex + 1} / {sections.length}
              </Text>
              <Pressable
                style={[
                  styles.stepBtn,
                  safeTourIndex >= sections.length - 1 && styles.stepBtnDisabled,
                ]}
                disabled={safeTourIndex >= sections.length - 1}
                onPress={() => {
                  setTourIndex((i) => Math.min(sections.length - 1, i + 1));
                  void triggerLightHaptic(hapticsEnabled);
                }}
              >
                <Text style={styles.stepBtnText}>Siguiente</Text>
                <Ionicons name="chevron-forward" size={16} color={theme.colors.text} />
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}

      {/* PILAR 2: DUDAS RÁPIDAS (Q&A estilo La Cantera) */}
      {pillar === 'qa' ? (
        <View style={{ gap: theme.spacing.md }}>
          {qaItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin dudas para "{query}".</Text>
            </View>
          ) : (
            qaItems.map((qa) => {
              const open = openQaId === qa.id || isFiltering;
              return (
                <View
                  key={qa.id}
                  style={[styles.qaCard, open && styles.qaCardOpen]}
                >
                  <Pressable
                    onPress={() => {
                      setOpenQaId((cur) => (cur === qa.id ? null : qa.id));
                      void triggerLightHaptic(hapticsEnabled);
                    }}
                    style={{ gap: theme.spacing.sm }}
                  >
                    <View style={styles.qaTopRow}>
                      <Text style={styles.qaQuestion}>{qa.question}</Text>
                      <Ionicons
                        name={open ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={theme.colors.primary}
                      />
                    </View>
                    <View style={styles.quickAnswerPill}>
                      <Ionicons name="bulb-outline" size={15} color={theme.colors.primary} />
                      <Text style={styles.quickAnswerText}>{qa.shortAnswer}</Text>
                    </View>
                  </Pressable>

                  {open ? (
                    <View style={styles.qaBody}>
                      <Text style={styles.qaWhy}>{qa.why}</Text>
                      {qa.solutionSteps.map((step, i) => (
                        <View key={`${qa.id}-${i}`} style={styles.qaStepRow}>
                          <View style={styles.qaStepBadge}>
                            <Text style={styles.qaStepNum}>{i + 1}</Text>
                          </View>
                          <Text style={styles.qaStepText}>{step}</Text>
                        </View>
                      ))}
                      <Pressable
                        style={styles.goBtn}
                        onPress={() => handleNavigate(qa.targetTab)}
                      >
                        <Text style={styles.goBtnText}>{qa.targetLabel}</Text>
                        <Ionicons name="arrow-forward" size={15} color={theme.colors.bg} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {/* PILAR 3: GLOSARIO VISUAL */}
      {pillar === 'glossary' ? (
        <View style={styles.glossaryGrid}>
          {glossary.map((entry) => (
            <View key={entry.term} style={styles.glossaryTile}>
              <Text style={styles.glossaryTerm}>{entry.term}</Text>
              <Text style={styles.glossaryMeaning}>{entry.meaning}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const demoStyles = StyleSheet.create({
  box: {
    backgroundColor: theme.colors.bg,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: theme.colors.primary,
  },
  readout: {
    ...theme.typography.mono,
    fontSize: 11,
    color: theme.colors.success,
  },
  bigNumber: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  subReadout: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  pillCyan: {
    backgroundColor: theme.colors.primary,
  },
  pillIdle: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.text,
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusTile: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  dotGreen: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.success,
  },
  tileText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text,
  },
  tileTag: {
    fontSize: 9,
    fontWeight: '800',
    color: theme.colors.success,
  },
  track: {
    height: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  actBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  actBtnAlt: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  actBtnSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  actBtnAltText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text,
  },
  centerVal: {
    ...theme.typography.mono,
    color: theme.colors.text,
    minWidth: 34,
    textAlign: 'center',
  },
  stallBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  stallBarActive: {
    borderColor: theme.colors.warning,
    backgroundColor: 'rgba(245, 184, 46, 0.12)',
  },
  okBar: {
    borderColor: theme.colors.success,
    backgroundColor: 'rgba(34, 229, 139, 0.12)',
  },
  errBar: {
    borderColor: theme.colors.danger,
    backgroundColor: 'rgba(255, 69, 96, 0.12)',
  },
  stallText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
  },
  kpiStrip: {
    flexDirection: 'row',
    gap: 6,
  },
  kpiCell: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 6,
  },
  kpiLbl: {
    fontSize: 9,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  kpiNum: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  rankLadder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  rankStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rankDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankDotText: {
    fontSize: 12,
    fontWeight: '900',
  },
  rankArrow: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  eyebrow: {
    ...theme.typography.label,
    color: theme.colors.primary,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.text,
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
  },
  pillarRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pillarBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
  },
  pillarActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  pillarText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.textSecondary,
  },
  pillarTextActive: {
    color: theme.colors.bg,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 13,
    paddingVertical: 0,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  quickChipText: {
    ...theme.typography.mono,
    fontSize: 10,
    color: theme.colors.primary,
  },
  catRow: {
    gap: 6,
  },
  catChip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: theme.colors.surface,
  },
  catChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  catChipTextActive: {
    color: theme.colors.primary,
  },
  legendBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  tourControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tourDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
  },
  tourDotActive: {
    width: 22,
    backgroundColor: theme.colors.primary,
  },
  toggleAllBtn: {
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  toggleAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  visualCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  visualHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  moduleTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: theme.colors.primary,
  },
  visualTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.text,
  },
  visualSummary: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.textSecondary,
  },
  flowGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flowNode: {
    width: '48%',
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 3,
    borderRadius: theme.radius.sm,
    padding: 9,
    gap: 2,
  },
  flowStep: {
    fontSize: 12,
    fontWeight: '800',
  },
  flowCaption: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  undoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 184, 46, 0.1)',
    borderColor: theme.colors.warning,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 10,
  },
  undoText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.text,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  goBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  goBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stepBtnDisabled: {
    opacity: 0.4,
    borderColor: theme.colors.border,
  },
  stepBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
  },
  stepCounter: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  qaCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  qaCardOpen: {
    borderColor: theme.colors.borderActive,
  },
  qaTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  qaQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.text,
  },
  quickAnswerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.bg,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderLeftColor: theme.colors.primary,
    borderLeftWidth: 3.5,
    borderRadius: theme.radius.sm,
    padding: 10,
  },
  quickAnswerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },
  qaBody: {
    gap: 8,
    paddingTop: 4,
  },
  qaWhy: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  qaStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qaStepBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaStepNum: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.bg,
  },
  qaStepText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.text,
  },
  glossaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  glossaryTile: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 4,
  },
  glossaryTerm: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  glossaryMeaning: {
    fontSize: 11,
    lineHeight: 16,
    color: theme.colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
  },
});
