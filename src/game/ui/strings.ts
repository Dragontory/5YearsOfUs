/**
 * Interface wording (not personal content, which lives in public/content/). Kept in one
 * place so the tone stays consistent and is easy to adjust.
 */
export const UI_TEXT = {
  /** Read out while the journey between two far-apart chapters plays. */
  journey: (from: string, to: string) => `Travelling from ${from} to ${to}`,
  chapterLabel: (chapter: number): string => `Chapter ${chapter}`,
  /** The game view's label for screen readers: what it is and how to play. */
  gameView: (title: string): string =>
    `${title}. Walk with the arrow keys or W A S D, or the joystick on a touch screen. ` +
    'E, Space or Enter looks at things and talks; Escape opens the menu.',
  memoryCollected: 'Memory collected',
  chapterComplete: 'Chapter complete!',
  wayForward: 'The way forward is open.',
  /** Notice when he starts walking with her. */
  walkingTogether: 'Walking together',
  walkingWith: (name: string): string => `${name} is walking with you.`,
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
  /** Animal spotting (the zoo). */
  spottingLabel: (done: number, total: number): string => `${done} of ${total} animals spotted`,
  spotted: (name: string): string => `Spotted: ${name}`,
  spottedCount: (done: number, total: number): string => `${done} of ${total} animals`,
  allSpotted: 'Every animal spotted!',
  allSpottedDetail: (total: number): string => `You found all ${total}.`,
  /** The pause menu's line about this chapter's memories. */
  memoriesFound: (found: number, total: number): string =>
    `${found}/${total} ${total === 1 ? 'memory' : 'memories'} found`,
  rally: {
    title: 'Tennis rally',
    hintKeys: 'E / Space: swing as the ball meets the ring',
    hintTouch: 'Tap to swing as the ball meets the ring',
    stop: 'Stop',
    stopKey: ' (Esc)',
    ready: 'Get ready...',
    progress: (ball: number, total: number, returned: number): string =>
      `Ball ${ball} of ${total} · Returned ${returned}`,
    great: 'Great shot!',
    good: 'Nice return!',
    early: 'A little early!',
    missed: 'Missed... here comes another!',
    lastMissed: 'Missed!',
    result: (returned: number, total: number): string =>
      returned === total
        ? `A perfect rally: all ${total} returned!`
        : returned === 0
          ? 'Just warming up! Try again any time.'
          : `You returned ${returned} of ${total}!${returned * 2 >= total ? ' Great rally!' : ''}`,
    continueKeys: 'Press E to continue',
    continueTouch: 'Tap to continue',
  },
  skating: {
    title: 'Skating together',
    hint: (laps: number): string =>
      laps === 1 ? 'Skate a lap around the rink!' : `Skate ${laps} laps around the rink!`,
    done: (laps: number): string =>
      laps === 1 ? 'A whole lap together!' : `${laps} whole laps together!`,
    stop: 'Stop',
    stopKey: ' (Esc)',
  },
  meal: {
    title: 'Make a meal together',
    course: (index: number, total: number, name: string): string =>
      total === 1 ? name : `${index} of ${total} · ${name}`,
    hintKeys: '← → choose · E pick',
    hintTouch: 'Tap a dish to pick it',
    stop: 'Stop',
    stopKey: ' (Esc)',
    ready: 'Your meal is ready!',
    enjoy: 'Enjoy!',
    continueKeys: 'Press E to continue',
    continueTouch: 'Tap to continue',
    tray: 'Your tray',
  },
  gallery: {
    title: 'Photos',
    photo: (number: number): string => `Photo ${number}`,
    hintKeys: '← → choose · E open · Esc close',
    hintTouch: 'Tap a photo to open it',
    close: 'Close gallery',
  },
  /** A chapter's memories, shown from its keepsake in the anniversary garden. */
  noMemoriesYet: 'No memories from here yet.',
  ending: {
    skip: 'Skip',
    card: 'Anniversary card',
    cardHintKeys: '↑ ↓ read · ← → photos · E view · Esc close',
    cardHintTouch: 'Scroll to read · tap a photo',
    close: 'Close',
    closeCard: 'Close the card',
    open: 'Open the card',
    photo: (number: number): string => `Photo ${number}`,
    choiceTitle: 'What would you like to do?',
    watchAgain: 'Watch it again',
    readCard: 'Read the card',
    stay: 'Stay a while',
    choiceHint: '← → choose · E pick · Esc stay',
    readLetter: 'Read the letter',
  },
  /** The handwritten letter (an envelope that opens). */
  letter: {
    title: 'A handwritten letter',
    open: 'Open the envelope',
    openKeys: 'E open',
    openTouch: 'Tap to open',
    readKeys: '↑ ↓ read · ← → pages · Z bigger · Esc close',
    readTouch: 'Scroll to read',
    close: 'Close the letter',
    page: (number: number): string => `Page ${number}`,
    placeholder: [
      '[INSERT YOUR HANDWRITTEN LETTER]',
      'Scan or photograph each page,',
      'save them as JPG or PNG images',
      'and list them in letter.json.',
    ],
    missing: (file: string): string[] => ["This page couldn't be loaded:", file],
  },
  /** The hidden stars (said only once one has been found). */
  stars: {
    found: (found: number, total: number): string => `A hidden star! (${found} of ${total})`,
    allFoundReady: 'That was the last one! Back in the garden, something has begun to glow...',
    allFoundWaiting:
      'That was the last one! The stars seem to be waiting for something... perhaps for the end of the story.',
  },
  /** The garden's secret path, once it has opened. */
  secretPath: {
    opened: 'A stair of starlight leads up into the sky...',
  },
  /** The secret place's title card. */
  secretKicker: '\u2605 \u2605 \u2605 \u2605 \u2605',
  /** Looking through the telescope. */
  telescope: {
    title: 'Through the telescope',
    keys: 'E or Esc to look away',
    touch: 'Tap to look away',
    close: 'Look away',
  },
  /** The pause menu's map of the place she's in. */
  areaMap: {
    menuItem: 'Area Map',
    you: 'You',
    here: (region: string) => `You're around ${region}`,
    noRegion: "You're here",
    found: (found: number, total: number) => `${found}/${total} found`,
    foundLong: (found: number, total: number) =>
      `${found} of ${total} ${total === 1 ? 'memory' : 'memories'} found here`,
    wayForward: 'Way forward',
    wayForwardClosed: 'Way forward (opens once every memory here is found)',
    wayBack: 'Way back',
    stair: 'The stair of starlight',
    keys: 'Z closer · H hint · Esc back',
    keysClose: 'Z whole map · arrows look around · H hint · Esc back',
    zoomIn: 'Closer',
    zoomOut: 'Whole map',
    hint: 'Hint',
    /** Read out by screen readers, as the map's description. */
    described: (place: string, where: string, found: string | null) =>
      `Map of ${place}. ${where}.${found ? ` ${found}.` : ''}`,
  },
  /** Hints for finding the memories in the place she's in (lowercase direction words). */
  hints: {
    menuItem: 'Hint',
    memoryClose: 'A memory is very close. Look around right here.',
    extraClose: 'An extra memory is very close. Look around right here.',
    memory: (distance: string, direction: string, region: string | null) =>
      `A memory is waiting ${distance} to the ${direction}${region ? `, around ${region}` : ''}.`,
    extra: (distance: string, direction: string, region: string | null) =>
      `An extra memory is hiding ${distance} to the ${direction}${region ? `, around ${region}` : ''}.`,
    companion: (name: string, distance: string, direction: string) =>
      `${name} is waiting for you ${distance} to the ${direction}.`,
    companionClose: (name: string) => `${name} is right here.`,
    allFound: "You've found every memory here.",
    wayOpen: 'The way forward is open.',
    none: 'There are no memories to find here.',
    distance: { near: 'not far', middle: 'a little way', far: 'a long way' },
  },
} as const;
