import { JOURNEY_VEHICLES } from '../ui/map/journeyPath';
import { EXPRESSIONS } from '../characters/expressions';
import {
  COMPANION_ACTIONS,
  GALLERY_PHOTOS,
  MINIGAMES,
  RALLY_BALLS,
  SKATE_LAPS,
  type DialoguePageDefinition,
  type MealChoice,
  type MealCourse,
  type MinigameId,
  type IndicatorIcon,
  type InteractionAction,
  type InteractionEffect,
} from '../interactions/types';
import { ANIMAL_KINDS, ANIMAL_SPECS } from '../maps/animals';
import { DISH_KINDS, DISH_NAMES, MEAL_CHOICES, MEAL_COURSES } from '../minigames/meal/dishes';
import type { PhotoItem } from '../ui/photos';
import type { IssueList } from './issues';
import { resolveContentPath } from './paths';
import {
  at,
  closest,
  isObject,
  readBoolean,
  readChoice,
  readInteger,
  readList,
  readObject,
  readText,
  type ReadContext,
} from './read';
import type { DialogueAction, EndingContent, InteractionContent, LocationContent } from './types';

const ICONS: readonly IndicatorIcon[] = ['talk', 'read', 'inspect', 'memory'];
const EFFECTS: readonly InteractionEffect[] = ['shake', 'sparkle'];
const STEP_TYPES = [
  'dialogue',
  'photos',
  'effect',
  'minigame',
  'companion',
  'walk',
  'spot',
  'fireworks',
  'sit',
  'gallery',
  'light-the-way',
  'memories',
  'ending',
  'secret-ending',
  'telescope',
] as const;
const INTERACTION_TYPES = ['memory', 'object'] as const;
const ID = /^[a-z0-9][a-z0-9-]*$/;

/** What a parser needs to know about the rest of the game. */
/** A memory's hint shares the lines under the area map with the direction: keep it short. */
export const HINT_MAX_LENGTH = 90;

export interface ContentScope {
  /** Folder of the file being read, inside public/ (paths are relative to it). */
  readonly folder: string;
  /** Character ids, to catch speaker typos. */
  readonly characterIds: readonly string[];
}

/**
 * Reads a location's content.json. Invalid interactions or steps are left out (and
 * reported), so one mistake never breaks a whole chapter.
 */
export function parseLocation(
  json: unknown,
  issues: IssueList,
  scope: ContentScope,
  expected: { readonly id: string; readonly chapter?: number },
): LocationContent {
  const root = { issues, path: '' };
  const fallback: LocationContent = {
    id: expected.id,
    ...(expected.chapter !== undefined ? { chapter: expected.chapter } : {}),
    displayName: `[INSERT NAME OF ${expected.id.toUpperCase()}]`,
    intro: [],
    interactions: [],
  };
  // undefined: the file could not be read, which has already been reported.
  if (json === undefined) return fallback;
  const object = readObject(json, root, [
    'id',
    'chapter',
    'displayName',
    'intro',
    'interactions',
    'journeyOn',
    'finale',
    'ending',
  ]);
  if (!object) return fallback;

  const id = readText(object, 'id', root);
  if (id !== undefined && id !== expected.id) {
    issues.error('id', `This file belongs to "${expected.id}", but its id says "${id}".`);
  }
  if (expected.chapter !== undefined) {
    const chapter = readInteger(object, 'chapter', root, { min: 1, max: 11 });
    if (chapter !== undefined && chapter !== expected.chapter) {
      issues.error('chapter', `This is chapter ${expected.chapter}; the file says ${chapter}.`);
    }
  } else if (object.chapter !== undefined) {
    issues.warning('chapter', 'This location is not a chapter; "chapter" is ignored.');
  }

  const intro =
    object.intro === undefined ? [] : parsePages(object.intro, at(root, 'intro'), scope);
  const interactions: InteractionContent[] = [];
  const seen = new Set<string>();
  for (const item of readList(object, 'interactions', root, { allowEmpty: true }) ?? []) {
    const interaction = parseInteraction(item.value, item.context, scope);
    if (!interaction) continue;
    if (seen.has(interaction.id)) {
      issues.error(
        item.context.path,
        `Duplicate interaction id "${interaction.id}"; this one is skipped.`,
      );
      continue;
    }
    seen.add(interaction.id);
    interactions.push(interaction);
  }

  const journeyOn = readChoice(object, 'journeyOn', JOURNEY_VEHICLES, root);
  const finale =
    object.finale === undefined
      ? []
      : parseSteps(object.finale, at(root, 'finale'), scope, undefined);
  const ending =
    object.ending === undefined ? undefined : parseEnding(object.ending, at(root, 'ending'), scope);
  return {
    ...fallback,
    displayName: readText(object, 'displayName', root) ?? fallback.displayName,
    intro,
    interactions,
    ...(journeyOn ? { journeyOn } : {}),
    ...(finale.length > 0 ? { finale } : {}),
    ...(ending ? { ending } : {}),
  };
}

