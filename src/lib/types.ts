export const QUADRANTS = ['do', 'plan', 'delegate', 'later'] as const;
export type Quadrant = (typeof QUADRANTS)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
