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

export interface ManualSection {
  id: string;
  order: number;
  title: string;
  category: ManualCategory;
  categoryLabel: string;
  avatar: ManualAvatarId;
  summary: string;
  steps: readonly string[];
  example: string;
  tips: readonly string[];
  keywords: readonly string[];
  targetTab: ManualTargetTab;
  targetLabel: string;
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
  keywords: readonly string[];
}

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
  'respaldo',
  'rango',
] as const;

export const MANUAL_SECTIONS: readonly ManualSection[] = [
  {
    id: 'welcome',
    order: 1,
    title: 'Bienvenida y filosofía de The System',
    category: 'inicio',
    categoryLabel: 'Inicio',
    avatar: 'hunter_welcome',
    summary:
      'Tu progreso físico y mental convertido en RPG real, 100% offline-first y sin depender de servidores.',
    steps: [
      'Abre la app cada día: todos tus datos se cargan al instante desde el almacenamiento local del dispositivo.',
      'Completa misiones diarias, registra tus series reales y suma bloques de enfoque Pomodoro.',
      'Configura tu equipo disponible y tu rol (General o Estudiante) en Ajustes para que las metas se adapten a tu vida real.',
      'Usa el botón de ayuda (?) en la barra superior o desde Ajustes siempre que quieras consultar esta guía.',
    ],
    example:
      'Incluso sin internet ni señal en el gimnasio, puedes registrar series, completar misiones y consultar tus estadísticas. Todo se guarda automáticamente en el teléfono.',
    tips: [
      'No hay IA ni APIs externas: tus datos nunca salen de tu dispositivo.',
      'La constancia importa más que la perfección; un hábito pequeño diario vence a una sesión extrema aislada.',
    ],
    keywords: [
      'bienvenida',
      'filosofia',
      'offline',
      'privacidad',
      'sin internet',
      'ia',
      'servidor',
      'guia',
    ],
    targetTab: 'status',
    targetLabel: 'Ir a Estado',
  },
  {
    id: 'status',
    order: 2,
    title: 'Ventana de Estado (Status)',
    category: 'progreso',
    categoryLabel: 'Progreso',
    avatar: 'hunter_status',
    summary:
      'Tu panel principal de Cazador: nivel, XP, rango E–S, racha, monedas, HP/MP y tus 5 atributos.',
    steps: [
      'Revisa la barra de XP para ver cuánto falta para subir de nivel (cada nivel otorga +3 puntos libres).',
      'Vigila HP y MP: tu HP máximo depende de tu nivel y VIT; tu MP máximo depende de tu nivel e INT.',
      'Cuando tengas puntos libres, toca +1 junto al atributo que quieras potenciar (STR, VIT, AGI, INT o PER).',
      'Consulta la racha diaria, el resumen de misiones de hoy y si hay un Boss Gate activo.',
    ],
    example:
      'Al subir de Nivel 1 a Nivel 2 recibes 3 puntos libres. Si asignas +2 a VIT y +1 a INT, tu HP máximo sube +10 y tu MP máximo sube +2 al instante.',
    tips: [
      'Subir de nivel por sí solo no te promueve de rango: necesitas derrotar al guardián del Boss Gate correspondiente.',
      'Error común: olvidar repartir los puntos libres después de completar varias misiones seguidas.',
    ],
    keywords: [
      'estado',
      'status',
      'hp',
      'mp',
      'xp',
      'racha',
      'monedas',
      'oro',
      'nivel',
      'str',
      'vit',
      'agi',
      'int',
      'per',
      'puntos',
    ],
    targetTab: 'status',
    targetLabel: 'Ir a Estado',
  },
  {
    id: 'missions',
    order: 3,
    title: 'Misiones Diarias y Hábitos',
    category: 'progreso',
    categoryLabel: 'Progreso',
    avatar: 'scout_missions',
    summary:
      'Metas adaptativas según tu equipo y el día de la semana, tope diario de 260 XP y penalización opcional.',
    steps: [
      'Revisa el tipo de día arriba: Entrenamiento (carga normal), Recuperación ligera (jueves, volumen reducido) o Descanso (domingo, movilidad y mente).',
      'Toca "Listo" al completar cada misión diaria o hábito personalizado; si te equivocaste, toca "Deshacer" para revertir XP, monedas, stats y progreso de jefe.',
      'Vigila la barra de límite diario (DAILY_XP_CAP = 260 XP), pensada para mantener un progreso real y sostenible.',
      'Crea tus propios hábitos configurando título, dificultad (E–S) y atributo principal.',
    ],
    example:
      'Si marcas "Flexiones (12 reps)" por error, solo vuelve a tocar el botón verde "Deshacer". El sistema descuenta exactamente lo que te dio esa misión y devuelve la tarjeta a pendiente.',
    tips: [
      'La Zona de Penalización es opcional (se activa en Ajustes). Si fallas un día de entrenamiento, te asigna 3 tareas de recuperación; el domingo no penaliza.',
      'El Manto del Monarca otorga un Escudo de Racha que perdona 1 día perdido por semana.',
    ],
    keywords: [
      'misiones',
      'diarias',
      'habitos',
      'descanso',
      'ligera',
      'daily_xp_cap',
      '260',
      'deshacer',
      'penalizacion',
      'escudo',
      'racha',
    ],
    targetTab: 'missions',
    targetLabel: 'Ir a Misiones',
  },
  {
    id: 'training',
    order: 4,
    title: 'Entrenamiento Real',
    category: 'entrenamiento',
    categoryLabel: 'Entreno',
    avatar: 'athlete_training',
    summary:
      'Registra series reales con cálculo de e1RM, descanso con háptica, alertas de stall check y biometría.',
    steps: [
      'Elige un ejercicio filtrado según tu equipo (o pulsa "Alternar ejercicio compatible" para cambiarlo por otro del mismo patrón).',
      'Introduce peso (kg) y repeticiones para ver tu e1RM estimado en tiempo real y pulsa "Registrar serie".',
      'Al guardar la serie, arranca el temporizador de descanso (60/90/120/150 s) con vibración háptica al finalizar.',
      'Revisa la sección Control de estancamiento y actualiza tus datos en Biometría (IMC, BMR, TDEE y peso diario).',
    ],
    example:
      'Si haces 80 kg × 6 reps en Press banca durante 3 sesiones normales seguidas sin superar +1% de e1RM (96 kg), el stall check lo marca. Con 2+ ejercicios estancados sugiere una descarga (deload) temprana.',
    tips: [
      'Activa "Marcar como descarga (deload)" en semanas suaves para no contaminar el historial del stall check.',
      'En modo Definición (cut), el stall check se omite automáticamente porque mantener fuerza en déficit ya es un buen resultado.',
    ],
    keywords: [
      'entreno',
      'entrenamiento',
      'series',
      'peso',
      'reps',
      'e1rm',
      'descanso',
      'haptica',
      'stall',
      'estancamiento',
      'deload',
      'descarga',
      'imc',
      'bmr',
      'tdee',
      'calorias',
    ],
    targetTab: 'training',
    targetLabel: 'Ir a Entreno',
  },
  {
    id: 'focus',
    order: 5,
    title: 'Enfoque / Pomodoro',
    category: 'enfoque',
    categoryLabel: 'Enfoque',
    avatar: 'scholar_focus',
    summary:
      'Bloques profundos de 15, 25, 45 o 60 minutos que fortalecen INT/PER, dan monedas y dañan jefes.',
    steps: [
      'Elige la duración del bloque: 15, 25, 45 o 60 minutos.',
      'Pulsa "Iniciar" y enfócate en una sola tarea (estudiar, trabajar, leer) sin cambiar de pantalla.',
      'Al llegar a 00:00 (o pulsar "Registrar sesión completada"), recibirás XP, monedas y +1 INT/+1 PER (bloques ≥25 min).',
      'Si tienes un Boss Gate activo, los minutos enfocados se suman automáticamente a la tarea de Pomodoro del jefe.',
    ],
    example:
      'Una sesión de 25 min otorga +30 XP estimados, +10 monedas, +1 INT, +1 PER y descuenta 25 min de la meta de concentración del jefe activo.',
    tips: [
      'Usa el rol "Estudiante" en Ajustes si prefieres que la 4.ª misión diaria sea estudio profundo en lugar de cardio.',
      'No registres sesiones que no hiciste: el valor real del sistema está en medir tu concentración verdadera.',
    ],
    keywords: [
      'enfoque',
      'focus',
      'pomodoro',
      'temporizador',
      'estudio',
      'concentracion',
      'int',
      'per',
      'minutos',
    ],
    targetTab: 'focus',
    targetLabel: 'Ir a Enfoque',
  },
  {
    id: 'shop-gates',
    order: 6,
    title: 'Tienda, Inventario y Boss Gates',
    category: 'economia',
    categoryLabel: 'Economía',
    avatar: 'merchant_boss',
    summary:
      'Convierte tus monedas en equipo con buffs pasivos reales y vence guardianes para ascender E → S.',
    steps: [
      'En "Tienda e Inventario", compra equipo acorde a tu rango y saldo de monedas, o consumibles para restaurar HP/MP.',
      'Equipa un arma, una armadura y un accesorio a la vez; verás tus modificadores activos arriba (+XP, +% XP, +% Oro, Escudo de racha).',
      'En "Boss Gates", revisa los requisitos de nivel y atributos de cada guardián en orden: E → D → C → B → A → S.',
      'Cuando se habilite "Desafiar Jefe", completa sus tareas reales (series, Pomodoro y misiones) y pulsa "Reclamar victoria y ascender".',
    ],
    example:
      'La Daga del Cazador (+5 XP planos) y la Coraza de Cuero (+10% Oro) hacen que una misión de 40 XP y 25 monedas te dé 45 XP y 28 monedas mientras estén equipadas.',
    tips: [
      'Buffs pasivos: flatXp (XP fija extra), xpPercent (+% XP), goldPercent (+% monedas), streakShield (perdona 1 día perdido/semana) y statCap (eleva el techo de un atributo).',
      'Si un botón dice "Requisitos pendientes", aún te falta nivel, stats o derrotar al jefe anterior.',
    ],
    keywords: [
      'tienda',
      'inventario',
      'buffs',
      'flatxp',
      'xppercent',
      'goldpercent',
      'streakshield',
      'statcap',
      'consumibles',
      'boss',
      'gate',
      'jefe',
      'rango',
      'ascenso',
    ],
    targetTab: 'shop',
    targetLabel: 'Ir a Tienda y Gates',
  },
  {
    id: 'settings-updates',
    order: 7,
    title: 'Ajustes, Respaldos y Actualizaciones',
    category: 'sistema',
    categoryLabel: 'Sistema',
    avatar: 'core_settings',
    summary:
      'Personaliza equipo y penalizaciones, protege tu progreso con JSON y actualiza el APK desde GitHub Releases.',
    steps: [
      'Configura tu nombre, rol diario (General / Estudiante) y equipo disponible para adaptar misiones y catálogo de ejercicios.',
      'Activa o desactiva las penalizaciones por días perdidos y la vibración háptica según tu preferencia.',
      'Antes de cambios grandes o reinstalar la app, pulsa "Exportar y copiar" para guardar tu respaldo JSON en un lugar seguro.',
      'Pulsa "Buscar actualizaciones" para consultar GitHub Releases; si hay nueva versión, toca "Descargar APK" e instálalo encima.',
    ],
    example:
      'Para cambiar de teléfono: exporta el JSON en el equipo antiguo, envíatelo por mensaje privado, pégalo en el equipo nuevo y pulsa "Importar JSON". Todo tu nivel, series e inventario volverán intactos.',
    tips: [
      'El importador valida la versión y el formato del JSON; si está incompleto o corrupto, rechaza la importación sin borrar tus datos actuales.',
      'Al instalar una build nueva con el mismo paquete (com.manti1206.thesystem), Android conserva tus datos locales; aun así, tener un respaldo JSON es la mejor práctica.',
    ],
    keywords: [
      'ajustes',
      'respaldo',
      'backup',
      'json',
      'exportar',
      'importar',
      'actualizaciones',
      'apk',
      'github',
      'releases',
      'equipo',
      'reiniciar',
    ],
    targetTab: 'settings',
    targetLabel: 'Ir a Ajustes',
  },
] as const;

