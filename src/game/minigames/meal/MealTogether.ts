import { playSound } from '../../audio/soundBoard';
import { paintDish } from '../../art/dishArt';
import { toDataUrl } from '../../art/toDataUrl';
import type { MealChoice, MealCourse } from '../../interactions/types';
import type { ActionInput } from '../../systems/ActionInput';
import { element, pointerButton } from '../../ui/dom';
import { UI_TEXT } from '../../ui/strings';
import type { MinigameAction, MinigamePresenter } from '../types';
import { HOT_DISHES, type DishKind } from './dishes';
import { isMealDone, moveSelection, pickDish, startMeal, type MealProgress } from './meal';

export interface MealStage {
  /** The interface layer, for the menu panel. */
  readonly ui: HTMLElement;
  readonly actions: ActionInput;
  /** His name, shown with what he says about each dish. */
  readonly companionName: () => string;
}

interface Panel {
  readonly root: HTMLElement;
  readonly course: HTMLElement;
  readonly choices: HTMLElement;
  readonly says: HTMLElement;
  readonly saysText: HTMLElement;
  readonly slots: readonly HTMLElement[];
  readonly hint: HTMLElement;
}

/**
 * Making a meal together, at a counter: a dish chosen from each course in turn (a menu
 * of 2–4 pictures), each landing on a tray, with what he says about it if the content
 * gives him a line. Once every course is chosen the tray is ready; there is nothing to
 * get wrong. Escape or Stop puts it away at any time.
 *
 * Keys: ← → choose · E pick. Touch: tap a dish.
 */
export class MealTogether implements MinigamePresenter {
  private readonly stage: MealStage;
  private readonly pictures = new Map<DishKind, string>();
  private courses: readonly MealCourse[] = [];
  private progress: MealProgress = startMeal();
  private selected = 0;
  private panel: Panel | null = null;
  private finish: (() => void) | null = null;

  constructor(stage: MealStage) {
    this.stage = stage;
  }

  get isOpen(): boolean {
    return this.panel !== null;
  }

  /** The meal so far (for tests and the dev overlay). */
  get picks(): readonly MealChoice[] {
    return this.progress.picks;
  }

  get done(): boolean {
    return this.panel !== null && isMealDone(this.courses, this.progress);
  }

  async play(action: MinigameAction): Promise<void> {
    if (this.panel || !action.courses || action.courses.length === 0) return;
    this.courses = action.courses;
    this.progress = startMeal();
    this.selected = 0;
    this.panel = this.build(action.title ?? UI_TEXT.meal.title);
    this.showCourse();
    await new Promise<void>((resolve) => (this.finish = resolve));
    this.panel?.root.remove();
    this.panel = null;
  }

  /** Call every frame, while open. */
  update(): void {
    if (!this.panel) return;
    const { actions } = this.stage;
    if (actions.consume('cancel')) {
      this.end();
      return;
    }
    if (isMealDone(this.courses, this.progress)) {
      if (actions.consume('interact')) this.end();
      return;
    }
    if (actions.consume('previous')) this.select(this.selected - 1);
    else if (actions.consume('next')) this.select(this.selected + 1);
    else if (actions.consume('interact')) this.pick(this.selected);
  }

  private end(): void {
    const finish = this.finish;
    this.finish = null;
    finish?.();
  }

  private build(title: string): Panel {
    const root = element('div', 'meal');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', title);
    const box = element('div', 'meal__panel pixel-panel');
    const course = element('p', 'meal__course');
    const choices = element('div', 'meal__choices');
    const saysText = element('span', 'meal__says-text');
    const says = element('p', 'meal__says');
    says.append(element('span', 'meal__speaker', this.stage.companionName()), saysText);
    says.hidden = true;
    const tray = element('div', 'meal__tray');
    tray.setAttribute('aria-label', UI_TEXT.meal.tray);
    const slots = this.courses.map(() => element('span', 'meal__slot'));
    tray.append(...slots);
    box.append(element('p', 'meal__title', title), course, choices, says, tray);
    const hint = element('p', 'meal__hint pixel-plate');
    const stop = pointerButton('meal__stop pixel-plate', UI_TEXT.meal.stop, () => this.end());
    stop.append(UI_TEXT.meal.stop, element('span', 'meal__keys', UI_TEXT.meal.stopKey));
    root.append(box, hint, stop);
    // Once the meal is ready, a tap anywhere carries on.
    root.addEventListener('pointerup', () => {
      if (isMealDone(this.courses, this.progress)) this.end();
    });
    this.stage.ui.append(root);
    return { root, course, choices, says, saysText, slots, hint };
  }

  /** Shows the dishes of the course being chosen from (or, once done, the meal). */
  private showCourse(): void {
    const panel = this.panel;
    if (!panel) return;
    const index = this.progress.course;
    const course = this.courses[index];
    if (!course) {
      panel.root.classList.add('is-done');
      panel.course.textContent = UI_TEXT.meal.ready;
      panel.choices.replaceChildren();
      panel.hint.replaceChildren(
        element('span', 'meal__keys', UI_TEXT.meal.continueKeys),
        element('span', 'meal__touch', UI_TEXT.meal.continueTouch),
      );
      return;
    }
    panel.course.textContent = UI_TEXT.meal.course(index + 1, this.courses.length, course.name);
    panel.choices.replaceChildren(
      ...course.choices.map((choice, i) => {
        const button = pointerButton('meal__choice', choice.name, () => {
          this.select(i);
          this.pick(i);
        });
        button.append(this.dish(choice.dish), element('span', 'meal__name', choice.name));
        return button;
      }),
    );
    panel.hint.replaceChildren(
      element('span', 'meal__keys', UI_TEXT.meal.hintKeys),
      element('span', 'meal__touch', UI_TEXT.meal.hintTouch),
    );
    this.select(0);
  }

  private select(index: number): void {
    const buttons = this.panel?.choices.children;
    if (!buttons) return;
    const before = this.selected;
    this.selected = moveSelection(buttons.length, index, 0);
    if (this.selected !== before) playSound('menu-move');
    [...buttons].forEach((button, i) =>
      button.classList.toggle('is-selected', i === this.selected),
    );
  }

  private pick(index: number): void {
    const panel = this.panel;
    if (!panel || isMealDone(this.courses, this.progress)) return;
    const before = this.progress.course;
    this.progress = pickDish(this.courses, this.progress, index);
    const picked = this.progress.picks[before];
    if (!picked) return;
    playSound('dish');
    // Onto the tray.
    const slot = panel.slots[before];
    if (slot) {
      slot.replaceChildren(this.dish(picked.dish));
      slot.classList.add('is-filled');
      slot.classList.toggle('is-hot', HOT_DISHES.has(picked.dish));
    }
    panel.saysText.textContent = picked.says ?? '';
    panel.says.hidden = !picked.says;
    this.showCourse();
  }

  /** A dish's picture, pixel art scaled up crisply. */
  private dish(kind: DishKind): HTMLImageElement {
    let url = this.pictures.get(kind);
    if (!url) {
      url = toDataUrl(paintDish(kind));
      this.pictures.set(kind, url);
    }
    const image = element('img', 'meal__dish');
    image.src = url;
    image.alt = '';
    image.draggable = false;
    return image;
  }
}
