import * as Phaser from 'phaser';
import type { CharacterDefinition } from '../../characters/types';
import { PLAYER_CHARACTER } from '../../config/characters';
import { GAME_CONFIG } from '../../config/gameConfig';
import { RegistryKeys } from '../../config/registryKeys';
import type { LocationData } from '../../content/loadContent';
import { toInteractionDefinition } from '../../content/toInteraction';
import type { InteractionContent } from '../../content/types';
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
import type { MapDefinition, MapPlacement } from '../../maps/mapTypes';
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
import { buildWorld, feetOnTile, tileRect, type World } from './buildWorld';

const STANDING_STILL = { x: 0, y: 0 } as const;

/**
 * Plays one location: builds its map, places the characters and connects every
 * interaction on the map to its content from content.json. Started with the
 * LocationData returned by loadLocationData(). In development builds, press C to swap
 * which character you control.
 */
export class LocationScene extends Phaser.Scene {
  private loaded!: LocationData;
  /** Every character on the map; the first is the player character. */
  private cast: Character[] = [];
  private controlled!: Character;
  private world!: World;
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
    super(SceneKeys.Location);
  }

  create(data: LocationData): void {
    const { map } = data;
    if (!map) {
      throw new Error(`Location "${data.location.id}" has no map.`);
    }
    this.loaded = data;
    this.cast = [];
    this.world = buildWorld(this, map);

    const services = getServices(this);
    const { characters } = services.content;
    const player = this.placeCharacter(characters[PLAYER_CHARACTER], map.player, false);
    if (!player) {
      throw new Error(`The player character "${PLAYER_CHARACTER}" is missing.`);
    }
    for (const placement of map.characters) {
      this.placeCharacter(characters[placement.character], placement, true);
    }
    this.controlled = player;

    for (const [index, character] of this.cast.entries()) {
      this.physics.add.collider(character.sprite, this.world.obstacles);
      for (const other of this.cast.slice(index + 1)) {
        this.physics.add.collider(character.sprite, other.sprite);
      }
    }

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
      handlers: createActionHandlers({ dialogue: this.dialogue, photos: this.photos }, characters),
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
    for (const character of this.cast) {
      character.syncVisuals();
    }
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

  private placeCharacter(
    definition: CharacterDefinition | undefined,
    placement: MapPlacement,
    immovable: boolean,
  ): Character | undefined {
    if (!definition) return undefined;
    const feet = feetOnTile(placement.x, placement.y);
    const character = new Character(this, definition, feet.x, feet.y, {
      facing: placement.facing,
      immovable,
    });
    this.cast.push(character);
    return character;
  }

  /** Connects map objects to their interactions. Unknown ids were reported while loading. */
  private addInteractables(map: MapDefinition): void {
    const content = new Map<string, InteractionContent>(
      this.loaded.content.interactions.map((interaction) => [interaction.id, interaction]),
    );

    for (const { prop, image, base } of this.world.props) {
      const interaction = prop.interaction ? content.get(prop.interaction) : undefined;
      if (interaction) {
        const definition = toInteractionDefinition(
          interaction,
          prop.from ? { from: prop.from } : {},
        );
        this.interactions.add(propInteractable(definition, image, base));
      }
    }
    for (const area of map.areas) {
      const interaction = content.get(area.interaction);
      if (!interaction) continue;
      const rect = tileRect(area);
      const anchor = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      this.interactions.add(areaInteractable(toInteractionDefinition(interaction), rect, anchor));
    }
    // The cast is in map order: the player first, then map.characters.
    const placements = [map.player, ...map.characters];
    for (const [index, character] of this.cast.entries()) {
      const id = placements[index]?.interaction;
      const interaction = id ? content.get(id) : undefined;
      if (interaction) {
        const definition = toInteractionDefinition(interaction, { isCharacter: true });
        this.interactions.add(characterInteractable(definition, character));
      }
    }
  }

  /** Dev tool: control another character to inspect their animations. */
  private swapControlledCharacter(): void {
    if (this.inputLock.isLocked || this.cast.length < 2) return;
    const previous = this.controlled;
    previous.stop();
    previous.setImmovable(true);
    const next = this.cast[(this.cast.indexOf(previous) + 1) % this.cast.length] ?? previous;
    this.controlled = next;
    next.setImmovable(false);
    this.interactions.setPlayer(next);
    this.cameraFollow.follow(next.sprite);
  }

  private publishDebugStatus(): void {
    const { x, y } = this.controlled.sprite;
    const { tileSize } = GAME_CONFIG;
    const target = this.interactions.focused?.definition.id ?? '–';
    const status =
      `${this.loaded.location.id} · ${this.controlled.definition.id}` +
      ` · tile (${Math.floor(x / tileSize)}, ${Math.floor(y / tileSize)})` +
      ` · facing ${this.controlled.facing}\n` +
      `target ${target} · last ${this.lastInteraction || '–'}` +
      (this.inputLock.isLocked ? ' · input locked' : '');
    if (status !== this.lastDebugStatus) {
      this.lastDebugStatus = status;
      this.registry.set(RegistryKeys.DebugStatus, status);
    }
  }
}
