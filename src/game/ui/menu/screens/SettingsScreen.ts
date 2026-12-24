import { playSound } from '../../../audio/soundBoard';
import type { Progress } from '../../../progress/Progress';
import { VOLUME_STEPS, type Settings } from '../../../save/settings';
import { element } from '../../dom';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

interface Choice<T> {
  readonly value: T;
  readonly label: string;
}

type Row =
  | {
      readonly kind: 'volume';
      readonly key: 'musicVolume' | 'soundVolume';
      readonly label: string;
      readonly hint: string;
    }
  | {
      readonly kind: 'choice';
      readonly key: ChoiceKey;
      readonly label: string;
      readonly hint: string;
      readonly choices: readonly Choice<Settings[ChoiceKey]>[];
    }
  | { readonly kind: 'fullscreen'; readonly label: string; readonly hint: string }
  | {
      readonly kind: 'action';
      readonly label: string;
      readonly hint: string;
      readonly disabled: boolean;
      readonly onSelect: () => void;
    };

type ChoiceKey = 'muted' | 'textSpeed' | 'wayTrail' | 'reducedMotion' | 'touchControls';

const OFF_ON: readonly Choice<boolean>[] = [
  { value: false, label: 'Off' },
  { value: true, label: 'On' },
];
const AUTO_ON_OFF = [
  { value: 'auto', label: 'Auto' },
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
] as const;

export interface SettingsScreenOptions {
  readonly progress: Progress;
  readonly onReset: () => void;
  readonly onClose: () => void;
}

/**
 * Every setting, changed with left/right (or the ◀ ▶ arrows) and saved immediately.
 * A line under the list explains the selected setting.
 */
