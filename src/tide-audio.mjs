// Two sound checks. The difference between the decks is audible and visible.
let context;
export function audition(shift, delay) {
  if (!globalThis.AudioContext) return;
  context ??= new AudioContext();
  context.resume();
  for (const [time, hz] of [
    [delay, 196],
    [shift, 293.66],
  ]) {
    for (let i = 0; i < 3; i++) {
      const osc = context.createOscillator(),
        gain = context.createGain();
      const at = context.currentTime + 0.02 + time * 0.021 + i * 0.25;
      osc.frequency.value = hz * (i === 2 ? 0.75 : 1);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.075, at + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + (i === 2 ? 0.7 : 0.21));
      osc.connect(gain).connect(context.destination);
      osc.start(at);
      osc.stop(at + 0.75);
    }
  }
}
export function waveform(canvas, offset, color) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  for (let i = 0; i < canvas.width; i += 3) {
    const d = i - 10 - offset * 10;
    const peak = [0, 66, 132].reduce(
      (n, x) => n + Math.max(0, 1 - Math.abs(d - x) / (x === 132 ? 32 : 17)),
      0,
    );
    const h = 2 + Math.abs(Math.sin(i * 0.39) * 6) + peak * (26 + 19 * Math.abs(Math.sin(d * 0.32)));
    ctx.fillRect(i, 50 - h, 2, 2 * h);
  }
}
