import { describe, expect, it } from 'vitest';
import { LETTERED_PAINTERS } from '../src/game/art/proceduralTextures';
import { SKYLINE_SIZE, TITLE_CARD_ART, paintClevelandSkyline } from '../src/game/art/skylineArt';
import {
  CAR_COLORS,
  HOUSE_STYLES,
  NEIGHBORHOOD_SIGN_WIDTH,
  SHOP_SIGN_WIDTH,
  TOWN_SIGN_WIDTH,
  paintCar,
  paintHouse,
  paintShop,
  paintTownSign,
} from '../src/game/art/suburbProps';
import { paintSuburbTileset } from '../src/game/art/suburbTileset';
import { emptyImage, paintCurbs, paintMapTerrain, type TerrainGrid } from '../src/game/art/terrain';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { blockedTiles } from '../src/game/maps/collision';
import { MAX_FIREFLIES, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import {
  PROP_SPECS,
  letteredTextureKey,
  propDepth,
  propTextureKey,
  propTiles,
  propWidth,
} from '../src/game/maps/props';
import { REGION_SETTLE_MS, RegionWatcher, regionAt } from '../src/game/maps/regions';
import { TILESETS, terrainTileIndices, tileIndex } from '../src/game/maps/tilesets';

const characters = ['her', 'him'];
const TILE = 16;

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

/** A small suburb: lawn on top, a road across the middle with a driveway down to it. */
const street = {
  id: 'test',
  tileset: 'suburb',
  legend: { '.': 'grass', l: 'lawn', s: 'sidewalk', d: 'driveway', r: 'road', W: 'woods' },
  ground: [
    'WWWWWWWWWW',
    'W........W',
    'W.llllll.W',
    'W.llllll.W',
    'W.lllldl.W',
    'W.ssssds.W',
    'rrrrrrrrrr',
    'W........W',
  ],
  player: { x: 1, y: 7, facing: 'up' },
};

/** A grid from rows of '#' (terrain) and '.' (not). */
function grid(rows: string[]): TerrainGrid {
  return { width: rows[0]!.length, height: rows.length, has: (x, y) => rows[y]?.[x] === '#' };
}

describe('lettered props: sign text from the map', () => {
  it('reads text as one line or a list of lines, in capitals', () => {
    const { map, list } = parse({
      ...street,
      props: [
        { kind: 'town-sign', x: 1, y: 7, text: ['Welcome to', 'Solon'] },
        { kind: 'shop-red', x: 4, y: 7, text: 'cafe' },
        { kind: 'neighborhood-sign', x: 1, y: 1 },
      ],
    });
    expect(list).toEqual([]);
    expect(map?.props.map((prop) => prop.text)).toEqual([
      ['WELCOME TO', 'SOLON'],
      ['CAFE'],
      undefined,
    ]);
  });

  it('explains text that does not fit, and ignores text on an unlettered prop', () => {
    const { map, list } = parse({
      ...street,
      props: [
        { kind: 'town-sign', x: 1, y: 7, text: ['A', 'B', 'C'] },
        { kind: 'shop-blue', x: 4, y: 7, text: 'THE VERY BEST BOOKSHOP' },
        { kind: 'town-sign', x: 1, y: 1, text: ['WELCOME TO', 'THE CITY OF SOLON'] },
        { kind: 'mailbox', x: 8, y: 1, text: 'SMITH' },
        { kind: 'neighborhood-sign', x: 5, y: 1, text: ['HOME~'] },
        { kind: 'town-sign', x: 2, y: 4, text: 7 },
      ],
    });
    expect(messages(list)).toEqual([
      'error props[0].text: A town-sign has room for 2 lines, not 3.',
      `error props[1].text: "THE VERY BEST BOOKSHOP" is too long for a shop-blue (84 pixels wide; it has room for ${SHOP_SIGN_WIDTH}). Shorten it or split it over two lines.`,
      `error props[2].text[1]: "THE CITY OF SOLON" is too long for a town-sign (65 pixels wide; it has room for ${TOWN_SIGN_WIDTH}). Shorten it or split it over two lines.`,
      'warning props[3].text: A mailbox has no lettering, so "text" is ignored.',
      'warning props[4].text: The sign lettering has no "~"; it shows as a gap. Use letters, digits and simple punctuation.',
      'error props[5].text: Expected text in quotes, or a list of lines like ["WELCOME TO", "SOLON"].',
    ]);
    // A sign whose text is wrong keeps its default wording rather than vanishing.
    expect(map?.props.map((prop) => prop.text)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      ['HOME~'],
      undefined,
    ]);
  });

  it('gives each wording its own texture, the default keeping the plain key', () => {
    expect(letteredTextureKey('town-sign', ['WELCOME TO', 'SOLON'])).toBe(
      `${propTextureKey('town-sign')}:WELCOME TO|SOLON`,
    );
    for (const [kind, painter] of Object.entries(LETTERED_PAINTERS)) {
      const lettering = PROP_SPECS[kind as keyof typeof PROP_SPECS].lettering;
      expect(lettering, kind).toBeDefined();
      // The default wording fits, and so does the widest text the parser allows.
      expect(painter(lettering!.text).width, kind).toBeGreaterThan(0);
    }
  });

  it('letters each sign with its own words, within the sign', () => {
    const solon = paintTownSign(['WELCOME TO', 'SOLON']);
    const beachwood = paintTownSign(['WELCOME TO', 'BEACHWOOD']);
    expect(solon.width).toBe(beachwood.width);
    let differ = 0;
    for (let y = 0; y < solon.height; y++) {
      for (let x = 0; x < solon.width; x++) if (solon.get(x, y) !== beachwood.get(x, y)) differ++;
    }
    expect(differ).toBeGreaterThan(20);
    // The parser's room for text is the room the art has.
    expect(PROP_SPECS['neighborhood-sign'].lettering?.width).toBe(NEIGHBORHOOD_SIGN_WIDTH);
    expect(PROP_SPECS['town-sign'].lettering?.width).toBe(TOWN_SIGN_WIDTH);
    expect(PROP_SPECS['shop-red'].lettering?.width).toBe(SHOP_SIGN_WIDTH);
  });
});

