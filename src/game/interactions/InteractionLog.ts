/**
 * Remembers how many times each interaction has been completed. Variants and, from
 * Iteration 6, progress and the save file build on these counts.
 */
export class InteractionLog {
  private readonly counts = new Map<string, number>();

  count(id: string): number {
    return this.counts.get(id) ?? 0;
  }

  /** Records one completed interaction and returns the new total. */
  record(id: string): number {
    const total = this.count(id) + 1;
    this.counts.set(id, total);
    return total;
  }
}

/** The variant for an interaction used `timesBefore` times already; the last one repeats. */
export function selectVariant<T>(variants: readonly T[], timesBefore: number): T | undefined {
  if (variants.length === 0) return undefined;
  return variants[Math.min(Math.max(0, timesBefore), variants.length - 1)];
}
