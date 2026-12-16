import test from 'node:test';
import assert from 'node:assert/strict';
import { portraitFor, lineFor, dialogues } from '../src/content.mjs';
import { localizedLine, localizedHistory } from '../src/i18n.mjs';

test('Adam retains his feather costume in the awake route while original and legacy saves retain casual clothes', () => {
  for (const dialogue of ['danzai-return', 'danzai-testimony', 'cornfield', 'confrontation']) {
    assert.equal(portraitFor('蛋仔', dialogue, { liliAwake: true }), '蛋仔.png');
    assert.equal(portraitFor('蛋仔', dialogue, { liliAwake: false }), '蛋仔-便装.png');
    assert.equal(portraitFor('蛋仔', dialogue), '蛋仔-便装.png');
    assert.equal(portraitFor('小莉', dialogue, { liliAwake: true }), '小莉.png');
  }
});

test('return narration and restored history match the costume in both languages without mutating shared dialogue', () => {
  const original = structuredClone(dialogues['danzai-return']);
  const progress = { liliAwake: true, clues: [], dialogue: { id: 'danzai-return', line: 0 } };
  const source = lineFor(progress)[1];
  assert.match(source, /黑羽演出服/);
  const text = localizedLine(progress, 'en')[1];
  assert.match(text, /still in his feather costume/);
  const history = [{ label: '对话 · 后院', checkpoint: progress }, { label: source }];
  assert.equal(localizedHistory(history, 'en')[1], text);
  assert.equal(localizedHistory(history, 'zh')[1], source);
  assert.match(localizedLine({ ...progress, liliAwake: false }, 'en')[1], /Everyday clothes/);
  assert.equal(lineFor({ ...progress, liliAwake: false })[1], original[0][1]);
  assert.deepEqual(dialogues['danzai-return'], original);
});
