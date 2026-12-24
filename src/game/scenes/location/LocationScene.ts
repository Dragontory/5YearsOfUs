import * as Phaser from 'phaser';
import { ambienceFor, musicFor } from '../../audio/catalog';
import { playSound } from '../../audio/soundBoard';
import { isDusty, stepSound, surfaceAt } from '../../audio/surfaces';
import type { CharacterDefinition } from '../../characters/types';
import { COMPANION_CHARACTER, PLAYER_CHARACTER } from '../../config/characters';
import { GAME_CONFIG } from '../../config/gameConfig';
import { RegistryKeys } from '../../config/registryKeys';
import {
  arrivalVia,
  nextChapter,
  previousChapter,
  secretPlace,
  type LocationEntry,
} from '../../content/locations';
import { buildMemories, foundMemoryPhotos, montageCards } from '../../content/memories';
import { DEFAULT_LETTER } from '../../content/parseSpecial';
import { spottingCard, type SpottingEntry } from '../../content/spotting';
import { toInteractionDefinition } from '../../content/toInteraction';
import {
  STAR_COUNT,
  type AnniversaryLetter,
  type InteractionContent,
  type LocationContent,
} from '../../content/types';
import { Character } from '../../entities/Character';
import { createActionHandlers, type InteractionContext } from '../../interactions/actionHandlers';
import { toDialogueLines } from '../../interactions/dialogueLines';
import {
  areaInteractable,
  characterInteractable,
  propInteractable,
} from '../../interactions/Interactable';
import { InteractionLog } from '../../interactions/InteractionLog';
import { runActions, type ActionHandlers } from '../../interactions/runActions';
import { GALLERY_PHOTOS, type InteractionAction } from '../../interactions/types';
import {
  InteractionEvents,
  InteractionSystem,
  type InteractionEvent,
} from '../../interactions/InteractionSystem';
import type { AnimalKind } from '../../maps/animals';
import type {
  MapDefinition,
  MapLight,
  MapPlacement,
  MapRegion,
  MapStar,
} from '../../maps/mapTypes';
import { iceBounds, isIceAt } from '../../maps/ice';
import { MealTogether } from '../../minigames/meal/MealTogether';
import { SkateTogether } from '../../minigames/skating/SkateTogether';
import { TennisRally } from '../../minigames/tennis/TennisRally';
import type { MinigameAction } from '../../minigames/types';
import { exitDirection, feetOnTile, placedInteractions, startPosition } from '../../maps/placement';
import type { Progress } from '../../progress/Progress';
import { remainingRequired, requiredInteractions } from '../../progress/rules';
import { getServices, type GameServices } from '../../services';
import { ActionInput } from '../../systems/ActionInput';
import { CameraFollow, FOLLOW_OFFSET_Y } from '../../systems/CameraFollow';
import { InputLock } from '../../systems/InputLock';
import { MovementInput } from '../../systems/MovementInput';
import type { TouchControls } from '../../systems/TouchControls';
import type { DialoguePresenter } from '../../ui/dialogue';
import { DialogueBox } from '../../ui/dialogue/DialogueBox';
import { AnniversaryCard, type CardContent } from '../../ui/ending/AnniversaryCard';
import { HandwrittenLetter } from '../../ui/ending/HandwrittenLetter';
import { EndingChoice } from '../../ui/ending/EndingChoice';
import { MemoryMontage } from '../../ui/ending/MemoryMontage';
import { TelescopeView } from '../../ui/ending/TelescopeView';
import { TitleReveal } from '../../ui/ending/TitleReveal';
import { PauseButton } from '../../ui/menu/PauseButton';
import type { PhotoPresenter } from '../../ui/photos';
import { PhotoGallery } from '../../ui/photos/PhotoGallery';
import { PhotoViewer } from '../../ui/photos/PhotoViewer';
import { ChapterHud } from '../../ui/progress/ChapterHud';
import { Notices } from '../../ui/progress/Notices';
import { PlaceName } from '../../ui/progress/PlaceName';
import { spottingIcons } from '../../ui/progress/spottingIcons';
import { RegionWatcher, regionAt } from '../../maps/regions';
import { UI_TEXT } from '../../ui/strings';
import { FACING_VECTORS } from '../../utils/facing';
import { getMovementVector, type Vector2Like } from '../../utils/movement';
import { cornerNudge } from '../../utils/cornerNudge';
import type { Rect } from '../../utils/geometry';
import { skateVelocity } from '../../utils/skating';
import type { MemoriesAction } from '../../interactions/actionHandlers';
import type { MenuChoice, MenuSceneData } from '../MenuScene';
import { SceneKeys } from '../sceneKeys';
import { buildWorld, tileRect, type World } from './buildWorld';
import { ExitGates, type ExitGate } from './ExitGates';
import { heartWipe } from '../../ui/HeartWipe';
import { Dust } from './Dust';
import { Emotes } from './Emotes';
import { WaterGlints } from './WaterGlints';
import { WayTrail } from './WayTrail';
import { buildAreaMapView } from './areaMapView';
import { Companion } from './Companion';
import { FireworksShow } from './FireworksShow';
import { Rides } from './Rides';
import { IceReflections } from './IceReflections';
import { Outdoors } from './Outdoors';
import { Skaters } from './Skaters';
import { Squirrels } from './Squirrels';
import { Surf } from './Surf';
import { Horizon } from './Horizon';
import { SitTogether } from './SitTogether';
import { Steam } from './Steam';
import { Students } from './Students';
import { Wildlife } from './Wildlife';
import { LightTheWay, WayLights } from './WayLights';
import { Animals } from './Animals';
import { GardenReveal } from './GardenReveal';
import { HiddenStars } from './HiddenStars';
import { Pets } from './Pets';
import { SecretEnding } from './SecretEnding';
import { SecretPath } from './SecretPath';
import { Motes } from './Motes';
import { REUNION_RADIUS, Reunion } from './Reunion';
import { StarrySky } from './StarrySky';
import { travelTo, type LocationSceneData } from './travel';

const STANDING_STILL = { x: 0, y: 0 } as const;
const FADE_COLOR = [27, 20, 36] as const;
/** Leaving through an exit: how long the heart takes to close (ms). */
const HEART_WIPE_MS = 650;

/**
 * Plays one place: builds its map, places the characters, connects every interaction on
 * the map to its content, and tracks progress. Walking into an exit travels to the
 * neighbouring chapter (the way forward opens once the chapter is complete). Started
 * by travelTo(). In development builds, press C to swap which character you control.
 */
