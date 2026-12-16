import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dialogues, tide } from '../src/content.mjs';
import routes from '../scripts/walkthrough-routes.mjs';
import {
  classicCuts,
  classicArt,
  canShowActor,
  seriousPortraits,
  discoveryArt,
  finaleArt,
  evidenceArt,
  tideArt,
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

test('Investigation images exist for all guided endings and reflect survival state', () => {
  assert.deepEqual(Object.keys(finaleArt).sort(), routes.map((r) => r.end).sort());
  for (const table of [finaleArt, discoveryArt, evidenceArt]) Object.values(table).forEach(checkFrame);
  for (const key of Object.keys(tide)) {
    const file = tideArt({ flags: [] }, { key }, null);
    if (file) checkFrame(file);
  }
  assert.equal(tideArt({}, { key: 'otherSave' }, 'arthur-dead'), 'arthur-rescue');
  assert.equal(tideArt({}, { key: 'otherR' }, 'arthur-rescue'), 'arthur-dead');
  assert.equal(tideArt({ flags: ['take'] }, { id: 'danzai-testimony' }, null), 'backyard-rear-door-awake');
  assert.equal(finaleArt.bayKEnd, 'hospital-stairs');
});
