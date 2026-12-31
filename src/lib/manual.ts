export type ManualCategory =
  | 'inicio'
  | 'progreso'
  | 'entrenamiento'
  | 'enfoque'
  | 'economia'
  | 'sistema';

export type ManualTargetTab =
  | 'status'
  | 'missions'
  | 'training'
  | 'focus'
  | 'shop'
  | 'settings';

export type ManualAvatarId =
  | 'hunter_welcome'
  | 'hunter_status'
  | 'scout_missions'
  | 'athlete_training'
  | 'scholar_focus'
  | 'merchant_boss'
  | 'core_settings';

export type ManualDemoType =
  | 'offline'
  | 'xp'
  | 'missions'
  | 'e1rm'
  | 'focus'
  | 'shop_gates'
  | 'backup';

export type FlowNodeKind = 'action' | 'decision' | 'reward' | 'alert';

export interface ManualFlowNode {
  step: number;
  label: string;
  caption: string;
  kind: FlowNodeKind;
}

export interface ManualLegendItem {
  kind: FlowNodeKind;
  label: string;
}

export interface ManualSection {
  id: string;
  order: number;
  title: string;
  category: ManualCategory;
  categoryLabel: string;
  avatar: ManualAvatarId;
  demoType: ManualDemoType;
  summary: string;
  flowNodes: readonly ManualFlowNode[];
  steps: readonly string[];
  example: string;
  tips: readonly string[];
  undoHint: string;
  keywords: readonly string[];
  targetTab: ManualTargetTab;
  targetLabel: string;
}

export interface ManualQaItem {
  id: string;
  question: string;
  category: ManualCategory;
  shortAnswer: string;
  why: string;
  solutionSteps: readonly string[];
  targetTab: ManualTargetTab;
  targetLabel: string;
  keywords: readonly string[];
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
  keywords: readonly string[];
}

export const MANUAL_LEGEND: readonly ManualLegendItem[] = [
  { kind: 'action', label: 'Acción' },
  { kind: 'decision', label: 'Regla / Decisión' },
  { kind: 'reward', label: 'Recompensa' },
  { kind: 'alert', label: 'Alerta / Bloqueo' },
] as const;

export const MANUAL_CATEGORIES: ReadonlyArray<{
  key: 'all' | ManualCategory;
  label: string;
}> = [
  { key: 'all', label: 'Todas' },
  { key: 'inicio', label: 'Inicio' },
  { key: 'progreso', label: 'Progreso' },
  { key: 'entrenamiento', label: 'Entreno' },
  { key: 'enfoque', label: 'Enfoque' },
  { key: 'economia', label: 'Economía' },
  { key: 'sistema', label: 'Sistema' },
] as const;

export const MANUAL_QUICK_SEARCHES: readonly string[] = [
  'stall',
  'penalización',
  'TDEE',
  'macros',
  'lesiones',
  'respaldo',
  'rango',
  'calendario',
] as const;

