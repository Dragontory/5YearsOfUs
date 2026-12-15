import * as Phaser from 'phaser';
import { createProceduralTextures } from '../art/proceduralTextures';
import { registerCharacter } from '../characters/characterTextures';
import { CHARACTERS } from '../config/characters';
import { SceneKeys } from './sceneKeys';

/** Prepares shared resources, then hands off to the first playable scene. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    createProceduralTextures(this.textures);
    for (const character of Object.values(CHARACTERS)) {
      registerCharacter(this.textures, this.anims, character);
    }
    this.scene.start(SceneKeys.Sandbox);
  }
}