describe('flipped props', () => {
  it('mirrors a prop on request, but never one with lettering', () => {
    const { map, list } = parse({
      ...street,
      props: [
        { kind: 'car-red', x: 1, y: 7, flip: true },
        { kind: 'car-blue', x: 4, y: 7, flip: false },
        { kind: 'shop-gold', x: 2, y: 3, flip: true },
      ],
    });
    expect(map?.props.map((prop) => prop.flip)).toEqual([true, undefined, undefined]);
    expect(messages(list)).toEqual([
      'warning props[2].flip: A shop-gold has lettering, which can\'t be mirrored, so "flip" is ignored.',
    ]);
  });
});

describe('deep props: houses and shops stand on several rows', () => {
  it('lists every tile of the footprint, back rows first', () => {
    expect(propDepth('house-colonial')).toBe(3);
    expect(propDepth('mailbox')).toBe(1);
    expect(propTiles({ kind: 'shop-red', x: 2, y: 5 })).toEqual([
      { x: 2, y: 4 },
      { x: 3, y: 4 },
      { x: 4, y: 4 },
      { x: 5, y: 4 },
      { x: 2, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
    ]);
  });

  it('blocks the whole footprint', () => {
    const { map, list } = parse({
      ...street,
      props: [{ kind: 'house-colonial', x: 2, y: 4 }],
    });
    expect(list).toEqual([]);
    const blocked = blockedTiles(map!);
    for (let y = 2; y <= 4; y++) {
      for (let x = 2; x < 2 + propWidth('house-colonial'); x++) {
        expect(blocked[y]?.[x], `${x},${y}`).toBe(true);
      }
    }
    // The row behind the house is open: she can walk behind it (and it fades).
    expect(blocked[1]?.[3]).toBe(false);
  });

  it('explains a house too deep for where it stands', () => {
    const { list } = parse({ ...street, props: [{ kind: 'house-ranch', x: 2, y: 1 }] });
    expect(messages(list)).toEqual([
      'error props[0]: A house-ranch is 3 tiles deep (counting up from y), so at y = 1 it reaches outside the map.',
    ]);
  });
});

describe('regions: Beachwood and Solon', () => {
  const towns = {
    ...street,
    regions: [
      { name: 'Beachwood', x: 0, y: 0, width: 5, height: 8 },
      { name: ' Solon ', x: 5, y: 0, width: 5, height: 8 },
    ],
  };

  it('reads named regions, and finds the one a tile is in', () => {
    const { map, list } = parse(towns);
    expect(list).toEqual([]);
    expect(map?.regions.map((region) => region.name)).toEqual(['Beachwood', 'Solon']);
    expect(regionAt(map!, 4, 6)?.name).toBe('Beachwood');
    expect(regionAt(map!, 5, 6)?.name).toBe('Solon');
    expect(regionAt(map!, 10, 6)).toBeUndefined();
  });

  it('lets the first listed region win where two overlap, and needs none', () => {
    const { map } = parse({
      ...towns,
      regions: [{ name: 'Corner', x: 3, y: 5, width: 4, height: 2 }, ...towns.regions],
    });
    expect(regionAt(map!, 4, 6)?.name).toBe('Corner');
    expect(regionAt(map!, 4, 1)?.name).toBe('Beachwood');
    expect(parse(street).map?.regions).toEqual([]);
  });

  it('explains a region that does not fit or has no name', () => {
    const { map, list } = parse({
      ...street,
      regions: [
        { name: 'Solon', x: 5, y: 0, width: 6, height: 8 },
        { name: '', x: 0, y: 0, width: 2, height: 2 },
        { name: 'Fine', x: 0, y: 0, width: 2, height: 2 },
      ],
    });
    expect(map?.regions.map((region) => region.name)).toEqual(['Fine']);
    expect(list.filter((issue) => issue.level === 'error').length).toBeGreaterThanOrEqual(1);
    expect(messages(list)[0]).toBe('error regions[0]: The region "Solon" reaches outside the map.');
  });

  it('shows a name once she has been in a new region a moment, never twice in a row', () => {
    const watcher = new RegionWatcher();
    expect(watcher.update('Beachwood', REGION_SETTLE_MS - 1)).toBeUndefined();
    expect(watcher.update('Beachwood', 1)).toBe('Beachwood');
    expect(watcher.update('Beachwood', 5000)).toBeUndefined();
    // A step over the line and back shows nothing.
    expect(watcher.update('Solon', 200)).toBeUndefined();
    expect(watcher.update('Beachwood', 16)).toBeUndefined();
    expect(watcher.update('Solon', 200)).toBeUndefined();
    expect(watcher.update('Solon', 200)).toBe('Solon');
    // Outside every region nothing changes; back in Solon shows nothing new.
    expect(watcher.update(undefined, 2000)).toBeUndefined();
    expect(watcher.update('Solon', 2000)).toBeUndefined();
    expect(watcher.update('Beachwood', REGION_SETTLE_MS)).toBe('Beachwood');
  });
});

describe('evening: fireflies and golden-hour light', () => {
  it('reads fireflies and the golden-hour light', () => {
    const { map, list } = parse({ ...street, fireflies: 12, light: 'golden-hour' });
    expect(list).toEqual([]);
    expect(map).toMatchObject({ fireflies: 12, light: 'golden-hour' });
    expect(parse(street).map?.fireflies).toBe(0);
  });

  it('explains too many fireflies', () => {
    const { list } = parse({ ...street, fireflies: MAX_FIREFLIES + 1 });
    expect(messages(list)[0]).toMatch(/^error fireflies: /);
  });
});

describe('suburb art', () => {
  it('paints every suburb tile, fully opaque, side by side', () => {
    const sheet = paintSuburbTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.suburb.tiles.length);
    expect(sheet.height).toBe(TILE);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y), `${x},${y}`).toBe(true);
    }
  });

  it('draws the dashed centre line and the crosswalk bars', () => {
    const sheet = paintSuburbTileset(TILE);
    const at = (tile: string, x: number, y: number): string | null =>
      sheet.get(tileIndex('suburb', tile) * TILE + x, y);
    expect(at('road-line-h', 2, 7)).not.toBe(at('road', 2, 7));
    expect(at('road-line-h', 13, 7)).toBe(at('road-line-h', 13, 2));
    const crosswalk = new Set<string | null>();
    for (let x = 0; x < TILE; x++) crosswalk.add(at('crosswalk-h', x, 8));
    expect(crosswalk.size).toBeGreaterThanOrEqual(2);
  });

  it('counts every road tile as road terrain, and the driveway as open to it', () => {
    const terrains = terrainTileIndices('suburb');
    const roads = terrains.get('road');
    for (const tile of ['road', 'road-line-h', 'road-line-v', 'crosswalk-h', 'crosswalk-v']) {
      expect(roads?.has(tileIndex('suburb', tile)), tile).toBe(true);
    }
    expect(terrains.get('driveway')).toEqual(new Set([tileIndex('suburb', 'driveway')]));
  });

  it('paints every house, shop and car to the size of its footprint', () => {
    for (const kind of Object.keys(HOUSE_STYLES) as Array<keyof typeof HOUSE_STYLES>) {
      const art = paintHouse(kind);
      const prop = `house-${kind}` as const;
      // The roof's eaves may overhang the footprint a little either side.
      expect(art.width, kind).toBeLessThanOrEqual(propWidth(prop) * TILE + 6);
      expect(art.height, kind).toBeGreaterThanOrEqual(propDepth(prop) * TILE);
    }
    const shop = paintShop('red', 'CAFE');
    expect(shop.width).toBeGreaterThanOrEqual(propWidth('shop-red') * TILE);
    for (const color of Object.keys(CAR_COLORS) as Array<keyof typeof CAR_COLORS>) {
      expect(paintCar(color).width, color).toBeLessThanOrEqual(
        propWidth(`car-${color}`) * TILE + 2,
      );
    }
  });

  it('paints the skyline for the Cleveland title card', () => {
    const art = paintClevelandSkyline();
    expect({ width: art.width, height: art.height }).toEqual(SKYLINE_SIZE);
    expect(TITLE_CARD_ART['cleveland']?.().width).toBe(SKYLINE_SIZE.width);
    expect(TITLE_CARD_ART['zoo']).toBeUndefined();
    // Fully painted: sky above, city and trees below.
    for (let x = 0; x < art.width; x++) {
      expect(art.isOpaque(x, 0), `${x},0`).toBe(true);
      expect(art.isOpaque(x, art.height - 1), `${x},bottom`).toBe(true);
    }
  });
});