export const MANUAL_SECTIONS: readonly ManualSection[] = [
  {
    id: 'welcome',
    order: 1,
    title: 'The System: Tu RPG Real',
    category: 'inicio',
    categoryLabel: 'Inicio',
    avatar: 'hunter_welcome',
    demoType: 'offline',
    summary: 'Entrenamiento, hábitos y enfoque 100% offline, sin IA ni servidores.',
    flowNodes: [
      { step: 1, label: 'Abre sin red', caption: 'Carga local instantánea', kind: 'action' },
      { step: 2, label: 'Actúa hoy', caption: 'Misión, serie o Pomodoro', kind: 'action' },
      { step: 3, label: 'Reglas locales', caption: 'XP, racha y stall check', kind: 'decision' },
      { step: 4, label: 'Progreso guardado', caption: 'AsyncStorage + JSON', kind: 'reward' },
    ],
    steps: [
      'Carga instantánea desde tu teléfono.',
      'Suma XP real con misiones, series y enfoque.',
      'Revisa o corrige días pasados en el Calendario.',
    ],
    example: 'En modo avión dentro del gym todo funciona igual y queda guardado en el equipo.',
    tips: ['Cero servidores ni suscripciones.', 'Constancia diaria > sesiones extremas.'],
    undoHint: 'Usa el Calendario (ícono arriba) para mover o corregir cualquier día pasado.',
    keywords: ['bienvenida', 'filosofia', 'offline', 'privacidad', 'sin internet', 'ia', 'calendario'],
    targetTab: 'status',
    targetLabel: 'Ir a Estado',
  },
  {
    id: 'status',
    order: 2,
    title: 'Estado del Cazador',
    category: 'progreso',
    categoryLabel: 'Progreso',
    avatar: 'hunter_status',
    demoType: 'xp',
    summary: 'Radar de 5 ejes, 4 KPIs, gráficos SVG (1M–Todo) y 12 logros desbloqueables.',
    flowNodes: [
      { step: 1, label: 'Gana XP', caption: 'Llena la barra del nivel', kind: 'action' },
      { step: 2, label: 'Sube de nivel', caption: '+3 puntos libres', kind: 'reward' },
      { step: 3, label: 'Gráficos y radar', caption: 'Peso, volumen y actividad', kind: 'decision' },
      { step: 4, label: 'Logros y rango', caption: 'Insignias E → S', kind: 'reward' },
    ],
    steps: [
      'Revisa tus 4 KPIs (Nivel, Entrenos, Racha, Monedas) e insignia hexagonal.',
      'Alterna gráficos 1M / 3M / 6M / Todo en Actividad, Volumen o Peso.',
      'Toca cualquier logro hexagonal para ver cómo desbloquearlo.',
    ],
    example: 'Subir a Nivel 2 da 3 pts. Con +2 VIT ganas +10 HP máximo y ves tu curva semanal.',
    tips: ['Reparte tus puntos libres tras subir de nivel.', 'El rango E–S requiere derrotar su Boss Gate.'],
    undoHint: 'Si desmarcas una misión, la XP y los puntos de ese nivel se ajustan solos.',
    keywords: ['estado', 'status', 'hp', 'mp', 'xp', 'racha', 'monedas', 'nivel', 'radar', 'graficos', 'logros', 'str', 'vit', 'agi', 'int', 'per'],
    targetTab: 'status',
    targetLabel: 'Ir a Estado',
  },
  {
    id: 'missions',
    order: 3,
    title: 'Misiones y Hábitos',
    category: 'progreso',
    categoryLabel: 'Progreso',
    avatar: 'scout_missions',
    demoType: 'missions',
    summary: 'HUD Info de la Quest, tira semanal, regenerar, descansar hoy y tope 260 XP.',
    flowNodes: [
      { step: 1, label: 'Tu agenda', caption: 'Días elegidos + descanso', kind: 'decision' },
      { step: 2, label: 'Regenera o cumple', caption: 'Tope 260 XP diarios', kind: 'action' },
      { step: 3, label: 'Fallo opcional', caption: 'Penalización o Escudo', kind: 'alert' },
      { step: 4, label: 'Recompensa', caption: 'XP + monedas + racha', kind: 'reward' },
    ],
    steps: [
      'Mira tu tira semanal Lun–Dom y reloj regresivo a medianoche.',
      'Usa «Regenerar Quest» para rotar ejercicios o «Descansar hoy» sin penalización.',
      'Configura tus días de entreno en Ajustes y crea hábitos propios.',
    ],
    example: 'Si hoy estás lesionado o cansado, pulsa «Descansar hoy» y tu racha queda protegida.',
    tips: ['La penalización es opcional en Ajustes.', 'DAILY_XP_CAP = 260 evita quemarte en 1 día.'],
    undoHint: 'Toca «Deshacer» en cualquier misión hecha o muévela desde el Calendario.',
    keywords: ['misiones', 'diarias', 'habitos', 'descanso', 'regenerar', 'semanal', 'cuenta regresiva', 'daily_xp_cap', 'deshacer', 'penalizacion', 'escudo', 'racha'],
    targetTab: 'missions',
    targetLabel: 'Ir a Misiones',
  },
  {
    id: 'training',
    order: 4,
    title: 'Entrenamiento y Biometría',
    category: 'entrenamiento',
    categoryLabel: 'Entreno',
    avatar: 'athlete_training',
    demoType: 'e1rm',
    summary: 'Entreno Pro: Programas E–S, mapa muscular, lesiones, Macros y escala IMC.',
    flowNodes: [
      { step: 1, label: 'Elige programa', caption: 'Sesión, Biblioteca o Pro', kind: 'action' },
      { step: 2, label: 'Protección activa', caption: 'Alertas por lesión', kind: 'alert' },
      { step: 3, label: 'Series + e1RM', caption: 'Mapa muscular y descanso', kind: 'reward' },
      { step: 4, label: 'Macros e IMC', caption: 'Meta de peso + calorías', kind: 'decision' },
    ],
    steps: [
      'Activa filtros de lesiones en Ajustes o durante el Despertar para recibir alertas.',
      'Usa Programas E→S y Biblioteca con filtro «Solo seguros».',
      'En Biometría define tu peso objetivo para ver Macros (P/C/G) y barra IMC.',
    ],
    example: 'Si marcas «Rodillas», el Sistema avisa en sentadillas y sugiere 1 toque de alternativa segura.',
    tips: ['En Definición (cut) el stall check se omite.', '2+ ejercicios estancados sugieren descarga temprana.'],
    undoHint: '¿Peso o fecha mal? Abre Calendario → edita, mueve o borra esa serie.',
    keywords: ['entreno', 'programas', 'biblioteca', 'mapa muscular', 'lesiones', 'macros', 'proteina', 'series', 'peso', 'reps', 'e1rm', 'descanso', 'stall', 'deload', 'imc', 'bmr', 'tdee', 'calendario'],
    targetTab: 'training',
    targetLabel: 'Ir a Entreno',
  },
  {
    id: 'focus',
    order: 5,
    title: 'Enfoque Pomodoro',
    category: 'enfoque',
    categoryLabel: 'Enfoque',
    avatar: 'scholar_focus',
    demoType: 'focus',
    summary: 'Bloques de 15–60 min que suben INT/PER y avanzan tu Boss Gate.',
    flowNodes: [
      { step: 1, label: 'Elige bloque', caption: '15 / 25 / 45 / 60 min', kind: 'action' },
      { step: 2, label: 'Enfoque real', caption: 'Sin distracciones', kind: 'decision' },
      { step: 3, label: 'Recompensa', caption: 'XP + oro + INT/PER', kind: 'reward' },
      { step: 4, label: 'Avanza jefe', caption: 'Suma minutos al Gate', kind: 'reward' },
    ],
    steps: [
      'Bloques ≥25 min dan +1 INT y +1 PER.',
      'Registra sesiones automáticas al llegar a 00:00.',
      'Rol Estudiante cambia el cardio diario por estudio.',
    ],
    example: '25 min de enfoque = +30 XP, +10 monedas y -25 min a la meta del jefe.',
    tips: ['Usa 15 min para vencer la pereza inicial.', 'Historial visible también en el Calendario.'],
    undoHint: 'Edita la duración, mueve el día o elimina una sesión errónea en Calendario.',
    keywords: ['enfoque', 'focus', 'pomodoro', 'temporizador', 'estudio', 'int', 'per', 'minutos'],
    targetTab: 'focus',
    targetLabel: 'Ir a Enfoque',
  },
  {
    id: 'shop-gates',
    order: 6,
    title: 'Tienda y Boss Gates',
    category: 'economia',
    categoryLabel: 'Economía',
    avatar: 'merchant_boss',
    demoType: 'shop_gates',
    summary: 'Compra equipo con buffs reales y vence guardianes para ascender E → S.',
    flowNodes: [
      { step: 1, label: 'Compra equipo', caption: 'Usa monedas y rango', kind: 'action' },
      { step: 2, label: 'Activa buffs', caption: '+XP, +%Oro, Escudo', kind: 'reward' },
      { step: 3, label: 'Desafía Gate', caption: 'Cumple nivel y stats', kind: 'decision' },
      { step: 4, label: 'Ascenso E → S', caption: 'Título + +all stats', kind: 'reward' },
    ],
    steps: [
      'Solo 1 arma, 1 armadura y 1 accesorio equipados.',
      'Pociones restauran HP/MP al instante.',
      'Jefes se desbloquean en orden: E → D → C → B → A → S.',
    ],
    example: 'Daga (+5 XP) + Espada (+12% XP) multiplican cada misión que completas.',
    tips: ['Los botones bloqueados dicen qué falta.', 'Boss Gate no consume tu límite diario de XP.'],
    undoHint: 'Puedes equipar o quitar cualquier ítem en cualquier momento desde Inventario.',
    keywords: ['tienda', 'inventario', 'buffs', 'flatxp', 'xppercent', 'goldpercent', 'streakshield', 'statcap', 'boss', 'gate', 'jefe', 'rango'],
    targetTab: 'shop',
    targetLabel: 'Ir a Tienda y Gates',
  },
  {
    id: 'settings-updates',
    order: 7,
    title: 'Ajustes, Respaldos y APK',
    category: 'sistema',
    categoryLabel: 'Sistema',
    avatar: 'core_settings',
    demoType: 'backup',
    summary: '5 temas dinámicos, Despertar a 90 días, lesiones, JSON y actualizaciones APK.',
    flowNodes: [
      { step: 1, label: 'Temas y agenda', caption: '5 colores + días/lesiones', kind: 'action' },
      { step: 2, label: 'Despertar 90d', caption: 'Proyección de stats/rango', kind: 'reward' },
      { step: 3, label: 'Exporta JSON', caption: 'Valida formato local', kind: 'decision' },
      { step: 4, label: 'Actualiza APK', caption: 'Instala encima', kind: 'action' },
    ],
    steps: [
      'Cambia entre Cian, Violeta, Rojo, Dorado y Esmeralda al instante.',
      'Repite «Despertar 90 días» cuando cambies objetivo o equipo.',
      'Exporta JSON antes de actualizar la APK desde GitHub Releases.',
    ],
    example: 'Si pegas un JSON truncado, el validador lo rechaza sin borrar tu progreso.',
    tips: ['Guarda tu respaldo fuera del teléfono.', 'Reinicio pide confirmación en 2 pasos.'],
    undoHint: 'Si importas un respaldo equivocado, vuelve a importar tu copia JSON anterior.',
    keywords: ['ajustes', 'tema', 'color', 'despertar', '90 dias', 'lesiones', 'respaldo', 'backup', 'json', 'exportar', 'importar', 'actualizaciones', 'apk', 'github', 'releases'],
    targetTab: 'settings',
    targetLabel: 'Ir a Ajustes',
  },
] as const;

