// All input sources share one clock. A short tap moves immediately, while holding
// a key or touch control never depends on the operating system's repeat delay.
export function createMotion(move, draw, clock = window) {
  const held = new Map();
  let frame = null;
  let previous = 0;
  let dirty = false;
  const speed = 4.2; // metres per second

  function schedule() {
    if (frame === null) frame = clock.requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = null;
    const dt = Math.min(50, Math.max(0, now - previous));
    previous = now;
    let x = 0,
      z = 0;
    for (const direction of held.values()) {
      x += direction[0];
      z += direction[1];
    }
    if (x || z) {
      const length = Math.hypot(x, z);
      if (dt && move(x / length, z / length, (speed * dt) / 1000)) dirty = true;
      schedule();
    }
    if (dirty) {
      dirty = false;
      draw();
    }
  }

  return {
    press(id, direction) {
      if (held.has(id)) return;
      if (!held.size) {
        previous = clock.performance.now();
        // Give even a tap shorter than one display frame a visible response.
        if (move(direction[0], direction[1], speed / 60)) dirty = true;
      }
      held.set(id, direction);
      schedule();
    },
    release(id) {
      if (held.delete(id) && held.size) schedule();
    },
    invalidate() {
      dirty = true;
      schedule();
    },
    stop() {
      held.clear();
      if (frame !== null) clock.cancelAnimationFrame(frame);
      frame = null;
      dirty = false;
    },
  };
}
