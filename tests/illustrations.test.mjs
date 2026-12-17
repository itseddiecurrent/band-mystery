import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dialogues } from '../src/content.mjs';
import {
  classicCuts,
  classicArt,
  canShowActor,
  seriousPortraits,
  evidenceArt,
} from '../src/illustrations.mjs';

function checkFrame(file) {
  const path = file === 'arthur-phone-lock-screen.png' ? file : file.replace(/\.(jpg|png)$/, '') + '.jpg';
  assert.ok(existsSync(new URL('../assets/' + path, import.meta.url)), path);
}

test('Every awake scene and every ordered cut has a matching dialogue and image', () => {
  for (const id of Object.keys(dialogues).filter((k) => k.startsWith('awake-')))
    assert.ok(classicCuts[id], id);
  for (const [id, cut] of Object.entries(classicCuts)) {
    assert.ok(dialogues[id], id);
    if (Array.isArray(cut)) assert.equal(cut.length, dialogues[id].length, id);
    dialogues[id].forEach((row, line) => checkFrame(classicArt(id, line, row[2]?.image)));
  }
  for (const file of Object.values(seriousPortraits))
    assert.ok(
      existsSync(new URL('../assets/portraits/' + file.replace('.png', '.webp'), import.meta.url)),
      file,
    );
});

test('The pillow, glass and car reconstructions only appear on the relevant lines', () => {
  assert.equal(classicArt('awake-lab', 0), 'pillow-case.png');
  assert.equal(classicArt('awake-lab', 1), 'lab-sealed.png');
  assert.equal(classicArt('awake-seam', 0), 'pillow-cord.png');
  assert.equal(classicArt('awake-carMeet', 0), 'lot-meeting.png');
  assert.equal(classicArt('awake-carSolo', 0), 'lot-alone.png');
  const reveals = [];
  for (const [id, rows] of Object.entries(dialogues))
    rows.forEach((row, i) => {
      const art = classicArt(id, i, row[2]?.image);
      if (['lili-reconstruction.png', 'miko-glass.png'].includes(art)) reveals.push([id, i]);
    });
  assert.deepEqual(reveals.sort(), [
    ['awake-admit', 2],
    ['awake-lastNote', 1],
    ['awake-visitMiko', 2],
  ]);
  for (const file of ['lili-question.jpg', 'pillow-cord', 'lili-awake-encounter.png', 'tony-awake.png'])
    assert.equal(canShowActor(file), false);
  assert.equal(canShowActor('opening-backstage.png'), true);
});

test('Evidence cards reference existing art', () => Object.values(evidenceArt).forEach(checkFrame));

test('only footage and the subsequent confession show what happened beside the car', () => {
  const cuts = [];
  for (const [id, rows] of Object.entries(dialogues)) {
    for (const [line, row] of rows.entries()) {
      if (/^lot-(meeting|alone)\.png$/.test(classicArt(id, line, row[2]?.image))) cuts.push(id);
    }
  }
  assert.deepEqual([...new Set(cuts)].sort(), ['awake-admitMeet', 'awake-admitSolo', 'awake-carMeet', 'awake-carSolo']);
});

test('the notebook and first inspection keep the object concealed until the police reveal', () => {
  assert.equal(classicArt('awake-silver', 0), 'arthur-right-hand.png');
  assert.equal(evidenceArt['awake-silver'], 'arthur-right-hand');
  for (let i = 0; i < 3; i++) assert.equal(classicArt('inspect-clip', i), 'police-staircase-cordon.png');
  assert.equal(classicArt('inspect-clip', 3), 'willy-tie-clip.png');
});
