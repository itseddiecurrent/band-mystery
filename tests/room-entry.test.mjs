import assert from 'node:assert/strict';
import test from 'node:test';
import { dispatch, newGame, parseSave } from '../src/game.mjs';
import { purseHotspots } from '../src/content.mjs';
import { roomAt, move } from '../src/house.mjs';

function at(scene, flags = {}) {
  const game = newGame();
  Object.assign(game.progress, { scene, dialogue: null, ...flags });
  return game;
}
const step = (game, type, scene) => dispatch(game, { type, scene }).game;
const walk = (game, scene) => step(game, 'room-entry', scene);
const restore = game => parseSave(JSON.stringify(game));
function finish(game) {
  for (let i = 0; i < 15 && game.progress.dialogue; i++) game = step(game, 'advance');
  assert.equal(game.progress.dialogue, null);
  return game;
}

test('door crossings respect floors, walls and the corridor', () => {
  const p = { x: 2, z: -3.3 };
  move(p, 2, 0);
  assert.equal(roomAt(p), null);
  move(p, 0, 1.5);
  move(p, 1, 0);
  assert.equal(roomAt(p), 'tony');
  assert.equal(roomAt({ ...p, upper: true }), 'wake');
  for (const z of [-2, 2]) {
    const upper = { x: -2, z, upper: true };
    assert.equal(roomAt(upper), null);
    move(upper, -2, 0);
    assert.equal(roomAt(upper), z < 0 ? 'band-bedroom' : 'miko-lili-bedroom');
  }
});

for (const liliAwake of [false, true]) {
  const route = liliAwake ? 'lili' : 'fridge';
  test(route + ' Tony enters the story only after the inspection and wakes after his profile', () => {
    const early = at('arthur', { liliAwake, examined: true, clues: ['glass'] });
    assert.equal(walk(early, 'tony'), early);
    early.progress.clues.push(liliAwake ? 'awake-silver' : 'hand');
    const entered = walk(early, 'tony');
    assert.equal(entered.progress.dialogue.id, 'tony-arrival');
    assert.deepEqual(step(entered, 'back').progress, early.progress);
    const profile = restore(finish(entered));
    assert.equal(profile.progress.profilesPending, 'tony-profile');
    const talking = step(profile, 'dismiss-profiles');
    assert.equal(talking.progress.dialogue.id, 'wake-tony');
    assert.equal(walk(talking, 'yard'), talking);
    const awake = finish(talking);
    assert.equal(walk(awake, 'yard'), awake);
    assert.equal(walk(awake, 'tony').progress.dialogue.id, 'milk');
    awake.progress.clues.push('milk');
    assert.equal(walk(awake, 'yard').progress.dialogue.id, liliAwake ? 'awake-doorAwake' : 'backdoor');
  });

  test(route + ' bedroom order, revisits and driveway never bypass the yard report', () => {
    const clues = [liliAwake ? 'awake-casePocket' : 'drink'];
    let game = at('yard', { clues, liliAwake, sawTireTracks: true });
    for (const room of ['miko-lili-bedroom', 'band-bedroom']) {
      game = restore(walk(game, room));
      assert.ok(game.progress.dialogue);
      assert.ok(!game.progress.searchedBedrooms?.includes(room));
      game = finish(game);
      assert.ok(game.progress.searchedBedrooms.includes(room));
      assert.deepEqual(game.progress.clues, clues);
    }
    game = walk(game, 'miko-lili-bedroom');
    assert.equal(game.progress.dialogue, null);
    assert.equal(walk(game, 'yard').progress.dialogue, null);
    game.progress.clues.push(...purseHotspots.map(item => item.id));
    game = walk(game, 'tony-car');
    assert.equal(game.progress.scene, 'tony-car');
    assert.equal(game.progress.dialogue, null);
    game = walk(game, 'yard');
    assert.equal(game.progress.dialogue.id, liliAwake ? 'awake-edgeReturn' : 'danzai-return');
    const rescue = walk(finish(game), 'cornfield');
    assert.equal(rescue.progress.dialogue.id, liliAwake ? 'awake-edgeFind' : 'cornfield');
  });
}

test('rescue search preserves the clock and never replays the wake-up conversation', () => {
  const game = at('yard', { searchingJammer: true, liliAwake: true, searchMs: 7481, tonyAwake: true });
  const room = walk(game, 'tony');
  assert.equal(room.progress.dialogue, null);
  assert.equal(room.progress.searchMs, 7481);
  const lounge = walk(room, 'fireplace');
  assert.equal(lounge.progress.jammer, undefined);
  assert.equal(lounge.progress.searchMs, 7481);
  lounge.progress.policeCalled = true;
  assert.equal(walk(lounge, 'yard').progress.dialogue.id, 'danzai-arrival');
});
