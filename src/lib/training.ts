import type {
  EquipmentProfile,
  HunterRank,
  InjuryArea,
  StatKey,
  TrainingGoal,
  WorkoutSession,
  WorkoutSet,
} from './types';
import { HUNTER_RANKS } from './xp';

export type { InjuryArea } from './types';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'legs'
  | 'hinge'
  | 'core'
  | 'conditioning';

export type MuscleGroup =
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'cuadriceps'
  | 'isquios'
  | 'gluteos'
  | 'pantorrillas';

export type MuscleFilterKey =
  | 'all'
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'brazos'
  | 'core'
  | 'piernas';

export type ExercisePoseType =
  | 'pushup'
  | 'bench'
  | 'pullup'
  | 'row'
  | 'squat'
  | 'deadlift'
  | 'press_overhead'
  | 'curl'
  | 'core'
  | 'conditioning';

export interface ExerciseDefinition {
  id: string;
  name: string;
  pattern: MovementPattern;
  primaryStat: StatKey;
  supportedEquipment: readonly EquipmentProfile[];
  defaultSets: number;
  defaultRepRange: string;
  isLoaded: boolean;
  primaryMuscles: readonly MuscleGroup[];
  secondaryMuscles: readonly MuscleGroup[];
  howToSteps: readonly string[];
  proTip: string;
  start_desc: string;
  end_desc: string;
  target_muscles_primary: readonly string[];
  target_muscles_secondary: readonly string[];
  injuryFlags: readonly InjuryArea[];
  poseType: ExercisePoseType;
}

export interface ExerciseTrends {
  timesLogged: number;
  totalSets: number;
  totalReps: number;
  bestWeightKg: number;
  bestE1RM: number;
  totalVolumeKg: number;
}

export interface ProgramExerciseSlot {
  exerciseId: string;
  sets: number;
  reps: string;
}

export interface ProgramDay {
  dayNumber: number;
  title: string;
  xpBonus: number;
  slots: readonly ProgramExerciseSlot[];
}

export interface TrainingProgram {
  id: string;
  rank: HunterRank;
  name: string;
  subtitle: string;
  daysPerWeek: number;
  equipmentHint: string;
  days: readonly ProgramDay[];
}

export interface StallCheckOptions {
  goal: TrainingGoal;
  isDeload?: boolean;
}

export interface StallCheckItem {
  exerciseId: string;
  exerciseName: string;
  targetRepRange: string;
  recentE1RMs: readonly [number, number, number];
  stalled: boolean;
  reason: string;
}

export interface StallReport {
  stalledExercises: StallCheckItem[];
  suggestEarlyDeload: boolean;
  skippedReason: 'cut' | 'deload' | null;
}

export const INJURY_LABELS: Readonly<Record<InjuryArea, string>> = {
  rodillas: 'Rodillas',
  espalda_baja: 'Espalda baja',
  hombros: 'Hombros',
  impacto: 'Sin impacto',
};

export const MUSCLE_LABELS: Readonly<Record<MuscleGroup, string>> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  core: 'Core / Abs',
  cuadriceps: 'Cuádriceps',
  isquios: 'Isquios',
  gluteos: 'Glúteos',
  pantorrillas: 'Pantorrillas',
};

export const MUSCLE_FILTERS: ReadonlyArray<{
  key: MuscleFilterKey;
  label: string;
}> = [
  { key: 'all', label: 'Todos' },
  { key: 'pecho', label: 'Pecho' },
  { key: 'espalda', label: 'Espalda' },
  { key: 'hombros', label: 'Hombros' },
  { key: 'brazos', label: 'Brazos' },
  { key: 'core', label: 'Core' },
  { key: 'piernas', label: 'Piernas' },
] as const;