/**
 * The ending's words: what they say when they meet (required), while they look at the
 * stars together, and after the card. Each is like a dialogue step without its type.
 */
function parseEnding(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
): EndingContent | undefined {
  const object = readObject(value, context, ['conversation', 'together', 'afterwards']);
  if (!object) return undefined;
  const words = (key: string, required: boolean): DialogueAction | undefined => {
    const here = at(context, key);
    if (object[key] === undefined) {
      if (required) here.issues.error(here.path, `The ending needs "${key}": what they say.`);
      return undefined;
    }
    const part = readObject(object[key], here, ['speaker', 'expression', 'pages']);
    if (!part) return undefined;
    const speaker = readSpeaker(part, here, scope);
    const expression = readChoice(part, 'expression', EXPRESSIONS, here);
    const pages = parsePages(part.pages, at(here, 'pages'), scope);
    if (pages.length === 0) {
      here.issues.error(here.path, 'These words have no pages, so they are left out.');
      return undefined;
    }
    return {
      type: 'dialogue',
      ...(speaker !== undefined ? { speaker } : {}),
      ...(expression ? { expression } : {}),
      pages,
    };
  };
  const conversation = words('conversation', true);
  const together = words('together', false);
  const afterwards = words('afterwards', false);
  return {
    ...(conversation ? { conversation } : {}),
    ...(together ? { together } : {}),
    ...(afterwards ? { afterwards } : {}),
  };
}

function parseInteraction(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
): InteractionContent | undefined {
  const object = readObject(value, context, [
    'id',
    'type',
    'required',
    'title',
    'date',
    'hint',
    'icon',
    'steps',
    'visits',
  ]);
  if (!object) return undefined;
  const id = readText(object, 'id', context);
  if (id === undefined) return undefined;
  if (!ID.test(id)) {
    context.issues.error(
      at(context, 'id').path,
      `Id "${id}" should use lowercase letters, digits and dashes (like "tennis-racket").`,
    );
    return undefined;
  }
  const type = readChoice(object, 'type', INTERACTION_TYPES, context) ?? 'object';
  const isMemory = type === 'memory';
  let title = readText(object, 'title', context, { required: false });
  const date = readText(object, 'date', context, { required: false });
  const hint = readText(object, 'hint', context, { required: false });
  if (isMemory && title === undefined) {
    context.issues.warning(at(context, 'title').path, `Memory "${id}" has no title.`);
    title = '[INSERT MEMORY TITLE]';
  }
  if (!isMemory && (title !== undefined || date !== undefined)) {
    context.issues.warning(
      context.path,
      `"title" and "date" are only used when "type" is "memory".`,
    );
  }
  if (!isMemory && hint !== undefined) {
    context.issues.warning(at(context, 'hint').path, `"hint" is only used for memories.`);
  } else if (hint !== undefined && hint.trim().length > HINT_MAX_LENGTH) {
    context.issues.warning(
      at(context, 'hint').path,
      `This hint is ${hint.trim().length} characters: under the map it has room for about ${HINT_MAX_LENGTH}.`,
    );
  }
  const icon = readChoice(object, 'icon', ICONS, context);
  const required = readBoolean(object, 'required', context) ?? isMemory;

  let visitSources: { value: unknown; context: ReadContext }[];
  if (object.steps !== undefined && object.visits !== undefined) {
    context.issues.error(
      context.path,
      'Use either "steps" or "visits", not both; "visits" is ignored.',
    );
  }
  if (object.steps !== undefined) {
    visitSources = [{ value: object.steps, context: at(context, 'steps') }];
  } else if (object.visits !== undefined) {
    visitSources = readList(object, 'visits', context) ?? [];
  } else {
    context.issues.error(context.path, `Interaction "${id}" needs "steps" (what happens).`);
    return undefined;
  }

  const memory = isMemory ? { title, date } : undefined;
  const visits = visitSources
    .map(({ value: steps, context: here }) => parseSteps(steps, here, scope, memory))
    .filter((steps) => steps.length > 0);
  if (visits.length === 0) {
    context.issues.error(
      context.path,
      `Interaction "${id}" has no usable steps, so it is skipped.`,
    );
    return undefined;
  }

  return {
    id,
    type,
    required,
    ...(title !== undefined && isMemory ? { title } : {}),
    ...(date !== undefined && isMemory ? { date } : {}),
    ...(hint !== undefined && hint.trim() !== '' && isMemory ? { hint } : {}),
    ...(icon ? { icon } : {}),
    visits,
  };
}

