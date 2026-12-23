import { playSound } from '../../audio/soundBoard';
import { moveSelection } from '../../minigames/meal/meal';
import type { ActionInput } from '../../systems/ActionInput';
import { element, pointerButton } from '../dom';
import { UI_TEXT } from '../strings';

/** What she chose to do after the ending. */
export type EndingChoiceId = 'watch' | 'card' | 'letter' | 'stay';

const CHOICES: readonly { readonly id: EndingChoiceId; readonly label: () => string }[] = [
  { id: 'watch', label: () => UI_TEXT.ending.watchAgain },
  { id: 'card', label: () => UI_TEXT.ending.readCard },
  { id: 'letter', label: () => UI_TEXT.ending.readLetter },
  { id: 'stay', label: () => UI_TEXT.ending.stay },
];

/**
 * After the ending, talking to him: watch it again, read the card again, read the
 * handwritten letter again (if there is one), or stay a while in the garden.
 * Keys: ← → choose · E pick · Esc stay. Touch: tap a choice.
 */
export class EndingChoice {
  private readonly root = element('div', 'ending-choice');
  private readonly buttons: HTMLButtonElement[];
  private selected = 0;
  /** The choices offered this time (the letter only when there is one). */
  private offered: EndingChoiceId[] = [];
  private resolveChoice: ((choice: EndingChoiceId) => void) | null = null;

  constructor(layer: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-label', UI_TEXT.ending.choiceTitle);
    const panel = element('div', 'ending-choice__panel pixel-panel');
    const row = element('div', 'ending-choice__row');
    this.buttons = CHOICES.map((choice, index) => {
      const button = pointerButton('ending-choice__button', choice.label(), () => {
        this.select(this.offered.indexOf(CHOICES[index]?.id ?? 'stay'));
        this.choose(choice.id);
      });
      button.textContent = choice.label();
      return button;
    });
    row.append(...this.buttons);
    panel.append(
      element('p', 'ending-choice__title', UI_TEXT.ending.choiceTitle),
      row,
      element('p', 'ending-choice__hint', UI_TEXT.ending.choiceHint),
    );
    this.root.append(panel);
    layer.append(this.root);
  }

  get isOpen(): boolean {
    return this.resolveChoice !== null;
  }

  /** The ids of the choices offered (for tests). */
  get choices(): readonly EndingChoiceId[] {
    return this.offered;
  }

  /** Asks; resolves with the choice. `letter`: also offer the handwritten letter. */
  ask(options: { readonly letter?: boolean } = {}): Promise<EndingChoiceId> {
    this.offered = CHOICES.filter((choice) => choice.id !== 'letter' || options.letter).map(
      (choice) => choice.id,
    );
    CHOICES.forEach((choice, index) => {
      const button = this.buttons[index];
      if (button) button.hidden = !this.offered.includes(choice.id);
    });
    this.select(0);
    this.root.hidden = false;
    return new Promise((resolve) => {
      this.resolveChoice = resolve;
    });
  }

  /** Call every frame while open. */
  update(actions: ActionInput): void {
    if (!this.resolveChoice) return;
    if (actions.consume('cancel')) this.choose('stay');
    else if (actions.consume('previous')) this.select(this.selected - 1);
    else if (actions.consume('next')) this.select(this.selected + 1);
    else if (actions.consume('interact')) this.choose(this.offered[this.selected] ?? 'stay');
  }

  destroy(): void {
    this.choose('stay');
    this.root.remove();
  }

  private select(index: number): void {
    const before = this.selected;
    this.selected = moveSelection(this.offered.length, index, 0);
    if (this.resolveChoice && this.selected !== before) playSound('menu-move');
    const chosen = this.offered[this.selected];
    CHOICES.forEach((choice, i) =>
      this.buttons[i]?.classList.toggle('is-selected', choice.id === chosen),
    );
  }

  private choose(choice: EndingChoiceId): void {
    const resolve = this.resolveChoice;
    if (!resolve) return;
    playSound(choice === 'stay' ? 'menu-back' : 'menu-select');
    this.resolveChoice = null;
    this.root.hidden = true;
    resolve(choice);
  }
}
