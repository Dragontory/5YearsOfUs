import { resolveAssetUrl } from '../../../utils/assetUrl';
import { element } from '../../dom';
import type { PhotoItem } from '../../photos';
import { classifyPhotoSource } from '../../photos/photoSource';
import { devicePixels, thumbnailUrl } from '../../photos/thumbnails';

/**
 * A small framed photo for the journal. Photos that aren't added yet (or fail to load)
 * show the "photo coming soon" picture instead. `side` is the frame's long side in game
 * pixels: the photo is copied at the size it is shown (see thumbnails.ts).
 */
export function photoThumbnail(
  photo: PhotoItem | undefined,
  className: string,
  side: number,
): HTMLElement {
  const frame = element('span', `${className} photo-thumb is-placeholder`);
  const source = classifyPhotoSource(photo?.src);
  if (!photo || source.kind !== 'file') return frame;
  const image = element('img', 'photo-thumb__image');
  image.alt = '';
  image.decoding = 'async';
  image.draggable = false;
  image.addEventListener('load', () => frame.classList.remove('is-placeholder'));
  image.addEventListener('error', () => image.remove());
  const url = resolveAssetUrl(source.path);
  void thumbnailUrl(url, devicePixels(side)).then((small) => {
    image.src = small;
  });
  frame.append(image);
  return frame;
}