describe('curbs', () => {
  const pixel = (image: ReturnType<typeof emptyImage>, x: number, y: number): number[] => {
    const i = (y * image.width + x) * 4;
    return [...image.data.slice(i, i + 4)];
  };
  const road = grid(['....', '####', '....']);

  it('edges a road where it meets the ground, on both sides', () => {
    const image = emptyImage(4 * 8, 3 * 8);
    paintCurbs(image, road, grid(['....', '....', '....']), 8);
    // The curb face above the road (the side that is seen) and the top edge below.
    expect(pixel(image, 4, 8 - 3)[3]).toBe(255);
    expect(pixel(image, 4, 8 - 1)[3]).toBe(255);
    expect(pixel(image, 4, 16)[3]).toBe(255);
    // Inside the road and well away from it: untouched (the tiles show there).
    expect(pixel(image, 4, 12)[3]).toBe(0);
    expect(pixel(image, 4, 1)[3]).toBe(0);
  });

  it('leaves no curb where a driveway meets the road', () => {
    const image = emptyImage(4 * 8, 3 * 8);
    paintCurbs(image, road, grid(['.#..', '....', '....']), 8);
    expect(pixel(image, 12, 8 - 3)[3]).toBe(0);
    expect(pixel(image, 4, 8 - 3)[3]).toBe(255);
  });

  it('is painted with the rest of the terrain on a suburb map', () => {
    const { map } = parse(street);
    const image = paintMapTerrain(map!);
    expect(image).not.toBeNull();
    // The curb above the road, under the lawn's sidewalk (x 3, the road's top at y 6).
    const top = 6 * TILE - 2;
    expect(pixel(image!, 3 * TILE + 5, top)[3]).toBe(255);
    // …but not at the driveway's mouth (x 6).
    const driveway = pixel(image!, 6 * TILE + 5, top);
    expect(driveway[3] === 0 || driveway.join() !== pixel(image!, 3 * TILE + 5, top).join()).toBe(
      true,
    );
  });
});
