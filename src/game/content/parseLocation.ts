import { JOURNEY_VEHICLES } from '../ui/map/journeyPath';
import { EXPRESSIONS } from '../characters/expressions';
import {
  COMPANION_ACTIONS,
  MINIGAMES,
  RALLY_BALLS,
  SKATE_LAPS,
  type DialoguePageDefinition,
  type IndicatorIcon,
  type InteractionAction,
  type InteractionEffect,
} from '../interactions/types';
import { ANIMAL_KINDS, ANIMAL_SPECS } from '../maps/animals';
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
import type { InteractionContent, LocationContent } from './types';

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
] as const;
const INTERACTION_TYPES = ['memory', 'object'] as const;
const ID = /^[a-z0-9][a-z0-9-]*$/;

/** What a parser needs to know about the rest of the game. */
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
  return {
    ...fallback,
    displayName: readText(object, 'displayName', root) ?? fallback.displayName,
    intro,
    interactions,
    ...(journeyOn ? { journeyOn } : {}),
    ...(finale.length > 0 ? { finale } : {}),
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
      const object = readObject(value, context, ['type', 'game', 'balls', 'laps']);
      if (!object) return undefined;
      const game = readChoice(object, 'game', MINIGAMES, context, { required: true });
      if (!game) return undefined;
      // Each game has its own setting; the other is ignored.
      const setting = game === 'tennis' ? 'balls' : 'laps';
      const unused = game === 'tennis' ? 'laps' : 'balls';
      if (object[unused] !== undefined) {
        context.issues.warning(
          at(context, unused).path,
          `"${unused}" is not used by the "${game}" game, so it is ignored.`,
        );
      }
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
