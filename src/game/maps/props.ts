import { TextureKeys } from '../art/textureKeys';

/** Kinds of props a map can place. Each has art, a collision box and a shadow. */
export const PROP_KINDS = ['tree', 'bush', 'rock', 'fence', 'sign', 'board'] as const;

export type PropKind = (typeof PROP_KINDS)[number];

export interface PropSpec {
  readonly texture: string;
  /** Collision box at the prop's base, in pixels. */
  readonly body: { readonly width: number; readonly height: number };
  readonly shadow?: string;
  /** Tall enough to hide a character standing behind it (fades when that happens). */
  readonly tall?: boolean;
}

export const PROP_SPECS: Readonly<Record<PropKind, PropSpec>> = {
  tree: {
    texture: TextureKeys.Tree,
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  },
  bush: {
    texture: TextureKeys.Bush,
    body: { width: 14, height: 7 },
    shadow: TextureKeys.ShadowSmall,
  },
  rock: {
    texture: TextureKeys.Rock,
    body: { width: 14, height: 6 },
    shadow: TextureKeys.ShadowSmall,
  },
  fence: { texture: TextureKeys.Fence, body: { width: 16, height: 5 } },
  sign: {
    texture: TextureKeys.Sign,
    body: { width: 8, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
  board: {
    texture: TextureKeys.MemoryBoard,
    body: { width: 12, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
};
