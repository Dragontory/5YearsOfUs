import type * as Phaser from 'phaser';
import { buildMemories } from '../../content/memories';
import type { LocationContent } from '../../content/types';
import type { Character } from '../../entities/Character';
import { interactionSpots, regionLabels, regionNameAt } from '../../maps/areaMap';
import type { MapDefinition } from '../../maps/mapTypes';
import { exitDirection } from '../../maps/placement';
import { inSentence, memoryHint, type HintMemory } from '../../progress/hints';
import type { AreaExit, AreaMapView, AreaPerson } from '../../ui/menu/screens/AreaMapScreen';
import { UI_TEXT } from '../../ui/strings';
import type { World } from './buildWorld';
import { characterHeadUrl, paintAreaPicture } from './areaPicture';
import type { ExitGate } from './ExitGates';

export interface AreaMapInput {
  readonly scene: Phaser.Scene;
  readonly map: MapDefinition;
  readonly world: World;
  readonly content: LocationContent;
  /** The place's name as the menu shows it. */
  readonly title: string;
  /** Memory keys she has found ("zoo/giraffes"). */
  readonly found: readonly string[];
  /** Whether this place counts its memories (chapters do; the secret place doesn't). */
  readonly countsMemories: boolean;
  readonly her: Character;
  readonly him: Character | undefined;
  readonly gates: readonly ExitGate[];
  /** The place's ending is still waiting for her to reach him. */
  readonly endingWaiting: boolean;
}

/**
 * What the pause menu's area map shows of the place she's in, as it is right now. The
 * hidden stars and the secret are never on it: a way to the secret place shows only
 * once it's open.
 */
export function buildAreaMapView(input: AreaMapInput): AreaMapView {
  const { map, content } = input;
  const spots = interactionSpots(map);
  const memories = buildMemories(content);
  const interactions = new Map(content.interactions.map((item) => [item.id, item]));

  const found: { title: string; at: { x: number; y: number } }[] = [];
  const unfound: HintMemory[] = [];
  for (const memory of memories) {
    const at = spots.get(memory.id);
    if (!at) continue;
    if (input.found.includes(memory.key)) {
      found.push({ title: memory.title, at });
    } else {
      const interaction = interactions.get(memory.id);
      unfound.push({
        id: memory.id,
        at,
        required: interaction?.required ?? true,
        ...(interaction?.hint ? { hint: interaction.hint } : {}),
      });
    }
  }

  const exits: AreaExit[] = [];
  let wayForwardOpen: boolean | null = null;
  for (const gate of input.gates) {
    const to = gate.exit.to;
    if (to === 'next') wayForwardOpen = gate.isOpen;
    if (to === 'secret' && !gate.isOpen) continue;
    exits.push({
      at: { x: gate.area.x + gate.area.width / 2, y: gate.area.y + gate.area.height / 2 },
      direction: exitDirection(map, gate.exit),
      open: gate.isOpen,
      label:
        to === 'next'
          ? gate.isOpen
            ? UI_TEXT.areaMap.wayForward
            : UI_TEXT.areaMap.wayForwardClosed
          : to === 'secret'
            ? UI_TEXT.areaMap.stair
            : UI_TEXT.areaMap.wayBack,
    });
  }

  const person = (character: Character): AreaPerson => ({
    at: { x: character.x, y: character.y },
    name: character.definition.name,
    head: characterHeadUrl(input.scene.textures, character.definition.id),
  });
  const her = person(input.her);
  const region = regionNameAt(map, her.at);
  const foundCount = memories.filter((memory) => input.found.includes(memory.key)).length;

  return {
    title: input.title,
    world: { width: input.world.width, height: input.world.height },
    picture: () => paintAreaPicture(input.scene, map, input.world),
    her,
    him: input.him ? person(input.him) : null,
    memories: found,
    exits,
    labels: regionLabels(map),
    where: region ? UI_TEXT.areaMap.here(inSentence(region)) : UI_TEXT.areaMap.noRegion,
    found:
      input.countsMemories && memories.length > 0
        ? { found: foundCount, total: memories.length }
        : null,
    hint: memoryHint({
      her: her.at,
      unfound,
      total: memories.length,
      waiting:
        input.endingWaiting && input.him
          ? { name: input.him.definition.name, at: { x: input.him.x, y: input.him.y } }
          : null,
      wayForwardOpen,
      regionAt: (point) => regionNameAt(map, point),
    }),
  };
}
