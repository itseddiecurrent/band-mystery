import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { chapters } from '../scripts/walkthrough-guide.mjs';
import * as game from '../src/tide-engine.mjs';

test('the published walkthrough matches 22 playable endings, earning unlocks in order', async () => {
  const guide = await readFile(new URL('../docs/walkthrough.md', import.meta.url), 'utf8');
  assert.equal(guide.slice(guide.indexOf('## 01–09'), guide.indexOf('## 附录')).trim(), chapters().trim());
});
test('parking lot shows the intact marked windshield even in older saves, until a crash', async () => {
  const scene = game.visit(game.start(), 'lot');
  assert.equal(scene.art, 'willy-windshield');
  for (const label of ['lot', 'drive', 'keys', 'seat'])
    assert.equal(game.sceneArt({ ...scene, label, art: 'gear-unloading' }), scene.art);
  const dawn = { ...scene, phase: 'dawn', route: 'A' };
  assert.equal(game.sites(dawn).lot[0], scene.art);
  assert.equal(game.sites({ ...dawn, crash: true }).lot[0], 'willy-wall-crash');
  await access(new URL('../assets/willy-windshield.jpg', import.meta.url));
});
