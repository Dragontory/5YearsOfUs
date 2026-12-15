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
  'memory-board': {
    id: 'memory-board',
    icon: 'memory',
    from: ['up'],
    // Example of a memory with photos. The three sample pictures are generic test
    // images; the last two show what an unfinished or missing photo looks like.
    variants: [
      [
        { type: 'dialogue', pages: ['A little board covered in photos.'] },
        {
          type: 'photos',
          title: '[INSERT MEMORY TITLE]',
          date: '[INSERT DATE]',
          photos: [
            {
              src: 'content/examples/photos/sample-landscape.jpg',
              caption: 'SAMPLE: a landscape photo. [INSERT CAPTION]',
            },
            {
              src: 'content/examples/photos/sample-portrait.jpg',
              caption: 'SAMPLE: a portrait photo, shown just as tall.',
            },
            {
              src: 'content/examples/photos/sample-panorama.jpg',
              caption: 'SAMPLE: a wide panorama.',
            },
            {
              src: '[INSERT PHOTO]',
              caption: 'A photo that has not been added yet shows this card.',
            },
            {
              src: 'content/examples/photos/not-added-yet.jpg',
              caption: 'So does a photo whose file is missing.',
            },
          ],
        },
        {
          type: 'dialogue',
          speaker: 'her',
          expression: 'happy',
          pages: ['[INSERT WHAT SHE THINKS ABOUT THESE PHOTOS]'],
        },
      ],
    ],
  },
  him: {
    id: 'him',
    icon: 'talk',
    variants: [
      // A conversation: pages can switch speaker and expression.
      [
        {
          type: 'dialogue',
          speaker: 'him',
          expression: 'happy',
          pages: [
            '[INSERT WHAT HE SAYS THE FIRST TIME]',
            { speaker: 'her', expression: 'surprised', text: '[INSERT HER REPLY]' },
            { speaker: 'him', expression: 'blush', text: '[INSERT HIS ANSWER]' },
          ],
        },
      ],
      [
        {
          type: 'dialogue',
          speaker: 'him',
          expression: 'thinking',
          pages: [
            '[INSERT A LONGER MESSAGE FROM HIM] This placeholder is deliberately long, to show ' +
              'that text which does not fit in the box simply continues on the next page. ' +
              'Write dialogue naturally, without counting characters or splitting it by ' +
              'hand: the game finds good places to break it.',
          ],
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
