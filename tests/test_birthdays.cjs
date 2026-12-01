'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dates = vm.runInNewContext(fs.readFileSync('docs/prototype/birthday-data.js', 'utf8') + '\nBirthdayDates', { Date, TextEncoder });
const person = {
  id: 'a5593d9a-7cf6-46d3-878e-4e4d0525ad61',
  name: 'Casey, Jr.; Café\\n',
  month: 12,
  day: 12,
  story: true,
  cardLead: 7
};
const workshop = 'https://example.test/prototype/#birthday-workshop';
const formatDate = date => date.toISOString().slice(0, 10);
const decFirst = new Date(2026, 11, 1, 12);

assert.ok(dates.valid(person));
assert.ok(!dates.valid({ ...person, month: 4, day: 31 }));
assert.ok(!dates.valid({ ...person, month: 2, day: 30 }));
assert.ok(!dates.valid({ ...person, cardLead: -7 }));
const ics = dates.calendar(person, workshop, decFirst);
assert.match(ics, /DTSTART:20261205T090000\r\n/);
assert.match(ics, /DTSTART:20261212T090000\r\n/);
assert.match(ics, /RRULE:FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=5\r\n/);
assert.match(ics, /SUMMARY:Send Casey\\, Jr\.\\; Café\\\\n a birthday card\r\n/);
assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 2);
assert.equal((ics.match(/CLASS:PRIVATE/g) || []).length, 2);
assert.equal((dates.calendar({ ...person, story: false, cardLead: null }, workshop, decFirst).match(/BEGIN:VEVENT/g) || []).length, 0);
assert.ok(dates.calendar({ ...person, name: 'é'.repeat(48) }, workshop, decFirst).split('\r\n')
  .every(line => Buffer.byteLength(line) <= 75));
const januaryBirthday = { ...person, month: 1, day: 5 };
assert.equal(formatDate(dates.nextDate(januaryBirthday, new Date('2026-12-30'), 7)), '2027-12-29');

const leapBirthday = { ...person, month: 2, day: 29 };
assert.ok(dates.valid(leapBirthday));
assert.equal(formatDate(dates.nextDate(leapBirthday, new Date('2027-02-01'))), '2027-02-28');
assert.equal(formatDate(dates.nextDate(leapBirthday, new Date('2028-02-01'))), '2028-02-29');
const leapIcs = dates.calendar(leapBirthday, workshop, new Date(2027, 1, 1, 12));
assert.match(leapIcs, /BYMONTH=2;BYMONTHDAY=-1\r\n/);
assert.match(leapIcs, /BYMONTH=2;BYMONTHDAY=-8\r\n/);
const marchIcs = dates.calendar({ ...person, month: 3, day: 5 }, workshop, new Date(2027, 1, 1, 12));
assert.match(marchIcs, /BYMONTH=2;BYMONTHDAY=-3\r\n/);

const scanDay = new Date('2028-02-29');
assert.ok(dates.isRecent(new Date('2027-02-28'), scanDay));
assert.ok(dates.isRecent(scanDay, scanDay));
assert.ok(!dates.isRecent(new Date('2027-02-27'), scanDay));
assert.ok(!dates.isRecent(new Date('2028-03-01'), scanDay));
assert.ok(!dates.isRecent(null, scanDay));

console.log('Birthday checks passed for yearly alerts, leap day, year boundaries, escaped names, and capture-date windows.');
