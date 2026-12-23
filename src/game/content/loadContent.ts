import { COMPANION_CHARACTER } from '../config/characters';
import { ANIMAL_SPECS } from '../maps/animals';
import { findUnreachable } from '../maps/collision';
import { findBlockedRoutes } from '../maps/routes';
import { PROP_SPECS } from '../maps/props';
import { FIREWORKS_SPOT, SIT_HER_SPOT } from '../maps/spots';
import { parseMap } from '../maps/parseMap';
import type { MapDefinition } from '../maps/mapTypes';
import { iceTileIndices } from '../maps/tilesets';
import { IssueList, type ContentIssue } from './issues';
import { ContentFiles, locationContentFile, mapFile, type LocationEntry } from './locations';
import { parseCharacters } from './parseCharacters';
import { parseLocation } from './parseLocation';
import { parseGameConfig, parseLetter, parseSecrets } from './parseSpecial';
import { folderOf } from './paths';
import { parseJson } from './read';
import type {
  AnniversaryLetter,
  CharacterRegistry,
  GameConfig,
  LocationContent,
  SecretContent,
} from './types';

/**
 * Reads a text file by its path inside `public/`; undefined when the file is missing.
 * The game reads over HTTP, the validation script from disk.
 */
export type TextReader = (path: string) => Promise<string | undefined>;

export async function readJson(read: TextReader, issues: IssueList): Promise<unknown> {
  const text = await read(issues.file);
  if (text === undefined) {
    issues.error('', `File not found: public/${issues.file}`);
    return undefined;
  }
  return parseJson(text, issues);
}

/** Content needed before anything else: the title, the characters and the secrets. */
export interface CoreContent {
  readonly config: GameConfig;
  readonly characters: CharacterRegistry;
  /** The hidden stars' messages and the secret ending (any chapter may hold a star). */
  readonly secrets: SecretContent;
}

export async function loadCoreContent(
  read: TextReader,
  sink: ContentIssue[],
): Promise<CoreContent> {
  const configIssues = new IssueList(ContentFiles.gameConfig, sink);
  const characterIssues = new IssueList(ContentFiles.characters, sink);
  const secretIssues = new IssueList(ContentFiles.secrets, sink);
  const [configJson, characterJson, secretJson] = await Promise.all([
    readJson(read, configIssues),
    readJson(read, characterIssues),
    readJson(read, secretIssues),
  ]);
  const characters = parseCharacters(
    characterJson,
    characterIssues,
    folderOf(ContentFiles.characters),
  );
  return {
    config: parseGameConfig(configJson, configIssues),
    characters,
    secrets: parseSecrets(secretJson, secretIssues, {
      folder: folderOf(ContentFiles.secrets),
      characterIds: Object.keys(characters),
    }),
  };
}

/** The anniversary card (letter.json), for the ending; its problems go to `sink`. */
export async function loadLetter(
  read: TextReader,
  characters: CharacterRegistry,
  sink: ContentIssue[],
): Promise<AnniversaryLetter> {
  const issues = new IssueList(ContentFiles.letter, sink);
  return parseLetter(await readJson(read, issues), issues, {
    folder: folderOf(ContentFiles.letter),
    characterIds: Object.keys(characters),
  });
}

/** Everything a location scene needs. */
export interface LocationData {
  readonly location: LocationEntry;
  readonly content: LocationContent;
  /** Missing only if the location has no map yet or its map could not be read. */
  readonly map?: MapDefinition;
}

export async function loadLocationData(
  read: TextReader,
  location: LocationEntry,
  characters: CharacterRegistry,
  sink: ContentIssue[],
): Promise<LocationData> {
  const contentIssues = new IssueList(locationContentFile(location), sink);
  const characterIds = Object.keys(characters);
  const mapIssues = location.map ? new IssueList(mapFile(location.map), sink) : undefined;
  const [contentJson, mapJson] = await Promise.all([
    readJson(read, contentIssues),
    mapIssues ? readJson(read, mapIssues) : undefined,
  ]);
  const content = parseLocation(
    contentJson,
    contentIssues,
    { folder: location.folder, characterIds },
    { id: location.id, ...(location.chapter !== undefined ? { chapter: location.chapter } : {}) },
  );
  if (!location.map || !mapIssues) return { location, content };
  const map = parseMap(mapJson, mapIssues, location.map, characterIds);
  if (!map) {
    if (mapJson !== undefined) mapIssues.error('', 'The map could not be built.');
    return { location, content };
  }
  for (const problem of [...findUnreachable(map), ...findBlockedRoutes(map)]) {
    mapIssues.warning(problem.path, problem.message);
  }
  // A content file that could not be read has no interactions; one error says enough.
  if (contentJson !== undefined) {
    checkMapReferences(map, content, mapIssues, contentIssues, location.chapter !== undefined);
  }
  return { location, content, map };
}

/**
 * Every interaction id on the map must exist in the content file (or it would do
 * nothing), and every interaction in the content should be placed somewhere on the map
 * (or it could never be found).
 */
