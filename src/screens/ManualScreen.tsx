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
  MANUAL_CATEGORIES,
  MANUAL_GLOSSARY,
  MANUAL_QUICK_SEARCHES,
  MANUAL_SECTIONS,
  filterGlossary,
  filterManualSections,
  type ManualCategory,
  type ManualTargetTab,
} from '../lib';
import { theme } from '../theme';

interface ManualScreenProps {
  hapticsEnabled: boolean;
  onNavigateToTab: (tab: ManualTargetTab) => void;
  onClose: () => void;
}

export function ManualScreen({
  hapticsEnabled,
  onNavigateToTab,
  onClose,
}: ManualScreenProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ManualCategory>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>(['welcome']);

  const sections = useMemo(
    () => filterManualSections(MANUAL_SECTIONS, query, category),
    [query, category],
  );

  const glossary = useMemo(
    () => filterGlossary(MANUAL_GLOSSARY, query),
    [query],
  );

  const toggleSection = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    void triggerLightHaptic(hapticsEnabled);
  };

  const handleQuickSearch = (term: string) => {
    setQuery(term);
    setCategory('all');
    const matched = filterManualSections(MANUAL_SECTIONS, term, 'all');
    setExpandedIds(matched.map((s) => s.id));
    void triggerLightHaptic(hapticsEnabled);
  };

  const handleNavigate = (tab: ManualTargetTab) => {
    void triggerLightHaptic(hapticsEnabled);
    onNavigateToTab(tab);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroText}>
            <Text style={styles.eyebrow}>GUÍA DEL CAZADOR</Text>
            <Text style={styles.title}>Manual Interactivo</Text>
            <Text style={styles.subtitle}>
              Todo lo que necesitas para dominar cada módulo de The System.
            </Text>
          </View>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={18} color={theme.colors.text} />
            <Text style={styles.closeBtnText}>Volver</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons
            name="search-outline"
            size={18}
            color={theme.colors.primary}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar: stall, penalización, TDEE, respaldo..."
            placeholderTextColor={theme.colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.colors.textSecondary}
              />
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
                void triggerLightHaptic(hapticsEnabled);
              }}
            >
              <Text
                style={[styles.catChipText, active && styles.catChipTextActive]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {sections.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons
            name="search-outline"
            size={28}
            color={theme.colors.textMuted}
          />
          <Text style={styles.emptyText}>
            No encontramos secciones para "{query}". Prueba otra palabra clave.
          </Text>
        </View>
      ) : (
        sections.map((section) => {
          const expanded =
            query.trim().length > 0 || expandedIds.includes(section.id);

          return (
            <View
              key={section.id}
              style={[
                styles.sectionCard,
                expanded && styles.sectionCardExpanded,
              ]}
            >
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection(section.id)}
              >
                <SystemAvatar avatar={section.avatar} size={58} />
                <View style={styles.sectionHeaderText}>
                  <Text style={styles.sectionCategory}>
                    {section.order}. {section.categoryLabel.toUpperCase()}
                  </Text>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={styles.sectionSummary} numberOfLines={expanded ? 3 : 2}>
                    {section.summary}
                  </Text>
                </View>
                <Ionicons
                  name={expanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={expanded ? theme.colors.primary : theme.colors.textSecondary}
                />
              </Pressable>

              {expanded ? (
                <View style={styles.sectionBody}>
                  <View style={styles.divider} />

                  <Text style={styles.blockTitle}>CÓMO USARLO</Text>
                  <View style={styles.listGap}>
                    {section.steps.map((step, index) => (
                      <View key={`${section.id}-step-${index}`} style={styles.stepRow}>
                        <View style={styles.stepBadge}>
                          <Text style={styles.stepNum}>{index + 1}</Text>
                        </View>
                        <Text style={styles.bodyText}>{step}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.exampleBox}>
                    <View style={styles.exampleHeader}>
                      <Ionicons
                        name="flash-outline"
                        size={15}
                        color={theme.colors.primary}
                      />
                      <Text style={styles.exampleTitle}>EJEMPLO PRÁCTICO</Text>
                    </View>
                    <Text style={styles.exampleText}>{section.example}</Text>
                  </View>

                  <Text style={styles.blockTitle}>TIPS Y ERRORES COMUNES</Text>
                  <View style={styles.listGap}>
                    {section.tips.map((tip, index) => (
                      <View key={`${section.id}-tip-${index}`} style={styles.tipRow}>
                        <Ionicons
                          name="alert-circle-outline"
                          size={15}
                          color={theme.colors.warning}
                          style={{ marginTop: 2 }}
                        />
                        <Text style={styles.tipText}>{tip}</Text>
                      </View>
                    ))}
                  </View>

                  <Pressable
                    style={styles.goBtn}
                    onPress={() => handleNavigate(section.targetTab)}
                  >
                    <Text style={styles.goBtnText}>{section.targetLabel}</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={16}
                      color={theme.colors.bg}
                    />
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        })
      )}

      <View style={styles.glossaryCard}>
        <View style={styles.glossaryHeader}>
          <Ionicons
            name="book-outline"
            size={18}
            color={theme.colors.primary}
          />
          <Text style={styles.glossaryTitle}>GLOSARIO RÁPIDO</Text>
        </View>

        {glossary.length === 0 ? (
          <Text style={styles.emptyText}>
            Sin siglas coincidentes con "{query}".
          </Text>
        ) : (
          glossary.map((entry) => (
            <View key={entry.term} style={styles.glossaryRow}>
              <Text style={styles.glossaryTerm}>{entry.term}</Text>
              <Text style={styles.glossaryMeaning}>{entry.meaning}</Text>
            </View>
          ))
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
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  heroText: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    ...theme.typography.label,
    color: theme.colors.primary,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
    color: theme.colors.text,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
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
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  quickChip: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  quickChipText: {
    ...theme.typography.mono,
    fontSize: 11,
    color: theme.colors.primary,
  },
  catRow: {
    gap: theme.spacing.xs,
    paddingVertical: 2,
  },
  catChip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface,
  },
  catChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  catChipTextActive: {
    color: theme.colors.bg,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
  },
  sectionCardExpanded: {
    borderColor: theme.colors.borderActive,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  sectionHeaderText: {
    flex: 1,
    gap: 2,
  },
  sectionCategory: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: theme.colors.primary,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.text,
  },
  sectionSummary: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.textSecondary,
  },
  sectionBody: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  blockTitle: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  listGap: {
    gap: theme.spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  stepBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  bodyText: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
  },
  exampleBox: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: 6,
  },
  exampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exampleTitle: {
    ...theme.typography.label,
    color: theme.colors.primary,
  },
  exampleText: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.text,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
  goBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    marginTop: theme.spacing.xs,
  },
  goBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  glossaryCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  glossaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  glossaryTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  glossaryRow: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.sm,
    gap: 2,
  },
  glossaryTerm: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  glossaryMeaning: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
});
