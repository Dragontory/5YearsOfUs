import type { MealChoice, MealCourse } from '../../interactions/types';

/**
 * Making a meal together: one dish chosen from each course, in order. There is nothing
 * to get wrong; every meal is a good one. Pure, so it can be tested; the panel that
 * plays it is MealTogether.ts.
 */
export interface MealProgress {
  /** The course being chosen from (equal to the number of courses once done). */
  readonly course: number;
  /** What has been picked so far, one per course. */
  readonly picks: readonly MealChoice[];
}

export function startMeal(): MealProgress {
  return { course: 0, picks: [] };
}

export function isMealDone(courses: readonly MealCourse[], progress: MealProgress): boolean {
  return progress.course >= courses.length;
}

/** Picks a dish from the current course and moves on to the next. */
export function pickDish(
  courses: readonly MealCourse[],
  progress: MealProgress,
  choice: number,
): MealProgress {
  const course = courses[progress.course];
  const picked = course?.choices[choice];
  if (!picked) return progress;
  return { course: progress.course + 1, picks: [...progress.picks, picked] };
}

/** Where the selection moves to (it wraps around the row). */
export function moveSelection(count: number, selected: number, step: number): number {
  if (count <= 0) return 0;
  return (((selected + step) % count) + count) % count;
}
