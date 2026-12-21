import { toCanvas } from '../../art/canvasArt';
import { paintJourneyMap } from '../../art/mapArt';

let url: string | null = null;

/** The chapter map's illustration as an image, painted once and shared. */
export function journeyMapUrl(): string {
  url ??= toCanvas(paintJourneyMap()).toDataURL();
  return url;
}
