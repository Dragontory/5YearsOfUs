import * as Phaser from 'phaser';

const FADE_MS = 300;
const FADE_COLOR = [27, 20, 36] as const;

/** Fades the camera out or in (for a moment's change of scene), resolving when done. */
export function fade(scene: Phaser.Scene, direction: 'in' | 'out', ms = FADE_MS): Promise<void> {
  const camera = scene.cameras.main;
  return new Promise((resolve) => {
    const event =
      direction === 'out'
        ? Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE
        : Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE;
    camera.once(event, () => resolve());
    if (direction === 'out') camera.fadeOut(ms, ...FADE_COLOR);
    else camera.fadeIn(ms, ...FADE_COLOR);
  });
}
