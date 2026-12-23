import type { LocationContent } from '../content/types';
import { COMPANION_CHARACTER } from '../config/characters';
import { createRng, randomInt } from '../utils/random';
import type { MapDefinition, MapExit, MapProp } from './mapTypes';
import { tileIndex } from './tilesets';

/**
 * TEMPORARY maps for chapters whose real map hasn't been built yet (Iterations 8–18),
 * and a safety net if a map file ever fails to load. Built from the chapter's content
 * alone: a meadow with a path from the previous chapter (left) to the next (right), and
 * every interaction standing beside the path, so each chapter can be played end to end.
 */

/** By convention, the interaction with this id is what he says when you talk to him. */
export const COMPANION_INTERACTION = 'companion';

const HEIGHT = 17;
const PATH_TOP = 8;
/** Interactions alternate above and below the path, this many tiles apart. */
const SPACING = 3;
const FIRST_SLOT = 7;
const MIN_WIDTH = 30;

export interface TemporaryMapOptions {
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;
}

export function buildTemporaryMap(
  id: string,
  content: LocationContent,
  options: TemporaryMapOptions,
): MapDefinition {
  const companion = content.interactions.find((item) => item.id === COMPANION_INTERACTION);
  const others = content.interactions.filter((item) => item !== companion);
  const width = Math.max(MIN_WIDTH, FIRST_SLOT + others.length * SPACING + 6);

  const props: MapProp[] = others.map((interaction, index) => {
    const above = index % 2 === 0;
    return {
      kind: interaction.type === 'memory' ? 'board' : 'sign',
      x: FIRST_SLOT + index * SPACING,
      // Right beside the path: read from the path, facing up or down at it.
      y: above ? PATH_TOP - 1 : PATH_TOP + 2,
      interaction: interaction.id,
      from: [above ? 'up' : 'down'],
    };
  });

  // Trees along the top and bottom edges, well away from the path.
  for (let x = 2; x < width - 1; x += 5) {
    props.push({ kind: 'tree', x, y: 3 });
    if (x + 2 < width - 1) props.push({ kind: 'tree', x: x + 2, y: 14 });
  }

  const exits: MapExit[] = [];
  if (options.hasPrevious) {
    exits.push({
      to: 'previous',
      x: 0,
      y: PATH_TOP,
      width: 1,
      height: 2,
      arrive: { x: 1, y: PATH_TOP, facing: 'right' },
    });
  }
  if (options.hasNext) {
    exits.push({
      to: 'next',
      x: width - 1,
      y: PATH_TOP,
      width: 1,
      height: 2,
      arrive: { x: width - 2, y: PATH_TOP, facing: 'left' },
    });
  }

  return {
    id,
    tileset: 'sandbox',
    width,
    height: HEIGHT,
    tiles: ground(id, width),
    decals: [],
    props,
    areas: [],
    player: { x: 2, y: PATH_TOP + 1, facing: 'right' },
    characters: [
      {
        character: COMPANION_CHARACTER,
        x: 4,
        y: PATH_TOP - 1,
        facing: 'down',
        ...(companion ? { interaction: companion.id } : {}),
      },
    ],
    exits,
    spots: {},
    skaters: 0,
    routes: {},
    leaves: false,
    birds: 0,
    gulls: 0,
    ducks: 0,
    fireflies: 0,
    motes: 0,
    stars: [],
    pets: [],
    regions: [],
    animals: [],
    walkways: [],
    students: 0,
    visitors: 0,
    squirrels: 0,
  };
}

/** Grass with a few tufts and flowers (the same for the same id), and the path. */
function ground(id: string, width: number): number[][] {
  const grass = tileIndex('sandbox', 'grass');
  const tuft = tileIndex('sandbox', 'grass-tuft');
  const flowers = tileIndex('sandbox', 'flowers');
  const path = tileIndex('sandbox', 'path');
  const rng = createRng([...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7));
  return Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: width }, () => {
      if (y === PATH_TOP || y === PATH_TOP + 1) return path;
      const roll = randomInt(rng, 0, 100);
      return roll < 8 ? tuft : roll < 12 ? flowers : grass;
    }),
  );
}
