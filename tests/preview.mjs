import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) {
  assert(ids.has(anchor), 'Missing destination ' + anchor);
}
const assets = [...html.matchAll(/src="(assets\/[^"]+)"/g)];
assert.equal(assets.length, 6);
for (const [, file] of assets) {
  const data = readFileSync(new URL('../' + file, import.meta.url));
  assert.equal(data.subarray(1, 4).toString(), 'PNG', file);
}

// The drawing API is stubbed. Playback is driven by a simulated 25 Hz clock.
const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const context = new Proxy({
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  createLinearGradient: gradient,
  createRadialGradient: gradient
}, { get: (obj, key) => key in obj ? obj[key] : noop });

class Element {
  children = [];
  style = {};
  classes = new Set();
  classList = {
    contains: key => this.classes.has(key),
    toggle: (key, on = !this.classes.has(key)) => {
      if (on) this.classes.add(key);
      else this.classes.delete(key);
      return on;
    }
  };
  addEventListener() {}
  scrollIntoView() {}
  getContext() { return context; }
  add(item) { this.children.push(item); }
  append(item) { this.add(item); }
  replaceChildren() { this.children = []; }
  setAttribute(key, value) { this[key] = value; }
}

const elements = new Map();
function get(id) {
  assert(ids.has(id), 'Missing element ' + id);
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
}
let frame, now = 1;
const env = {
  window: { matchMedia: () => ({ matches: false }) },
  document: {
    body: new Element(), hidden: false, addEventListener: noop,
    getElementById: get, createElement: () => new Element(),
    querySelectorAll: () => [], querySelector: s => get(s.slice(1))
  },
  Option: Element,
  requestAnimationFrame(fn) { frame = fn; return 1; },
  setTimeout(fn) { fn(); }
};
for (const file of ['src/atlas.js', 'src/weather.js']) {
  runInNewContext(read(file), env, { filename: file });
}
const picker = get('skyProfile'), buttons = get('skySteps');
const hour = get('skyWhen'), sky = get('skyWhat');
assert.equal(get('skyState').textContent, 'Dusk  ·  Clear');
assert.equal(picker.children.length, 12);
const sequences = [];
for (let i = 0; i < picker.children.length; i++) {
  picker.selectedIndex = i;
  picker.onchange();
  const states = [];
  for (const button of buttons.children) {
    button.onclick();
    assert.equal(button['aria-pressed'], 'true');
    assert(button.innerHTML.includes(hour.value) && button.innerHTML.includes(sky.value));
    assert(get('skyNote').textContent.length > 10);
    states.push([hour.value, sky.value]);
  }
  assert.equal(states.length, i === 0 ? 7 : i === 11 ? 6 : 3);
  sequences.push(states);
  get('skyNext').onclick();
  assert.equal(buttons.children[0]['aria-pressed'], 'true');
  get('playSky').onclick();
  for (let step = 0; step < 155; step++) {
    const tick = frame;
    frame = null;
    tick(now += 40);
  }
  assert.equal(buttons.children[1]['aria-pressed'], 'true');
  get('playSky').onclick();
}
assert.equal(new Set(sequences.slice(1, 11).map(s => JSON.stringify(s))).size, 10);
assert.equal(new Set(sequences[11].map(q => q[0])).size, 4);
assert.equal(new Set(sequences[11].map(q => q[1])).size, 6);
for (const light of ['Dawn', 'Day', 'Dusk', 'Night']) {
  for (const weather of ['Clear', 'Rain', 'Cloud', 'Wind', 'Mist', 'Storm']) {
    hour.value = light;
    sky.value = weather;
    sky.onchange();
    assert.equal(get('skyState').textContent, light + '  ·  ' + weather);
  }
}
get('skyCalm').checked = true;
get('skyCalm').onchange();
assert(get('sky').classList.contains('calm'));
for (const enlarged of [true, false]) {
  get('skyBig').onclick();
  assert.equal(get('sky').classList.contains('large'), enlarged);
}
console.log('Passed 43 sequence steps, 24 light/weather settings, controls, links and artwork.');
