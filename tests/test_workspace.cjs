'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const node = () => ({ hidden: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } });
const ids = Object.fromEntries(['dashboard','taste','project-options','gallery','groups','drafts-section','card-studio','birthday-workshop'].map(id => [id, node()]));
const photos = node(), setup = Object.assign(node(), { querySelector: () => photos });
let focusedDrafts = false, scrolledToDrafts = false;
ids['drafts-heading'] = {
  focus({ preventScroll }) {
    assert.equal(ids['drafts-section'].hidden, false);
    assert.equal(preventScroll, true);
    focusedDrafts = true;
  },
  scrollIntoView() { scrolledToDrafts = true; }
};
let focusedBirthdays = false;
ids['birthday-heading'] = {
  focus() {
    assert.equal(ids['birthday-workshop'].hidden, false);
    focusedBirthdays = true;
  },
  scrollIntoView() {}
};
const links = ['#home','#start','#gallery','#drafts-section','#card-studio','#taste','#birthday-workshop'].map(hash => Object.assign(node(), {hash}));
const nav = { querySelectorAll: () => links };
const callbacks = {};
const context = { location: { hash: '' }, window: { addEventListener: (event, fn) => { callbacks[event] = fn; } },
  document: { documentElement: { classList: { add() {} } }, getElementById: id => ids[id],
    querySelector: selector => selector === '.app-nav' ? nav : setup } };
vm.runInNewContext(fs.readFileSync('docs/prototype/workspace.js','utf8'), context);
assert.equal(ids.dashboard.hidden, false);
assert.equal(setup.hidden, true);
context.location.hash = '#start'; callbacks.hashchange();
assert.equal(photos.hidden, false); assert.equal(ids['project-options'].hidden, false);
assert.equal(ids.taste.hidden, true); assert.equal(ids.gallery.hidden, true);
context.location.hash = '#gallery'; callbacks.hashchange();
assert.equal(ids.gallery.hidden, false); assert.equal(ids.groups.hidden, false);
assert.equal(ids['project-options'].hidden, true);
context.location.hash = '#drafts-section'; callbacks.hashchange();
assert.equal(ids['drafts-section'].hidden, false);
assert.equal(ids.gallery.hidden, true);
assert.equal(focusedDrafts, true);
assert.equal(scrolledToDrafts, true);
context.location.hash = '#taste'; callbacks.hashchange();
assert.equal(ids.taste.hidden, false); assert.equal(photos.hidden, true);
context.location.hash = '#card-studio'; callbacks.hashchange();
assert.equal(ids['card-studio'].hidden, false);
assert.equal(links[4].attrs['aria-current'], 'page');
context.location.hash = '#birthday-workshop'; callbacks.hashchange();
assert.equal(ids['birthday-workshop'].hidden, false);
assert.equal(ids['card-studio'].hidden, true);
assert.equal(links[6].attrs['aria-current'], 'page');
assert.equal(focusedBirthdays, true);
console.log('Workspace navigation checks passed.');
