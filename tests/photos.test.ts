import { describe, expect, it } from 'vitest';
import { classifyPhotoSource } from '../src/game/ui/photos/photoSource';
import { resolveAssetUrl } from '../src/game/utils/assetUrl';

describe('classifyPhotoSource', () => {
  it('treats bracketed labels and empty sources as placeholders', () => {
    expect(classifyPhotoSource('[INSERT PHOTO FROM THE BEACH]')).toEqual({
      kind: 'placeholder',
      label: '[INSERT PHOTO FROM THE BEACH]',
    });
    expect(classifyPhotoSource('')).toEqual({ kind: 'placeholder', label: '[INSERT PHOTO]' });
    expect(classifyPhotoSource('   ')).toEqual({ kind: 'placeholder', label: '[INSERT PHOTO]' });
    expect(classifyPhotoSource(undefined).kind).toBe('placeholder');
  });

  it('treats anything else as a file path', () => {
    expect(classifyPhotoSource(' content/photos/a.jpg ')).toEqual({
      kind: 'file',
      path: 'content/photos/a.jpg',
    });
    expect(classifyPhotoSource('content/[2021] trip.jpg').kind).toBe('file');
  });
});

describe('resolveAssetUrl', () => {
  it('prefixes the base path, for local and GitHub Pages subpath hosting', () => {
    expect(resolveAssetUrl('content/a.jpg', './')).toBe('./content/a.jpg');
    expect(resolveAssetUrl('content/a.jpg', '/5YearsOfUs/')).toBe('/5YearsOfUs/content/a.jpg');
    expect(resolveAssetUrl('content/a.jpg', '/5YearsOfUs')).toBe('/5YearsOfUs/content/a.jpg');
  });

  it('ignores a leading slash or ./ so paths stay inside the site', () => {
    expect(resolveAssetUrl('/content/a.jpg', '/5YearsOfUs/')).toBe('/5YearsOfUs/content/a.jpg');
    expect(resolveAssetUrl('./content/a.jpg', './')).toBe('./content/a.jpg');
  });

  it('leaves full URLs alone', () => {
    expect(resolveAssetUrl('https://example.com/a.jpg', './')).toBe('https://example.com/a.jpg');
    expect(resolveAssetUrl('data:image/png;base64,AAAA', './')).toBe('data:image/png;base64,AAAA');
  });
});
