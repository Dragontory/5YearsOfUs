/** Facial expressions available for dialogue portraits. */
export const EXPRESSIONS = ['neutral', 'happy', 'blush', 'surprised', 'sad', 'thinking'] as const;

export type Expression = (typeof EXPRESSIONS)[number];

export function isExpression(value: unknown): value is Expression {
  return typeof value === 'string' && (EXPRESSIONS as readonly string[]).includes(value);
}
