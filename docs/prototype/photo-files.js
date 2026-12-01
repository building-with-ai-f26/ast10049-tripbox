'use strict';

const PhotoFiles = (() => {
  const heicBrands = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs']);
  let decoder;

  function isHeic(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const brandAt = offset => String.fromCharCode(...bytes.subarray(offset, offset + 4));
    for (let offset = 0; offset + 16 <= bytes.length;) {
      const size = view.getUint32(offset);
      if (size < 8) return false;
      if (brandAt(offset + 4) === 'ftyp' && size >= 16) {
        const brands = [brandAt(offset + 8)];
        const end = Math.min(offset + size, bytes.length);
        // Skip the four-byte minor version between the major and compatible brands.
        for (let next = offset + 16; next + 4 <= end; next += 4) brands.push(brandAt(next));
        return brands.some(brand => heicBrands.has(brand))
          || (brands.some(brand => brand === 'mif1' || brand === 'msf1') && !brands.some(brand => brand === 'avif' || brand === 'avis'));
      }
      offset += size;
    }
    return false;
  }

  async function forBrowser(file) {
    if (!isHeic(new Uint8Array(await file.slice(0, 4096).arrayBuffer()))) return file;
    try {
      decoder ||= import('./vendor/heic-to-1.6.7/heic-to.min.js').catch(error => {
        decoder = null;
        throw error;
      });
      const { heicTo } = await decoder;
      return await heicTo({ blob: file, type: 'image/jpeg', quality: .95 });
    } catch {
      // The browser may support a variant the bundled decoder cannot open.
      return file;
    }
  }

  return { isHeic, forBrowser };
})();