function parseSteps(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
  memory: { readonly title?: string; readonly date?: string } | undefined,
): InteractionAction[] {
  if (!Array.isArray(value)) {
    context.issues.error(context.path, 'Expected a list of steps in [square brackets].');
    return [];
  }
  return value.flatMap((step: unknown, index): InteractionAction[] => {
    const parsed = parseStep(step, at(context, index), scope, memory);
    return parsed ? [parsed] : [];
  });
}

function parseStep(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
  memory: { readonly title?: string; readonly date?: string } | undefined,
): InteractionAction | undefined {
  if (!isObject(value)) {
    context.issues.error(context.path, 'Expected a step like { "type": "dialogue", … }.');
    return undefined;
  }
  const type = readChoice(value, 'type', STEP_TYPES, context, { required: true });
  switch (type) {
    case 'dialogue': {
      const object = readObject(value, context, ['type', 'speaker', 'expression', 'pages']);
      if (!object) return undefined;
      const speaker = readSpeaker(object, context, scope);
      const expression = readChoice(object, 'expression', EXPRESSIONS, context);
      const pages = parsePages(object.pages, at(context, 'pages'), scope);
      if (pages.length === 0) {
        context.issues.error(context.path, 'This dialogue has no pages, so it is skipped.');
        return undefined;
      }
      return {
        type,
        ...(speaker !== undefined ? { speaker } : {}),
        ...(expression ? { expression } : {}),
        pages,
      };
    }
    case 'photos': {
      const object = readObject(value, context, ['type', 'title', 'date', 'photos']);
      if (!object) return undefined;
      const photos = (readList(object, 'photos', context) ?? []).flatMap((item) => {
        const photo = parsePhoto(item.value, item.context, scope);
        return photo ? [photo] : [];
      });
      if (photos.length === 0) {
        context.issues.error(context.path, 'This photo step has no photos, so it is skipped.');
        return undefined;
      }
      // A memory's photos are titled after the memory unless they say otherwise.
      const title = readText(object, 'title', context, { required: false }) ?? memory?.title;
      const date = readText(object, 'date', context, { required: false }) ?? memory?.date;
      return {
        type,
        ...(title !== undefined ? { title } : {}),
        ...(date !== undefined ? { date } : {}),
        photos,
      };
    }
    case 'effect': {
      const object = readObject(value, context, ['type', 'effect']);
      if (!object) return undefined;
      const effect = readChoice(object, 'effect', EFFECTS, context, { required: true });
      return effect ? { type, effect } : undefined;
    }
    case 'minigame': {
      const object = readObject(value, context, ['type', 'game', ...MINIGAME_KEYS]);
      if (!object) return undefined;
      const game = readChoice(object, 'game', MINIGAMES, context, { required: true });
      if (!game) return undefined;
      // Each game has its own settings; the others' are ignored.
      for (const key of MINIGAME_KEYS) {
        if (object[key] === undefined || MINIGAME_SETTINGS[game].includes(key)) continue;
        context.issues.warning(
          at(context, key).path,
          `"${key}" is not used by the "${game}" game, so it is ignored.`,
        );
      }
      if (game === 'meal') {
        const courses = parseCourses(object, context);
        if (courses.length === 0) {
          context.issues.error(
            context.path,
            'The meal game needs "courses" to choose from, so it is skipped.',
          );
          return undefined;
        }
        const title = readText(object, 'title', context, { required: false });
        return { type, game, ...(title !== undefined ? { title } : {}), courses };
      }
      const setting = game === 'tennis' ? 'balls' : 'laps';
      const limits = game === 'tennis' ? RALLY_BALLS : SKATE_LAPS;
      const count = readInteger(object, setting, context, {
        required: false,
        min: limits.min,
        max: limits.max,
      });
      return { type, game, ...(count !== undefined ? { [setting]: count } : {}) };
    }
    case 'companion': {
      const object = readObject(value, context, ['type', 'action']);
      if (!object) return undefined;
      const action = readChoice(object, 'action', COMPANION_ACTIONS, context, { required: true });
      return action ? { type, action } : undefined;
    }
    case 'walk': {
      const object = readObject(value, context, [
        'type',
        'route',
        'speaker',
        'expression',
        'pages',
      ]);
      if (!object) return undefined;
      const route = readText(object, 'route', context);
      const speaker = readSpeaker(object, context, scope);
      const expression = readChoice(object, 'expression', EXPRESSIONS, context);
      const pages = parsePages(object.pages, at(context, 'pages'), scope);
      if (route === undefined) return undefined;
      if (pages.length === 0) {
        context.issues.error(context.path, 'This walk has no pages, so it is skipped.');
        return undefined;
      }
      return {
        type,
        route,
        ...(speaker !== undefined ? { speaker } : {}),
        ...(expression ? { expression } : {}),
        pages,
      };
    }
    case 'spot': {
      const object = readObject(value, context, ['type', 'animal', 'name']);
      if (!object) return undefined;
      const animal = readChoice(object, 'animal', ANIMAL_KINDS, context, { required: true });
      const name = readText(object, 'name', context, { required: false });
      if (!animal) return undefined;
      return { type, animal, name: name?.trim() || ANIMAL_SPECS[animal].plural };
    }
    case 'gallery': {
      const object = readObject(value, context, ['type', 'title', 'photos']);
      if (!object) return undefined;
      const photos = (readList(object, 'photos', context) ?? []).flatMap((item) => {
        const photo = parsePhoto(item.value, item.context, scope);
        return photo ? [photo] : [];
      });
      if (photos.length === 0) {
        context.issues.error(context.path, 'This gallery has no photos, so it is skipped.');
        return undefined;
      }
      if (photos.length > GALLERY_PHOTOS) {
        context.issues.warning(
          at(context, 'photos').path,
          `A gallery shows up to ${GALLERY_PHOTOS} photos; the other ${photos.length - GALLERY_PHOTOS} are left out. Put them in a second gallery, or in a photos step.`,
        );
      }
      const title = readText(object, 'title', context, { required: false }) ?? memory?.title;
      return {
        type,
        ...(title !== undefined ? { title } : {}),
        photos: photos.slice(0, GALLERY_PHOTOS),
      };
    }
    case 'memories': {
      const object = readObject(value, context, ['type', 'chapter', 'title']);
      if (!object) return undefined;
      const chapter = readInteger(object, 'chapter', context, { min: 1, max: 10 });
      const title = readText(object, 'title', context, { required: false });
      if (chapter === undefined) return undefined;
      return { type, chapter, ...(title !== undefined ? { title } : {}) };
    }
    case 'ending':
    case 'secret-ending': {
      const object = readObject(value, context, ['type']);
      return object ? { type } : undefined;
    }
    case 'telescope': {
      const object = readObject(value, context, ['type', 'caption']);
      if (!object) return undefined;
      const caption = readText(object, 'caption', context, { required: false });
      return { type, ...(caption !== undefined ? { caption } : {}) };
    }
    case 'light-the-way':
    case 'fireworks':
    case 'sit': {
      const object = readObject(value, context, ['type', 'speaker', 'expression', 'pages']);
      if (!object) return undefined;
      const speaker = readSpeaker(object, context, scope);
      const expression = readChoice(object, 'expression', EXPRESSIONS, context);
      // Words are optional: the show (or the view) can play on its own.
      const pages =
        object.pages === undefined ? [] : parsePages(object.pages, at(context, 'pages'), scope);
      return {
        type,
        ...(speaker !== undefined ? { speaker } : {}),
        ...(expression ? { expression } : {}),
        pages,
      };
    }
    default:
      return undefined;
  }
}

