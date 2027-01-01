import type { ImageSourcePropType } from 'react-native';

export interface ExerciseMediaAsset {
  combined?: ImageSourcePropType; // assets/exercises/<id>.png (INICIO + CONTRACCIÓN)
  start?: ImageSourcePropType; // assets/exercises/<id>_start.png
  end?: ImageSourcePropType; // assets/exercises/<id>_end.png
}

/**
 * Mapa estático 100% offline para Metro bundler.
 * Solo incluye los PNG ya existentes en assets/exercises/ para no romper el build.
 * Los 11 restantes quedan listos en comentarios para activarlos apenas se guarden sus PNG.
 */
export const EXERCISE_ASSET_OVERRIDES: Partial<
  Record<string, ImageSourcePropType>
> = {
  // === INTEGRADOS (24 / 25) ===
  pushup: require('../../assets/exercises/pushup.png'),
  db_bench_press: require('../../assets/exercises/db_bench_press.png'),
  cable_chest_press: require('../../assets/exercises/cable_chest_press.png'),
  machine_chest_press: require('../../assets/exercises/machine_chest_press.png'),
  db_shoulder_press: require('../../assets/exercises/db_shoulder_press.png'),
  inverted_row: require('../../assets/exercises/inverted_row.png'),
  pullup: require('../../assets/exercises/pullup.png'),
  db_row: require('../../assets/exercises/db_row.png'),
  bb_row: require('../../assets/exercises/bb_row.png'),
  cable_lat_pulldown: require('../../assets/exercises/cable_lat_pulldown.png'),
  db_bicep_curl: require('../../assets/exercises/db_bicep_curl.png'),
  bw_squat: require('../../assets/exercises/bw_squat.png'),
  db_goblet_squat: require('../../assets/exercises/db_goblet_squat.png'),
  bb_back_squat: require('../../assets/exercises/bb_back_squat.png'),
  machine_leg_press: require('../../assets/exercises/machine_leg_press.png'),
  calf_raise: require('../../assets/exercises/calf_raise.png'),
  glute_bridge: require('../../assets/exercises/glute_bridge.png'),
  db_rdl: require('../../assets/exercises/db_rdl.png'),
  bb_deadlift: require('../../assets/exercises/bb_deadlift.png'),
  cable_pull_through: require('../../assets/exercises/cable_pull_through.png'),
  machine_leg_curl: require('../../assets/exercises/machine_leg_curl.png'),
  plank_crunch: require('../../assets/exercises/plank_crunch.png'),
  cable_crunch: require('../../assets/exercises/cable_crunch.png'),
  burpees: require('../../assets/exercises/burpees.png'),

  // === PENDIENTE (1 / 25 — descomentar al guardar bb_bench_press.png en assets/exercises/) ===
  // bb_bench_press: require('../../assets/exercises/bb_bench_press.png'),
};

export const EXERCISE_MEDIA: Partial<Record<string, ExerciseMediaAsset>> =
  Object.fromEntries(
    Object.entries(EXERCISE_ASSET_OVERRIDES).map(([id, asset]) => [
      id,
      asset ? { combined: asset } : undefined,
    ]),
  );
