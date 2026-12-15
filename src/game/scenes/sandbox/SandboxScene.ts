import * as Phaser from 'phaser';
import { CHARACTERS, COMPANION_CHARACTER, PLAYER_CHARACTER } from '../../config/characters';
import { GAME_CONFIG } from '../../config/gameConfig';
import { RegistryKeys } from '../../config/registryKeys';
import { Character } from '../../entities/Character';
import { createActionHandlers } from '../../interactions/actionHandlers';
import {
  areaInteractable,
  characterInteractable,
  propInteractable,
} from '../../interactions/Interactable';
import {
  InteractionEvents,
  InteractionSystem,
  type InteractionEvent,
} from '../../interactions/InteractionSystem';
import { generateSandboxMap, type SandboxMap, type TilePosition } from '../../maps/sandboxMap';
import { getServices } from '../../services';
import { ActionInput } from '../../systems/ActionInput';
import { CameraFollow } from '../../systems/CameraFollow';
import { InputLock } from '../../systems/InputLock';
import { MovementInput } from '../../systems/MovementInput';
import type { TouchControls } from '../../systems/TouchControls';
import type { DialoguePresenter } from '../../ui/dialogue';
import { DialogueBox } from '../../ui/dialogue/DialogueBox';
import type { PhotoPresenter } from '../../ui/photos';
import { PhotoViewer } from '../../ui/photos/PhotoViewer';
import { getMovementVector } from '../../utils/movement';
import { SceneKeys } from '../sceneKeys';
import { isSandboxInteractionId, SANDBOX_INTERACTIONS } from './sandboxInteractions';
import { buildSandboxWorld, type SandboxWorld } from './sandboxWorld';

const STANDING_STILL = { x: 0, y: 0 } as const;

/**
 * Development sandbox for checking movement, animation, collision, depth sorting and
 * interactions. Not part of the final adventure. In development builds, press C to swap
 * which character you control.
 */
export class SandboxScene extends Phaser.Scene {
  private her!: Character;
  private him!: Character;
  private controlled!: Character;
  private world!: SandboxWorld;
  private movementInput!: MovementInput;
  private actions!: ActionInput;
  private inputLock!: InputLock;
  private dialogue!: DialoguePresenter;
  private photos!: PhotoPresenter;
  private interactions!: InteractionSystem;
  private touch!: TouchControls;
  private cameraFollow!: CameraFollow;
  private lastInteraction = '';
  private lastDebugStatus = '';

  constructor() {
    super(SceneKeys.Sandbox);
  }

  create(): void {
    const map = generateSandboxMap();
    this.world = buildSandboxWorld(this, map);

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
      this.physics.add.collider(character.sprite, this.world.obstacles);
    }
    this.physics.add.collider(this.her.sprite, this.him.sprite);

    const services = getServices(this);
    this.touch = services.touchControls;
    this.movementInput = new MovementInput(this);
    this.actions = new ActionInput(this, this.touch);
    this.inputLock = new InputLock();
    this.dialogue = new DialogueBox(services.uiLayer.element, {
      charactersPerSecond: GAME_CONFIG.textSpeed,
    });
    this.photos = new PhotoViewer(services.uiLayer.element, services.overlayRoot);
    this.interactions = new InteractionSystem(this, this.controlled, {
      lock: this.inputLock,
      actions: this.actions,
      handlers: createActionHandlers({ dialogue: this.dialogue, photos: this.photos }),
    });
    this.addInteractables(map);
    this.interactions.events.on(InteractionEvents.Finished, ({ id, count }: InteractionEvent) => {
      this.lastInteraction = `${id} ×${count}`;
    });

    this.cameraFollow = new CameraFollow(this.cameras.main, this.world, this.controlled.sprite, {
      halfLifeMs: 90,
      offsetY: -12,
    });

    // Sprite positions are final only after physics runs, so visuals, interaction
    // targeting and the camera are updated in POST_UPDATE rather than in update().
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics);
      this.interactions.destroy();
      this.dialogue.destroy();
      this.photos.destroy();
      this.actions.destroy();
      this.touch.setInteractHint(null);
      this.touch.setSuppressed(false);
    });

    if (import.meta.env.DEV) {
      this.input.keyboard?.on('keydown-C', () => this.swapControlledCharacter());
    }

    this.cameras.main.fadeIn(600, 27, 20, 36);
  }

  override update(_time: number, delta: number): void {
    this.actions.update();
    // Open interfaces get first claim on button presses.
    this.dialogue.update(this.actions, delta);
    this.photos.update(this.actions, delta);

    const direction = this.inputLock.isLocked
      ? STANDING_STILL
      : getMovementVector(this.movementInput.read());
    this.controlled.move(direction, GAME_CONFIG.playerSpeed);
  }

  private readonly afterPhysics = (time: number, delta: number): void => {
    this.her.syncVisuals();
    this.him.syncVisuals();
    this.interactions.update(time, delta);
    const interfaceOpen = this.dialogue.isOpen || this.photos.isOpen;
    this.touch.setSuppressed(interfaceOpen);
    this.touch.setInteractHint(
      interfaceOpen ? null : (this.interactions.focused?.definition.icon ?? null),
    );
    this.world.occlusion.update(this.controlled.sprite, delta);
    this.cameraFollow.update(delta);
    if (import.meta.env.DEV) {
      this.publishDebugStatus();
    }
  };

  private addInteractables(map: SandboxMap): void {
    const { tileSize } = GAME_CONFIG;
    for (const { object, image, base } of this.world.props) {
      if (object.interaction && isSandboxInteractionId(object.interaction)) {
        this.interactions.add(
          propInteractable(SANDBOX_INTERACTIONS[object.interaction], image, base),
        );
      }
    }
    for (const area of map.areas) {
      if (!isSandboxInteractionId(area.interaction)) continue;
      const rect = {
        x: area.tileX * tileSize,
        y: area.tileY * tileSize,
        width: area.width * tileSize,
        height: area.height * tileSize,
      };
      const anchor = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      this.interactions.add(areaInteractable(SANDBOX_INTERACTIONS[area.interaction], rect, anchor));
    }
    this.interactions.add(characterInteractable(SANDBOX_INTERACTIONS.him, this.him));
    this.interactions.add(characterInteractable(SANDBOX_INTERACTIONS.her, this.her));
  }

  /** Dev tool: control the other character to inspect their animations. */
  private swapControlledCharacter(): void {
    if (this.inputLock.isLocked) return;
    const previous = this.controlled;
    previous.stop();
    previous.setImmovable(true);
    this.controlled = previous === this.her ? this.him : this.her;
    this.controlled.setImmovable(false);
    this.interactions.setPlayer(this.controlled);
    this.cameraFollow.follow(this.controlled.sprite);
  }

  private publishDebugStatus(): void {
    const { x, y } = this.controlled.sprite;
    const { tileSize } = GAME_CONFIG;
    const target = this.interactions.focused?.definition.id ?? '–';
    const status =
      `${this.controlled.definition.id} · tile (${Math.floor(x / tileSize)}, ${Math.floor(y / tileSize)})` +
      ` · facing ${this.controlled.facing}\n` +
      `target ${target} · last ${this.lastInteraction || '–'}` +
      (this.inputLock.isLocked ? ' · input locked' : '');
    if (status !== this.lastDebugStatus) {
      this.lastDebugStatus = status;
      this.registry.set(RegistryKeys.DebugStatus, status);
    }
  }
}
