import type * as Phaser from 'phaser';
import { musicFor } from '../../audio/catalog';
import { playSound } from '../../audio/soundBoard';
import type { ContentIssue } from '../../content/issues';
import { loadLetter, loadLocationData, type LocationData } from '../../content/loadContent';
import type { AnniversaryLetter } from '../../content/types';
import { nextChapter, previousChapter, type LocationEntry } from '../../content/locations';
import type { MapDefinition } from '../../maps/mapTypes';
import type { Arrival } from '../../maps/placement';
import { buildTemporaryMap } from '../../maps/temporaryMap';
import { getServices } from '../../services';
import { MAP_STOPS } from '../../ui/map/mapLayout';
import { journeyBetween, type JourneyVehicle } from '../../ui/map/journeyPath';
import { wait } from '../../ui/progress/TitleCard';
import { UI_TEXT } from '../../ui/strings';
import { SceneKeys } from '../sceneKeys';

/** What LocationScene is started with. */
export interface LocationSceneData {
  readonly data: LocationData;
  readonly map: MapDefinition;
  /** True when the map was built from the content (no real map yet, or it failed). */
  readonly temporaryMap: boolean;
  readonly arrival: Arrival;
  /** The anniversary card, for a place with an ending. */
  readonly letter?: AnniversaryLetter;
}

/** The chapter being left through an exit, for a journey between far-apart chapters. */
export interface TravelOrigin {
  readonly id: string;
  readonly name: string;
  /** How its way on to the next chapter is travelled (its content's `journeyOn`). */
  readonly journeyOn?: JourneyVehicle;
}

/** How long the title card stays up at least, so it can be read. */
const TITLE_CARD_MS = 1500;

/**
 * Loads a place and starts it behind the title card ("Chapter 2 · Thornton Park Ice Arena").
 * The calling scene should already have faded out. A place without a usable map gets a
 * temporary one built from its content, so no chapter is ever unplayable.
 */
export async function travelTo(
  scene: Phaser.Scene,
  location: LocationEntry,
  arrival: Arrival,
  origin?: TravelOrigin,
): Promise<void> {
  const { content, titleCard, journey, preferences, audio } = getServices(scene);
  const issues: ContentIssue[] = [];
  const data = await loadLocationData(content.read, location, content.characters, issues);
  const letter = data.content.ending
    ? await loadLetter(content.read, content.characters, issues)
    : undefined;
  content.log.report(location.id, issues);

  const map =
    data.map ??
    buildTemporaryMap(location.id, data.content, {
      hasPrevious: previousChapter(location) !== undefined,
      hasNext: nextChapter(location) !== undefined,
    });
  if (!data.map && location.map) {
    console.warn(
      `[content] Using a temporary layout for "${location.id}" (its map failed to load).`,
    );
  }

  // Between far-apart chapters (Ohio and California), the trip plays on the chapter map.
  const vehicle = origin
    ? journeyBetween(arrival.via, origin.journeyOn, data.content.journeyOn)
    : undefined;
  const from = origin ? MAP_STOPS[origin.id] : undefined;
  const to = MAP_STOPS[location.id];
  if (vehicle && from && to) {
    await journey.play({
      from,
      to,
      vehicle,
      fromName: origin?.name ?? '',
      toName: data.content.displayName,
      reducedMotion: preferences.reducedMotion,
    });
  }

  const kicker = location.secret
    ? UI_TEXT.secretKicker
    : location.chapter === undefined
      ? null
      : UI_TEXT.chapterLabel(location.chapter);
  // The next place's music begins under its title.
  audio.playMusic(musicFor(location.id), 2.5);
  playSound('title-card');
  await titleCard.show(kicker, data.content.displayName, location.id);
  if (journey.isPlaying) journey.hide();
  await wait(TITLE_CARD_MS);
  scene.scene.start(SceneKeys.Location, {
    data,
    map,
    temporaryMap: data.map === undefined,
    arrival,
    ...(letter ? { letter } : {}),
  } satisfies LocationSceneData);
}