/** Settings a minigame step may have, and which game uses each. */
const MINIGAME_KEYS = ['balls', 'laps', 'title', 'courses'] as const;
const MINIGAME_SETTINGS: Readonly<Record<MinigameId, readonly string[]>> = {
  tennis: ['balls'],
  'skate-together': ['laps'],
  meal: ['title', 'courses'],
};

/** The meal game's courses: each a name and 2–4 dishes, each a dish with a name. */
function parseCourses(
  object: Readonly<Record<string, unknown>>,
  context: ReadContext,
): MealCourse[] {
  if (object.courses === undefined) return [];
  const items = readList(object, 'courses', context) ?? [];
  if (items.length > MEAL_COURSES.max) {
    context.issues.warning(
      at(context, 'courses').path,
      `The meal game has up to ${MEAL_COURSES.max} courses; the rest are left out.`,
    );
  }
  return items.slice(0, MEAL_COURSES.max).flatMap((item): MealCourse[] => {
    const course = readObject(item.value, item.context, ['name', 'choices'], 'a course');
    if (!course) return [];
    const name = readText(course, 'name', item.context) ?? '';
    const choices = (readList(course, 'choices', item.context) ?? []).flatMap(
      (entry): MealChoice[] => {
        const choice = readObject(entry.value, entry.context, ['dish', 'name', 'says'], 'a dish');
        if (!choice) return [];
        const dish = readChoice(choice, 'dish', DISH_KINDS, entry.context, { required: true });
        if (!dish) return [];
        const label = readText(choice, 'name', entry.context, { required: false });
        const says = readText(choice, 'says', entry.context, { required: false });
        return [
          {
            dish,
            name: label?.trim() || DISH_NAMES[dish],
            ...(says !== undefined && says.trim() !== '' ? { says } : {}),
          },
        ];
      },
    );
    if (choices.length < MEAL_CHOICES.min) {
      item.context.issues.warning(
        item.context.path,
        `A course needs at least ${MEAL_CHOICES.min} dishes to choose from, so "${name}" is left out.`,
      );
      return [];
    }
    if (choices.length > MEAL_CHOICES.max) {
      item.context.issues.warning(
        at(item.context, 'choices').path,
        `A course shows up to ${MEAL_CHOICES.max} dishes; the rest are left out.`,
      );
    }
    return [{ name, choices: choices.slice(0, MEAL_CHOICES.max) }];
  });
}

