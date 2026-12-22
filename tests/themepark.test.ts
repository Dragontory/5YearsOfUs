import { describe, expect, it } from 'vitest';
import { textWidth } from '../src/game/art/pixelFont';
import { LETTERED_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import {
  BALLOON_COLORS,
  RIDER_LOOKS,
  TEACUP_FRAME,
  paintBalloon,
  paintRider,
} from '../src/game/art/rideArt';
import { brickAt, concreteAt } from '../src/game/art/terrain';
import {
  BULB_GARLAND,
  CASTLE,
  DRAWBRIDGE,
  RIDE_SIGN_WIDTH,
  STATION_SIGN_WIDTH,
  STOREFRONT_SIGN_WIDTH,
  TICKET_SIGN_WIDTH,
  TOWN_HALL_SIGN_WIDTH,
  paintCastle,
  paintDrawbridge,
  paintStorefront,
} from '../src/game/art/themeparkProps';
import {
  FERRIS_WHEEL,
  PARK_GATE_SIGN_WIDTH,
  PIRATES_SIGN_WIDTH,
  THEATRE_SIGN_WIDTH,
} from '../src/game/art/resortProps';
import { paintThemeparkTileset } from '../src/game/art/themeparkTileset';
import { VISITORS } from '../src/game/config/visitors';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { locationContentFile, mapFile, findLocation } from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import type { LocationContent } from '../src/game/content/types';
import { findUnreachable, isSolidTile } from '../src/game/maps/collision';
import { DECAL_SPECS } from '../src/game/maps/decals';
import { MAX_VISITORS, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, propTiles, type PropKind } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import { RIDERS, RIDE_SPECS, riderAt } from '../src/game/maps/rides';
import { FIREWORKS_HER_SPOT, FIREWORKS_HIM_SPOT, FIREWORKS_SPOT } from '../src/game/maps/spots';
import {
  TILESETS,
  groundTileIndices,
  solidTileIndices,
  tileIndex,
} from '../src/game/maps/tilesets';
import { walkwayField, walkwayGraph, walkwayDoors } from '../src/game/maps/walkways';
import {
  BURST_PATTERNS,
  FIREWORKS,
  PATTERNS,
  burstSparks,
  rocketAt,
  showLength,
  showSchedule,
  sparkAlpha,
  sparkAt,
} from '../src/game/utils/fireworks';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const TILE = 16;
const scope = { folder: 'content/locations/08-disneyland', characterIds: characters };

function collect(): { issues: IssueList; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { issues: new IssueList('test.json', list), list };
}
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

describe('the theme park tileset', () => {
  it('paints every tile, fully opaque, side by side', () => {
    const sheet = paintThemeparkTileset(TILE);
    expect(sheet.width).toBe(TILESETS.themepark.tiles.length * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y)).toBe(true);
    }
  });

  it('paves brick and concrete tiles exactly like the walkways, so walkways vanish into them', () => {
    const sheet = paintThemeparkTileset(TILE);
    const brick = tileIndex('themepark', 'brick');
    const concrete = tileIndex('themepark', 'concrete');
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        expect(sheet.get(brick * TILE + x, y)).toBe(brickAt(x, y));
        expect(sheet.get(concrete * TILE + x, y)).toBe(concreteAt(x, y));
      }
    }
  });

  it('keeps the moat, trees and the castle footing solid, and props stand on footing, embankment and track', () => {
    const solid = solidTileIndices('themepark');
    const ground = groundTileIndices('themepark');
    for (const name of ['stone', 'berm', 'track', 'water', 'woods']) {
      expect(solid.has(tileIndex('themepark', name)), name).toBe(true);
    }
    for (const name of ['stone', 'berm', 'track']) {
      expect(ground.has(tileIndex('themepark', name)), name).toBe(true);
    }
    for (const name of ['brick', 'cobble', 'street', 'street-rail', 'bridge', 'grass']) {
      expect(solid.has(tileIndex('themepark', name)), name).toBe(false);
    }
    // The bridge is water beneath its deck (so the moat runs under it), and the street
    // is a road (so it has curbs).
    expect(TILESETS.themepark.terrains.water).toContain('bridge');
    expect(TILESETS.themepark.terrains.road).toEqual(['street', 'street-rail']);
  });
});