export const MANUAL_QA: readonly ManualQaItem[] = [
  {
    id: 'qa-rank-locked',
    question: '¿Por qué subí de nivel pero sigo en Rango E?',
    category: 'economia',
    shortAnswer: 'Debes derrotar al Boss Gate de tu rango actual para ascender.',
    why: 'En The System el nivel solo te habilita para retar al guardián; no salta rangos automáticamente.',
    solutionSteps: [
      'Abre Tienda → pestaña Boss Gates.',
      'Cumple los requisitos de nivel y atributos.',
      'Pulsa «Desafiar Jefe», completa sus tareas y reclama victoria.',
    ],
    targetTab: 'shop',
    targetLabel: 'Abrir Boss Gates',
    keywords: ['rango', 'bloqueado', 'jefe', 'boss', 'ascender', 'nivel'],
  },
  {
    id: 'qa-undo-calendar',
    question: '¿Cómo corrijo una misión, serie o día equivocado?',
    category: 'progreso',
    shortAnswer: 'Usa «Deshacer» en Misiones o abre el Calendario para mover/editar cualquier día.',
    why: 'Registrar por error infla tus estadísticas o afecta el cálculo de stall check y tendencia de peso.',
    solutionSteps: [
      'Para misiones de hoy: toca el botón verde «Deshacer».',
      'Para fechas anteriores: toca el ícono de Calendario arriba.',
      'Selecciona el día y pulsa Editar, Mover o Borrar.',
    ],
    targetTab: 'missions',
    targetLabel: 'Ir a Misiones',
    keywords: ['deshacer', 'error', 'corregir', 'mover', 'calendario', 'fecha', 'borrar'],
  },
  {
    id: 'qa-stall-cut',
    question: '¿Por qué no aparece el Stall Check cuando estoy en Definición?',
    category: 'entrenamiento',
    shortAnswer: 'Se desactiva automáticamente en modo cut y en semanas deload.',
    why: 'Durante un déficit calórico o descarga, mantener la misma fuerza ya es progreso y no un estancamiento real.',
    solutionSteps: [
      'Revisa tu objetivo en Entreno → Biometría.',
      'Si estás en volumen/fuerza, asegúrate de no marcar «deload».',
      'Necesitas al menos 3 sesiones normales en el mismo rango de reps.',
    ],
    targetTab: 'training',
    targetLabel: 'Ir a Entreno',
    keywords: ['stall', 'estancamiento', 'cut', 'definicion', 'deload', 'descarga'],
  },
  {
    id: 'qa-daily-cap',
    question: '¿Por qué ya no subo más XP hoy después de varias tareas?',
    category: 'progreso',
    shortAnswer: 'Alcanzaste el límite saludable de 260 XP diarios (DAILY_XP_CAP).',
    why: 'Mantiene un ritmo constante de largo plazo y evita sobreentrenar o forzar niveles en un solo día.',
    solutionSteps: [
      'Puedes seguir registrando series y hábitos (guardan historial).',
      'Las monedas y el progreso del jefe siguen sumando.',
      'El tope vuelve a 0 al iniciar el día siguiente.',
    ],
    targetTab: 'missions',
    targetLabel: 'Ver límite en Misiones',
    keywords: ['xp', 'limite', 'tope', '260', 'daily_xp_cap'],
  },
  {
    id: 'qa-penalty-shield',
    question: '¿Cómo funciona la penalización y el Escudo de Racha?',
    category: 'progreso',
    shortAnswer: 'Es opcional; perdona domingos y el Escudo te protege 1 día perdido por semana.',
    why: 'Refuerza la constancia sin castigar descansos reales ni imprevistos puntuales.',
    solutionSteps: [
      'Actívala o apágala en Ajustes → Penalizaciones.',
      'El Manto del Monarca otorga Escudo de Racha semanal.',
      'Si se activa la Zona de Penalización, completa 3 tareas de recuperación.',
    ],
    targetTab: 'settings',
    targetLabel: 'Configurar en Ajustes',
    keywords: ['penalizacion', 'escudo', 'racha', 'domingo', 'manto'],
  },
  {
    id: 'qa-update-apk',
    question: '¿Perderé mis datos al instalar una nueva APK?',
    category: 'sistema',
    shortAnswer: 'No, si instalas encima; aun así conviene copiar un respaldo JSON antes.',
    why: 'Todas las builds usan el mismo paquete (com.manti1206.thesystem), por lo que Android conserva tus datos locales.',
    solutionSteps: [
      'Ve a Ajustes → «Exportar y copiar» respaldo JSON.',
      'Pulsa «Buscar actualizaciones» → «Descargar APK».',
      'Instala la nueva APK sobre la existente sin desinstalar.',
    ],
    targetTab: 'settings',
    targetLabel: 'Ir a Respaldos y APK',
    keywords: ['apk', 'actualizar', 'respaldo', 'json', 'datos', 'github'],
  },
  {
    id: 'qa-injuries',
    question: '¿Cómo me protege el Sistema si tengo molestias o lesiones?',
    category: 'entrenamiento',
    shortAnswer: 'Marca tus zonas sensibles para recibir alertas y filtrar ejercicios seguros.',
    why: 'Evita forzar rodillas, espalda baja u hombros con ejercicios de alto riesgo o impacto.',
    solutionSteps: [
      'Ve a Ajustes → Protección articular (o repite Despertar 90 días).',
      'Selecciona Rodillas, Espalda baja, Hombros o Sin impacto.',
      'En Entreno → Sesión verás alertas y un botón para cambiar a alternativa segura.',
    ],
    targetTab: 'training',
    targetLabel: 'Ir a Entreno',
    keywords: ['lesiones', 'rodillas', 'espalda', 'hombros', 'impacto', 'seguro', 'alerta'],
  },
  {
    id: 'qa-rest-regenerate',
    question: '¿Qué hacen «Regenerar Quest» y «Descansar hoy»?',
    category: 'progreso',
    shortAnswer: 'Regenerar cambia las misiones pendientes; Descansar hoy protege tu racha.',
    why: 'Permite adaptar el día real sin hacer trampa ni perder constancia por un imprevisto.',
    solutionSteps: [
      'En Misiones → INFO DE LA QUEST pulsa «Regenerar Quest» para rotar variantes.',
      'Si necesitas pausa real, pulsa «Descansar hoy» (sin penalización).',
      'Las misiones que ya completaste hoy nunca se borran.',
    ],
    targetTab: 'missions',
    targetLabel: 'Ir a Misiones',
    keywords: ['regenerar', 'descansar', 'racha', 'variante', 'quest'],
  },
] as const;

