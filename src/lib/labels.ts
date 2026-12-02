import type { Quadrant, TaskStatus } from './types';

export const QUADRANT_LABELS: Record<Quadrant, string> = {
  do: "Faire aujourd'hui",
  plan: 'Planifier',
  delegate: 'Déléguer',
  later: 'Reporter',
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  in_review: 'En validation',
  done: 'Terminée',
};