export class LocationScene extends Phaser.Scene {
  private location!: LocationEntry;
  private content!: LocationContent;
  private map!: MapDefinition;
  private services!: GameServices;
  private progress!: Progress;
  /** Ids of the interactions that must be completed to finish this chapter. */
  private required: string[] = [];
  /** Every character on the map; the first is the player character. */
  private cast: Character[] = [];
  private controlled!: Character;
  private world!: World;
  private exits!: ExitGates;
  private movementInput!: MovementInput;
  private actions!: ActionInput;
  private inputLock!: InputLock;
  private dialogue!: DialoguePresenter;
  private photos!: PhotoPresenter;
  private rally!: TennisRally;
  private skating!: SkateTogether;
  private skaters!: Skaters;
  private reflections!: IceReflections;
  private outdoors!: Outdoors;
  private wildlife!: Wildlife;
  private animals!: Animals;
  private students!: Students;
  private rides!: Rides;
  private squirrels!: Squirrels;
  private surf!: Surf;
  private horizon!: Horizon;
  private together!: Companion;
  private fireworks!: FireworksShow;
  private sitting!: SitTogether;
  private gallery!: PhotoGallery;
  private meal!: MealTogether;
  private steam!: Steam;
  private wayLights!: WayLights;
  private lightingWay!: LightTheWay;
  private dust!: Dust;
  private emotes!: Emotes;
  private waterGlints!: WaterGlints;
  /** The anniversary garden: the night sky, drifting motes of light, and the ending. */
  private sky!: StarrySky;
  private motes!: Motes;
  private reveal!: GardenReveal;
  private reunion!: Reunion;
  private montage!: MemoryMontage;
  private titleReveal!: TitleReveal;
  private card!: AnniversaryCard;
  private handwrittenLetter!: HandwrittenLetter;
  private telescope!: TelescopeView;
  private hiddenStars!: HiddenStars;
  /** Faint arrows to the next place once its way is open ("Show the way"). */
  private wayTrail!: WayTrail;
  private pets!: Pets;
  /** The garden's secret gate and stair (only where the map has a secret path). */
  private secretPath: SecretPath | undefined;
  private secretEnding!: SecretEnding;
  private endingChoice!: EndingChoice;
  /** The anniversary card's words (for a place with an ending). */
  private letter: AnniversaryLetter = DEFAULT_LETTER;
  /**
   * A notice has the top of the screen, or a show (the fireworks, sitting together, the
   * way lighting up) or a panel over the screen (the photo wall, the meal): place names wait.
   */
  private noticesBusy = false;
  private showOn = false;
  /** How each kind of interaction step is carried out (also used by the finale). */
  private handlers!: ActionHandlers<InteractionAction, InteractionContext>;
  /** Set while a walk together moves her instead of the controls. */
  private scripted = false;
  /** Lets the player move although an interaction is running (skating together). */
  private freeMovement = false;
  /** The direction the player is pushing toward this frame (zero when standing still). */
  private pushing: Vector2Like = STANDING_STILL;
  /** The collider between the player and him, switched off while they skate together. */
  private companionCollider: Phaser.Physics.Arcade.Collider | null = null;
  private hud!: ChapterHud;
  private pauseButton!: PauseButton;
  private menuOpen = false;
  private notices!: Notices;
  /** The name of the town or area she walks into, when the map has regions. */
  private placeName!: PlaceName;
  /** The animals to spot here (none outside the zoo). */
  private spottingCard: readonly SpottingEntry[] = [];
  /** The region whose light is showing (changes even while she can't move). */
  private lightRegions = new RegionWatcher();
  private regions = new RegionWatcher();
  private interactions!: InteractionSystem;
  private touch!: TouchControls;
  private cameraFollow!: CameraFollow;
  /** Set while walking out to another place. */
  private leaving: { readonly x: number; readonly y: number } | null = null;
  private lastInteraction = '';
  private lastDebugStatus = '';

  constructor() {
    super(SceneKeys.Location);
  }

