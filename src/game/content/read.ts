import type { IssueList } from './issues';

/**
 * Small helpers for reading untrusted JSON into typed data. Every reader reports what
 * is wrong (with the path inside the file) and returns a usable value or `undefined`,
 * so one mistake never stops the rest of the content from loading.
 */

export type JsonObject = Readonly<Record<string, unknown>>;

export interface ReadContext {
  readonly issues: IssueList;
  /** Path of the value being read, e.g. "interactions[2]". */
  readonly path: string;
}

export function at(context: ReadContext, key: string | number): ReadContext {
  const path =
    typeof key === 'number'
      ? `${context.path}[${key}]`
      : context.path
        ? `${context.path}.${key}`
        : key;
  return { issues: context.issues, path };
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Plain-language description of a JSON value, for messages. */
export function describe(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'a list';
  switch (typeof value) {
    case 'string':
      return value.trim() === '' ? 'empty text' : 'text';
    case 'number':
      return 'a number';
    case 'boolean':
      return value ? 'true' : 'false';
    case 'object':
      return 'an object';
    default:
      return 'nothing';
  }
}

/** A JSON value as it would be written in the file, for messages. */
export function show(value: unknown): string {
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? 'nothing');
}

/** Parses JSON text, reporting syntax errors in plain language. */
export function parseJson(text: string, issues: IssueList): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    issues.error(
      '',
      `This file is not valid JSON (${detail}). Look for a missing or extra comma, a ` +
        'missing quote, or a missing bracket near that spot.',
    );
    return undefined;
  }
}

/**
 * Checks that a value is an object. Unknown keys are reported as warnings with a
 * suggestion, because they are usually typos ("captoin") that would be silently ignored.
 */
export function readObject(
  value: unknown,
  context: ReadContext,
  knownKeys: readonly string[],
  what = 'an object',
): JsonObject | undefined {
  if (!isObject(value)) {
    context.issues.error(context.path, `Expected ${what}, found ${describe(value)}.`);
    return undefined;
  }
  for (const key of Object.keys(value)) {
    // Keys starting with "_" are notes for whoever edits the file (JSON has no comments).
    if (!knownKeys.includes(key) && !key.startsWith('_')) {
      const suggestion = closest(key, knownKeys);
      context.issues.warning(
        at(context, key).path,
        `Unknown field "${key}" is ignored.` + (suggestion ? ` Did you mean "${suggestion}"?` : ''),
      );
    }
  }
  return value;
}

interface TextOptions {
  /** Report a missing value as an error (default) or stay silent. */
  readonly required?: boolean;
  /** Allow "" (default false: empty text is reported). */
  readonly allowEmpty?: boolean;
}

export function readText(
  object: JsonObject,
  key: string,
  context: ReadContext,
  options: TextOptions = {},
): string | undefined {
  const { required = true, allowEmpty = false } = options;
  const value = object[key];
  const here = at(context, key);
  if (value === undefined) {
    if (required) here.issues.error(here.path, `Missing "${key}".`);
    return undefined;
  }
  if (typeof value !== 'string') {
    here.issues.error(here.path, `Expected text in quotes, found ${describe(value)}.`);
    return undefined;
  }
  if (!allowEmpty && value.trim() === '') {
    here.issues.warning(here.path, `"${key}" is empty.`);
    return required ? value : undefined;
  }
  return value;
}

export function readChoice<T extends string>(
  object: JsonObject,
  key: string,
  choices: readonly T[],
  context: ReadContext,
  options: { readonly required?: boolean } = {},
): T | undefined {
  const value = object[key];
  const here = at(context, key);
  if (value === undefined) {
    if (options.required) here.issues.error(here.path, `Missing "${key}".`);
    return undefined;
  }
  if (typeof value === 'string' && (choices as readonly string[]).includes(value)) {
    return value as T;
  }
  const suggestion = typeof value === 'string' ? closest(value, choices) : undefined;
  here.issues.error(
    here.path,
    `"${show(value)}" is not one of: ${choices.join(', ')}.` +
      (suggestion ? ` Did you mean "${suggestion}"?` : ''),
  );
  return undefined;
}

export function readInteger(
  object: JsonObject,
  key: string,
  context: ReadContext,
  range: { readonly min?: number; readonly max?: number; readonly required?: boolean } = {},
): number | undefined {
  const value = object[key];
  const here = at(context, key);
  if (value === undefined) {
    if (range.required ?? true) here.issues.error(here.path, `Missing "${key}".`);
    return undefined;
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    here.issues.error(here.path, `Expected a whole number, found ${describe(value)}.`);
    return undefined;
  }
  if (
    (range.min !== undefined && value < range.min) ||
    (range.max !== undefined && value > range.max)
  ) {
    here.issues.error(
      here.path,
      `${value} is out of range (${range.min ?? '…'} to ${range.max ?? '…'}).`,
    );
    return undefined;
  }
  return value;
}

export function readBoolean(
  object: JsonObject,
  key: string,
  context: ReadContext,
): boolean | undefined {
  const value = object[key];
  if (value === undefined) return undefined;
  if (typeof value === 'boolean') return value;
  const here = at(context, key);
  here.issues.error(
    here.path,
    `Expected true or false (without quotes), found ${describe(value)}.`,
  );
  return undefined;
}

/** Reads a list, returning each element with its own context. */
export function readList(
  object: JsonObject,
  key: string,
  context: ReadContext,
  options: { readonly required?: boolean; readonly allowEmpty?: boolean } = {},
): { value: unknown; context: ReadContext }[] | undefined {
  const { required = true, allowEmpty = false } = options;
  const value = object[key];
  const here = at(context, key);
  if (value === undefined) {
    if (required) here.issues.error(here.path, `Missing "${key}".`);
    return undefined;
  }
  if (!Array.isArray(value)) {
    here.issues.error(here.path, `Expected a list in [square brackets], found ${describe(value)}.`);
    return undefined;
  }
  if (value.length === 0 && !allowEmpty) {
    here.issues.warning(here.path, `"${key}" is an empty list.`);
  }
  return value.map((element: unknown, index) => ({ value: element, context: at(here, index) }));
}

/** Closest candidate within a small edit distance, for "did you mean" hints. */
export function closest(input: string, candidates: readonly string[]): string | undefined {
  let best: string | undefined;
  let bestDistance = Math.max(2, Math.floor(input.length / 3)) + 1;
  for (const candidate of candidates) {
    const distance = editDistance(input.toLowerCase(), candidate.toLowerCase());
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best === input ? undefined : best;
}

export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, substitution));
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}
