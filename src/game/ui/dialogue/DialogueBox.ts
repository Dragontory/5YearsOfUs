import { toDataUrl } from '../../art/toDataUrl';
import { composePortrait } from '../../characters/portrait';
import type { ActionInput } from '../../systems/ActionInput';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  readingTime,
  type DialogueLine,
  type DialoguePresenter,
  type DialogueRequest,
} from '../dialogue';
import { element } from '../dom';
import { paginate } from './paginate';
import { Typewriter } from './Typewriter';

export interface DialogueBoxOptions {
  /** Typewriter speed; 0 shows each page instantly. */
  readonly charactersPerSecond: number;
}

const MOUTH_FRAME_MS = 110;
const BLINK_MS = 130;
const BLINK_GAP_MS = { min: 2200, max: 5200 } as const;
const FONT_CHECK = '19px "Jersey 10"';

/**
 * The pixel-art dialogue box: name plate, animated portrait, typewriter text and a
 * "more" arrow. E / Space / Enter (or a tap) finishes the current page or moves on;
 * Escape closes. Text too long for the box continues on extra pages automatically.
 */
export class DialogueBox implements DialoguePresenter {
  private readonly root = element('div', 'dialogue');
  private readonly plate = element('div', 'dialogue__name');
  private readonly panel = element('div', 'dialogue__panel');
  private readonly portrait = element('div', 'dialogue__portrait');
  private readonly portraitImage = element('img', 'dialogue__portrait-image');
  private readonly text = element('p', 'dialogue__text');
  private readonly revealed = element('span');
  private readonly unrevealed = element('span', 'dialogue__unrevealed');
  private readonly measure = element('p', 'dialogue__text dialogue__measure');
  private readonly more = element('div', 'dialogue__more');
  private readonly announcer = element('p', 'visually-hidden');
  private readonly typewriter: Typewriter;
  private readonly fontsReady: Promise<unknown>;

  private request: DialogueRequest | null = null;
  private lineIndex = 0;
  private pages: string[] = [];
  private pageIndex = 0;
  private resolveClosed: (() => void) | null = null;
  private renderedLength = -1;
  /** How long the current page has been fully shown (for pages that turn by themselves). */
  private readMs = 0;

  private mouthTimer = 0;
  private mouthOpen = false;
  private blinkTimer = nextBlinkGap();
  private blinking = false;
  private readonly portraitUrls = new Map<string, string>();
  private readonly brokenPortraitFiles = new Set<string>();
  private portraitFile: string | null = null;

