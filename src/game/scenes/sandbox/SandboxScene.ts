import * as Phaser from 'phaser';
import { GAME_CONFIG } from '../../config/gameConfig';
import { CHARACTERS, COMPANION_CHARACTER, PLAYER_CHARACTER } from '../../config/characters';
import { RegistryKeys } from '../../config/registryKeys';
import { Character } from '../../entities/Character';
import { generateSandboxMap, type TilePosition } from '../../maps/sandboxMap';
import { CameraFollow } from '../../systems/CameraFollow';
import { MovementInput } from '../../systems/MovementInput';
import { getMovementVector } from '../../utils/movement';
import { SceneKeys } from '../sceneKeys';
import { buildSandboxWorld, type SandboxWorld } from './sandboxWorld';

/**
 * Development sandbox for checking movement, animation, collision and depth sorting.
 * Not part of the final adventure. In development builds, press C to swap which
 * character you control.
 */
export class SandboxScene extends Phaser.Scene {
  private her!: Character;
  private him!: Character;
  private controlled!: Character;
  private movementInput!: MovementInput;
  private cameraFollow!: CameraFollow;
  private world!: SandboxWorld;
  private lastDebugStatus = '';

  constructor() {
    super(SceneKeys.Sandbox);
  }

  create(): void {
    const map = generateSandboxMap();
    const world = buildSandboxWorld(this, map);
    this.world = world;

    const feetAt = ({ tileX, tileY }: TilePosition): [number, number] => {
      const tile = GAME_CONFIG.tileSize;
      return [(tileX + 0.5) * tile, (tileY + 1) * tile - 3];
    };
    this.her = new Character(this, CHARACTERS[PLAYER_CHARACTER], ...feetAt(map.playerSpawn), {
      facing: 'down',
    });
    this.him = new Character(this, CHARACTERS[COMPANION_CHARACTER], ...feetAt(map.companionSpawn), {
      facing: 'left',
      immovable: true,
    });
    this.controlled = this.her;

    for (const character of [this.her, this.him]) {
      this.physics.add.collider(character.sprite, world.obstacles);
    }
    this.physics.add.collider(this.her.sprite, this.him.sprite);

    this.movementInput = new MovementInput(this);
    this.cameraFollow = new CameraFollow(this.cameras.main, world, this.controlled.sprite, {
      halfLifeMs: 90,
      offsetY: -12,
    });

    // Sprite positions are final only after physics runs, so visuals and the camera
    // are synced in POST_UPDATE rather than in update().
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics);
    });

    if (import.meta.env.DEV) {
      this.input.keyboard?.on('keydown-C', () => this.swapControlledCharacter());
    }

    this.cameras.main.fadeIn(600, 27, 20, 36);
  }

  override update(): void {
    this.controlled.move(getMovementVector(this.movementInput.read()), GAME_CONFIG.playerSpeed);
  }

  private readonly afterPhysics = (_time: number, delta: number): void => {
    this.her.syncVisuals();
    this.him.syncVisuals();
    this.world.occlusion.update(this.controlled.sprite, delta);
    this.cameraFollow.update(delta);
    if (import.meta.env.DEV) {
      this.publishDebugStatus();
    }
  };

  /** Dev tool: control the other character to inspect their animations. */
  private swapControlledCharacter(): void {
    const previous = this.controlled;
    previous.stop();
    previous.setImmovable(true);
    this.controlled = previous === this.her ? this.him : this.her;
    this.controlled.setImmovable(false);
    this.cameraFollow.follow(this.controlled.sprite);
  }

  private publishDebugStatus(): void {
    const { x, y } = this.controlled.sprite;
    const { tileSize } = GAME_CONFIG;
    const status =
      `${this.controlled.definition.id} · tile (${Math.floor(x / tileSize)}, ${Math.floor(y / tileSize)})` +
      ` · facing ${this.controlled.facing}`;
    if (status !== this.lastDebugStatus) {
      this.lastDebugStatus = status;
      this.registry.set(RegistryKeys.DebugStatus, status);
    }
  }
}
