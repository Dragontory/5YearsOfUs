/**
 * Dev-only character viewer (served at /dev/characters.html by `npm run dev`).
 * Uses the same sheet compositor and animation timings as the game, without Phaser.
 */
import { CHARACTER_ANIMATIONS, type AnimationStep } from '../game/characters/characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  FRAME_WIDTH,
  composeCharacterFrame,
} from '../game/characters/characterSheet';
import { HAIR_STYLES } from '../game/characters/parts/hair';
import { EXPRESSIONS } from '../game/characters/expressions';
import { PORTRAIT_SIZE, composePortrait } from '../game/characters/portrait';
import type {
  BottomStyle,
  CharacterAppearance,
  HairStyle,
  TopStyle,
} from '../game/characters/types';
import { ContentLog } from '../game/content/ContentLog';
import { createFetchReader } from '../game/content/fetchContent';
import type { ContentIssue } from '../game/content/issues';
import { loadCoreContent } from '../game/content/loadContent';
import type { CharacterRegistry } from '../game/content/types';
import { FACINGS, type Facing } from '../game/utils/facing';

const SCALE = 6;
const viewer = document.getElementById('viewer');

interface Player {
  readonly ctx: CanvasRenderingContext2D;
  readonly appearance: CharacterAppearance;
  readonly facing: Facing;
  readonly steps: readonly AnimationStep[];
  index: number;
  elapsed: number;
}

const players: Player[] = [];

