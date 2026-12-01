'use strict';

const BirthdayPhotos = (() => {
  let metadata;
  let models;

  function captureDate(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return BirthdayDates.today(value);
    const match = typeof value === 'string' && /^(\d{4})[:-](\d{2})[:-](\d{2})(?:[T ]|$)/.exec(value);
    if (!match) return null;
    const [, year, month, day] = match.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day ? date : null;
  }

  async function readCaptureDate(file) {
    try {
      metadata ||= import('./vendor/exifr-7.1.3/lite.esm.js').then(module => module.default);
      const tags = await (await metadata).parse(file, {
        ifd0: false,
        exif: { pick: ['DateTimeOriginal', 'CreateDate'] },
        reviveValues: false
      });
      return captureDate(tags?.DateTimeOriginal) || captureDate(tags?.CreateDate);
    } catch {
      return null;
    }
  }

  async function decode(url) {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }

  function shrink(image, canvas, maxSize) {
    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  }

  async function prepare(file) {
    const url = URL.createObjectURL(await PhotoFiles.forBrowser(file));
    const canvas = document.createElement('canvas');
    try {
      shrink(await decode(url), canvas, 240);
      const preview = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .83));
      if (!preview) throw new Error('Could not preview photo.');
      return { name: file.name, url, thumbnail: URL.createObjectURL(preview), date: await readCaptureDate(file) };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    } finally {
      canvas.width = canvas.height = 0;
    }
  }

  async function loadModels() {
    const api = await import('./vendor/face-api-1.7.15/face-api.esm.js');
    const path = new URL('./vendor/face-api-1.7.15/models/', document.baseURI).href;
    await api.tf.ready();
    await Promise.all([
      api.nets.tinyFaceDetector.loadFromUri(path),
      api.nets.faceLandmark68TinyNet.loadFromUri(path),
      api.nets.faceRecognitionNet.loadFromUri(path)
    ]);
    return api;
  }

  async function search(reference, photos, signal, onProgress) {
    models ||= loadModels().catch(() => {
      models = null;
      throw new Error('The face-matching model could not load. Try again or select photos manually.');
    });
    const api = await models;
    const canvas = document.createElement('canvas');
    const options = new api.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: .45 });
    const detect = async url => {
      signal.throwIfAborted();
      shrink(await decode(url), canvas, 1200);
      signal.throwIfAborted();
      return api.detectAllFaces(canvas, options).withFaceLandmarks(true).withFaceDescriptors();
    };
    const referenceUrl = URL.createObjectURL(await PhotoFiles.forBrowser(reference));
    try {
      let referenceFaces;
      try {
        referenceFaces = await detect(referenceUrl);
      } catch {
        signal.throwIfAborted();
        throw new Error('Could not open that reference photo. Try another clear photo of the person.');
      }
      if (referenceFaces.length !== 1) throw new Error('Choose a clear reference photo with exactly one visible face.');
      const referenceFace = referenceFaces[0].descriptor;
      const matches = new Set();
      let skipped = 0;
      for (const [index, photo] of photos.entries()) {
        try {
          const faces = await detect(photo.url);
          if (faces.some(face => api.euclideanDistance(face.descriptor, referenceFace) < .55)) matches.add(photo.id);
        } catch {
          signal.throwIfAborted();
          skipped++;
        }
        signal.throwIfAborted();
        onProgress(index + 1);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      return { matches, skipped };
    } finally {
      canvas.width = canvas.height = 0;
      URL.revokeObjectURL(referenceUrl);
    }
  }

  return { prepare, decode, search };
})();