describe('theme park props', () => {
  const kinds: PropKind[] = [
    'fairytale-castle',
    'storefront-pink',
    'storefront-mint',
    'storefront-blue',
    'storefront-yellow',
    'town-hall',
    'train-station',
    'berm-tunnel',
    'gas-lamp',
    'flagpole',
    'ticket-booth',
    'turnstile',
    'ride-sign',
    'topiary',
    'churro-cart',
    'popcorn-cart',
    'ice-cream-cart',
    'balloon-cart',
    'carousel',
    'teacups',
    'rocket-spinner',
    'snow-mountain',
    'space-mountain',
    'thunder-mountain',
    'haunted-mansion',
    'pirates-house',
    'jungle-temple',
    'jungle-boat',
    'river-raft',
    'park-gate',
    'carthay-theatre',
    'grizzly-peak',
    'pier-coaster',
    'ferris-wheel',
    'red-rocks',
    'drop-tower',
  ];

  it('paints every one, at least as wide as it stands', () => {
    for (const kind of kinds) {
      const spec = PROP_SPECS[kind];
      const lettered = LETTERED_PAINTERS[kind];
      const painter = PROP_PAINTERS[kind];
      expect(lettered ?? painter, kind).toBeDefined();
      const art = lettered ? lettered(spec.lettering!.text) : painter!();
      expect(art.width, kind).toBeGreaterThanOrEqual((spec.width ?? 1) * TILE - 4);
    }
  });

  it('gives every lettered one room for its words, and the names on the map fit', () => {
    const widths: Partial<Record<PropKind, number>> = {
      'storefront-pink': STOREFRONT_SIGN_WIDTH,
      'storefront-mint': STOREFRONT_SIGN_WIDTH,
      'storefront-blue': STOREFRONT_SIGN_WIDTH,
      'storefront-yellow': STOREFRONT_SIGN_WIDTH,
      'train-station': STATION_SIGN_WIDTH,
      'ticket-booth': TICKET_SIGN_WIDTH,
      'ride-sign': RIDE_SIGN_WIDTH,
      'pirates-house': PIRATES_SIGN_WIDTH,
      'park-gate': PARK_GATE_SIGN_WIDTH,
      'carthay-theatre': THEATRE_SIGN_WIDTH,
    };
    for (const [kind, width] of Object.entries(widths)) {
      expect(PROP_SPECS[kind as PropKind].lettering?.width, kind).toBe(width);
    }
    expect(PROP_SPECS['town-hall'].lettering!.width).toBeLessThanOrEqual(TOWN_HALL_SIGN_WIDTH);
    for (const word of ['EMPORIUM', 'ICE CREAM', 'CAMERAS', 'BAKERY', 'SWEETS']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(STOREFRONT_SIGN_WIDTH);
    }
    expect(textWidth('MAIN STREET STATION')).toBeLessThanOrEqual(STATION_SIGN_WIDTH);
    for (const word of ['CAROUSEL', 'FIREWORKS', 'TONIGHT', 'TEACUPS', 'ROCKETS']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(RIDE_SIGN_WIDTH);
    }
    for (const word of ['GRIZZLY', 'RIVER RUN', 'WORLD OF', 'COLOR', 'MOUNTAIN', 'THUNDER']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(RIDE_SIGN_WIDTH);
    }
    for (const word of ['FIVE AND DIME', 'CAMERA SHOP', 'HATS', 'CAFE']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(STOREFRONT_SIGN_WIDTH);
    }
    expect(textWidth('PIRATES')).toBeLessThanOrEqual(PIRATES_SIGN_WIDTH);
    expect(textWidth('CALIFORNIA')).toBeLessThanOrEqual(PARK_GATE_SIGN_WIDTH);
    expect(textWidth('ADVENTURE')).toBeLessThanOrEqual(PARK_GATE_SIGN_WIDTH);
    expect(textWidth('CARTHAY CIRCLE')).toBeLessThanOrEqual(THEATRE_SIGN_WIDTH);
  });

  it("walks under the second park's gate, and floats the boats on the river", () => {
    expect(PROP_SPECS['park-gate'].solid).toBe(false);
    expect(PROP_SPECS['park-gate'].tall).toBe(true);
    expect(PROP_SPECS['jungle-boat'].solid).toBe(false);
    expect(PROP_SPECS['river-raft'].solid).toBe(false);
  });

  it('opens the castle in the middle: walked through, with a gate in its art', () => {
    const spec = PROP_SPECS['fairytale-castle'];
    expect(spec.width).toBe(16);
    expect(spec.solid).toBe(false);
    expect(spec.tall).toBe(true);
    const art = paintCastle();
    expect(art.width).toBe(CASTLE.width);
    // The gate is drawn to the ground (nothing closes it off at the bottom), centered.
    const middle = CASTLE.width / 2;
    expect(CASTLE.gate.x + CASTLE.gate.width / 2).toBe(middle);
    for (let x = CASTLE.gate.x + 3; x < CASTLE.gate.x + CASTLE.gate.width - 3; x++) {
      expect(art.get(x, art.height - 1), `x ${x}`).toBe('#6e5a6e');
    }
    // It glows at night: floodlit pink, lamps in its windows.
    expect(spec.glow!.length).toBeGreaterThanOrEqual(6);
  });

  it('paints the shops alike but for their colors', () => {
    const pink = paintStorefront('pink', ['SHOP']);
    const blue = paintStorefront('blue', ['SHOP']);
    let differ = 0;
    for (let y = 0; y < pink.height; y++) {
      for (let x = 0; x < pink.width; x++) if (pink.get(x, y) !== blue.get(x, y)) differ++;
    }
    expect(differ).toBeGreaterThan(400);
    expect(differ).toBeLessThan((pink.width * pink.height) / 2);
  });

  it('lights the park at night: lamps, shops, rides, carts, marquee bulbs', () => {
    for (const kind of [
      'gas-lamp',
      'storefront-pink',
      'carousel',
      'churro-cart',
      'ride-sign',
      'space-mountain',
      'haunted-mansion',
      'pirates-house',
      'jungle-temple',
      'park-gate',
      'carthay-theatre',
      'pier-coaster',
      'ferris-wheel',
      'drop-tower',
    ] as const) {
      expect(PROP_SPECS[kind].glow?.length, kind).toBeGreaterThan(0);
    }
    expect(DECAL_SPECS['bulb-garland'].layer).toBe('air');
    expect(DECAL_SPECS['bulb-garland'].glow!.length).toBeGreaterThanOrEqual(5);
    // Each bulb's glow sits on the string, across the street from lamp to lamp.
    for (const glow of DECAL_SPECS['bulb-garland'].glow!) {
      expect(glow.x).toBeGreaterThan(0);
      expect(glow.x).toBeLessThan(BULB_GARLAND.width);
    }
  });

  it('lays the drawbridge across a crossing 2 tiles wide and 2 long', () => {
    const art = paintDrawbridge();
    expect(DRAWBRIDGE.deck + DRAWBRIDGE.wall * 2).toBe(2 * TILE);
    expect(DRAWBRIDGE.span).toBe(2 * TILE);
    expect(art.height).toBeGreaterThanOrEqual(DRAWBRIDGE.span + DRAWBRIDGE.overhang * 2);
    expect(DECAL_SPECS.drawbridge.layer).toBe('ground');
  });
});