function makeCanvas(widthPx: number, heightPx: number, scale = SCALE): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  canvas.style.width = `${widthPx * scale}px`;
  canvas.style.height = `${heightPx * scale}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available.');
  return ctx;
}

function figure(ctx: CanvasRenderingContext2D, caption: string): HTMLElement {
  const element = document.createElement('figure');
  element.append(ctx.canvas, caption);
  return element;
}

function section(title: string, ...children: HTMLElement[]): void {
  const heading = document.createElement('h2');
  heading.textContent = title;
  const row = document.createElement('div');
  row.className = 'row';
  row.append(...children);
  viewer?.append(heading, row);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  facing: Facing,
  column: number,
  x = 0,
): void {
  const pose = FRAME_POSES[column];
  if (pose) composeCharacterFrame(appearance, facing, pose).draw(ctx, x, 0);
}

function render(characters: CharacterRegistry): void {
  for (const character of Object.values(characters)) {
    const { appearance } = character;

    const sheet = makeCanvas(FRAME_WIDTH * FRAME_POSES.length, FRAME_HEIGHT * FACINGS.length);
    FACINGS.forEach((facing, row) => {
      FRAME_POSES.forEach((pose, column) => {
        composeCharacterFrame(appearance, facing, pose).draw(
          sheet,
          column * FRAME_WIDTH,
          row * FRAME_HEIGHT,
        );
      });
    });

    const animations: HTMLElement[] = [];
    for (const name of ['idle', 'walk', 'skate-idle', 'skate', 'skate-glide'] as const) {
      for (const facing of FACINGS) {
        const ctx = makeCanvas(FRAME_WIDTH, FRAME_HEIGHT);
        players.push({
          ctx,
          appearance,
          facing,
          steps: CHARACTER_ANIMATIONS[name],
          index: 0,
          elapsed: 0,
        });
        animations.push(figure(ctx, `${name} ${facing}`));
      }
    }

    section(
      `${character.name} (${character.id}) — sheet: columns = stand, breathe, blink, stride A, stride B; on skates: stand, breathe, blink, glide, push A, push B`,
      figure(sheet, 'rows: down, left, right, up'),
    );
    section(`${character.name} — animations`, ...animations);
  }

  // Dialogue portraits: every expression, plus the blink and talking frames.
  for (const character of Object.values(characters)) {
    const portraits = EXPRESSIONS.map((expression) => {
      const ctx = makeCanvas(PORTRAIT_SIZE * 3, PORTRAIT_SIZE, 4);
      ctx.canvas.classList.add('portrait');
      composePortrait(character.appearance, expression).draw(ctx, 0, 0);
      composePortrait(character.appearance, expression, { blink: true }).draw(
        ctx,
        PORTRAIT_SIZE,
        0,
      );
      composePortrait(character.appearance, expression, { talking: true }).draw(
        ctx,
        PORTRAIT_SIZE * 2,
        0,
      );
      return figure(ctx, `${expression} · blink · talking`);
    });
    section(`${character.name} — portraits (expression options)`, ...portraits);
  }

  // Side-by-side height check on a shared ground line.
  const her = characters.her?.appearance;
  const him = characters.him?.appearance;
  if (!her || !him) return;
  const lineup = makeCanvas(FRAME_WIDTH * 4, FRAME_HEIGHT, 8);
  drawFrame(lineup, her, 'down', 0, 0);
  drawFrame(lineup, him, 'down', 0, FRAME_WIDTH);
  drawFrame(lineup, her, 'right', 0, FRAME_WIDTH * 2);
  drawFrame(lineup, him, 'left', 0, FRAME_WIDTH * 3);
  section('Height comparison', figure(lineup, 'front and facing each other'));

  // Every hairstyle on both bodies, to help with customization.
  const styles = Object.keys(HAIR_STYLES) as HairStyle[];
  const gallery: HTMLElement[] = [];
  for (const body of ['female', 'male'] as const) {
    for (const style of styles) {
      const base = body === 'female' ? her : him;
      const appearance: CharacterAppearance = { ...base, body, hair: { ...base.hair, style } };
      const ctx = makeCanvas(FRAME_WIDTH * 3, FRAME_HEIGHT, 4);
      drawFrame(ctx, appearance, 'down', 0, 0);
      drawFrame(ctx, appearance, 'right', 0, FRAME_WIDTH);
      drawFrame(ctx, appearance, 'up', 0, FRAME_WIDTH * 2);
      gallery.push(figure(ctx, `${body} · ${style}`));
    }
  }
  section('Hairstyle gallery (hair.style options)', ...gallery);

  const portraitGallery: HTMLElement[] = [];
  for (const body of ['female', 'male'] as const) {
    for (const style of styles) {
      const base = body === 'female' ? her : him;
      const appearance: CharacterAppearance = { ...base, body, hair: { ...base.hair, style } };
      const ctx = makeCanvas(PORTRAIT_SIZE, PORTRAIT_SIZE, 4);
      ctx.canvas.classList.add('portrait');
      composePortrait(appearance, 'neutral').draw(ctx, 0, 0);
      portraitGallery.push(figure(ctx, `${body} · ${style}`));
    }
  }
  section('Portrait hairstyles', ...portraitGallery);

  // Every top and bottom on each body and build, to help with customization.
  const tops: readonly TopStyle[] = ['tee', 'sweater', 'hoodie', 'jacket'];
  const bottoms: readonly BottomStyle[] = ['pants', 'joggers', 'jeans', 'shorts', 'skirt'];
  const bodies: ReadonlyArray<[string, CharacterAppearance]> = [
    ['female', { ...her, body: 'female', build: 'regular' }],
    ['male', { ...him, body: 'male', build: 'regular' }],
    ['male · muscular', { ...him, body: 'male', build: 'muscular' }],
  ];
  const outfitGallery: HTMLElement[] = [];
  for (const [label, base] of bodies) {
    for (const style of tops) {
      const appearance: CharacterAppearance = { ...base, top: { ...base.top, style } };
      outfitGallery.push(outfitFigure(appearance, `${label} · ${style}`));
    }
  }
  section('Outfit gallery: tops (top.style) and builds', ...outfitGallery);
  const bottomGallery = bottoms.map((style) =>
    outfitFigure({ ...her, bottom: { ...her.bottom, style } }, `bottom · ${style}`),
  );
  section('Outfit gallery: bottoms (bottom.style)', ...bottomGallery);
}

/** Front, side, back, a stride and the portrait of one look. */
function outfitFigure(appearance: CharacterAppearance, caption: string): HTMLElement {
  const ctx = makeCanvas(FRAME_WIDTH * 4 + PORTRAIT_SIZE, PORTRAIT_SIZE, 4);
  drawFrame(ctx, appearance, 'down', 0, 0);
  drawFrame(ctx, appearance, 'right', 0, FRAME_WIDTH);
  drawFrame(ctx, appearance, 'up', 0, FRAME_WIDTH * 2);
  drawFrame(ctx, appearance, 'right', 3, FRAME_WIDTH * 3);
  composePortrait(appearance, 'neutral').draw(ctx, FRAME_WIDTH * 4, 0);
  return figure(ctx, caption);
}

let last = performance.now();
function tick(now: number): void {
  const delta = now - last;
  last = now;
  for (const player of players) {
    player.elapsed += delta;
    let step = player.steps[player.index];
    while (step && player.elapsed >= step.duration) {
      player.elapsed -= step.duration;
      player.index = (player.index + 1) % player.steps.length;
      step = player.steps[player.index];
    }
    player.ctx.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    drawFrame(player.ctx, player.appearance, player.facing, step?.column ?? 0);
  }
  requestAnimationFrame(tick);
}

function showError(text: string): void {
  const message = document.createElement('pre');
  message.className = 'error';
  message.textContent = text;
  viewer?.append(message);
}

// Reads public/content/characters.json, so edits show up after a reload.
async function start(): Promise<void> {
  const issues: ContentIssue[] = [];
  const { characters } = await loadCoreContent(createFetchReader(), issues);
  new ContentLog().report('characters', issues);
  if (issues.some((issue) => issue.file.endsWith('characters.json'))) {
    showError('characters.json has problems (see the console); defaults fill the gaps.');
  }
  render(characters);
  requestAnimationFrame(tick);
}

start().catch((error: unknown) =>
  showError(error instanceof Error ? error.message : String(error)),
);
