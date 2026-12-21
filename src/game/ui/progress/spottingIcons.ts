import { toDataUrl } from '../../art/toDataUrl';
import { paintAnimalIcon } from '../../art/zooAnimals';
import type { SpottingEntry } from '../../content/spotting';
import type { AnimalKind } from '../../maps/animals';
import type { SpottingIcon } from './Notices';

const cache = new Map<string, { url: string; width: number; height: number }>();

function picture(
  kind: AnimalKind,
  silhouette: boolean,
): {
  url: string;
  width: number;
  height: number;
} {
  const key = `${kind}:${silhouette}`;
  let entry = cache.get(key);
  if (!entry) {
    const art = paintAnimalIcon(kind, silhouette);
    entry = { url: toDataUrl(art), width: art.width, height: art.height };
    cache.set(key, entry);
  }
  return entry;
}

/** The spotting card's pictures: spotted animals in color, the rest as shapes. */
export function spottingIcons(
  card: readonly SpottingEntry[],
  spotted: readonly string[],
  fresh: string,
): SpottingIcon[] {
  return card.map(({ animal, name }) => {
    const seen = spotted.includes(animal);
    const { url, width, height } = picture(animal, !seen);
    return { name, image: url, width, height, spotted: seen, fresh: animal === fresh };
  });
}