describe('the rides', () => {
  it('has riders for every ride, in every look, and spinning teacups', () => {
    for (const [kind, spec] of Object.entries(RIDE_SPECS)) {
      expect(RIDERS, kind).toContain(spec.rider);
      expect(PROP_SPECS[kind as PropKind].solid, kind).not.toBe(false);
    }
    for (const rider of RIDERS) {
      for (let look = 0; look < RIDER_LOOKS[rider]; look++) {
        const art = paintRider(rider, look);
        expect(art.width, rider).toBeGreaterThan(8);
      }
    }
    expect(paintRider('teacup', 0).width).toBe(TEACUP_FRAME.width * 4);
  });

  it('carries the riders round an ellipse within the ride, evenly spaced', () => {
    for (const [kind, spec] of Object.entries(RIDE_SPECS)) {
      const width = (PROP_SPECS[kind as PropKind].width ?? 1) * TILE;
      for (let i = 0; i < spec.riders; i++) {
        for (const ms of [0, 1234, 5678]) {
          const at = riderAt(spec, i, ms);
          // On its ellipse (when it doesn't bob or fly).
          const nx = (at.x - spec.cx) / spec.rx;
          const ny = (at.shadowY - spec.cy) / spec.ry;
          expect(nx * nx + ny * ny, kind).toBeCloseTo(1, 5);
          expect(Math.abs(at.x), kind).toBeLessThan(width / 2);
          // Flying riders are above their shadows; others on the ground or just over.
          expect(at.y, kind).toBeLessThanOrEqual(at.shadowY);
          expect(at.shadowY - at.y, kind).toBeLessThanOrEqual(spec.lift + spec.bob);
        }
      }
    }
  });

  it('turns counterclockwise, as carousels do: the near riders move right', () => {
    const spec = RIDE_SPECS.carousel!;
    for (let i = 0; i < spec.riders; i++) {
      const now = riderAt(spec, i, 1000);
      const later = riderAt(spec, i, 1050);
      if (now.front && Math.abs(now.shadowY - spec.cy) > 1) {
        expect(later.x).toBeGreaterThan(now.x);
        expect(now.left).toBe(false);
      }
      if (!now.front && Math.abs(now.shadowY - spec.cy) > 1) expect(later.x).toBeLessThan(now.x);
    }
  });

  it('comes round again after a full turn', () => {
    for (const spec of Object.values(RIDE_SPECS)) {
      const period = 1000 / spec.turns;
      const a = riderAt(spec, 2, 400);
      const b = riderAt(spec, 2, 400 + period);
      expect(b.x).toBeCloseTo(a.x, 5);
      expect(b.shadowY).toBeCloseTo(a.shadowY, 5);
    }
  });

  it('puts the carousel horses on poles up to the canopy, and spins the teacups', () => {
    const carousel = RIDE_SPECS.carousel!;
    for (let i = 0; i < carousel.riders; i++) {
      const at = riderAt(carousel, i, 777);
      expect(at.poleTop).toBeLessThan(at.y - 10);
    }
    const teacups = RIDE_SPECS.teacups!;
    const turns = new Set<number>();
    for (let ms = 0; ms < 2000; ms += 50) turns.add(riderAt(teacups, 0, ms).turn);
    expect([...turns].sort()).toEqual([0, 1, 2, 3]);
    expect(RIDE_SPECS['rocket-spinner']!.arm).toBeLessThan(-RIDE_SPECS['rocket-spinner']!.lift);
  });

  it('turns the Ferris wheel upright: gondolas round its rim, behind its legs, never flying', () => {
    const wheel = RIDE_SPECS['ferris-wheel']!;
    expect(wheel.upright).toBe(true);
    // The wheel's rim in the art is where the gondolas hang from.
    expect(wheel.rx).toBe(FERRIS_WHEEL.r);
    expect(wheel.ry).toBe(FERRIS_WHEEL.r);
    expect(wheel.cy).toBe(FERRIS_WHEEL.cy - FERRIS_WHEEL.height);
    const heights = new Set<number>();
    for (let i = 0; i < wheel.riders; i++) {
      for (const ms of [0, 3000, 9000]) {
        const at = riderAt(wheel, i, ms);
        expect(at.front).toBe(false);
        expect(at.y).toBe(at.shadowY);
        expect(Math.hypot(at.x - wheel.cx, at.y - wheel.cy)).toBeCloseTo(FERRIS_WHEEL.r, 5);
        heights.add(Math.round(at.y));
      }
    }
    // They go all the way round: over the hub and under it.
    expect(Math.min(...heights)).toBeLessThan(wheel.cy - FERRIS_WHEEL.r + 4);
    expect(Math.max(...heights)).toBeGreaterThan(wheel.cy + FERRIS_WHEEL.r - 4);
  });
});

