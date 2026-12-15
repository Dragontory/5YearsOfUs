import * as Phaser from 'phaser';
import { TextureKeys } from '../art/placeholderTextures';
import { GAME_CONFIG } from '../config/gameConfig';
import { RegistryKeys } from '../config/registryKeys';
import { TemporaryPlayer } from '../entities/TemporaryPlayer';
import { generateSandboxMap } from '../maps/sandboxMap';
import { KeyboardMovementInput } from '../systems/KeyboardMovementInput';
import { getMovementVector } from '../utils/movement';
import { SceneKeys } from './sceneKeys';

/**
 * Development sandbox: a small test map for checking rendering, scaling and movement.
 * Not part of the final adventure.
 */
export class SandboxScene extends Phaser.Scene {
  private player!: TemporaryPlayer;
  private movementInput!: KeyboardMovementInput;
  private lastDebugStatus = '';

  constructor() {
    super(SceneKeys.Sandbox);
  }

  create(): void {
    const { tileSize } = GAME_CONFIG;
    const mapData = generateSandboxMap();

    const map = this.make.tilemap({
      data: mapData.tiles,
      tileWidth: tileSize,
      tileHeight: tileSize,
    });
    const tileset = map.addTilesetImage(
      TextureKeys.SandboxTiles,
      TextureKeys.SandboxTiles,
      tileSize,
      tileSize,
      0,
      0,
    );
    if (!tileset) {
      throw new Error('Sandbox tileset failed to load.');
    }
    map.createLayer(0, tileset, 0, 0);

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    this.player = new TemporaryPlayer(
      this,
      (mapData.spawn.tileX + 0.5) * tileSize,
      (mapData.spawn.tileY + 0.5) * tileSize,
    );
    this.movementInput = new KeyboardMovementInput(this);

    // Basic follow; smoothing and dead zones are tuned in Iteration 2.
    this.cameras.main.startFollow(this.player.sprite, true);
    this.cameras.main.fadeIn(600, 27, 20, 36);
  }

  override update(): void {
    this.player.move(getMovementVector(this.movementInput.read()), GAME_CONFIG.playerSpeed);

    if (import.meta.env.DEV) {
      this.publishDebugStatus();
    }
  }

  private publishDebugStatus(): void {
    const { x, y } = this.player.sprite;
    const { tileSize } = GAME_CONFIG;
    const status = `player tile (${Math.floor(x / tileSize)}, ${Math.floor(y / tileSize)})`;
    if (status !== this.lastDebugStatus) {
      this.lastDebugStatus = status;
      this.registry.set(RegistryKeys.DebugStatus, status);
    }
  }
}
