import { EXPRESSIONS, type Expression } from '../characters/expressions';
import type {
  BodyType,
  BottomStyle,
  Build,
  CharacterAppearance,
  CharacterDefinition,
  HairStyle,
  TopStyle,
} from '../characters/types';
import { DEFAULT_CHARACTERS, REQUIRED_CHARACTER_IDS } from '../config/characters';
import { isHexColor } from '../utils/color';
import type { IssueList } from './issues';
import { resolveContentPath } from './paths';
import { at, readChoice, readObject, readText, type JsonObject, type ReadContext } from './read';
import type { CharacterRegistry } from './types';

const BODIES: readonly BodyType[] = ['female', 'male'];
const BUILDS: readonly Build[] = ['regular', 'muscular'];
const HAIR_STYLES: readonly HairStyle[] = ['long', 'bob', 'short', 'fluffy'];
const TOPS: readonly TopStyle[] = ['tee', 'sweater', 'hoodie', 'jacket'];
const BOTTOMS: readonly BottomStyle[] = ['pants', 'skirt', 'shorts', 'joggers', 'jeans'];
const CHARACTER_ID = /^[a-z][a-z0-9-]*$/;

/**
 * Reads `content/characters.json`. Anything missing or invalid falls back to the
 * built-in default for that character (with a reported problem), so the game always
 * has drawable characters.
 */
export function parseCharacters(
  json: unknown,
  issues: IssueList,
  folder: string,
): CharacterRegistry {
  const root = { issues, path: '' };
  const characters: Record<string, CharacterDefinition> = {};
  if (json !== undefined && typeof json === 'object' && json !== null && !Array.isArray(json)) {
    for (const [id, value] of Object.entries(json as JsonObject)) {
      if (id.startsWith('_')) continue;
      if (!CHARACTER_ID.test(id)) {
        issues.error(
          id,
          `Character id "${id}" should be lowercase letters, digits and dashes (it is used in content files to name the speaker).`,
        );
        continue;
      }
      const fallback =
        (Object.hasOwn(DEFAULT_CHARACTERS, id) ? DEFAULT_CHARACTERS[id] : undefined) ??
        DEFAULT_CHARACTERS.her;
      characters[id] = parseCharacter(id, value, at(root, id), fallback, folder);
    }
  } else if (json !== undefined) {
    issues.error('', 'Expected an object with one entry per character ("her", "him", …).');
  }
  for (const id of REQUIRED_CHARACTER_IDS) {
    if (!characters[id]) {
      if (json !== undefined)
        issues.error(id, `Missing the required character "${id}"; using defaults.`);
      characters[id] = DEFAULT_CHARACTERS[id];
    }
  }
  return characters;
}

function parseCharacter(
  id: string,
  value: unknown,
  context: ReadContext,
  fallback: CharacterDefinition,
  folder: string,
): CharacterDefinition {
  const object = readObject(value, context, ['name', 'appearance', 'portraits']);
  if (!object) return { ...fallback, id };
  const name = readText(object, 'name', context) ?? fallback.name;
  const appearance = parseAppearance(
    object.appearance,
    at(context, 'appearance'),
    fallback.appearance,
  );
  const portraits = parsePortraits(object.portraits, at(context, 'portraits'), folder);
  return portraits ? { id, name, appearance, portraits } : { id, name, appearance };
}

function parseAppearance(
  value: unknown,
  context: ReadContext,
  fallback: CharacterAppearance,
): CharacterAppearance {
  if (value === undefined) {
    context.issues.error(context.path, 'Missing "appearance"; using the default look.');
    return fallback;
  }
  const object = readObject(value, context, [
    'body',
    'build',
    'skin',
    'eyes',
    'hair',
    'top',
    'bottom',
    'shoes',
    'skates',
    'bag',
  ]);
  if (!object) return fallback;
  const color = (key: string, source: JsonObject, ctx: ReadContext, defaultValue: string): string =>
    readColor(source, key, ctx) ?? defaultValue;
  const styled = <S extends string>(
    key: 'hair' | 'top' | 'bottom',
    styles: readonly S[],
    defaults: { readonly style: S; readonly color: string },
    extraKeys: readonly string[] = [],
  ): { part: JsonObject | undefined; style: S; color: string } => {
    const here = at(context, key);
    const part = readObject(object[key] ?? {}, here, ['style', 'color', ...extraKeys]);
    if (!part) return { part, ...defaults };
    if (object[key] === undefined)
      here.issues.error(here.path, `Missing "${key}"; using the default.`);
    return {
      part,
      style: readChoice(part, 'style', styles, here) ?? defaults.style,
      color: color('color', part, here, defaults.color),
    };
  };
  const body = readChoice(object, 'body', BODIES, context, { required: true }) ?? fallback.body;
  const build = readChoice(object, 'build', BUILDS, context) ?? 'regular';
  if (build === 'muscular' && body !== 'male') {
    context.issues.warning(
      at(context, 'build').path,
      'The muscular build is drawn for the male body only; this character is drawn as usual.',
    );
  }
  // Read in file order, so problems are listed in the order they appear.
  const skin = color('skin', object, context, fallback.skin);
  const eyes = color('eyes', object, context, fallback.eyes);
  const hair = styled('hair', HAIR_STYLES, fallback.hair);
  const top = styled('top', TOPS, fallback.top, ['inner']);
  const inner =
    top.part?.inner !== undefined ? readColor(top.part, 'inner', at(context, 'top')) : undefined;
  const bottom = styled('bottom', BOTTOMS, fallback.bottom);
  const shoes = color('shoes', object, context, fallback.shoes);
  // Optional: without a valid color, the skates suit the body (characters/palette.ts).
  const skates = object.skates !== undefined ? readColor(object, 'skates', context) : undefined;
  // Optional: a backpack in this color.
  const bag = object.bag !== undefined ? readColor(object, 'bag', context) : undefined;
  return {
    body,
    build,
    skin,
    eyes,
    hair: { style: hair.style, color: hair.color },
    top: inner
      ? { style: top.style, color: top.color, inner }
      : { style: top.style, color: top.color },
    bottom: { style: bottom.style, color: bottom.color },
    shoes,
    ...(skates !== undefined ? { skates } : {}),
    ...(bag !== undefined ? { bag } : {}),
  };
}

function readColor(object: JsonObject, key: string, context: ReadContext): string | undefined {
  const value = readText(object, key, context);
  if (value === undefined) return undefined;
  if (!isHexColor(value.trim())) {
    context.issues.error(
      at(context, key).path,
      `"${value}" is not a color. Use a hex color like "#e98ea4".`,
    );
    return undefined;
  }
  return value.trim();
}

function parsePortraits(
  value: unknown,
  context: ReadContext,
  folder: string,
): Partial<Record<Expression, string>> | undefined {
  if (value === undefined) return undefined;
  const object = readObject(value, context, EXPRESSIONS);
  if (!object) return undefined;
  const portraits: Partial<Record<Expression, string>> = {};
  for (const expression of EXPRESSIONS) {
    const src = readText(object, expression, context, { required: false });
    if (src === undefined) continue;
    const resolved = resolveContentPath(src, folder);
    if (resolved.ok) portraits[expression] = resolved.path;
    else context.issues.error(at(context, expression).path, resolved.reason);
  }
  return Object.keys(portraits).length > 0 ? portraits : undefined;
}