export class SettingsScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly progress: Progress;
  private readonly rows: readonly Row[];
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly values: HTMLElement[] = [];
  private readonly hint: HTMLElement;
  /** The rows' list: it scrolls where they don't all fit (a phone held upright). */
  private readonly list: HTMLElement;
  private index = 0;

  constructor(options: SettingsScreenOptions) {
    this.progress = options.progress;
    const { screen, body } = createPanel({
      title: 'Settings',
      className: 'settings',
      onClose: options.onClose,
      veil: true,
    });
    this.element = screen;

    const rows: Row[] = [
      { kind: 'volume', key: 'musicVolume', label: 'Music', hint: 'How loud the music is.' },
      {
        kind: 'volume',
        key: 'soundVolume',
        label: 'Sound effects',
        hint: 'How loud footsteps, chimes and other sounds are.',
      },
      { kind: 'choice', key: 'muted', label: 'Mute', hint: 'Silences all sound.', choices: OFF_ON },
      {
        kind: 'choice',
        key: 'textSpeed',
        label: 'Text speed',
        hint: 'How quickly dialogue appears.',
        choices: [
          { value: 'slow', label: 'Slow' },
          { value: 'normal', label: 'Normal' },
          { value: 'fast', label: 'Fast' },
          { value: 'instant', label: 'Instant' },
        ],
      },
      {
        kind: 'choice',
        key: 'wayTrail',
        label: 'Show the way',
        hint: 'Once every memory here is found, faint arrows lead to the next place.',
        choices: OFF_ON,
      },
      {
        kind: 'choice',
        key: 'reducedMotion',
        label: 'Reduced motion',
        hint: 'Calms decorative movement. Auto follows your device setting.',
        choices: AUTO_ON_OFF,
      },
      {
        kind: 'choice',
        key: 'touchControls',
        label: 'Touch controls',
        hint: 'The on-screen joystick and button. Auto shows them on touch screens.',
        choices: AUTO_ON_OFF,
      },
    ];
    if (document.fullscreenEnabled) {
      rows.push({ kind: 'fullscreen', label: 'Fullscreen', hint: 'Fills the whole screen.' });
    }
    rows.push({
      kind: 'action',
      label: 'Reset progress…',
      hint: options.progress.hasProgress
        ? 'Erases all progress and starts over. Settings are kept.'
        : 'Nothing to reset yet.',
      disabled: !options.progress.hasProgress,
      onSelect: options.onReset,
    });
    this.rows = rows;

    this.list = element('div', 'settings__rows');
    rows.forEach((row, index) => this.list.append(this.buildRow(row, index)));
    this.hint = element('p', 'settings__hint');
    this.hint.setAttribute('aria-live', 'polite');
    body.append(this.list, this.hint);
    this.render();
    document.addEventListener('fullscreenchange', this.render);
  }

  handleKey(key: MenuKey): boolean {
    switch (key) {
      case 'up':
        this.move(-1);
        return true;
      case 'down':
        this.move(1);
        return true;
      case 'left':
        this.change(this.index, -1);
        return true;
      case 'right':
        this.change(this.index, 1);
        return true;
      case 'confirm':
        this.activateRow(this.index);
        return true;
      default:
        return false;
    }
  }

  activate(): void {
    this.select(this.index);
    this.render();
  }

  destroy(): void {
    document.removeEventListener('fullscreenchange', this.render);
  }

  /** Moves the selection, wrapping around and skipping rows that can't be used. */
  private move(step: 1 | -1): void {
    const count = this.rows.length;
    for (let i = 1; i < count; i++) {
      const index = (this.index + step * i + count) % count;
      const row = this.rows[index];
      if (row && !(row.kind === 'action' && row.disabled)) {
        this.select(index);
        return;
      }
    }
  }

  private buildRow(row: Row, index: number): HTMLButtonElement {
    const button = element('button', `settings-row settings-row--${row.kind}`);
    button.type = 'button';
    button.append(element('span', 'settings-row__label', row.label));
    const value = element('span', 'settings-row__value');
    button.append(value);
    if (row.kind === 'action') {
      if (row.disabled) {
        button.classList.add('is-disabled');
        button.setAttribute('aria-disabled', 'true');
      }
    } else {
      const previous = element('span', 'settings-row__arrow settings-row__arrow--left');
      const next = element('span', 'settings-row__arrow settings-row__arrow--right');
      previous.addEventListener('click', (event) => {
        event.stopPropagation();
        this.select(index);
        this.change(index, -1);
      });
      next.addEventListener('click', (event) => {
        event.stopPropagation();
        this.select(index);
        this.change(index, 1);
      });
      // Order: label, ◀, value, ▶.
      button.insertBefore(previous, value);
      button.append(next);
    }
    button.addEventListener('click', () => {
      this.select(index);
      this.activateRow(index);
    });
    button.addEventListener('pointermove', () => {
      if (index !== this.index) this.select(index);
    });
    button.addEventListener('focus', () => this.mark(index));
    this.buttons.push(button);
    this.values.push(value);
    return button;
  }

  /** Enter or a tap: cycles choices forward, toggles, or runs the action. */
  private activateRow(index: number): void {
    const row = this.rows[index];
    if (!row) return;
    if (row.kind === 'action') {
      if (!row.disabled) row.onSelect();
    } else if (row.kind === 'volume') {
      const current = this.progress.settings[row.key];
      this.progress.updateSettings({ [row.key]: current >= VOLUME_STEPS ? 0 : current + 1 });
      this.render();
    } else {
      this.change(index, 1, true);
    }
  }

  private change(index: number, step: 1 | -1, wrap = false): void {
    const row = this.rows[index];
    if (!row) return;
    if (row.kind === 'volume') {
      const current = this.progress.settings[row.key];
      const next = Math.min(VOLUME_STEPS, Math.max(0, current + step));
      if (next !== current) this.progress.updateSettings({ [row.key]: next });
      // A sound at the new level (the music she hears already).
      playSound(next === current ? 'blocked' : 'menu-move', { volume: 0.8 });
    } else if (row.kind === 'choice') {
      const current = row.choices.findIndex(
        (choice) => choice.value === this.progress.settings[row.key],
      );
      const count = row.choices.length;
      const target = wrap
        ? (current + step + count) % count
        : Math.min(count - 1, Math.max(0, current + step));
      const choice = row.choices[target];
      if (choice && target !== current) this.progress.updateSettings({ [row.key]: choice.value });
      playSound(target === current ? 'blocked' : 'menu-move', { volume: 0.8 });
    } else if (row.kind === 'fullscreen') {
      toggleFullscreen();
    }
    this.render();
  }

  private readonly render = (): void => {
    const { settings } = this.progress;
    this.rows.forEach((row, index) => {
      const value = this.values[index];
      const button = this.buttons[index];
      if (!value || !button) return;
      let text = '';
      if (row.kind === 'volume') {
        const level = settings[row.key];
        value.replaceChildren(
          ...Array.from({ length: VOLUME_STEPS }, (_, cell) =>
            element('span', `volume__cell${cell < level ? ' is-on' : ''}`),
          ),
        );
        text = `${level} of ${VOLUME_STEPS}`;
      } else if (row.kind === 'choice') {
        text = row.choices.find((choice) => choice.value === settings[row.key])?.label ?? '';
        value.textContent = text;
      } else if (row.kind === 'fullscreen') {
        text = document.fullscreenElement ? 'On' : 'Off';
        value.textContent = text;
      }
      button.setAttribute('aria-label', text ? `${row.label}: ${text}` : row.label);
    });
    this.hint.textContent = this.rows[this.index]?.hint ?? '';
  };

  private select(index: number): void {
    this.mark(index);
    this.buttons[index]?.focus({ preventScroll: true });
  }

  private mark(index: number): void {
    this.index = index;
    this.buttons.forEach((button, i) => button.classList.toggle('is-selected', i === index));
    this.hint.textContent = this.rows[index]?.hint ?? '';
    this.keepInView(this.buttons[index]);
  }

  /** Scrolls the list (and only the list) just enough to show a row wholly. */
  private keepInView(row: HTMLElement | undefined): void {
    if (!row || this.list.scrollHeight <= this.list.clientHeight) return;
    const box = this.list.getBoundingClientRect();
    const at = row.getBoundingClientRect();
    if (at.top < box.top) this.list.scrollTop -= box.top - at.top;
    else if (at.bottom > box.bottom) this.list.scrollTop += at.bottom - box.bottom;
  }
}

function toggleFullscreen(): void {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => undefined);
  } else {
    void document.documentElement.requestFullscreen().catch(() => undefined);
  }
}
