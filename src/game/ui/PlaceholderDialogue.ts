import type { ActionInput } from '../systems/ActionInput';
import type { DialoguePresenter, DialogueRequest } from './dialogue';

/**
 * TEMPORARY plain-text dialogue box, so interactions can be tried out in Iteration 3.
 * The real pixel-art dialogue UI (portraits, typewriter text, photographs) replaces it
 * in Iteration 4 behind the same DialoguePresenter interface.
 *
 * E / Space / Enter or a tap: next page (closes after the last). Escape: close.
 */
export class PlaceholderDialogue implements DialoguePresenter {
  private readonly panel = document.createElement('div');
  private readonly speaker = document.createElement('p');
  private readonly text = document.createElement('p');
  private readonly hint = document.createElement('p');
  private request: DialogueRequest | null = null;
  private page = 0;
  private resolveClosed: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.panel.className = 'placeholder-dialogue';
    this.speaker.className = 'placeholder-dialogue__speaker';
    this.text.className = 'placeholder-dialogue__text';
    this.hint.className = 'placeholder-dialogue__hint';
    this.panel.setAttribute('aria-live', 'polite');
    this.panel.hidden = true;
    this.panel.append(this.speaker, this.text, this.hint);
    this.panel.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.advance();
    });
    container.append(this.panel);
  }

  get isOpen(): boolean {
    return this.request !== null;
  }

  show(request: DialogueRequest): Promise<void> {
    this.close();
    if (request.pages.length === 0) {
      return Promise.resolve();
    }
    this.request = request;
    this.page = 0;
    this.render();
    this.panel.hidden = false;
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  update(actions: ActionInput): void {
    if (!this.isOpen) return;
    if (actions.consume('cancel')) {
      this.close();
    } else if (actions.consume('interact')) {
      this.advance();
    }
  }

  destroy(): void {
    this.close();
    this.panel.remove();
  }

  private advance(): void {
    if (!this.request) return;
    if (this.page < this.request.pages.length - 1) {
      this.page++;
      this.render();
    } else {
      this.close();
    }
  }

  private close(): void {
    this.request = null;
    this.panel.hidden = true;
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }

  private render(): void {
    if (!this.request) return;
    const { speaker, pages } = this.request;
    this.speaker.textContent = speaker ?? '';
    this.speaker.hidden = !speaker;
    this.text.textContent = pages[this.page] ?? '';
    const more = this.page < pages.length - 1;
    const counter = pages.length > 1 ? `${this.page + 1}/${pages.length} ` : '';
    this.hint.textContent = `${counter}${more ? '▼' : '■'}`;
  }
}
