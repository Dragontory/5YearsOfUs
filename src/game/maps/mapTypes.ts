import type { Facing } from '../utils/facing';
import type { AnimalKind } from './animals';
import type { DecalKind } from './decals';
import type { PropKind } from './props';
import type { TilesetId } from './tilesets';

/**
 * A map as loaded from `public/maps/<id>.json`. Positions are in tiles: a prop or
 * character at (x, y) stands on the bottom edge of that tile.
 */
export interface MapDefinition {
  readonly id: string;
  readonly tileset: TilesetId;
  readonly width: number;
  readonly height: number;
  /** Tile indices into the tileset, row by row: tiles[y][x]. */
  readonly tiles: readonly (readonly number[])[];
  /** Court lines, light and other art laid over the ground. */
  readonly decals: readonly MapDecal[];
  readonly props: readonly MapProp[];
  readonly areas: readonly MapArea[];
  /** Where the player starts (more entrances arrive with chapter travel). */
  readonly player: MapPlacement;
  readonly characters: readonly MapCharacter[];
  /** Ways out to the neighbouring chapters. */
  readonly exits: readonly MapExit[];
  /** Named places that scenes can use, such as where to stand for the tennis rally. */
  readonly spots: Readonly<Record<string, MapPlacement>>;
  /** How many people skate around the ice in the background (0 without ice). */
  readonly skaters: number;
  /**
   * Named walks for walking side by side, each through a few tiles (their middles). The
   * route is the line between the two of them: she walks on its right, he on its left.
   */
  readonly routes: Readonly<Record<string, readonly MapPoint[]>>;
  /**
   * The light over the whole place: "afternoon" is warm sunshine, "sunny" the bright,
   * clear light of a California day, "golden-hour" the low, glowing light of a summer
   * evening, "sunset" the sun going down over the sea to the left, "sundown" the sun
   * going down over the sea ahead (at the top of the map), "dusk" the moment after it has
   * gone, with the lamps coming on, "night" a dark blue evening where lanterns glow,
   * "lamplight" indoors under warm lamps, "starlight" a clear, starry night, violet and
   * rose, and "enchanted" the same night grown brighter and warmer (the anniversary
   * garden, after the ending). None by default. A region can have its own (see MapRegion).
   */
  readonly light?: MapLight;
  /**
   * The light once the chapter is complete, instead of `light` (night at Disneyland,
   * after the fireworks). Regions with their own light keep it.
   */
  readonly completedLight?: MapLight;
  /**
   * The far edge of the sea, at the top of a beach map: the sky over its first rows, the
   * sun going down, and an island far out (see MapHorizon).
   */
  readonly horizon?: MapHorizon;
  /** Leaves drifting down on the breeze. */
  readonly leaves: boolean;
  /** How many little birds peck about on the grass (they flutter off when she comes). */
  readonly birds: number;
  /** How many gulls stand about on the sand (they fly off too). */
  readonly gulls: number;
  /** How many ducks paddle about on the water. */
  readonly ducks: number;
  /** How many fireflies blink over the grass at dusk. */
  readonly fireflies: number;
  /**
   * A night full of stars over the top rows of the map (0 … starrySky − 1), which should
   * be solid: nobody walks in the sky. The anniversary garden's sky, above its balustrade.
   */
  readonly starrySky?: number;
  /** How many motes of light drift up from the flowers (the anniversary garden). */
  readonly motes: number;
  /**
   * The place lights up as she first arrives: its lights along the way (see PropSpec.way)
   * coming on one after another from where she stands, and the stars coming out. On
   * later visits it is already lit.
   */
  readonly reveal?: boolean;
  /**
   * Named parts of a place, like the two towns of chapter 4. Walking into one shows its
   * name. Where regions overlap, the first in the list wins.
   */
  readonly regions: readonly MapRegion[];
  /** Hidden stars (see secrets.json), found by walking onto them. */
  readonly stars: readonly MapStar[];
  /** Little animals that follow her once she has made friends with them. */
  readonly pets: readonly MapPet[];
  /**
   * A hidden way up into the sky (the anniversary garden): a gate in the balustrade at
   * (x, y) and (x + 1, y), and a stair of light from just above it to the top of the map,
   * two tiles wide. Both stay closed and dark until the secret is found.
   */
  readonly secretPath?: MapPoint;
  /** Animals wandering about their exhibits (or dancers on a stage). */
  readonly animals: readonly MapAnimalGroup[];
  /**
   * Paved paths drawn straight between points, at any angle (the Oval's diagonals). They
   * are only a picture: the ground under them decides where anyone can walk.
   */
  readonly walkways: readonly MapWalkway[];
  /** How many students walk along the walkways, in and out of the buildings. */
  readonly students: number;
  /** How many visitors stroll along the walkways too (a theme park's crowd). */
  readonly visitors: number;
  /** False: the visitors carry no balloons (a night market's crowd). Default true. */
  readonly balloons?: boolean;
  /** How many squirrels forage on the grass (they dash off when she comes). */
  readonly squirrels: number;
}

