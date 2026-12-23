import { PixelBuffer } from './pixelBuffer';
import { parsePixelGrid, type Palette } from './pixelGrid';

/** Shared UI palette: warm cream panels with rose frames and plum ink. */
export const UI_COLORS = {
  outline: '#22161f',
  frame: '#a8667a',
  frameLight: '#d79aaa',
  rim: '#f6d9cc',
  paper: '#fff6ec',
  ink: '#3b2c3e',
  plate: '#c97b90',
  plateLight: '#e6a2b4',
  plateText: '#fff6ec',
  /** Marks something finished, e.g. a completed chapter's heart counter. */
  gold: '#ffe08a',
} as const;

function grid(rows: readonly string[], palette: Palette): PixelBuffer {
  const parsed = parsePixelGrid(rows, palette);
  const art = new PixelBuffer(parsed.width, parsed.height);
  art.stamp(parsed, 0, 0);
  return art;
}

/**
 * 12×12 nine-slice panel (4 px border) for dialogue boxes and cards: an outlined rose
 * frame with a light inner rim around cream paper.
 */
export function paintPanel(): PixelBuffer {
  return grid(
    [
      '..oooooooo..',
      '.offffffffo.',
      'offFFFFFFffo',
      'ofFrrrrrrFfo',
      'ofFrpppprFfo',
      'ofFrpppprFfo',
      'ofFrpppprFfo',
      'ofFrpppprFfo',
      'ofFrrrrrrFfo',
      'offFFFFFFffo',
      '.offffffffo.',
      '..oooooooo..',
    ],
    {
      o: UI_COLORS.outline,
      f: UI_COLORS.frame,
      F: UI_COLORS.frameLight,
      r: UI_COLORS.rim,
      p: UI_COLORS.paper,
    },
  );
}

/**
 * 18×18 nine-slice frame for the anniversary card (6 px border): an outlined rose frame,
 * a gold line inside it and a light rim around the paper.
 */
export function paintCardFrame(): PixelBuffer {
  const edge = 'ofFgr' + 'p'.repeat(8) + 'rgFfo';
  const rim = 'ofFg' + 'r'.repeat(10) + 'gFfo';
  const gold = 'ofF' + 'g'.repeat(12) + 'Ffo';
  const light = 'off' + 'F'.repeat(12) + 'ffo';
  const top = ['..' + 'o'.repeat(14) + '..', '.o' + 'f'.repeat(14) + 'o.', light, gold, rim];
  return grid([...top, ...Array.from({ length: 8 }, () => edge), ...[...top].reverse()], {
    o: UI_COLORS.outline,
    f: UI_COLORS.frame,
    F: UI_COLORS.frameLight,
    g: UI_COLORS.gold,
    r: UI_COLORS.rim,
    p: UI_COLORS.paper,
  });
}

/** 8×8 nine-slice name plate (3 px border): a rose plate with a highlight edge. */
export function paintPlate(): PixelBuffer {
  return grid(
    [
      '.oooooo.',
      'oLLLLLLo',
      'oLppppPo',
      'oLppppPo',
      'oLppppPo',
      'oLppppPo',
      'oPPPPPPo',
      '.oooooo.',
    ],
    {
      o: UI_COLORS.outline,
      L: UI_COLORS.plateLight,
      p: UI_COLORS.plate,
      P: '#a35c70',
    },
  );
}

/** The selected version of the plate: warm gold, so it stands out from the others. */
export function paintPlateSelected(): PixelBuffer {
  return grid(
    [
      '.oooooo.',
      'oLLLLLLo',
      'oLppppPo',
      'oLppppPo',
      'oLppppPo',
      'oLppppPo',
      'oPPPPPPo',
      '.oooooo.',
    ],
    {
      o: UI_COLORS.outline,
      L: '#fff3c4',
      p: UI_COLORS.gold,
      P: '#e0b44c',
    },
  );
}

/** 6×6 nine-slice frame (2 px border) for portraits: outline plus rose edge. */
export function paintPortraitFrame(): PixelBuffer {
  return grid(['.oooo.', 'offffo', 'of..fo', 'of..fo', 'offffo', '.oooo.'], {
    o: UI_COLORS.outline,
    f: UI_COLORS.frame,
  });
}

/** Small icons used on UI buttons and hints. */
export const UI_ICONS = {
  /** "More text" arrow under dialogue. */
  next: ['ooooooo', '.ooooo.', '..ooo..', '...o...'],
  left: ['...o', '..oo', '.ooo', 'oooo', '.ooo', '..oo', '...o'],
  right: ['o...', 'oo..', 'ooo.', 'oooo', 'ooo.', 'oo..', 'o...'],
  close: ['o...o', '.o.o.', '..o..', '.o.o.', 'o...o'],
  zoom: ['.ooo..', 'o...o.', 'o...o.', 'o...o.', '.oooo.', '....oo'],
  heart: ['.oo.oo.', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'],
  /** The pause menu button. */
  menu: ['ooooooo', '.......', 'ooooooo', '.......', 'ooooooo'],
  lock: ['.ooo.', 'o...o', 'o...o', 'ooooo', 'oo.oo', 'ooooo'],
  /** Animal spotting: a paw print. */
  paw: ['.o.o.o.', '.o.o.o.', '.......', '..ooo..', '.ooooo.', '.oo.oo.'],
} as const;

export type UiIcon = keyof typeof UI_ICONS;

export function paintIcon(icon: UiIcon, color: string): PixelBuffer {
  return grid(UI_ICONS[icon], { o: color });
}

/** 64×48 "photo coming soon" picture: hills under a pastel sky with a little heart. */
export function paintPhotoPlaceholder(): PixelBuffer {
  const art = new PixelBuffer(64, 48);
  const sky = ['#f7d6d0', '#f9dfd5', '#fbe7da', '#fdeedf'];
  for (let y = 0; y < 48; y++) {
    art.fillRect(0, y, 64, 1, sky[Math.min(3, Math.floor(y / 8))] ?? '#fdeedf');
  }
  art.fillEllipse(46, 14, 5, 5, '#ffd59a');
  art.fillEllipse(14, 50, 26, 16, '#a7cfa0');
  art.fillEllipse(48, 54, 30, 18, '#8fbf8c');
  art.fillEllipse(30, 58, 30, 16, '#7aae7d');
  const heart = parsePixelGrid(['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], {
    h: '#e98ea4',
  });
  art.stamp(heart, 22, 9);
  return art;
}
