import { sniffImageType, extensionFor } from './magic-bytes.js';

describe('sniffImageType', () => {
  it('mengenali JPEG dari signature FF D8 FF', () => {
    expect(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe('jpeg');
  });

  it('mengenali PNG dari signature 89 50 4E 47 0D 0A 1A 0A', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(sniffImageType(png)).toBe('png');
  });

  it('mengenali WEBP dari RIFF....WEBP', () => {
    const webp = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from('WEBP', 'ascii'),
    ]);
    expect(sniffImageType(webp)).toBe('webp');
  });

  it('menolak buffer yang bukan gambar', () => {
    expect(sniffImageType(Buffer.from('hello world'))).toBeNull();
  });

  it('menolak buffer terlalu pendek', () => {
    expect(sniffImageType(Buffer.from([0xff]))).toBeNull();
    expect(sniffImageType(Buffer.from('RIFF'))).toBeNull();
  });

  it('mengembalikan ekstensi sesuai tipe', () => {
    expect(extensionFor('jpeg')).toBe('jpg');
    expect(extensionFor('png')).toBe('png');
    expect(extensionFor('webp')).toBe('webp');
  });
});
