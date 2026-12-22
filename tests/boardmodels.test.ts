/* The 3D models of the boards must hold every part the bench labels, and the light the sketch drives, under the names the bench looks for. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BOARDS } from '../src/data/boards';
import type { BoardId } from '../src/types';

/** The scene tree of a .glb: the JSON in its first chunk. */
function tree(id: BoardId): { nodes: { name: string; children?: number[] }[]; scenes: { nodes: number[] }[] } {
  const b = readFileSync(new URL(`../src/assets/boards/${id}.glb`, import.meta.url));
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
}

for (const id of ['uno', 'esp32'] as const) {
  test(`the ${id} model has a group for every labelled part`, () => {
    const { nodes, scenes } = tree(id), root = nodes[scenes[0].nodes[0]], groups = root.children!.map(i => nodes[i].name);
    assert.deepEqual(groups.filter(n => n !== 'board').sort(), Object.keys(BOARDS[id].parts).sort());
    assert.ok(nodes.some(n => n.name === 'leds_builtin'));
  });
}
