/** Extra pause after punctuation, measured in characters' worth of time. */
const PAUSES: Readonly<Record<string, number>> = {
  '.': 7,
  '!': 7,
  '?': 7,
  '…': 9,
  ',': 3,
  ';': 4,
  ':': 4,
  '—': 4,
};

/** Splits text into user-perceived characters, so emoji and accents appear whole. */
export function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

/**
 * Reveals text one character at a time, pausing briefly after sentences and commas
 * (only when a space follows, so "3.5" or "..." don't stutter).
 */
export class Typewriter {
  private msPerCharacter: number;
  private units: readonly string[] = [];
  private shown = 0;
  private elapsed = 0;

  /** @param charactersPerSecond reveal speed; 0 or less shows text instantly */
  constructor(charactersPerSecond: number) {
    this.msPerCharacter = 0;
    this.setSpeed(charactersPerSecond);
  }

  /** Changes the reveal speed from the next page on (0 or less: instantly). */
  setSpeed(charactersPerSecond: number): void {
    this.msPerCharacter = charactersPerSecond > 0 ? 1000 / charactersPerSecond : 0;
  }

  start(text: string): void {
    this.units = splitGraphemes(text);
    this.elapsed = 0;
    this.shown = this.msPerCharacter === 0 ? this.units.length : 0;
  }

  update(deltaMs: number): void {
    if (this.done) return;
    this.elapsed += deltaMs;
    while (this.shown < this.units.length) {
      const cost = this.costOfNext();
      if (this.elapsed < cost) break;
      this.elapsed -= cost;
      this.shown++;
    }
  }

  /** Shows the rest of the text immediately. */
  finish(): void {
    this.shown = this.units.length;
  }

  get done(): boolean {
    return this.shown >= this.units.length;
  }

  get visibleText(): string {
    return this.units.slice(0, this.shown).join('');
  }

  get hiddenText(): string {
    return this.units.slice(this.shown).join('');
  }

  /** True while letters are appearing (not between sentences), for mouth animation. */
  get isTalking(): boolean {
    return !this.done && this.pauseAfter(this.units[this.shown - 1]) === 0;
  }

  private costOfNext(): number {
    return this.msPerCharacter * (1 + this.pauseAfter(this.units[this.shown - 1]));
  }

  private pauseAfter(unit: string | undefined): number {
    if (unit === undefined) return 0;
    const next = this.units[this.shown];
    const followedBySpace = next !== undefined && /^\s/.test(next);
    return followedBySpace ? (PAUSES[unit] ?? 0) : 0;
  }
}
