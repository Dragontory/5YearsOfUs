import * as Phaser from 'phaser';
import { createProceduralTextures } from '../art/proceduralTextures';
import { registerCharacter } from '../characters/characterTextures';
import { findLocation, type LocationEntry } from '../content/locations';
import type { Arrival } from '../maps/placement';
import { getServices } from '../services';
import { travelTo } from './location/travel';
import { SceneKeys } from './sceneKeys';

/**
 * Prepares shared textures, then continues the adventure where it was left (or starts
 * it at chapter 1). The title screen with Start / Continue arrives in Iteration 7.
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

    const start = progress.start();
    let location: LocationEntry = start.location;
    let arrival: Arrival = start.position ? { position: start.position } : {};
    const jump = developmentJump();
    if (jump) {
      location = jump;
      arrival = {};
    }
    void travelTo(this, location, arrival);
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
