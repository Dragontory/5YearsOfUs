/**
 * Blocks player movement and new interactions while something needs the player's full
 * attention (dialogue now; menus and cutscenes later). Several systems can hold it at
 * once: input returns only when every holder has released it.
 */
export class InputLock {
  private readonly holders = new Map<symbol, string>();

  /** Locks input and returns a function that releases this hold (safe to call twice). */
  acquire(reason: string): () => void {
    const token = Symbol(reason);
    this.holders.set(token, reason);
    return () => {
      this.holders.delete(token);
    };
  }

  get isLocked(): boolean {
    return this.holders.size > 0;
  }

  /** Why input is locked, for debugging. */
  get reasons(): readonly string[] {
    return [...this.holders.values()];
  }
}
