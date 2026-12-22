/* The Raspberry Pi lesson: it starts only with power and a card, and its words match its model. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARD_STAGE, PI_PART, PI_PLUGS, PI_START, type Plug } from '../src/data/pi';
import { advance, NEW_PI, pressButton, ready, togglePlug, type Pi } from '../src/state/pi';

const plug = (pi: Pi, ...what: Plug[]) => what.reduce(togglePlug, pi);
/** Lets it get as far as it can. */
const settle = (pi: Pi) => { for (let i = 0; i < 20; i++) pi = advance(pi); return pi; };

test('every part in the lesson is in the model, and every part of the model is in the lesson', () => {
  const b = readFileSync(new URL('../src/assets/boards/pi.glb', import.meta.url));
  const { nodes, scenes } = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { nodes: { name: string; children?: number[] }[]; scenes: { nodes: number[] }[] };
  const groups = nodes[scenes[0].nodes[0]].children!.map(i => nodes[i].name);
  assert.deepEqual(Object.keys(PI_PART).sort(), groups.filter(n => n !== 'board').sort());
  assert.ok(nodes.some(n => n.name === 'leds_builtin'));
  for (const s of [...PI_START, ...PI_PLUGS]) assert.ok(PI_PART[s.part], s.part);
});

test('with everything connected it starts and is ready to use', () => {
  const pi = settle(plug(NEW_PI, 'card', 'screen', 'keys', 'power'));
  assert.equal(pi.phase, 'running');
  assert.ok(ready(pi));
});

test('it runs without a screen, but is not ready to use', () => {
  const pi = settle(plug(NEW_PI, 'card', 'power'));
  assert.equal(pi.phase, 'running');
  assert.ok(!ready(pi));
  assert.ok(ready(plug(pi, 'screen', 'keys')), 'both can be plugged in while it runs');
});

test('without a card it stops at the card, and goes on when one is put in', () => {
  const pi = settle(plug(NEW_PI, 'power'));
  assert.equal(pi.phase, 'stuck');
  assert.equal(pi.stage, CARD_STAGE);
  assert.equal(settle(plug(pi, 'card')).phase, 'running');
});

test('the card stays in while it is on, and pulling the power out gets a warning', () => {
  const pi = settle(plug(NEW_PI, 'card', 'power'));
  assert.ok(plug(pi, 'card').card);
  assert.ok(plug(pi, 'card').notice);
  assert.ok(plug(pi, 'power').notice);
  assert.equal(plug(pi, 'power').phase, 'off');
});

test('the power button shuts it down, after which the power can go, or starts it again', () => {
  const down = pressButton(settle(plug(NEW_PI, 'card', 'power')));
  assert.equal(down.phase, 'standby');
  assert.equal(plug(down, 'power').notice, null);
  assert.equal(settle(pressButton(down)).phase, 'running');
  assert.equal(pressButton(NEW_PI), NEW_PI, 'with no power it does nothing');
});