describe('the fireworks', () => {
  it('plans the same show every time: bursts in order, a heart, a quick finale', () => {
    const show = showSchedule(1);
    expect(showSchedule(1)).toEqual(show);
    expect(show.length).toBeGreaterThanOrEqual(18);
    for (let i = 1; i < show.length; i++)
      expect(show[i]!.at).toBeGreaterThanOrEqual(show[i - 1]!.at);
    expect(show.filter((launch) => launch.pattern === 'heart').length).toBeGreaterThanOrEqual(2);
    expect(new Set(show.map((launch) => launch.pattern))).toEqual(new Set(BURST_PATTERNS));
    // The finale: eight or more rockets within three seconds.
    const last = show[show.length - 1]!.at;
    expect(show.filter((launch) => launch.at > last - 3000).length).toBeGreaterThanOrEqual(8);
    // About a quarter of a minute, start to last spark.
    expect(showLength(show)).toBeGreaterThan(12000);
    expect(showLength(show)).toBeLessThan(20000);
  });

  it('keeps every burst near the middle of the sky', () => {
    for (const launch of showSchedule(1)) {
      expect(Math.abs(launch.x)).toBeLessThanOrEqual(100);
      expect(Math.abs(launch.y)).toBeLessThanOrEqual(25);
      expect(launch.size).toBeLessThanOrEqual(60);
    }
  });

  it('bursts each pattern into its sparks, spreading about as far as its size', () => {
    for (const pattern of BURST_PATTERNS) {
      const launch = { at: 0, x: 0, y: 0, pattern, color: 'pink' as const, size: 40 };
      const sparks = burstSparks(launch);
      expect(sparks.length, pattern).toBe(PATTERNS[pattern].count);
      const reach = Math.max(...sparks.map((spark) => Math.hypot(sparkAt(spark, 600).x, 0)));
      expect(reach, pattern).toBeGreaterThan(15);
      expect(reach, pattern).toBeLessThan(55);
    }
  });

  it('starts every spark at the burst, slows it in the air, and lets it fall', () => {
    const [spark] = burstSparks({ at: 0, x: 0, y: 0, pattern: 'peony', color: 'gold', size: 40 });
    expect(sparkAt(spark!, 0)).toEqual({ x: 0, y: 0 });
    // Slowing: the first half second covers more ground sideways than the next.
    const a = sparkAt(spark!, 500);
    const b = sparkAt(spark!, 1000);
    expect(Math.abs(a.x)).toBeGreaterThan(Math.abs(b.x - a.x));
    // Falling: a spark sent sideways drifts down.
    const sideways = { ...spark!, vx: 80, vy: 0 };
    expect(sparkAt(sideways, 1500).y).toBeGreaterThan(5);
    // A willow droops more than a heart (which keeps its shape).
    const fall = (pattern: 'willow' | 'heart') =>
      sparkAt(
        {
          ...burstSparks({ at: 0, x: 0, y: 0, pattern, color: 'gold', size: 40 })[0]!,
          vx: 0,
          vy: 0,
        },
        1500,
      ).y;
    expect(fall('willow')).toBeGreaterThan(fall('heart') * 3);
  });

  it("shines, then fades out over the second half of a spark's life", () => {
    const [spark] = burstSparks({ at: 0, x: 0, y: 0, pattern: 'ring', color: 'blue', size: 40 });
    expect(sparkAlpha(spark!, 0)).toBe(1);
    expect(sparkAlpha(spark!, spark!.life * 0.4)).toBe(1);
    expect(sparkAlpha(spark!, spark!.life * 0.75)).toBeCloseTo(0.5, 5);
    expect(sparkAlpha(spark!, spark!.life)).toBe(0);
    expect(sparkAlpha(spark!, -1)).toBe(0);
    const crackle = burstSparks({
      at: 0,
      x: 0,
      y: 0,
      pattern: 'crackle',
      color: 'white',
      size: 30,
    });
    const flicker = new Set<number>();
    for (let ms = 0; ms < 400; ms += 10) flicker.add(Math.round(sparkAlpha(crackle[0]!, ms) * 4));
    expect(flicker.size).toBeGreaterThan(1);
  });

  it('draws a heart: mirrored left to right, wider than tall, point down', () => {
    const sparks = burstSparks({ at: 0, x: 0, y: 0, pattern: 'heart', color: 'pink', size: 40 });
    const points = sparks.map((spark) => ({ x: spark.vx, y: spark.vy }));
    for (const point of points) {
      expect(
        points.some(
          (other) => Math.abs(other.x + point.x) < 0.01 && Math.abs(other.y - point.y) < 0.01,
        ),
      ).toBe(true);
    }
    const lowest = points.reduce((a, b) => (b.y > a.y ? b : a));
    expect(Math.abs(lowest.x)).toBeLessThan(1);
  });

  it('sends each rocket up from below its burst, slowing as it climbs', () => {
    expect(rocketAt(0)).toEqual({ x: 0, y: FIREWORKS.rise });
    expect(rocketAt(1)).toEqual({ x: 0, y: 0 });
    expect(FIREWORKS.rise - rocketAt(0.5).y).toBeGreaterThan(FIREWORKS.rise / 2);
  });
});

