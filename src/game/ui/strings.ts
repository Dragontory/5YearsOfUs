/**
 * Interface wording (not personal content, which lives in public/content/). Kept in one
 * place so the tone stays consistent and is easy to adjust.
 */
export const UI_TEXT = {
  chapterLabel: (chapter: number): string => `Chapter ${chapter}`,
  memoryCollected: 'Memory collected',
  chapterComplete: 'Chapter complete!',
  wayForward: 'The way forward is open.',
  /** Said when walking into the exit before the chapter is complete. */
  notYet: (remaining: number, allMemories: boolean): string => {
    const what = allMemories
      ? remaining === 1
        ? 'one more memory'
        : `${remaining} more memories`
      : remaining === 1
        ? 'one more thing'
        : `${remaining} more things`;
    return `Not yet... there's still ${what} to find here.`;
  },
  hudLabel: (done: number, total: number): string => `${done} of ${total} found`,
  /** The pause menu's line about this chapter's memories. */
  memoriesFound: (found: number, total: number): string =>
    `${found}/${total} ${total === 1 ? 'memory' : 'memories'} found`,
} as const;
