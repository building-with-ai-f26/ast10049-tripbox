'use strict';

(() => {
  const el = name => document.getElementById('birthday-' + name);
  const form = el('form');
  const fields = el('fields');
  const canvas = el('preview');
  const monthName = new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' });
  const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const pageSize = 24;
  let storageKey;
  let people = [];
  let birthday = null;
  let editingId = null;
  let photos = [];
  let picked = [];
  let matches = new Set();
  let slide = 0;
  let visibleCount = pageSize;
  let nextPhotoId = 0;
  let job = null;
  let revision = 0;
  let decodedPhoto = null;
  let decodedImage = null;

  const option = (title, value) => new Option(title, value);
  const status = (id, message) => { el(id).textContent = message; };
  const upcoming = person => BirthdayDates.nextDate(person, BirthdayDates.today());

  el('month').append(option('Choose month', ''));
  for (let month = 1; month <= 12; month++) {
    el('month').append(option(monthName.format(Date.UTC(2024, month - 1)), month));
  }
  function setDays(day) {
    const month = Number(el('month').value);
    const lastDay = month ? BirthdayDates.monthLength(2024, month) : 0;
    el('day').replaceChildren(option('Choose day', ''));
    for (let day = 1; day <= lastDay; day++) el('day').append(option(day, day));
    el('day').value = Number(day) <= lastDay ? day || '' : '';
    el('day').disabled = !month;
  }

  function edit(person = null) {
    editingId = person?.id || null;
    status('form-title', person ? 'Edit birthday' : 'Add a birthday');
    el('name').value = person?.name || '';
    el('month').value = person?.month || '';
    setDays(person?.day);
    el('story-reminder').checked = person?.story ?? true;
    el('card-lead').value = person ? person.cardLead ?? '' : '7';
    el('remove').hidden = el('cancel-edit').hidden = !person;
  }

  function readBirthdays() {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(saved) ? saved.filter(BirthdayDates.valid) : [];
  }

  function loadBirthdays(preferredId = birthday?.id) {
    try {
      people = readBirthdays();
      if (editingId && !people.some(person => person.id === editingId)) edit();
    } catch {
      people = [];
      status('save-status', 'Saved birthdays could not be opened in this browser.');
    }
    showBirthdays(preferredId);
  }

  function showBirthdays(preferredId) {
    const sorted = people.slice().sort((a, b) => upcoming(a) - upcoming(b) || a.name.localeCompare(b.name));
    const selected = sorted.find(person => person.id === preferredId) || sorted[0] || null;
    el('empty').hidden = sorted.length > 0;
    el('people').replaceChildren(...sorted.map(person => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.person = person.id;
      const name = textElement('strong', person.name);
      const date = upcoming(person);
      const remaining = BirthdayDates.daysUntil(date, BirthdayDates.today());
      const timing = remaining === 0 ? 'Today' : remaining === 1 ? 'Tomorrow' : 'In ' + remaining + ' days';
      button.append(name, textElement('span', shortDate.format(date) + ' · ' + timing));
      button.addEventListener('click', () => showPerson(person));
      row.append(button);
      return row;
    }));
    showPerson(selected);
  }

  function clearReference() {
    el('face-consent').checked = false;
    el('reference').value = '';
    el('include-unknown').checked = false;
    el('find').disabled = true;
    el('reference').disabled = true;
    el('face-search').open = false;
    clearMatches();
  }

  function clearMatches() {
    matches.clear();
    if (el('filter').value === 'matches') el('filter').value = 'all';
    status('face-status', '');
  }

  function showPerson(person) {
    const changed = birthday?.id !== person?.id || birthday?.name !== person?.name;
    birthday = person;
    el('maker').hidden = !person;
    el('reminders').hidden = !person || (!person.story && person.cardLead === null);
    for (const button of el('people').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.person === person?.id));
    }
    if (changed) {
      job?.abort();
      if (editingId && editingId !== person?.id) edit();
      clearReference();
      picked = [];
      slide = 0;
      decodedPhoto = decodedImage = null;
      el('filter').value = 'all';
      el('format').value = 'story';
      el('greeting').value = person ? 'Happy birthday, ' + person.name + '!' : '';
      el('message').value = '';
      renderPhotos(true);
      renderDraft();
    }
    status('maker-title', person ? 'Make something for ' + person.name : '');
    if (!person) {
      status('reminder-dates', '');
      return;
    }
    const from = BirthdayDates.today();
    const reminders = [];
    if (person.cardLead !== null) reminders.push('Send a card ' + fullDate.format(BirthdayDates.nextDate(person, from, person.cardLead)));
    if (person.story) reminders.push('Post a Story ' + fullDate.format(upcoming(person)));
    status('reminder-dates', reminders.join(' · '));
  }

  function clearPhotos() {
    for (const photo of photos) {
      URL.revokeObjectURL(photo.url);
      URL.revokeObjectURL(photo.thumbnail);
    }
    photos = [];
    picked = [];
    slide = 0;
    decodedPhoto = decodedImage = null;
    el('files').value = '';
    el('filter').value = 'all';
    clearReference();
    status('import-status', 'You can add more photos in batches.');
    renderPhotos(true);
    renderDraft();
  }

  function useAccount(session) {
    const key = 'tripbox.birthdays.v1:' + (session?.user?.id || 'guest');
    if (storageKey === key) return;
    job?.abort();
    storageKey = key;
    birthday = null;
    edit();
    status('save-status', '');
    clearPhotos();
    loadBirthdays(null);
  }

  function saveBirthdays(change, preferredId, message) {
    let next;
    try {
      next = change(readBirthdays());
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      status('save-status', 'Could not save your change. Check this browser’s site storage and try again.');
      return;
    }
    people = next;
    edit();
    showBirthdays(preferredId);
    status('save-status', message);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const person = {
      id: editingId || crypto.randomUUID(),
      name: el('name').value.trim(),
      month: Number(el('month').value),
      day: Number(el('day').value),
      story: el('story-reminder').checked,
      cardLead: el('card-lead').value === '' ? null : Number(el('card-lead').value)
    };
    if (!BirthdayDates.valid(person)) {
      status('save-status', 'Enter a name and choose a valid birthday.');
      return;
    }
    saveBirthdays(list => [...list.filter(item => item.id !== person.id), person], person.id,
      editingId ? 'Birthday updated. Update any imported reminders in your calendar.' : 'Birthday saved.');
  });
  el('month').addEventListener('change', () => setDays(el('day').value));
  el('edit').addEventListener('click', () => {
    edit(birthday);
    el('name').focus();
  });
  el('cancel-edit').addEventListener('click', () => edit());
  el('remove').addEventListener('click', () => {
    if (!editingId || !window.confirm('Remove this birthday from this browser?')) return;
    saveBirthdays(list => list.filter(person => person.id !== editingId), null,
      'Birthday removed. Remove any imported reminders from your calendar.');
  });
  el('calendar').addEventListener('click', () => {
    if (!birthday) return;
    const url = new URL(location.href);
    url.search = '';
    url.hash = 'birthday-workshop';
    const file = new Blob([BirthdayDates.calendar(birthday, url.href)], { type: 'text/calendar;charset=utf-8' });
    saveFile(file, 'tripbox-birthday-reminders.ics');
  });

  function updateControls() {
    const busy = Boolean(job);
    fields.disabled = busy;
    for (const button of el('people').querySelectorAll('button')) button.disabled = busy;
    for (const name of ['edit', 'choose', 'files', 'clear', 'face-consent', 'include-unknown']) el(name).disabled = busy;
    el('reference').disabled = busy || !el('face-consent').checked;
    el('find').disabled = el('reference').disabled || !el('reference').files.length || !photos.length;
  }

  function visiblePhotos() {
    const filter = el('filter').value;
    if (filter === 'matches') return photos.filter(photo => matches.has(photo.id));
    if (filter === 'recent') {
      const from = BirthdayDates.today();
      return photos.filter(photo => BirthdayDates.isRecent(photo.date, from));
    }
    return photos;
  }

  function showPhotoCount(visible) {
    const count = Math.min(visible.length, visibleCount);
    status('photo-count', count + ' of ' + visible.length + ' shown · ' + picked.length + ' selected');
  }

  function renderPhotos(reset = false) {
    if (reset) visibleCount = pageSize;
    const visible = visiblePhotos();
    el('photo-browser').hidden = !photos.length;
    el('more').hidden = visible.length <= visibleCount;
    el('more').textContent = 'Show more photos (' + Math.min(visibleCount, visible.length) + ' of ' + visible.length + ' shown)';
    el('use-matches').hidden = !matches.size;
    showPhotoCount(visible);
    const cards = visible.slice(0, visibleCount).map(photo => {
      const card = document.createElement('label');
      card.className = 'birthday-photo';
      const image = new Image();
      image.loading = 'lazy';
      image.src = photo.thumbnail;
      image.alt = '';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = picked.includes(photo);
      check.addEventListener('change', () => {
        const currentSlide = picked[slide];
        picked = check.checked ? [...picked, photo] : picked.filter(item => item !== photo);
        slide = picked.includes(currentSlide) ? picked.indexOf(currentSlide) : Math.max(0, Math.min(slide, picked.length - 1));
        showPhotoCount(visible);
        renderDraft();
      });
      const caption = document.createElement('span');
      caption.append(textElement('strong', photo.name), textElement('small', photo.date ? fullDate.format(photo.date) : 'Capture date unknown'));
      card.append(image, check, caption);
      return card;
    });
    el('photo-grid').replaceChildren(...cards);
    updateControls();
  }

  el('filter').addEventListener('change', () => renderPhotos(true));
  el('more').addEventListener('click', () => {
    const lastVisible = visibleCount;
    visibleCount += pageSize;
    renderPhotos();
    el('photo-grid').querySelectorAll('input')[lastVisible]?.focus();
  });
  el('clear').addEventListener('click', clearPhotos);
  el('choose').addEventListener('click', () => el('files').click());
  el('use-matches').addEventListener('click', () => {
    const alreadyPicked = new Set(picked);
    picked.push(...photos.filter(photo => matches.has(photo.id) && !alreadyPicked.has(photo)));
    renderPhotos();
    renderDraft();
  });
  el('files').addEventListener('change', async () => {
    const files = [...el('files').files];
    el('files').value = '';
    if (!files.length || job) return;
    const controller = new AbortController();
    job = controller;
    updateControls();
    status('import-status', 'Adding ' + files.length + ' photos…');
    let rejected = 0;
    try {
      for (const file of files) {
        if (controller.signal.aborted) return;
        try {
          const photo = await BirthdayPhotos.prepare(file);
          if (controller.signal.aborted) {
            URL.revokeObjectURL(photo.url);
            URL.revokeObjectURL(photo.thumbnail);
            return;
          }
          photos.push({ ...photo, id: nextPhotoId++ });
        } catch {
          rejected++;
        }
      }
      clearMatches();
      el('filter').value = 'all';
      const count = photos.length === 1 ? '1 photo added.' : photos.length + ' photos added.';
      status('import-status', count + (rejected ? ' ' + rejected + ' could not be opened. Try a fresh copy or export that photo as JPEG.' : ''));
    } finally {
      job = null;
      renderPhotos(true);
    }
  });

  el('face-consent').addEventListener('change', () => {
    if (!el('face-consent').checked) {
      el('reference').value = '';
      clearMatches();
      renderPhotos(true);
    }
    updateControls();
  });
  el('reference').addEventListener('change', () => {
    clearMatches();
    renderPhotos(true);
  });
  el('stop').addEventListener('click', () => job?.abort());
  el('find').addEventListener('click', async () => {
    const reference = el('reference').files[0];
    if (job || !reference || !el('face-consent').checked) return;
    const from = BirthdayDates.today();
    const unknown = photos.filter(photo => !photo.date).length;
    const includeUnknown = el('include-unknown').checked;
    const eligible = photos.filter(photo => BirthdayDates.isRecent(photo.date, from) || (!photo.date && includeUnknown));
    const skippedDates = !includeUnknown && unknown ? ' Include photos with no capture date to add ' + unknown + ' more to the search.' : '';
    if (!eligible.length) {
      status('face-status', 'No photos with a capture date in the past year.' + skippedDates + ' Add photos or select them manually.');
      return;
    }
    const controller = new AbortController();
    const startingAccount = storageKey;
    job = controller;
    updateControls();
    status('face-status', 'Preparing to scan ' + eligible.length + ' photos in this browser…');
    const progress = el('progress');
    progress.hidden = el('stop').hidden = false;
    progress.max = eligible.length;
    progress.value = 0;
    try {
      const result = await BirthdayPhotos.search(reference, eligible, controller.signal, value => {
        progress.value = value;
        if (value === 1 || value % 10 === 0) status('face-status', 'Scanned ' + value + ' of ' + eligible.length + ' photos…');
      });
      controller.signal.throwIfAborted();
      matches = result.matches;
      el('filter').value = matches.size ? 'matches' : 'all';
      const summary = matches.size ? matches.size + ' possible matches in ' + eligible.length + ' photos. Review them before using.' : 'No possible matches. You can still select photos manually.';
      const unreadable = result.skipped ? ' ' + result.skipped + ' could not be scanned.' : '';
      status('face-status', summary + skippedDates + unreadable);
    } catch (error) {
      if (storageKey === startingAccount) {
        status('face-status', controller.signal.aborted ? 'Search stopped. You can still select photos manually.' : error.message);
      }
    } finally {
      progress.hidden = el('stop').hidden = true;
      job = null;
      renderPhotos(true);
    }
  });

  function renderDraft() {
    const story = el('format').value === 'story';
    el('story-controls').hidden = !story || picked.length === 0;
    status('slide-count', 'Slide ' + (slide + 1) + ' of ' + picked.length);
    el('prev-slide').disabled = el('earlier').disabled = slide <= 0;
    el('next-slide').disabled = el('later').disabled = slide >= picked.length - 1;
    el('card-photo-label').hidden = story || picked.length === 0;
    const cardPhoto = el('card-photo');
    const previous = cardPhoto.value;
    cardPhoto.replaceChildren(...picked.map(photo => option(photo.name, photo.id)));
    if (picked.some(photo => String(photo.id) === previous)) cardPhoto.value = previous;
    status('download', story ? 'Download Story slide (PNG)' : 'Download birthday card (PNG)');
    drawPreview();
  }

  async function drawPreview() {
    const current = ++revision;
    const isStory = el('format').value === 'story';
    const format = isStory ? CardStudio.story : CardStudio.formats.birthday;
    const photo = isStory ? picked[slide] : picked.find(item => String(item.id) === el('card-photo').value);
    el('download').disabled = true;
    el('format-help').hidden = true;
    el('print').hidden = true;
    el('no-preview').hidden = Boolean(photo);
    if (!photo) {
      canvas.hidden = true;
      canvas.width = canvas.height = 0;
      status('draft-status', '');
      return;
    }
    try {
      const image = photo === decodedPhoto ? decodedImage : await BirthdayPhotos.decode(photo.url);
      if (current !== revision) return;
      decodedPhoto = photo;
      decodedImage = image;
      const ppi = CardStudio.paint(canvas, image, format, el('greeting').value, el('message').value);
      canvas.setAttribute('aria-label', format.title + ' preview');
      canvas.hidden = el('download').disabled = el('format-help').hidden = false;
      el('print').hidden = isStory;
      status('format-help', isStory
        ? '1080 × 1920 px. In Instagram, choose Story and upload your downloaded slides in order.'
        : '1500 × 2100 px for a 5 × 7 card front. Check the crop and print quality in your printer’s preview.');
      status('draft-status', !isStory && ppi < 200 ? 'This photo may look soft in print. Choose a higher-resolution one if you can.' : '');
    } catch (error) {
      if (current !== revision) return;
      canvas.hidden = true;
      status('draft-status', error.message || 'Could not preview this photo. Choose another.');
    }
  }

  el('format').addEventListener('change', renderDraft);
  el('card-photo').addEventListener('change', drawPreview);
  for (const name of ['greeting', 'message']) el(name).addEventListener('input', drawPreview);
  for (const [name, delta, reorder] of [
    ['prev-slide', -1, false], ['next-slide', 1, false], ['earlier', -1, true], ['later', 1, true]
  ]) {
    el(name).addEventListener('click', () => {
      const next = slide + delta;
      if (next < 0 || next >= picked.length) return;
      if (reorder) [picked[next], picked[slide]] = [picked[slide], picked[next]];
      slide = next;
      renderDraft();
    });
  }
  el('download').addEventListener('click', async () => {
    const current = revision;
    const name = el('format').value === 'story' ? 'tripbox-birthday-story-' + (slide + 1) + '.png' : 'tripbox-birthday-card.png';
    el('download').disabled = true;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (current !== revision) return;
      if (!blob) throw new Error('Could not create the PNG. Try downloading again.');
      saveFile(blob, name);
      status('draft-status', 'PNG ready to save.');
    } catch (error) {
      if (current === revision) status('draft-status', error.message);
    } finally {
      if (current === revision) el('download').disabled = false;
    }
  });

  useAccount(window.TripboxAccount?.session);
  window.addEventListener('tripbox-auth-change', event => useAccount(event.detail));
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) loadBirthdays();
  });
})();
