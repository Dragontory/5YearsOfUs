import * as Phaser from 'phaser';
import { createProceduralTextures } from '../art/proceduralTextures';
import { registerCharacter } from '../characters/characterTextures';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ContentIssue } from '../content/issues';
import { loadLocationData } from '../content/loadContent';
import { SANDBOX, type LocationEntry } from '../content/locations';
import { getServices } from '../services';
import { SceneKeys } from './sceneKeys';

/** Until chapter travel exists (Iteration 6) the game starts in the sandbox. */
const START_LOCATION: LocationEntry = SANDBOX;

/** Prepares shared textures, loads the first location, then starts it. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    const { content } = getServices(this);
    createProceduralTextures(this.textures);
    for (const character of Object.values(content.characters)) {
      registerCharacter(this.textures, this.anims, character);
    }
    void this.startLocation(START_LOCATION);
  }

  private async startLocation(location: LocationEntry): Promise<void> {
    const { content } = getServices(this);
    const issues: ContentIssue[] = [];
    const data = await loadLocationData(content.read, location, content.characters, issues);
    content.log.report(location.id, issues);
    if (!data.map) {
      this.showProblem(`The map for "${location.id}" could not be loaded.`);
      return;
    }
    this.scene.start(SceneKeys.Location, data);
  }

  /** A last resort, shown only if a location can't be played at all. */
  private showProblem(message: string): void {
    const { width, height } = GAME_CONFIG;
    this.add
      .text(width / 2, height / 2, `${message}\nSee the browser console for details.`, {
        fontFamily: '"Jersey 10", monospace',
        fontSize: '16px',
        color: '#f6e7d8',
        align: 'center',
        wordWrap: { width: width - 40 },
      })
      .setOrigin(0.5)
      .setResolution(4);
  }
}