describe('the fireworks step, the finale and visitors', () => {
  const content = (extra: Record<string, unknown>) => ({
    id: 'disneyland',
    chapter: 8,
    displayName: 'Disneyland',
    intro: [],
    interactions: [{ id: 'sign', steps: [{ type: 'dialogue', pages: ['Hi'] }] }],
    ...extra,
  });
  const expected = { id: 'disneyland', chapter: 8 };

  it('reads a fireworks step, with words or without, and a finale', () => {
    const { issues, list } = collect();
    const parsed = parseLocation(
      content({
        finale: [
          { type: 'fireworks', speaker: 'him', pages: ['Look!', { text: 'Wow', speaker: 'her' }] },
          { type: 'fireworks' },
        ],
      }),
      issues,
      scope,
      expected,
    );
    expect(list).toEqual([]);
    expect(parsed.finale).toEqual([
      { type: 'fireworks', speaker: 'him', pages: ['Look!', { text: 'Wow', speaker: 'her' }] },
      { type: 'fireworks', pages: [] },
    ]);
  });

  it('has no finale unless it says so, and reports mistakes in one', () => {
    const { issues, list } = collect();
    expect(parseLocation(content({}), issues, scope, expected).finale).toBeUndefined();
    const parsed = parseLocation(
      content({ finale: [{ type: 'fireworks', colour: 'red' }, { type: 'firework' }] }),
      issues,
      scope,
      expected,
    );
    // The fireworks go off all the same; the misspelt step is left out.
    expect(parsed.finale).toEqual([{ type: 'fireworks', pages: [] }]);
    expect(list.length).toBe(2);
    expect(messages(list)[1]).toContain('Did you mean "fireworks"?');
    const empty = parseLocation(
      content({ finale: [{ type: 'firework' }] }),
      issues,
      scope,
      expected,
    );
    expect(empty.finale).toBeUndefined();
  });

  it('reads visitors and the light after the chapter, within limits', () => {
    const ground = ['bbbb', 'bbbb'];
    const base = {
      id: 'test',
      tileset: 'themepark',
      legend: { b: 'brick' },
      ground,
      player: { x: 0, y: 0, facing: 'up' },
    };
    const good = parse({
      ...base,
      walkways: [
        {
          points: [
            { x: 0.5, y: 0.5 },
            { x: 3.5, y: 0.5 },
          ],
          paving: 'brick',
        },
      ],
      visitors: 6,
      light: 'afternoon',
      completedLight: 'night',
    });
    expect(good.list).toEqual([]);
    expect(good.map!.visitors).toBe(6);
    expect(good.map!.completedLight).toBe('night');
    const bad = parse({ ...base, visitors: MAX_VISITORS + 1, completedLight: 'midnight' });
    expect(bad.map!.visitors).toBe(0);
    expect(bad.map!.completedLight).toBeUndefined();
    expect(bad.list.length).toBe(2);
    const lonely = parse({ ...base, visitors: 2 });
    expect(messages(lonely.list)).toEqual([
      'warning visitors: Visitors walk along walkways, and this map has none.',
    ]);
  });

  it('warns about fireworks on a map with nowhere to set them off', () => {
    const { map } = parse({
      id: 'test',
      tileset: 'themepark',
      legend: { b: 'brick' },
      ground: ['bbb', 'bbb'],
      player: { x: 0, y: 0, facing: 'up' },
    });
    const list: ContentIssue[] = [];
    const location: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: [],
      finale: [{ type: 'fireworks', pages: [] }],
    };
    checkMapReferences(
      map!,
      location,
      new IssueList('maps/test.json', list),
      new IssueList('content.json', list),
    );
    expect(messages(list)).toEqual([
      'warning finale: The finale has fireworks, but maps/test.json has no "fireworks" spot to set them off over, so they go off just above her.',
    ]);
  });

  it('dresses visitors brightly, some with balloons, each their own', () => {
    expect(VISITORS.length).toBe(MAX_VISITORS);
    expect(new Set(VISITORS.map((visitor) => visitor.definition.id)).size).toBe(VISITORS.length);
    const withBalloons = VISITORS.filter((visitor) => visitor.balloon !== undefined);
    expect(withBalloons.length).toBeGreaterThanOrEqual(3);
    for (const visitor of withBalloons) {
      expect(visitor.balloon).toBeLessThan(BALLOON_COLORS.length);
    }
    // The string's end is at the bottom middle of the balloon.
    const balloon = paintBalloon(BALLOON_COLORS[0]);
    expect(balloon.isOpaque(4, balloon.height - 1) || balloon.isOpaque(5, balloon.height - 1)).toBe(
      true,
    );
  });
});

