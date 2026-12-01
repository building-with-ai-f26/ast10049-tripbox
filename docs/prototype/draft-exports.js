'use strict';

const DraftExports = (() => {
  const encoder = new TextEncoder();
  const width = 1120;
  const height = 1450;
  const margin = 72;
  const area = width - margin * 2;
  const paper = '#f8f6f2';
  const ink = '#30283c';
  const accent = '#654588';

  function jpeg(canvas, quality = .88) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Couldn’t create a download from these photos.'));
    }, 'image/jpeg', quality));
  }

  function fit(bitmap, x, y, w, h, ctx) {
    const scale = Math.min(w / bitmap.width, h / bitmap.height);
    const scaledWidth = bitmap.width * scale;
    const scaledHeight = bitmap.height * scale;
    ctx.drawImage(bitmap, x + (w - scaledWidth) / 2, y + (h - scaledHeight) / 2, scaledWidth, scaledHeight);
  }

  function line(ctx, text, x, y, maxWidth = area) {
    const letters = Array.from(text);
    if (ctx.measureText(text).width > maxWidth) {
      while (letters.length && ctx.measureText(letters.join('') + '…').width > maxWidth) letters.pop();
      text = letters.join('') + '…';
    }
    ctx.fillText(text, x, y);
  }

  function pageContext(canvas, pageNumber, total) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = accent;
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillText('TripBox', margin, 75);
    ctx.strokeStyle = '#d8cce1';
    ctx.beginPath();
    ctx.moveTo(margin, height - 79);
    ctx.lineTo(width - margin, height - 79);
    ctx.stroke();
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`${pageNumber} / ${total}`, margin, height - 43);
    return ctx;
  }

  async function paintPhoto(ctx, photo, x, y, w, h, mat = '#eee7f5') {
    const bitmap = await createImageBitmap(photo.blob);
    try {
      ctx.fillStyle = mat;
      ctx.fillRect(x, y, w, h);
      fit(bitmap, x + 10, y + 10, w - 20, h - 20, ctx);
    } finally {
      bitmap.close();
    }
  }

  function pdfFile(pages) {
    const parts = [];
    const offsets = [0];
    let size = 0;
    function append(part) {
      if (typeof part === 'string') part = encoder.encode(part);
      parts.push(part);
      size += part.size ?? part.byteLength;
    }
    function object(id, content, stream) {
      offsets[id] = size;
      append(`${id} 0 obj\n${content}`);
      if (stream) {
        append('\nstream\n');
        append(stream);
        append('\nendstream');
      }
      append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    append(new Uint8Array([37, 226, 227, 207, 211, 10]));
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    const pageRefs = pages.map((_, i) => `${5 + i * 3} 0 R`).join(' ');
    object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pageRefs}] >>`);
    for (const [index, image] of pages.entries()) {
      const id = 3 + index * 3;
      object(id, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>`, image);
      const commands = encoder.encode('q\n612 0 0 792 0 0 cm\n/PhotoPage Do\nQ\n');
      object(id + 1, `<< /Length ${commands.byteLength} >>`, commands);
      object(id + 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /PhotoPage ${id} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    }
    const xref = size;
    append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) append(`${String(offset).padStart(10, '0')} 00000 n \n`);
    append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  async function booklet(plan, photos) {
    const sections = plan.sections.filter(section => section.ids.length);
    if (!sections.length) throw new Error('Create a draft with photos first.');
    const layouts = sections.flatMap(section =>
      Array.from({ length: Math.ceil(section.ids.length / 6) }, (_, index) => ({
        ...section, offset: index * 6, ids: section.ids.slice(index * 6, (index + 1) * 6)
      })));
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const pages = [];
    const cover = pageContext(canvas, 1, layouts.length + 1);
    await paintPhoto(cover, photos.get(layouts[0].ids[0]), margin, 230, area, 735);
    cover.fillStyle = ink;
    cover.font = '56px Georgia, serif';
    line(cover, plan.name, margin, 170);
    cover.fillStyle = accent;
    cover.font = '25px system-ui, sans-serif';
    cover.fillText('Your draft booklet', margin, 1033);
    cover.font = '23px system-ui, sans-serif';
    ['Instagram posts and stories', 'Photo book', 'Framed prints'].forEach((label, index) => {
      const types = [['Post', 'Story'], ['Photo Book'], ['Frame']][index];
      const count = sections.filter(section => types.includes(section.type)).reduce((sum, section) => sum + section.ids.length, 0);
      if (count) cover.fillText(`${label} · ${count} ${count === 1 ? 'photo' : 'photos'}`, margin, 1100 + 45 * index);
    });
    pages.push(await jpeg(canvas));

    for (const [index, section] of layouts.entries()) {
      const ctx = pageContext(canvas, index + 2, layouts.length + 1);
      ctx.fillStyle = accent;
      ctx.font = '24px system-ui, sans-serif';
      line(ctx, { Post: 'Instagram Post', Story: 'Instagram Story', 'Photo Book': 'Photo book', Frame: 'Framed print' }[section.type], margin, 132);
      ctx.fillStyle = ink;
      ctx.font = '47px Georgia, serif';
      line(ctx, section.title, margin, 193);
      const columns = section.ids.length > 2 ? 2 : 1;
      const rows = Math.ceil(section.ids.length / columns);
      const cellWidth = (area - (columns - 1) * 28) / columns;
      const cellHeight = (1084 - (rows - 1) * 22) / rows;
      for (const [i, id] of section.ids.entries()) {
        const photo = photos.get(id);
        const x = margin + i % columns * (cellWidth + 28);
        const y = 239 + Math.floor(i / columns) * (cellHeight + 22);
        if (section.type === 'Frame') {
          const ratio = plan.settings.frameWidth / plan.settings.frameHeight;
          const frameWidth = Math.min(cellWidth, (cellHeight - 45) * ratio);
          const frameHeight = frameWidth / ratio;
          await paintPhoto(ctx, photo, x + (cellWidth - frameWidth) / 2, y, frameWidth, frameHeight,
            { white: '#fff', cream: '#fff3da', black: '#222' }[plan.settings.mat]);
        } else {
          await paintPhoto(ctx, photo, x, y, cellWidth, cellHeight - 43);
        }
        ctx.fillStyle = ink;
        ctx.font = '21px system-ui, sans-serif';
        line(ctx, `${section.offset + i + 1}. ${photo.name}`, x, y + cellHeight - 10, cellWidth);
      }
      pages.push(await jpeg(canvas));
    }
    return pdfFile(pages);
  }

  async function shutterflyPhoto(photo) {
    if (photo.jpeg) return photo.jpeg.blob;
    const header = new Uint8Array(await photo.file.slice(0, 3).arrayBuffer());
    if (header[0] === 255 && header[1] === 216 && header[2] === 255) return photo.file;
    const bitmap = await createImageBitmap(photo.file);
    try {
      const scale = Math.min(1, 5000 / Math.max(bitmap.width, bitmap.height));
      const canvas = Object.assign(document.createElement('canvas'), {
        width: Math.max(1, Math.round(bitmap.width * scale)),
        height: Math.max(1, Math.round(bitmap.height * scale)),
      });
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await jpeg(canvas, .95);
    } finally {
      bitmap.close();
    }
  }

  const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    return value >>> 0;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function bookPhotos(plan, photos) {
    const ids = plan.sections.filter(section => section.type === 'Photo Book').flatMap(section => section.ids);
    if (!ids.length) throw new Error('Create a photo-book draft first.');
    const files = [];
    const directory = [];
    let length = 0;
    const digits = Math.max(3, String(ids.length).length);
    for (const [index, id] of ids.entries()) {
      const data = await shutterflyPhoto(photos.get(id));
      const name = encoder.encode(`${String(index + 1).padStart(digits, '0')}.jpg`);
      if (length + data.size + 30 + name.length > 0xffffffff) throw new Error('This book’s photos are too large for one download.');
      const checksum = crc32(new Uint8Array(await data.arrayBuffer()));
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint32(14, checksum, true);
      local.setUint32(18, data.size, true);
      local.setUint32(22, data.size, true);
      local.setUint16(26, name.length, true);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      entry.setUint16(6, 20, true);
      entry.setUint32(16, checksum, true);
      entry.setUint32(20, data.size, true);
      entry.setUint32(24, data.size, true);
      entry.setUint16(28, name.length, true);
      entry.setUint32(42, length, true);
      files.push(local.buffer, name, data);
      directory.push(entry.buffer, name);
      length += 30 + name.length + data.size;
    }
    const centralSize = directory.reduce((sum, piece) => sum + piece.byteLength, 0);
    const footer = new DataView(new ArrayBuffer(22));
    footer.setUint32(0, 0x06054b50, true);
    footer.setUint16(8, ids.length, true);
    footer.setUint16(10, ids.length, true);
    footer.setUint32(12, centralSize, true);
    footer.setUint32(16, length, true);
    return new Blob([...files, ...directory, footer.buffer], { type: 'application/zip' });
  }

  return { booklet, bookPhotos, shutterflyPhoto };
})();
