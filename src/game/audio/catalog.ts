/**
 * Every piece of music, ambience and sound the game can play, by id. Each has a built-in
 * version made in code (see songs.ts, ambiences.ts and sounds.ts); any of them can be
 * swapped for a recording in public/assets/audio/audio.json without touching code.
 */

/** Music: one piece per place, the title screen, and the ending. */
export const MUSIC_IDS = [
  'title',
  'mvrc',
  'ice-skating',
  'beachwood-park',
  'cleveland',
  'zoo',
  'ohio-state',
  'ucsd-san-diego',
  'disneyland',
  'newport-beach',
  'food',
  'anniversary',
  'ending',
  'next-chapter',
] as const;
export type MusicId = (typeof MUSIC_IDS)[number];

/** What each piece is for, for the audio file and the dev sound board. */
export const MUSIC_DESCRIPTIONS: Readonly<Record<MusicId, string>> = {
  title: 'The title screen, and the secret ending (the game’s theme)',
  mvrc: 'Chapter 1, the tennis club',
  'ice-skating': 'Chapter 2, the ice rink (a waltz)',
  'beachwood-park': 'Chapter 3, Beachwood Park',
  cleveland: 'Chapter 4, Beachwood and Solon at golden hour',
  zoo: 'Chapter 5, the zoo',
  'ohio-state': 'Chapter 6, Ohio State',
  'ucsd-san-diego': 'Chapter 7, UCSD and La Jolla',
  disneyland: 'Chapter 8, Disneyland and California Adventure',
  'newport-beach': 'Chapter 9, Newport Beach at sundown',
  food: 'Chapter 10, the night market',
  anniversary: 'Chapter 11, the anniversary garden (the theme, softly)',
  ending: 'The ending, from the hug to the card (the theme, in full)',
  'next-chapter': 'The secret place above the clouds',
};

/** Ambience: the sounds of each place under the music (birds, waves, a crowd…). */
export const AMBIENCE_IDS = [
  'mvrc',
  'ice-skating',
  'beachwood-park',
  'cleveland',
  'zoo',
  'ohio-state',
  'ucsd-san-diego',
  'disneyland',
  'newport-beach',
  'food',
  'anniversary',
  'next-chapter',
] as const;
export type AmbienceId = (typeof AMBIENCE_IDS)[number];

export const AMBIENCE_DESCRIPTIONS: Readonly<Record<AmbienceId, string>> = {
  mvrc: 'Indoor courts: the hall’s hum, balls on other courts, shoes squeaking',
  'ice-skating': 'The rink: skates on the ice, the hall’s hum',
  'beachwood-park': 'The park: birds, wind in the trees',
  cleveland: 'An evening street: a breeze, a wind chime, cars going by, crickets',
  zoo: 'The zoo: birds and a crowd by day; crickets and the festival’s crowd at night',
  'ohio-state': 'The campus: birds, students talking, a bicycle bell',
  'ucsd-san-diego': 'Campus and coast: birds, the sea, gulls',
  disneyland: 'The parks: the crowd, a train whistle; quieter at night',
  'newport-beach': 'The beach: waves, gulls, the breeze',
  food: 'The night market: people talking, dishes, sizzling grills',
  anniversary: 'The garden at night: crickets, a breeze, a wind chime, an owl',
  'next-chapter': 'High above the clouds: a soft wind and twinkling stars',
};

/** Sound effects. */
export const SOUND_IDS = [
  'step-grass',
  'step-dirt',
  'step-sand',
  'step-wood',
  'step-hard',
  'step-carpet',
  'step-star',
  'skate',
  'interact',
  'talk',
  'talk-her',
  'talk-him',
  'memory',
  'chapter-complete',
  'spotted',
  'menu-move',
  'menu-select',
  'menu-back',
  'menu-open',
  'photo',
  'page',
  'travel',
  'title-card',
  'blocked',
  'sparkle',
  'hearts',
  'lights',
  'firework-launch',
  'firework-burst',
  'star',
  'secret',
  'stair',
  'card',
  'envelope',
  'crumple',
  'unfold',
  'telescope',
  'tennis-hit',
  'tennis-bounce',
  'dish',
  'kitten',
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export const SOUND_DESCRIPTIONS: Readonly<Record<SoundId, string>> = {
  'step-grass': 'A footstep on grass, lawns and flower beds',
  'step-dirt': 'A footstep on an earth path',
  'step-sand': 'A footstep on sand',
  'step-wood': 'A footstep on wood: floors, bridges, the pier',
  'step-hard': 'A footstep on stone, brick, concrete or a court',
  'step-carpet': 'A footstep on carpet or a rubber mat',
  'step-star': 'A step on the stair of starlight',
  skate: 'A skate pushing off on the ice',
  interact: 'Starting to look at or talk about something',
  talk: 'Dialogue letters appearing (no one in particular)',
  'talk-her': 'Dialogue letters appearing, when she speaks',
  'talk-him': 'Dialogue letters appearing, when he speaks',
  memory: 'A memory found',
  'chapter-complete': 'A chapter complete: the way on opens',
  spotted: 'An animal ticked off the spotting card',
  'menu-move': 'Moving between choices in a menu',
  'menu-select': 'Choosing something in a menu',
  'menu-back': 'Going back in a menu',
  'menu-open': 'The pause menu opening',
  photo: 'A photo opening',
  page: 'Turning a page (photos, the journal, the letter)',
  travel: 'Leaving a place through its way out',
  'title-card': 'A chapter’s title appearing',
  blocked: 'Walking into a way that is still closed',
  sparkle: 'Sparkles (an effect in a memory)',
  hearts: 'Hearts rising (an effect in a memory)',
  lights: 'Lights coming on, one by one',
  'firework-launch': 'A firework rocket going up',
  'firework-burst': 'A firework bursting',
  star: 'A hidden star found',
  secret: 'The secret path appearing',
  stair: 'A step of the stair of starlight lighting up',
  card: 'The anniversary card opening',
  envelope: 'The envelope’s seal popping open',
  crumple: 'The crumpled letter rising out of the envelope',
  unfold: 'The letter unfolding',
  telescope: 'Looking through the telescope',
  'tennis-hit': 'Hitting the ball in the tennis rally',
  'tennis-bounce': 'The ball bouncing in the tennis rally',
  dish: 'Choosing a dish in the meal game',
  kitten: 'The kitten’s little mew',
};

/** The music and ambience of each place, by location id (the sandbox borrows the park's). */
export function musicFor(locationId: string): MusicId | null {
  if (locationId === 'sandbox') return 'beachwood-park';
  return (MUSIC_IDS as readonly string[]).includes(locationId) ? (locationId as MusicId) : null;
}

export function ambienceFor(locationId: string): AmbienceId | null {
  if (locationId === 'sandbox') return 'beachwood-park';
  return (AMBIENCE_IDS as readonly string[]).includes(locationId)
    ? (locationId as AmbienceId)
    : null;
}

export function isSoundId(value: string): value is SoundId {
  return (SOUND_IDS as readonly string[]).includes(value);
}
