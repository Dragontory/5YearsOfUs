import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTERS as CHARACTERS } from '../src/game/config/characters';
import { toDialogueLines } from '../src/game/interactions/dialogueLines';
import { paginate } from '../src/game/ui/dialogue/paginate';
import { splitGraphemes, Typewriter } from '../src/game/ui/dialogue/Typewriter';

describe('Typewriter', () => {
  it('reveals one character per interval', () => {
    const typewriter = new Typewriter(10); // 100 ms per character
    typewriter.start('abc');
    expect(typewriter.visibleText).toBe('');
    typewriter.update(100);
    expect(typewriter.visibleText).toBe('a');
    expect(typewriter.hiddenText).toBe('bc');
    typewriter.update(250);
    expect(typewriter.visibleText).toBe('abc');
    expect(typewriter.done).toBe(true);
  });

  it('pauses after punctuation followed by a space, but not inside "3.5" or "..."', () => {
    const typewriter = new Typewriter(10);
    typewriter.start('Hi. Yo');
    typewriter.update(300); // "Hi."
    expect(typewriter.visibleText).toBe('Hi.');
    typewriter.update(500); // still pausing after the full stop
    expect(typewriter.visibleText).toBe('Hi.');
    expect(typewriter.isTalking).toBe(false);
    typewriter.update(300);
    expect(typewriter.visibleText).toBe('Hi. ');

    typewriter.start('3.5');
    typewriter.update(300);
    expect(typewriter.visibleText).toBe('3.5');
  });

  it('finish() shows everything at once', () => {
    const typewriter = new Typewriter(10);
    typewriter.start('A longer sentence.');
    typewriter.update(50);
    typewriter.finish();
    expect(typewriter.done).toBe(true);
    expect(typewriter.visibleText).toBe('A longer sentence.');
    expect(typewriter.hiddenText).toBe('');
  });

  it('shows text instantly at speed 0', () => {
    const typewriter = new Typewriter(0);
    typewriter.start('Instant');
    expect(typewriter.done).toBe(true);
    expect(typewriter.visibleText).toBe('Instant');
  });

  it('keeps emoji and accented letters whole', () => {
    expect(splitGraphemes('é👩‍❤️‍👨a')).toEqual(['é', '👩‍❤️‍👨', 'a']);
    const typewriter = new Typewriter(10);
    typewriter.start('👩‍❤️‍👨!');
    typewriter.update(100);
    expect(typewriter.visibleText).toBe('👩‍❤️‍👨');
  });
});

describe('paginate', () => {
  const fitsChars = (limit: number) => (page: string) => page.length <= limit;

  it('keeps short text on one page', () => {
    expect(paginate('Hello there.', fitsChars(40))).toEqual(['Hello there.']);
  });

  it('breaks long text between words, filling each page', () => {
    const pages = paginate('one two three four five six seven', fitsChars(13));
    expect(pages).toEqual(['one two three', 'four five six', 'seven']);
    expect(pages.join(' ')).toBe('one two three four five six seven');
  });

  it('gives a word longer than a page its own page', () => {
    expect(paginate('a supercalifragilistic b', fitsChars(5))).toEqual([
      'a',
      'supercalifragilistic',
      'b',
    ]);
  });

  it('keeps line breaks inside a page and trims page edges', () => {
    expect(paginate('  first\nsecond  ', fitsChars(40))).toEqual(['first\nsecond']);
  });

  it('returns a single empty page for empty text', () => {
    expect(paginate('', fitsChars(10))).toEqual(['']);
  });
});

describe('toDialogueLines', () => {
  it('gives character speakers their name and a portrait', () => {
    const [line] = toDialogueLines(
      { type: 'dialogue', speaker: 'him', expression: 'happy', pages: ['Hi'] },
      CHARACTERS,
    );
    expect(line).toEqual({
      text: 'Hi',
      speaker: '[HIS NAME]',
      portrait: { character: CHARACTERS.him, expression: 'happy' },
    });
  });

  it('lets pages switch speaker and expression in a conversation', () => {
    const lines = toDialogueLines(
      {
        type: 'dialogue',
        speaker: 'him',
        expression: 'happy',
        pages: [
          'First',
          { speaker: 'her', text: 'Reply' },
          { text: 'Same speaker, new face', expression: 'sad' },
        ],
      },
      CHARACTERS,
    );
    expect(lines.map((line) => [line.speaker, line.portrait?.expression])).toEqual([
      ['[HIS NAME]', 'happy'],
      ['[HER NAME]', 'neutral'],
      ['[HIS NAME]', 'sad'],
    ]);
  });

  it('shows other names without a portrait, and narration without either', () => {
    const lines = toDialogueLines(
      { type: 'dialogue', pages: ['Narration', { speaker: 'Shopkeeper', text: 'Welcome!' }] },
      CHARACTERS,
    );
    expect(lines).toEqual([{ text: 'Narration' }, { text: 'Welcome!', speaker: 'Shopkeeper' }]);
  });

  it('does not mistake object built-ins for character ids', () => {
    const [line] = toDialogueLines(
      { type: 'dialogue', speaker: 'toString', pages: ['x'] },
      CHARACTERS,
    );
    expect(line).toEqual({ text: 'x', speaker: 'toString' });
  });
});
