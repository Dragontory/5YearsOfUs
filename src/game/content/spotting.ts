import type { AnimalKind } from '../maps/animals';
import type { LocationContent } from './types';

/** One animal on a chapter's spotting card. */
export interface SpottingEntry {
  readonly animal: AnimalKind;
  readonly name: string;
}

/**
 * The spotting card of a chapter: every animal its spot steps name, once each, in the
 * order they appear in content.json (the first name given wins). Only interactions
 * placed on the map count (others can't be reached). Empty when there are no spot
 * steps, which hides the card.
 */
export function spottingCard(
  content: LocationContent,
  placed: ReadonlySet<string>,
): SpottingEntry[] {
  const card: SpottingEntry[] = [];
  for (const interaction of content.interactions) {
    if (!placed.has(interaction.id)) continue;
    for (const step of interaction.visits.flat()) {
      if (step.type !== 'spot' || card.some((entry) => entry.animal === step.animal)) continue;
      card.push({ animal: step.animal, name: step.name });
    }
  }
  return card;
}
