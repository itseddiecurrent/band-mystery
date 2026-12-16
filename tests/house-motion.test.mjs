import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotion } from '../src/house-motion.mjs';

function setup() {
  let time = 0;
  let pending;
  const clock = {
    performance: { now: () => time },
    requestAnimationFrame(fn) {
      assert.equal(pending, undefined, 'only one frame may be pending');
      pending = fn;
      return 1;
    },
    cancelAnimationFrame() {
      pending = undefined;
    },
  };
  const state = { x: 0, z: 0, draws: 0 };
  const motion = createMotion(
    (x, z, distance) => {
      state.x += x * distance;
      state.z += z * distance;
      return true;
    },
    () => state.draws++,
    clock,
  );
  function tick(elapsed = 1000 / 60) {
    time += elapsed;
    const frame = pending;
    pending = undefined;
    frame?.(time);
  }
  return { motion, state, tick };
}

test('held movement starts without OS repeats and covers the same distance at different refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const { motion, state, tick } = setup();
    motion.press('KeyW', [0, -1]);
    const start = state.z;
    for (let i = 0; i < hz; i++) {
      if (i % 3 === 0) motion.press('KeyW', [0, -1]);
      tick(1000 / hz);
    }
    assert.equal(state.draws, hz);
    assert.ok(Math.abs(start - state.z - 4.2) < 1e-6);
    motion.release('KeyW');
    tick();
    assert.equal(state.draws, hz);
  }
});

test('keyboard and touch can combine, cancel and resume without diagonal acceleration', () => {
  const { motion, state, tick } = setup();
  motion.press(1, [1, 0]);
  motion.press('KeyW', [0, -1]);
  const x = state.x;
  tick(50);
  assert.ok(Math.abs(Math.hypot(state.x - x, state.z) - 0.21) < 1e-6);
  motion.release('KeyW');
  motion.press(2, [-1, 0]);
  tick();
  const stopped = state.x;
  tick();
  assert.equal(state.x, stopped);
  motion.release(2);
  tick(500);
  assert.ok(Math.abs(state.x - stopped - 0.21) < 1e-6);
  motion.stop();
  tick();
  assert.equal(state.draws, 2);
});

test('a tap between frames is retained and drag events share a single redraw', () => {
  const { motion, state, tick } = setup();
  motion.press(2, [1, 0]);
  motion.release(2);
  for (let i = 0; i < 50; i++) motion.invalidate();
  tick();
  assert.equal(state.draws, 1);
  assert.ok(state.x > 0);
  tick();
  assert.equal(state.draws, 1);
  motion.invalidate();
  motion.stop();
  tick();
  assert.equal(state.draws, 1);
});
