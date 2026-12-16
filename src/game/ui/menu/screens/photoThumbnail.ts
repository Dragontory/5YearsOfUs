import { resolveAssetUrl } from '../../../utils/assetUrl';
import { element } from '../../dom';
import type { PhotoItem } from '../../photos';
import { classifyPhotoSource } from '../../photos/photoSource';

/**
 * A small framed photo for the journal. Photos that aren't added yet (or fail to load)
 * show the "photo coming soon" picture instead.
 */
export function photoThumbnail(photo: PhotoItem | undefined, className: string): HTMLElement {
  const frame = element('span', `${className} photo-thumb is-placeholder`);
  const source = classifyPhotoSource(photo?.src);
  if (!photo || source.kind !== 'file') return frame;
  const image = element('img', 'photo-thumb__image');
  image.alt = '';
  image.decoding = 'async';
  image.draggable = false;
  image.addEventListener('load', () => frame.classList.remove('is-placeholder'));
  image.addEventListener('error', () => image.remove());
  image.src = resolveAssetUrl(source.path);
  frame.append(image);
  return frame;
}
