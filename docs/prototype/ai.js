'use strict';

(() => {
  const button = $('ai-draft');
  const consent = $('ai-consent');
  const status = $('ai-status');
  const reconnect = $('ai-reconnect');
  const local = location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname);
  const base = local ? location.origin : document.querySelector('meta[name="tripbox-draft-api"]').content;
  const formats = { post: 'Post', story: 'Story', book: 'Photo Book', frame: 'Frame' };
  let ready = false;
  let sending = false;
  let maxPhotos = 60;

  function syncControls() {
    const count = photos.filter(photo => !photo.excluded).length;
    consent.disabled = !ready || sending;
    button.disabled = !ready || sending || importing || examplesBusy || !consent.checked || count === 0 || count > maxPhotos;
    if (ready && !sending) {
      status.textContent = count > maxPhotos
        ? `AI can review up to ${maxPhotos} photos at once. Skip some photos or use browser suggestions below.`
        : count ? `${count} ${count === 1 ? 'photo' : 'photos'} ready for an AI draft.` : 'Add trip photos to start.';
    }
  }

  async function connect() {
    ready = false;
    reconnect.hidden = true;
    syncControls();
    if (!base) {
      status.textContent = 'AI drafting is being connected. Browser suggestions are available below.';
      return;
    }
    status.textContent = 'Connecting to AI. It may take up to a minute after inactivity.';
    try {
      const response = await fetch(new URL('/api/status', base), { signal: AbortSignal.timeout(70000) });
      if (!response.ok) throw new Error();
      const health = await response.json();
      ready = health.configured === true;
      if (Number.isInteger(health.max_draft_photos)) maxPhotos = health.max_draft_photos;
      status.textContent = ready ? '' : 'AI is being set up. Try again shortly.';
    } catch {
      status.textContent = 'Couldn’t connect to AI. Reconnect or use browser suggestions below.';
    } finally {
      syncControls();
      reconnect.hidden = ready;
    }
  }

  function jpegData(canvas) {
    for (const quality of [.82, .68, .52]) {
      const encoded = canvas.toDataURL('image/jpeg', quality);
      if (encoded.length < 460000) return encoded;
    }
    throw new Error('Couldn’t prepare these previews. Try a smaller batch.');
  }

  async function photoSheet(items, labels) {
    const columns = Math.min(items.length, 3);
    const tileWidth = 324;
    const tileHeight = 258;
    const sheet = document.createElement('canvas');
    sheet.width = columns * tileWidth;
    sheet.height = Math.ceil(items.length / columns) * tileHeight;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#30283c';
    for (const [index, item] of items.entries()) {
      const x = (index % columns) * tileWidth + 10;
      const y = Math.floor(index / columns) * tileHeight + 10;
      const bitmap = await createImageBitmap(item.blob);
      try {
        const scale = Math.min((tileWidth - 20) / bitmap.width, (tileHeight - 48) / bitmap.height);
        const w = bitmap.width * scale;
        const h = bitmap.height * scale;
        ctx.drawImage(bitmap, x + (tileWidth - 20 - w) / 2, y + (tileHeight - 48 - h) / 2, w, h);
        ctx.fillText(labels(index, item), x + 8, y + tileHeight - 22);
      } finally {
        bitmap.close();
      }
    }
    return jpegData(sheet);
  }

  function applyDraft(result, config) {
    const best = new Map(result.groups.map(group => [group.best, group]));
    const assigned = new Map();
    const albums = {};
    for (const [field, purpose] of Object.entries(formats)) {
      const ordered = result.order[field];
      const pinned = photos.filter(photo => !photo.excluded && photo.manualLabels?.has(purpose) && !ordered.includes(photo.id));
      albums[purpose] = [...pinned.map(photo => photo.id), ...ordered];
      for (const id of ordered) {
        if (!assigned.has(id)) assigned.set(id, new Set());
        assigned.get(id).add(purpose);
      }
    }
    for (const photo of photos) {
      photo.autoLabels = assigned.get(photo.id) || new Set();
      photo.labels = new Set([...(photo.manualLabels || []), ...photo.autoLabels]);
      photo.selected = !photo.excluded && (Boolean(photo.manualKeep) || photo.labels.size > 0);
      photo.reason = assigned.has(photo.id) ? best.get(photo.id).reason : '';
    }
    draftPlan = planFromAlbums(albums, config);
    draftPlan.aiGroups = result.groups.filter(group => group.alternates.length);
    const alternates = draftPlan.aiGroups.reduce((count, group) => count + group.alternates.length, 0);
    $('draft-status').textContent = alternates
      ? `Your AI draft is ready. AI chose a lead shot for each similar group and left ${alternates} ${alternates === 1 ? 'alternate' : 'alternates'} for review.`
      : 'Your AI draft is ready. Review the order and adjust any picks you’d like to change.';
    render();
    renderDrafts();
    location.hash = '#drafts-section';
  }

  consent.addEventListener('change', syncControls);
  reconnect.addEventListener('click', connect);
  new MutationObserver(syncControls).observe($('grid'), { childList: true });
  button.addEventListener('click', async () => {
    if (button.disabled || sending) return;
    const version = draftInputsVersion;
    const candidates = photos.filter(photo => !photo.excluded);
    const refs = referenceLibrary.length <= 6
      ? [...referenceLibrary]
      : Array.from({ length: 6 }, (_, index) => referenceLibrary[Math.round(index * (referenceLibrary.length - 1) / 5)]);
    const config = settings();
    const slots = {
      post: Math.min(config.posts * config.perPost, candidates.length),
      story: Math.min(config.stories, candidates.length),
      book: Math.min(config.pages * config.perPage, candidates.length),
      frame: Math.min(config.frames, candidates.length),
    };
    if (!Object.values(slots).some(Boolean)) {
      status.textContent = 'Choose at least one draft format in the options below.';
      return;
    }
    sending = true;
    syncControls();
    status.textContent = 'Preparing small previews…';
    try {
      const sheets = [];
      for (let offset = 0; offset < candidates.length; offset += 12) {
        const batch = candidates.slice(offset, offset + 12);
        const image = await photoSheet(batch, (_, item) => `Photo ${item.id}`);
        sheets.push({ ids: batch.map(photo => photo.id), image });
      }
      const style = refs.length ? await photoSheet(refs, index => `Style reference ${index + 1}`) : null;
      if (version !== draftInputsVersion) throw new Error('Your photo choices changed. Start a new AI draft.');
      status.textContent = 'AI is comparing similar shots and putting your drafts in order…';
      const response = await fetch(new URL('/api/draft', base), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheets, style, slots,
          preferences: { mix: config.people, color: config.colors === 'examples' ? 'natural' : config.colors,
            frame: [config.frameWidth, config.frameHeight] },
        }),
        signal: AbortSignal.timeout(100000),
      });
      if (!response.headers.get('Content-Type')?.includes('application/json')) {
        throw new Error('The AI service is starting or unavailable. Try again shortly.');
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'AI could not finish this draft.');
      if (version !== draftInputsVersion) throw new Error('Your photo choices changed. Start a new AI draft.');
      applyDraft(result, config);
      consent.checked = false;
      status.textContent = 'Your AI draft is ready.';
    } catch (error) {
      status.textContent = error.name === 'TimeoutError'
        ? 'AI took too long. Your photos are still here. Try again.'
        : error.message || 'AI could not finish this draft. Please try again.';
    } finally {
      sending = false;
      const message = status.textContent;
      syncControls();
      status.textContent = message;
    }
  });
  connect();
})();