export const MANUAL_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'e1RM',
    meaning: '1RM estimado (Epley: peso × (1 + reps/30)). Compara fuerza entre rangos de reps.',
    keywords: ['fuerza', 'epley', '1rm', 'entreno'],
  },
  {
    term: 'TDEE',
    meaning: 'Gasto energético diario total (BMR × factor de actividad).',
    keywords: ['calorias', 'biometria', 'energia', 'dieta'],
  },
  {
    term: 'BMR',
    meaning: 'Tasa metabólica basal (Mifflin-St Jeor): energía mínima en reposo.',
    keywords: ['basal', 'calorias', 'metabolismo', 'biometria'],
  },
  {
    term: 'IMC',
    meaning: 'Índice de masa corporal (kg / m²). Referencia orientativa inicial.',
    keywords: ['peso', 'altura', 'biometria', 'salud'],
  },
  {
    term: 'XP',
    meaning: 'Experiencia para subir de nivel (+3 puntos libres por nivel).',
    keywords: ['experiencia', 'nivel', 'progreso'],
  },
  {
    term: 'DAILY_XP_CAP',
    meaning: 'Tope de 260 XP diarios para progreso real y sostenible.',
    keywords: ['limite', 'tope', '260', 'misiones'],
  },
  {
    term: 'STR',
    meaning: 'Fuerza: carga, empuje y tracción.',
    keywords: ['atributo', 'fuerza', 'stat'],
  },
  {
    term: 'VIT',
    meaning: 'Vitalidad: aumenta HP máximo y resistencia.',
    keywords: ['atributo', 'hp', 'salud', 'stat'],
  },
  {
    term: 'AGI',
    meaning: 'Agilidad: cardio, movilidad y ritmo.',
    keywords: ['atributo', 'cardio', 'movilidad', 'stat'],
  },
  {
    term: 'INT',
    meaning: 'Inteligencia: aumenta MP máximo y estudio.',
    keywords: ['atributo', 'mp', 'estudio', 'stat'],
  },
  {
    term: 'PER',
    meaning: 'Percepción: disciplina y concentración Pomodoro.',
    keywords: ['atributo', 'enfoque', 'pomodoro', 'stat'],
  },
  {
    term: 'Boss Gate',
    meaning: 'Guardián obligatorio para ascender de rango (E → S).',
    keywords: ['jefe', 'rango', 'ascenso', 'portal'],
  },
  {
    term: 'Deload',
    meaning: 'Semana/sesión de descarga con menor fatiga para romper estancamientos.',
    keywords: ['descarga', 'stall', 'recuperacion', 'entreno'],
  },
  {
    term: 'Macros',
    meaning: 'Reparto diario de Proteína, Carbohidratos y Grasas según tu objetivo calórico.',
    keywords: ['proteina', 'carbos', 'grasas', 'calorias', 'biometria'],
  },
  {
    term: 'Despertar',
    meaning: 'Evaluación inicial de 90 días que calibra equipo, lesiones, calorías y proyección de rango.',
    keywords: ['onboarding', '90 dias', 'proyeccion', 'meta'],
  },
] as const;

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterManualSections(
  sections: readonly ManualSection[],
  query: string,
  category: 'all' | ManualCategory,
): ManualSection[] {
  const normalizedQuery = normalizeSearchText(query);

  return sections.filter((section) => {
    if (category !== 'all' && section.category !== category) {
      return false;
    }

    if (normalizedQuery.length === 0) {
      return true;
    }

    const haystack = normalizeSearchText(
      [
        section.title,
        section.summary,
        section.categoryLabel,
        section.example,
        section.undoHint,
        ...section.flowNodes.flatMap((n) => [n.label, n.caption]),
        ...section.steps,
        ...section.tips,
        ...section.keywords,
      ].join(' '),
    );

    return haystack.includes(normalizedQuery);
  });
}

export function filterManualQa(
  items: readonly ManualQaItem[],
  query: string,
  category: 'all' | ManualCategory,
): ManualQaItem[] {
  const normalizedQuery = normalizeSearchText(query);

  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) {
      return false;
    }

    if (normalizedQuery.length === 0) {
      return true;
    }

    const haystack = normalizeSearchText(
      [
        item.question,
        item.shortAnswer,
        item.why,
        ...item.solutionSteps,
        ...item.keywords,
      ].join(' '),
    );

    return haystack.includes(normalizedQuery);
  });
}

export function filterGlossary(
  entries: readonly GlossaryEntry[],
  query: string,
): GlossaryEntry[] {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery.length === 0) {
    return [...entries];
  }

  return entries.filter((entry) => {
    const haystack = normalizeSearchText(
      [entry.term, entry.meaning, ...entry.keywords].join(' '),
    );
    return haystack.includes(normalizedQuery);
  });
}