  create(start: LocationSceneData): void {
    // The same scene object is reused for every place, so reset everything.
    const { data, map } = start;
    this.location = data.location;
    this.content = data.content;
    this.map = map;
    this.letter = start.letter ?? DEFAULT_LETTER;
    this.cast = [];
    this.leaving = null;
    this.freeMovement = false;
    this.scripted = false;
    this.pushing = STANDING_STILL;
    this.companionCollider = null;
    this.menuOpen = false;
    this.lastInteraction = '';
    this.lastDebugStatus = '';

    this.services = getServices(this);
    this.progress = this.services.progress;
    this.touch = this.services.touchControls;
    const { characters } = this.services.content;
    const tracked = this.location.chapter !== undefined;

    // The big pictures painted from here on belong to this place (see the end of create).
    this.services.placeTextures.enter(map.id);
    this.world = buildWorld(this, map);
    this.dust = new Dust(this, () => this.services.preferences.reducedMotion);
    const spot = startPosition(map, start.arrival);
    const player = this.addCharacter(characters[PLAYER_CHARACTER], spot, false);
    if (!player) {
      throw new Error(`The player character "${PLAYER_CHARACTER}" is missing.`);
    }
    for (const placement of map.characters) {
      const feet = feetOnTile(placement.x, placement.y);
      this.addCharacter(
        characters[placement.character],
        { ...feet, facing: placement.facing },
        true,
      );
    }
    this.controlled = player;
    const him = this.companion().him;
    for (const [index, character] of this.cast.entries()) {
      this.physics.add.collider(character.sprite, this.world.obstacles);
      for (const other of this.cast.slice(index + 1)) {
        const collider = this.physics.add.collider(character.sprite, other.sprite);
        if (character === player && other === him) this.companionCollider = collider;
      }
    }
    // On ice: mirror images, and people skating laps in the background.
    this.reflections = new IceReflections(this, map);
    this.skaters = new Skaters(this, map, () => this.cast);
    for (const character of [...this.cast, ...this.skaters.characters]) {
      character.setOnIce(isIceAt(map, character.x, character.y));
      this.reflections.track(character);
    }

    // Outdoors: warm light (or night, by region), falling leaves, birds on the grass and
    // ducks on the water.
    const tile = GAME_CONFIG.tileSize;
    const startRegion = regionAt(map, Math.floor(spot.x / tile), Math.floor(spot.y / tile));
    // At the top of a beach map: the sky over the sea, and the sun going down. (Made before
    // the light, which depends on whether the sun has set.)
    this.horizon = new Horizon(this, map);
    this.outdoors = new Outdoors(this, map, this.lightFor(startRegion), this.world.glows);
    this.wildlife = new Wildlife(this, map, () => this.cast);
    this.waterGlints = new WaterGlints(
      this,
      map,
      () => this.services.preferences.reducedMotion,
      () => this.outdoors.nightness,
    );
    this.animals = new Animals(this, map);
    // On campus: students on the walkways, squirrels on the lawns.
    this.students = new Students(this, map, () => this.cast.map(({ x, y }) => ({ x, y })));
    this.squirrels = new Squirrels(this, map, () => [
      ...this.cast.map(({ x, y }) => ({ x, y })),
      ...this.students.positions,
    ]);
    // By the sea: waves washing up the beach.
    this.surf = new Surf(this, map);
    // At the theme park: the rides going round (and at the market, the sushi belt).
    this.rides = new Rides(this, this.world.props);
    // At the market: steam from the bowls and pots, smoke from the grills, and the
    // lanterns along the way on (lit once the chapter is done).
    this.steam = new Steam(this, this.world.props);
    this.wayLights = new WayLights(this, this.world.props, this.outdoors);
    // In the anniversary garden: the night sky over it, and motes of light drifting up.
    this.sky = new StarrySky(this, map);
    this.motes = new Motes(this, map);
    this.hiddenStars = new HiddenStars(this, map, (id) => this.progress.stars.includes(id));
    const counts = new Map(this.progress.counts(this.location));
    this.pets = new Pets(this, map, (id) => (counts.get(id) ?? 0) > 0);

    // Progress: what this chapter needs, and recording the arrival.
    this.required = tracked ? requiredInteractions(this.content, placedInteractions(map)) : [];
    this.spottingCard = tracked ? spottingCard(this.content, placedInteractions(map)) : [];
    const firstVisit = this.progress.arrive(this.location, spot);
    // A chapter with nothing (reachable) left to do is complete: never block the way. (The
    // last chapter is finished by its ending instead.)
    if (!this.content.ending) this.progress.completeIfDone(this.location, this.required);
    if (this.location.chapter !== undefined && this.progress.isCompleted(this.location)) {
      this.wayLights.lightAll();
    }

    // Interface, in stacking order: counter and menu button, dialogue, photos, notices.
    const ui = this.services.uiLayer.element;
    const { preferences } = this.services;
    this.hud = new ChapterHud(ui);
    this.pauseButton = new PauseButton(ui, () => this.openMenu());
    this.movementInput = new MovementInput(this);
    this.actions = new ActionInput(this, this.touch);
    this.inputLock = new InputLock();
    this.emotes = new Emotes(this, () => preferences.reducedMotion);
    this.dialogue = new DialogueBox(ui, {
      charactersPerSecond: preferences.charactersPerSecond,
      onLine: (line) => {
        if (!line) return this.emotes.reset();
        const id = line.portrait?.character.id;
        const speaker = id ? this.cast.find((one) => one.definition.id === id) : undefined;
        this.emotes.line(speaker, line.portrait?.expression);
      },
    });
    this.photos = new PhotoViewer(ui, this.services.overlayRoot);
    this.gallery = new PhotoGallery(ui, this.photos);
    // The ending's pieces: the memories, the title, the card, and the choice after it.
    this.montage = new MemoryMontage(ui);
    this.titleReveal = new TitleReveal(ui);
    this.card = new AnniversaryCard(ui, this.photos);
    this.handwrittenLetter = new HandwrittenLetter(ui);
    this.telescope = new TelescopeView(ui);
    this.endingChoice = new EndingChoice(ui);
    this.rally = new TennisRally({
      scene: this,
      ui,
      actions: this.actions,
      players: () => ({
        her: player,
        ...this.companion(),
      }),
      spots: map.spots,
      reducedMotion: () => preferences.reducedMotion,
      focus: (target) => this.cameraFollow.follow(target ?? this.controlled.sprite, true),
    });
    this.skating = new SkateTogether({
      scene: this,
      ui,
      actions: this.actions,
      players: () => ({ her: this.controlled, ...this.companion() }),
      ice: iceBounds(map),
      setFreeMovement: (free) => {
        this.freeMovement = free;
      },
      setCompanionCollision: (on) => {
        if (this.companionCollider) this.companionCollider.active = on;
      },
      pushing: () => this.pushing,
      reducedMotion: () => preferences.reducedMotion,
    });
    this.meal = new MealTogether({
      ui,
      actions: this.actions,
      companionName: () => characters[COMPANION_CHARACTER]?.name ?? '',
    });
    this.placeName = new PlaceName(ui);
    this.notices = new Notices(ui, (busy) => {
      this.noticesBusy = busy;
      this.holdPlaceNames();
    });
    this.regions = new RegionWatcher();
    this.lightRegions = new RegionWatcher();
    this.noticesBusy = false;
    this.showOn = false;
    this.updateHud();
    this.together = new Companion({
      scene: this,
      actions: this.actions,
      dialogue: this.dialogue,
      characters,
      map,
      players: () => ({ her: this.controlled, ...this.companion() }),
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      setCompanionCollision: (on) => {
        if (this.companionCollider) this.companionCollider.active = on;
      },
      pushing: () => this.pushing,
      joined: () => this.notices.walkingTogether(characters[COMPANION_CHARACTER]?.name ?? ''),
    });
    this.fireworks = new FireworksShow({
      scene: this,
      actions: this.actions,
      dialogue: this.dialogue,
      characters,
      map,
      players: () => ({ her: this.controlled, ...this.companion() }),
      companion: this.together,
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      focus: (target) => this.cameraFollow.follow(target),
      setLight: (light, fadeMs) => this.outdoors.setLight(light, fadeMs),
      restoreLight: () => this.outdoors.setLight(this.lightFor(this.regionHere())),
      hideGlowsAbove: (y) => this.outdoors.hideGlowsAbove(y),
      reducedMotion: () => preferences.reducedMotion,
    });

    this.sitting = new SitTogether({
      scene: this,
      actions: this.actions,
      dialogue: this.dialogue,
      characters,
      map,
      players: () => ({ her: this.controlled, ...this.companion() }),
      companion: this.together,
      horizon: this.horizon,
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      focus: (target) => this.cameraFollow.follow(target),
      setLight: (light, fadeMs) => this.outdoors.setLight(light, fadeMs),
      restoreLight: () => this.outdoors.setLight(this.lightFor(this.regionHere())),
      reducedMotion: () => preferences.reducedMotion,
    });

    this.lightingWay = new LightTheWay({
      scene: this,
      actions: this.actions,
      dialogue: this.dialogue,
      characters,
      lights: this.wayLights,
      players: () => ({ her: this.controlled, ...this.companion() }),
      companion: this.together,
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      focus: (target) => this.cameraFollow.follow(target),
      reducedMotion: () => preferences.reducedMotion,
    });

    this.reveal = new GardenReveal({
      scene: this,
      actions: this.actions,
      lights: this.wayLights,
      sky: this.sky,
      motes: this.motes,
      players: () => ({ her: this.controlled, ...this.companion() }),
      focus: (target) => this.cameraFollow.follow(target),
      setLight: (light, fadeMs) => this.outdoors.setLight(light, fadeMs),
      light: () => this.lightFor(this.regionHere()),
      reducedMotion: () => preferences.reducedMotion,
    });
    this.reunion = new Reunion({
      scene: this,
      actions: this.actions,
      dialogue: this.dialogue,
      characters,
      players: () => ({ her: this.controlled, ...this.companion() }),
      companion: this.together,
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      setCompanionCollision: (on) => {
        if (this.companionCollider) this.companionCollider.active = on;
      },
      focus: (target) => this.cameraFollow.follow(target),
      setLight: (light, fadeMs) => this.outdoors.setLight(light, fadeMs),
      restoreLight: () => this.outdoors.setLight(this.lightFor(this.regionHere()), 1200),
      brightLight: map.completedLight ?? 'enchanted',
      sky: this.sky,
      motes: this.motes,
      lightAll: () => this.wayLights.lightAll(),
      montage: this.montage,
      title: this.titleReveal,
      card: this.card,
      letter: this.handwrittenLetter,
      handwritten: () => this.letter.handwritten,
      choice: this.endingChoice,
      ending: this.content.ending,
      cardContent: () => this.cardContent(),
      montageCards: async () =>
        montageCards(this.progress.save.memories, await this.services.content.chapters.all()),
      seen: () => this.progress.mainEndingSeen,
      markSeen: () => {
        this.progress.seeMainEnding(this.location);
        this.updateHud();
      },
      reducedMotion: () => preferences.reducedMotion,
    });
    this.secretEnding = new SecretEnding({
      scene: this,
      actions: this.actions,
      map,
      players: () => ({ her: this.controlled, ...this.companion() }),
      companion: this.together,
      setScripted: (scripted) => {
        this.scripted = scripted;
      },
      focus: (target) => this.cameraFollow.follow(target),
      sky: this.sky,
      book: this.card,
      letter: this.handwrittenLetter,
      title: this.titleReveal,
      content: () => this.services.content.secrets.nextChapter,
      seen: () => this.progress.secretEndingSeen,
      markSeen: () => this.progress.seeSecretEnding(),
      reducedMotion: () => preferences.reducedMotion,
    });
    this.secretPath = map.secretPath
      ? new SecretPath(
          {
            scene: this,
            actions: this.actions,
            obstacles: this.world.obstacles,
            her: () => this.controlled,
            focus: (target) => this.cameraFollow.follow(target),
            opened: () => this.exits.open('secret'),
            reducedMotion: () => preferences.reducedMotion,
          },
          map.secretPath,
        )
      : undefined;

    // Mini-games: the tennis rally, skating around the rink together, or making a meal.
    const { rally, skating, meal } = this;
    const minigames = {
      get isOpen(): boolean {
        return rally.isOpen || skating.isOpen || meal.isOpen;
      },
      play: (action: MinigameAction): Promise<void> =>
        action.game === 'tennis'
          ? rally.play(action)
          : action.game === 'meal'
            ? meal.play(action)
            : skating.play(action),
    };
    this.handlers = createActionHandlers(
      {
        dialogue: this.dialogue,
        photos: this.photos,
        minigame: minigames,
        companion: this.together,
        spotting: { spot: (action) => this.spot(action.animal, action.name) },
        fireworks: this.fireworks,
        sitting: this.sitting,
        gallery: this.gallery,
        way: this.lightingWay,
        memories: { show: (action) => this.showMemories(action) },
        ending: this.reunion,
        secretEnding: this.secretEnding,
        telescope: {
          show: (action) =>
            this.telescope.show(action, { reducedMotion: preferences.reducedMotion }),
        },
      },
      characters,
    );
    this.interactions = new InteractionSystem(this, this.controlled, {
      lock: this.inputLock,
      actions: this.actions,
      handlers: this.handlers,
      log: new InteractionLog(this.progress.counts(this.location)),
    });
    this.addInteractables(map);
    this.interactions.events.on(InteractionEvents.Finished, this.onInteractionFinished);
    this.interactions.events.on(InteractionEvents.Started, () => playSound('interact'));

    this.exits = new ExitGates(
      this,
      map,
      (to) =>
        to === 'next'
          ? nextChapter(this.location)
          : to === 'secret'
            ? secretPlace(this.location)
            : previousChapter(this.location),
      (to) =>
        to === 'previous' ||
        (to === 'secret' ? this.progress.secretPathOpen : this.progress.isCompleted(this.location)),
    );
    this.wayTrail = new WayTrail(this, map, {
      gate: () => this.exits.all.find((gate) => gate.exit.to === 'next' && gate.isOpen),
      enabled: () => preferences.wayTrail,
      reducedMotion: () => preferences.reducedMotion,
      nightness: () => this.outdoors.nightness,
    });
    // The secret: the gate's stars (and, once revealed, the open way); in the secret place,
    // the constellation (once seen), and him, come up the stair with her.
    this.secretPath?.showFound(this.starsFound());
    if (this.secretPath && this.progress.secretPathOpen) this.secretPath.showOpen();
    if (this.location.secret) {
      if (this.progress.secretEndingSeen) this.secretEnding.showStars();
      this.together.resume(true);
    }
    this.exits.setReducedMotion(preferences.reducedMotion);
    this.world.ambience.setReducedMotion(preferences.reducedMotion);
    this.skaters.setReducedMotion(preferences.reducedMotion);
    this.outdoors.setReducedMotion(preferences.reducedMotion);
    this.wildlife.setReducedMotion(preferences.reducedMotion);
    this.animals.setReducedMotion(preferences.reducedMotion);
    this.students.setReducedMotion(preferences.reducedMotion);
    this.squirrels.setReducedMotion(preferences.reducedMotion);
    this.surf.setReducedMotion(preferences.reducedMotion);
    this.horizon.setReducedMotion(preferences.reducedMotion);
    this.rides.setReducedMotion(preferences.reducedMotion);
    this.steam.setReducedMotion(preferences.reducedMotion);
    this.sky.setReducedMotion(preferences.reducedMotion);
    this.motes.setReducedMotion(preferences.reducedMotion);
    this.hiddenStars.setReducedMotion(preferences.reducedMotion);
    this.pets.setReducedMotion(preferences.reducedMotion);
    const unsubscribePreferences = preferences.onChange(() => {
      this.dialogue.setSpeed(preferences.charactersPerSecond);
      this.exits.setReducedMotion(preferences.reducedMotion);
      this.world.ambience.setReducedMotion(preferences.reducedMotion);
      this.skaters.setReducedMotion(preferences.reducedMotion);
      this.outdoors.setReducedMotion(preferences.reducedMotion);
      this.wildlife.setReducedMotion(preferences.reducedMotion);
      this.animals.setReducedMotion(preferences.reducedMotion);
      this.students.setReducedMotion(preferences.reducedMotion);
      this.squirrels.setReducedMotion(preferences.reducedMotion);
      this.surf.setReducedMotion(preferences.reducedMotion);
      this.horizon.setReducedMotion(preferences.reducedMotion);
      this.rides.setReducedMotion(preferences.reducedMotion);
      this.steam.setReducedMotion(preferences.reducedMotion);
      this.sky.setReducedMotion(preferences.reducedMotion);
      this.motes.setReducedMotion(preferences.reducedMotion);
      this.hiddenStars.setReducedMotion(preferences.reducedMotion);
      this.pets.setReducedMotion(preferences.reducedMotion);
    });

    this.cameraFollow = new CameraFollow(this.cameras.main, this.world, this.controlled.sprite, {
      halfLifeMs: 90,
      offsetY: FOLLOW_OFFSET_Y,
    });

    // Sprite positions are final only after physics runs, so visuals, interaction
    // targeting and the camera are updated in POST_UPDATE rather than in update().
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pagehide', this.savePosition);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // Each step on its own: one going wrong is reported, but never stops her leaving
      // (the next place starts only once this place has shut down).
      const cleanup: (() => void)[] = [
        () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics),
        () => document.removeEventListener('visibilitychange', this.onVisibilityChange),
        () => window.removeEventListener('pagehide', this.savePosition),
        () => unsubscribePreferences(),
        () => this.interactions.destroy(),
        () => this.dialogue.destroy(),
        () => this.emotes.destroy(),
        () => this.gallery.destroy(),
        () => this.photos.destroy(),
        () => this.rally.destroy(),
        () => this.skating.destroy(),
        () => this.skaters.destroy(),
        () => this.reflections.destroy(),
        () => this.together.destroy(),
        () => this.fireworks.destroy(),
        () => this.wildlife.destroy(),
        () => this.animals.destroy(),
        () => this.students.destroy(),
        () => this.squirrels.destroy(),
        () => this.surf.destroy(),
        () => this.horizon.destroy(),
        () => this.rides.destroy(),
        () => this.steam.destroy(),
        () => this.reunion.destroy(),
        () => this.montage.destroy(),
        () => this.titleReveal.destroy(),
        () => this.card.destroy(),
        () => this.handwrittenLetter.destroy(),
        () => this.telescope.destroy(),
        () => this.hiddenStars.destroy(),
        () => this.wayTrail.destroy(),
        () => this.pets.destroy(),
        () => this.secretPath?.destroy(),
        () => this.secretEnding.destroy(),
        () => this.endingChoice.destroy(),
        () => this.sky.destroy(),
        () => this.motes.destroy(),
        () => this.outdoors.destroy(),
        () => this.hud.destroy(),
        () => this.pauseButton.destroy(),
        () => this.notices.destroy(),
        () => this.placeName.destroy(),
        () => this.actions.destroy(),
        () => this.touch.setInteractHint(null),
        () => this.touch.setSuppressed(false),
      ];
      for (const step of cleanup) {
        try {
          step();
        } catch (error) {
          console.error('[scene] Cleaning up the place failed:', error);
        }
      }
    });

    if (import.meta.env.DEV) {
      this.input.keyboard?.on('keydown-C', () => this.swapControlledCharacter());
    }

    // A garden that lights up as she arrives starts dark the first time (lit after).
    const revealing = map.reveal === true && firstVisit;
    if (revealing) this.reveal.prepare();
    else if (map.reveal) this.reveal.showLit();

    // The place's music and its sounds (by night, if it's night here).
    this.services.audio.playMusic(musicFor(this.location.id), 2);
    this.services.audio.setAmbience(ambienceFor(this.location.id), this.isNight());

    // Everything is built: let go of the big pictures only older places used.
    for (const key of this.services.placeTextures.release()) {
      if (this.textures.exists(key)) this.textures.remove(key);
    }

    // Arrive: fade in from under the title card, then the intro on a first visit.
    const releaseArrival = this.inputLock.acquire('arrival');
    this.services.titleCard.hide();
    this.cameras.main.fadeIn(600, ...FADE_COLOR);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
      releaseArrival();
      void this.arrive(firstVisit, revealing);
    });
  }

  override update(_time: number, delta: number): void {
    this.actions.update();
    // Walking together: Escape ends the walk (before the dialogue closes on it), and the
    // fireworks and sitting together likewise.
    this.together.update(delta);
    this.fireworks.update(delta);
    this.sitting.update();
    this.lightingWay.update();
    this.reveal.update();
    this.secretPath?.update();
    this.secretEnding.update();
    this.reunion.update(delta);
    const showOn = this.showPlaying || this.gallery.isOpen || this.meal.isOpen;
    if (showOn !== this.showOn) {
      this.showOn = showOn;
      this.holdPlaceNames();
    }
    // Open interfaces get first claim on button presses.
    this.dialogue.update(this.actions, delta);
    this.photos.update(this.actions, delta);
    this.reunion.updateCard();
    this.telescope.update(this.actions);
    this.gallery.update(this.actions);
    this.meal.update();
    this.rally.update(delta);
    this.skating.update(delta);
    // Escape with nothing open pauses (open interfaces used their Escape above).
    if (this.canOpenMenu() && this.actions.consume('cancel')) {
      this.openMenu();
      return;
    }

    for (const character of this.cast) {
      character.setOnIce(isIceAt(this.map, character.x, character.y));
    }
    const held = this.inputLock.isLocked && !this.freeMovement;
    const keys =
      this.leaving || held ? STANDING_STILL : getMovementVector(this.movementInput.read());
    this.pushing = keys;
    // The card's letter scrolls with ↑ ↓ held.
    if (this.card.isOpen) this.card.scroll(getMovementVector(this.movementInput.read()).y, delta);
    if (this.handwrittenLetter.isOpen) {
      this.handwrittenLetter.scroll(getMovementVector(this.movementInput.read()).y, delta);
    }
    if (this.scripted) {
      // A walk together moves her.
    } else if (this.leaving) {
      this.controlled.move(this.leaving, GAME_CONFIG.playerSpeed);
    } else if (this.controlled.isOnIce) {
      // Ice: speed builds up and glides; held still, she stops quickly.
      const seconds = Math.min(delta, 50) / 1000;
      const velocity = skateVelocity(this.controlled.velocity, keys, seconds, { braking: held });
      this.controlled.skate(velocity, keys);
    } else {
      // Walking straight into a corner slips past it, still facing the way she pushes.
      const nudge = cornerNudge(this.controlled.feetArea(), keys, (rect) => this.isSolid(rect));
      this.controlled.move(nudge ?? keys, GAME_CONFIG.playerSpeed, keys);
    }
    this.skaters.update(delta);
    this.wildlife.update(delta);
    this.animals.update(delta);
    this.students.update(delta);
    this.squirrels.update(delta);
    this.surf.update(delta);
    this.horizon.update(delta);
    this.rides.update(delta);
    this.steam.update(delta);
    this.sky.update(delta);
    this.motes.update(delta);
    this.outdoors.update(delta);
    this.waterGlints.update(delta);
    this.services.audio.setNight(this.isNight());
    this.pets.update(delta, this.controlled, this.controlled.facing);
    this.emotes.update();
    const free =
      !this.leaving &&
      !this.inputLock.isLocked &&
      !this.showPlaying &&
      !this.scripted &&
      !this.menuOpen &&
      !this.together.isWalking;
    const star = this.hiddenStars.update(delta, this.controlled, free);
    this.wayTrail.update(delta, this.controlled, free);
    if (star) void this.findStar(star);
    this.maybeBeginEnding();
    // Walking into another part of the place shows its name (once she can move).
    if (!this.leaving && !this.inputLock.isLocked && !this.showPlaying) {
      const tile = GAME_CONFIG.tileSize;
      const here = regionAt(
        this.map,
        Math.floor(this.controlled.x / tile),
        Math.floor(this.controlled.y / tile),
      );
      const name = this.regions.update(here?.name, delta);
      if (name !== undefined) this.placeName.show(name);
    }
    // Each region can have its own light (night at the lantern festival): it changes
    // once she has been in the region a moment, even during a scripted walk.
    const tile = GAME_CONFIG.tileSize;
    const lightRegion = this.lightRegions.update(
      regionAt(this.map, Math.floor(this.controlled.x / tile), Math.floor(this.controlled.y / tile))
        ?.name,
      delta,
    );
    // (During the fireworks it stays night, and sitting together the sun goes down; each
    // puts the light back after.)
    if (lightRegion !== undefined && !this.showPlaying) {
      const region = this.map.regions.find((candidate) => candidate.name === lightRegion);
      this.outdoors.setLight(this.lightFor(region));
    }
  }

  private readonly afterPhysics = (time: number, delta: number): void => {
    for (const character of this.cast) {
      character.syncVisuals();
    }
    this.skaters.syncVisuals();
    this.students.syncVisuals();
    this.reflections.update();
    this.interactions.update(time, delta);
    const interfaceOpen =
      this.dialogue.isOpen ||
      this.photos.isOpen ||
      this.gallery.isOpen ||
      this.meal.isOpen ||
      this.rally.isOpen ||
      this.together.isWalking ||
      this.card.isOpen ||
      this.handwrittenLetter.isOpen ||
      this.telescope.isOpen ||
      this.endingChoice.isOpen ||
      this.showPlaying;
    // Skating together keeps the touch controls (she steers), but nothing else.
    const busy = interfaceOpen || this.skating.isOpen;
    this.touch.setSuppressed(interfaceOpen || this.leaving !== null);
    this.pauseButton.setVisible(!busy && this.leaving === null);
    // Skating together puts its Stop button in the corner.
    this.hud.setTucked(this.skating.isOpen);
    this.touch.setInteractHint(busy ? null : (this.interactions.focused?.definition.icon ?? null));
    this.world.occlusion.update(this.controlled.sprite, delta);
    this.cameraFollow.update(delta);

    if (!this.leaving && !this.inputLock.isLocked) {
      const gate = this.exits.check(this.controlled.feetArea());
      if (gate) void this.useExit(gate);
    }
    if (import.meta.env.DEV) {
      this.publishDebugStatus();
    }
  };

  /** Him, if he is here. */
  private companion(): { him?: Character } {
    const him = this.cast.find((character) => character.definition.id === COMPANION_CHARACTER);
    return him ? { him } : {};
  }

  private addCharacter(
    definition: CharacterDefinition | undefined,
    spot: { readonly x: number; readonly y: number; readonly facing: MapPlacement['facing'] },
    immovable: boolean,
  ): Character | undefined {
    if (!definition) return undefined;
    const character = new Character(this, definition, spot.x, spot.y, {
      facing: spot.facing,
      immovable,
    });
    character.onStep = this.footstep;
    this.cast.push(character);
    return character;
  }

  /** A footstep, by what's underfoot: hers clear, everyone else's softer and to the side. */
  private readonly footstep = (character: Character): void => {
    const surface = character.isOnIce ? 'ice' : surfaceAt(this.map, character.x, character.y);
    const hers = character === this.controlled;
    const offset = character.x - this.controlled.x;
    if (!hers && Math.abs(offset) > 160) return;
    playSound(stepSound(surface), {
      volume: hers ? 0.6 : 0.3,
      pan: hers ? 0 : Math.max(-0.7, Math.min(0.7, offset / 120)),
    });
    if (isDusty(surface)) this.dust.puff(character.x, character.y, character.facing, surface);
  };

  /** Night here, or dusk (the evening sounds: crickets, a quieter crowd). */
  private isNight(): boolean {
    return this.outdoors.nightness >= 0.5;
  }

  /** Connects map objects to their interactions. Unknown ids were reported while loading. */
  private addInteractables(map: MapDefinition): void {
    const content = new Map<string, InteractionContent>(
      this.content.interactions.map((interaction) => [interaction.id, interaction]),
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
    // Little animals: talking to one makes friends with it.
    for (const pet of this.pets.interactable) {
      const interaction = content.get(pet.interaction);
      if (!interaction) continue;
      this.interactions.add({
        definition: toInteractionDefinition(interaction),
        area: pet.area,
        indicatorAnchor: pet.anchor,
      });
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

  private readonly onInteractionFinished = ({ id, count }: InteractionEvent): void => {
    this.lastInteraction = `${id} ×${count}`;
    this.pets.befriend(id);
    const result = this.progress.record(this.location, this.content, this.required, id);
    this.savePosition();
    if (result.memoryCollected) {
      this.notices.memory(result.memoryCollected.title ?? '');
    }
    this.updateHud();
    if (result.chapterCompleted) void this.finishChapter();
  };

  /** The chapter is done: its finale, if it has one (the fireworks), then the way on. */
  private async finishChapter(): Promise<void> {
    const finale = this.content.finale ?? [];
    if (finale.length > 0) {
      const release = this.inputLock.acquire('finale');
      this.controlled.stop();
      try {
        // A moment to see the memory found, first.
        await new Promise<void>((resolve) => this.time.delayedCall(800, () => resolve()));
        const her = this.controlled;
        await runActions(finale, this.handlers, {
          scene: this,
          player: her,
          interactable: {
            definition: { id: 'finale', icon: 'talk', variants: [] },
            area: () => her.feetArea(),
            indicatorAnchor: () => ({ x: her.x, y: her.y - 24 }),
          },
        });
      } catch (error) {
        console.error('The finale stopped early:', error);
      } finally {
        release();
      }
    }
    // The lights along the way on stay lit (if the finale didn't light them, now).
    this.wayLights.lightAll(false);
    if (nextChapter(this.location)) {
      this.notices.chapterComplete();
      this.exits.open('next');
    }
  }

  /** Place names wait while a notice shows, during a show, and under the panels. */
  private holdPlaceNames(): void {
    this.placeName.hold(this.noticesBusy || this.showOn);
  }

  /** The region she is standing in, if any. */
  private regionHere(): MapRegion | undefined {
    const tile = GAME_CONFIG.tileSize;
    return regionAt(
      this.map,
      Math.floor(this.controlled.x / tile),
      Math.floor(this.controlled.y / tile),
    );
  }

  /**
   * The light in a region: its own, or the place's (which can change once the chapter
   * is done: night at Disneyland, after the fireworks; or once the sun has gone down,
   * watching it from the beach).
   */
  private lightFor(region: MapRegion | undefined): MapLight | undefined {
    if (region?.light) return region.light;
    const afterSunset = this.map.horizon?.afterSunset;
    if (afterSunset && this.horizon.isDown) return afterSunset;
    const done = this.location.chapter !== undefined && this.progress.isCompleted(this.location);
    return done && this.map.completedLight ? this.map.completedLight : this.map.light;
  }

  private updateHud(): void {
    const left = remainingRequired(this.progress.save, this.location.id, this.required).length;
    this.hud.update(this.required.length - left, this.required.length);
    const animals = this.spottingCard.map((entry) => entry.animal);
    this.hud.updateSpotting(this.progress.spotted(this.location, animals).length, animals.length);
  }

  /** Animal spotting: the first time, ticks it off and shows the card. */
  private spot(animal: AnimalKind, name: string): void {
    if (!this.spottingCard.some((entry) => entry.animal === animal)) return;
    if (!this.progress.spot(this.location, animal)) return;
    const animals = this.spottingCard.map((entry) => entry.animal);
    const spotted = this.progress.spotted(this.location, animals);
    this.notices.spotted(name, spottingIcons(this.spottingCard, spotted, animal));
    this.updateHud();
  }

  /** After the fade in: the garden lighting up (first time), then the intro (first visit). */
  private async arrive(firstVisit: boolean, revealing: boolean): Promise<void> {
    if (revealing) {
      const release = this.inputLock.acquire('reveal');
      this.controlled.stop();
      try {
        await this.reveal.play();
      } finally {
        release();
      }
    }
    if (firstVisit && this.content.intro.length > 0) await this.playIntro();
    await this.maybeRevealSecret();
  }

  /** True when feet there would be inside a wall or a prop. */
  private isSolid(rect: Rect): boolean {
    return (
      this.physics.overlapRect(rect.x, rect.y, rect.width, rect.height, false, true).length > 0
    );
  }

  /** Hidden stars found so far (of those in secrets.json). */
  private starsFound(): number {
    const found = this.progress.stars;
    return this.starIds().filter((id) => found.includes(id)).length;
  }

  private starIds(): string[] {
    return this.services.content.secrets.stars.map((star) => star.id);
  }

  /**
   * She has walked onto a hidden star: it rises and bursts into sparkles, and its
   * message is shown. The last one says that something is waiting.
   */
  private async findStar(star: MapStar): Promise<void> {
    const release = this.inputLock.acquire('star');
    this.controlled.stop();
    try {
      this.progress.collectStar(star.id);
      await this.hiddenStars.celebrate(star.id);
      const total = Math.max(STAR_COUNT, this.starIds().length);
      const found = this.starsFound();
      const message = this.services.content.secrets.stars.find(
        (entry) => entry.id === star.id,
      )?.message;
      const lines = [{ text: UI_TEXT.stars.found(found, total) }];
      if (message && message.trim() !== '') lines.push({ text: message });
      if (found >= total) {
        lines.push({
          text: this.progress.mainEndingSeen
            ? UI_TEXT.stars.allFoundReady
            : UI_TEXT.stars.allFoundWaiting,
        });
      }
      await this.dialogue.show({ lines });
      this.secretPath?.showFound(found);
    } finally {
      this.savePosition();
      release();
    }
    await this.maybeRevealSecret();
  }

  /**
   * In the garden, once every star is found and the main ending seen (the first time
   * both are true): the secret path is revealed.
   */
  private async maybeRevealSecret(): Promise<void> {
    if (!this.secretPath || !this.progress.secretPathReady(this.starIds())) return;
    const release = this.inputLock.acquire('secret');
    this.controlled.stop();
    try {
      await this.secretPath.reveal();
      this.progress.openSecretPath();
      await this.dialogue.show({ lines: [{ text: UI_TEXT.secretPath.opened }] });
    } finally {
      release();
    }
  }

  /**
   * The first time she comes up to him in a place with an ending, it begins (later, it
   * is his interaction's `ending` step that offers it again).
   */
  private maybeBeginEnding(): void {
    if (!this.content.ending || this.progress.mainEndingSeen || this.reunion.isPlaying) return;
    if (this.leaving || this.inputLock.isLocked || this.showPlaying || this.menuOpen) return;
    const { him } = this.companion();
    if (!him || this.controlled === him) return;
    const distance = Math.hypot(this.controlled.x - him.x, this.controlled.y - him.y);
    if (distance > REUNION_RADIUS) return;
    void this.playEnding();
  }

  private async playEnding(): Promise<void> {
    const release = this.inputLock.acquire('ending');
    this.controlled.stop();
    try {
      await this.reunion.play();
    } catch (error) {
      console.error('The ending stopped early:', error);
    } finally {
      this.savePosition();
      release();
    }
    await this.maybeRevealSecret();
  }

  /** What the anniversary card says: letter.json, and the date from game-config.json. */
  private cardContent(): CardContent {
    const date = this.services.content.config.anniversaryDate;
    return { ...this.letter, date };
  }

  /**
   * A `memories` step: the memories she found in one chapter, as a gallery (each with its
   * title), or a line saying there are none yet.
   */
  private async showMemories(action: MemoriesAction): Promise<void> {
    const chapters = await this.services.content.chapters.all();
    const chapter = chapters.find((location) => location.chapter === action.chapter);
    const photos = chapter
      ? foundMemoryPhotos(this.progress.save.memories, chapter, GALLERY_PHOTOS)
      : [];
    if (photos.length === 0) {
      await this.dialogue.show({ lines: [{ text: UI_TEXT.noMemoriesYet }] });
      return;
    }
    await this.gallery.show({
      type: 'gallery',
      title: action.title ?? chapter?.displayName ?? '',
      photos,
    });
  }

  private async playIntro(): Promise<void> {
    const release = this.inputLock.acquire('intro');
    try {
      const lines = toDialogueLines(
        { type: 'dialogue', pages: this.content.intro },
        this.services.content.characters,
      );
      await this.dialogue.show({ lines });
    } finally {
      release();
    }
  }

  private async useExit(gate: ExitGate): Promise<void> {
    if (gate.isOpen) {
      this.leave(gate);
      return;
    }
    if (gate.exit.to === 'secret') {
      // (The closed gate is in the way; nothing to say about a secret.)
      const back = feetOnTile(gate.exit.arrive.x, gate.exit.arrive.y);
      this.controlled.placeAt(back.x, back.y, gate.exit.arrive.facing);
      this.exits.reset();
      return;
    }
    // Not yet: say what's left, then step back inside.
    const remaining = remainingRequired(this.progress.save, this.location.id, this.required);
    const allMemories = remaining.every(
      (id) => this.content.interactions.find((item) => item.id === id)?.type === 'memory',
    );
    const release = this.inputLock.acquire('exit-closed');
    this.controlled.stop();
    playSound('blocked');
    this.hud.pulse();
    try {
      await this.dialogue.show({
        lines: [{ text: UI_TEXT.notYet(Math.max(1, remaining.length), allMemories) }],
      });
    } finally {
      const back = feetOnTile(gate.exit.arrive.x, gate.exit.arrive.y);
      this.controlled.placeAt(back.x, back.y, gate.exit.arrive.facing);
      this.exits.reset();
      release();
    }
  }

  /**
   * Walks out through an exit while the screen closes down to a heart around her (a
   * plain fade with reduced motion), then travels on.
   */
  private leave(gate: ExitGate): void {
    // The scene restarts for the next place, which releases this lock.
    this.inputLock.acquire('travel');
    playSound('travel');
    this.services.audio.setAmbience(null);
    this.leaving = FACING_VECTORS[exitDirection(this.map, gate.exit)];
    const camera = this.cameras.main;
    let wipe: Element | null = null;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      // The camera has faded to the same color underneath; the travel takes it from here.
      wipe?.remove();
      void travelTo(
        this,
        gate.target,
        { via: arrivalVia(this.location, gate.exit.to) },
        {
          id: this.location.id,
          name: this.content.displayName,
          ...(this.content.journeyOn ? { journeyOn: this.content.journeyOn } : {}),
        },
      );
    });
    if (this.services.preferences.reducedMotion) {
      camera.fadeOut(450, ...FADE_COLOR);
      return;
    }
    const view = camera.worldView;
    wipe = heartWipe(
      this.services.uiLayer.element,
      { x: this.controlled.x - view.x, y: this.controlled.y - 10 - view.y },
      HEART_WIPE_MS,
      FADE_COLOR,
      () => camera.fadeOut(1, ...FADE_COLOR),
    );
  }

  /** The fireworks, sitting together, the way or the garden lighting up, or the ending. */
  private get showPlaying(): boolean {
    return (
      this.fireworks.isPlaying ||
      this.sitting.isPlaying ||
      this.lightingWay.isPlaying ||
      this.reveal.isPlaying ||
      this.reunion.isPlaying ||
      this.secretEnding.isPlaying ||
      this.secretPath?.isPlaying === true
    );
  }

  private canOpenMenu(): boolean {
    return !this.menuOpen && this.leaving === null && !this.inputLock.isLocked;
  }

  /** Pauses the world and opens the pause menu over it. */
  private openMenu(): void {
    if (!this.canOpenMenu()) return;
    this.menuOpen = true;
    playSound('menu-open');
    this.savePosition();
    this.controlled.stop();
    this.touch.setInteractHint(null);
    const { chapter } = this.location;
    const memories = buildMemories(this.content);
    const found = memories.filter((memory) => this.progress.save.memories.includes(memory.key));
    const data: MenuSceneData = {
      mode: 'pause',
      place:
        chapter === undefined
          ? this.content.displayName
          : `${UI_TEXT.chapterLabel(chapter)} · ${this.content.displayName}`,
      ...(chapter !== undefined && memories.length > 0
        ? { status: UI_TEXT.memoriesFound(found.length, memories.length) }
        : {}),
      locationId: this.location.id,
      area: buildAreaMapView({
        scene: this,
        map: this.map,
        world: this.world,
        content: this.content,
        title: this.content.displayName,
        found: this.progress.save.memories,
        countsMemories: chapter !== undefined,
        her:
          this.cast.find((character) => character.definition.id === PLAYER_CHARACTER) ??
          this.controlled,
        him: this.companion().him,
        gates: this.exits.all,
        endingWaiting: this.content.ending !== undefined && !this.progress.mainEndingSeen,
      }),
      onChoice: (choice) => this.onMenuChoice(choice),
    };
    this.scene.pause();
    this.scene.launch(SceneKeys.Menu, data);
  }

  private onMenuChoice(choice: MenuChoice): void {
    this.scene.stop(SceneKeys.Menu);
    this.scene.resume();
    this.menuOpen = false;
    switch (choice.type) {
      case 'travel':
        this.leaveScene(() => void travelTo(this, choice.location, {}));
        break;
      case 'main-menu':
      case 'reset':
        this.leaveScene(() => this.scene.start(SceneKeys.Title));
        break;
      default:
        break;
    }
  }

  /** Fades out, then moves on. Nothing is saved after this (the save may be fresh). */
  private leaveScene(next: () => void): void {
    this.inputLock.acquire('leaving');
    this.services.audio.setAmbience(null);
    this.leaving = STANDING_STILL;
    this.cameras.main.fadeOut(450, ...FADE_COLOR);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, next);
  }

  /** Remembers where she is, so "continue" puts her back on the same spot. */
  private readonly savePosition = (): void => {
    const player = this.cast[0];
    if (!player || this.leaving) return;
    this.progress.storePosition(this.location, {
      x: Math.round(player.x),
      y: Math.round(player.y),
      facing: player.facing,
    });
  };

  private readonly onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') this.savePosition();
  };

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
      `${this.location.id} · ${this.controlled.definition.id}` +
      ` · tile (${Math.floor(x / tileSize)}, ${Math.floor(y / tileSize)})` +
      ` · facing ${this.controlled.facing}\n` +
      `target ${target} · last ${this.lastInteraction || '–'}` +
      (this.inputLock.isLocked ? ` · locked (${this.inputLock.reasons.join(', ')})` : '');
    if (status !== this.lastDebugStatus) {
      this.lastDebugStatus = status;
      this.registry.set(RegistryKeys.DebugStatus, status);
    }
  }
}
