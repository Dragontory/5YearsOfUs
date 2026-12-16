import * as Phaser from 'phaser';
import { createProceduralTextures } from '../art/proceduralTextures';
import { registerCharacter } from '../characters/characterTextures';
import { findLocation, type LocationEntry } from '../content/locations';
import { getServices } from '../services';
import { travelTo } from './location/travel';
import { SceneKeys } from './sceneKeys';

/**
 * Prepares shared textures, then opens the title screen (Start / Continue). In
 * development, `?location=<id>` skips straight to a place instead.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    const { content, progress } = getServices(this);
    createProceduralTextures(this.textures);
    for (const character of Object.values(content.characters)) {
      registerCharacter(this.textures, this.anims, character);
    }
    if (progress.loadNotes.length > 0) {
      console.warn('[save]', ...progress.loadNotes);
    }
    if (!progress.persistent) {
      console.warn(
        '[save] This browser does not allow saving; progress lasts until the tab closes.',
      );
    }

    const jump = developmentJump();
    if (jump) {
      void travelTo(this, jump, {});
      return;
    }
    this.scene.start(SceneKeys.Title);
  }
}

/** Development only: `?location=<id>` starts anywhere (e.g. `?location=sandbox`). */
function developmentJump(): LocationEntry | undefined {
  if (!import.meta.env.DEV) return undefined;
  const id = new URLSearchParams(window.location.search).get('location');
  if (!id) return undefined;
  const location = findLocation(id);
  if (!location) console.warn(`[dev] No location "${id}".`);
  return location;
}
