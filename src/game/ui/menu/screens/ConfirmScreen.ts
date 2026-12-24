import { element } from '../../dom';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

export interface ConfirmOptions {
  readonly title: string;
  readonly message: readonly string[];
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  /**
   * How long the confirm button stays unusable after the dialog opens, so a double
   * click or a held key can't confirm by accident.
   */
  readonly armDelayMs?: number;
}

/**
 * Asks before something that can't be undone. The safe choice is selected first,
 * Escape cancels, and the dangerous choice only works after a short pause.
 */
export class ConfirmScreen implements MenuScreen {
  readonly element: HTMLElement;
  readonly overlay = true;
  private readonly cancel: HTMLButtonElement;
  private readonly confirm: HTMLButtonElement;
  private readonly options: ConfirmOptions;
  private armed = false;
  private selected: 'cancel' | 'confirm' = 'cancel';
  private readonly timer: number;

  constructor(options: ConfirmOptions) {
    this.options = options;
    const { screen, body } = createPanel({
      title: options.title,
      className: 'confirm',
      onClose: options.onCancel,
      veil: true,
    });
    this.element = screen;
    screen.setAttribute('role', 'alertdialog');
    for (const line of options.message) body.append(element('p', 'confirm__message', line));

    this.cancel = this.button('confirm__cancel', options.cancelLabel, 'cancel');
    this.confirm = this.button('confirm__confirm is-arming', options.confirmLabel, 'confirm');
    this.confirm.setAttribute('aria-disabled', 'true');
    const delay = options.armDelayMs ?? 1000;
    this.confirm.style.setProperty('--arm-ms', `${delay}ms`);
    const buttons = element('div', 'confirm__buttons');
    buttons.append(this.cancel, this.confirm);
    body.append(buttons);

    this.timer = window.setTimeout(() => {
      this.armed = true;
      this.confirm.classList.remove('is-arming');
      this.confirm.removeAttribute('aria-disabled');
    }, delay);
  }

  handleKey(key: MenuKey): boolean {
    switch (key) {
      case 'left':
      case 'up':
        this.select('cancel');
        return true;
      case 'right':
      case 'down':
        this.select('confirm');
        return true;
      case 'confirm':
        this.choose(this.selected);
        return true;
      case 'back':
        this.options.onCancel();
        return true;
      default:
        return false;
    }
  }

  activate(): void {
    this.select(this.selected);
  }

  destroy(): void {
    window.clearTimeout(this.timer);
  }

  private button(
    className: string,
    label: string,
    choice: 'cancel' | 'confirm',
  ): HTMLButtonElement {
    const button = element('button', `confirm__button ${className}`, label);
    button.type = 'button';
    button.addEventListener('click', () => this.choose(choice));
    button.addEventListener('focus', () => this.mark(choice));
    return button;
  }

  private choose(choice: 'cancel' | 'confirm'): void {
    if (choice === 'cancel') this.options.onCancel();
    else if (this.armed) this.options.onConfirm();
  }

  private select(choice: 'cancel' | 'confirm'): void {
    this.mark(choice);
    (choice === 'cancel' ? this.cancel : this.confirm).focus({ preventScroll: true });
  }

  private mark(choice: 'cancel' | 'confirm'): void {
    this.selected = choice;
    this.cancel.classList.toggle('is-selected', choice === 'cancel');
    this.confirm.classList.toggle('is-selected', choice === 'confirm');
  }
}