export function checkMapReferences(
  map: MapDefinition,
  content: LocationContent,
  mapIssues: IssueList,
  contentIssues: IssueList,
  /** True for chapters, where required interactions gate the way forward. */
  progression = false,
): void {
  const defined = new Set(content.interactions.map((interaction) => interaction.id));
  const placed = new Map<string, string>();
  map.props.forEach((prop, i) => {
    if (prop.interaction) placed.set(prop.interaction, `props[${i}]`);
  });
  map.areas.forEach((area, i) => placed.set(area.interaction, `areas[${i}]`));
  if (map.player.interaction) placed.set(map.player.interaction, 'player');
  map.characters.forEach((character, i) => {
    if (character.interaction) placed.set(character.interaction, `characters[${i}]`);
  });
  map.pets.forEach((pet, i) => {
    if (pet.interaction) placed.set(pet.interaction, `pets[${i}]`);
  });

  for (const [id, path] of placed) {
    if (!defined.has(id)) {
      mapIssues.error(
        path,
        `Uses interaction "${id}", but ${contentIssues.file} has no interaction with that id.`,
      );
    }
  }
  // Skating together needs a rink: elsewhere the step is skipped.
  const hasIce = iceTileIndices(map.tileset).size > 0;
  content.interactions.forEach((interaction) => {
    const skates = interaction.visits.some((steps) =>
      steps.some((step) => step.type === 'minigame' && step.game === 'skate-together'),
    );
    if (skates && !hasIce) {
      contentIssues.warning(
        `interactions › ${interaction.id}`,
        `"${interaction.id}" skates together, but ${mapIssues.file} has no ice, so that step is skipped.`,
      );
    }
  });
  // Spotting an animal the map doesn't show is probably a typo (or a swapped exhibit).
  const shown = new Set(map.animals.map((group) => group.kind));
  content.interactions.forEach((interaction) => {
    const animals = new Set(
      interaction.visits.flat().flatMap((step) => (step.type === 'spot' ? [step.animal] : [])),
    );
    for (const animal of animals) {
      if (shown.has(animal)) continue;
      contentIssues.warning(
        `interactions › ${interaction.id}`,
        `"${interaction.id}" spots the ${ANIMAL_SPECS[animal].name.toLowerCase()}, but ${mapIssues.file} has no ${ANIMAL_SPECS[animal].name.toLowerCase()} in its "animals". Add them there, or spot an animal it has.`,
      );
    }
  });
  // Walking with him needs him here, a walk needs its route on the map, and fireworks
  // need somewhere to go off. The finale's steps are checked like an interaction's.
  const himHere = map.characters.some((character) => character.character === COMPANION_CHARACTER);
  const groups = [
    ...content.interactions.map((interaction) => ({
      where: `interactions › ${interaction.id}`,
      name: `"${interaction.id}"`,
      steps: interaction.visits.flat(),
    })),
    ...(content.finale ? [{ where: 'finale', name: 'The finale', steps: content.finale }] : []),
  ];
  for (const { where, name, steps } of groups) {
    if (!himHere && steps.some((step) => step.type === 'companion' || step.type === 'walk')) {
      contentIssues.warning(
        where,
        `${name} walks with him, but he is not on ${mapIssues.file}, so those steps are skipped.`,
      );
    }
    const routes = new Set(steps.flatMap((step) => (step.type === 'walk' ? [step.route] : [])));
    for (const route of routes) {
      if (Object.hasOwn(map.routes, route)) continue;
      const known = Object.keys(map.routes);
      contentIssues.warning(
        where,
        `${name} walks the route "${route}", but ${mapIssues.file} has no such route ` +
          `(${known.length > 0 ? `it has: ${known.join(', ')}` : 'it has none'}), so that walk is skipped.`,
      );
    }
    if (steps.some((step) => step.type === 'sit') && !Object.hasOwn(map.spots, SIT_HER_SPOT)) {
      contentIssues.warning(
        where,
        `${name} sits them down together, but ${mapIssues.file} has no "${SIT_HER_SPOT}" spot, so they sit wherever she is.`,
      );
    }
    if (
      steps.some((step) => step.type === 'light-the-way') &&
      !map.props.some((prop) => PROP_SPECS[prop.kind].way)
    ) {
      contentIssues.warning(
        where,
        `${name} lights the way on, but ${mapIssues.file} has no lanterns along it (props such as "path-lantern" or "garden-gate"), so only its words show.`,
      );
    }
    if (
      steps.some((step) => step.type === 'fireworks') &&
      !Object.hasOwn(map.spots, FIREWORKS_SPOT)
    ) {
      contentIssues.warning(
        where,
        `${name} has fireworks, but ${mapIssues.file} has no "${FIREWORKS_SPOT}" spot to set them off over, so they go off just above her.`,
      );
    }
  }
  // The ending happens when she reaches him, and its step offers it again afterwards.
  const endingSteps = content.interactions.filter((interaction) =>
    interaction.visits.flat().some((step) => step.type === 'ending'),
  );
  if (content.ending && !himHere) {
    contentIssues.warning(
      'ending',
      `The ending happens when she reaches him, but he is not on ${mapIssues.file}, so it can't begin.`,
    );
  }
  for (const interaction of endingSteps) {
    if (content.ending) continue;
    contentIssues.warning(
      `interactions › ${interaction.id}`,
      `"${interaction.id}" has an "ending" step, but ${contentIssues.file} has no "ending", so that step does nothing.`,
    );
  }
  if (content.ending && endingSteps.length === 0) {
    contentIssues.warning(
      'ending',
      'No interaction has an "ending" step, so once the ending has been seen it can\'t be watched again. Add { "type": "ending" } to his interaction.',
    );
  }
  content.interactions.forEach((interaction) => {
    if (placed.has(interaction.id)) return;
    if (progression && interaction.required) {
      contentIssues.error(
        `interactions › ${interaction.id}`,
        `"${interaction.id}" is required to finish the chapter but is not placed on the map (${mapIssues.file}). Until it is, the game treats it as optional so the way forward never stays closed.`,
      );
    } else {
      contentIssues.warning(
        `interactions › ${interaction.id}`,
        `"${interaction.id}" is not placed on the map (${mapIssues.file}), so it can't be found in the game.`,
      );
    }
  });
}