export const EXERCISE_CATALOG: readonly ExerciseDefinition[] = [
  {
    id: 'pushup',
    name: 'Flexiones',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultSets: 4,
    defaultRepRange: '8-15',
    isLoaded: false,
    primaryMuscles: ['pecho', 'triceps'],
    secondaryMuscles: ['hombros', 'core'],
    howToSteps: [
      'Coloca las manos un poco más anchas que los hombros y el cuerpo en línea recta.',
      'Desciende controlando el codo a ~45° hasta acercar el pecho al suelo.',
      'Empuja firme sin hundir la cadera ni adelantar la cabeza.',
    ],
    proTip: 'Aprieta glúteos y abdomen todo el tiempo para evitar curvar la espalda baja.',
    start_desc: 'Cuerpo en plancha recta, brazos completamente extendidos, manos bajo hombros.',
    end_desc: 'Baja controladamente hasta rozar el suelo con el pecho, codos a 45 grados.',
    target_muscles_primary: ['Pecho', 'Tríceps', 'Hombro Anterior'],
    target_muscles_secondary: ['Core', 'Serrato'],
    injuryFlags: ['hombros'],
    poseType: 'pushup',
  },
  {
    id: 'db_bench_press',
    name: 'Press banca con mancuernas',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '6-10',
    isLoaded: true,
    primaryMuscles: ['pecho'],
    secondaryMuscles: ['triceps', 'hombros'],
    howToSteps: [
      'Apoya escápulas y pies firmes en el banco/suelo con las mancuernas arriba.',
      'Baja lento controlando el estiramiento del pecho con codos a 45°.',
      'Empuja hacia arriba y ligeramente al centro sin chocar las pesas.',
    ],
    proTip: 'Mantén los hombros bajos y retraídos; no encogas hacia las orejas.',
    start_desc: 'Acostado en el banco, escápulas retraídas y mancuernas firmes sobre el pecho.',
    end_desc: 'Desciende las pesas a los lados del pecho con codos a 45° y empuja arriba.',
    target_muscles_primary: ['Pecho', 'Tríceps'],
    target_muscles_secondary: ['Hombro Anterior', 'Core'],
    injuryFlags: ['hombros'],
    poseType: 'bench',
  },
  {
    id: 'bb_bench_press',
    name: 'Press banca con barra',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '5-8',
    isLoaded: true,
    primaryMuscles: ['pecho'],
    secondaryMuscles: ['triceps', 'hombros'],
    howToSteps: [
      'Agarra la barra firme y retrae escápulas antes de sacarla del soporte.',
      'Baja la barra controlada hasta la línea media del pecho.',
      'Empuja hacia arriba y ligeramente hacia atrás manteniendo los pies plantados.',
    ],
    proTip: 'Usa muñecas rectas y no rebotes la barra en el pecho.',
    start_desc: 'Barra sostenida sobre el pecho con brazos extendidos, pies firmes y arco neutro.',
    end_desc: 'Baja la barra hasta tocar la línea media del pecho y empuja explosivo arriba.',
    target_muscles_primary: ['Pecho', 'Tríceps', 'Hombro Anterior'],
    target_muscles_secondary: ['Core', 'Dorsal'],
    injuryFlags: ['hombros'],
    poseType: 'bench',
  },
  {
    id: 'cable_chest_press',
    name: 'Press de pecho en polea',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['pecho'],
    secondaryMuscles: ['triceps', 'hombros', 'core'],
    howToSteps: [
      'Ajusta las poleas a la altura del pecho y da un paso al frente para estabilizar.',
      'Empuja los agarres al frente manteniendo el torso recto y firme.',
      'Regresa despacio sintiendo la tensión constante en el pectoral.',
    ],
    proTip: 'Evita inclinar demasiado el torso; deja que el pecho haga el trabajo.',
    start_desc: 'De pie en zancada estable con las poleas atrás a la altura del pectoral.',
    end_desc: 'Extiende los brazos al frente juntando las manos con máxima contracción pectoral.',
    target_muscles_primary: ['Pecho', 'Hombro Anterior'],
    target_muscles_secondary: ['Tríceps', 'Core'],
    injuryFlags: ['hombros'],
    poseType: 'bench',
  },
  {
    id: 'machine_chest_press',
    name: 'Press de pecho en máquina',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['machines', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['pecho'],
    secondaryMuscles: ['triceps', 'hombros'],
    howToSteps: [
      'Ajusta el asiento para que los agarres queden a la altura media del pecho.',
      'Mantén espalda pegada al respaldo y empuja sin bloquear violentamente los codos.',
      'Controla la fase negativa durante 2 segundos.',
    ],
    proTip: 'Ideal para llevar series intensas con seguridad cuando entrenas solo.',
    start_desc: 'Espalda pegada al respaldo, agarres alineados al centro del pecho y hombros bajos.',
    end_desc: 'Empuja al frente contrayendo el pectoral sin bloquear violentamente los codos.',
    target_muscles_primary: ['Pecho', 'Tríceps'],
    target_muscles_secondary: ['Hombro Anterior'],
    injuryFlags: ['hombros'],
    poseType: 'bench',
  },
  {
    id: 'db_shoulder_press',
    name: 'Press militar con mancuernas',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'barbell', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['hombros'],
    secondaryMuscles: ['triceps', 'core'],
    howToSteps: [
      'Sostén las mancuernas a la altura de las orejas con codos ligeramente al frente.',
      'Empuja verticalmente sobre la cabeza manteniendo el abdomen activo.',
      'Desciende lento hasta volver a la altura del mentón.',
    ],
    proTip: 'No hiperextiendas la espalda baja; aprieta el core en cada repetición.',
    start_desc: 'Mancuernas sostenidas a la altura de las orejas con codos levemente al frente.',
    end_desc: 'Empuja verticalmente sobre la cabeza hasta extender brazos sin arquear la lumbar.',
    target_muscles_primary: ['Hombro Anterior', 'Hombro Lateral'],
    target_muscles_secondary: ['Tríceps', 'Core', 'Trapecio'],
    injuryFlags: ['hombros', 'espalda_baja'],
    poseType: 'press_overhead',
  },
  {
    id: 'inverted_row',
    name: 'Remo invertido',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultSets: 3,
    defaultRepRange: '8-12',
    isLoaded: false,
    primaryMuscles: ['espalda'],
    secondaryMuscles: ['biceps', 'core'],
    howToSteps: [
      'Colócate bajo una barra baja o soporte estable con el cuerpo rígido.',
      'Tira el pecho hacia la barra juntando los omóplatos atrás.',
      'Baja con control hasta estirar casi por completo los brazos.',
    ],
    proTip: 'Dobla un poco las rodillas para hacerlo más fácil o estíralas para más reto.',
    start_desc: 'Cuerpo suspendido bajo la barra en línea recta con brazos completamente extendidos.',
    end_desc: 'Tira el pecho hacia la barra juntando escápulas y sostén 1 segundo arriba.',
    target_muscles_primary: ['Espalda Media', 'Dorsal', 'Bíceps'],
    target_muscles_secondary: ['Core', 'Hombro Posterior'],
    injuryFlags: [],
    poseType: 'row',
  },
  {
    id: 'pullup',
    name: 'Dominadas',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['bodyweight', 'minimal', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '5-10',
    isLoaded: false,
    primaryMuscles: ['espalda'],
    secondaryMuscles: ['biceps', 'core'],
    howToSteps: [
      'Cuelga de la barra con agarre un poco mayor al ancho de hombros.',
      'Inicia bajando los hombros (retracción escapular) y tira el pecho hacia arriba.',
      'Desciende despacio sin balancear las piernas.',
    ],
    proTip: 'Piensa en llevar los codos hacia tus costillas, no solo en subir la barbilla.',
    start_desc: 'Colgado de la barra con agarre prono amplio y escápulas activas.',
    end_desc: 'Eleva el pecho hacia la barra llevando los codos hacia las costillas.',
    target_muscles_primary: ['Dorsal', 'Espalda Alta', 'Bíceps'],
    target_muscles_secondary: ['Core', 'Antebrazo'],
    injuryFlags: ['hombros'],
    poseType: 'pullup',
  },
  {
    id: 'db_row',
    name: 'Remo con mancuerna',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['espalda'],
    secondaryMuscles: ['biceps', 'hombros'],
    howToSteps: [
      'Apoya una mano y rodilla con la espalda completamente neutra.',
      'Lleva la mancuerna hacia la cadera pegada al costado.',
      'Pausa 1 segundo arriba apretando el dorsal y baja controlado.',
    ],
    proTip: 'Evita girar el torso para levantar más peso; usa un peso limpio.',
    start_desc: 'Torso inclinado y espalda neutra, brazo extendido sosteniendo la mancuerna.',
    end_desc: 'Tira la pesa hacia la cadera pegada al costado apretando el dorsal.',
    target_muscles_primary: ['Dorsal', 'Espalda Media'],
    target_muscles_secondary: ['Bíceps', 'Hombro Posterior', 'Core'],
    injuryFlags: ['espalda_baja'],
    poseType: 'row',
  },
  {
    id: 'bb_row',
    name: 'Remo con barra',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '6-10',
    isLoaded: true,
    primaryMuscles: ['espalda'],
    secondaryMuscles: ['biceps', 'isquios', 'core'],
    howToSteps: [
      'Inclina el torso a ~45° con rodillas semiflexionadas y espalda recta.',
      'Tira la barra hacia el ombligo/abdomen bajo.',
      'Baja lento manteniendo la tensión escapular.',
    ],
    proTip: 'No des tirones con la zona lumbar; el torso permanece estable.',
    start_desc: 'Bisagra de cadera firme a 45° con barra colgando bajo los hombros.',
    end_desc: 'Lleva la barra hacia el ombligo juntando escápulas con torso inmóvil.',
    target_muscles_primary: ['Dorsal', 'Espalda Media', 'Romboides'],
    target_muscles_secondary: ['Bíceps', 'Isquios', 'Core'],
    injuryFlags: ['espalda_baja'],
    poseType: 'row',
  },
  {
    id: 'cable_lat_pulldown',
    name: 'Jalón al pecho en polea',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'machines', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['espalda'],
    secondaryMuscles: ['biceps'],
    howToSteps: [
      'Siéntate con los muslos bien asegurados y agarre amplio.',
      'Baja la barra hacia la parte superior del pecho sacando levemente el tórax.',
      'Sube controlando el estiramiento completo de la espalda.',
    ],
    proTip: 'Nunca jales la barra detrás de la nuca; siempre hacia el frente.',
    start_desc: 'Sentado con muslos sujetos, brazos extendidos arriba sosteniendo la barra.',
    end_desc: 'Tira la barra hacia la parte superior del pecho deprimiendo los hombros.',
    target_muscles_primary: ['Dorsal', 'Espalda Alta'],
    target_muscles_secondary: ['Bíceps', 'Hombro Posterior'],
    injuryFlags: ['hombros'],
    poseType: 'pullup',
  },
  {
    id: 'db_bicep_curl',
    name: 'Curl de bíceps con mancuernas',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'cables', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '10-15',
    isLoaded: true,
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    howToSteps: [
      'De pie, codos pegados al costado del cuerpo y palmas al frente.',
      'Flexiona subiendo las mancuernas sin mover los hombros.',
      'Baja lento en 2–3 segundos hasta extender el brazo.',
    ],
    proTip: 'No te balancees con la espalda; controla la bajada para más estímulo.',
    start_desc: 'De pie con codos fijos a los costados y brazos extendidos al frente.',
    end_desc: 'Flexiona los codos elevando las mancuernas hasta contraer el bíceps.',
    target_muscles_primary: ['Bíceps'],
    target_muscles_secondary: ['Antebrazo', 'Braquial'],
    injuryFlags: [],
    poseType: 'curl',
  },
  {
    id: 'bw_squat',
    name: 'Sentadilla corporal',
    pattern: 'legs',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultSets: 4,
    defaultRepRange: '12-20',
    isLoaded: false,
    primaryMuscles: ['cuadriceps', 'gluteos'],
    secondaryMuscles: ['isquios', 'core'],
    howToSteps: [
      'Pies al ancho de hombros y puntas ligeramente abiertas.',
      'Baja la cadera atrás y abajo manteniendo los talones pegados al suelo.',
      'Sube empujando el suelo firme con toda la planta del pie.',
    ],
    proTip: 'Alinea las rodillas en dirección a la punta de los pies; no las dejes colapsar hacia adentro.',
    start_desc: 'De pie, pies al ancho de hombros, pecho erguido y core activado.',
    end_desc: 'Desciende la cadera atrás y abajo hasta romper el paralelo con talones firmes.',
    target_muscles_primary: ['Cuádriceps', 'Glúteos'],
    target_muscles_secondary: ['Isquios', 'Core'],
    injuryFlags: ['rodillas'],
    poseType: 'squat',
  },
  {
    id: 'db_goblet_squat',
    name: 'Sentadilla goblet con mancuerna',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['cuadriceps', 'gluteos'],
    secondaryMuscles: ['core', 'isquios'],
    howToSteps: [
      'Sostén una mancuerna pegada al pecho con ambas manos.',
      'Mantén el pecho erguido y desciende profundo entre tus rodillas.',
      'Sube controlado manteniendo el core firme.',
    ],
    proTip: 'Usa los codos como referencia para abrir ligeramente las rodillas abajo.',
    start_desc: 'De pie sosteniendo la mancuerna pegada al pecho con espalda recta.',
    end_desc: 'Sentadilla profunda manteniendo el pecho alto y codos entre las rodillas.',
    target_muscles_primary: ['Cuádriceps', 'Glúteos'],
    target_muscles_secondary: ['Core', 'Espalda Alta'],
    injuryFlags: ['rodillas'],
    poseType: 'squat',
  },
  {
    id: 'bb_back_squat',
    name: 'Sentadilla con barra',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '5-8',
    isLoaded: true,
    primaryMuscles: ['cuadriceps', 'gluteos'],
    secondaryMuscles: ['isquios', 'core'],
    howToSteps: [
      'Apoya la barra firme sobre el trapecio y toma aire profundo en el abdomen.',
      'Desciende controlando hasta romper el paralelo según tu movilidad.',
      'Sube manteniendo pecho y cadera sincronizados.',
    ],
    proTip: 'Activa el bracing abdominal antes de cada repetición.',
    start_desc: 'Barra apoyada en el trapecio, torso neutro y aire bloqueado en el abdomen.',
    end_desc: 'Baja controlado rompiendo el paralelo y empuja el suelo subiendo en bloque.',
    target_muscles_primary: ['Cuádriceps', 'Glúteos'],
    target_muscles_secondary: ['Isquios', 'Core', 'Lumbar'],
    injuryFlags: ['rodillas', 'espalda_baja'],
    poseType: 'squat',
  },
  {
    id: 'machine_leg_press',
    name: 'Prensa de piernas',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['machines', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['cuadriceps', 'gluteos'],
    secondaryMuscles: ['isquios'],
    howToSteps: [
      'Coloca los pies al ancho de hombros en la plataforma y asegura el respaldo.',
      'Baja la plataforma sin que el glúteo se despegue del asiento.',
      'Empuja fuerte sin bloquear por completo las rodillas arriba.',
    ],
    proTip: 'Si la cadera se levanta abajo, acorta un poco el rango.',
    start_desc: 'Espalda y glúteos fijos al asiento, pies al ancho de hombros en la plataforma.',
    end_desc: 'Flexiona rodillas acercando la carga sin despegar la cadera y empuja firme.',
    target_muscles_primary: ['Cuádriceps', 'Glúteos'],
    target_muscles_secondary: ['Isquios', 'Pantorrillas'],
    injuryFlags: ['rodillas'],
    poseType: 'squat',
  },
  {
    id: 'calf_raise',
    name: 'Elevación de talones',
    pattern: 'legs',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal', 'dumbbells', 'machines', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '12-20',
    isLoaded: false,
    primaryMuscles: ['pantorrillas'],
    secondaryMuscles: [],
    howToSteps: [
      'Apoya la parte delantera del pie con el cuerpo recto.',
      'Sube todo lo posible sobre las puntas y pausa 1 segundo arriba.',
      'Desciende despacio sintiendo el estiramiento del gemelo.',
    ],
    proTip: 'No rebotes; una pausa corta abajo y arriba duplica el trabajo efectivo.',
    start_desc: 'Punta de los pies apoyada, tobillos en ligero estiramiento y cuerpo recto.',
    end_desc: 'Eleva los talones al máximo sobre las puntas y sostén 1 segundo arriba.',
    target_muscles_primary: ['Pantorrillas'],
    target_muscles_secondary: ['Sóleo'],
    injuryFlags: [],
    poseType: 'squat',
  },
  {
    id: 'glute_bridge',
    name: 'Puente de glúteo',
    pattern: 'hinge',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultSets: 3,
    defaultRepRange: '12-15',
    isLoaded: false,
    primaryMuscles: ['gluteos'],
    secondaryMuscles: ['isquios', 'core'],
    howToSteps: [
      'Acuéstate boca arriba con rodillas dobladas y talones cerca de los glúteos.',
      'Empuja el suelo elevando la cadera hasta alinear rodillas, cadera y hombros.',
      'Aprieta glúteos 1 segundo arriba y baja despacio.',
    ],
    proTip: 'No arquees la espalda baja; el empuje sale de los talones y glúteos.',
    start_desc: 'Tumbado boca arriba con rodillas flexionadas y talones apoyados cerca de glúteos.',
    end_desc: 'Eleva la cadera alineando rodillas y hombros con contracción firme de glúteos.',
    target_muscles_primary: ['Glúteos'],
    target_muscles_secondary: ['Isquios', 'Core'],
    injuryFlags: [],
    poseType: 'deadlift',
  },
  {
    id: 'db_rdl',
    name: 'Peso muerto rumano (mancuernas)',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '8-12',
    isLoaded: true,
    primaryMuscles: ['isquios', 'gluteos'],
    secondaryMuscles: ['espalda', 'core'],
    howToSteps: [
      'De pie con las mancuernas frente a los muslos y rodillas casi rectas.',
      'Empuja la cadera hacia atrás deslizando las pesas pegadas a las piernas.',
      'Sube contrayendo glúteos cuando sientas el máximo estiramiento en isquios.',
    ],
    proTip: 'Mantén la espalda plana en todo momento; mira un punto delante en el suelo.',
    start_desc: 'De pie con mancuernas frente a los muslos, escápulas activas y rodillas suaves.',
    end_desc: 'Empuja la cadera atrás deslizando las pesas pegadas a las piernas hasta sentir tensión en isquios.',
    target_muscles_primary: ['Isquios', 'Glúteos'],
    target_muscles_secondary: ['Lumbar', 'Espalda Media'],
    injuryFlags: ['espalda_baja'],
    poseType: 'deadlift',
  },
  {
    id: 'bb_deadlift',
    name: 'Peso muerto con barra',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultSets: 4,
    defaultRepRange: '4-6',
    isLoaded: true,
    primaryMuscles: ['isquios', 'gluteos', 'espalda'],
    secondaryMuscles: ['cuadriceps', 'core'],
    howToSteps: [
      'Barra sobre la mitad del pie, agarre firme y espalda completamente neutra.',
      'Toma aire, tensa los dorsales y empuja el suelo con las piernas.',
      'Extiende cadera arriba sin inclinar la espalda hacia atrás.',
    ],
    proTip: 'Mantén la barra rozando las espinillas/muslos durante todo el recorrido.',
    start_desc: 'Barra sobre la mitad del pie, espalda plana, dorsales tensos y cadera en posición.',
    end_desc: 'Empuja el suelo y extiende cadera hasta quedar erguido sin hiperextender la espalda.',
    target_muscles_primary: ['Isquios', 'Glúteos', 'Espalda Baja'],
    target_muscles_secondary: ['Cuádriceps', 'Trapecio', 'Antebrazo'],
    injuryFlags: ['espalda_baja'],
    poseType: 'deadlift',
  },
  {
    id: 'cable_pull_through',
    name: 'Pull-through en polea',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '10-15',
    isLoaded: true,
    primaryMuscles: ['gluteos', 'isquios'],
    secondaryMuscles: ['core'],
    howToSteps: [
      'De espaldas a la polea baja, sujeta la cuerda entre las piernas.',
      'Lleva la cadera atrás con espalda recta dejando que el cable guíe.',
      'Empuja la cadera al frente apretando fuerte los glúteos.',
    ],
    proTip: 'Los brazos solo sostienen la cuerda; el movimiento es 100% de cadera.',
    start_desc: 'De espaldas a la polea baja, torso inclinado y cuerda firme entre las piernas.',
    end_desc: 'Empuja la cadera al frente extendiendo completo y apretando glúteos.',
    target_muscles_primary: ['Glúteos', 'Isquios'],
    target_muscles_secondary: ['Core', 'Lumbar'],
    injuryFlags: [],
    poseType: 'deadlift',
  },
  {
    id: 'machine_leg_curl',
    name: 'Curl femoral sentado',
    pattern: 'hinge',
    primaryStat: 'VIT',
    supportedEquipment: ['machines', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '10-15',
    isLoaded: true,
    primaryMuscles: ['isquios'],
    secondaryMuscles: ['pantorrillas'],
    howToSteps: [
      'Ajusta el rodillo sobre los tobillos y fija firme el soporte de muslos.',
      'Flexiona llevando los talones atrás de forma controlada.',
      'Regresa despacio manteniendo tensión constante.',
    ],
    proTip: 'Sujétate de los agarres laterales para evitar despegar la cadera.',
    start_desc: 'Sentado con muslos fijados y piernas casi extendidas sobre el rodillo.',
    end_desc: 'Flexiona las rodillas llevando los talones atrás con control constante.',
    target_muscles_primary: ['Isquios'],
    target_muscles_secondary: ['Pantorrillas'],
    injuryFlags: ['rodillas'],
    poseType: 'squat',
  },
  {
    id: 'plank_crunch',
    name: 'Abdominales / Core',
    pattern: 'core',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal', 'dumbbells', 'barbell'],
    defaultSets: 3,
    defaultRepRange: '12-20',
    isLoaded: false,
    primaryMuscles: ['core'],
    secondaryMuscles: [],
    howToSteps: [
      'Recuéstate boca arriba con rodillas dobladas y zona lumbar pegada al suelo.',
      'Exhala mientras acercas las costillas hacia la pelvis suavemente.',
      'Baja lento sin jalar el cuello con las manos.',
    ],
    proTip: 'Si sientes tensión en el cuello, cruza las manos sobre el pecho en lugar de detrás de la cabeza.',
    start_desc: 'Boca arriba con lumbar pegada al suelo, rodillas dobladas y manos al pecho.',
    end_desc: 'Eleva hombros exhalando mientras acercas costillas hacia la pelvis.',
    target_muscles_primary: ['Core', 'Recto Abdominal'],
    target_muscles_secondary: ['Oblicuos'],
    injuryFlags: ['espalda_baja'],
    poseType: 'core',
  },
  {
    id: 'cable_crunch',
    name: 'Crunch en polea',
    pattern: 'core',
    primaryStat: 'VIT',
    supportedEquipment: ['cables', 'machines', 'full_gym'],
    defaultSets: 3,
    defaultRepRange: '10-15',
    isLoaded: true,
    primaryMuscles: ['core'],
    secondaryMuscles: [],
    howToSteps: [
      'De rodillas frente a la polea alta, sostén la cuerda junto a los lados de la cabeza.',
      'Enrolla el torso hacia abajo acercando codos a muslos.',
      'Sube controlando sin extender bruscamente la espalda.',
    ],
    proTip: 'Bloquea la cadera inmóvil; no te sientes sobre los talones al bajar.',
    start_desc: 'De rodillas frente a polea alta, sosteniendo la cuerda a los lados de la cabeza.',
    end_desc: 'Enrolla la columna llevando codos hacia muslos con cadera totalmente fija.',
    target_muscles_primary: ['Recto Abdominal', 'Core'],
    target_muscles_secondary: ['Oblicuos'],
    injuryFlags: ['espalda_baja'],
    poseType: 'core',
  },
  {
    id: 'burpees',
    name: 'Burpees / Acondicionamiento',
    pattern: 'conditioning',
    primaryStat: 'AGI',
    supportedEquipment: [
      'bodyweight',
      'minimal',
      'dumbbells',
      'barbell',
      'cables',
      'machines',
      'full_gym',
    ],
    defaultSets: 3,
    defaultRepRange: '10-15',
    isLoaded: false,
    primaryMuscles: ['cuadriceps', 'pecho', 'core'],
    secondaryMuscles: ['hombros', 'gluteos', 'pantorrillas'],
    howToSteps: [
      'Desde de pie, apoya manos en el suelo y lleva pies atrás a posición de plancha.',
      'Realiza una flexión (opcional) y regresa los pies junto a las manos.',
      'Levántate con energía o salta suave controlando el aterrizaje.',
    ],
    proTip: 'Si tienes molestias articulares, sustituye el salto por extensión sin impacto.',
    start_desc: 'De pie en postura atlética con pies al ancho de hombros y brazos listos.',
    end_desc: 'Desciende a plancha/flexión, recoge pies rápido y extiende arriba con energía.',
    target_muscles_primary: ['Cuádriceps', 'Pecho', 'Core'],
    target_muscles_secondary: ['Hombros', 'Glúteos', 'Pantorrillas'],
    injuryFlags: ['rodillas', 'impacto'],
    poseType: 'conditioning',
  },
] as const;

export const TRAINING_PROGRAMS: readonly TrainingProgram[] = [
  {
    id: 'prog-e-basic',
    rank: 'E',
    name: 'Despertar del Cazador',
    subtitle: 'Calistenia base para construir hábito y técnica limpia.',
    daysPerWeek: 3,
    equipmentHint: 'Peso corporal',
    days: [
      {
        dayNumber: 1,
        title: 'Empuje y Core',
        xpBonus: 70,
        slots: [
          { exerciseId: 'pushup', sets: 4, reps: '10-15' },
          { exerciseId: 'plank_crunch', sets: 3, reps: '15-20' },
          { exerciseId: 'burpees', sets: 3, reps: '8-12' },
        ],
      },
      {
        dayNumber: 2,
        title: 'Piernas y Tracción',
        xpBonus: 75,
        slots: [
          { exerciseId: 'bw_squat', sets: 4, reps: '12-20' },
          { exerciseId: 'inverted_row', sets: 3, reps: '8-12' },
          { exerciseId: 'glute_bridge', sets: 3, reps: '12-15' },
          { exerciseId: 'calf_raise', sets: 3, reps: '15-20' },
        ],
      },
    ],
  },
  {
    id: 'prog-e-dumbbells',
    rank: 'E',
    name: 'Fuerza con Mancuernas',
    subtitle: 'Full body equilibrado con carga progresiva.',
    daysPerWeek: 3,
    equipmentHint: 'Mancuernas',
    days: [
      {
        dayNumber: 1,
        title: 'Full Body A',
        xpBonus: 80,
        slots: [
          { exerciseId: 'db_goblet_squat', sets: 4, reps: '8-12' },
          { exerciseId: 'db_bench_press', sets: 4, reps: '8-10' },
          { exerciseId: 'db_row', sets: 4, reps: '8-12' },
          { exerciseId: 'db_bicep_curl', sets: 3, reps: '10-12' },
        ],
      },
      {
        dayNumber: 2,
        title: 'Full Body B',
        xpBonus: 80,
        slots: [
          { exerciseId: 'db_rdl', sets: 4, reps: '8-12' },
          { exerciseId: 'db_shoulder_press', sets: 3, reps: '8-12' },
          { exerciseId: 'plank_crunch', sets: 3, reps: '15-20' },
          { exerciseId: 'calf_raise', sets: 3, reps: '15-20' },
        ],
      },
    ],
  },
  {
    id: 'prog-d-compound',
    rank: 'D',
    name: 'Base de Hierro',
    subtitle: 'Compuestos pesados con barra para fuerza real.',
    daysPerWeek: 4,
    equipmentHint: 'Barra / Gym',
    days: [
      {
        dayNumber: 1,
        title: 'Tren Superior',
        xpBonus: 95,
        slots: [
          { exerciseId: 'bb_bench_press', sets: 4, reps: '5-8' },
          { exerciseId: 'bb_row', sets: 4, reps: '6-10' },
          { exerciseId: 'db_shoulder_press', sets: 3, reps: '8-12' },
          { exerciseId: 'db_bicep_curl', sets: 3, reps: '10-12' },
        ],
      },
      {
        dayNumber: 2,
        title: 'Tren Inferior',
        xpBonus: 95,
        slots: [
          { exerciseId: 'bb_back_squat', sets: 4, reps: '5-8' },
          { exerciseId: 'db_rdl', sets: 4, reps: '8-10' },
          { exerciseId: 'calf_raise', sets: 3, reps: '12-20' },
          { exerciseId: 'cable_crunch', sets: 3, reps: '12-15' },
        ],
      },
    ],
  },
  {
    id: 'prog-c-shadow',
    rank: 'C',
    name: 'Compuesto de Sombra',
    subtitle: 'Hipertrofia y fuerza con volumen estructurado.',
    daysPerWeek: 4,
    equipmentHint: 'Gym completo',
    days: [
      {
        dayNumber: 1,
        title: 'Empuje',
        xpBonus: 110,
        slots: [
          { exerciseId: 'bb_bench_press', sets: 4, reps: '5-8' },
          { exerciseId: 'cable_chest_press', sets: 3, reps: '10-12' },
          { exerciseId: 'db_shoulder_press', sets: 4, reps: '8-12' },
        ],
      },
      {
        dayNumber: 2,
        title: 'Tracción',
        xpBonus: 110,
        slots: [
          { exerciseId: 'pullup', sets: 4, reps: '6-10' },
          { exerciseId: 'cable_lat_pulldown', sets: 3, reps: '8-12' },
          { exerciseId: 'db_row', sets: 3, reps: '8-12' },
          { exerciseId: 'db_bicep_curl', sets: 3, reps: '10-15' },
        ],
      },
      {
        dayNumber: 3,
        title: 'Pierna',
        xpBonus: 115,
        slots: [
          { exerciseId: 'bb_back_squat', sets: 4, reps: '5-8' },
          { exerciseId: 'bb_deadlift', sets: 3, reps: '4-6' },
          { exerciseId: 'machine_leg_curl', sets: 3, reps: '10-15' },
          { exerciseId: 'calf_raise', sets: 4, reps: '12-20' },
        ],
      },
    ],
  },
  {
    id: 'prog-b-elite',
    rank: 'B',
    name: 'Protocolo Cazador Élite',
    subtitle: 'Alta densidad muscular con máquinas, poleas y libres.',
    daysPerWeek: 5,
    equipmentHint: 'Gym completo',
    days: [
      {
        dayNumber: 1,
        title: 'Potencia Mixta',
        xpBonus: 130,
        slots: [
          { exerciseId: 'bb_deadlift', sets: 4, reps: '4-6' },
          { exerciseId: 'machine_chest_press', sets: 4, reps: '8-12' },
          { exerciseId: 'cable_lat_pulldown', sets: 4, reps: '8-12' },
          { exerciseId: 'burpees', sets: 3, reps: '12-15' },
        ],
      },
    ],
  },
  {
    id: 'prog-a-crimson-guard',
    rank: 'A',
    name: 'Guardia Carmesí',
    subtitle: 'Sobrecarga avanzada de fuerza e hipertrofia de alto nivel.',
    daysPerWeek: 5,
    equipmentHint: 'Gym completo',
    days: [
      {
        dayNumber: 1,
        title: 'Torso de Asalto',
        xpBonus: 150,
        slots: [
          { exerciseId: 'bb_bench_press', sets: 4, reps: '5-8' },
          { exerciseId: 'pullup', sets: 4, reps: '8-12' },
          { exerciseId: 'db_shoulder_press', sets: 4, reps: '8-10' },
          { exerciseId: 'cable_crunch', sets: 3, reps: '12-15' },
        ],
      },
      {
        dayNumber: 2,
        title: 'Pierna Titan',
        xpBonus: 155,
        slots: [
          { exerciseId: 'bb_back_squat', sets: 4, reps: '5-8' },
          { exerciseId: 'bb_deadlift', sets: 3, reps: '4-6' },
          { exerciseId: 'machine_leg_press', sets: 3, reps: '10-12' },
          { exerciseId: 'calf_raise', sets: 4, reps: '12-20' },
        ],
      },
    ],
  },
  {
    id: 'prog-s-monarch',
    rank: 'S',
    name: 'Ascensión del Monarca',
    subtitle: 'Maestría integral de fuerza, potencia y acondicionamiento.',
    daysPerWeek: 5,
    equipmentHint: 'Gym completo',
    days: [
      {
        dayNumber: 1,
        title: 'Día del Soberano',
        xpBonus: 180,
        slots: [
          { exerciseId: 'bb_back_squat', sets: 5, reps: '5-8' },
          { exerciseId: 'bb_bench_press', sets: 5, reps: '5-8' },
          { exerciseId: 'bb_deadlift', sets: 4, reps: '4-6' },
          { exerciseId: 'pullup', sets: 4, reps: '8-12' },
        ],
      },
    ],
  },
] as const;

export function getExerciseById(id: string): ExerciseDefinition | undefined {
  return EXERCISE_CATALOG.find((item) => item.id === id);
}

export function getExercisesForEquipment(
  equipment: EquipmentProfile,
): ExerciseDefinition[] {
  return EXERCISE_CATALOG.filter((item) =>
    item.supportedEquipment.includes(equipment),
  );
}

export function getExerciseInjuryConflicts(
  exercise: ExerciseDefinition,
  userInjuries?: readonly InjuryArea[],
): InjuryArea[] {
  if (!userInjuries || userInjuries.length === 0) return [];
  const active = new Set(userInjuries);
  return exercise.injuryFlags.filter((flag) => active.has(flag));
}

export function isExerciseSafeForInjuries(
  exercise: ExerciseDefinition,
  userInjuries?: readonly InjuryArea[],
): boolean {
  return getExerciseInjuryConflicts(exercise, userInjuries).length === 0;
}

export function findEquipmentSwap(
  exerciseId: string,
  targetEquipment: EquipmentProfile,
  userInjuries?: readonly InjuryArea[],
): ExerciseDefinition | null {
  const source = getExerciseById(exerciseId);
  if (!source) return null;

  const candidates = EXERCISE_CATALOG.filter(
    (item) =>
      item.pattern === source.pattern &&
      item.supportedEquipment.includes(targetEquipment),
  );

  if (candidates.length === 0) return null;
  const others = candidates.filter((item) => item.id !== source.id);
  const safeOther = others.find((item) =>
    isExerciseSafeForInjuries(item, userInjuries),
  );
  if (safeOther) return safeOther;
  return others[0] ?? candidates[0] ?? null;
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function matchesMuscleFilter(
  exercise: ExerciseDefinition,
  filter: MuscleFilterKey,
): boolean {
  if (filter === 'all') return true;
  const allMuscles = [...exercise.primaryMuscles, ...exercise.secondaryMuscles];

  if (filter === 'brazos') {
    return allMuscles.includes('biceps') || allMuscles.includes('triceps');
  }
  if (filter === 'piernas') {
    return (
      allMuscles.includes('cuadriceps') ||
      allMuscles.includes('isquios') ||
      allMuscles.includes('gluteos') ||
      allMuscles.includes('pantorrillas')
    );
  }
  return allMuscles.includes(filter);
}

export function filterExerciseLibrary(
  catalog: readonly ExerciseDefinition[],
  options: {
    query?: string;
    muscle?: MuscleFilterKey;
    equipment?: EquipmentProfile;
    excludeInjuries?: readonly InjuryArea[];
  },
): ExerciseDefinition[] {
  const q = normalizeQuery(options.query ?? '');
  const muscle = options.muscle ?? 'all';

  return catalog.filter((exercise) => {
    if (options.equipment && !exercise.supportedEquipment.includes(options.equipment)) {
      return false;
    }
    if (
      options.excludeInjuries &&
      options.excludeInjuries.length > 0 &&
      !isExerciseSafeForInjuries(exercise, options.excludeInjuries)
    ) {
      return false;
    }
    if (!matchesMuscleFilter(exercise, muscle)) {
      return false;
    }
    if (q.length === 0) return true;

    const haystack = normalizeQuery(
      [
        exercise.name,
        exercise.pattern,
        ...exercise.primaryMuscles.map((m) => MUSCLE_LABELS[m]),
        ...exercise.secondaryMuscles.map((m) => MUSCLE_LABELS[m]),
      ].join(' '),
    );
    return haystack.includes(q);
  });
}

export function getExerciseAlternatives(
  exerciseId: string,
  equipment?: EquipmentProfile,
  userInjuries?: readonly InjuryArea[],
): ExerciseDefinition[] {
  const source = getExerciseById(exerciseId);
  if (!source) return [];

  const samePattern = EXERCISE_CATALOG.filter(
    (item) => item.pattern === source.pattern && item.id !== source.id,
  );

  if (!equipment && (!userInjuries || userInjuries.length === 0)) {
    return samePattern;
  }

  return [...samePattern].sort((a, b) => {
    const aUnsafe = isExerciseSafeForInjuries(a, userInjuries) ? 0 : 1;
    const bUnsafe = isExerciseSafeForInjuries(b, userInjuries) ? 0 : 1;
    if (aUnsafe !== bUnsafe) return aUnsafe - bUnsafe;

    if (equipment) {
      const aCompat = a.supportedEquipment.includes(equipment) ? 0 : 1;
      const bCompat = b.supportedEquipment.includes(equipment) ? 0 : 1;
      if (aCompat !== bCompat) return aCompat - bCompat;
    }
    return 0;
  });
}

export function estimateE1RM(weightKg: number, reps: number): number {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reps) ||
    weightKg <= 0 ||
    reps <= 0
  ) {
    return 0;
  }

  const safeReps = Math.floor(reps);
  if (safeReps <= 0) return 0;
  if (safeReps === 1) return Math.round(weightKg * 10) / 10;

  return Math.round(weightKg * (1 + safeReps / 30) * 10) / 10;
}

export function getSessionBestE1RM(sets: readonly WorkoutSet[]): number {
  let best = 0;

  for (const set of sets) {
    if (!set.completed || set.reps <= 0) continue;
    const e1rm = estimateE1RM(set.weightKg, set.reps);
    if (e1rm > best) {
      best = e1rm;
    }
  }

  return best;
}

export function computeExerciseTrends(
  exerciseId: string,
  sessions: readonly WorkoutSession[],
): ExerciseTrends {
  let timesLogged = 0;
  let totalSets = 0;
  let totalReps = 0;
  let bestWeightKg = 0;
  let bestE1RM = 0;
  let totalVolumeKg = 0;

  for (const session of sessions) {
    let matchedInSession = false;
    for (const exercise of session.exercises) {
      if (exercise.exerciseId !== exerciseId) continue;

      const completed = exercise.sets.filter((s) => s.completed && s.reps > 0);
      if (completed.length === 0) continue;

      matchedInSession = true;
      for (const s of completed) {
        totalSets += 1;
        totalReps += s.reps;
        if (s.weightKg > bestWeightKg) bestWeightKg = s.weightKg;
        const e1 = estimateE1RM(s.weightKg, s.reps);
        if (e1 > bestE1RM) bestE1RM = e1;
        totalVolumeKg += s.weightKg * s.reps;
      }
    }
    if (matchedInSession) timesLogged += 1;
  }

  return {
    timesLogged,
    totalSets,
    totalReps,
    bestWeightKg: Math.round(bestWeightKg * 10) / 10,
    bestE1RM: Math.round(bestE1RM * 10) / 10,
    totalVolumeKg: Math.round(totalVolumeKg),
  };
}

export function isProgramUnlocked(
  program: TrainingProgram,
  playerRank: HunterRank,
): boolean {
  return HUNTER_RANKS.indexOf(playerRank) >= HUNTER_RANKS.indexOf(program.rank);
}

export function checkExerciseStall(
  exerciseId: string,
  targetRepRange: string,
  sessions: readonly WorkoutSession[],
  options: StallCheckOptions,
): StallCheckItem | null {
  if (options.goal === 'cut' || options.isDeload) {
    return null;
  }

  const history: Array<{ date: string; bestE1RM: number; name: string }> = [];

  for (const session of sessions) {
    if (session.isDeload || session.isBossGate) continue;

    for (const exercise of session.exercises) {
      if (
        exercise.isDeload ||
        exercise.exerciseId !== exerciseId ||
        exercise.targetRepRange !== targetRepRange
      ) {
        continue;
      }

      const bestE1RM = getSessionBestE1RM(exercise.sets);
      if (bestE1RM > 0) {
        history.push({
          date: session.date,
          bestE1RM,
          name: exercise.name,
        });
      }
    }
  }

  if (history.length < 3) return null;

  history.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const h0 = history[history.length - 3];
  const h1 = history[history.length - 2];
  const h2 = history[history.length - 1];
  if (!h0 || !h1 || !h2) return null;

  const e0 = h0.bestE1RM;
  const e1 = h1.bestE1RM;
  const e2 = h2.bestE1RM;

  const stalled = e0 > 0 && e1 <= e0 * 1.01 && e2 <= e0 * 1.01;
  const name = getExerciseById(exerciseId)?.name ?? h2.name;

  return {
    exerciseId,
    exerciseName: name,
    targetRepRange,
    recentE1RMs: [e0, e1, e2],
    stalled,
    reason: stalled
      ? `3 sesiones sin superar +1% en e1RM (${e0} → ${e1} → ${e2} kg)`
      : 'En progresión',
  };
}

export function analyzeTrainingStalls(
  sessions: readonly WorkoutSession[],
  options: StallCheckOptions,
): StallReport {
  if (options.goal === 'cut') {
    return {
      stalledExercises: [],
      suggestEarlyDeload: false,
      skippedReason: 'cut',
    };
  }

  if (options.isDeload) {
    return {
      stalledExercises: [],
      suggestEarlyDeload: false,
      skippedReason: 'deload',
    };
  }

  const seen = new Set<string>();
  const stalledExercises: StallCheckItem[] = [];

  for (const session of sessions) {
    if (session.isDeload || session.isBossGate) continue;

    for (const exercise of session.exercises) {
      if (exercise.isDeload) continue;
      const key = `${exercise.exerciseId}::${exercise.targetRepRange}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const result = checkExerciseStall(
        exercise.exerciseId,
        exercise.targetRepRange,
        sessions,
        options,
      );
      if (result && result.stalled) {
        stalledExercises.push(result);
      }
    }
  }

  return {
    stalledExercises,
    suggestEarlyDeload: stalledExercises.length >= 2,
    skippedReason: null,
  };
}
