'use strict';

const BirthdayDates = (() => {
  const dayMs = 86_400_000;
  const cardLeadDays = [0, 1, 3, 7, 14];
  const monthLength = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
  const shift = (date, days) => new Date(date.getTime() + days * dayMs);

  function today(now = new Date()) {
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  function birthday(person, year) {
    const { month, day } = person;
    return new Date(Date.UTC(year, month - 1, Math.min(day, monthLength(year, month))));
  }

  function nextDate(person, from, leadDays = 0) {
    const year = from.getUTCFullYear();
    for (let offset = 0; offset <= 2; offset++) {
      const date = shift(birthday(person, year + offset), -leadDays);
      if (date >= from) return date;
    }
  }

  function daysUntil(date, from) {
    return (date - from) / dayMs;
  }

  function isRecent(date, from) {
    if (!date) return false;
    const cutoff = birthday({ month: from.getUTCMonth() + 1, day: from.getUTCDate() }, from.getUTCFullYear() - 1);
    return date >= cutoff && date <= from;
  }

  function valid(person) {
    return typeof person?.id === 'string' && /^[a-f0-9-]{36}$/.test(person.id)
      && typeof person.name === 'string' && person.name.trim() !== '' && person.name.length <= 48
      && Number.isInteger(person.month) && person.month >= 1 && person.month <= 12
      && Number.isInteger(person.day) && person.day >= 1 && person.day <= monthLength(2024, person.month)
      && typeof person.story === 'boolean' && (person.cardLead === null || cardLeadDays.includes(person.cardLead));
  }

  function escapeText(value) {
    return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[;,]/g, '\\$&')
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');
  }

  function foldLine(line) {
    const encoder = new TextEncoder();
    let bytes = 0;
    let folded = '';
    for (const character of line) {
      const length = encoder.encode(character).length;
      if (bytes + length > 75) {
        folded += '\r\n ';
        bytes = 1;
      }
      folded += character;
      bytes += length;
    }
    return folded;
  }

  function calendar(person, workshopUrl, now = new Date()) {
    const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const from = today(now);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TripBox//Birthday Workshop//EN', 'CALSCALE:GREGORIAN'];
    const addEvent = (kind, title, leadDays) => {
      const date = nextDate(person, from, leadDays);
      const start = date.toISOString().slice(0, 10).replace(/-/g, '');
      const normal = shift(birthday(person, 2025), -leadDays);
      const leap = shift(birthday(person, 2024), -leadDays);
      const month = normal.getUTCMonth() + 1;
      // A February reminder that shifts in leap years recurs from the end of the month.
      const day = normal.getUTCDate() === leap.getUTCDate() ? normal.getUTCDate() : normal.getUTCDate() - 29;
      lines.push(
        'BEGIN:VEVENT',
        'UID:' + person.id + '-' + kind + '@tripbox',
        'DTSTAMP:' + stamp,
        'DTSTART:' + start + 'T090000',
        'DURATION:PT15M',
        'RRULE:FREQ=YEARLY;BYMONTH=' + month + ';BYMONTHDAY=' + day,
        'SUMMARY:' + escapeText(title),
        'DESCRIPTION:' + escapeText('Make your draft in Birthday Workshop.\n' + workshopUrl),
        'CLASS:PRIVATE',
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:PT0M',
        'DESCRIPTION:' + escapeText(title),
        'END:VALARM',
        'END:VEVENT'
      );
    };
    if (person.cardLead !== null) addEvent('card', 'Send ' + person.name + ' a birthday card', person.cardLead);
    if (person.story) addEvent('story', 'Post a birthday Story for ' + person.name, 0);
    lines.push('END:VCALENDAR', '');
    return lines.map(foldLine).join('\r\n');
  }

  return { monthLength, shift, today, nextDate, daysUntil, isRecent, valid, calendar };
})();
