import * as Phaser from 'phaser';
import { createPlaceholderTextures } from '../art/placeholderTextures';
import { SceneKeys } from './sceneKeys';

/** Prepares shared resources, then hands off to the first playable scene. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    createPlaceholderTextures(this.textures);
    this.scene.start(SceneKeys.Sandbox);
  }
}