/**
 * A paved walkway through a few points (in tiles, like a route: 8.5 is the middle of
 * tile 8), `width` tiles wide. Walkways meeting at the same point join up there.
 */
export interface MapWalkway {
  readonly points: readonly MapPoint[];
  readonly width: number;
  /** What it is paved with: red brick (the default) or pale concrete. */
  readonly paving: WalkwayPaving;
}

export const WALKWAY_PAVINGS = ['brick', 'concrete'] as const;
export type WalkwayPaving = (typeof WALKWAY_PAVINGS)[number];

/**
 * The sea's far edge at the top of the map, with the sky above it: the sky covers rows
 * 0 … rows − 1 (they should be sea or other solid tiles: nobody walks in the sky). The
 * sun stands low over column `sun`; sitting together, they watch it go down, and after
 * that the place has the light `afterSunset`, if given. An island sits on the horizon
 * over column `island`, if given.
 */
export interface MapHorizon {
  readonly rows: number;
  readonly sun: number;
  readonly island?: number;
  readonly afterSunset?: MapLight;
}

/** A named rectangle of tiles. */
/** A hidden star at a tile (its message is in secrets.json, by id). */
export interface MapStar {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export const PET_KINDS = ['kitten'] as const;
export type PetKind = (typeof PET_KINDS)[number];

/** A little animal at a tile; its interaction (talking to it) makes friends with it. */
export interface MapPet {
  readonly kind: PetKind;
  readonly x: number;
  readonly y: number;
  readonly interaction?: string;
}

export interface MapRegion {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /**
   * Its own light, instead of the map's: walking in, the light changes to it (the
   * lantern festival is at night while the rest of the zoo is in daylight).
   */
  readonly light?: MapLight;
}

/**
 * Some animals of one kind, wandering within a rectangle of tiles (their exhibit). They
 * have no bodies: the exhibit's own walls or fences keep her out.
 */
export interface MapAnimalGroup {
  readonly kind: AnimalKind;
  readonly count: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** At most this many background skaters, so the ice never feels crowded. */
export const MAX_SKATERS = 6;

/** At most this many birds and ducks. */
export const MAX_BIRDS = 8;
export const MAX_DUCKS = 5;
/** At most this many fireflies, and motes of light. */
export const MAX_FIREFLIES = 24;
export const MAX_MOTES = 40;
/** At most this many students and squirrels. */
export const MAX_STUDENTS = 10;
export const MAX_VISITORS = 16;
export const MAX_SQUIRRELS = 8;

/** Kinds of light over a whole place. */
export const MAP_LIGHTS = [
  'afternoon',
  'sunny',
  'golden-hour',
  'sunset',
  'sundown',
  'dusk',
  'night',
  'lamplight',
  'starlight',
  'enchanted',
] as const;
export type MapLight = (typeof MAP_LIGHTS)[number];

/** A tile, by its column and row. */
export interface MapPoint {
  readonly x: number;
  readonly y: number;
}

export interface MapDecal {
  readonly kind: DecalKind;
  /** Top-left tile. */
  readonly x: number;
  readonly y: number;
}

/**
 * Where an exit leads: the next or previous chapter, or the secret place (from the
 * garden's secret path; back from there is "previous").
 */
export const EXIT_TARGETS = ['next', 'previous', 'secret'] as const;
export type ExitTarget = (typeof EXIT_TARGETS)[number];

/**
 * A rectangle of tiles that leads to the next or previous chapter when the player walks
 * into it. The way to the next chapter opens once this one is complete.
 */
export interface MapExit {
  readonly to: ExitTarget;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Where the player appears when arriving here through this exit (just inside it). */
  readonly arrive: MapPlacement;
}

export interface MapPlacement {
  readonly x: number;
  readonly y: number;
  readonly facing: Facing;
  /** Interaction offered by this character when someone else controls the player (dev). */
  readonly interaction?: string;
}

export interface MapProp {
  readonly kind: PropKind;
  readonly x: number;
  readonly y: number;
  /** Id of an interaction in the location's content.json. */
  readonly interaction?: string;
  /** Which ways the player must face to use it (e.g. signs are read from the front). */
  readonly from?: readonly Facing[];
  /** What a lettered prop says, one entry per line (see PropSpec.lettering). */
  readonly text?: readonly string[];
  /** Drawn mirrored, facing the other way (a car parked on the other side of a street). */
  readonly flip?: boolean;
}

/** A rectangle of tiles with an interaction, such as a flower bed. */
export interface MapArea {
  readonly interaction: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MapCharacter extends MapPlacement {
  /** Character id from characters.json. */
  readonly character: string;
}
