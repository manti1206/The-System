import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '../hooks';
import {
  buildMonthGrid,
  estimateE1RM,
  formatDisplayDate,
  getDayActivity,
  getTodayIsoDate,
  groupActivityByDate,
  isValidIsoDate,
  recomputeCalendarDerivedSummaries,
  shiftIsoDate,
  type CalendarEntryRef,
  type EditWorkoutSetInput,
  type SystemState,
} from '../lib';
import { theme } from '../theme';

interface CalendarScreenProps {
  state: SystemState;
  onClose: () => void;
  onMoveEntry: (entry: CalendarEntryRef, targetDateIso: string) => { ok: boolean; message: string };
  onEditWorkoutSet: (params: EditWorkoutSetInput) => { ok: boolean; message: string };
  onEditWeight: (dateIso: string, weightKg: number) => { ok: boolean; message: string };
  onEditFocus: (sessionId: string, durationMinutes: number) => { ok: boolean; message: string };
  onDeleteEntry: (entry: CalendarEntryRef) => { ok: boolean; message: string };
}

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
] as const;

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

const DOT_COLORS = {
  training: '#00d4ff',
  missions: '#22e58b',
  focus: '#a855f7',
  weight: '#f4c542',
  penalty: '#ff4560',
} as const;

export function CalendarScreen({
  state,
  onClose,
  onMoveEntry,
  onEditWorkoutSet,
  onEditWeight,
  onEditFocus,
  onDeleteEntry,
}: CalendarScreenProps) {
  const todayIso = getTodayIsoDate();
  const [viewYear, setViewYear] = useState(Number(todayIso.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(Number(todayIso.slice(5, 7)) - 1);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Move modal state
  const [moveTarget, setMoveTarget] = useState<{
    entry: CalendarEntryRef;
    label: string;
    currentDate: string;
  } | null>(null);
  const [moveDateInput, setMoveDateInput] = useState(todayIso);

  // Inline edit states
  const [editingSet, setEditingSet] = useState<{
    workoutId: string;
    exerciseId: string;
    setIndex: number;
    weight: string;
    reps: string;
  } | null>(null);
  const [editingWeight, setEditingWeight] = useState<string | null>(null);
  const [editingFocus, setEditingFocus] = useState<{
    sessionId: string;
    minutes: string;
  } | null>(null);

  // 2-step delete confirmation key
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const grouped = useMemo(() => groupActivityByDate(state), [state]);
  const grid = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, todayIso),
    [viewYear, viewMonth, todayIso],
  );
  const daySummary = useMemo(
    () => getDayActivity(state, selectedDate),
    [state, selectedDate],
  );
  const derived = useMemo(
    () => recomputeCalendarDerivedSummaries(state),
    [state],
  );

  const changeMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const openMoveModal = (entry: CalendarEntryRef, label: string, currentDate: string) => {
    setMoveTarget({ entry, label, currentDate });
    setMoveDateInput(currentDate);
  };

  const handleConfirmMove = () => {
    if (!moveTarget) return;
    const res = onMoveEntry(moveTarget.entry, moveDateInput.trim());
    setFeedback(res.message);
    if (res.ok) {
      setSelectedDate(moveDateInput.trim());
      setViewYear(Number(moveDateInput.slice(0, 4)));
      setViewMonth(Number(moveDateInput.slice(5, 7)) - 1);
      setMoveTarget(null);
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    } else {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleDeleteWithConfirm = (key: string, entry: CalendarEntryRef) => {
    if (confirmDeleteKey !== key) {
      setConfirmDeleteKey(key);
      void triggerLightHaptic(state.settings.hapticsEnabled);
      return;
    }
    const res = onDeleteEntry(entry);
    setFeedback(res.message);
    setConfirmDeleteKey(null);
    if (res.ok) {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>HISTORIAL INTERACTIVO</Text>
            <Text style={styles.title}>Calendario</Text>
          </View>
          <Pressable
            style={styles.todayBtn}
            onPress={() => {
              setViewYear(Number(todayIso.slice(0, 4)));
              setViewMonth(Number(todayIso.slice(5, 7)) - 1);
              setSelectedDate(todayIso);
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text style={styles.todayBtnText}>Hoy</Text>
          </Pressable>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={16} color={theme.colors.text} />
            <Text style={styles.closeBtnText}>Volver</Text>
          </Pressable>
        </View>

        {/* Month Navigation */}
        <View style={styles.monthNav}>
          <Pressable style={styles.arrowBtn} onPress={() => changeMonth(-1)}>
            <Ionicons name="chevron-back" size={18} color={theme.colors.primary} />
          </Pressable>
          <Text style={styles.monthLabel}>
            {MONTHS[viewMonth]} {viewYear}
          </Text>
          <Pressable style={styles.arrowBtn} onPress={() => changeMonth(1)}>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.primary} />
          </Pressable>
        </View>

        {/* Weekday headers */}
        <View style={styles.weekRow}>
          {WEEKDAYS.map((wd) => (
            <Text key={wd} style={styles.weekCell}>
              {wd}
            </Text>
          ))}
        </View>

        {/* Grid */}
        <View style={styles.grid}>
          {grid.map((cell, idx) => {
            if (!cell.dateIso || cell.day === null) {
              return <View key={`empty-${idx}`} style={styles.dayCellEmpty} />;
            }

            const info = grouped[cell.dateIso];
            const selected = cell.dateIso === selectedDate;

            return (
              <Pressable
                key={cell.dateIso}
                style={[
                  styles.dayCell,
                  cell.isToday && styles.dayCellToday,
                  selected && styles.dayCellSelected,
                ]}
                onPress={() => {
                  setSelectedDate(cell.dateIso!);
                  setEditingSet(null);
                  setEditingWeight(null);
                  setEditingFocus(null);
                  setConfirmDeleteKey(null);
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              >
                <Text
                  style={[
                    styles.dayNum,
                    selected && { color: theme.colors.bg, fontWeight: '900' },
                  ]}
                >
                  {cell.day}
                </Text>
                <View style={styles.dotRow}>
                  {info?.flags.hasTraining ? (
                    <View style={[styles.dot, { backgroundColor: DOT_COLORS.training }]} />
                  ) : null}
                  {info?.flags.hasMissions ? (
                    <View style={[styles.dot, { backgroundColor: DOT_COLORS.missions }]} />
                  ) : null}
                  {info?.flags.hasFocus ? (
                    <View style={[styles.dot, { backgroundColor: DOT_COLORS.focus }]} />
                  ) : null}
                  {info?.flags.hasWeight ? (
                    <View style={[styles.dot, { backgroundColor: DOT_COLORS.weight }]} />
                  ) : null}
                  {info?.flags.hasPenalty ? (
                    <View style={[styles.dot, { backgroundColor: DOT_COLORS.penalty }]} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: DOT_COLORS.training }]} />
            <Text style={styles.legendTxt}>Entreno</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: DOT_COLORS.missions }]} />
            <Text style={styles.legendTxt}>Misiones</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: DOT_COLORS.focus }]} />
            <Text style={styles.legendTxt}>Enfoque</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: DOT_COLORS.weight }]} />
            <Text style={styles.legendTxt}>Peso</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: DOT_COLORS.penalty }]} />
            <Text style={styles.legendTxt}>Penal.</Text>
          </View>
        </View>
      </View>

      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      {/* Selected Day Details */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>
            DÍA {formatDisplayDate(selectedDate)}
          </Text>
          <Text style={styles.countBadge}>{daySummary.totalCount} reg.</Text>
        </View>

        <View style={styles.derivedRow}>
          <Text style={styles.derivedText}>
            Tendencia peso:{' '}
            {derived.weeklyWeightTrendKg !== null
              ? `${derived.weeklyWeightTrendKg > 0 ? '+' : ''}${derived.weeklyWeightTrendKg} kg/sem`
              : '—'}
          </Text>
          <Text style={styles.derivedText}>
            Stalls activos: {derived.stallReport.stalledExercises.length}
          </Text>
        </View>

        {daySummary.penaltyActiveOnDay ? (
          <View style={styles.penaltyBox}>
            <Ionicons name="warning-outline" size={16} color={theme.colors.danger} />
            <Text style={styles.penaltyText}>
              Penalización activada este día ({state.penalty.tasksCompleted}/
              {state.penalty.tasksRequired} tareas).
            </Text>
          </View>
        ) : null}

        {/* Training sets */}
        <Text style={styles.groupTitle}>ENTRENAMIENTO ({daySummary.totalSets} series)</Text>
        {daySummary.workouts.length === 0 ? (
          <Text style={styles.emptyText}>Sin series registradas este día.</Text>
        ) : (
          daySummary.workouts.map((workout) => (
            <View key={workout.id} style={styles.subGroup}>
              <View style={styles.subHeader}>
                <Text style={styles.subTitle}>
                  {workout.title}
                  {workout.isDeload ? ' · Deload' : ''}
                </Text>
                <View style={styles.miniActions}>
                  <Pressable
                    style={styles.miniBtn}
                    onPress={() =>
                      openMoveModal(
                        { kind: 'workout', workoutId: workout.id },
                        workout.title,
                        workout.date,
                      )
                    }
                  >
                    <Text style={styles.miniBtnText}>Mover día</Text>
                  </Pressable>
                </View>
              </View>
              {workout.exercises.map((ex) =>
                ex.sets.map((s, sIdx) => {
                  const key = `${workout.id}-${ex.exerciseId}-${sIdx}`;
                  const isEditing =
                    editingSet?.workoutId === workout.id &&
                    editingSet.exerciseId === ex.exerciseId &&
                    editingSet.setIndex === sIdx;

                  return (
                    <View key={key} style={styles.entryCard}>
                      <View style={styles.entryMain}>
                        <Text style={styles.entryTitle}>{ex.name}</Text>
                        <Text style={styles.entryMeta}>
                          {s.weightKg} kg × {s.reps} reps · e1RM{' '}
                          {estimateE1RM(s.weightKg, s.reps)} kg
                        </Text>
                      </View>
                      {isEditing ? (
                        <View style={styles.inlineEditRow}>
                          <TextInput
                            style={styles.inlineInput}
                            keyboardType="decimal-pad"
                            value={editingSet.weight}
                            onChangeText={(val) =>
                              setEditingSet({ ...editingSet, weight: val })
                            }
                            placeholder="kg"
                            placeholderTextColor={theme.colors.textMuted}
                          />
                          <TextInput
                            style={styles.inlineInput}
                            keyboardType="number-pad"
                            value={editingSet.reps}
                            onChangeText={(val) =>
                              setEditingSet({ ...editingSet, reps: val })
                            }
                            placeholder="reps"
                            placeholderTextColor={theme.colors.textMuted}
                          />
                          <Pressable
                            style={styles.saveMiniBtn}
                            onPress={() => {
                              const res = onEditWorkoutSet({
                                workoutId: workout.id,
                                exerciseId: ex.exerciseId,
                                setIndex: sIdx,
                                weightKg: Number(editingSet.weight.replace(',', '.')),
                                reps: Number(editingSet.reps),
                              });
                              setFeedback(res.message);
                              if (res.ok) {
                                setEditingSet(null);
                                void triggerSuccessHaptic(state.settings.hapticsEnabled);
                              }
                            }}
                          >
                            <Text style={styles.saveMiniText}>OK</Text>
                          </Pressable>
                          <Pressable
                            style={styles.miniBtn}
                            onPress={() => setEditingSet(null)}
                          >
                            <Text style={styles.miniBtnText}>×</Text>
                          </Pressable>
                        </View>
                      ) : (
                        <View style={styles.miniActions}>
                          <Pressable
                            style={styles.miniBtn}
                            onPress={() =>
                              setEditingSet({
                                workoutId: workout.id,
                                exerciseId: ex.exerciseId,
                                setIndex: sIdx,
                                weight: String(s.weightKg),
                                reps: String(s.reps),
                              })
                            }
                          >
                            <Text style={styles.miniBtnText}>Editar</Text>
                          </Pressable>
                          <Pressable
                            style={styles.miniBtn}
                            onPress={() =>
                              openMoveModal(
                                {
                                  kind: 'workoutSet',
                                  workoutId: workout.id,
                                  exerciseId: ex.exerciseId,
                                  setIndex: sIdx,
                                },
                                `${ex.name} (${s.weightKg}kg × ${s.reps})`,
                                workout.date,
                              )
                            }
                          >
                            <Text style={styles.miniBtnText}>Mover</Text>
                          </Pressable>
                          <Pressable
                            style={[
                              styles.miniBtnDanger,
                              confirmDeleteKey === key && styles.miniBtnDangerArmed,
                            ]}
                            onPress={() =>
                              handleDeleteWithConfirm(key, {
                                kind: 'workoutSet',
                                workoutId: workout.id,
                                exerciseId: ex.exerciseId,
                                setIndex: sIdx,
                              })
                            }
                          >
                            <Text style={styles.miniBtnDangerText}>
                              {confirmDeleteKey === key ? '¿Seguro?' : 'Borrar'}
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                }),
              )}
            </View>
          ))
        )}

        {/* Completed Missions */}
        <Text style={styles.groupTitle}>
          MISIONES COMPLETADAS ({daySummary.missions.length})
        </Text>
        {daySummary.missions.length === 0 ? (
          <Text style={styles.emptyText}>Sin misiones completadas este día.</Text>
        ) : (
          daySummary.missions.map((q) => (
            <View key={q.id} style={styles.entryCard}>
              <View style={styles.entryMain}>
                <Text style={styles.entryTitle}>{q.title}</Text>
                <Text style={styles.entryMeta}>
                  +{q.grantedReward?.xp ?? q.expReward} XP · +
                  {q.grantedReward?.gold ?? q.goldReward} monedas
                </Text>
              </View>
              <View style={styles.miniActions}>
                <Pressable
                  style={styles.miniBtn}
                  onPress={() =>
                    openMoveModal(
                      { kind: 'mission', questId: q.id },
                      q.title,
                      selectedDate,
                    )
                  }
                >
                  <Text style={styles.miniBtnText}>Mover</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.miniBtnDanger,
                    confirmDeleteKey === q.id && styles.miniBtnDangerArmed,
                  ]}
                  onPress={() =>
                    handleDeleteWithConfirm(q.id, { kind: 'mission', questId: q.id })
                  }
                >
                  <Text style={styles.miniBtnDangerText}>
                    {confirmDeleteKey === q.id ? '¿Seguro?' : 'Desmarcar'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ))
        )}

        {/* Focus sessions */}
        <Text style={styles.groupTitle}>
          ENFOQUE POMODORO ({daySummary.totalFocusMinutes} min)
        </Text>
        {daySummary.focusSessions.length === 0 ? (
          <Text style={styles.emptyText}>Sin sesiones Pomodoro este día.</Text>
        ) : (
          daySummary.focusSessions.map((f) => {
            const isEditing = editingFocus?.sessionId === f.id;
            return (
              <View key={f.id} style={styles.entryCard}>
                <View style={styles.entryMain}>
                  <Text style={styles.entryTitle}>{f.durationMinutes} min</Text>
                  <Text style={styles.entryMeta}>
                    +{f.xpEarned} XP · +{f.goldEarned} monedas
                  </Text>
                </View>
                {isEditing ? (
                  <View style={styles.inlineEditRow}>
                    <TextInput
                      style={styles.inlineInput}
                      keyboardType="number-pad"
                      value={editingFocus.minutes}
                      onChangeText={(val) =>
                        setEditingFocus({ ...editingFocus, minutes: val })
                      }
                    />
                    <Pressable
                      style={styles.saveMiniBtn}
                      onPress={() => {
                        const res = onEditFocus(f.id, Number(editingFocus.minutes));
                        setFeedback(res.message);
                        if (res.ok) setEditingFocus(null);
                      }}
                    >
                      <Text style={styles.saveMiniText}>OK</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.miniActions}>
                    <Pressable
                      style={styles.miniBtn}
                      onPress={() =>
                        setEditingFocus({
                          sessionId: f.id,
                          minutes: String(f.durationMinutes),
                        })
                      }
                    >
                      <Text style={styles.miniBtnText}>Editar</Text>
                    </Pressable>
                    <Pressable
                      style={styles.miniBtn}
                      onPress={() =>
                        openMoveModal(
                          { kind: 'focus', sessionId: f.id },
                          `Pomodoro (${f.durationMinutes} min)`,
                          f.date,
                        )
                      }
                    >
                      <Text style={styles.miniBtnText}>Mover</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.miniBtnDanger,
                        confirmDeleteKey === f.id && styles.miniBtnDangerArmed,
                      ]}
                      onPress={() =>
                        handleDeleteWithConfirm(f.id, {
                          kind: 'focus',
                          sessionId: f.id,
                        })
                      }
                    >
                      <Text style={styles.miniBtnDangerText}>
                        {confirmDeleteKey === f.id ? '¿Seguro?' : 'Borrar'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}

        {/* Weight log */}
        <Text style={styles.groupTitle}>PESO CORPORAL</Text>
        {editingWeight !== null ? (
          <View style={styles.inlineEditRow}>
            <TextInput
              style={[styles.inlineInput, { flex: 1 }]}
              keyboardType="decimal-pad"
              placeholder="Ej. 71.5"
              placeholderTextColor={theme.colors.textMuted}
              value={editingWeight}
              onChangeText={setEditingWeight}
            />
            <Pressable
              style={styles.saveMiniBtn}
              onPress={() => {
                const res = onEditWeight(
                  selectedDate,
                  Number(editingWeight.replace(',', '.')),
                );
                setFeedback(res.message);
                if (res.ok) {
                  setEditingWeight(null);
                  void triggerSuccessHaptic(state.settings.hapticsEnabled);
                }
              }}
            >
              <Text style={styles.saveMiniText}>Guardar</Text>
            </Pressable>
            <Pressable
              style={styles.miniBtn}
              onPress={() => setEditingWeight(null)}
            >
              <Text style={styles.miniBtnText}>Cancelar</Text>
            </Pressable>
          </View>
        ) : daySummary.weightEntry ? (
          <View style={styles.entryCard}>
            <Text style={styles.entryTitle}>
              {daySummary.weightEntry.weightKg} kg
            </Text>
            <View style={styles.miniActions}>
              <Pressable
                style={styles.miniBtn}
                onPress={() =>
                  setEditingWeight(String(daySummary.weightEntry?.weightKg ?? ''))
                }
              >
                <Text style={styles.miniBtnText}>Editar</Text>
              </Pressable>
              <Pressable
                style={styles.miniBtn}
                onPress={() =>
                  openMoveModal(
                    { kind: 'weight', date: selectedDate },
                    `Peso (${daySummary.weightEntry?.weightKg} kg)`,
                    selectedDate,
                  )
                }
              >
                <Text style={styles.miniBtnText}>Mover</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.miniBtnDanger,
                  confirmDeleteKey === `w-${selectedDate}` &&
                    styles.miniBtnDangerArmed,
                ]}
                onPress={() =>
                  handleDeleteWithConfirm(`w-${selectedDate}`, {
                    kind: 'weight',
                    date: selectedDate,
                  })
                }
              >
                <Text style={styles.miniBtnDangerText}>
                  {confirmDeleteKey === `w-${selectedDate}`
                    ? '¿Seguro?'
                    : 'Borrar'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            style={styles.addWeightBtn}
            onPress={() =>
              setEditingWeight(
                String(state.player.biometrics?.weightKg ?? ''),
              )
            }
          >
            <Ionicons name="add-circle-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.addWeightText}>
              Agregar peso en este día
            </Text>
          </Pressable>
        )}
      </View>

      {/* Move to date modal */}
      <Modal
        visible={moveTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setMoveTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.eyebrow}>MOVER REGISTRO</Text>
            <Text style={styles.modalTitle}>{moveTarget?.label}</Text>
            <View style={styles.quickMoveRow}>
              <Pressable
                style={styles.miniBtn}
                onPress={() => setMoveDateInput((d) => shiftIsoDate(d, -1))}
              >
                <Text style={styles.miniBtnText}>-1 día</Text>
              </Pressable>
              <Pressable
                style={styles.miniBtn}
                onPress={() => setMoveDateInput((d) => shiftIsoDate(d, 1))}
              >
                <Text style={styles.miniBtnText}>+1 día</Text>
              </Pressable>
              <Pressable
                style={styles.miniBtn}
                onPress={() => setMoveDateInput(todayIso)}
              >
                <Text style={styles.miniBtnText}>Hoy</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.modalInput}
              value={moveDateInput}
              onChangeText={setMoveDateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.colors.textMuted}
            />
            {!isValidIsoDate(moveDateInput.trim()) ? (
              <Text style={styles.invalidText}>
                Formato inválido. Usa YYYY-MM-DD (ej. {todayIso}).
              </Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setMoveTarget(null)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalConfirmBtn,
                  !isValidIsoDate(moveDateInput.trim()) && { opacity: 0.45 },
                ]}
                disabled={!isValidIsoDate(moveDateInput.trim())}
                onPress={handleConfirmMove}
              >
                <Text style={styles.modalConfirmText}>Mover</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headerCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  todayBtn: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  todayBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primary,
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
  monthNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.text,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.textMuted,
    paddingBottom: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellEmpty: {
    width: '14.285%',
    height: 44,
  },
  dayCell: {
    width: '14.285%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    gap: 3,
  },
  dayCellToday: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  dayCellSelected: {
    backgroundColor: theme.colors.primary,
  },
  dayNum: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    height: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendTxt: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  feedbackBox: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 10,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  countBadge: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  derivedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  derivedText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  penaltyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 69, 96, 0.14)',
    borderColor: theme.colors.danger,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    padding: 8,
  },
  penaltyText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.danger,
  },
  groupTitle: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
    marginTop: 8,
  },
  subGroup: {
    gap: 6,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  entryCard: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 10,
    gap: 8,
  },
  entryMain: {
    gap: 2,
  },
  entryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  entryMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  miniActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniBtn: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  miniBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  miniBtnDanger: {
    backgroundColor: 'rgba(255, 69, 96, 0.1)',
    borderColor: theme.colors.danger,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  miniBtnDangerArmed: {
    backgroundColor: theme.colors.danger,
  },
  miniBtnDangerText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text,
  },
  inlineEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineInput: {
    width: 68,
    backgroundColor: theme.colors.bg,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    color: theme.colors.text,
    fontSize: 12,
  },
  saveMiniBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  saveMiniText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  emptyText: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  addWeightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    paddingVertical: 9,
  },
  addWeightText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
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
    gap: theme.spacing.sm,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.text,
  },
  quickMoveRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalInput: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: theme.colors.text,
    fontSize: 14,
  },
  invalidText: {
    fontSize: 11,
    color: theme.colors.danger,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.bg,
  },
});
