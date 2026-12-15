import type { InteractionDefinition } from '../../interactions/types';

/**
 * Test interactions for the development sandbox. Real chapter interactions will come
 * from content JSON (Iteration 5). Anything personal is an [INSERT …] placeholder.
 */
export const SANDBOX_INTERACTIONS = {
  'sandbox-sign': {
    id: 'sandbox-sign',
    icon: 'read',
    // Signs are read from the front.
    from: ['up'],
    variants: [
      [
        {
          type: 'dialogue',
          pages: [
            'SANDBOX: a test area for movement and interactions.',
            'Face something and press E or Space (or the round button on a touch screen) when a bubble appears above it.',
          ],
        },
      ],
    ],
  },
  'sandbox-bush': {
    id: 'sandbox-bush',
    icon: 'inspect',
    // Repeat visits change what happens.
    variants: [
      [
        { type: 'effect', effect: 'shake' },
        { type: 'dialogue', pages: ['The bush rustles.'] },
      ],
      [
        { type: 'effect', effect: 'shake' },
        { type: 'dialogue', pages: ['It rustles again. Still just leaves.'] },
      ],
      [{ type: 'effect', effect: 'shake' }],
    ],
  },
  'sandbox-rock': {
    id: 'sandbox-rock',
    icon: 'inspect',
    variants: [[{ type: 'dialogue', pages: ['A smooth grey rock.'] }]],
  },
  'sandbox-tree': {
    id: 'sandbox-tree',
    icon: 'inspect',
    variants: [[{ type: 'dialogue', pages: ['A tall, leafy tree.'] }]],
  },
  'flower-bed': {
    id: 'flower-bed',
    icon: 'inspect',
    variants: [
      [
        { type: 'effect', effect: 'sparkle' },
        { type: 'dialogue', pages: ['A heart-shaped flower bed.'] },
      ],
      // After the first look: just the sparkle, no dialogue.
      [{ type: 'effect', effect: 'sparkle' }],
    ],
  },
  him: {
    id: 'him',
    icon: 'talk',
    variants: [
      [{ type: 'dialogue', speaker: 'him', pages: ['[INSERT WHAT HE SAYS THE FIRST TIME]'] }],
      [
        {
          type: 'dialogue',
          speaker: 'him',
          pages: ['[INSERT WHAT HE SAYS THE SECOND TIME]', '[INSERT A SECOND PAGE]'],
        },
      ],
      [{ type: 'dialogue', speaker: 'him', pages: ['[INSERT WHAT HE SAYS AFTER THAT]'] }],
    ],
  },
  her: {
    id: 'her',
    icon: 'talk',
    variants: [[{ type: 'dialogue', speaker: 'her', pages: ['[INSERT WHAT SHE SAYS]'] }]],
  },
} as const satisfies Record<string, InteractionDefinition>;

export type SandboxInteractionId = keyof typeof SANDBOX_INTERACTIONS;

export function isSandboxInteractionId(id: string): id is SandboxInteractionId {
  return Object.hasOwn(SANDBOX_INTERACTIONS, id);
}
