import type { GameHandle } from '../createGame';
import { RegistryKeys } from '../config/registryKeys';
import { getServices } from '../services';

const TOGGLE_KEY = '`';
const REFRESH_MS = 250;

/**
 * Development-only diagnostics (scale, FPS, controlled character and position). Loaded through a
 * dynamic import guarded by `import.meta.env.DEV`, so it never ships in production.
 * Press ` (backtick) to hide or show it.
 */
export class DevOverlay {
  private readonly handle: GameHandle;
  private readonly element = document.createElement('pre');
  private timer: number | undefined;

  constructor(handle: GameHandle) {
    this.handle = handle;
  }

  mount(): void {
    this.element.className = 'dev-overlay';
    this.element.setAttribute('aria-hidden', 'true');
    document.body.append(this.element);
    window.addEventListener('keydown', this.handleKeyDown);
    this.timer = window.setInterval(() => this.render(), REFRESH_MS);
    this.render();
  }

  unmount(): void {
    window.clearInterval(this.timer);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.element.remove();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === TOGGLE_KEY) {
      this.element.hidden = !this.element.hidden;
    }
    // Shift+R: start over quickly while developing (players use Settings → Reset progress).
    if (event.key === 'R' && event.shiftKey && !event.repeat) {
      if (window.confirm('Reset all progress and start again from chapter 1? (development)')) {
        getServices(this.handle.game).progress.reset();
        window.location.reload();
      }
    }
  };

  private render(): void {
    const { game, scaler } = this.handle;
    const scale = scaler.current;
    const status: unknown = game.registry.get(RegistryKeys.DebugStatus);
    const mode = scale.pixelPerfect ? 'pixel-perfect' : 'fractional fit';

    const services = getServices(game);
    const { errors, warnings } = services.content.log.counts;
    const { progress } = services;
    const save = progress.save;
    const saveLine =
      `save: ${save.location} · ${save.completedChapters.length} chapter(s) complete · ` +
      `${save.memories.length} memor${save.memories.length === 1 ? 'y' : 'ies'}` +
      (progress.persistent ? '' : ' · NOT SAVING (storage unavailable)');
    const content =
      errors + warnings > 0
        ? `content: ${errors} error(s), ${warnings} warning(s) (see console or npm run validate)`
        : 'content: OK';

    this.element.textContent = [
      `dev build · ${Math.round(game.loop.actualFps)} fps`,
      `scale ×${formatScale(scale.devicePixelsPerGamePixel)} device px (${mode})`,
      typeof status === 'string' ? status : 'starting…',
      content,
      saveLine,
      'WASD / arrows: move · E / Space: interact · Esc: close',
      'Photos: ← → browse · Z enlarge · C: swap character · ` hides this',
      'Shift+R: reset progress · ?location=<id> jumps (e.g. sandbox, zoo)',
    ].join('\n');
  }
}

function formatScale(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
