import type { ExercisePoseType, MuscleGroup } from '../lib';
import { ExercisePoseViewer } from './ExercisePoseViewer';

interface ExercisePoseSvgProps {
  poseType: ExercisePoseType;
  primaryMuscles?: readonly MuscleGroup[];
  exerciseId?: string;
  size?: 'hero' | 'compact' | 'mini';
  animated?: boolean;
}

/**
 * Wrapper de compatibilidad que delega en ExercisePoseViewer
 * (sin figuras geométricas rígidas de palos/rectángulos).
 */
export function ExercisePoseSvg({
  poseType,
  primaryMuscles,
  exerciseId,
  size = 'hero',
  animated,
}: ExercisePoseSvgProps) {
  return (
    <ExercisePoseViewer
      exerciseId={exerciseId ?? poseType}
      poseType={poseType}
      primaryMuscles={primaryMuscles}
      size={size}
      animated={animated}
    />
  );
}