describe('the Disneyland map', () => {
  const load = async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('disneyland')),
      new IssueList('disneyland', list),
      'disneyland',
      characters,
    );
    return { map: map!, list };
  };
  const find = (map: MapDefinition, kind: PropKind) =>
    map.props.filter((prop) => prop.kind === kind);

  it('reads cleanly, with everything reachable from the entrance', async () => {
    const { map, list } = await load();
    expect(list).toEqual([]);
    expect(findUnreachable(map)).toEqual([]);
    expect(map.tileset).toBe('themepark');
  });

  it('leads through the castle: over the drawbridge, through its gate into Fantasyland', async () => {
    const { map } = await load();
    const [castle] = find(map, 'fairytale-castle');
    expect(castle).toBeDefined();
    const tiles = propTiles(castle!);
    const open = tiles.filter((tile) => !isSolidTile(map, tile.x, tile.y));
    // The gate is the castle's middle two columns, open all the way through.
    const columns = [...new Set(open.map((tile) => tile.x))].sort((a, b) => a - b);
    expect(columns).toEqual([castle!.x + 7, castle!.x + 8]);
    expect(open.length).toBe(2 * PROP_SPECS['fairytale-castle'].depth!);
    // In front of it, the moat, crossed by the drawbridge right at the gate.
    const bridge = tileIndex('themepark', 'bridge');
    const water = tileIndex('themepark', 'water');
    for (const x of columns) {
      expect(map.tiles[castle!.y + 1]![x]).toBe(bridge);
      expect(map.tiles[castle!.y + 2]![x]).toBe(bridge);
      expect(map.tiles[castle!.y + 1]![x - 2]).toBe(water);
    }
    expect(map.decals).toContainEqual({ kind: 'drawbridge', x: columns[0], y: castle!.y + 1 });
    expect(regionAt(map, columns[0]!, castle!.y)?.name).toBe('Sleeping Beauty Castle');
    expect(regionAt(map, columns[0]!, castle!.y - 8)?.name).toBe('Fantasyland');
  });

  const railsIn = (map: MapDefinition, region: string) => {
    const street = tileIndex('themepark', 'street-rail');
    return map.tiles.flatMap((row, y) =>
      row.flatMap((tile, x) =>
        tile === street && regionAt(map, x, y)?.name === region ? [{ x, y }] : [],
      ),
    );
  };

  it('runs Main Street, U.S.A. from Town Square up to the castle, shops on both sides', async () => {
    const { map } = await load();
    const shops = map.props.filter((prop) => prop.kind.startsWith('storefront-'));
    expect(shops.length).toBeGreaterThanOrEqual(8);
    expect(shops.every((shop) => typeof shop.text?.[0] === 'string')).toBe(true);
    const [castle] = find(map, 'fairytale-castle');
    const rails = railsIn(map, 'Main Street, U.S.A.');
    expect(rails.length).toBeGreaterThan(10);
    // The streetcar's rails run straight up the street, right under the castle's gate.
    expect(new Set(rails.map((rail) => rail.x)).size).toBe(1);
    expect(rails[0]!.x).toBeGreaterThanOrEqual(castle!.x + 7);
    expect(rails[0]!.x).toBeLessThanOrEqual(castle!.x + 8);
    expect(regionAt(map, rails[0]!.x, rails[0]!.y)?.name).toBe('Main Street, U.S.A.');
    expect(find(map, 'gas-lamp').length).toBeGreaterThanOrEqual(20);
    expect(
      map.decals.filter((decal) => decal.kind === 'bulb-garland').length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('has California Adventure beside it: up Buena Vista Street to the theatre, the bay behind', async () => {
    const { map } = await load();
    const [gate] = find(map, 'park-gate');
    const [theatre] = find(map, 'carthay-theatre');
    const [castle] = find(map, 'fairytale-castle');
    expect(gate!.x).toBeGreaterThan(castle!.x + 16);
    expect(gate!.text).toEqual(['CALIFORNIA', 'ADVENTURE']);
    // The street's rails run straight from the gate up to the theatre, under its tower.
    const rails = railsIn(map, 'Buena Vista Street');
    expect(rails.length).toBeGreaterThan(10);
    expect(new Set(rails.map((rail) => rail.x)).size).toBe(1);
    expect(Math.abs(rails[0]!.x + 0.5 - (theatre!.x + 4))).toBeLessThanOrEqual(1);
    expect(Math.abs(rails[0]!.x + 0.5 - (gate!.x + 3.5))).toBeLessThanOrEqual(1);
    expect(regionAt(map, theatre!.x, theatre!.y)?.name).toBe('Carthay Circle');
    expect(regionAt(map, gate!.x, gate!.y + 2)?.name).toBe('Esplanade');
    // Its gate is walked through, between turnstiles, onto the street.
    for (let x = gate!.x; x < gate!.x + 7; x++) {
      expect(isSolidTile(map, x, gate!.y), `gate ${x}`).toBe(false);
    }
  });

  it('puts the popular rides in their lands, across both parks', async () => {
    const { map } = await load();
    // Where the middle of its front stands.
    const land = (kind: PropKind) => {
      const [prop] = find(map, kind);
      expect(prop, kind).toBeDefined();
      const middle = prop!.x + Math.floor((PROP_SPECS[kind].width ?? 1) / 2);
      return regionAt(map, middle, prop!.y)?.name;
    };
    expect(land('thunder-mountain')).toBe('Frontierland');
    expect(land('haunted-mansion')).toBe('New Orleans Square');
    expect(land('pirates-house')).toBe('New Orleans Square');
    expect(land('jungle-temple')).toBe('Adventureland');
    expect(land('space-mountain')).toBe('Tomorrowland');
    expect(land('grizzly-peak')).toBe('Grizzly Peak');
    expect(land('red-rocks')).toBe('Cars Land');
    expect(land('pier-coaster')).toBe('Pixar Pier');
    expect(land('ferris-wheel')).toBe('Pixar Pier');
    expect(land('drop-tower')).toBe('Avengers Campus');
    // The boats are out on the jungle river, the raft on Grizzly Peak's.
    const water = tileIndex('themepark', 'water');
    for (const boat of [...find(map, 'jungle-boat'), ...find(map, 'river-raft')]) {
      for (const tile of propTiles(boat)) {
        expect(map.tiles[tile.y]![tile.x], `${boat.kind} ${tile.x},${tile.y}`).toBe(water);
      }
    }
    expect(
      regionAt(map, find(map, 'jungle-boat')[0]!.x, find(map, 'jungle-boat')[0]!.y)?.name,
    ).toBe('Adventureland');
    const names = new Set(map.regions.map((region) => region.name));
    for (const name of [
      'Esplanade',
      'Buena Vista Street',
      'Paradise Bay',
      'Pixar Pier',
      'Avengers Campus',
      'Carthay Circle',
    ]) {
      expect(names, name).toContain(name);
    }
  });

  it('remembers California Adventure from the shore of Paradise Bay, looking over the water', async () => {
    const { map } = await load();
    const area = map.areas.find((a) => a.interaction === 'california-adventure')!;
    expect(area).toBeDefined();
    expect(regionAt(map, area.x, area.y)?.name).toBe('Paradise Bay');
    const water = tileIndex('themepark', 'water');
    const below = area.y + area.height;
    for (let x = area.x; x < area.x + area.width; x++) {
      // Over the water, with the promenade just in front of it to stand on.
      expect(map.tiles[below - 1]![x]).toBe(water);
      expect(isSolidTile(map, x, below)).toBe(false);
    }
    // The snack memory is a churro cart on Pixar Pier.
    const snack = map.props.find((prop) => prop.interaction === 'food-stand')!;
    expect(snack.kind).toBe('churro-cart');
    expect(regionAt(map, snack.x, snack.y)?.name).toBe('Pixar Pier');
  });

  it('hides its walkways under the brick, joined up, ending at doors to rides, tunnels and edges', async () => {
    const { map } = await load();
    // Every pixel a walkway paints, soft edge and all, is on brick or the drawbridge: or
    // under the moat (painted over it) or a castle's or mountain's walls (standing over
    // their footing).
    const allowed = ['brick', 'bridge', 'water'].map((name) => tileIndex('themepark', name));
    const stone = tileIndex('themepark', 'stone');
    const underCastle = new Set(
      [...find(map, 'fairytale-castle'), ...find(map, 'grizzly-peak')].flatMap((prop) =>
        propTiles(prop).map((tile) => `${tile.x},${tile.y}`),
      ),
    );
    const field = walkwayField(map.walkways, map.width * TILE, map.height * TILE, 2);
    for (let y = 0; y < map.height * TILE; y++) {
      for (let x = 0; x < map.width * TILE; x++) {
        if (field[y * map.width * TILE + x]! <= -0.6) continue;
        const [tx, ty] = [Math.floor(x / TILE), Math.floor(y / TILE)];
        const tile = map.tiles[ty]![tx]!;
        if (tile === stone && underCastle.has(`${tx},${ty}`)) continue;
        expect(allowed, `walkway at ${x}, ${y}`).toContain(tile);
      }
    }
    const graph = walkwayGraph(map.walkways);
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length > 0) {
      for (const link of graph[queue.shift()!]!.links) {
        if (!seen.has(link)) {
          seen.add(link);
          queue.push(link);
        }
      }
    }
    expect(seen.size).toBe(graph.length);
    expect(walkwayDoors(graph).length).toBeGreaterThanOrEqual(5);
    expect(map.visitors).toBe(MAX_VISITORS);
  });

  it('has its rides in Fantasyland and Tomorrowland, with their signs', async () => {
    const { map } = await load();
    const ride = (kind: PropKind) => find(map, kind)[0]!;
    expect(regionAt(map, ride('carousel').x, ride('carousel').y)?.name).toBe('Fantasyland');
    expect(regionAt(map, ride('teacups').x, ride('teacups').y)?.name).toBe('Fantasyland');
    expect(regionAt(map, ride('rocket-spinner').x, ride('rocket-spinner').y)?.name).toBe(
      'Tomorrowland',
    );
    const signs = find(map, 'ride-sign').map((sign) => sign.text?.join(' '));
    expect(signs).toEqual(
      expect.arrayContaining(['CAROUSEL', 'TEACUPS', 'ROCKETS', 'FIREWORKS TONIGHT']),
    );
  });

  it('turns to night once the chapter is done, with the fireworks over the castle', async () => {
    const { map } = await load();
    expect(map.light).toBe('afternoon');
    expect(map.completedLight).toBe('night');
    const [castle] = find(map, 'fairytale-castle');
    const sky = map.spots[FIREWORKS_SPOT]!;
    // Just above the castle's spires, over its middle.
    expect(Math.abs(sky.x + 0.5 - (castle!.x + 8))).toBeLessThanOrEqual(1);
    expect(sky.y).toBeLessThan(castle!.y - 10);
    expect(sky.y).toBeGreaterThan(castle!.y - 16);
    // They watch from the plaza in front of the drawbridge, side by side, facing it.
    const her = map.spots[FIREWORKS_HER_SPOT]!;
    const him = map.spots[FIREWORKS_HIM_SPOT]!;
    expect(her.facing).toBe('up');
    expect(him.facing).toBe('up');
    expect(him.y).toBe(her.y);
    expect(Math.abs(him.x - her.x)).toBe(1);
    expect(regionAt(map, her.x, her.y)?.name).toBe('Central Plaza');
  });

  it('arrives on the Esplanade and leaves from it both ways, past a sign to Newport Beach', async () => {
    const { map } = await load();
    const previous = map.exits.find((exit) => exit.to === 'previous')!;
    const next = map.exits.find((exit) => exit.to === 'next')!;
    expect(previous.y).toBe(map.height - 1);
    expect(next.y).toBe(map.height - 1);
    expect(previous.x).toBeLessThan(next.x);
    expect(map.player).toEqual({ ...previous.arrive, interaction: undefined, ...map.player });
    expect(regionAt(map, previous.arrive.x, previous.arrive.y)?.name).toBe('Esplanade');
    expect(regionAt(map, next.arrive.x, next.arrive.y)?.name).toBe('Esplanade');
    const sign = map.props.find((prop) => prop.interaction === 'newport-sign');
    expect(sign?.text).toEqual(['NEWPORT', 'BEACH']);
  });

  it('places every memory and object of the chapter, the finale playing fireworks', async () => {
    const { map } = await load();
    const location = findLocation('disneyland')!;
    const list: ContentIssue[] = [];
    const content = parseLocation(
      await readPublicJson(locationContentFile(location)),
      new IssueList('content.json', list),
      scope,
      { id: 'disneyland', chapter: 8 },
    );
    expect(list).toEqual([]);
    const required = content.interactions.filter((interaction) => interaction.required);
    expect(required.map((interaction) => interaction.id).sort()).toEqual(
      ['california-adventure', 'castle', 'food-stand', 'photo-spot', 'ride-entrance'].sort(),
    );
    checkMapReferences(
      map,
      content,
      new IssueList('map', list),
      new IssueList('content', list),
      true,
    );
    expect(list).toEqual([]);
    expect(content.finale?.map((step) => step.type)).toEqual(['fireworks']);
  });
});
