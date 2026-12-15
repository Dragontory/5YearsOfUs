export type PhotoSource =
  | { readonly kind: 'file'; readonly path: string }
  /** No photo yet: an empty source or a label like "[INSERT PHOTO FROM DISNEYLAND]". */
  | { readonly kind: 'placeholder'; readonly label: string };

export function classifyPhotoSource(src: string | undefined): PhotoSource {
  const trimmed = (src ?? '').trim();
  if (trimmed === '') {
    return { kind: 'placeholder', label: '[INSERT PHOTO]' };
  }
  if (/^\[.*\]$/s.test(trimmed)) {
    return { kind: 'placeholder', label: trimmed };
  }
  return { kind: 'file', path: trimmed };
}
