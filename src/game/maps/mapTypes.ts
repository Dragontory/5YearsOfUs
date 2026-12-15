import type { Facing } from '../utils/facing';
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
  readonly props: readonly MapProp[];
  readonly areas: readonly MapArea[];
  /** Where the player starts (more entrances arrive with chapter travel). */
  readonly player: MapPlacement;
  readonly characters: readonly MapCharacter[];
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
