/** What a key press means in a menu ('zoom' and 'hint' are used by the area map). */
export type MenuKey = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'zoom' | 'hint';

export interface KeyLike {
  readonly key: string;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
}

/**
 * The same keys as in the game: arrows or WASD to move, E, Space or Enter to choose,
 * Escape to go back; Z to zoom (as in the photo viewer) and H for a hint. Null for
 * anything else (Tab still moves focus as usual).
 */
export function menuKeyFor(event: KeyLike): MenuKey | null {
  if (event.altKey || event.ctrlKey || event.metaKey) return null;
  switch (event.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    case 'Enter':
    case ' ':
    case 'e':
    case 'E':
      return 'confirm';
    case 'Escape':
      return 'back';
    case 'z':
    case 'Z':
      return 'zoom';
    case 'h':
    case 'H':
      return 'hint';
    default:
      return null;
  }
}
