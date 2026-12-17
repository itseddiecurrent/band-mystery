import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, move, height, rise, nearby, spots, destinations, passable } from '../src/house.mjs';

test('stairs connect both floors in both directions, with no sideways entry', () => {
  const p = spawn();
  move(p, 0, -4);
  assert.ok(height(p) > 0 && height(p) < rise);
  move(p, 4, 0);
  assert.ok(p.x < 1);
  move(p, -p.x, -3.8);
  assert.equal(height(p), rise);
  assert.ok(nearby(p, spots.house));
  move(p, 0, 7.6);
  assert.equal(height(p), 0);
  assert.ok(nearby(p, spots.base));
});
test('walk through the doors, inspect bedrooms, return to the back garden', () => {
  const p = spawn();
  move(p, 0, -7.8);
  move(p, -2, 0);
  move(p, 0, 1.5);
  move(p, -3, 0);
  assert.ok(nearby(p, spots.room));
  move(p, 0, 5);
  assert.ok(p.z < 0.35);
  move(p, 0, -2.5 - p.z);
  move(p, 3, 0);
  move(p, 0, 2.5 - p.z);
  move(p, -3, 0);
  assert.ok(nearby(p, spots.girls));
  move(p, 3, 0);
  move(p, 0, -6.5);
  move(p, 2, 0);
  move(p, 0, 7.8);
  assert.equal(height(p), 0);
  move(p, -2.7, 0);
  move(p, 0, -11.2);
  assert.ok(nearby(p, spots.pier));
  move(p, 6, -2.6);
  assert.ok(nearby(p, spots.field));
});
test('all interactions are physically reachable without the overview', () => {
  const queue = [spawn()],
    seen = new Set(),
    targets = new Set();
  for (const [name, point] of Object.entries({ ...spots, ...destinations(false), garden: spots.pier })) {
    const [x, z, upper] = point;
    assert.ok(passable({ x, z, upper }), name);
    targets.add(name);
  }
  const points = { ...spots, ...destinations(false), garden: spots.pier };
  for (const p of queue) {
    const key = [Math.round(p.x * 4), Math.round(p.z * 4), !!p.upper].join();
    if (seen.has(key)) continue;
    seen.add(key);
    for (const name of targets) if (nearby(p, points[name])) targets.delete(name);
    if (!targets.size) break;
    for (const [x, z] of [
      [0.25, 0],
      [-0.25, 0],
      [0, 0.25],
      [0, -0.25],
    ]) {
      const next = { ...p };
      move(next, x, z);
      queue.push(next);
    }
  }
  assert.deepEqual([...targets], []);
});

test('house navigation covers the investigation without introducing an opening route', async () => {
  const { roomSpots } = await import('../src/house-ui.mjs');
  const { scenes, jammerSearchRoutes, nearbyScenes } = await import('../src/content.mjs');
  const locations = new Set(['tony-car', 'tony-tire-tracks']);
  for (const network of [nearbyScenes, jammerSearchRoutes]) {
    for (const [from, destinations] of Object.entries(network)) {
      locations.add(from);
      for (const id of destinations) locations.add(id);
    }
  }
  assert.deepEqual([...locations].sort(), Object.keys(roomSpots).sort());
  for (const [location, spot] of Object.entries(roomSpots)) {
    assert.ok(scenes[location]?.label, location);
    assert.ok(spots[spot], spot);
  }
  assert.equal(roomSpots.yard, 'pier');
  assert.equal(roomSpots['tony-car'], 'lot');
  assert.equal(roomSpots.arthur, 'base');
  assert.equal(roomSpots.landing, 'house');
});