  constructor(layer: HTMLElement, options: DialogueBoxOptions) {
    this.typewriter = new Typewriter(options.charactersPerSecond);

    this.root.hidden = true;
    this.text.setAttribute('aria-hidden', 'true');
    this.measure.setAttribute('aria-hidden', 'true');
    this.announcer.setAttribute('aria-live', 'polite');
    this.portraitImage.alt = '';
    this.portraitImage.draggable = false;
    this.text.append(this.revealed, this.unrevealed);
    this.portrait.append(this.portraitImage);
    this.panel.append(this.portrait, this.text, this.measure, this.more);
    this.root.append(this.panel, this.plate, this.announcer);
    layer.append(this.root);

    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.advance();
    });
    this.portraitImage.addEventListener('error', () => {
      // A custom portrait image is missing: fall back to the generated one.
      if (this.portraitFile) {
        console.warn(`Portrait image not found: ${this.portraitFile}`);
        this.brokenPortraitFiles.add(this.portraitFile);
        this.updatePortrait();
      }
    });

    // Measuring text for page breaks needs the real font.
    this.fontsReady = document.fonts.load(FONT_CHECK).catch(() => undefined);
  }

  /** Changes the text speed (the settings menu); 0 shows whole pages at once. */
  setSpeed(charactersPerSecond: number): void {
    this.typewriter.setSpeed(charactersPerSecond);
  }

  get isOpen(): boolean {
    return this.request !== null;
  }

  async show(request: DialogueRequest): Promise<void> {
    this.close();
    if (request.lines.length === 0) return;
    await this.fontsReady;

    this.request = request;
    this.root.hidden = false;
    this.showLine(0);
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  update(actions: ActionInput, deltaMs: number): void {
    if (!this.isOpen) return;
    if (actions.consume('cancel')) {
      this.close();
      return;
    }
    if (actions.consume('interact')) {
      this.advance();
      if (!this.isOpen) return;
    }
    this.typewriter.update(deltaMs);
    this.turnByItself(deltaMs);
    this.animatePortrait(deltaMs);
    this.render();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  /** Finishes the page if it is still appearing, otherwise moves on (or closes). */
  private advance(): void {
    if (!this.request) return;
    if (!this.typewriter.done) {
      this.typewriter.finish();
      this.render();
    } else if (this.pageIndex < this.pages.length - 1) {
      this.pageIndex++;
      this.startPage();
    } else if (this.lineIndex < this.request.lines.length - 1) {
      this.showLine(this.lineIndex + 1);
    } else {
      this.close();
    }
  }

  close(): void {
    this.request = null;
    this.root.hidden = true;
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }

  /** Pages that turn by themselves: once read, on to the next (never past the last). */
  private turnByItself(deltaMs: number): void {
    if (!this.request?.autoAdvance?.() || !this.typewriter.done) return;
    this.readMs += deltaMs;
    const last =
      this.pageIndex >= this.pages.length - 1 && this.lineIndex >= this.request.lines.length - 1;
    if (!last && this.readMs >= readingTime(this.pages[this.pageIndex] ?? '')) this.advance();
  }

  private get line(): DialogueLine | undefined {
    return this.request?.lines[this.lineIndex];
  }

  private showLine(index: number): void {
    this.lineIndex = index;
    const line = this.line;
    if (!line) return;

    this.plate.textContent = line.speaker ?? '';
    this.plate.hidden = !line.speaker;
    this.root.classList.toggle('has-portrait', line.portrait !== undefined);
    this.blinking = false;
    this.updatePortrait();

    this.pages = paginate(line.text, (page) => this.fits(page));
    this.pageIndex = 0;
    this.startPage();
  }

  private startPage(): void {
    const page = this.pages[this.pageIndex] ?? '';
    this.typewriter.start(page);
    this.renderedLength = -1;
    this.readMs = 0;
    const speaker = this.line?.speaker;
    this.announcer.textContent = speaker ? `${speaker}: ${page}` : page;
    this.render();
  }

  /** True if the page fits the text area (the hidden copy grows one line box at a time). */
  private fits(page: string): boolean {
    this.measure.textContent = page;
    const available = this.text.getBoundingClientRect().height;
    return this.measure.getBoundingClientRect().height <= available + 0.5;
  }

  private render(): void {
    const visible = this.typewriter.visibleText;
    if (visible.length !== this.renderedLength) {
      this.renderedLength = visible.length;
      // The unrevealed rest stays in place (invisible) so words never jump lines.
      this.revealed.textContent = visible;
      this.unrevealed.textContent = this.typewriter.hiddenText;
    }
    const finished = this.typewriter.done;
    this.more.hidden = !finished;
    this.root.classList.toggle('is-finished', finished);
  }

  private animatePortrait(deltaMs: number): void {
    const talking = this.typewriter.isTalking;
    this.mouthTimer += deltaMs;
    if (!talking) {
      this.mouthOpen = false;
    } else if (this.mouthTimer >= MOUTH_FRAME_MS) {
      this.mouthTimer = 0;
      this.mouthOpen = !this.mouthOpen;
    }

    this.blinkTimer -= deltaMs;
    if (this.blinkTimer <= 0) {
      this.blinking = !this.blinking;
      this.blinkTimer = this.blinking ? BLINK_MS : nextBlinkGap();
    }
    this.updatePortrait();
  }

  private updatePortrait(): void {
    const portrait = this.line?.portrait;
    this.portrait.hidden = !portrait;
    if (!portrait) return;

    const { character, expression } = portrait;
    const custom = character.portraits?.[expression] ?? character.portraits?.neutral;
    let src: string;
    if (custom && !this.brokenPortraitFiles.has(custom)) {
      this.portraitFile = custom;
      src = resolveAssetUrl(custom);
    } else {
      this.portraitFile = null;
      const key = `${character.id}|${expression}|${this.blinking}|${this.mouthOpen}`;
      src = this.portraitUrls.get(key) ?? '';
      if (!src) {
        src = toDataUrl(
          composePortrait(character.appearance, expression, {
            blink: this.blinking,
            talking: this.mouthOpen,
          }),
        );
        this.portraitUrls.set(key, src);
      }
    }
    if (this.portraitImage.getAttribute('src') !== src) {
      this.portraitImage.src = src;
      // Generated portraits are pixel art; hand-made images keep their own look.
      this.portraitImage.classList.toggle('is-generated', this.portraitFile === null);
    }
  }
}

function nextBlinkGap(): number {
  return BLINK_GAP_MS.min + Math.random() * (BLINK_GAP_MS.max - BLINK_GAP_MS.min);
}
