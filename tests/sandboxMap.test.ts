import { describe, expect, it } from 'vitest';
import {
  generateSandboxMap,
  SANDBOX_TILE_COUNT,
  SandboxTile,
  type SandboxMap,
  type TilePosition,
} from '../src/game/maps/sandboxMap';
import { createRng } from '../src/game/utils/random';

function tileAt(map: SandboxMap, x: number, y: number): number | undefined {
  return map.tiles[y]?.[x];
}

/** Every path tile reachable from a start tile by walking along the path. */
function reachablePathTiles(map: SandboxMap, start: TilePosition): Set<string> {
  const seen = new Set<string>();
  const queue: Array<[number, number]> = [[start.tileX, start.tileY]];
  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const key = `${x},${y}`;
    if (seen.has(key) || tileAt(map, x, y) !== SandboxTile.Path) continue;
    seen.add(key);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}

describe('generateSandboxMap', () => {
  const map = generateSandboxMap();

  it('has the requested dimensions', () => {
    expect(map.tiles).toHaveLength(map.height);
    for (const row of map.tiles) {
      expect(row).toHaveLength(map.width);
    }
  });

  it('only uses tiles that exist in the tileset', () => {
    for (const row of map.tiles) {
      for (const tile of row) {
        expect(tile).toBeGreaterThanOrEqual(0);
        expect(tile).toBeLessThan(SANDBOX_TILE_COUNT);
      }
    }
  });

  it('is deterministic for the same seed', () => {
    expect(generateSandboxMap({ seed: 42 })).toEqual(generateSandboxMap({ seed: 42 }));
  });

  it('places both characters on the path', () => {
    expect(tileAt(map, map.playerSpawn.tileX, map.playerSpawn.tileY)).toBe(SandboxTile.Path);
    expect(tileAt(map, map.companionSpawn.tileX, map.companionSpawn.tileY)).toBe(SandboxTile.Path);
  });

  it('has a continuous path that reaches all four edges', () => {
    const reachable = [...reachablePathTiles(map, map.playerSpawn)].map((key) =>
      key.split(',').map(Number),
    );
    expect(reachable.some(([x]) => x === 0)).toBe(true);
    expect(reachable.some(([x]) => x === map.width - 1)).toBe(true);
    expect(reachable.some(([, y]) => y === 0)).toBe(true);
    expect(reachable.some(([, y]) => y === map.height - 1)).toBe(true);
  });

  it('never blocks the path or the spawn points with objects', () => {
    for (const object of map.objects) {
      expect(tileAt(map, object.tileX, object.tileY)).not.toBe(SandboxTile.Path);
      for (const spawn of [map.playerSpawn, map.companionSpawn]) {
        expect(object.tileX === spawn.tileX && object.tileY === spawn.tileY).toBe(false);
      }
    }
  });

  it('never stacks two objects on one tile', () => {
    const tiles = map.objects.map((object) => `${object.tileX},${object.tileY}`);
    expect(new Set(tiles).size).toBe(tiles.length);
  });

  it('includes every kind of prop, and a fence with a gate', () => {
    const kinds = new Set(map.objects.map((object) => object.kind));
    expect([...kinds].sort()).toEqual(['board', 'bush', 'fence', 'rock', 'sign', 'tree']);
    const fence = map.objects
      .filter((object) => object.kind === 'fence')
      .map((object) => object.tileX)
      .sort((a, b) => a - b);
    const gaps = fence.slice(1).filter((x, i) => x - fence[i]! > 1);
    expect(gaps.length).toBeGreaterThanOrEqual(1);
  });
});

describe('sandbox interaction placement', () => {
  const map = generateSandboxMap();

  it('puts the signpost right beside the starting path', () => {
    const sign = map.objects.find((object) => object.kind === 'sign');
    expect(sign?.interaction).toBe('sandbox-sign');
    expect(tileAt(map, sign!.tileX + 1, sign!.tileY)).toBe(SandboxTile.Path);
    expect(Math.abs(sign!.tileY - map.playerSpawn.tileY)).toBeLessThanOrEqual(2);
  });

  it('keeps interactive areas inside the map', () => {
    for (const area of map.areas) {
      expect(area.tileX).toBeGreaterThanOrEqual(0);
      expect(area.tileY).toBeGreaterThanOrEqual(0);
      expect(area.tileX + area.width).toBeLessThanOrEqual(map.width);
      expect(area.tileY + area.height).toBeLessThanOrEqual(map.height);
    }
  });
});

describe('createRng', () => {
  it('repeats the same sequence for the same seed and stays in [0, 1)', () => {
    const a = createRng(99);
    const b = createRng(99);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