export const MANUAL_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'e1RM',
    meaning:
      'Repetición máxima estimada (fórmula de Epley: peso × (1 + reps/30)). Permite comparar fuerza aunque cambies el número de repeticiones.',
    keywords: ['fuerza', 'epley', '1rm', 'entreno'],
  },
  {
    term: 'TDEE',
    meaning:
      'Gasto energético diario total. Calorías aproximadas que quemas al día sumando metabolismo basal y actividad.',
    keywords: ['calorias', 'biometria', 'energia', 'dieta'],
  },
  {
    term: 'BMR',
    meaning:
      'Tasa metabólica basal (fórmula Mifflin-St Jeor). Energía mínima que tu cuerpo necesita en reposo absoluto.',
    keywords: ['basal', 'calorias', 'metabolismo', 'biometria'],
  },
  {
    term: 'IMC',
    meaning:
      'Índice de masa corporal (peso en kg dividido entre altura en metros al cuadrado). Referencia orientativa inicial.',
    keywords: ['peso', 'altura', 'biometria', 'salud'],
  },
  {
    term: 'XP',
    meaning:
      'Puntos de experiencia ganados por misiones, series, enfoque y jefes. Llenar la barra sube tu nivel y da +3 puntos libres.',
    keywords: ['experiencia', 'nivel', 'progreso'],
  },
  {
    term: 'DAILY_XP_CAP',
    meaning:
      'Límite diario de 260 XP para evitar sobreentrenamiento o inflar niveles en un solo día.',
    keywords: ['limite', 'tope', '260', 'misiones'],
  },
  {
    term: 'STR',
    meaning: 'Fuerza (Strength). Representa capacidad de carga, empuje y tracción.',
    keywords: ['atributo', 'fuerza', 'stat'],
  },
  {
    term: 'VIT',
    meaning: 'Vitalidad (Vitality). Eleva tu HP máximo y refleja resistencia física.',
    keywords: ['atributo', 'hp', 'salud', 'stat'],
  },
  {
    term: 'AGI',
    meaning: 'Agilidad (Agility). Asociada a cardio, movilidad y velocidad.',
    keywords: ['atributo', 'cardio', 'movilidad', 'stat'],
  },
  {
    term: 'INT',
    meaning: 'Inteligencia (Intelligence). Eleva tu MP máximo y premia estudio y aprendizaje.',
    keywords: ['atributo', 'mp', 'estudio', 'stat'],
  },
  {
    term: 'PER',
    meaning: 'Percepción (Perception). Refleja constancia, disciplina y concentración Pomodoro.',
    keywords: ['atributo', 'enfoque', 'pomodoro', 'stat'],
  },
  {
    term: 'Boss Gate',
    meaning:
      'Guardián que bloquea el salto al siguiente rango (E → S) hasta cumplir nivel, stats y tareas reales.',
    keywords: ['jefe', 'rango', 'ascenso', 'portal'],
  },
  {
    term: 'Deload',
    meaning:
      'Semana o sesión de descarga planificada con menor carga/volumen para disipar fatiga y volver a progresar.',
    keywords: ['descarga', 'stall', 'recuperacion', 'entreno'],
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
        ...section.steps,
        ...section.tips,
        ...section.keywords,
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