/** Pages are text, or { "speaker", "expression", "text" } for conversations. */
export function parsePages(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
): (string | DialoguePageDefinition)[] {
  if (!Array.isArray(value)) {
    context.issues.error(
      context.path,
      'Expected a list of pages in [square brackets], e.g. ["First page", "Second page"].',
    );
    return [];
  }
  return value.flatMap((page: unknown, index): (string | DialoguePageDefinition)[] => {
    const here = at(context, index);
    if (typeof page === 'string') {
      if (page.trim() === '') {
        here.issues.warning(here.path, 'Empty page is skipped.');
        return [];
      }
      return [page];
    }
    const object = readObject(
      page,
      here,
      ['text', 'speaker', 'expression'],
      'text or { "text": … }',
    );
    if (!object) return [];
    const text = readText(object, 'text', here);
    if (text === undefined || text.trim() === '') return [];
    const speaker = readSpeaker(object, here, scope);
    const expression = readChoice(object, 'expression', EXPRESSIONS, here);
    return [
      {
        text,
        ...(speaker !== undefined ? { speaker } : {}),
        ...(expression ? { expression } : {}),
      },
    ];
  });
}

/**
 * A speaker is a character id or any display name. A lowercase name close to a
 * character id is probably a typo ("hm" for "him"), so it gets a hint.
 */
function readSpeaker(
  object: Readonly<Record<string, unknown>>,
  context: ReadContext,
  scope: ContentScope,
): string | undefined {
  const speaker = readText(object, 'speaker', context, { required: false });
  if (speaker === undefined || scope.characterIds.includes(speaker)) return speaker;
  if (/^[a-z0-9-]+$/.test(speaker)) {
    const suggestion = closest(speaker, scope.characterIds);
    if (suggestion) {
      context.issues.warning(
        at(context, 'speaker').path,
        `"${speaker}" is not a character id, so it is shown as a plain name. Did you mean "${suggestion}"?`,
      );
    }
  }
  return speaker;
}

export function parsePhoto(
  value: unknown,
  context: ReadContext,
  scope: ContentScope,
): PhotoItem | undefined {
  const object = readObject(value, context, ['src', 'caption', 'alt'], 'a photo like { "src": … }');
  if (!object) return undefined;
  const src = readText(object, 'src', context) ?? '[INSERT PHOTO]';
  const resolved = resolveContentPath(src, scope.folder);
  if (!resolved.ok) context.issues.error(at(context, 'src').path, resolved.reason);
  const caption = readText(object, 'caption', context, { required: false });
  const alt = readText(object, 'alt', context, { required: false });
  return {
    src: resolved.ok ? resolved.path : '[INSERT PHOTO]',
    ...(caption !== undefined ? { caption } : {}),
    ...(alt !== undefined ? { alt } : {}),
  };
}
