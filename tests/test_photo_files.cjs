'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('docs/prototype/photo-files.js', 'utf8');
const { isHeic, forBrowser } = vm.runInNewContext(source + '\nPhotoFiles');

function fileTypeBox(major, ...compatible) {
  const box = Buffer.alloc(16 + 4 * compatible.length);
  box.writeUInt32BE(box.length);
  box.write('ftyp', 4);
  box.write(major, 8);
  compatible.forEach((brand, index) => box.write(brand, 16 + 4 * index));
  return box;
}

const heic = fileTypeBox('heic', 'mif1');
assert.ok(isHeic(heic));
assert.ok(isHeic(fileTypeBox('mif1', 'heix')));
assert.ok(isHeic(fileTypeBox('mif1')));
assert.ok(!isHeic(fileTypeBox('mif1', 'avif')));
assert.ok(!isHeic(fileTypeBox('avis', 'msf1')));
assert.ok(!isHeic(fileTypeBox('isom', 'mp41')));
assert.ok(!isHeic(Buffer.from([0xff, 0xd8, 0xff, 0xe0])));
assert.ok(!isHeic(heic.subarray(0, 9)));
const padding = Buffer.from([0, 0, 0, 8, 0x66, 0x72, 0x65, 0x65]);
assert.ok(isHeic(Buffer.concat([padding, heic])));

(async () => {
  const jpeg = new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' });
  assert.strictEqual(await forBrowser(jpeg), jpeg);
  console.log('Photo type checks passed for HEIC brands, AVIF, JPEG, and truncated files.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
